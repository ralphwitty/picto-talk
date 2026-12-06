// Construcción guiada de frases: ¿Quién? → ¿Qué? (verbo) → complemento.
// Lógica pura (sin DOM) para poder probarla con tests.

import { conjugate, infinitive, agree, isPlural, nounIsPlural, joinWords, capitalize, DATIVE } from './grammar.js';

export const STEP_TITLES = {
  subject: '¿Quién?',
  verb: '¿Qué pasa?',
  complement: '¿Qué?',
  done: 'Frase lista',
};

export function emptySentence() {
  return { subject: null, negated: false, verb: null, action: null, complement: null, complementCat: null };
}

export const isEmpty = (st) => !st.subject && !st.verb && !st.negated;

/** Paso actual y categorías a mostrar. */
export function currentStep(st) {
  if (!st.subject) return { step: 'subject', cats: ['sujetos', 'personas'] };
  if (!st.verb) return { step: 'verb', cats: ['verbos'] };
  if (st.complement) return { step: 'done', cats: [] };
  let cats = (st.action || st.verb).comps || [];
  // Las acciones (infinitivos) solo tras un modal y una sola vez.
  if (st.action || !st.verb.modal) cats = cats.filter((c) => c !== 'acciones');
  if (!cats.length) return { step: 'done', cats: [] };
  return { step: 'complement', cats };
}

/** Aplica la palabra elegida y devuelve el nuevo estado. */
export function select(st, word, catId = word.cats?.[0]) {
  const { step } = currentStep(st);
  const next = { ...st };
  if (step === 'subject') next.subject = word;
  else if (step === 'verb') {
    if (word.id === 'no') next.negated = !st.negated;
    else next.verb = word;
  } else if (step === 'complement') {
    if (catId === 'acciones') next.action = word;
    else { next.complement = word; next.complementCat = catId; }
  }
  return next;
}

/** Quita el último elemento elegido. */
export function undo(st) {
  const next = { ...st };
  if (st.complement) { next.complement = null; next.complementCat = null; }
  else if (st.action) next.action = null;
  else if (st.verb) next.verb = null;
  else if (st.negated) next.negated = false;
  else next.subject = null;
  return next;
}

function subjectText(subj, dative) {
  if (!dative) return subj.text;
  if (subj.person === '1s') return 'a mí';
  if (subj.person === '2s') return 'a ti';
  return `a ${subj.text}`;
}

/**
 * Construye la frase.
 * Con verbos «ask» (poder) la frase es una pregunta: «¿Puedes encender la luz, por favor?».
 * En ese caso «yo» y «tú» no se pronuncian (spoken: false), aunque se muestran.
 * @returns {{ parts: {role:string, word:object, text:string, spoken?:boolean}[], text:string }}
 */
export function build(st, { patientGender = 'm' } = {}) {
  const parts = [];
  const subj = st.subject;
  const person = subj?.person || '3s';
  const gender = subj?.gender || patientGender;
  const verb = st.verb;
  const dative = !!verb?.dative;

  const ask = !!verb?.ask;
  if (subj) {
    const silent = ask && (person === '1s' || person === '2s');
    parts.push({ role: 'subject', word: subj, text: subjectText(subj, dative), ...(silent && { spoken: false }) });
  }
  if (st.negated) parts.push({ role: 'neg', word: { id: 'no', text: 'no', type: 'neg' }, text: 'no' });

  if (verb) {
    let text;
    if (dative) {
      const plural = st.complement && nounIsPlural(st.complement.text);
      text = `${DATIVE[person]} ${conjugate(verb.inf, plural ? '3p' : '3s')}`;
    } else {
      text = conjugate(verb.inf, person);
    }
    parts.push({ role: 'verb', word: verb, text: joinWords([text, verb.tail]) });
  }

  if (st.action) {
    parts.push({ role: 'action', word: st.action, text: joinWords([infinitive(st.action.inf, person), st.action.tail]) });
  }

  const c = st.complement;
  if (c) {
    const head = st.action || verb;
    let text = c.text;
    if (st.complementCat === 'personas') text = joinWords([head.personPrep || 'a', c.text]);
    else if (st.complementCat === 'lugares' && head.prep) text = joinWords([head.prep, c.text]);
    else if (c.type === 'adj' && !c.inv) text = agree(c.text, gender, isPlural(person));
    parts.push({ role: 'complement', word: c, text });
  }

  let text = capitalize(joinWords(parts.filter((p) => p.spoken !== false).map((p) => p.text)));
  if (ask && text) text = `¿${text}${st.action ? ', por favor' : ''}?`;
  return { parts, text };
}
