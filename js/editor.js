// Modo cuidador: editar palabras y categorías (texto, foto, voz grabada, orden, ocultar).
import { $, h, toast, colors, img } from './ui.js';
import * as store from './store.js';
import { CAN_ADD, ESSENTIAL, newWord, moveInList } from './custom.js';
import { prepareImage, canRecord, startRecording, searchArasaac, arasaacImage, downloadArasaac } from './media.js';
import { say, stop } from './tts.js';

export const edit = { on: false, cat: null };
let rerender = () => {};
export function setupEditor(opts) { rerender = opts.rerender; }

export function enterEdit() {
  edit.on = true; edit.cat = null;
  document.body.classList.add('editing');
  rerender();
}
export function exitEdit() {
  edit.on = false; edit.cat = null;
  document.body.classList.remove('editing');
  rerender();
}
/** Botón «atrás» en modo edición. */
export function editBack() {
  if (edit.cat) { edit.cat = null; rerender(); } else exitEdit();
}
export const editTitle = () => (edit.cat ? store.category(edit.cat).name : 'Editar vocabulario');

// ---------- Tablero de edición ----------
export function renderEditBoard(board) {
  board.replaceChildren();
  if (!edit.cat) {
    board.append(h('p', { class: 'edit-hint' }, 'Elige una categoría para cambiar sus palabras, fotos y voces. Pulsa ✓ al terminar.'));
    for (const c of store.allCategories()) {
      board.append(h('button', {
        class: `tile cat${c.hidden ? ' hidden-item' : ''}`, 'data-edit-cat': c.id, ...colors(c.type),
        onclick: () => { edit.cat = c.id; rerender(); board.scrollTop = 0; },
      }, img(store.imageUrl(c, `cat:${c.id}`) || store.imageUrl(store.wordsIn(c.id)[0])), h('span', { class: 'label' }, c.name)));
    }
    return;
  }
  const c = store.category(edit.cat);
  board.append(h('button', { class: 'tile tool', 'data-action': 'edit-cat', onclick: () => openCategoryEditor(c.id) },
    h('span', { class: 'tool-icon' }, '✎'), h('span', { class: 'label' }, 'Cambiar categoría')));
  if (CAN_ADD.has(c.id)) {
    board.append(h('button', { class: 'tile tool add', 'data-action': 'add-word', onclick: () => openWordEditor(null, c.id) },
      h('span', { class: 'tool-icon' }, '＋'), h('span', { class: 'label' }, 'Añadir')));
  }
  for (const w of store.wordsIn(c.id, { includeHidden: true })) {
    board.append(h('button', {
      class: `tile${w.hidden ? ' hidden-item' : ''}`, 'data-word': w.id, ...colors(w.type),
      onclick: () => openWordEditor(w.id, c.id),
    }, img(store.imageUrl(w)), h('span', { class: 'label' }, w.label || w.text),
    w.audioId && h('span', { class: 'badge', title: 'Tiene voz grabada' }, '🎙️')));
  }
}

// ---------- Diálogo del editor ----------
const dlg = $('#editor');
const body = $('#editor-body');
let recorder = null;
let onCloseEditor = null;

dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => {
  stop();
  recorder?.stop(); recorder = null;
  onCloseEditor?.(); onCloseEditor = null;
});

