import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syllabify } from '../../js/syllables.js';

const cases = {
  casa: 'ca-sa', agua: 'a-gua', pañuelo: 'pa-ñue-lo', quiero: 'quie-ro', garganta: 'gar-gan-ta',
  estómago: 'es-tó-ma-go', chocolate: 'cho-co-la-te', galletas: 'ga-lle-tas', perro: 'pe-rro',
  construir: 'cons-truir', instante: 'ins-tan-te', hablar: 'ha-blar', frío: 'frí-o', leer: 'le-er',
  náuseas: 'náu-se-as', ducharme: 'du-char-me', guerra: 'gue-rra', muy: 'muy', hoy: 'hoy',
  ayuda: 'a-yu-da', bocadillo: 'bo-ca-di-llo', plátano: 'plá-ta-no', transporte: 'trans-por-te',
  Yo: 'Yo', necesito: 'ne-ce-si-to', ahora: 'a-ho-ra', huevo: 'hue-vo', pingüino: 'pin-güi-no',
  sed: 'sed', al: 'al', baño: 'ba-ño', cabeza: 'ca-be-za', enfermera: 'en-fer-me-ra',
};

for (const [word, expected] of Object.entries(cases)) {
  test(`sílabas de «${word}»`, () => assert.equal(syllabify(word).join('-'), expected));
}
