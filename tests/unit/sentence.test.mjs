import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS } from '../../js/data/vocab.js';
import { emptySentence, select, build, currentStep, undo } from '../../js/sentence.js';

const W = Object.fromEntries(WORDS.map((w) => [w.id, w]));
const make = (ids, opts) => {
  let st = emptySentence();
  for (const id of ids) {
    const [wid, cat] = id.split('@');
    const { cats } = currentStep(st);
    st = select(st, W[wid], cat || W[wid].cats.find((c) => cats.includes(c)) || W[wid].cats[0]);
  }
  return build(st, opts).text;
};

test('frases básicas', () => {
  assert.equal(make(['yo', 'querer', 'agua']), 'Yo quiero agua');
  assert.equal(make(['yo', 'querer', 'ir', 'bano']), 'Yo quiero ir al baño');
  assert.equal(make(['yo', 'querer', 'beber', 'agua']), 'Yo quiero beber agua');
  assert.equal(make(['nosotros', 'ir', 'casa']), 'Nosotros vamos a casa');
  assert.equal(make(['yo', 'tener', 'sed']), 'Yo tengo sed');
});

test('negación', () => {
  assert.equal(make(['yo', 'no', 'querer', 'cafe']), 'Yo no quiero café');
  assert.equal(make(['yo', 'no', 'doler', 'cabeza']), 'A mí no me duele la cabeza');
});

test('dativo con doler', () => {
  assert.equal(make(['yo', 'doler', 'cabeza']), 'A mí me duele la cabeza');
  assert.equal(make(['yo', 'doler', 'ojos']), 'A mí me duelen los ojos');
  assert.equal(make(['hija', 'doler', 'pie']), 'A mi hija le duele el pie');
  assert.equal(make(['el', 'doler', 'espalda']), 'A él le duele la espalda');
});

test('concordancia con estar', () => {
  assert.equal(make(['yo', 'estar', 'cansado']), 'Yo estoy cansado');
  assert.equal(make(['yo', 'estar', 'cansado'], { patientGender: 'f' }), 'Yo estoy cansada');
  assert.equal(make(['ella', 'estar', 'contento']), 'Ella está contenta');
  assert.equal(make(['nosotros', 'estar', 'bien']), 'Nosotros estamos bien');
});

test('personas y preposiciones', () => {
  assert.equal(make(['yo', 'querer', 'llamar', 'hija']), 'Yo quiero llamar a mi hija');
  assert.equal(make(['yo', 'necesitar', 'medico']), 'Yo necesito al médico');
  assert.equal(make(['yo', 'querer', 'hablar', 'enfermera']), 'Yo quiero hablar con la enfermera');
});

test('pronominales tras modal', () => {
  assert.equal(make(['yo', 'querer', 'ducharse']), 'Yo quiero ducharme');
  assert.equal(make(['yo', 'necesitar', 'lavarse_dientes']), 'Yo necesito lavarme los dientes');
  assert.equal(make(['ella', 'querer', 'acostarse']), 'Ella quiere acostarse');
});

test('peticiones con poder', () => {
  assert.equal(make(['tu', 'poder', 'encender', 'luz']), '¿Puedes encender la luz, por favor?');
  assert.equal(make(['tu', 'poder', 'apagar', 'tele@aparatos']), '¿Puedes apagar la tele, por favor?');
  assert.equal(make(['tu', 'poder', 'cerrar', 'persiana@aberturas']), '¿Puedes cerrar la persiana, por favor?');
  assert.equal(make(['tu', 'poder', 'bajar', 'volumen']), '¿Puedes bajar el volumen, por favor?');
  assert.equal(make(['yo', 'poder', 'ir', 'bano']), '¿Puedo ir al baño, por favor?');
  assert.equal(make(['hija', 'poder', 'abrir', 'ventana']), '¿Mi hija puede abrir la ventana, por favor?');
  assert.equal(make(['tu', 'poder']), '¿Puedes?');
  assert.equal(make(['yo', 'querer', 'apagar', 'luz']), 'Yo quiero apagar la luz');
});

test('pasos', () => {
  let st = emptySentence();
  assert.equal(currentStep(st).step, 'subject');
  st = select(st, W.yo);
  assert.equal(currentStep(st).step, 'verb');
  st = select(st, W.querer);
  assert.deepEqual(currentStep(st).cats, ['acciones', 'comida', 'bebida', 'objetos']);
  st = select(st, W.dormir, 'acciones');
  assert.equal(currentStep(st).step, 'done');
  st = undo(st);
  assert.equal(currentStep(st).step, 'complement');
  st = select(st, W.comer, 'acciones');
  assert.deepEqual(currentStep(st).cats, ['comida']);
});

test('todas las palabras tienen pictograma', async () => {
  const { PICTOS } = await import('../../js/data/pictos.js');
  const missing = WORDS.filter((w) => !PICTOS[w.id]).map((w) => w.id);
  assert.deepEqual(missing, []);
});