function openDialog(title, content) {
  $('#editor-title').textContent = title;
  body.replaceChildren(...content);
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

const field = (label, input, hint) => h('label', { class: 'ed-field' }, label, input, hint && h('span', { class: 'hint' }, hint));
const input = (value, oninput, props = {}) => h('input', { type: 'text', value: value ?? '', autocomplete: 'off', oninput: (e) => oninput(e.target.value), ...props });

/** Foto: cámara, galería, buscar en ARASAAC o volver al dibujo original. */
function imageSection(state, pictoKey, searchText) {
  const preview = h('div', { class: 'ed-preview' });
  const results = h('div', { class: 'ed-results' });
  const original = h('button', { type: 'button', onclick: () => { state.imageId = null; show(); } }, pictoKey && store.imageUrl({}, pictoKey) ? '↺ Dibujo original' : '✕ Quitar imagen');
  function show() {
    const url = state.imageId ? store.mediaUrl(state.imageId) : pictoKey && store.imageUrl({}, pictoKey);
    preview.replaceChildren(img(url));
    original.hidden = !state.imageId;
  }
  async function useBlob(blob) {
    state.imageId = await store.addMedia(blob, 'img');
    results.replaceChildren();
    show();
  }
  const fileInput = (capture) => h('input', {
    type: 'file', accept: 'image/*', hidden: true, ...(capture && { capture: 'environment' }),
    onchange: async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try { await useBlob(await prepareImage(file)); } catch { toast('No se ha podido usar esa imagen'); }
    },
  });
  const camera = fileInput(true);
  const gallery = fileInput(false);
  gallery.dataset.role = 'gallery';
  const query = input(searchText(), () => {}, { placeholder: 'Buscar dibujo…', enterkeyhint: 'search' });
  async function search() {
    if (!navigator.onLine) { toast('Para buscar dibujos hace falta conexión a internet'); return; }
    const q = query.value.trim();
    if (!q) return;
    results.replaceChildren(h('p', { class: 'hint' }, 'Buscando…'));
    try {
      const ids = await searchArasaac(q);
      results.replaceChildren(...(ids.length
        ? ids.map((id) => h('button', {
          type: 'button', class: 'ed-result', 'data-picto': id,
          onclick: async () => {
            try { await useBlob(await downloadArasaac(id)); } catch { toast('No se ha podido descargar el dibujo'); }
          },
        }, img(arasaacImage(id))))
        : [h('p', { class: 'hint' }, 'No se ha encontrado ningún dibujo. Prueba con otra palabra.')]));
    } catch {
      results.replaceChildren(h('p', { class: 'hint' }, 'No se ha podido buscar. Inténtalo más tarde.'));
    }
  }
  query.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
  const searchBox = h('div', { class: 'ed-search', hidden: true }, h('div', { class: 'ed-row' }, query,
    h('button', { type: 'button', onclick: search }, 'Buscar')), results);
  show();
  return h('div', { class: 'ed-image' }, preview,
    h('div', { class: 'ed-buttons' },
      h('button', { type: 'button', onclick: () => camera.click() }, '📷 Foto'),
      h('button', { type: 'button', onclick: () => gallery.click() }, '🖼️ Galería'),
      h('button', { type: 'button', 'data-action': 'search', onclick: () => {
        searchBox.hidden = !searchBox.hidden;
        if (!searchBox.hidden) { query.value = query.value || searchText(); search(); }
      } }, '🔎 Dibujos'),
      original, camera, gallery),
    searchBox);
}

/** Voz grabada por el cuidador para una palabra o frase. */
function audioSection(state, spokenText) {
  const hint = h('p', { class: 'hint' });
  const recBtn = h('button', { type: 'button', class: 'rec', 'data-action': 'record' });
  const playBtn = h('button', { type: 'button', onclick: () => say({ text: spokenText(), audio: store.mediaUrl(state.audioId) }) }, '▶ Escuchar');
  const delBtn = h('button', { type: 'button', onclick: () => { state.audioId = null; show(); } }, '🗑️ Borrar');
  function show() {
    const t = spokenText();
    hint.textContent = state.audioId
      ? `Hay una grabación propia. Se oirá cuando se diga «${t}».`
      : `Graba tu voz diciendo «${t}». Si no hay grabación se usa la voz del móvil.`;
    recBtn.textContent = recorder ? '⏹ Parar' : state.audioId ? '🎙️ Grabar otra vez' : '🎙️ Grabar';
    recBtn.classList.toggle('recording', !!recorder);
    playBtn.hidden = delBtn.hidden = !state.audioId || !!recorder;
  }
  async function finish() {
    const r = recorder;
    if (!r) return;
    recorder = null;
    const blob = await r.stop();
    if (blob.size) state.audioId = await store.addMedia(blob, 'aud');
    show();
  }
  recBtn.addEventListener('click', async () => {
    if (recorder) { finish(); return; }
    stop();
    try {
      recorder = await startRecording({ onAutoStop: finish });
      show();
    } catch {
      recorder = null;
      toast('No se puede usar el micrófono. Revisa los permisos del navegador.', 3500);
    }
  });
  show();
  return { el: h('div', { class: 'ed-audio' }, hint, h('div', { class: 'ed-buttons' }, recBtn, playBtn, delBtn)), refresh: show };
}

// ---------- Palabras ----------
function kindOf(catId, word) {
  if (catId === 'rapidas') return 'quick';
  if (catId === 'sujetos') return 'pronoun';
  if (catId === 'personas') return 'person';
  if (word?.type === 'verb' || catId === 'acciones') return 'verb';
  return 'noun';
}

/** Texto exacto que se dirá al pulsar la palabra (el que hay que grabar). */
function spokenForm(kind, d) {
  if (kind === 'quick') return (d.say || d.text).trim();
  if (kind === 'verb') return (d.label || d.text).trim();
  return d.text.trim();
}

