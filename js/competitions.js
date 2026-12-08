// Competiciones con un club: LIGA (8 equipos de tu liga, todos contra todos a una vuelta = 7 jornadas, con
// clasificación) y COPA (8 equipos, eliminatorias a partido único; empate = tanda de penaltis jugada).
// Tus partidos se juegan; los demás se simulan con la media de cada club. Se guarda en este móvil (gl_comp).
import { CLUBS } from './data.js';

const KEY = 'gl_comp';
let S = null;
const load = () => { if (S !== null) return S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } return S; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// marcador simulado: goles ~ Poisson con media según la diferencia de media entre clubes
function poisson(l) { let k = 0, p = Math.exp(-l), s = p; const u = Math.random(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; }
export function simMatch(a, b) {
  const d = (CLUBS[a].rating - CLUBS[b].rating) / 10;
  return [poisson(Math.max(0.3, 1.35 + d * 0.55)), poisson(Math.max(0.3, 1.35 - d * 0.55))];
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// los 7 rivales de media más cercana (la liga de tu club; si no hay bastantes, de cualquier liga)
function rivals(ci, n) {
  const same = CLUBS.map((c, i) => i).filter(i => i !== ci && CLUBS[i].league === CLUBS[ci].league);
  const pool = same.length >= n ? same : CLUBS.map((c, i) => i).filter(i => i !== ci);
  return pool.sort((a, b) => Math.abs(CLUBS[a].rating - CLUBS[ci].rating) - Math.abs(CLUBS[b].rating - CLUBS[ci].rating)).slice(0, n);
}
// todos contra todos (método del círculo): 7 jornadas de 4 partidos
function roundRobin(ids) {
  const t = ids.slice(), rounds = [];
  for (let r = 0; r < t.length - 1; r++) {
    const pairs = []; for (let i = 0; i < t.length / 2; i++) pairs.push(r % 2 ? [t[t.length - 1 - i], t[i]] : [t[i], t[t.length - 1 - i]]);
    rounds.push(pairs); t.splice(1, 0, t.pop());
  }
  return rounds;
}

export const Comp = {
  get state() { return load(); },
  start(kind, ci) {
    const teams = shuffle([ci, ...rivals(ci, 7)]);
    S = { kind, me: ci, teams, round: 0, done: false, results: [] };
    if (kind === 'league') { S.rounds = roundRobin(teams); S.table = Object.fromEntries(teams.map(t => [t, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }])); }
    else { S.bracket = [[[teams[0], teams[1]], [teams[2], teams[3]], [teams[4], teams[5]], [teams[6], teams[7]]]]; S.out = false; }
    save(); return S;
  },
  quit() { S = null; try { localStorage.removeItem(KEY); } catch (e) {} },
  // tu próximo partido: { home, away, label } (tú siempre juegas como local en el motor)
  next() {
    const s = load(); if (!s || s.done) return null;
    const pairs = s.kind === 'league' ? s.rounds[s.round] : s.bracket[s.round];
    const m = pairs.find(p => p.includes(s.me)); if (!m) return null;
    const label = s.kind === 'league' ? 'Jornada ' + (s.round + 1) + ' de ' + s.rounds.length : ['Cuartos de final', 'Semifinal', 'FINAL'][s.round];
    return { me: s.me, rival: m[0] === s.me ? m[1] : m[0], label };
  },
  get isCup() { const s = load(); return !!s && s.kind === 'cup' && !s.done; },
  // resultado de tu partido (gf, ga desde tu punto de vista; pens = [tuyos, suyos] si hubo tanda)
  result(gf, ga, pens = null) {
    const s = load(); if (!s || s.done) return null;
    const nx = this.next(); const lines = [];
    if (s.kind === 'league') {
      const add = (a, b, ga_, gb) => { const A = s.table[a], B = s.table[b]; A.p++; B.p++; A.gf += ga_; A.ga += gb; B.gf += gb; B.ga += ga_;
        if (ga_ > gb) { A.w++; B.l++; A.pts += 3; } else if (ga_ < gb) { B.w++; A.l++; B.pts += 3; } else { A.d++; B.d++; A.pts++; B.pts++; } };
      for (const [a, b] of s.rounds[s.round]) {
        if (a === s.me || b === s.me) { a === s.me ? add(a, b, gf, ga) : add(a, b, ga, gf); continue; }
        const [x, y] = simMatch(a, b); add(a, b, x, y); lines.push(CLUBS[a].short + ' ' + x + '-' + y + ' ' + CLUBS[b].short);
      }
      s.results.push({ round: s.round, rival: nx.rival, gf, ga });
      s.round++;
      if (s.round >= s.rounds.length) { s.done = true; s.pos = this.table().findIndex(r => r.id === s.me) + 1; }
    } else {
      const win = gf > ga || (gf === ga && pens && pens[0] > pens[1]);
      const winners = s.bracket[s.round].map(([a, b]) => {
        if (a === s.me || b === s.me) return win ? s.me : (a === s.me ? b : a);
        const [x, y] = simMatch(a, b), w = x > y ? a : y > x ? b : (Math.random() < 0.5 ? a : b);
        lines.push(CLUBS[a].short + ' ' + x + '-' + y + ' ' + CLUBS[b].short + (x === y ? ' (pen.)' : '')); return w;
      });
      s.results.push({ round: s.round, rival: nx.rival, gf, ga, pens });
      if (!win) { s.done = true; s.out = true; s.pos = s.round; }
      else if (s.round === 2) { s.done = true; s.champion = true; }
      else { const nxt = []; for (let i = 0; i < winners.length; i += 2) nxt.push([winners[i], winners[i + 1]]); s.bracket.push(nxt); s.round++; }
    }
    save(); return lines;
  },
  table() {
    const s = load(); if (!s || s.kind !== 'league') return [];
    return Object.entries(s.table).map(([id, r]) => ({ id: +id, ...r, dg: r.gf - r.ga })).sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
  },
};
