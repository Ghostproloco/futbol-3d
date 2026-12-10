import {writeProgress} from './progress-store.js';
// Modo carrera: eres el entrenador de un club temporada tras temporada (se guarda en gl_career).
//  · Cada temporada: liga de 8 (7 jornadas, la de competitions.js) y copa de 8 (cuartos, semifinal, final) intercaladas.
//  · La directiva pone un objetivo según el nivel del club; su confianza sube y baja con los resultados.
//    Si llega a 0 te despiden y la carrera termina.
//  · Tu plantilla es tuya: los jugadores tienen edad, suman partidos y goles, y al acabar la temporada los
//    jóvenes mejoran y los veteranos bajan; los de 35 o más se retiran y sube un juvenil de la cantera.
//  · Mercado: con el presupuesto fichas jugadores de otros clubes; el que sale de tu plantilla se vende.
// Tus partidos se juegan; los demás se simulan con la media de cada club (simMatch).
import { CLUBS, squad } from './data.js';
import { simMatch, rivals, roundRobin, newTable, addResult, sortTable, pairUp, shuffle } from './competitions.js';
import { afterMatch, decide, lineupFor, moraleBoost, MORALE0 } from './news.js';

const KEY = 'gl_career';
const STATS = ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk'];
const cl = v => Math.max(30, Math.min(97, Math.round(v)));
let S = null;
function load() { if (S) return S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } return S; }
const save = () => { try { writeProgress(KEY, S); } catch (e) {} };
// edad estable por jugador (17-34), sin guardar nada en data.js
const ageOf = id => 18 + ((id * 2654435761 >>> 0) % 17);
// valor de mercado en millones: sube mucho con la media y baja con la edad
export const valueOf = p => Math.max(0.3, +(Math.pow(Math.max(0, p.ovr - 55) / 10, 2.4) * (p.age <= 23 ? 1.5 : p.age >= 31 ? 0.6 : 1) * 2 + 0.3).toFixed(1));
export const money = m => (m >= 10 ? Math.round(m) : m.toFixed(1).replace('.', ',')) + ' M';
// calendario: L = jornada de liga, C = ronda de copa (si sigues vivo en ella)
const CAL = ['L', 'L', 'C', 'L', 'L', 'C', 'L', 'C', 'L'];
const CUP_NAMES = ['Cuartos de copa', 'Semifinal de copa', 'FINAL de copa'];
const line = (a, b, x, y, pen) => CLUBS[a].short + ' ' + x + '-' + y + ' ' + CLUBS[b].short + (pen ? ' (pen.)' : '');

// objetivo de la directiva: según el puesto de tu club por media entre los 8 de la liga
function objectiveFor(s) {
  const rank = s.lteams.slice().sort((a, b) => CLUBS[b].rating - CLUBS[a].rating).indexOf(s.club) + 1;
  const pos = rank === 1 ? 1 : rank <= 3 ? 3 : rank <= 5 ? 4 : 6;
  return { pos, text: pos === 1 ? 'Ganar la liga' : pos === 3 ? 'Acabar entre los 3 primeros' : pos === 4 ? 'Acabar en la mitad de arriba (4º o mejor)' : 'Evitar los dos últimos puestos (6º o mejor)' };
}
function newSeason(s) {
  const teams = shuffle([s.club, ...rivals(s.club, 7)]);
  s.lteams = teams; s.rounds = roundRobin(teams); s.table = newTable(teams); s.lround = 0;
  s.bracket = [pairUp(shuffle([s.club, ...rivals(s.club, 7)]))]; s.cround = 0; s.cupOut = false; s.cupWon = false;
  s.slot = 0; s.results = []; s.over = false; s.summary = null; s.obj = objectiveFor(s);
  for (const p of s.squad) { p.apps = 0; p.goals = 0; }
  s.market = makeMarket(s);
}
// ofertas del mercado: 8 jugadores de otros clubes cerca (o algo por encima) del nivel de tu once
function makeMarket(s) {
  const lvl = Math.round(s.squad.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11), mine = new Set(s.squad.map(p => p.id));
  const pool = [];
  for (let ci = 0; ci < CLUBS.length; ci++) if (ci !== s.club) for (const p of squad(ci)) {
    if (mine.has(p.id) || p.ovr < lvl - 3 || p.ovr > lvl + 9) continue;
    pool.push(p.id);
  }
  return shuffle(pool).slice(0, 8);
}
const fresh = p => { const q = { ...p, age: ageOf(p.id), apps: 0, goals: 0 }; delete q.ms; delete q.played; return q; };
const nextFix = s => {
  while (s.slot < CAL.length) {
    const k = CAL[s.slot];
    if (k === 'L' && s.lround < s.rounds.length) return 'L';
    if (k === 'C' && !s.cupOut && !s.cupWon && s.cround < 3) return 'C';
    s.slot++;
  }
  return s.lround < s.rounds.length ? 'L' : null;
};