function openWordEditor(id, catId) {
  const word = id ? store.word(id) : null;
  const kind = kindOf(catId, word);
  const isCustom = !word || !!word.custom;
  const d = {
    text: word?.text ?? '', label: word?.label ?? '', say: word?.say ?? '', gender: word?.gender ?? 'f',
    imageId: word?.imageId ?? null, audioId: word?.audioId ?? null, hidden: !!word?.hidden,
  };
  // En las palabras de la lista, los verbos se conjugan y los pronombres son fijos.
  const textEditable = isCustom || (kind !== 'verb' && kind !== 'pronoun');
  const spoken = () => spokenForm(kind, d) || '…';
  const audio = audioSection(d, spoken);
  const onText = (k) => (v) => { d[k] = v; audio.refresh(); };

  const fields = [];
  if (kind === 'quick') {
    fields.push(field('Texto del botón', input(d.text, onText('text'), { name: 'text', placeholder: 'Agua' })));
    fields.push(field('Frase que se dice', input(d.say, onText('say'), { name: 'say', placeholder: 'Quiero agua, por favor' })));
  } else if (textEditable) {
    const [label, placeholder, help] = {
      person: ['Nombre (como se dice en la frase)', 'María', 'Ejemplos: «María», «mi hermana», «el vecino».'],
      verb: ['Acción', 'jugar a las cartas', 'Empieza por el verbo en infinitivo: «jugar a las cartas», «ver la tele».'],
      noun: ['Palabra (como se dice en la frase)', 'el zumo', 'Con artículo si hace falta: «el zumo», «las gafas».'],
    }[kind];
    fields.push(field(label, input(d.text, onText('text'), { name: 'text', placeholder }), help));
    if (kind !== 'verb') {
      fields.push(field('Texto del botón (opcional)', input(d.label, onText('label'), { name: 'label', placeholder: 'Si quieres que el botón diga otra cosa' })));
    }
  } else {
    fields.push(h('p', { class: 'ed-fixed' }, h('b', {}, word.label || word.text),
      h('span', { class: 'hint' }, ' — esta palabra cambia según la frase; aquí puedes cambiar su foto, su voz o esconderla.')));
  }
  if (kind === 'person') {
    const radio = (v, t) => h('label', { class: 'inline' },
      h('input', { type: 'radio', name: 'gender', value: v, checked: d.gender === v, onchange: () => { d.gender = v; } }), t);
    fields.push(h('fieldset', { class: 'ed-gender' }, h('legend', {}, 'Es'), radio('f', 'mujer («está cansada»)'), radio('m', 'hombre («está cansado»)')));
  }

  const content = [
    imageSection(d, id, () => (kind === 'quick' ? d.text : d.text.replace(/^(el|la|los|las|mi|mis|un|una) /i, ''))),
    ...fields,
    canRecord() ? audio.el : h('p', { class: 'hint' }, 'Este navegador no permite grabar audio.'),
    h('button', { type: 'button', class: 'ed-try', onclick: () => say(d.audioId ? { text: spoken(), audio: store.mediaUrl(d.audioId) } : spoken()) }, '🔊 Probar cómo suena'),
  ];

  if (word) {
    const ids = () => store.wordsIn(catId, { includeHidden: true }).map((w) => w.id);
    const move = async (dir) => {
      await store.updateCustom((c) => { c.order[catId] = moveInList(ids(), id, dir); });
      rerender();
    };
    content.push(
      h('div', { class: 'ed-row ed-order' }, h('span', {}, 'Posición'),
        h('button', { type: 'button', 'data-action': 'move-up', onclick: () => move(-1) }, '◀ Antes'),
        h('button', { type: 'button', 'data-action': 'move-down', onclick: () => move(1) }, 'Después ▶')),
      h('label', { class: 'inline ed-hide' },
        h('input', { type: 'checkbox', name: 'hidden', checked: d.hidden, onchange: (e) => { d.hidden = e.target.checked; } }),
        'Esconder (no se muestra al paciente)'),
    );
  }

  const actions = h('div', { class: 'ed-actions' },
    h('button', { type: 'button', onclick: () => dlg.close() }, 'Cancelar'),
    h('button', { type: 'button', class: 'primary', 'data-action': 'save', onclick: () => saveWord() }, 'Guardar'));
  content.push(actions);
  if (word && isCustom) {
    content.push(h('button', { type: 'button', class: 'danger', 'data-action': 'delete', onclick: async () => {
      if (!confirm(`¿Borrar «${word.label || word.text}»?`)) return;
      await store.updateCustom((c) => {
        delete c.words[id];
        if (c.order[catId]) c.order[catId] = c.order[catId].filter((x) => x !== id);
      });
      dlg.close(); rerender(); toast('Borrada');
    } }, '🗑️ Borrar esta palabra'));
  } else if (word && store.getCustom().words[id]) {
    content.push(h('button', { type: 'button', class: 'danger', onclick: async () => {
      if (!confirm('¿Volver al texto, dibujo y voz originales?')) return;
      await store.updateCustom((c) => { delete c.words[id]; });
      dlg.close(); rerender(); toast('Restablecida');
    } }, '↺ Volver a la original'));
  }

  async function saveWord() {
    if (recorder) { toast('Para la grabación antes de guardar'); return; }
    const text = d.text.trim();
    if (!text) { toast('Escribe el texto'); return; }
    if (kind === 'quick' && !d.say.trim()) d.say = text;
    const audioText = d.audioId ? spokenForm(kind, d) : null;
    await store.updateCustom((c) => {
      if (isCustom) {
        const w = { ...newWord(catId, store.category(catId).type, { ...d, text }), ...(id && { id }) };
        c.words[w.id] = { ...w, hidden: d.hidden, imageId: d.imageId, audioId: d.audioId, audioText };
      } else {
        const def = store.defaultWord(id);
        const val = { text, label: d.label.trim(), say: d.say.trim(), gender: d.gender, hidden: d.hidden, imageId: d.imageId, audioId: d.audioId, audioText };
        const same = (a, b) => (a || null) === (b || null);
        const patch = {};
        for (const [k, v] of Object.entries(val)) {
          if (k === 'gender' && kind !== 'person') continue;
          if (!same(v, def[k])) patch[k] = v;
        }
        if (Object.keys(patch).length) c.words[id] = patch; else delete c.words[id];
      }
    });
    dlg.close();
    rerender();
    toast('Guardado');
  }

  openDialog(word ? 'Cambiar palabra' : `Añadir a «${store.category(catId).name}»`, content);
}

