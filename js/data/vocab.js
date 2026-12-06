// Vocabulario por defecto de PictoHabla.
//
// Cada palabra:
//   id      identificador único
//   text    texto tal como aparece en la frase (con artículo si lo lleva)
//   label   (opcional) texto corto bajo el pictograma, si difiere de `text`
//   type    subject | verb | noun | adj | social | neg  (decide el color)
//   cats    categorías en las que aparece
//   kw      (opcional) palabra para buscar el pictograma en ARASAAC
//   picto   (opcional) id ARASAAC fijo (tiene prioridad sobre kw)
//
// Sujetos:  person (1s 2s 3s 1p 2p 3p), gender (m | f)
// Verbos:   inf (infinitivo), tail (complemento fijo: «lavarse los dientes»),
//           comps (categorías de complemento), modal (admite acciones),
//           dative («me duele»), prep (preposición ante lugares), personPrep
// Adjetivos: inv (invariable: «bien», «mal»)
// Frases rápidas: say (lo que se dice)

export const TYPES = {
  subject: { name: 'Personas', color: '#F9C80E', tint: '#FFF6CF' },
  verb: { name: 'Verbos', color: '#3BA55C', tint: '#E3F5E8' },
  noun: { name: 'Cosas', color: '#F28C28', tint: '#FDEBD9' },
  adj: { name: 'Cómo', color: '#3A86FF', tint: '#E1ECFF' },
  social: { name: 'Social', color: '#E64980', tint: '#FCE4EE' },
  neg: { name: 'Negación', color: '#E03131', tint: '#FFE3E3' },
};

export const CATEGORIES = [
  { id: 'sujetos', name: 'Quién', type: 'subject' },
  { id: 'verbos', name: 'Verbos', type: 'verb' },
  { id: 'acciones', name: 'Acciones', type: 'verb', picto: 32067 },
  { id: 'comida', name: 'Comida', type: 'noun', kw: 'comida' },
  { id: 'bebida', name: 'Bebida', type: 'noun', kw: 'bebida' },
  { id: 'objetos', name: 'Cosas', type: 'noun', kw: 'objeto' },
  { id: 'personas', name: 'Personas', type: 'subject', kw: 'familia', personal: true },
  { id: 'lugares', name: 'Lugares', type: 'noun', picto: 32598 },
  { id: 'cuerpo', name: 'Cuerpo', type: 'noun', kw: 'cuerpo' },
  { id: 'sensaciones', name: 'Sensaciones', type: 'noun', kw: 'sensación' },
  { id: 'estados', name: 'Cómo estoy', type: 'adj', picto: 11476 },
  { id: 'ocio', name: 'Ocio', type: 'noun', kw: 'ocio' },
  { id: 'rapidas', name: 'Frases rápidas', type: 'social' },
];

const s = (id, text, person, gender, extra = {}) =>
  ({ id, text, type: 'subject', cats: ['sujetos'], person, gender, ...extra });
const p = (id, text, gender, extra = {}) =>
  ({ id, text, type: 'subject', cats: ['personas'], person: '3s', gender, ...extra });
const n = (cat, id, text, extra = {}) => ({ id, text, type: 'noun', cats: [cat], ...extra });
const a = (id, text, extra = {}) => ({ id, text, type: 'adj', cats: ['estados'], ...extra });

