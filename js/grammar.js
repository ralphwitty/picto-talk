// Gramática española básica: presente de indicativo, infinitivo con pronombre,
// concordancia de adjetivos y contracciones.

export const PERSONS = ['1s', '2s', '3s', '1p', '2p', '3p'];
const IDX = Object.fromEntries(PERSONS.map((p, i) => [p, i]));

export const REFLEXIVE = { '1s': 'me', '2s': 'te', '3s': 'se', '1p': 'nos', '2p': 'os', '3p': 'se' };
export const DATIVE = { '1s': 'me', '2s': 'te', '3s': 'le', '1p': 'nos', '2p': 'os', '3p': 'les' };

// Presente de verbos irregulares o con cambio de raíz (sin «se»).
const IRREGULAR = {
  querer: 'quiero quieres quiere queremos queréis quieren',
  tener: 'tengo tienes tiene tenemos tenéis tienen',
  estar: 'estoy estás está estamos estáis están',
  ser: 'soy eres es somos sois son',
  ir: 'voy vas va vamos vais van',
  poder: 'puedo puedes puede podemos podéis pueden',
  dormir: 'duermo duermes duerme dormimos dormís duermen',
  ver: 'veo ves ve vemos veis ven',
  hacer: 'hago haces hace hacemos hacéis hacen',
  salir: 'salgo sales sale salimos salís salen',
  venir: 'vengo vienes viene venimos venís vienen',
  decir: 'digo dices dice decimos decís dicen',
  oír: 'oigo oyes oye oímos oís oyen',
  dar: 'doy das da damos dais dan',
  saber: 'sé sabes sabe sabemos sabéis saben',
  poner: 'pongo pones pone ponemos ponéis ponen',
  traer: 'traigo traes trae traemos traéis traen',
  jugar: 'juego juegas juega jugamos jugáis juegan',
  vestir: 'visto vistes viste vestimos vestís visten',
  sentar: 'siento sientas sienta sentamos sentáis sientan',
  sentir: 'siento sientes siente sentimos sentís sienten',
  acostar: 'acuesto acuestas acuesta acostamos acostáis acuestan',
  doler: 'duelo dueles duele dolemos doléis duelen',
  volver: 'vuelvo vuelves vuelve volvemos volvéis vuelven',
  encontrar: 'encuentro encuentras encuentra encontramos encontráis encuentran',
  empezar: 'empiezo empiezas empieza empezamos empezáis empiezan',
  pensar: 'pienso piensas piensa pensamos pensáis piensan',
  preferir: 'prefiero prefieres prefiere preferimos preferís prefieren',
  pedir: 'pido pides pide pedimos pedís piden',
  repetir: 'repito repites repite repetimos repetís repiten',
  merendar: 'meriendo meriendas merienda merendamos merendáis meriendan',
  almorzar: 'almuerzo almuerzas almuerza almorzamos almorzáis almuerzan',
  encender: 'enciendo enciendes enciende encendemos encendéis encienden',
  cerrar: 'cierro cierras cierra cerramos cerráis cierran',
  oler: 'huelo hueles huele olemos oléis huelen',
};

const ENDINGS = {
  ar: ['o', 'as', 'a', 'amos', 'áis', 'an'],
  er: ['o', 'es', 'e', 'emos', 'éis', 'en'],
  ir: ['o', 'es', 'e', 'imos', 'ís', 'en'],
  ír: ['o', 'es', 'e', 'imos', 'ís', 'en'],
};

/** Separa «ducharse» → { base: 'duchar', reflexive: true }. */
export function splitReflexive(inf) {
  return /(ar|er|ir|ír)se$/.test(inf) ? { base: inf.slice(0, -2), reflexive: true } : { base: inf, reflexive: false };
}

/** Presente de indicativo: conjugate('querer','1s') → 'quiero'; ('ducharse','3s') → 'se ducha'. */
export function conjugate(inf, person) {
  const { base, reflexive } = splitReflexive(inf);
  const i = IDX[person] ?? 2;
  let form;
  if (IRREGULAR[base]) {
    form = IRREGULAR[base].split(' ')[i];
  } else {
    const end = base.slice(-2);
    const endings = ENDINGS[end];
    if (!endings) return base;
    form = base.slice(0, -2) + endings[i];
  }
  return reflexive ? `${REFLEXIVE[person]} ${form}` : form;
}

/** Infinitivo tras un modal: infinitive('ducharse','1s') → 'ducharme'. */
export function infinitive(inf, person) {
  const { base, reflexive } = splitReflexive(inf);
  return reflexive ? base + REFLEXIVE[person] : base;
}

export const isPlural = (person) => person?.endsWith('p');

/** Concordancia de un adjetivo en masculino singular. */
export function agree(adj, gender = 'm', plural = false) {
  let w = adj;
  if (gender === 'f') {
    if (w.endsWith('o')) w = w.slice(0, -1) + 'a';
    else if (/(ón|or)$/.test(w)) w = w.replace(/ón$/, 'ona').replace(/or$/, 'ora');
  }
  if (plural) {
    if (/[aeiouáéó]$/.test(w)) w += 's';
    else if (w.endsWith('ón')) w = w.slice(0, -2) + 'ones';
    else w += 'es';
  }
  return w;
}

/** ¿El sintagma nominal es plural? («los pies», «las muelas»). */
export const nounIsPlural = (text) => /^(los|las|unos|unas|mis)\s/i.test(text);

/** Une palabras aplicando contracciones: «a el baño» → «al baño». */
export function joinWords(words) {
  return words
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(?<=^|\s)(a|de) el(?=\s|$)/gi, (m, prep) => (prep.toLowerCase() === 'a' ? 'al' : 'del'));
}

export const capitalize = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
