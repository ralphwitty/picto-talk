// Vocabulario efectivo (por defecto + personalizaciones) y archivos del cuidador
// (fotos y grabaciones), guardados en IndexedDB en el propio móvil.

import { WORDS, CATEGORIES } from './data/vocab.js';
import { PICTOS } from './data/pictos.js';
import { dbGet, dbPut, dbDelete, dbGetAll, dbKeys } from './db.js';
import { applyCustom, wordsInCategory, emptyCustom } from './custom.js';

let custom = emptyCustom();
let eff = applyCustom({ words: WORDS, categories: CATEGORIES }, custom);
const mediaUrls = new Map(); // id → objectURL

export const getCustom = () => custom;
export const allWords = () => eff.words;
export const allCategories = () => eff.categories;
export const category = (id) => eff.categories.find((c) => c.id === id);
export const word = (id) => eff.words.find((w) => w.id === id);
export const wordsIn = (catId, opts) => wordsInCategory(eff.words, catId, custom.order, opts);
export const defaultWord = (id) => WORDS.find((w) => w.id === id);
export const defaultCategory = (id) => CATEGORIES.find((c) => c.id === id);

/** URL de la imagen de una palabra o categoría (foto propia o pictograma). */
export function imageUrl(item, key = item?.id) {
  if (item?.imageId && mediaUrls.has(item.imageId)) return mediaUrls.get(item.imageId);
  return PICTOS[key] ? `assets/pictos/${PICTOS[key]}.png` : null;
}
export const mediaUrl = (id) => mediaUrls.get(id) || null;

export async function loadStore() {
  try {
    custom = { ...emptyCustom(), ...((await dbGet('words', 'custom')) || {}) };
    const ids = await dbKeys('media');
    for (const id of ids) {
      const m = await dbGet('media', id);
      if (m?.blob) mediaUrls.set(id, URL.createObjectURL(m.blob));
    }
  } catch { /* sin almacenamiento: vocabulario por defecto */ }
  eff = applyCustom({ words: WORDS, categories: CATEGORIES }, custom);
}

/** Aplica un cambio a las personalizaciones y lo guarda. */
export async function updateCustom(fn) {
  const next = structuredClone(custom);
  fn(next);
  custom = next;
  eff = applyCustom({ words: WORDS, categories: CATEGORIES }, custom);
  await dbPut('words', custom, 'custom');
  await cleanupMedia();
}

/** Guarda un archivo (foto o audio) y devuelve su id. */
export async function addMedia(blob, kind) {
  const id = `${kind}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await dbPut('media', { blob, kind, type: blob.type }, id);
  mediaUrls.set(id, URL.createObjectURL(blob));
  return id;
}

/** Borra los archivos que ya no usa ninguna palabra ni categoría. */
async function cleanupMedia() {
  const used = new Set();
  for (const o of [...Object.values(custom.words), ...Object.values(custom.cats)]) {
    if (o.imageId) used.add(o.imageId);
    if (o.audioId) used.add(o.audioId);
  }
  for (const id of [...mediaUrls.keys()]) {
    if (used.has(id)) continue;
    URL.revokeObjectURL(mediaUrls.get(id));
    mediaUrls.delete(id);
    await dbDelete('media', id);
  }
}

// ---------- Copia de seguridad ----------

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

/** Todo lo personalizado (y los ajustes) en un objeto JSON, con los archivos incrustados. */
export async function exportData() {
  const media = {};
  for (const id of await dbKeys('media')) {
    const m = await dbGet('media', id);
    if (m?.blob) media[id] = { kind: m.kind, data: await blobToDataUrl(m.blob) };
  }
  return {
    app: 'PictoHabla', format: 1, exportedAt: new Date().toISOString(),
    custom, settings: (await dbGet('settings', 'main')) || null, media,
  };
}

/** Sustituye todo lo personalizado por el contenido de una copia. */
export async function importData(data) {
  if (data?.app !== 'PictoHabla' || !data.custom) throw new Error('El archivo no es una copia de PictoHabla');
  for (const id of await dbKeys('media')) await dbDelete('media', id);
  for (const url of mediaUrls.values()) URL.revokeObjectURL(url);
  mediaUrls.clear();
  for (const [id, m] of Object.entries(data.media || {})) {
    const blob = await (await fetch(m.data)).blob();
    await dbPut('media', { blob, kind: m.kind, type: blob.type }, id);
    mediaUrls.set(id, URL.createObjectURL(blob));
  }
  custom = { ...emptyCustom(), ...data.custom };
  eff = applyCustom({ words: WORDS, categories: CATEGORIES }, custom);
  await dbPut('words', custom, 'custom');
  if (data.settings) await dbPut('settings', data.settings, 'main');
  return data.settings;
}

/** Recuenta lo personalizado (para mostrarlo al cuidador). */
export function customSummary() {
  const ws = Object.values(custom.words);
  return {
    added: ws.filter((w) => w.custom).length,
    edited: ws.filter((w) => !w.custom).length,
    photos: ws.filter((w) => w.imageId).length + Object.values(custom.cats).filter((c) => c.imageId).length,
    recordings: ws.filter((w) => w.audioId).length,
  };
}
