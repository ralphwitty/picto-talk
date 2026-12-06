// Voz: síntesis del sistema (Web Speech API) y grabaciones propias.

const synth = globalThis.speechSynthesis;
let opts = { voiceURI: null, rate: 0.9, lang: 'es-ES' };
let voice = null;
let run = 0; // identifica la secuencia en curso para poder interrumpirla
let currentAudio = null;

export const ttsAvailable = () => !!synth;

/** Voces en español, primero las de España y las locales (offline). */
export function spanishVoices() {
  if (!synth) return [];
  return synth.getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('es'))
    .sort((a, b) =>
      (b.lang.toLowerCase().replace('_', '-') === 'es-es') - (a.lang.toLowerCase().replace('_', '-') === 'es-es') ||
      b.localService - a.localService);
}

function pickVoice() {
  const voices = spanishVoices();
  voice = voices.find((v) => v.voiceURI === opts.voiceURI) || voices[0] || null;
}

export function configureTTS(newOpts) {
  opts = { ...opts, ...newOpts };
  pickVoice();
}

if (synth) {
  pickVoice();
  synth.addEventListener?.('voiceschanged', pickVoice);
}

export function stop() {
  run++;
  synth?.cancel();
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
}

function speakOne(text, rate, myRun) {
  return new Promise((resolve) => {
    if (!synth || !text || myRun !== run) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang || opts.lang;
    if (voice) u.voice = voice;
    u.rate = rate;
    // Algunos navegadores no disparan «end»: tiempo máximo de seguridad.
    const timer = setTimeout(resolve, 1500 + (text.length * 140) / rate);
    const done = () => { clearTimeout(timer); resolve(); };
    u.onend = done;
    u.onerror = done;
    synth.speak(u);
  });
}

function playOne(url, rate, myRun) {
  return new Promise((resolve) => {
    if (myRun !== run) return resolve();
    const audio = new Audio(url);
    currentAudio = audio;
    audio.preservesPitch = true;
    audio.playbackRate = Math.max(0.5, rate / opts.rate);
    audio.onended = audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Dice una secuencia de fragmentos. Cada fragmento: string o { text, audio }.
 * onItem(i) se llama al empezar cada fragmento (para resaltar).
 */
export async function say(items, { slow = false, rate, gap = 0, onItem } = {}) {
  stop();
  const myRun = run;
  const r = rate ?? (slow ? opts.slowRate ?? 0.55 : opts.rate);
  const list = Array.isArray(items) ? items : [items];
  await wait(30); // Chrome Android necesita un respiro tras cancel()
  for (let i = 0; i < list.length; i++) {
    if (myRun !== run) return false;
    const it = typeof list[i] === 'string' ? { text: list[i] } : list[i];
    onItem?.(i);
    if (it.audio) await playOne(it.audio, r, myRun);
    else await speakOne(it.text, r, myRun);
    if (gap && i < list.length - 1) await wait(gap);
  }
  if (myRun === run) onItem?.(-1);
  return myRun === run;
}
