// v56: identidad de cada club: formación habitual y forma de jugar de su entrenador (club-tactics.js, sacado de la
// temporada 2026-27). Cada club registra su propia táctica en TACTICS ('c' + índice) a partir del estilo base, con su
// presión, anchura, ritmo y altura de la línea. Los clubes sin ficha (segundas divisiones inventadas) reciben una fija.
import { TACTICS } from './engine.js';
import { CLUB_TACTICS } from './club-tactics.js';

const FORMS_ANY = ['4-4-2', '4-3-3', '4-2-3-1', '4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '4-1-4-1', '5-3-2', '3-4-3', '4-3-1-2'];
const STY_ANY = ['balanced', 'possession', 'counter', 'press', 'direct'];
const rng = seed => () => (seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296;
const cache = new Map();

export function identityFor(ci) {
  if (cache.has(ci)) return cache.get(ci);
  const row = CLUB_TACTICS[ci];
  let id;
  if (row) {
    const [form, style, press, width, tempo, block, note] = row;
    id = { form, style, press, width, tempo, block, note, known: true };
  } else {
    const r = rng(ci * 104729 + 7); r();
    const style = STY_ANY[(r() * STY_ANY.length) | 0];
    id = { form: FORMS_ANY[(r() * FORMS_ANY.length) | 0], style, press: style === 'press' ? 2 : style === 'counter' ? 0 : 1, width: 0.95 + r() * 0.2, tempo: 0.85 + r() * 0.25, block: style === 'press' ? 6 : style === 'counter' ? -7 : (r() * 6 - 3) | 0, note: '', known: false };
  }
  // táctica propia: el estilo base con los matices de este entrenador
  const base = TACTICS[id.style] || TACTICS.balanced, key = 'c' + ci;
  TACTICS[key] = { ...base, name: base.name, width: id.width, tempo: id.tempo, block: id.block, press: id.press > 0 ? 1 : 0,
    // presión 2: aprieta arriba (bloque al menos medio); presión 0: espera atrás con los puntas sueltos
    outlet: id.press === 0 ? Math.max(base.outlet, 4) : base.outlet };
  id.tkey = key;
  cache.set(ci, id);
  return id;
}