export const WORDS = [
  // --- Sujetos ---
  s('yo', 'yo', '1s', null),
  s('tu', 'tú', '2s', 'm'),
  s('el', 'él', '3s', 'm'),
  s('ella', 'ella', '3s', 'f'),
  s('nosotros', 'nosotros', '1p', 'm'),
  s('ellos', 'ellos', '3p', 'm'),

  // --- Personas (sirven de sujeto y de complemento) ---
  p('mujer', 'mi mujer', 'f', { kw: 'esposa' }),
  p('marido', 'mi marido', 'm', { kw: 'esposo' }),
  p('hijo', 'mi hijo', 'm', { kw: 'hijo' }),
  p('hija', 'mi hija', 'f', { kw: 'hija' }),
  p('nieto', 'mi nieto', 'm', { kw: 'nieto' }),
  p('nieta', 'mi nieta', 'f', { kw: 'nieta' }),
  p('medico', 'el médico', 'm', { kw: 'médico' }),
  p('enfermera', 'la enfermera', 'f', { kw: 'enfermera' }),
  p('logopeda', 'la logopeda', 'f', { kw: 'logopeda' }),
  p('fisio', 'el fisio', 'm', { kw: 'fisioterapeuta' }),

  // --- Verbos principales (paso 2) ---
  { id: 'querer', text: 'querer', label: 'quiero', type: 'verb', cats: ['verbos'], inf: 'querer',
    modal: true, comps: ['acciones', 'comida', 'bebida', 'objetos'] },
  { id: 'necesitar', text: 'necesitar', label: 'necesito', type: 'verb', cats: ['verbos'], inf: 'necesitar',
    modal: true, comps: ['acciones', 'objetos', 'personas'] },
  { id: 'doler', text: 'doler', label: 'me duele', type: 'verb', cats: ['verbos'], inf: 'doler',
    dative: true, comps: ['cuerpo'], kw: 'dolor' },
  { id: 'tener', text: 'tener', label: 'tengo', type: 'verb', cats: ['verbos'], inf: 'tener',
    comps: ['sensaciones'] },
  { id: 'estar', text: 'estar', label: 'estoy', type: 'verb', cats: ['verbos'], inf: 'estar',
    comps: ['estados'] },
  { id: 'ir', text: 'ir', label: 'ir', type: 'verb', cats: ['verbos', 'acciones'], inf: 'ir',
    prep: 'a', comps: ['lugares'] },
  { id: 'comer', text: 'comer', type: 'verb', cats: ['verbos', 'acciones'], inf: 'comer', comps: ['comida'] },
  { id: 'beber', text: 'beber', type: 'verb', cats: ['verbos', 'acciones'], inf: 'beber', comps: ['bebida'] },
  { id: 'ver', text: 'ver', type: 'verb', cats: ['verbos', 'acciones'], inf: 'ver', comps: ['ocio', 'personas'] },
  { id: 'llamar', text: 'llamar', type: 'verb', cats: ['verbos', 'acciones'], inf: 'llamar',
    comps: ['personas'], kw: 'llamar por teléfono' },
  { id: 'hablar', text: 'hablar', type: 'verb', cats: ['verbos', 'acciones'], inf: 'hablar',
    comps: ['personas'], personPrep: 'con' },

  // --- Acciones (infinitivos tras «quiero» / «necesito») ---
  { id: 'dormir', text: 'dormir', type: 'verb', cats: ['acciones'], inf: 'dormir' },
  { id: 'descansar', text: 'descansar', type: 'verb', cats: ['acciones'], inf: 'descansar' },
  { id: 'ducharse', text: 'ducharse', label: 'ducharme', type: 'verb', cats: ['acciones'], inf: 'ducharse', picto: 2371 },
  { id: 'lavarse_dientes', text: 'lavarse los dientes', label: 'lavarme los dientes', type: 'verb',
    cats: ['acciones'], inf: 'lavarse', tail: 'los dientes', kw: 'lavarse los dientes' },
  { id: 'vestirse', text: 'vestirse', label: 'vestirme', type: 'verb', cats: ['acciones'], inf: 'vestirse', picto: 2781 },
  { id: 'sentarse', text: 'sentarse', label: 'sentarme', type: 'verb', cats: ['acciones'], inf: 'sentarse', picto: 6611 },
  { id: 'acostarse', text: 'acostarse', label: 'acostarme', type: 'verb', cats: ['acciones'], inf: 'acostarse', picto: 4553 },
  { id: 'levantarse', text: 'levantarse', label: 'levantarme', type: 'verb', cats: ['acciones'], inf: 'levantarse', picto: 5099 },
  { id: 'pasear', text: 'pasear', type: 'verb', cats: ['acciones'], inf: 'pasear' },
  { id: 'salir', text: 'salir', type: 'verb', cats: ['acciones'], inf: 'salir' },
  { id: 'leer', text: 'leer', type: 'verb', cats: ['acciones'], inf: 'leer' },
  { id: 'escuchar_musica', text: 'escuchar música', type: 'verb', cats: ['acciones'], inf: 'escuchar',
    tail: 'música', kw: 'escuchar música' },

  // --- Comida ---
  n('comida', 'pan', 'pan'),
  n('comida', 'fruta', 'fruta'),
  n('comida', 'manzana', 'una manzana', { kw: 'manzana' }),
  n('comida', 'platano', 'un plátano', { kw: 'plátano' }),
  n('comida', 'galletas', 'galletas'),
  n('comida', 'yogur', 'un yogur', { kw: 'yogur' }),
  n('comida', 'sopa', 'sopa'),
  n('comida', 'carne', 'carne'),
  n('comida', 'pescado', 'pescado'),
  n('comida', 'ensalada', 'ensalada'),
  n('comida', 'tortilla', 'tortilla', { kw: 'tortilla de patatas' }),
  n('comida', 'queso', 'queso'),
  n('comida', 'bocadillo', 'un bocadillo', { kw: 'bocadillo' }),
  n('comida', 'helado', 'un helado', { kw: 'helado' }),
  n('comida', 'chocolate', 'chocolate'),

  // --- Bebida ---
  n('bebida', 'agua', 'agua'),
  n('bebida', 'cafe', 'café'),
  n('bebida', 'leche', 'leche'),
  n('bebida', 'zumo', 'zumo'),
  n('bebida', 'te', 'té', { kw: 'té' }),
  n('bebida', 'manzanilla', 'manzanilla', { kw: 'infusión' }),
  n('bebida', 'caldo', 'caldo'),

  // --- Cosas ---
  n('objetos', 'gafas', 'las gafas', { kw: 'gafas' }),
  n('objetos', 'movil', 'el móvil', { kw: 'teléfono móvil' }),
  n('objetos', 'mando', 'el mando', { kw: 'mando a distancia' }),
  n('objetos', 'manta', 'una manta', { kw: 'manta' }),
  n('objetos', 'almohada', 'la almohada', { kw: 'almohada' }),
  n('objetos', 'panuelo', 'un pañuelo', { kw: 'pañuelo' }),
  n('objetos', 'pastillas', 'las pastillas', { kw: 'pastillas' }),
  n('objetos', 'silla_ruedas', 'la silla de ruedas', { kw: 'silla de ruedas' }),
  n('objetos', 'baston', 'el bastón', { kw: 'bastón' }),
  n('objetos', 'ropa', 'la ropa', { kw: 'ropa' }),
  n('objetos', 'zapatos', 'los zapatos', { kw: 'zapatos' }),

  // --- Lugares (con «ir»: «al baño», «a casa») ---
  n('lugares', 'bano', 'el baño', { kw: 'baño' }),
  n('lugares', 'casa', 'casa'),
  n('lugares', 'cama', 'la cama', { kw: 'cama' }),
  n('lugares', 'calle', 'la calle', { kw: 'calle' }),
  n('lugares', 'parque', 'el parque', { kw: 'parque' }),
  n('lugares', 'cocina', 'la cocina', { kw: 'cocina' }),
  n('lugares', 'salon', 'el salón', { kw: 'salón' }),
  n('lugares', 'hospital', 'el hospital', { kw: 'hospital' }),

  // --- Cuerpo (con «me duele») ---
  n('cuerpo', 'cabeza', 'la cabeza', { kw: 'cabeza' }),
  n('cuerpo', 'garganta', 'la garganta', { kw: 'garganta' }),
  n('cuerpo', 'pecho', 'el pecho', { kw: 'pecho' }),
  n('cuerpo', 'espalda', 'la espalda', { kw: 'espalda' }),
  n('cuerpo', 'estomago', 'el estómago', { kw: 'estómago' }),
  n('cuerpo', 'brazo', 'el brazo', { kw: 'brazo' }),
  n('cuerpo', 'mano', 'la mano', { kw: 'mano' }),
  n('cuerpo', 'pierna', 'la pierna', { kw: 'pierna' }),
  n('cuerpo', 'pie', 'el pie', { kw: 'pie' }),
  n('cuerpo', 'boca', 'la boca', { kw: 'boca' }),
  n('cuerpo', 'muelas', 'las muelas', { kw: 'muela' }),
  n('cuerpo', 'oido', 'el oído', { kw: 'oído' }),
  n('cuerpo', 'ojos', 'los ojos', { kw: 'ojos' }),

  // --- Sensaciones (con «tengo») ---
  n('sensaciones', 'hambre', 'hambre'),
  n('sensaciones', 'sed', 'sed'),
  n('sensaciones', 'frio', 'frío', { picto: 35583 }),
  n('sensaciones', 'calor', 'calor'),
  n('sensaciones', 'sueno', 'sueño', { kw: 'sueño' }),
  n('sensaciones', 'miedo', 'miedo'),
  n('sensaciones', 'dolor', 'dolor'),
  n('sensaciones', 'nauseas', 'náuseas', { kw: 'náuseas' }),
  n('sensaciones', 'fiebre', 'fiebre'),

  // --- Estados (con «estoy»; concuerdan en género y número) ---
  a('bien', 'bien', { inv: true }),
  a('mal', 'mal', { inv: true }),
  a('cansado', 'cansado'),
  a('contento', 'contento'),
  a('triste', 'triste'),
  a('nervioso', 'nervioso'),
  a('enfadado', 'enfadado'),
  a('aburrido', 'aburrido'),
  a('mareado', 'mareado'),
  a('preocupado', 'preocupado'),

  // --- Ocio (con «ver») ---
  n('ocio', 'tele', 'la tele', { kw: 'televisión' }),
  n('ocio', 'pelicula', 'una película', { kw: 'película' }),
  n('ocio', 'futbol', 'el fútbol', { kw: 'fútbol' }),
  n('ocio', 'fotos', 'las fotos', { kw: 'fotografía' }),
  n('ocio', 'noticias', 'las noticias', { kw: 'noticias' }),

  // --- Frases rápidas ---
  { id: 'q_si', text: 'Sí', say: 'Sí', type: 'social', cats: ['rapidas'], kw: 'sí' },
  { id: 'q_no', text: 'No', say: 'No', type: 'neg', cats: ['rapidas'], kw: 'no' },
  { id: 'q_ayuda', text: 'Ayuda', say: 'Necesito ayuda', type: 'social', cats: ['rapidas'], kw: 'ayuda' },
  { id: 'q_bano', text: 'Baño', say: 'Quiero ir al baño', type: 'social', cats: ['rapidas'], kw: 'ir al baño' },
  { id: 'q_dolor', text: 'Dolor', say: 'Tengo dolor', type: 'social', cats: ['rapidas'], kw: 'dolor' },
  { id: 'q_gracias', text: 'Gracias', say: 'Gracias', type: 'social', cats: ['rapidas'], kw: 'gracias' },

  // --- Negación (paso del verbo) ---
  { id: 'no', text: 'no', type: 'neg', cats: [], kw: 'no' },
];
