import { emptySentence, currentStep, select, undo, build, STEP_TITLES, isEmpty } from './sentence.js';
import { syllabify } from './syllables.js';
import { say, stop, configureTTS, spanishVoices, ttsAvailable, isIOS, status } from './tts.js';
import { dbGet, dbPut } from './db.js';
import { VERSION } from './version.js';
import { $, h, toast, pressable, colors, img } from './ui.js';
import * as store from './store.js';
import { recordingFor } from './custom.js';
import { edit, setupEditor, enterEdit, exitEdit, editBack, editTitle, renderEditBoard } from './editor.js';

// Evita que un doble toque accidental sobre el mismo botón cuente dos veces.
let lastChoice = { id: null, at: 0 };
function debounced(id) {
  const now = Date.now();
  if (lastChoice.id === id && now - lastChoice.at < 500) return false;
  lastChoice = { id, at: now };
  return true;
}

// ---------- Datos ----------
const DEFAULT_SETTINGS = { voiceURI: null, rate: 0.9, slowRate: 0.55, patientGender: 'm', showLabels: true, voiceVersion: 2 };
let settings = { ...DEFAULT_SETTINGS };

const pictoImg = (word) => img(store.imageUrl(word));
const catImg = (cat) => img(store.imageUrl(cat, `cat:${cat.id}`));

/** Qué decir para un texto de una palabra: su grabación si la hay, si no la voz del móvil. */
const voiced = (word, text) => {
  const id = recordingFor(word, text);
  return id && store.mediaUrl(id) ? { text, audio: store.mediaUrl(id) } : text;
};

/** Paso actual sin las categorías escondidas por el cuidador. */
function stepNow(st = sentence) {
  const step = currentStep(st);
  let cats = step.cats.filter((c) => store.category(c) && !store.category(c).hidden);
  if (store.getCustom().catOrder?.length) {
    const ids = store.allCategories().map((c) => c.id);
    cats = [...cats].sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
  }
  if (step.step === 'complement' && !cats.length) return { step: 'done', cats: [] };
  return { ...step, cats };
}

// ---------- Estado ----------
let sentence = emptySentence();
let openCat = null; // categoría abierta en el paso actual

const built = () => build(sentence, settings);

// ---------- Render ----------
// ---------- Actualizaciones ----------
let updatePending = false;
let manualUpdate = false;
let swRegistration = null;

async function checkForUpdate() {
  if (!swRegistration) { toast('Las actualizaciones no están disponibles aquí'); return; }
  if (!navigator.onLine) { toast('Sin conexión: conéctate a internet para actualizar'); return; }
  manualUpdate = true;
  toast('Buscando actualización…');
  try {
    await swRegistration.update();
    if (swRegistration.installing || swRegistration.waiting) toast('Descargando la versión nueva…');
    else { manualUpdate = false; toast(`Ya tienes la última versión (${VERSION})`); }
  } catch {
    manualUpdate = false;
    toast('No se ha podido comprobar. Inténtalo más tarde.');
  }
}
function reloadIfIdle() {
  if (!updatePending) return;
  const busy = !isEmpty(sentence) || edit.on || document.querySelector('dialog[open]');
  if (!busy || document.visibilityState === 'hidden') location.reload();
}

function render() {
  queueMicrotask(reloadIfIdle);
  if (edit.on) {
    $('#step-title').textContent = editTitle();
    $('#btn-back').disabled = false;
    renderEditBoard($('#board'));
    return;
  }
  const step = stepNow();
  if (openCat && !step.cats.includes(openCat)) openCat = null;
  $('#step-title').textContent = openCat ? store.category(openCat).name : STEP_TITLES[step.step];
  $('#btn-back').disabled = !openCat && isEmpty(sentence);
  renderStrip();
  renderBoard(step);
}

