import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conjugate, infinitive, agree, joinWords } from '../../js/grammar.js';

test('conjugación regular', () => {
  assert.equal(conjugate('necesitar', '1s'), 'necesito');
  assert.equal(conjugate('beber', '3p'), 'beben');
  assert.equal(conjugate('vivir', '1p'), 'vivimos');
});

test('conjugación irregular', () => {
  assert.equal(conjugate('querer', '1s'), 'quiero');
  assert.equal(conjugate('ir', '3s'), 'va');
  assert.equal(conjugate('tener', '2s'), 'tienes');
  assert.equal(conjugate('estar', '1p'), 'estamos');
});

test('verbos pronominales', () => {
  assert.equal(conjugate('ducharse', '1s'), 'me ducho');
  assert.equal(conjugate('acostarse', '3s'), 'se acuesta');
  assert.equal(infinitive('ducharse', '1s'), 'ducharme');
  assert.equal(infinitive('sentarse', '1p'), 'sentarnos');
  assert.equal(infinitive('comer', '1s'), 'comer');
});

test('concordancia de adjetivos', () => {
  assert.equal(agree('cansado', 'f'), 'cansada');
  assert.equal(agree('cansado', 'm', true), 'cansados');
  assert.equal(agree('triste', 'f', true), 'tristes');
});

test('contracciones', () => {
  assert.equal(joinWords(['ir', 'a el baño']), 'ir al baño');
  assert.equal(joinWords(['a', 'él']), 'a él');
  assert.equal(joinWords(['a', 'ella']), 'a ella');
});
