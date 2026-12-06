// Voz: síntesis del sistema (Web Speech API) y grabaciones propias.
//
// Notas de compatibilidad:
// - iOS Safari solo habla si la primera locución se lanza dentro del toque del usuario,
//   así que hablamos de forma síncrona siempre que no haya nada que cancelar.
// - iOS pierde la locución si se llama a speak() justo después de cancel(): solo
//   cancelamos si algo suena y, en ese caso, esperamos un momento.
// - voiceURI null = «voz del sistema»: solo se indica el idioma y el sistema usa la voz
//   configurada para español de España (útil si una voz descargada no aparece en la lista).

const synth = globalThis.speechSynthesis;
const IS_IOS = /iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent ?? '') ||
  (globalThis.navigator?.platform === 'MacIntel' && globalThis.navigator?.maxTouchPoints > 1);

let opts = { voiceURI: null, rate: 0.9, slowRate: 0.55, lang: 'es-ES' };
let run = 0; // identifica la secuencia en curso para poder interrumpirla
let currentAudio = null;
const alive = new Set(); // evita que Safari libere la locución antes de terminar

export const status = { lastError: null, spoken: 0 };

// --- iOS: que la voz suene aunque el iPhone esté en modo silencio ---
// 1) Safari 17+: Audio Session API → sesión de «reproducción» (como la música).
// 2) Versiones anteriores: reproducir un sonido silencioso con el primer toque cambia
//    la sesión de audio de la página a reproducción multimedia.
const SILENCE = 'data:audio/wav;base64,UklGRtQEAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YbAEAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA=';
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* no soportado */ }
  if (IS_IOS) {
    const a = new Audio(SILENCE);
    a.setAttribute('playsinline', '');
    a.play().catch(() => { audioUnlocked = false; });
  }
}
if (globalThis.document) {
  for (const ev of ['touchend', 'click']) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}
export const ttsAvailable = () => !!synth;
export const isIOS = () => IS_IOS;

const norm = (lang) => lang.toLowerCase().replace('_', '-');

/** Voces en español, primero las de España y las locales (offline). */
export function spanishVoices() {
  if (!synth) return [];
  return synth.getVoices()
    .filter((v) => norm(v.lang).startsWith('es'))
    .sort((a, b) => (norm(b.lang) === 'es-es') - (norm(a.lang) === 'es-es') ||
      b.localService - a.localService || a.name.localeCompare(b.name));
}

/** Voz elegida, buscada en la lista actual (los objetos antiguos pueden quedar inválidos). */
function currentVoice() {
  if (!opts.voiceURI) return null;
  return synth.getVoices().find((v) => v.voiceURI === opts.voiceURI) || null;
}

export function configureTTS(newOpts) {
  opts = { ...opts, ...newOpts };
}

/** Detiene lo que suene. Devuelve true si había algo que cancelar. */
export function stop() {
  run++;
  let cancelled = false;
  if (synth && (synth.speaking || synth.pending)) { synth.cancel(); cancelled = true; }
  if (currentAudio) { currentAudio.pause(); currentAudio = null; cancelled = true; }
  return cancelled;
}

function speakOne(text, rate, myRun) {
  return new Promise((resolve) => {
    if (!synth || !text || myRun !== run) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const voice = currentVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang || opts.lang;
    u.rate = rate;
    alive.add(u);
    // Algunos navegadores no disparan «end»: tiempo máximo de seguridad.
    let started = false;
    const timer = setTimeout(() => {
      if (!started && myRun === run) status.lastError = 'el motor de voz no responde';
      done();
    }, 1500 + (text.length * 140) / rate);
    function done() { clearTimeout(timer); alive.delete(u); resolve(); }
    u.onstart = () => { started = true; status.spoken++; status.lastError = null; };
    u.onend = done;
    u.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') status.lastError = e.error || 'desconocido';
      done();
    };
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
  const cancelled = stop();
  const myRun = run;
  const r = rate ?? (slow ? opts.slowRate : opts.rate);
  const list = Array.isArray(items) ? items : [items];
  if (cancelled) await wait(IS_IOS ? 150 : 40);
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
