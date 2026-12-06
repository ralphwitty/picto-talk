// Prueba de interfaz en un móvil Android simulado.
//   node tests/e2e.mjs [carpeta-capturas]
// Arranca un servidor local, recorre los flujos principales y comprueba la frase.

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.argv[2];
const PORT = 8765;

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['Pixel 7'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

// Registra lo que se manda a la síntesis de voz.
await page.addInitScript(() => {
  window.__spoken = [];
  const orig = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = (u) => { window.__spoken.push(u.text); setTimeout(() => u.onend?.(), 10); };
  void orig;
});

const shot = async (name) => SHOTS && page.screenshot({ path: join(SHOTS, `${name}.png`) });
const sentence = () => page.$$eval('#strip .chip .label', (els) => els.map((e) => e.textContent).join(' '));
const tap = (sel) => page.click(sel);
const word = (id) => tap(`#board [data-word="${id}"]`);
const cat = (id) => tap(`#board [data-cat="${id}"]`);

try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForSelector('#board .tile');
  await shot('1-inicio');

  await word('yo');
  await shot('2-verbo');
  assert.equal(await page.textContent('#board [data-word="estar"] .label'), 'estoy');
  await word('querer');
  await shot('3-categorias');
  await cat('acciones');
  await word('ir');
  await shot('4-lugares');
  await word('bano');
  await page.waitForTimeout(200);
  assert.equal(await sentence(), 'yo quiero ir al baño');
  await shot('5-completa');
  await page.waitForTimeout(500);
  const spoken = await page.evaluate(() => window.__spoken);
  assert.ok(spoken.includes('Yo quiero ir al baño'), `voz: ${spoken.join(' | ')}`);

  // Práctica por sílabas
  await tap('#btn-practice');
  await page.waitForSelector('#practice[open]');
  await shot('6-practica');
  assert.equal(await page.$$eval('#pr-words .pr-word', (e) => e.length), 5);
  await page.click('#practice [data-close]');

  // Dativo + negación
  await tap('#btn-clear');
  await word('yo');
  await word('no');
  await word('doler');
  await word('ojos');
  await page.waitForTimeout(200);
  assert.equal(await sentence(), 'a mí no me duelen los ojos');

  // Concordancia con sujeto femenino
  await tap('#btn-clear');
  await word('ella');
  await word('estar');
  assert.equal(await page.textContent('#board [data-word="cansado"] .label'), 'cansada');

  // Petición: «¿Puedes encender la luz, por favor?»
  await tap('#btn-clear');
  await word('tu');
  assert.equal(await page.textContent('#board [data-word="poder"] .label'), '¿puedes?');
  await word('poder');
  await word('encender');
  await shot('8-aparatos');
  await word('luz');
  await page.waitForTimeout(500);
  assert.ok((await page.evaluate(() => window.__spoken)).includes('¿Puedes encender la luz, por favor?'));
  assert.equal(await page.textContent('#sentence-text'), '¿Puedes encender la luz, por favor?');
  await shot('9-peticion');

  // Frase rápida
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__spoken = []; });
  await tap('#quickbar [data-word="q_ayuda"]');
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => window.__spoken), ['Necesito ayuda']);

  // Ajustes: un toque corto no abre; mantener 3 s sí
  await tap('#btn-settings');
  assert.equal(await page.$('#settings[open]'), null);
  const box = await page.locator('#btn-settings').boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.waitForTimeout(3200);
  await page.mouse.up();
  await page.waitForSelector('#settings[open]');
  await shot('7-ajustes');

  // Funciona sin conexión tras la primera carga
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#board .tile img');
  const imgsOk = await page.$$eval('#board .tile img', (imgs) => Promise.all(imgs.map((i) => i.decode().then(() => true, () => false))));
  assert.ok(imgsOk.every(Boolean), 'pictogramas sin conexión');
  await ctx.setOffline(false);

  assert.deepEqual(errors, []);
  console.log('✔ e2e: todos los flujos correctos');
} catch (e) {
  console.error('✘ e2e:', e.message, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}