// juvenil de la cantera que ocupa el hueco de p: mismo puesto, 17 años, media algo por debajo del club, con margen para crecer
function youthFor(s, p) {
  const src = squad((s.club + 7 + s.youth * 3) % CLUBS.length).find(q => q.pos === p.pos) || p;
  const y = fresh(src); s.youth++;
  const ovr = cl(CLUBS[s.club].rating - 9 + Math.floor(Math.random() * 5)), dv = ovr - y.ovr;
  y.ovr = ovr; for (const k of STATS) y[k] = cl(y[k] + dv);
  y.age = 17; y.id = 900000 + s.youth; y.num = p.num; y.club = s.club; y.name = y.name + ' Jr.';
  y.pos = p.pos; y.role = p.role;
  return y;
}

export const Career = {
  get state() { return load(); },
  start(ci) {
    S = { club: ci, season: 1, conf: 60, budget: +(Math.max(2, (CLUBS[ci].rating - 66) * 1.6)).toFixed(1), squad: squad(ci).map(fresh), history: [], fired: false, youth: 0 };
    newSeason(S); save(); return S;
  },
  quit() { S = null; try { writeProgress(KEY, null); } catch (e) {} },
  club() { const s = load(); return s ? CLUBS[s.club] : null; },
  // la plantilla que juega: 11 titulares (4-4-2 del juego) + suplentes, con sus números
  // v54: sin los lesionados (los cubre un suplente) y con el empujón de la moral del vestuario
  squad() { if (!load()) return []; const b = moraleBoost(S) + (S.train === 'tac' ? 1 : 0), L = lineupFor(S);   /* v56: semana táctica +1 */ return b ? L.map(p => { const q = { ...p, ovr: cl(p.ovr + b) }; for (const k of STATS) if (q[k] != null) q[k] = cl(q[k] + b); return q; }) : L; },
  get news() { const s = load(); return s ? s.news || [] : []; },
  get pendingNews() { const s = load(); return s && s.pending ? (s.news || []).find(n => n.id === s.pending) || null : null; },
  get morale() { const s = load(); return s ? s.morale ?? MORALE0 : MORALE0; },
  // v56: plan de entrenamiento de la semana: 'fis' (físico), 'tac' (táctico), 'tec' (técnica)
  get train() { const s = load(); return s ? s.train || 'fis' : 'fis'; },
  setTrain(k) { const s = load(); if (!s || !['fis', 'tac', 'tec'].includes(k)) return; s.train = k; save(); },
  addMorale(d) { const s = load(); if (!s) return; s.morale = Math.max(0, Math.min(100, (s.morale ?? MORALE0) + d)); save(); },
  readNews() { const s = load(); if (s && s.unread) { s.unread = 0; save(); } },
  decide(k) { const s = load(); if (!s) return null; const r = decide(s, k, youthFor); save(); return r; },
  // plan de juego elegido en las noticias para el próximo partido (se usa una vez)
  takeTactic() { const s = load(); if (!s || !s.tactic) return null; const t = s.tactic; delete s.tactic; save(); return t; },
  // próximo partido: { me, rival, label, cup }
  next() {
    const s = load(); if (!s || s.over || s.fired) return null;
    const k = nextFix(s); if (!k) return null;
    const pairs = k === 'L' ? s.rounds[s.lround] : s.bracket[s.cround], m = pairs.find(p => p.includes(s.club));
    if (!m) return null;
    return { me: s.club, rival: m[0] === s.club ? m[1] : m[0], cup: k === 'C', label: k === 'L' ? 'Liga · Jornada ' + (s.lround + 1) + ' de 7' : CUP_NAMES[s.cround] };
  },
  get isKO() { const n = this.next(); return !!(n && n.cup); },
  // resultado de tu partido. scorers: ids de tus goleadores (uno por gol); played: ids de los que jugaron.
  result(gf, ga, pens = null, scorers = [], played = [], hurt = []) {
    const s = load(), nx = this.next(); if (!nx) return null;
    const lines = [], win = gf > ga || (gf === ga && pens && pens[0] > pens[1]);
    for (const id of played) { const p = s.squad.find(q => q.id === id); if (p) p.apps++; }
    for (const id of scorers) { const p = s.squad.find(q => q.id === id); if (p) p.goals++; }
    // confianza: según lo esperado (rival mejor = la derrota pesa menos y la victoria más)
    const d = (CLUBS[nx.rival].rating - CLUBS[s.club].rating) / 4;
    s.conf = Math.max(0, Math.min(100, Math.round(s.conf + (win ? 5 + Math.max(0, d) : gf === ga ? 1 + d / 2 : -6 + Math.max(0, d)) * (nx.cup ? 1.2 : 1))));
    if (!nx.cup) {
      for (const [a, b] of s.rounds[s.lround]) {
        if (a === s.club || b === s.club) { a === s.club ? addResult(s.table, a, b, gf, ga) : addResult(s.table, a, b, ga, gf); continue; }
        const [x, y] = simMatch(a, b); addResult(s.table, a, b, x, y); lines.push(line(a, b, x, y));
      }
      s.lround++;
    } else {
      const winners = s.bracket[s.cround].map(([a, b]) => {
        if (a === s.club || b === s.club) return win ? s.club : (a === s.club ? b : a);
        const [x, y] = simMatch(a, b), w = x > y ? a : y > x ? b : (Math.random() < 0.5 ? a : b);
        lines.push(line(a, b, x, y, x === y)); return w;
      });
      if (!win) s.cupOut = true;
      else if (s.cround === 2) { s.cupWon = true; s.conf = Math.min(100, s.conf + 10); }
      else { s.bracket.push(pairUp(winners)); s.cround++; }
    }
    s.results.push({ rival: nx.rival, gf, ga, pens, cup: nx.cup });
    // v54: noticias del mánager (lesiones, rachas, ofertas, prensa) y moral
    { const n0 = s.newsN || 0; afterMatch(s, s.results[s.results.length - 1], scorers.map(id => (s.squad.find(q => q.id === id) || {}).name).filter(Boolean), { played, hurt }); lines.news = (s.newsN || 0) - n0; }
    s.slot++;
    if (s.conf <= 0) { s.fired = true; lines.fired = true; }
    else if (!this.next()) { s.over = true; lines.summary = this.closeSeason(); }
    save(); return lines;
  },
  table() { const s = load(); return s ? sortTable(s.table) : []; },
  // fin de temporada: objetivo, premios, evolución de la plantilla, retiradas y juveniles
  closeSeason() {
    const s = load(), pos = sortTable(s.table).findIndex(r => r.id === s.club) + 1, ok = pos <= s.obj.pos;
    const prize = +([12, 8, 6, 4, 3, 2.5, 2, 1.5][pos - 1] + (s.cupWon ? 6 : 0)).toFixed(1);
    s.budget = +(s.budget + prize).toFixed(1);
    s.conf = Math.max(0, Math.min(100, s.conf + (ok ? 15 : -20) + (pos === 1 ? 10 : 0)));
    const changes = [], retired = [], youth = [];
    for (const p of s.squad) {
      const a = p.age, base = a <= 21 ? 3 : a <= 24 ? 2 : a <= 28 ? 1 : a <= 30 ? 0 : a <= 32 ? -1 : -3;
      const form = p.apps >= 6 ? 1 : p.apps === 0 && a <= 24 ? -1 : 0;
      const dv = Math.max(-4, Math.min(4, base + form + (Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0)));
      if (dv) { p.ovr = cl(p.ovr + dv); for (const k of STATS) p[k] = cl(p[k] + dv); changes.push({ name: p.name, dv, ovr: p.ovr }); }
      p.age++;
    }
    for (let i = 0; i < s.squad.length; i++) {
      const p = s.squad[i];
      if (p.age < 35) continue;
      retired.push(p.name);
      const y = youthFor(s, p); s.squad[i] = y; youth.push(y.name);
    }
    const sum = { season: s.season, pos, obj: s.obj.text, ok, cupWon: s.cupWon, cupRound: s.cupWon ? 3 : s.cround, prize, changes, retired, youth,
      top: s.squad.slice().sort((a, b) => b.goals - a.goals)[0] };
    if (s.conf <= 0) { s.fired = true; sum.fired = true; }
    s.summary = sum; s.history.push({ season: s.season, pos, cup: s.cupWon, ok });
    return sum;
  },
  // pasar a la siguiente temporada (tras ver el resumen)
  nextSeason() { const s = load(); if (!s || !s.over) return; s.season++; newSeason(s); save(); },
  // fichar: el jugador del mercado sustituye en tu plantilla a `outId` (mismo hueco), que se vende por su valor
  market() { const s = load(); return s ? s.market.map(id => ({ ...fresh(squad(Math.floor(id / 100))[id % 100]), price: 0 })).map(p => (p.price = valueOf(p), p)) : []; },
  sign(id, outId) {
    const s = load(); if (!s) return { ok: false, why: 'Sin carrera' };
    const src = squad(Math.floor(id / 100))[id % 100]; if (!src || !s.market.includes(id)) return { ok: false, why: 'Ya no está en el mercado' };
    const i = s.squad.findIndex(p => p.id === outId); if (i < 0) return { ok: false, why: 'Elige a quién sustituye' };
    const inP = fresh(src), out = s.squad[i], price = valueOf(inP), sale = +(valueOf(out) * 0.8).toFixed(1);
    if (s.budget + sale < price) return { ok: false, why: 'No hay presupuesto (' + money(s.budget) + ' + venta ' + money(sale) + ')' };
    if ((inP.role === 'GK') !== (out.role === 'GK')) return { ok: false, why: 'Un portero sólo puede sustituir a otro portero' };
    s.budget = +(s.budget + sale - price).toFixed(1);
    inP.num = out.num; inP.pos = out.pos; inP.club = s.club;
    s.squad[i] = inP; s.market = s.market.filter(x => x !== id); save();
    return { ok: true, price, sale, out: out.name, in: inP.name };
  },
  // cambiar el orden de la plantilla (titular ↔ suplente)
  swap(a, b) { const s = load(); if (!s) return; const i = s.squad.findIndex(p => p.id === a), j = s.squad.findIndex(p => p.id === b); if (i < 0 || j < 0) return;
    const A = s.squad[i], B = s.squad[j]; if ((A.role === 'GK') !== (B.role === 'GK')) return false; [A.num, B.num] = [B.num, A.num]; [A.pos, B.pos] = [B.pos, A.pos]; s.squad[i] = B; s.squad[j] = A; save(); return true; },
};
