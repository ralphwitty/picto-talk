#!/usr/bin/env node
// Busca en ARASAAC el pictograma de cada palabra y categoría del vocabulario,
// lo descarga en assets/pictos/ y genera js/data/pictos.js.
//
//   node scripts/fetch-pictos.mjs            (solo lo que falta)
//   node scripts/fetch-pictos.mjs --refresh  (vuelve a buscar todo)
//   node scripts/fetch-pictos.mjs --sheet out.html  (hoja de revisión visual)

import { writeFile, mkdir, access, readFile, readdir, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDS, CATEGORIES } from '../js/data/vocab.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'assets/pictos');
const MAP_FILE = join(ROOT, 'js/data/pictos.js');
const API = 'https://api.arasaac.org/v1/pictograms/es';
const IMG = (id) => `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;

const args = process.argv.slice(2);
const refresh = args.includes('--refresh');
const sheetIdx = args.indexOf('--sheet');

const stripArticle = (t) => t.replace(/^(el|la|los|las|un|una|mi)\s+/i, '');

async function exists(f) { try { await access(f); return true; } catch { return false; } }

async function loadMap() {
  if (refresh || !(await exists(MAP_FILE))) return {};
  const src = await readFile(MAP_FILE, 'utf8');
  return JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
}

async function search(kw) {
  for (const mode of ['bestsearch', 'search']) {
    const res = await fetch(`${API}/${mode}/${encodeURIComponent(kw)}`);
    if (res.ok) {
      const list = await res.json();
      if (list.length) return list[0]._id;
    }
  }
  return null;
}

async function download(id) {
  const file = join(OUT_DIR, `${id}.png`);
  if (await exists(file)) return;
  const res = await fetch(IMG(id));
  if (!res.ok) throw new Error(`descarga ${id}: HTTP ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

const items = [
  ...WORDS.map((w) => ({ key: w.id, label: w.label || w.text, picto: w.picto, kw: w.kw || stripArticle(w.text) })),
  ...CATEGORIES.filter((c) => c.kw || c.picto).map((c) => ({ key: `cat:${c.id}`, label: c.name, picto: c.picto, kw: c.kw })),
];

await mkdir(OUT_DIR, { recursive: true });
const map = await loadMap();
const missing = [];
for (const it of items) {
  let id = it.picto ?? map[it.key];
  if (!id) id = await search(it.kw);
  if (!id) { missing.push(`${it.key} («${it.kw}»)`); continue; }
  await download(id);
  map[it.key] = id;
}
for (const k of Object.keys(map)) if (!items.some((it) => it.key === k)) delete map[k];

const body = JSON.stringify(map, Object.keys(map).sort(), 2);
await writeFile(MAP_FILE,
  `// Generado por scripts/fetch-pictos.mjs — palabra → id de pictograma ARASAAC.\n` +
  `export const PICTOS = ${body};\n`);
const used = new Set(Object.values(map).map((id) => `${id}.png`));
for (const f of await readdir(OUT_DIR)) if (!used.has(f)) await unlink(join(OUT_DIR, f));
console.log(`${Object.keys(map).length} pictogramas listos.`);
if (missing.length) console.log(`Sin resultado: ${missing.join(', ')}`);

if (sheetIdx >= 0) {
  const cells = items.filter((it) => map[it.key]).map((it) =>
    `<figure><img src="${join(OUT_DIR, `${map[it.key]}.png`)}"><figcaption>${it.key}<br>${it.label} · ${map[it.key]}</figcaption></figure>`);
  await writeFile(args[sheetIdx + 1], `<!doctype html><meta charset="utf-8"><style>
    body{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;font:11px sans-serif;margin:4px}
    figure{margin:0;border:1px solid #ccc;text-align:center}img{width:100%}</style>${cells.join('')}`);
}
