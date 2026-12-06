// Separación silábica del español.
// syllabify('pañuelo') → ['pa', 'ñue', 'lo']

const VOWELS = 'aeiouáéíóúü';
const STRONG = 'aeoáéóíú'; // las débiles acentuadas (í, ú) forman hiato
const INSEPARABLE = /^([pbcgfkt]r|dr|[pbcgfk]l)$/;

function tokenize(word) {
  const low = word.toLowerCase();
  const tokens = [];
  let i = 0;
  while (i < low.length) {
    const c = low[i];
    const next = low[i + 1] ?? '';
    const pair = c + next;
    let len = 1;
    let kind = 'C';
    if (pair === 'ch' || pair === 'll' || pair === 'rr') len = 2;
    else if ((pair === 'qu' || pair === 'gu') && 'eiéí'.includes(low[i + 2] ?? '#')) len = 2;
    else if (VOWELS.includes(c)) kind = 'V';
    else if (c === 'y' && i > 0 && !VOWELS.includes(next)) kind = 'V'; // «muy», «hoy»
    tokens.push({ text: word.slice(i, i + len), kind, strong: kind === 'V' && STRONG.includes(c) });
    i += len;
  }
  return tokens;
}

/** Devuelve la palabra dividida en sílabas (conserva mayúsculas y tildes). */
export function syllabify(word) {
  if (!word) return [];
  const tokens = tokenize(word);

  // Agrupa vocales contiguas en núcleos (diptongos/triptongos) y separa hiatos.
  const groups = []; // { kind:'V'|'C', tokens:[...] }
  for (const t of tokens) {
    const last = groups[groups.length - 1];
    if (t.kind === 'V' && last?.kind === 'V') {
      const prev = last.tokens[last.tokens.length - 1];
      if (prev.strong && t.strong) groups.push({ kind: 'V', tokens: [t] });
      else last.tokens.push(t);
    } else if (t.kind === 'C' && last?.kind === 'C') {
      last.tokens.push(t);
    } else {
      groups.push({ kind: t.kind, tokens: [t] });
    }
  }

  const nuclei = groups.map((g, i) => (g.kind === 'V' ? i : -1)).filter((i) => i >= 0);
  if (!nuclei.length) return [word];

  const syllables = nuclei.map(() => '');
  const txt = (ts) => ts.map((t) => t.text).join('');

  // Consonantes iniciales y finales.
  if (nuclei[0] > 0) syllables[0] += txt(groups[0].tokens);
  nuclei.forEach((gi, k) => {
    syllables[k] += txt(groups[gi].tokens);
    const after = groups[gi + 1];
    if (!after) return;
    if (k === nuclei.length - 1) { syllables[k] += txt(after.tokens); return; }
    if (after.kind === 'V') return; // hiato: la siguiente vocal empieza sílaba
    const cs = after.tokens;
    const pairOk = (a, b) => INSEPARABLE.test(a.text + b.text);
    let toNext;
    if (cs.length === 1) toNext = 1;
    else if (cs.length === 2) toNext = pairOk(cs[0], cs[1]) ? 2 : 1;
    else toNext = pairOk(cs[cs.length - 2], cs[cs.length - 1]) ? 2 : 1;
    syllables[k] += txt(cs.slice(0, cs.length - toNext));
    syllables[k + 1] += txt(cs.slice(cs.length - toNext));
  });
  return syllables;
}

/** Sílabas de una frase: [['yo'], ['quie','ro'], ['a','gua']]. */
export const syllabifySentence = (text) => text.split(/\s+/).filter(Boolean).map(syllabify);
