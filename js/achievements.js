import {writeProgress} from './progress-store.js';
// Logros: retos permanentes que dan monedas de Mi Equipo una sola vez (se guardan en gl_ach).
// main.js llama a Ach.check(ctx) al acabar cada partido (y en los momentos especiales) con lo que ha pasado.
const KEY = 'gl_ach';
export const ACH = [
  { id: 'gol', icon: '⚽', name: 'Primer gol', desc: 'Marca un gol en cualquier partido.', coins: 100, t: c => c.gf > 0 },
  { id: 'cero', icon: '🧤', name: 'Portería a cero', desc: 'Gana sin encajar ningún gol.', coins: 150, t: c => c.win && c.ga === 0 },
  { id: 'goleada', icon: '💥', name: 'Goleada', desc: 'Gana por 4 goles o más de diferencia.', coins: 250, t: c => c.gf - c.ga >= 4 },
  { id: 'hat', icon: '🎩', name: 'Hat-trick', desc: 'Un jugador tuyo marca 3 goles en un partido.', coins: 300, t: c => c.maxScorer >= 3 },
  { id: 'remontada', icon: '🔥', name: 'Remontada', desc: 'Gana un partido en el que ibas perdiendo.', coins: 300, t: c => c.win && c.wasBehind },
  { id: 'dificil', icon: '🦁', name: 'Sin miedo', desc: 'Gana un partido en dificultad Difícil.', coins: 300, t: c => c.win && c.diff === 2 },
  { id: 'lluvia', icon: '🌧', name: 'Bajo la lluvia', desc: 'Gana un partido con lluvia.', coins: 150, t: c => c.win && c.weather === 'lluvia' },
  { id: 'pens', icon: '🎯', name: 'Nervios de acero', desc: 'Gana una tanda de penaltis.', coins: 200, t: c => !!c.pens && c.pens[0] > c.pens[1] },
  { id: 'p10', icon: '📅', name: 'Habitual', desc: 'Juega 10 partidos.', coins: 200, t: c => c.played >= 10 },
  { id: 'p50', icon: '🏟', name: 'Veterano', desc: 'Juega 50 partidos.', coins: 600, t: c => c.played >= 50 },
  { id: 'liga', icon: '▤', name: 'Campeón de liga', desc: 'Gana una liga (modo Liga o Carrera).', coins: 500, t: c => c.title === 'league' },
  { id: 'copa', icon: '🏆', name: 'Campeón de copa', desc: 'Gana una copa (modo Copa o Carrera).', coins: 500, t: c => c.title === 'cup' },
  { id: 'champ', icon: '★', name: 'Rey de campeones', desc: 'Gana la Copa de Campeones.', coins: 1000, t: c => c.title === 'champ' },
  { id: 'temp', icon: '👔', name: 'Temporada completa', desc: 'Termina una temporada en Carrera sin que te despidan.', coins: 300, t: c => c.seasonDone },
  { id: 'doblete', icon: '👑', name: 'Doblete', desc: 'Gana liga y copa en la misma temporada de Carrera.', coins: 1000, t: c => c.double },
  { id: 'tuto', icon: '🎓', name: 'Alumno aplicado', desc: 'Completa el tutorial.', coins: 0, t: c => c.tutorial },
];
let S = null;
const load = () => { if (S) return S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } return S || (S = { got: {}, played: 0 }); };
const save = () => { try { writeProgress(KEY, S); } catch (e) {} };
export const Ach = {
  // ctx: { gf, ga, win, wasBehind, maxScorer, diff, weather, pens, match: true si cuenta como partido jugado, title, seasonDone, double, tutorial }
  check(ctx) {
    const s = load(); if (ctx.match) s.played++;
    const c = { ...ctx, played: s.played }, got = [];
    for (const a of ACH) if (!s.got[a.id] && a.t(c)) { s.got[a.id] = Date.now(); got.push(a); }
    save(); return got;
  },
  list() { const s = load(); return ACH.map(a => ({ ...a, done: !!s.got[a.id] })); },
  get count() { return Object.keys(load().got).length; },
  get played() { return load().played; },
};