let shownParts = 0;
function renderStrip() {
  const { parts, text } = built();
  const line = $('#sentence-text');
  line.textContent = text;
  line.hidden = !text;
  const prev = shownParts;
  shownParts = parts.length;
  const strip = $('#strip');
  strip.replaceChildren();
  if (!parts.length) {
    strip.append(h('div', { class: 'placeholder' }, 'Toca los dibujos para formar una frase'));
  }
  parts.forEach((p, i) => {
    strip.append(pressable(
      h('button', { class: `chip${i >= prev ? ' new' : ''}`, 'data-i': i, ...colors(p.word.type) },
        pictoImg(p.word), h('span', { class: 'label' }, p.text)),
      { tap: () => speakChip(i), hold: () => openPractice([p]) },
    ));
  });
  strip.scrollLeft = strip.scrollWidth;
  const has = parts.length > 0;
  for (const id of ['#btn-speak', '#btn-slow', '#btn-practice', '#btn-undo', '#btn-clear']) $(id).disabled = !has;
}

/** Texto que tendrá la palabra en la frase (conjugada, concordada…). */
function tileLabel(word, catId) {
  if (word.type === 'noun' || word.type === 'subject') return word.label || word.text;
  const { parts } = build(select(sentence, word, catId), settings);
  const part = parts.find((p) => p.word === word);
  const text = part?.text ?? word.label ?? word.text;
  return word.ask ? `¿${text}?` : text;
}

function wordTile(word, catId) {
  const label = word.id === 'no' ? 'no' : tileLabel(word, catId);
  const on = word.id === 'no' && sentence.negated;
  return pressable(
    h('button', { class: `tile${on ? ' on' : ''}`, 'data-word': word.id, ...colors(word.type) },
      pictoImg(word), h('span', { class: 'label' }, label)),
    { tap: () => choose(word, catId), hold: () => openPractice([{ word, text: label }]) },
  );
}

function catTile(catId) {
  const c = store.category(catId);
  return pressable(
    h('button', { class: 'tile cat', 'data-cat': catId, ...colors(c.type) },
      catImg(c), h('span', { class: 'label' }, c.name)),
    { tap: () => { openCat = catId; say(c.name); render(); $('#board').scrollTop = 0; } },
  );
}

function renderBoard(step) {
  const board = $('#board');
  board.replaceChildren();
  if (step.step === 'done') {
    board.append(h('div', { class: 'done-panel' },
      h('p', {}, '¡Frase completa!'),
      h('button', { class: 'big-btn primary', onclick: () => speakSentence() }, '🔊 Decir otra vez'),
      h('button', { class: 'big-btn', onclick: () => openPractice(built().parts) }, '🔁 Practicar'),
      h('button', { class: 'big-btn', onclick: clearSentence }, '✚ Nueva frase'),
    ));
    return;
  }
  if (step.step === 'verb') {
    board.append(wordTile(store.word('no'), 'verbos'));
    store.wordsIn('verbos').forEach((w) => board.append(wordTile(w, 'verbos')));
  } else if (step.step === 'subject') {
    step.cats.forEach((cat) => store.wordsIn(cat).forEach((w) => board.append(wordTile(w, cat))));
  } else if (openCat || step.cats.length === 1) {
    const cat = openCat || step.cats[0];
    store.wordsIn(cat).forEach((w) => board.append(wordTile(w, cat)));
  } else {
    step.cats.forEach((cat) => board.append(catTile(cat)));
  }
}

function renderQuickbar() {
  const bar = $('#quickbar');
  bar.replaceChildren(...store.wordsIn('rapidas').map((w) => pressable(
    h('button', { class: 'quick', 'data-word': w.id, ...colors(w.type) },
      pictoImg(w), h('span', { class: 'label' }, w.text)),
    {
      tap: () => {
        const el = bar.querySelector(`[data-word="${w.id}"]`);
        el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
        say(voiced(w, w.say || w.text));
        logHistory(w.say || w.text, 'quick');
      },
      hold: () => openPractice([{ word: w, text: w.say || w.text }]),
    },
  )));
}

