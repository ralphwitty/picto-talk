#!/usr/bin/env node
// Genera sw-manifest.js: lista de ficheros que el service worker guarda para uso offline,
// con una versión que cambia cuando cambia cualquiera de ellos.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const INCLUDE = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets'];
const SKIP = /\.(svg|md)$|\/\./;

async function walk(p) {
  const abs = join(ROOT, p);
  try {
    const entries = await readdir(abs, { withFileTypes: true });
    return (await Promise.all(entries.map((e) => walk(join(p, e.name))))).flat();
  } catch { return [p]; }
}

const VERSION_FILE = 'js/version.js';
const files = (await Promise.all(INCLUDE.map(walk))).flat().filter((f) => !SKIP.test(f)).sort();
if (!files.includes(VERSION_FILE)) files.push(VERSION_FILE);
const hash = createHash('sha256');
for (const f of files) if (f !== VERSION_FILE) hash.update(f).update(await readFile(join(ROOT, f)));
const version = hash.digest('hex').slice(0, 7);
await writeFile(join(ROOT, VERSION_FILE), `// Generado por scripts/gen-sw-manifest.mjs.\nexport const VERSION = '${version}';\n`);
await writeFile(join(ROOT, 'sw-manifest.js'),
  `// Generado por scripts/gen-sw-manifest.mjs — no editar a mano.\n` +
  `self.VERSION = '${version}';\nself.ASSETS = ${JSON.stringify(files.map((f) => relative(ROOT, join(ROOT, f))), null, 2)};\n`);
console.log(`sw-manifest.js: ${files.length} ficheros, versión ${version}`);
