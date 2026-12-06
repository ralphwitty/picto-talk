// Prueba de interfaz en un móvil Android simulado.
//   node tests/e2e.mjs [carpeta-capturas]
// Arranca un servidor local, recorre los flujos principales y comprueba la frase.

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.argv[2];
const PORT = 8765;

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

// Micrófono simulado para probar las grabaciones.
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
const page = await ctx.newPage();
page.on('dialog', (d) => d.accept());
// ARASAAC simulado: cualquier dibujo es el pictograma del agua.
const FAKE_PNG = readFileSync(join(ROOT, 'assets/pictos', readFileSync(join(ROOT, 'js/data/pictos.js'), 'utf8').match(/"agua": (\d+)/)[1] + '.png'));
await ctx.route('https://api.arasaac.org/**', (r) => r.fulfill({ json: [{ _id: 111 }, { _id: 222 }], headers: { 'access-control-allow-origin': '*' } }));
await ctx.route('https://static.arasaac.org/**', (r) => r.fulfill({ body: FAKE_PNG, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }));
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

  // ---------- Modo cuidador ----------
  await tap('#btn-edit-vocab');
  await page.waitForSelector('body.editing');
  await shot('10-editar');
  await tap('#board [data-edit-cat="personas"]');
  await tap('#board [data-action="add-word"]');
  await page.waitForSelector('#editor[open]');
  await page.fill('#editor-body input[name="text"]', 'María');
  await page.setInputFiles('#editor-body input[data-role="gallery"]', join(ROOT, 'assets/icons/icon-192.png'));
  await page.waitForSelector('#editor-body .ed-preview img[src^="blob:"]');
  await tap('#editor-body [data-action="record"]');
  await page.waitForSelector('#editor-body .rec.recording');
  await page.waitForTimeout(1200);
  await tap('#editor-body [data-action="record"]');
  await page.waitForSelector('#editor-body .ed-audio button:has-text("Escuchar"):visible');
  await shot('11-nueva-persona');
  await tap('#editor-body [data-action="save"]');
  await page.waitForSelector('#editor', { state: 'hidden' });
  const mariaId = await page.getAttribute('#board .tile:has-text("María")', 'data-word');
  assert.ok(mariaId?.startsWith('u_'), 'María añadida');

  // Esconder «agua»
  await tap('#btn-back');
  await tap('#board [data-edit-cat="bebida"]');
  await word('agua');
  await page.check('#editor-body input[name="hidden"]');
  await tap('#editor-body [data-action="save"]');
  await page.waitForSelector('#board [data-word="agua"].hidden-item');

  // Foto de ARASAAC para una frase rápida
  await tap('#btn-back');
  await tap('#board [data-edit-cat="rapidas"]');
  await word('q_gracias');
  await tap('#editor-body [data-action="search"]');
  await tap('#editor-body [data-picto="222"]');
  await page.waitForSelector('#editor-body .ed-preview img[src^="blob:"]');
  await tap('#editor-body [data-action="save"]');
  await tap('#btn-done');
  await page.waitForSelector('body:not(.editing)');
  assert.match(await page.getAttribute('#quickbar [data-word="q_gracias"] img', 'src'), /^blob:/);

  // María aparece como sujeto, con su foto y su voz grabada
  await page.evaluate(() => { window.__spoken = []; });
  assert.match(await page.getAttribute(`#board [data-word="${mariaId}"] img`, 'src'), /^blob:/);
  await word(mariaId);
  await word('estar');
  await word('cansado');
  await page.waitForTimeout(400);
  assert.equal(await sentence(), 'María está cansada');
  const spoken2 = await page.evaluate(() => window.__spoken);
  assert.ok(!spoken2.includes('María'), `María suena con la grabación: ${spoken2.join(' | ')}`);
  await page.waitForTimeout(1500);
  assert.ok((await page.evaluate(() => window.__spoken)).includes('María está cansada'));
  // …y como persona a la que llamar
  await tap('#btn-clear');
  await word('yo'); await word('querer'); await cat('acciones'); await word('llamar');
  await word(mariaId);
  assert.equal(await sentence(), 'yo quiero llamar a María');
  // «agua» ya no se ofrece
  await tap('#btn-clear');
  await word('yo'); await word('querer'); await cat('bebida');
  assert.equal(await page.$('#board [data-word="agua"]'), null);
  await tap('#btn-clear');

  // Copia de seguridad: exportar aquí e importar en «otro móvil»
  const openSettings = async (p) => {
    const b = await p.locator('#btn-settings').boundingBox();
    await p.mouse.move(b.x + 10, b.y + 10); await p.mouse.down(); await p.waitForTimeout(3200); await p.mouse.up();
    await p.waitForSelector('#settings[open]');
  };
  await openSettings(page);
  assert.match(await page.textContent('#vocab-summary'), /añadidas: 1/);
  const [download] = await Promise.all([page.waitForEvent('download'), tap('#btn-export')]);
  const backup = join(tmpdir(), 'pictohabla-e2e.json');
  await download.saveAs(backup);
  const data = JSON.parse(readFileSync(backup, 'utf8'));
  assert.equal(Object.keys(data.media).length, 3, 'foto, grabación y dibujo');
  await page.click('#settings [data-close]');

  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  const page2 = await ctx2.newPage();
  page2.on('dialog', (d) => d.accept());
  await page2.goto(`http://127.0.0.1:${PORT}/`);
  await page2.waitForSelector('#board .tile');
  await openSettings(page2);
  await page2.setInputFiles('#import-file', backup);
  await page2.waitForFunction(() => /añadidas: 1/.test(document.querySelector('#vocab-summary').textContent));
  await page2.click('#settings [data-close]');
  assert.match(await page2.getAttribute(`#board [data-word="${mariaId}"] img`, 'src'), /^blob:/);
  await page2.reload();
  await page2.waitForSelector(`#board [data-word="${mariaId}"] img[src^="blob:"]`);
  await ctx2.close();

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