// ---------- Acciones ----------
function choose(word, catId) {
  if (!debounced(word.id)) return;
  const wasNeg = sentence.negated;
  sentence = select(sentence, word, catId);
  openCat = null;
  render();
  $('#board').scrollTop = 0;
  if (word.id === 'no' && wasNeg) return; // se ha quitado la negación
  const { parts, text } = built();
  const part = parts.find((p) => p.word === word || (word.id === 'no' && p.role === 'neg'));
  const done = stepNow().step === 'done';
  const items = [voiced(word, part?.text ?? word.text)];
  if (done) { items.push(text); logHistory(text, 'sentence'); }
  say(items, { gap: 400 });
}

function speakSentence(slow = false) {
  const { text, parts } = built();
  if (!parts.length) return;
  const chips = [...document.querySelectorAll('#strip .chip'), $('#sentence-text')];
  chips.forEach((c) => c.classList.add('speaking'));
  say(text, { slow }).then(() => chips.forEach((c) => c.classList.remove('speaking')));
}

function speakChip(i) {
  const p = built().parts[i];
  const chip = document.querySelector(`#strip .chip[data-i="${i}"]`);
  chip?.classList.add('speaking');
  say(voiced(p.word, p.text)).then(() => chip?.classList.remove('speaking'));
}

function back() {
  stop();
  if (edit.on) { editBack(); return; }
  if (openCat) openCat = null;
  else sentence = undo(sentence);
  render();
}

function clearSentence() {
  stop();
  sentence = emptySentence();
  openCat = null;
  render();
}

async function logHistory(text, kind) {
  try { await dbPut('history', { text, kind, at: Date.now() }); } catch { /* sin almacenamiento */ }
}

// ---------- Práctica (escuchar y repetir) ----------
const practiceDlg = $('#practice');
let practiceWords = []; // [{ text, syllables }]
let practiceAudio = null; // grabación propia si se practica una sola palabra o frase grabada

function openPractice(parts) {
  stop();
  parts = parts.filter((p) => p.spoken !== false);
  $('#pr-pics').replaceChildren(...parts.filter((p) => store.imageUrl(p.word)).map((p) => pictoImg(p.word)));
  practiceAudio = parts.length === 1 ? voiced(parts[0].word, parts[0].text) : null;
  const text = parts.map((p) => p.text).join(' ');
  const first = text.charAt(0).toUpperCase() + text.slice(1);
  practiceWords = first.split(/\s+/).filter(Boolean).map((w) => ({ text: w, syllables: syllabify(w) }));
  $('#pr-words').replaceChildren(...practiceWords.map((w, i) =>
    h('button', { class: 'pr-word', 'data-i': i, onclick: () => practice('one', i) },
      h('span', { class: 'w' }, w.text),
      w.syllables.length > 1 && h('span', { class: 'syl' }, ...w.syllables.map((s) => h('span', {}, s))))));
  practiceDlg.showModal();
  practice('normal');
}

function highlight(wordIdx, sylIdx = -1) {
  document.querySelectorAll('#pr-words .hl').forEach((e) => e.classList.remove('hl'));
  if (wordIdx < 0) return;
  const w = document.querySelector(`#pr-words .pr-word[data-i="${wordIdx}"]`);
  if (sylIdx < 0) w?.classList.add('hl');
  else w?.querySelectorAll('.syl span')[sylIdx]?.classList.add('hl');
}

function practice(mode, idx) {
  const full = practiceWords.map((w) => w.text).join(' ');
  const all = () => practiceWords.forEach((_, i) => document.querySelector(`#pr-words .pr-word[data-i="${i}"]`)?.classList.add('hl'));
  if (mode === 'normal' || mode === 'slow') {
    say(practiceAudio?.audio ? practiceAudio : full, { slow: mode === 'slow', onItem: (i) => (i < 0 ? highlight(-1) : all()) });
  } else if (mode === 'one') {
    say(practiceWords[idx].text, { slow: true, onItem: (i) => highlight(i < 0 ? -1 : idx) });
  } else if (mode === 'words') {
    say(practiceWords.map((w) => w.text), { slow: true, gap: 700, onItem: (i) => highlight(i) });
  } else if (mode === 'syllables') {
    const seq = practiceWords.flatMap((w, wi) => w.syllables.map((s, si) => ({ s, wi, si })));
    say(seq.map((x) => x.s.toLowerCase()), {
      slow: true, gap: 450,
      onItem: (i) => (i < 0 ? highlight(-1) : highlight(seq[i].wi, seq[i].si)),
    });
  }
}

