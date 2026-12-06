// Personalizaciones del cuidador sobre el vocabulario por defecto (lógica pura, con tests).
//
// custom = {
//   words:    { [id]: cambios sobre una palabra por defecto, o palabra nueva completa (custom: true) },
//   cats:     { [catId]: cambios sobre una categoría (name, imageId, hidden) },
//   order:    { [catId]: [ids de palabra en el orden elegido] },
//   catOrder: [ids de categoría en el orden elegido],
// }

export const emptyCustom = () => ({ words: {}, cats: {}, order: {}, catOrder: [] });

// Campos de una palabra por defecto que el cuidador puede cambiar.
export const EDITABLE = ['text', 'label', 'say', 'gender', 'hidden', 'imageId', 'audioId', 'audioText'];

// Categorías donde se pueden añadir palabras nuevas.
export const CAN_ADD = new Set([
  'personas', 'acciones', 'comida', 'bebida', 'objetos', 'lugares', 'cuerpo', 'sensaciones',
  'estados', 'ocio', 'aparatos', 'aberturas', 'ajustar', 'rapidas',
]);
// Categorías imprescindibles para formar frases: no se pueden ocultar.
export const ESSENTIAL = new Set(['sujetos', 'verbos', 'acciones', 'rapidas']);

/** Aplica las personalizaciones al vocabulario por defecto. */
export function applyCustom({ words, categories }, custom = emptyCustom()) {
  const effWords = words.map((w) => {
    const o = custom.words[w.id];
    if (!o) return w;
    const patch = Object.fromEntries(Object.entries(o).filter(([k]) => EDITABLE.includes(k)));
    return { ...w, ...patch, edited: true };
  });
  const defaultIds = new Set(words.map((w) => w.id));
  for (const [id, w] of Object.entries(custom.words)) {
    if (w.custom && !defaultIds.has(id)) effWords.push({ ...w, id });
  }

  let effCats = categories.map((c) => ({ ...c, ...(custom.cats[c.id] || {}) }));
  if (custom.catOrder?.length) {
    const pos = (id) => { const i = custom.catOrder.indexOf(id); return i < 0 ? 1e6 : i; };
    effCats = effCats.map((c, i) => [c, i]).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(([c]) => c);
  }
  return { words: effWords, categories: effCats };
}

/** Palabras de una categoría, en el orden elegido por el cuidador. */
export function wordsInCategory(words, catId, order = {}, { includeHidden = false } = {}) {
  const list = words.filter((w) => w.cats?.includes(catId) && (includeHidden || !w.hidden));
  const ids = order[catId];
  if (!ids?.length) return list;
  const pos = (id) => { const i = ids.indexOf(id); return i < 0 ? 1e6 : i; };
  return list.map((w, i) => [w, i]).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(([w]) => w);
}

/** Mueve un elemento una posición (dir = -1 antes, +1 después) dentro de una lista de ids. */
export function moveInList(ids, id, dir) {
  const list = [...ids];
  const i = list.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  [list[i], list[j]] = [list[j], list[i]];
  return list;
}

/**
 * Crea una palabra nueva para una categoría a partir de lo que escribe el cuidador.
 * - personas: sujeto en 3.ª persona, con género
 * - acciones: «jugar a las cartas» → inf «jugar», tail «a las cartas»
 * - rapidas: etiqueta corta + frase que se dice
 */
export function newWord(catId, catType, { text, label, say, gender }) {
  const id = `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const base = { id, custom: true, cats: [catId], text: text.trim(), ...(label?.trim() && { label: label.trim() }) };
  if (catId === 'personas') return { ...base, type: 'subject', person: '3s', gender: gender || 'm' };
  if (catId === 'acciones') {
    const [inf, ...rest] = base.text.split(/\s+/);
    return { ...base, type: 'verb', inf: inf.toLowerCase(), ...(rest.length && { tail: rest.join(' ') }) };
  }
  if (catId === 'rapidas') return { ...base, type: 'social', say: (say || text).trim() };
  return { ...base, type: catType === 'adj' ? 'adj' : 'noun' };
}

/** ¿La grabación de la palabra corresponde a este texto? (se graba una forma concreta: «quiero»). */
export const norm = (t) => (t || '').toLowerCase().replace(/[¿?¡!.,]/g, '').replace(/\s+/g, ' ').trim();
export const recordingFor = (word, text) => (word?.audioId && norm(word.audioText) === norm(text) ? word.audioId : null);
