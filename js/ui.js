// Utilidades de interfaz compartidas.
import { TYPES } from './data/vocab.js';

export const $ = (sel) => document.querySelector(sel);

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k === 'style') Object.assign(el.style, v);
    else if (k.startsWith('--')) el.style.setProperty(k, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked') el[k] = v;
    else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c);
  return el;
}

let toastTimer;
export function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/** Toque corto → tap; pulsación larga → hold.
 *  La pulsación larga se cancela si el dedo se mueve (scroll) o la pantalla se desplaza. */
const pendingHolds = new Set();
const cancelAllHolds = () => { pendingHolds.forEach((fn) => fn()); pendingHolds.clear(); };
document.addEventListener('scroll', cancelAllHolds, { capture: true, passive: true });

export function pressable(el, { tap, hold, holdMs = 700 }) {
  let timer, held = false, x0 = 0, y0 = 0;
  const cancel = () => { clearTimeout(timer); pendingHolds.delete(cancel); };
  el.addEventListener('pointerdown', (e) => {
    held = false;
    x0 = e.clientX; y0 = e.clientY;
    if (!hold) return;
    timer = setTimeout(() => { pendingHolds.delete(cancel); held = true; hold(); }, holdMs);
    pendingHolds.add(cancel);
  });
  el.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) cancel();
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', () => { if (held) { held = false; return; } tap?.(); });
  return el;
}

export const colors = (type) => ({ '--c': TYPES[type]?.color ?? '#999', '--t': TYPES[type]?.tint ?? '#fff' });

export function img(url) {
  return url ? h('img', { src: url, alt: '', loading: 'lazy' }) : h('span', { class: 'noimg' }, '🖼️');
}