practiceDlg.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => practice(b.dataset.mode)));

// ---------- Ajustes (modo cuidador) ----------
const settingsDlg = $('#settings');
const form = $('#settings-form');

function fillVoices() {
  const sel = form.elements.voiceURI;
  const voices = spanishVoices();
  sel.replaceChildren(
    h('option', { value: '', selected: !settings.voiceURI }, 'Voz del sistema — español de España (recomendada)'),
    ...voices.map((v) => h('option', { value: v.voiceURI, selected: v.voiceURI === settings.voiceURI },
      `${v.name} (${v.lang})${v.localService ? '' : ' · en línea'}`)));
  $('#voice-hint').textContent = !ttsAvailable()
    ? 'Este navegador no tiene síntesis de voz.'
    : isIOS()
      ? '«Voz del sistema» usa la voz elegida en Ajustes del iPhone → Accesibilidad → Contenido leído → Voces → Español (España). Si acabas de descargar una voz, cierra PictoHabla del todo (desliza hacia arriba) y vuelve a abrirla.'
      : '«Voz del sistema» usa la voz elegida en Ajustes del móvil → Accesibilidad → Texto a voz → Google → Español (España).';
  updateVoiceStatus();
}

function updateVoiceStatus() {
  const n = spanishVoices().length;
  const total = globalThis.speechSynthesis?.getVoices().length ?? 0;
  $('#voice-status').textContent = `${n} voces en español (de ${total}) · ` +
    (status.lastError ? `error: ${status.lastError}` : status.spoken ? 'la voz arranca correctamente' : 'aún no ha sonado');
}

function fillSettingsForm() {
  $('#app-version').textContent = `Versión ${VERSION}`;
  fillVoices();
  form.elements.rate.value = settings.rate;
  form.elements.slowRate.value = settings.slowRate;
  form.elements.rateOut.value = `${settings.rate}×`;
  form.elements.slowRateOut.value = `${settings.slowRate}×`;
  form.elements.patientGender.value = settings.patientGender;
  form.elements.showLabels.checked = settings.showLabels;
  fillVocabSummary();
}

function applySettings() {
  configureTTS(settings);
  document.body.classList.toggle('no-labels', !settings.showLabels);
}

form.addEventListener('input', async () => {
  settings = {
    ...settings,
    voiceURI: form.elements.voiceURI.value || null,
    rate: Number(form.elements.rate.value),
    slowRate: Number(form.elements.slowRate.value),
    patientGender: form.elements.patientGender.value,
    showLabels: form.elements.showLabels.checked,
  };
  form.elements.rateOut.value = `${settings.rate}×`;
  form.elements.slowRateOut.value = `${settings.slowRate}×`;
  applySettings();
  render();
  try { await dbPut('settings', settings, 'main'); } catch { /* sin almacenamiento */ }
});

$('#btn-update').addEventListener('click', checkForUpdate);
$('#btn-test-voice').addEventListener('click', () => {
  const btn = $('#btn-test-voice');
  btn.classList.add('speaking');
  btn.textContent = '🔊 Hablando…';
  say('Hola. Yo quiero beber agua.').then(() => {
    btn.classList.remove('speaking');
    btn.textContent = '🔊 Probar voz';
    updateVoiceStatus();
  });
  setTimeout(updateVoiceStatus, 1500);
});
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', () => settingsDlg.open && fillVoices());

function setupHold(btn, ms, onDone) {
  let timer, completed = false;
  const cancel = () => { clearTimeout(timer); btn.classList.remove('holding'); };
  btn.style.setProperty('--hold', `${ms}ms`);
  btn.addEventListener('pointerdown', () => {
    completed = false;
    btn.classList.add('holding');
    timer = setTimeout(() => { completed = true; cancel(); onDone(); }, ms);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, cancel));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', () => { if (!completed) toast('Mantén pulsado 3 segundos'); });
}

