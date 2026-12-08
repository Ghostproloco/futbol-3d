import {writeProgress} from './progress-store.js';
// Competiciones con un club. Cada una se guarda por separado en este móvil (gl_comp2), así puedes llevar a la vez
// una liga, una copa y una Copa de Campeones.
//  LIGA: 8 equipos de tu liga, todos contra todos a una vuelta (7 jornadas) con clasificación.
//  COPA: 8 equipos, eliminatorias a partido único; empate = tanda de penaltis jugada.
//  COPA DE CAMPEONES: tu club y los 15 mejores de las 5 ligas. 4 grupos de 4 (3 jornadas, pasan 2), luego
//  cuartos, semifinal y final a partido único (empate = penaltis).
// Tus partidos se juegan; los demás se simulan con la media de cada club.
import { CLUBS } from './data.js';

const KEY = 'gl_comp2', OLD = 'gl_comp';
export const KINDS = ['league', 'cup', 'champ'];
export const COMP_NAME = { league: 'Liga', cup: 'Copa', champ: 'Copa de Campeones' };
export const COMP_PRIZE = { league: [1500, 800, 400], cup: 1200, champ: 3000 };   // monedas de Mi Equipo
let all = null, kind = 'league';
function loadAll() {
  if (all) return all;
  try { all = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { all = null; }
  if (!all) {
    all = {};
    try { const o = JSON.parse(localStorage.getItem(OLD) || 'null'); if (o && o.kind) all[o.kind] = o; localStorage.removeItem(OLD); } catch (e) {}
  }
  return all;
}
const save = () => { try { writeProgress(KEY, all); } catch (e) {} };
const cur = () => loadAll()[kind] || null;

// marcador simulado: goles ~ Poisson con media según la diferencia de media entre clubes
function poisson(l) { let k = 0, p = Math.exp(-l), s = p; const u = Math.random(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; }
export function simMatch(a, b) {
  const d = (CLUBS[a].rating - CLUBS[b].rating) / 10;
  return [poisson(Math.max(0.3, 1.35 + d * 0.55)), poisson(Math.max(0.3, 1.35 - d * 0.55))];
}
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = () => CLUBS.map((c, i) => i);
// los n rivales de media más cercana (la liga de tu club; si no hay bastantes, de cualquier liga)
export function rivals(ci, n) {
  const same = ids().filter(i => i !== ci && CLUBS[i].league === CLUBS[ci].league);
  const pool = same.length >= n ? same : ids().filter(i => i !== ci);
  return pool.sort((a, b) => Math.abs(CLUBS[a].rating - CLUBS[ci].rating) - Math.abs(CLUBS[b].rating - CLUBS[ci].rating)).slice(0, n);
}
// todos contra todos (método del círculo)
export function roundRobin(t0) {
  const t = t0.slice(), rounds = [];
  for (let r = 0; r < t.length - 1; r++) {
    const pairs = []; for (let i = 0; i < t.length / 2; i++) pairs.push(r % 2 ? [t[t.length - 1 - i], t[i]] : [t[i], t[t.length - 1 - i]]);
    rounds.push(pairs); t.splice(1, 0, t.pop());
  }
  return rounds;
}
export const newTable = teams => Object.fromEntries(teams.map(t => [t, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
export function addResult(table, a, b, ga, gb) {
  const A = table[a], B = table[b]; A.p++; B.p++; A.gf += ga; A.ga += gb; B.gf += gb; B.ga += ga;
  if (ga > gb) { A.w++; B.l++; A.pts += 3; } else if (ga < gb) { B.w++; A.l++; B.pts += 3; } else { A.d++; B.d++; A.pts++; B.pts++; }
}
export const sortTable = table => Object.entries(table).map(([id, r]) => ({ id: +id, ...r, dg: r.gf - r.ga })).sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || CLUBS[b.id].rating - CLUBS[a.id].rating);
const line = (a, b, x, y, pen) => CLUBS[a].short + ' ' + x + '-' + y + ' ' + CLUBS[b].short + (pen ? ' (pen.)' : '');
const KO_NAMES = ['Cuartos de final', 'Semifinal', 'FINAL'];
export const GROUPS = ['A', 'B', 'C', 'D'];

// eliminatoria de una ronda: tu partido con tu resultado, los demás simulados. Devuelve ganadores en orden.
function playKO(pairs, me, win, lines) {
  return pairs.map(([a, b]) => {
    if (a === me || b === me) return win ? me : (a === me ? b : a);
    const [x, y] = simMatch(a, b), w = x > y ? a : y > x ? b : (Math.random() < 0.5 ? a : b);
    lines.push(line(a, b, x, y, x === y)); return w;
  });
}
export const pairUp = w => { const n = []; for (let i = 0; i < w.length; i += 2) n.push([w[i], w[i + 1]]); return n; };

export const Comp = {
  use(k) { kind = KINDS.includes(k) ? k : 'league'; return this; },
  get kind() { return kind; },
  get state() { return cur(); },
  stateOf(k) { return loadAll()[k] || null; },
  start(k, ci) {
    this.use(k); loadAll();
    let S;
    if (k === 'champ') {
      // los 15 mejores de las 5 ligas (sin tu club); bombos por media: cada grupo con uno de cada bombo
      const top = ids().filter(i => i !== ci).sort((a, b) => CLUBS[b].rating - CLUBS[a].rating).slice(0, 15);
      const pots = [[], [], [], []], all16 = [ci, ...top].sort((a, b) => CLUBS[b].rating - CLUBS[a].rating);
      all16.forEach((t, i) => pots[Math.floor(i / 4)].push(t));
      const groups = [[], [], [], []];
      for (const pot of pots) { const p = shuffle(pot.slice()); p.forEach((t, g) => groups[g].push(t)); }
      const gi = groups.findIndex(g => g.includes(ci)); if (gi !== 0) [groups[0], groups[gi]] = [groups[gi], groups[0]];   // tu grupo, el A
      S = { kind: k, me: ci, teams: all16, round: 0, done: false, results: [], groups, grounds: groups.map(g => roundRobin(g)), gtables: groups.map(newTable), bracket: [] };
    } else {
      const teams = shuffle([ci, ...rivals(ci, 7)]);
      S = { kind: k, me: ci, teams, round: 0, done: false, results: [] };
      if (k === 'league') { S.rounds = roundRobin(teams); S.table = newTable(teams); }
      else { S.bracket = [pairUp(teams)]; S.out = false; }
    }
    all[k] = S; save(); return S;
  },
  quit() { loadAll(); delete all[kind]; save(); },
  // tu próximo partido: { me, rival, label }
  next() {
    const s = cur(); if (!s || s.done) return null;
    let pairs, label;
    if (s.kind === 'league') { pairs = s.rounds[s.round]; label = 'Jornada ' + (s.round + 1) + ' de ' + s.rounds.length; }
    else if (s.kind === 'cup') { pairs = s.bracket[s.round]; label = KO_NAMES[s.round]; }
    else if (s.round < 3) { pairs = s.grounds[0][s.round]; label = 'Grupo A · Jornada ' + (s.round + 1) + ' de 3'; }
    else { pairs = s.bracket[s.round - 3]; label = KO_NAMES[s.round - 3]; }
    const m = pairs.find(p => p.includes(s.me)); if (!m) return null;
    return { me: s.me, rival: m[0] === s.me ? m[1] : m[0], label };
  },
  // ¿el próximo partido es eliminatorio? (empate = penaltis)
  get isKO() { const s = cur(); return !!s && !s.done && (s.kind === 'cup' || (s.kind === 'champ' && s.round >= 3)); },
  get isCup() { return this.isKO; },
  // resultado de tu partido (gf, ga desde tu punto de vista; pens = [tuyos, suyos] si hubo tanda).
  // Devuelve los otros resultados simulados (texto).
  result(gf, ga, pens = null) {
    const s = cur(); if (!s || s.done) return null;
    const nx = this.next(), lines = [];
    const win = gf > ga || (gf === ga && pens && pens[0] > pens[1]);
    if (s.kind === 'league') {
      for (const [a, b] of s.rounds[s.round]) {
        if (a === s.me || b === s.me) { a === s.me ? addResult(s.table, a, b, gf, ga) : addResult(s.table, a, b, ga, gf); continue; }
        const [x, y] = simMatch(a, b); addResult(s.table, a, b, x, y); lines.push(line(a, b, x, y));
      }
      s.results.push({ round: s.round, rival: nx.rival, gf, ga });
      s.round++;
      if (s.round >= s.rounds.length) { s.done = true; s.pos = sortTable(s.table).findIndex(r => r.id === s.me) + 1; s.champion = s.pos === 1; }
    } else if (s.kind === 'cup') {
      const winners = playKO(s.bracket[s.round], s.me, win, lines);
      s.results.push({ round: s.round, rival: nx.rival, gf, ga, pens });
      if (!win) { s.done = true; s.out = true; s.pos = s.round; }
      else if (s.round === 2) { s.done = true; s.champion = true; }
      else { s.bracket.push(pairUp(winners)); s.round++; }
    } else if (s.round < 3) {                                  // Copa de Campeones, fase de grupos
      s.groups.forEach((g, gi) => {
        for (const [a, b] of s.grounds[gi][s.round]) {
          if (a === s.me || b === s.me) { a === s.me ? addResult(s.gtables[gi], a, b, gf, ga) : addResult(s.gtables[gi], a, b, ga, gf); continue; }
          const [x, y] = simMatch(a, b); addResult(s.gtables[gi], a, b, x, y); if (gi === 0) lines.push(line(a, b, x, y));
        }
      });
      s.results.push({ round: s.round, rival: nx.rival, gf, ga });
      s.round++;
      if (s.round === 3) {
        const T = s.gtables.map(sortTable), pos = T[0].findIndex(r => r.id === s.me) + 1;
        s.groupPos = pos;
        // cruces: 1ºA-2ºB, 1ºB-2ºA, 1ºC-2ºD, 1ºD-2ºC
        s.bracket = [[[T[0][0].id, T[1][1].id], [T[1][0].id, T[0][1].id], [T[2][0].id, T[3][1].id], [T[3][0].id, T[2][1].id]]];
        if (pos > 2) { s.done = true; s.out = true; s.pos = 'grupos'; }
        lines.push('Pasan: ' + T.map((t, i) => GROUPS[i] + ' ' + CLUBS[t[0].id].short + ', ' + CLUBS[t[1].id].short).join(' · '));
      }
    } else {                                                   // Copa de Campeones, eliminatorias
      const r = s.round - 3, winners = playKO(s.bracket[r], s.me, win, lines);
      s.results.push({ round: s.round, rival: nx.rival, gf, ga, pens });
      if (!win) { s.done = true; s.out = true; s.pos = r; }
      else if (r === 2) { s.done = true; s.champion = true; }
      else { s.bracket.push(pairUp(winners)); s.round++; }
    }
    if (s.done && !s.paid) { s.prize = this.prize(s); s.paid = true; lines.prize = s.prize; }   // se cobra una sola vez
    save(); return lines;
  },
  // premio en monedas al terminar (lo cobra main.js en Mi Equipo)
  prize(s = cur()) {
    if (!s || !s.done) return 0;
    if (s.kind === 'league') return COMP_PRIZE.league[s.pos - 1] || 150;
    if (s.champion) return COMP_PRIZE[s.kind];
    return s.kind === 'champ' ? (s.pos === 'grupos' ? 200 : [500, 900, 1500][s.pos]) : [150, 300, 600][s.pos];
  },
  table() { const s = cur(); return s && s.kind === 'league' ? sortTable(s.table) : []; },
  groupTables() { const s = cur(); return s && s.kind === 'champ' ? s.gtables.map(sortTable) : []; },
};