// ---------- Categorías ----------
function openCategoryEditor(catId) {
  const cat = store.category(catId);
  const def = store.defaultCategory(catId);
  const d = { name: cat.name, imageId: cat.imageId ?? null, hidden: !!cat.hidden };
  const content = [
    imageSection(d, `cat:${catId}`, () => d.name),
    field('Nombre', input(d.name, (v) => { d.name = v; }, { name: 'name' })),
    h('div', { class: 'ed-row ed-order' }, h('span', {}, 'Posición'),
      h('button', { type: 'button', onclick: () => moveCat(-1) }, '◀ Antes'),
      h('button', { type: 'button', onclick: () => moveCat(1) }, 'Después ▶')),
    ESSENTIAL.has(catId)
      ? h('p', { class: 'hint' }, 'Esta categoría es necesaria para formar frases y no se puede esconder.')
      : h('label', { class: 'inline ed-hide' },
        h('input', { type: 'checkbox', name: 'hidden', checked: d.hidden, onchange: (e) => { d.hidden = e.target.checked; } }),
        'Esconder toda la categoría'),
    h('div', { class: 'ed-actions' },
      h('button', { type: 'button', onclick: () => dlg.close() }, 'Cancelar'),
      h('button', { type: 'button', class: 'primary', 'data-action': 'save', onclick: save }, 'Guardar')),
  ];
  if (store.getCustom().cats[catId]) {
    content.push(h('button', { type: 'button', class: 'danger', onclick: async () => {
      await store.updateCustom((c) => { delete c.cats[catId]; });
      dlg.close(); rerender(); toast('Restablecida');
    } }, '↺ Volver al nombre y dibujo originales'));
  }
  async function moveCat(dir) {
    const ids = store.allCategories().map((c) => c.id);
    await store.updateCustom((c) => { c.catOrder = moveInList(ids, catId, dir); });
    rerender();
  }
  async function save() {
    const name = d.name.trim() || def.name;
    await store.updateCustom((c) => {
      const patch = {};
      if (name !== def.name) patch.name = name;
      if (d.imageId) patch.imageId = d.imageId;
      if (d.hidden) patch.hidden = true;
      if (Object.keys(patch).length) c.cats[catId] = patch; else delete c.cats[catId];
    });
    dlg.close(); rerender(); toast('Guardado');
  }
  openDialog('Cambiar categoría', content);
}