setupHold($('#btn-settings'), 3000, () => { fillSettingsForm(); settingsDlg.showModal(); });

// ---------- Vocabulario y copia de seguridad ----------
function rerenderAll() { renderQuickbar(); render(); }
setupEditor({ rerender: rerenderAll });

function fillVocabSummary() {
  const s = store.customSummary();
  $('#vocab-summary').textContent = (s.added || s.edited || s.photos || s.recordings)
    ? `Palabras añadidas: ${s.added} · cambiadas: ${s.edited} · fotos: ${s.photos} · grabaciones: ${s.recordings}`
    : 'Vocabulario original, sin cambios.';
}

$('#btn-edit-vocab').addEventListener('click', () => {
  settingsDlg.close();
  stop();
  sentence = emptySentence();
  openCat = null;
  enterEdit();
});
$('#btn-done').addEventListener('click', () => { exitEdit(); toast('Cambios guardados'); });

$('#btn-export').addEventListener('click', async () => {
  try {
    const data = await store.exportData();
    const name = `pictohabla-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia de PictoHabla' }); return; } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = h('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast('Copia descargada');
  } catch {
    toast('No se ha podido crear la copia');
  }
});

$('#btn-import').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!confirm('Se sustituirán las palabras, fotos, grabaciones y ajustes de este móvil por los de la copia. ¿Continuar?')) return;
    const saved = await store.importData(data);
    if (saved) settings = { ...DEFAULT_SETTINGS, ...saved };
    applySettings();
    fillSettingsForm();
    rerenderAll();
    toast('Copia restaurada');
  } catch (err) {
    toast(err?.message?.includes('PictoHabla') ? err.message : 'El archivo no es una copia válida', 3500);
  }
});

// ---------- Diálogos ----------
for (const dlg of [practiceDlg, settingsDlg]) {
  dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // toque fuera
  dlg.addEventListener('close', () => { stop(); highlight(-1); reloadIfIdle(); });
}

// ---------- Botones de la frase ----------
$('#btn-back').addEventListener('click', back);
$('#btn-speak').addEventListener('click', () => speakSentence(false));
$('#sentence-text').addEventListener('click', () => speakSentence(false));
$('#btn-slow').addEventListener('click', () => speakSentence(true));
$('#btn-practice').addEventListener('click', () => openPractice(built().parts));
$('#btn-undo').addEventListener('click', () => { stop(); sentence = undo(sentence); openCat = null; render(); });
$('#btn-clear').addEventListener('click', clearSentence);

// ---------- Señal visual de pulsación ----------
// iOS Safari no aplica :active sin un manejador de touchstart, y un toque rápido
// apenas se ve: marcamos el botón durante al menos 150 ms.
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;
  btn.classList.add('pressed');
  const since = Date.now();
  const release = () => {
    setTimeout(() => btn.classList.remove('pressed'), Math.max(0, 150 - (Date.now() - since)));
    document.removeEventListener('pointerup', release, true);
    document.removeEventListener('pointercancel', release, true);
  };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
}, true);

// ---------- Arranque ----------
async function init() {
  try {
    const saved = await dbGet('settings', 'main');
    settings = { ...DEFAULT_SETTINGS, ...saved };
    // Desde la versión 2 la voz por defecto es la del sistema.
    if (saved && saved.voiceVersion !== 2) settings = { ...settings, voiceURI: null, voiceVersion: 2 };
  } catch { /* primera vez */ }
  await store.loadStore();
  applySettings();
  renderQuickbar();
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Actualizaciones: se buscan al abrir y al volver a primer plano. La versión nueva se
    // aplica recargando, pero nunca a mitad de una frase ni con una ventana abierta.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) { updatePending = true; if (manualUpdate) location.reload(); else reloadIfIdle(); }
    });
    // updateViaCache: 'none' → al buscar versiones nuevas, ignorar la caché HTTP de GitHub Pages.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      swRegistration = reg;
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
        else reloadIfIdle();
      });
    }).catch(() => {});
  }
  navigator.storage?.persist?.(); // que Android no borre los datos para liberar espacio
}

init();
