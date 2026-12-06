import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, CATEGORIES } from '../../js/data/vocab.js';
import { applyCustom, wordsInCategory, moveInList, newWord, emptyCustom, recordingFor } from '../../js/custom.js';
import { emptySentence, select, build, currentStep } from '../../js/sentence.js';

const defaults = { words: WORDS, categories: CATEGORIES };

test('sin personalizaciones no cambia nada', () => {
  const { words, categories } = applyCustom(defaults, emptyCustom());
  assert.equal(words.length, WORDS.length);
  assert.deepEqual(categories.map((c) => c.id), CATEGORIES.map((c) => c.id));
});

test('editar, ocultar y añadir palabras', () => {
  const c = emptyCustom();
  c.words.hija = { text: 'Lucía', gender: 'f', imageId: 'img1', cats: ['comida'] };
  c.words.agua = { hidden: true };
  const maria = newWord('personas', 'subject', { text: 'María', gender: 'f' });
  c.words[maria.id] = maria;
  const { words } = applyCustom(defaults, c);
  const hija = words.find((w) => w.id === 'hija');
  assert.equal(hija.text, 'Lucía');
  assert.equal(hija.imageId, 'img1');
  assert.deepEqual(hija.cats, ['personas'], 'no se pueden cambiar las categorías de una palabra por defecto');
  assert.ok(!wordsInCategory(words, 'bebida').some((w) => w.id === 'agua'));
  assert.ok(wordsInCategory(words, 'bebida', {}, { includeHidden: true }).some((w) => w.id === 'agua'));
  assert.ok(wordsInCategory(words, 'personas').some((w) => w.text === 'María'));
});

test('ordenar palabras y categorías', () => {
  const c = emptyCustom();
  const ids = wordsInCategory(WORDS, 'bebida').map((w) => w.id);
  c.order.bebida = moveInList(ids, 'cafe', -1);
  assert.equal(wordsInCategory(WORDS, 'bebida', c.order)[0].id, 'cafe');
  c.catOrder = moveInList(CATEGORIES.map((x) => x.id), 'bebida', -1);
  const { categories } = applyCustom(defaults, c);
  assert.ok(categories.findIndex((x) => x.id === 'bebida') < categories.findIndex((x) => x.id === 'comida'));
});

test('palabras nuevas funcionan en las frases', () => {
  const maria = newWord('personas', 'subject', { text: 'María', gender: 'f' });
  const croquetas = newWord('comida', 'noun', { text: 'croquetas' });
  const cartas = newWord('acciones', 'verb', { text: 'jugar a las cartas' });
  const centro = newWord('lugares', 'noun', { text: 'el centro de día' });
  const W = Object.fromEntries(WORDS.map((w) => [w.id, w]));
  const say = (pairs) => {
    let st = emptySentence();
    for (const [w, cat] of pairs) st = select(st, w, cat);
    return build(st).text;
  };
  assert.equal(say([[maria, 'personas'], [W.estar, 'verbos'], [W.cansado, 'estados']]), 'María está cansada');
  assert.equal(say([[W.yo, 'sujetos'], [W.querer, 'verbos'], [croquetas, 'comida']]), 'Yo quiero croquetas');
  assert.equal(say([[W.yo, 'sujetos'], [W.querer, 'verbos'], [W.llamar, 'acciones'], [maria, 'personas']]), 'Yo quiero llamar a María');
  assert.equal(say([[W.yo, 'sujetos'], [W.querer, 'verbos'], [cartas, 'acciones']]), 'Yo quiero jugar a las cartas');
  assert.equal(say([[W.nosotros, 'sujetos'], [W.ir, 'verbos'], [centro, 'lugares']]), 'Nosotros vamos al centro de día');
  let st = select(select(emptySentence(), W.yo), W.querer);
  st = select(st, cartas, 'acciones');
  assert.equal(currentStep(st).step, 'done');
});

test('frase rápida nueva y grabaciones', () => {
  const q = newWord('rapidas', 'social', { text: 'Agua', say: 'Tengo sed, dame agua' });
  assert.equal(q.say, 'Tengo sed, dame agua');
  const w = { audioId: 'a1', audioText: 'Quiero' };
  assert.equal(recordingFor(w, 'quiero'), 'a1');
  assert.equal(recordingFor(w, 'quieres'), null);
});
