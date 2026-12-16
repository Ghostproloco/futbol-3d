import { footProfile } from './technique.js';
import {SPECIAL_CARDS} from './special-cards.js';
import {TOTW_LIST,TOTW_WEEK,TOTW_PACK,TOTW_ALL,TOTW_IDS} from './totw-data.js';
import {REAL_ON} from './real.js';
import {redeemPromo} from './promo-codes.js';
import {FACILITIES,STADIUM_MAX,migrateStadium,buyUpgrade,stadiumIncome,upgradeCost,capacity,stadiumLevel,missingNeed} from './stadium.js';
import {mountStadiumPreview} from './stadium-preview.js';
import {HIREABLE,STYLES,coachBoost,hireable} from './coaches.js';
import {START_GEMS,TRAINING_MAX,GEM_OFFERS,migrateWallet,trainingCost,trainingLimit,trainPlayer,exchangeGems,matchGems} from './economy.js';
import {money} from './ui-art.js';
import {writeProgress} from './progress-store.js';
// Mi Equipo: plantilla propia con monedas, sobres, mercado y once titular (se guarda en este móvil).
import { CLUBS, POS, ALL_IDS, card, cardClub, crestURL, country, flagHTML } from './data.js';
import { fillFaces, faceKey } from './portrait.js';
import { FORMS, FORM_NAMES, fit } from './formations.js';
import { pitchHTML, miniCard } from './lineup.js';

const KEY = 'gl_my';
const BENCH_POS = ['POR', 'DFC', 'LD', 'MC', 'MI', 'DC', 'DC'];
const NUMS = [1, 3, 4, 5, 2, 11, 8, 6, 7, 9, 10, 13, 15, 12, 16, 14, 19, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
export const COLORS = ['#f6f6f6', '#111111', '#d71920', '#0047ab', '#6cabdd', '#00954c', '#ffe100', '#ff7a1a', '#7a263a', '#5b2d8e', '#ff5aa5', '#1aa3a3'];
export const PATTERNS = ['solid', 'stripes', 'hoops', 'sash', 'band', 'sleeves', 'halves'];
export const PACKS = [
  { id: 'basic', name: 'Sobre Básico', price: 500, n: 3, desc: '3 jugadores', cls: 'bronze' },
  { id: 'gold', name: 'Sobre Oro', price: 1500, n: 5, desc: '5 jugadores · todos 75+', cls: 'gold' },
  { id: 'star', name: 'Sobre Estrellas', price: 4000, n: 3, desc: '3 jugadores · uno 84+ seguro', cls: 'star' },
];

// Probabilidades de cada sobre (se enseñan en la tienda: Google Play y PEGI piden transparencia en los sobres).
// Se calculan con las mismas reglas que openPack sobre todos los jugadores que pueden salir.
const PACK_RULES = {
  basic: () => [[0.88, p => p.ovr >= 62 && p.ovr < 76], [0.12, p => p.ovr >= 78 && p.ovr < 92]],
  gold: () => [[0.85, p => p.ovr >= 75 && p.ovr < 83], [0.15, p => p.ovr >= 75 && p.ovr < 95]],
  star: i => [[1, i === 0 ? p => p.ovr >= 84 : p => p.ovr >= 76]],
};
export function packOdds(id) {
  const P = getPool(), pk = PACKS.find(p => p.id === id), slots = id === 'star' ? [0, 1] : [0];
  return slots.map(i => { const t = { star: 0, gold: 0, silver: 0, bronze: 0 };
    for (const [w, f] of PACK_RULES[id](i)) { const c = P.filter(f); c.forEach(p => t[tier(p.ovr)] += w / c.length); }
    return { label: id === 'star' ? (i === 0 ? '1.ª carta' : `Las otras ${pk.n - 1}`) : `Cada carta (${pk.n})`, t }; });
}
const pct = v => v <= 0 ? '0 %' : v < 0.001 ? '<0,1 %' : (Math.round(v * 1000) / 10).toLocaleString('es-ES') + ' %';
const TIER_NAME = { star: 'Estrella 86+', gold: 'Oro 80-85', silver: 'Plata 70-79', bronze: 'Bronce −69' };
const oddsHTML = id => `<details class="odds"><summary>Probabilidades</summary>${packOdds(id).map(o => `<div><b>${o.label}</b>${Object.entries(o.t).filter(([, v]) => v > 0).map(([k, v]) => `<span class="t-${k}">${TIER_NAME[k]} <strong>${pct(v)}</strong></span>`).join('')}</div>`).join('')}</details>`;

let pool = null;
const getPool = () => pool || (pool = ALL_IDS.map(card));
export const price = o => Math.round((40 * Math.pow(1.19, o - 60) + 50) / 10) * 10;
export const tier = o => (o >= 86 ? 'star' : o >= 80 ? 'gold' : o >= 70 ? 'silver' : 'bronze');
const pick = a => a[(Math.random() * a.length) | 0];

function fresh() {
  const P = getPool(), used = new Set(), cards = [];
  for (const pos of [...POS, ...BENCH_POS]) {
    let c = P.filter(p => p.pos === pos && p.ovr >= 64 && p.ovr <= 73 && !used.has(p.id));
    if (!c.length) c = P.filter(p => p.pos === pos && !used.has(p.id));
    const p = pick(c); used.add(p.id); cards.push(p.id);
  }
  return { coins: 2000, gems:START_GEMS, name: 'Mi Equipo', short: 'MIE', c1: '#5b2d8e', c2: '#ffe100', pattern: 'solid', cards, xi: cards.slice(0, 11), market: null, w: 0, d: 0, l: 0,
    form: '4-4-2', up: {}, div: 10, season: { p: 0, pts: 0, w: 0, d: 0, l: 0 }, daily: null, best: 10 };
}
// partidas guardadas de antes de estas funciones: se completan sin perder nada
function upgrade(s) {
  migrateWallet(s);migrateStadium(s);
  // v52: entrenador contratado y los que ya has fichado (el primero es gratis)
  if(!HIREABLE.some(c=>c.id===s.coach))s.coach='c1';
  if(!Array.isArray(s.coachesOwned))s.coachesOwned=['c1'];
  if(!s.redeemedCodes||typeof s.redeemedCodes!=='object'||Array.isArray(s.redeemedCodes))s.redeemedCodes={};
  if (!s.form || !FORMS[s.form]) s.form = '4-4-2';
  if (!s.up) s.up = {}; if (!s.div) s.div = 10; if (!s.best) s.best = s.div;
  if (!s.season) s.season = { p: 0, pts: 0, w: 0, d: 0, l: 0 };
  totwState(s);
  return s;
}

// ---------- Equipo de la Semana: cada carta se gana con su objetivo (partidos de liga de Mi Equipo) o en el sobre EDLS ----------
export const TOTW_ON = REAL_ON;
function totwState(s) {
  if (!s.totw || typeof s.totw !== 'object' || s.totw.round !== TOTW_WEEK.round) s.totw = { round: TOTW_WEEK.round, prog: {}, all: false };
  if (!s.totw.prog || typeof s.totw.prog !== 'object') s.totw.prog = {};
  return s.totw;
}
// suma de un partido para cada tipo de objetivo
export function totwAdd(gf, ga, st = {}) {
  return { win: gf > ga ? 1 : 0, goals: gf, cleanwin: gf > ga && ga === 0 ? 1 : 0, big: gf - ga >= 3 ? 1 : 0, g3: gf >= 3 ? 1 : 0,
    headers: st.headers || 0, passes: st.passes || 0, shots: st.shots || 0, tackles: st.tackles || 0,
    comeback: gf > ga && st.wasBehind ? 1 : 0, brace: (st.maxScorer || 0) >= 2 ? 1 : 0 };
}
function totwProgress(s, add, notes) {
  if (!TOTW_ON) return;
  const t = totwState(s);
  for (const e of TOTW_LIST) {
    if (s.cards.includes(e.id)) continue;
    const have = Math.min(e.n, (t.prog[e.id] || 0) + (add[e.k] || 0)); t.prog[e.id] = have;
    if (have >= e.n) { s.cards.push(e.id); notes.push('¡Carta EDLS conseguida: ' + card(e.id).name + ' ' + e.ovr + '!'); }
  }
  totwAllCheck(s, notes);
}
function totwAllCheck(s, notes) {
  const t = totwState(s);
  if (!t.all && TOTW_LIST.every(e => s.cards.includes(e.id))) { t.all = true; s.coins += TOTW_ALL.coins; s.gems += TOTW_ALL.gems; notes && notes.push('¡Equipo de la Semana completo! +' + TOTW_ALL.coins + ' monedas +' + TOTW_ALL.gems + ' gemas'); return true; }
  return false;
}

// ---------- Divisiones: 10 (la más baja) a 1. Temporada de 7 partidos en una liga de 8 (v108: suben 2, bajan 2) ----------
export const SEASON_N = 7, PROMOTE = 13, STAY = 7;
const divTarget = div => Math.round(86 - (div - 1) * 2.7);          // media de los rivales en cada división
// v108: liga de 8 equipos por división (tú + 7 clubes de media parecida), todos contra todos en 7 jornadas. Suben los 2
// primeros (en División 1 el primero es campeón) y bajan los 2 últimos. Los demás partidos de cada jornada se simulan
// con una semilla de la temporada, así que la tabla sale igual cada vez que se mira.
export const LG_N = 8, LG_UP = 2, LG_DOWN = 2;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// emparejamientos de la jornada r (método del círculo): pares de posiciones 0..7 en lg.t; la 0 eres tú
export function roundPairs(r) {
  const rest = [1, 2, 3, 4, 5, 6, 7], k = r % 7, rot = [0, ...rest.slice(k), ...rest.slice(0, k)];
  return [0, 1, 2, 3].map(i => [rot[i], rot[7 - i]]);
}
const goals = (R, lam) => { let n = 0, p = Math.exp(-lam), acc = p, u = R(); while (u > acc && n < 6) { n++; p *= lam / n; acc += p; } return n; };
function simMatch(R, ra, rb) { const d = (ra - rb) / 10; return [goals(R, Math.max(0.3, 1.35 + d)), goals(R, Math.max(0.3, 1.15 - d))]; }
const blankRow = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function addRes(row, gf, ga) { row.p++; row.gf += gf; row.ga += ga; if (gf > ga) { row.w++; row.pts += 3; } else if (gf === ga) { row.d++; row.pts++; } else row.l++; }
const lgRating = (s, i, lg) => i === 0 ? My.ovr() : (CLUBS[lg.t[i]] ? CLUBS[lg.t[i]].rating : divTarget(s.div));
// juega la jornada r: tu resultado (gf-ga) y los otros tres partidos simulados
function playRound(s, lg, r, gf, ga) {
  const R = rng(lg.seed + r * 7919);
  for (const [a, b] of roundPairs(r)) {
    if (a === 0 || b === 0) { const o = a === 0 ? b : a; addRes(lg.tab[0], gf, ga); addRes(lg.tab[o], ga, gf); continue; }
    const [x, y] = simMatch(R, lgRating(s, a, lg), lgRating(s, b, lg)); addRes(lg.tab[a], x, y); addRes(lg.tab[b], y, x);
  }
}
export function league(s) {
  const se = s.season;
  if (se.lg && se.lg.div === s.div && se.lg.t.length === LG_N) return se.lg;
  const o = divTarget(s.div), near = CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).sort((a, b) => a[1] - b[1]).slice(0, 18).map(a => a[0]);
  for (let i = near.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [near[i], near[j]] = [near[j], near[i]]; }
  const lg = se.lg = { div: s.div, t: [-1, ...near.slice(0, 7)], seed: (Math.random() * 2 ** 31) | 0, tab: Array.from({ length: LG_N }, blankRow) };
  // temporada empezada antes de la v108: se rellenan las jornadas ya jugadas con tus resultados guardados
  const log = se.log || [], res = (se.res || []).length >= (se.p || 0) ? se.res : [...Array(se.w || 0).fill('w'), ...Array(se.d || 0).fill('d'), ...Array(se.l || 0).fill('l')];
  for (let r = 0; r < (se.p || 0); r++) { const m = log[r] || (res[r] === 'w' ? { gf: 1, ga: 0 } : res[r] === 'd' ? { gf: 1, ga: 1 } : { gf: 0, ga: 1 }); playRound(s, lg, r, m.gf, m.ga); }
  return lg;
}
// clasificación: [{ i (posición en lg.t), club (índice en CLUBS o -1 = tú), ...fila }], ordenada por puntos, diferencia y goles
export function standings(s) {
  const lg = league(s);
  return lg.tab.map((row, i) => ({ i, club: lg.t[i], ...row })).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.i - b.i);
}
export const myPos = s => standings(s).findIndex(r => r.i === 0) + 1;
// ---------- Química: por jugador 0-3 (puesto, compañeros del mismo club, de la misma liga) → 0-100 el equipo ----------
// Efecto en el partido: cada titular suma (química del jugador − 1) a todas sus estadísticas (de −1 a +2).
export function chemistry(s) {
  const F = FORMS[s.form] || FORMS['4-4-2'], xi = s.xi.map(id => card(id));
  const per = xi.map((p, i) => {
    let c = fit(p.pos, F.pos[i]) === 2 ? 1 : fit(p.pos, F.pos[i]) === 1 ? 0.5 : 0;
    const sameClub = xi.filter((q, j) => j !== i && (q.clubKey||q.club)===(p.clubKey||p.club)).length;
    const sameLeague = xi.filter((q, j) => j !== i && cardClub(q).league === cardClub(p).league).length;
    c += sameClub >= 2 ? 1 : sameClub === 1 ? 0.5 : 0;
    c += sameLeague >= 4 ? 1 : sameLeague >= 2 ? 0.5 : 0;
    return Math.round(c * 2) / 2;
  });
  return { per, team: Math.round(per.reduce((a, b) => a + b, 0) / 33 * 100) };
}
// ---------- Mejorar cartas: +1 a la media y a todas las estadísticas, hasta +5 ----------
export const UP_MAX=TRAINING_MAX;
export const upCost=(id,lv)=>trainingCost(card(id).ovr,lv);
const STATS = ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk'];
function withUp(p, n) { if (!n || p.ovr>=99) return p; const q = { ...p, ovr: Math.min(99, p.ovr + n), up: n }; for (const k of STATS) q[k] = Math.min(99, p[k] + n); return q; }
export const cardOf = id => withUp(card(id), (load().up || {})[id] || 0);
// ---------- Objetivos del día: 3 por día, iguales para todo el día (dependen de la fecha) ----------
const OBJ = [
  { k: 'win', n: 1, txt: 'Gana un partido', coins: 300 },
  { k: 'goals', n: 3, txt: 'Marca 3 goles', coins: 250 },
  { k: 'goals', n: 5, txt: 'Marca 5 goles', coins: 400 },
  { k: 'clean', n: 1, txt: 'Deja la portería a cero', coins: 300 },
  { k: 'tackles', n: 6, txt: 'Roba 6 balones', coins: 200 },
  { k: 'passes', n: 40, txt: 'Da 40 pases buenos', coins: 200 },
  { k: 'shots', n: 8, txt: 'Tira 8 veces', coins: 150 },
  { k: 'played', n: 2, txt: 'Juega 2 partidos', coins: 200 },
];
const today = () => new Date().toISOString().slice(0, 10);
function dailyOf(s) {
  if (!s.daily || s.daily.day !== today()) {
    let h = 0; for (const ch of today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    // barajado con la fecha como semilla (mulberry32); se toman los 3 primeros de tipos distintos
    const rnd = () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const order = OBJ.map((_, i) => i).map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    const idx = []; for (const i of order) if (idx.length < 3 && !idx.some(j => OBJ[j].k === OBJ[i].k)) idx.push(i);
    s.daily = { day: today(), list: idx.map(i => ({ ...OBJ[i], have: 0, done: false })) };
  }
  return s.daily;
}
let S = null;
function load() {
  if (S) return S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.cards)) S = fresh();
  return upgrade(S);
}
function save() { try { writeProgress(KEY, S); } catch (e) {} }

function refreshMarket() {
  const own = new Set(load().cards);
  const P = getPool().filter(p => !own.has(p.id));
  const ids = new Set();
  while (ids.size < 24) {
    const r = Math.random(), lo = r < 0.45 ? 66 : r < 0.8 ? 74 : r < 0.95 ? 80 : 85;
    const c = P.filter(p => p.ovr >= lo && p.ovr < lo + 8);
    ids.add(pick(c.length ? c : P).id);
  }
  S.market = [...ids].sort((a, b) => card(b).ovr - card(a).ovr);
  save();
}

export const My = {
  get coins() { return load().coins; },
  get gems(){return load().gems;},
  async redeemCode(code){
    const run=()=>{
      let current=load();try{const disk=JSON.parse(localStorage.getItem(KEY)||'null');if(disk&&Array.isArray(disk.cards))current=upgrade(disk);}catch(_){}
      const result=redeemPromo(current,code);if(!result.ok){S=current;return result;}
      try{writeProgress(KEY,result.next);S=result.next;const {next,...reward}=result;return reward;}catch(_){return {ok:false,reason:'storage'};}
    };
    return typeof navigator!=='undefined'&&navigator.locks? navigator.locks.request('golazo-promo-'+(localStorage.getItem('gl_cloud_active')||'guest'),run):run();
  },
  exchangeGems(id){const next=structuredClone(load());if(!exchangeGems(next,id))return false;try{writeProgress(KEY,next);S=next;return true;}catch(_){return false;}},
  addCoins(n) { const s = load(); s.coins += Math.max(0, Math.round(n) || 0); save(); return s.coins; },
  get data() { return load(); },
  club() {
    const s = load(), light = /^#f/i.test(s.c1);
    return {
      name: s.name, short: s.short, rating: this.ovr(), c1: s.c1, c2: s.c2, shorts: s.pattern === 'solid' ? s.c2 : s.c1, socks: s.c1, pattern: s.pattern,
      away: light ? { c1: '#14213d', c2: s.c2, shorts: '#14213d', socks: '#14213d', pattern: 'solid' } : { c1: '#f6f6f6', c2: s.c1, shorts: '#f6f6f6', socks: '#f6f6f6', pattern: 'solid' },
      gk: '#2ecc71', league: -1, mine: true,
    };
  },
  // 11 titulares (en el orden de POS) + hasta 7 suplentes, con dorsales propios
  lineup() {
    const s = load(), xi = s.xi.map(id => (s.cards.includes(id) ? id : null));
    const free = s.cards.filter(id => !xi.includes(id)).sort((a, b) => card(b).ovr - card(a).ovr);
    for (let i = 0; i < 11; i++) if (xi[i] == null) xi[i] = free.shift();
    const ch = chemistry({ ...s, xi }).per;
    // titulares con su química aplicada (−1 a +2 en todo); suplentes tal cual. Las mejoras de carta, en todos.
    const list = [...xi.filter(id => id != null), ...free.slice(0, 7)].map((id, i) => {
      let p = { ...cardOf(id), num: NUMS[i] };
      if (i < 11) { const b = Math.round(ch[i] - 1); for (const k of STATS) p[k] = Math.max(1, Math.min(Math.max(99, p[k]), p[k] + b)); p.chem = ch[i]; }   // súper cartas: sin tope
      return p;
    });
    return list;
  },
  ovr() { const l = this.lineup().slice(0, 11); return Math.round(l.reduce((a, p) => a + p.ovr, 0) / Math.max(1, l.length)); },
  get form() { return load().form; },
  get chem() { return chemistry(load()).team; },
  get div() { return load().div; },
  get season() { return load().season; },
  get pos() { return myPos(load()); },
  get daily() { const s = load(), d = dailyOf(s); save(); return d; },
  // rival de la división (media objetivo de la división, ± 3)
  // v107: el rival de la próxima jornada queda guardado (se ve en «Club» antes de jugar); reroll = true elige otro
  rival(reroll = false) {
    const st = load();
    if (!reroll && st.season.p < SEASON_N) { const lg = league(st), pr = roundPairs(st.season.p).find(p => p[0] === 0 || p[1] === 0), c = lg.t[pr[0] === 0 ? pr[1] : pr[0]];
      if (CLUBS[c]) { if (st.nextRival !== c) { st.nextRival = c; st.nextRivalDiv = st.div; save(); } return c; } }   // v108: el rival es el de la jornada de liga
    if (!reroll && st.nextRival != null && CLUBS[st.nextRival] && st.nextRivalDiv === st.div) return st.nextRival;
    const o = divTarget(st.div), c = CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).filter(a => a[1] <= 3 && a[0] !== st.nextRival);
    const r = c.length ? pick(c)[0] : CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).sort((a, b) => a[1] - b[1])[0][0];
    st.nextRival = r; st.nextRivalDiv = st.div; save(); return r;
  },
  // fin de partido: monedas (más en divisiones altas), temporada y objetivos. st: { tackles, passes, shots }
  reward(gf, ga, st = {}) {
    const s = load(), r = gf > ga ? 300 : gf === ga ? 150 : 80, mult = 1 + (10 - s.div) * 0.08;
    const gate=stadiumIncome(s.stadium,gf,ga);this.lastGate=gate;
    let total=Math.round((r+25*gf)*mult)+gate.total,gems=matchGems(gf,ga);
    if (gf > ga) s.w++; else if (gf === ga) s.d++; else s.l++;
    const se = s.season; { const lg = league(s); if (se.p < SEASON_N) playRound(s, lg, se.p, gf, ga); } se.p++; se.pts += gf > ga ? 3 : gf === ga ? 1 : 0; se[gf > ga ? 'w' : gf === ga ? 'd' : 'l']++; (se.res || (se.res = [])).push(gf > ga ? 'w' : gf === ga ? 'd' : 'l');
    (se.log || (se.log = [])).push({ gf, ga, o: st.opp ?? s.nextRival ?? null }); s.nextRival = null;   // v107: marcador y rival de cada jornada
    const notes = ['Estadio: '+gate.fans.toLocaleString('es-ES')+' espectadores · taquilla y tienda +'+gate.total];
    if (se.p >= SEASON_N) {
      const before = s.div;
      const pos = myPos(s);                                                // v108: cuenta el puesto en la liga, no los puntos
      notes.push('Terminas ' + pos + 'º de ' + LG_N + ' con ' + se.pts + ' pts');
      if (pos <= LG_UP && s.div > 1) { s.div--;gems+=15; total += 1000; notes.push('¡ASCENSO a División ' + s.div + '! +1000'); }
      else if (pos === 1) { total += 1500;gems+=20; notes.push('¡Campeón de la División 1! +1500'); }
      else if (pos > LG_N - LG_DOWN && s.div < 10) { s.div++; notes.push('Descenso a División ' + s.div); }
      else notes.push('Te mantienes en División ' + s.div);
      s.best = Math.min(s.best || 10, s.div); s.lastSeason = { div: before, pts: se.pts, w: se.w, d: se.d, l: se.l, pos, log: se.log || [] };
      s.season = { p: 0, pts: 0, w: 0, d: 0, l: 0 };
    }
    const d = dailyOf(s), add = { win: gf > ga ? 1 : 0, goals: gf, clean: ga === 0 ? 1 : 0, tackles: st.tackles || 0, passes: st.passes || 0, shots: st.shots || 0, played: 1 };
    for (const o of d.list) if (!o.done) { o.have = Math.min(o.n, o.have + (add[o.k] || 0)); if (o.have >= o.n) { o.done = true; total += o.coins;gems+=3; notes.push('Objetivo: ' + o.txt + ' +' + o.coins); } }
    s.coins+=total;s.gems+=gems;totwProgress(s,totwAdd(gf,ga,st),notes);this.lastGems=gems;s.market=null;save();
    this.lastNotes = notes;
    return total;
  },
  lastNotes: [],lastGems:0,lastGate:null,
  get stadium(){return load().stadium;},
  // v52: fichar (una vez, con monedas) o volver a poner un entrenador que ya es tuyo
  hireCoach(id){const c=HIREABLE.find(x=>x.id===id);if(!c)return null;const next=structuredClone(load());const own=next.coachesOwned.includes(id);if(!own&&next.coins<c.price)return null;if(!own){next.coins-=c.price;next.coachesOwned.push(id);}next.coach=id;try{writeProgress(KEY,next);S=next;return {id,paid:own?0:c.price};}catch(_){return null;}},
  upgradeStadium(id){const next=structuredClone(load()),r=buyUpgrade(next,id);if(!r)return null;try{writeProgress(KEY,next);S=next;return r;}catch(_){return null;}},
  setForm(f) { if (FORMS[f]) { load().form = f; save(); } },
  trainCard(id){if(!load().cards.includes(id))return null;const next=structuredClone(load()),result=trainPlayer(next,card(id));if(!result)return null;try{writeProgress(KEY,next);S=next;return result;}catch(_){return null;}},
  // Kept for older callers, with the same gem-only rules as the academy.
  upgradeCard(id){return !!this.trainCard(id);},
  openPack(id) {
    const s = load(), pk = PACKS.find(p => p.id === id);
    if (!pk || s.coins < pk.price) return null;
    s.coins -= pk.price;
    const P = getPool(), out = [];
    for (let i = 0; i < pk.n; i++) {
      let c;
      if (pk.id === 'basic') { const lo = Math.random() < 0.12 ? 78 : 62; c = P.filter(p => p.ovr >= lo && p.ovr < lo + 14); }
      else if (pk.id === 'gold') c = P.filter(p => p.ovr >= 75 && p.ovr < (Math.random() < 0.15 ? 95 : 83));
      else c = i === 0 ? P.filter(p => p.ovr >= 84) : P.filter(p => p.ovr >= 76);
      const p = pick(c);
      if (s.cards.includes(p.id) || out.some(o => o.p.id === p.id)) { const v = Math.round(price(p.ovr) * 0.3); s.coins += v; out.push({ p, dup: v }); }
      else { s.cards.push(p.id); out.push({ p, dup: 0 }); }
    }
    out.sort((a, b) => a.p.ovr - b.p.ovr);   // el mejor se revela el último
    save();
    return out;
  },
  get totw() { const s = load(), t = totwState(s); return TOTW_LIST.map(e => ({ ...e, card: card(e.id), have: s.cards.includes(e.id) ? e.n : (t.prog[e.id] || 0), got: s.cards.includes(e.id) })); },
  // sobre EDLS: un jugador de la semana que no tengas; si ya los tienes todos, monedas
  openTotwPack() {
    const s = load(); if (!TOTW_ON || s.gems < TOTW_PACK.gems) return null;
    s.gems -= TOTW_PACK.gems;
    const miss = TOTW_LIST.filter(e => !s.cards.includes(e.id)), notes = [];
    let out;
    if (miss.length) { const e = pick(miss); s.cards.push(e.id); out = { p: card(e.id), dup: 0 }; }
    else { s.coins += TOTW_PACK.dupCoins; out = { p: card(pick(TOTW_LIST).id), dup: TOTW_PACK.dupCoins }; }
    totwAllCheck(s, notes); out.notes = notes; save(); return [out];
  },
  market() { if (!load().market) refreshMarket(); return S.market; },
  buy(id) {
    const s = load(), c = card(id), v = price(c.ovr);
    if (s.coins < v || s.cards.includes(id)) return false;
    s.coins -= v; s.cards.push(id); s.market = s.market.filter(x => x !== id); save(); return true;
  },
  sellValue: id => Math.round(price(card(id).ovr) * 0.4 / 10) * 10,
  sell(id) {
    const s = load();
    if (s.xi.includes(id) || s.cards.length <= 14) return false;
    s.coins += this.sellValue(id); s.cards=s.cards.filter(x=>x!==id);save(); return true;
  },
  // mejor once posible para la formación: puesto a puesto, el de más media que encaje (portero sólo en la portería)
  autoXI() {
    const s = load(), F = FORMS[s.form] || FORMS['4-4-2'], used = new Set(), xi = [];
    const val = (id, lab) => { const p = cardOf(id); if ((lab === 'POR') !== (p.pos === 'POR')) return -1e9; return p.ovr + fit(p.pos, lab) * 3; };
    const order = F.pos.map((lab, i) => i).sort((a, b) => (F.pos[a] === 'POR' ? -1 : 0) - (F.pos[b] === 'POR' ? -1 : 0));
    for (const i of order) { let best = null, bv = -1e9; for (const id of s.cards) { if (used.has(id)) continue; const v = val(id, F.pos[i]); if (v > bv) { bv = v; best = id; } } xi[i] = best; used.add(best); }
    if (xi.every(x => x != null)) { s.xi = xi; save(); }
  },
  setXI(slot, id) {
    const s = load(), j = s.xi.indexOf(id);
    if (j >= 0) s.xi[j] = s.xi[slot];
    s.xi[slot] = id; save();
  },
  set(k, v) { load()[k] = v; save(); },
  // poderes de administrador (main.js sólo los llama si Admin.on)
  adminGrant(kind) {
    const s = load();
    if (kind === 'coins') s.coins += 100000;
    else if (kind === 'gems') s.gems += 10000;
    else if (kind === 'stars') { for (const id of [...Object.keys(SPECIAL_CARDS).map(Number), ...(TOTW_ON?TOTW_IDS:[])]) if (!s.cards.includes(id)) s.cards.push(id); }
    else if (kind === 'stadium') { for (const f of FACILITIES) s.stadium[f.id] = STADIUM_MAX; }
    else if (kind === 'train') { for (const id of s.xi) s.up[id] = trainingLimit(card(id).ovr); }
    else if (kind === 'div1') { s.div = 1; s.best = 1; }
    else return false;
    save(); return true;
  },
  reset() { S = fresh(); save(); },
};

// ---------- Interfaz ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// v106: línea del puesto (color de la etiqueta en la carta, como en las cartas de los juegos de fútbol)
const posLine = pos => pos === 'POR' ? 'gk' : /^(DFC|LD|LI|CAD|CAI|DF)/.test(pos) ? 'df' : /^(MC|MD|MI|MCD|MCO|MF)/.test(pos) ? 'mf' : 'fw';
export function cardHTML(p, extra = '') {
  const stats = p.pos === 'POR' ? [['POR', p.gk], ['REF', p.def], ['VEL', p.pac], ['PAS', p.pas]] : [['VEL', p.pac], ['TIR', p.sho], ['PAS', p.pas], ['REG', p.dri], ['DEF', p.def], ['FIS', p.sta]];
  return `<div class="pc ${tier(p.ovr)}${p.ovr >= 90 && !p.super ? ' elite' : ''}${p.special&&!p.totw?' historic':''}${p.totw?' totw':''}${p.super?' super':''}">${p.super?'<i class="sfx" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></i>':''}<div class="pt"><b>${p.ovr}</b><small class="ln-${posLine(p.pos)}">${p.pos}</small><img src="${crestURL(cardClub(p), 32)}" alt="">${(c => c ? `<i class="flag" title="${c.name}">${c.flag}</i>` : '')(country(p))}</div>
    <img class="face" data-face="${faceKey(p)}" alt="">
    <div class="pn">${esc(p.name)}</div>${p.edition?`<div class="edition">${esc(p.edition)}</div>`:''}
    <div class="ps">${stats.map(([k, v]) => `<span class="${v > 99 ? 'xs ' : ''}${v >= 85 ? 'shi' : v < 60 ? 'slo' : ''}"><b>${v}</b> ${k}</span>`).join('')}</div>${(f => `<div class="pf" title="Pie bueno y estrellas de pie malo"><span>PIE</span><b>${f.foot === 'L' ? 'IZQ' : 'DER'}</b><i>${'★'.repeat(f.wf)}</i><i class="off">${'★'.repeat(5 - f.wf)}</i></div>`)(footProfile(p))}${p.super && p.skills ? `<div class="skl">${p.skills.slice(0, 2).map(k => `<span class="sk">★ ${esc(k)}</span>`).join('')}</div>` : ''}${extra}</div>`;
}
const byKey = k => card(+k.split(':')[0]);
export const faces = root => fillFaces(root, byKey);

let coachOpen=false,trainId=null,notice='',trainLock=0,codeDraft='',redeeming=false,lastRedemption=null;
let view = 'club', selSlot = null, selId = null, onPlay = null, onChange = null;
export function openMy(play, change, tab) {
  onPlay = play; onChange = change; if (tab) view = tab;
  $('mym').classList.remove('hide'); render();
}
function head() {
  const s = load();
  $('mycrest').src = crestURL(My.club(), 64);
  $('myname').textContent = s.name; $('myshort').textContent = s.short;
  $('mycoins').textContent=s.coins.toLocaleString('es-ES');$('mygems').textContent=s.gems.toLocaleString('es-ES');
  $('myovr').textContent = 'Media ' + My.ovr() + ' · Química ' + My.chem + ' · División ' + s.div + ` · ${s.w} G · ${s.d} E · ${s.l} P`;
  $('mytabs').querySelector('.tab-totw')?.classList.toggle('hide',!TOTW_ON);
  for(const b of $('mytabs').children){const selected=b.dataset.v===view;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected));}
}
function academyHTML(s){
  if(!s.cards.includes(trainId))trainId=s.xi[0]??s.cards[0];
  const base=card(trainId),p=cardOf(trainId),lv=s.up[trainId]||0,max=trainingLimit(base.ovr),cost=upCost(trainId,lv),full=lv>=max,missing=Math.max(0,cost-s.gems);
  const stats=p.pos==='POR'?[['Portería','gk'],['Reflejos','def'],['Velocidad','pac'],['Pase','pas']]:[['Velocidad','pac'],['Tiro','sho'],['Pase','pas'],['Regate','dri'],['Defensa','def'],['Físico','sta']];
  return `<div class="academy-header"><div><small class="overline">CENTRO DE RENDIMIENTO</small><h2>El talento se entrena.</h2><p>Elige un jugador. Cada sesión añade +1 al overall y a sus atributos, hasta +5 y un máximo de 99.</p></div><button class="mini gem-link" data-view="wallet">Conseguir gemas →</button></div>
   <div class="academy-layout"><div class="academy-roster"><h3>Tu plantilla <span>${s.cards.length}</span></h3>${s.cards.map(id=>{const c=cardOf(id);return `<button class="academy-option${id===trainId?' selected':''}" data-train-player="${id}" aria-pressed="${id===trainId}"><img data-face="${faceKey(c)}" alt=""><span><b>${esc(c.name)}</b><small>${c.pos} · ${esc(cardClub(c).short)}</small></span><strong>${c.ovr}</strong></button>`;}).join('')}</div>
    <div class="academy-stage">${cardHTML(p)}<div class="training-level"><small>DESARROLLO ${lv}/${max}</small><div>${Array.from({length:TRAINING_MAX},(_,i)=>`<i class="${i<lv?'complete':i>=max?'capped':''}"></i>`).join('')}</div></div></div>
    <div class="training-panel"><small class="overline">SESIÓN INDIVIDUAL</small><div class="overall-change"><div><small>OVR ACTUAL</small><b>${p.ovr}</b></div><span>→</span><div class="next"><small>${full?'MÁXIMO':'TRAS ENTRENAR'}</small><b>${full?p.ovr:p.ovr+1}</b></div></div>
     <div class="training-stats">${stats.map(([name,key])=>`<div><span>${name}</span><b>${p[key]} <em>${full?'MAX':'→ '+Math.min(99,p[key]+1)}</em></b><i><i style="width:${p[key]}%"></i></i></div>`).join('')}</div>
     <div class="training-price"><span>Coste de la sesión</span>${full?'<b>Completado</b>':money(cost,'gem')}</div>
     <button class="cta gem-cta" data-train="${trainId}" ${full||missing?'disabled':''}>${full?'Desarrollo completado':'Entrenar · +1 OVR'}</button>
     <p class="training-help">${full?'Este jugador ha alcanzado su límite de desarrollo.':missing?'Te faltan '+missing+' gemas. Gánalas en la liga o canjea monedas.':'La sesión consume '+cost+' gemas. Tus monedas se conservan.'}</p>
     <p class="training-notice" role="status" aria-live="polite">${esc(notice)}</p>
    </div></div>`;
}
function codesHTML(s){
 const errors={empty:'Escribe un código para canjearlo.',invalid:'Ese código no existe o ya no está disponible.',used:'Ya has canjeado este código en esta partida.',storage:'No se pudo guardar. No se ha cobrado el código; vuelve a intentarlo.'};
 const reward=lastRedemption?.ok?lastRedemption:null;
 return `<section class="redeem-hero"><div><small class="overline">REGALOS PARA TU CLUB</small><h2>Un código. Una nueva estrella.</h2><p>Canjea los códigos que publiquemos para conseguir jugadores, monedas o gemas.</p></div><img src="assets/ui/player-pack.webp" alt="" width="100" height="150"></section>
 <form id="redeem-form" class="redeem-form"><label for="redeem-code">Tu código</label><div><input id="redeem-code" name="code" value="${esc(codeDraft)}" maxlength="40" placeholder="Introduce el código" autocomplete="off" autocapitalize="characters" spellcheck="false" required aria-describedby="redeem-status"><button class="cta gem-cta" type="submit" ${redeeming?'disabled':''}>${redeeming?'Guardando…':'Canjear regalo'}</button></div><p id="redeem-status" role="status" aria-live="polite">${lastRedemption&&!lastRedemption.ok?errors[lastRedemption.reason]||errors.invalid:reward?'¡Recompensa guardada en tu club!':''}</p></form>
 ${reward?`<section class="redeem-result"><small class="overline">${esc(reward.title)}</small><div class="redeem-cards">${reward.players.map(id=>cardHTML(cardOf(id))).join('')}</div><div class="redeem-money">${reward.coins?money(reward.coins):''}${reward.gems?money(reward.gems,'gem'):''}</div><button class="mini" data-view="xi">Ver mi plantilla →</button></section>`:''}
 <section class="redeem-history"><h3>Tus códigos canjeados</h3>${Object.values(s.redeemedCodes).length?Object.values(s.redeemedCodes).map(r=>`<div><b>${esc(r.title)}</b><span>✓ Canjeado</span></div>`).join(''):'<p>Aún no has canjeado ningún regalo.</p>'}</section><p class="help">Cada código se canjea una vez por partida guardada. Los jugadores llegan a tu plantilla; tú eliges el once. Las gemas también se llaman diamantes.</p>`;
}
function walletHTML(s){return `<div class="wallet-hero"><div><small class="overline">TU CLUB, TU PROGRESO</small><h2>Un equipo que crece contigo.</h2><p>Monedas para fichajes y sobres. Gemas para entrenar a tus jugadores.</p><div class="wallet-totals">${money(s.coins)}${money(s.gems,'gem')}</div></div><img src="assets/ui/gem.webp" alt="" width="150" height="150"></div>
 <div class="gem-earn"><b>Gana gemas en la liga de Mi Equipo</b><span>Victoria <strong>+12</strong></span><span>Empate <strong>+7</strong></span><span>Derrota <strong>+4</strong></span><small>+3 por objetivo diario · +15 por ascenso · +20 por ganar la División 1</small></div>
 <h3 class="exchange-title">Canjea tus monedas por gemas</h3><div class="gem-offers">${GEM_OFFERS.map(o=>`<div class="gem-offer"><small>${o.name}</small><img src="assets/ui/gem.webp" alt="" width="72" height="72"><b>${o.gems} <span>gemas</span></b><button class="cta ghost" data-exchange="${o.id}" ${s.coins<o.coins?'disabled':''}>Canjear ${money(o.coins)}</button>${s.coins<o.coins?'<small>Te faltan '+(o.coins-s.coins).toLocaleString('es-ES')+' monedas</small>':''}</div>`).join('')}</div><p class="training-notice" role="status" aria-live="polite">${esc(notice)}</p><p class="help">Recibes 60 gemas al iniciar tu cartera. El canje usa monedas del juego. Las gemas se guardan junto a tu equipo.</p>`;}
function coachHTML(s){
  const cur=hireable(s.coach),S=STYLES[cur.style],b=coachBoost(cur.rating);
  return `<details class="coachbox"${coachOpen?' open':''}><summary class="coachrow"><span class="cicon">🧑‍💼</span><b>${esc(cur.name)}</b><span class="cstyle">${S.icon} ${S.name}</span><span class="crat">${cur.rating}${b?` <i>${b>0?'+':''}${b}</i>`:''}</span><small>Cambiar ›</small></summary>
    <p class="help">El entrenador suma o resta a todos tus jugadores en el partido (de −2 a +3) según su nota.</p>
    <div class="coachhire">${HIREABLE.map(c=>{const own=s.coachesOwned.includes(c.id),on=c.id===s.coach,St=STYLES[c.style],cb=coachBoost(c.rating);return `<div class="coachcard${on?' on':''}"><span class="cr">${c.rating}</span><b>${esc(c.name)}</b><small>${St.icon} ${St.name} · ${cb>0?'+':''}${cb} a tu equipo</small><small>${esc(St.desc)}</small><button class="cta ghost" data-coach="${c.id}" ${on||(!own&&s.coins<c.price)?'disabled':''}>${on?'Contratado':own?'Poner':c.price?'Fichar '+money(c.price):'Gratis'}</button></div>`;}).join('')}</div></details>`;
}
function stadiumHTML(s){
  const st=s.stadium,inc=stadiumIncome(st,1,0),lose=stadiumIncome(st,0,1),lv=stadiumLevel(st);
  return `<section class="stadium-hero" style="--lv:${lv}"><div class="stadium-art" id="stadium3d-host" aria-hidden="true"><i class="sky"></i><i class="lights l${st.lights}"></i><i class="stand s${st.stands}"></i><i class="grass g${st.pitch}"></i></div>
   <div><small class="overline">TU ESTADIO · NIVEL ${lv}/${FACILITIES.length*STADIUM_MAX}</small><h2>${esc(s.name)} Arena</h2><p>Aforo <b>${capacity(st).toLocaleString('es-ES')}</b> · Ingresos por partido <b>${lose.total}–${inc.total}</b> monedas</p><p class="stadium-split">🎟️ Taquilla ${inc.tickets} · 👕 Tienda y museo ${inc.shop} · 🥂 VIP y patrocinio ${inc.vip}</p></div></section>
   <div class="stadium-grid">${FACILITIES.map(f=>{const l=st[f.id],full=l>=STADIUM_MAX,c=upgradeCost(f.id,l);return `<div class="facility"><span class="ficon">${f.icon}</span><b>${f.name}</b><small>${f.desc}</small><div class="flv">${Array.from({length:STADIUM_MAX},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div>${(()=>{const need=missingNeed(st,f.id);return need?`<button class="cta ghost" disabled>Necesita ${esc(need.name)} nivel ${need.lv}</button>`:`<button class="cta ghost" data-stadium="${f.id}" ${full||s.coins<c?'disabled':''}>${full?'Nivel máximo':'Mejorar '+money(c)}</button>`;})()}</div>`;}).join('')}</div>
   <p class="training-notice" role="status" aria-live="polite">${esc(notice)}</p><p class="help">Cada partido de liga de Mi Equipo cobra la taquilla y la tienda. Ganar llena más el estadio. Todo lo que construyes se ve aquí y en tus partidos: segundo anillo de grada (nivel 2 y 4), techo, focos, videomarcador y palcos.</p>`;
}
function totwHTML(s){
  if(!TOTW_ON)return '<p class="help">El Equipo de la Semana sólo está en la versión con nombres reales.</p>';
  const L=My.totw,got=L.filter(e=>e.got).length;
  return `<section class="totw-hero"><div><small class="overline">COPA DE EUROPA · ${esc(TOTW_WEEK.label.toUpperCase())} · ${esc(TOTW_WEEK.dates)}</small><h2>Equipo de la Semana</h2>
    <p>Los once mejores de la jornada, con carta nueva y media subida. Consíguelos cumpliendo su reto en los partidos de liga de Mi Equipo o en el sobre EDLS.</p>
    <div class="totw-count"><b>${got}/${L.length}</b> conseguidos · Completa el once: ${money(TOTW_ALL.coins)} ${money(TOTW_ALL.gems,'gem')}</div></div>
    <button class="pack totw-pack" data-totw-pack="1" ${s.gems<TOTW_PACK.gems||got===L.length?'disabled':''}><img class="pack-art" src="assets/ui/player-pack.webp" alt="" width="110" height="165"><b>Sobre EDLS</b><small>1 jugador de la semana que no tengas</small>${money(TOTW_PACK.gems,'gem')}</button></section>
   <div class="totw-grid">${L.map(e=>`<div class="totw-item${e.got?' got':''}">${cardHTML(e.card)}<p class="totw-fact">${esc(e.fact)}</p>
     <div class="totw-goal"><span>${e.got?'✓ Conseguido':esc(e.txt)}</span>${e.got?'':`<i><i style="width:${Math.round(e.have/e.n*100)}%"></i></i><em>${e.have}/${e.n}</em>`}</div></div>`).join('')}</div>
   <p class="help">Selección del juego con los resultados de la ${esc(TOTW_WEEK.label.toLowerCase())} (no es la lista oficial). Los retos cuentan en los partidos de liga de Mi Equipo.</p>`;
}
// v107: próxima jornada (tu escudo y media contra los del rival) y resultados de la temporada con marcador
function nextMatchHTML(s) {
  const se = s.season, ri = My.rival(), rc = CLUBS[ri]; if (!rc) return '';
  const mine = My.ovr(), diff = rc.rating - mine;
  const hint = diff >= 4 ? 'Rival más fuerte' : diff <= -4 ? 'Eres favorito' : 'Partido igualado';
  return `<div class="nextm"><small>Próximo partido · Jornada ${Math.min(SEASON_N, se.p + 1)} de ${SEASON_N}</small>
    <div class="nm-row"><span class="nm-t"><img src="${crestURL(My.club(), 48)}" alt=""><b>${esc(s.name)}</b><em>${mine}</em></span>
    <i>VS</i><span class="nm-t"><img src="${crestURL(rc, 48)}" alt=""><b>${esc(rc.name)}</b><em>${rc.rating}</em></span></div>
    <small class="nm-hint ${diff >= 4 ? 'hard' : diff <= -4 ? 'easy' : ''}">${hint}</small></div>`;
}
// v108: tu puesto y la clasificación de la división (verde: suben; rojo: bajan; tu fila resaltada)
function lgLine(s) {
  const pos = myPos(s), left = SEASON_N - s.season.p;
  if (!s.season.p) return s.div > 1 ? `Empieza la temporada · suben los ${LG_UP} primeros de ${LG_N}` : `Empieza la temporada · el primero de ${LG_N} es campeón`;
  const zone = pos <= LG_UP ? (s.div > 1 ? 'zona de ascenso' : pos === 1 ? 'líder: vas camino del título' : 'zona alta') : pos > LG_N - LG_DOWN && s.div < 10 ? 'zona de descenso' : 'zona tranquila';
  return `Vas ${pos}º de ${LG_N} · ${zone}${left ? '' : ' · temporada terminada'}`;
}
function tableHTML(s) {
  const rows = standings(s), up = s.div > 1 ? LG_UP : 1, down = s.div < 10 ? LG_DOWN : 0;
  return `<div class="lgtab"><b>Clasificación · División ${s.div}</b><small class="lgrule">${s.div > 1 ? 'Suben los ' + LG_UP + ' primeros' : 'El primero es campeón'}${down ? ' · bajan los ' + LG_DOWN + ' últimos' : ''}</small>
    <table><thead><tr><th></th><th></th><th>Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead><tbody>${rows.map((r, k) => {
      const me = r.club === -1, c = me ? My.club() : CLUBS[r.club], cls = [me ? 'me' : '', k < up ? 'up' : '', k >= LG_N - down ? 'down' : ''].join(' ').trim(), dg = r.gf - r.ga;
      return `<tr class="${cls}"><td>${k + 1}</td><td>${c ? `<img src="${crestURL(c, 24)}" alt="">` : ''}</td><td class="tn">${esc(me ? s.name : c ? c.name : '?')}</td><td>${r.p}</td><td>${dg > 0 ? '+' + dg : dg}</td><td><b>${r.pts}</b></td></tr>`; }).join('')}</tbody></table></div>`;
}
function seasonLogHTML(s) {
  const log = s.season.log || [], last = s.lastSeason;
  if (!log.length) return last && last.w != null ? `<p class="help">Temporada pasada: División ${last.div} · ${last.pts} pts (${last.w} G · ${last.d} E · ${last.l} P)</p>` : '';
  return `<div class="slog"><b>Resultados de la temporada</b>${log.map((m, i) => { const c = m.o != null ? CLUBS[m.o] : null, r = m.gf > m.ga ? 'w' : m.gf === m.ga ? 'd' : 'l';
    return `<div class="slr ${r}"><small>J${i + 1}</small>${c ? `<img src="${crestURL(c, 24)}" alt="">` : ''}<span>${c ? esc(c.name) : 'Rival'}</span><em>${m.gf}-${m.ga}</em></div>`; }).reverse().join('')}</div>`;
}
function render() {
  head();$('mym').classList.toggle('xiview',view==='xi');$('mym').classList.toggle('academyview',view==='training');$('mym').classList.toggle('walletview',view==='wallet');$('mym').classList.toggle('stadiumview',view==='stadium');
  const v = $('myview'), s = load();
  if (view === 'club') {
    const se = s.season, d = My.daily, left = SEASON_N - se.p;
    // v105: cada partido de la temporada con su resultado (verde ganado, amarillo empate, rojo perdido) y barra hacia el ascenso
    const res = se.res || [], dots = Array.from({ length: SEASON_N }, (_, i) => `<i class="${i < se.p ? 'on ' + (res[i] || '') : ''}" title="${i < se.p ? 'Jornada ' + (i + 1) : 'Por jugar'}"></i>`).join('');
    const goal = PROMOTE, pct = Math.min(100, Math.round(se.pts / goal * 100));
    v.innerHTML = `<div class="divbox"><div class="divn"><small>División</small><b>${s.div}</b></div>
        <div class="divs"><b>Temporada · ${se.pts} pts</b> <small>${se.w} ${se.w === 1 ? 'ganado' : 'ganados'} · ${se.d} ${se.d === 1 ? 'empatado' : 'empatados'} · ${se.l} ${se.l === 1 ? 'perdido' : 'perdidos'} · ${left === 1 ? 'queda 1 partido' : 'quedan ' + left + ' partidos'}</small><div class="sdots">${dots}</div>
        <small class="lgpos">${lgLine(s)}</small></div></div>
      ${nextMatchHTML(s)}
      <button class="cta" id="myplay">Jugar partido de liga</button>
      ${tableHTML(s)}
      ${seasonLogHTML(s)}
      ${coachHTML(s)}
      <button class="stadium-teaser" data-view="stadium"><span>🏟️</span><b>Tu estadio · ${capacity(s.stadium).toLocaleString('es-ES')} plazas</b><small>Taquilla ~${stadiumIncome(s.stadium,1,0).total} monedas por partido · Mejorar →</small></button>
      ${TOTW_ON?`<button class="totw-teaser" data-view="totw"><span>★</span><b>Equipo de la Semana · ${esc(TOTW_WEEK.label)}</b><small>${My.totw.filter(e=>e.got).length}/${TOTW_LIST.length} cartas · Cumple retos y consíguelas →</small></button>`:''}
      <p class="help">Rivales de la División ${s.div} (media ~${divTarget(s.div)}). Victoria 300 · empate 150 · derrota 80 · +25 por gol, ×${(1 + (10 - s.div) * 0.08).toFixed(2)} en esta división.</p>
      <div class="objs"><b>Objetivos de hoy</b>${d.list.map(o => `<div class="obj${o.done ? ' done' : ''}"><span>${o.done ? '✓' : '○'} ${o.txt}</span><em>${o.done ? 'hecho' : o.have + '/' + o.n} · ${money(o.coins)} + ${money(3,'gem')}</em></div>`).join('')}</div>
      <div class="academy-teaser"><div><small>CENTRO DE RENDIMIENTO</small><b>Tu próximo salto de nivel</b><p>Entrena a tus jugadores con gemas y aumenta su overall.</p></div><button class="cta gem-cta" data-view="training">Ir a entrenar →</button></div>
      <button class="link" id="myreset">Empezar de cero</button>`;
  } else if (view === 'xi') {
    const xi = s.xi, rest = s.cards.filter(id => !xi.includes(id)).sort((a, b) => cardOf(b).ovr - cardOf(a).ovr);
    const F = FORMS[s.form] || FORMS['4-4-2'], ch = chemistry(s), LAB = F.pos, up = s.up || {};
    const pitch = pitchHTML(xi.map(cardOf), s.form, { per: (i, p) => ({ chem: ch.per[i], lv: up[p.id] || 0, sel: p.id === selId, fit: fit(p.pos, LAB[i]), warn: (LAB[i] === 'POR') !== (p.pos === 'POR') }) });
    const sel = selId != null ? cardOf(selId) : null, lv = sel ? up[selId] || 0 : 0, starter = sel && xi.includes(selId);
    const stats = sel ? (sel.pos === 'POR' ? [['POR', sel.gk], ['REF', sel.def], ['VEL', sel.pac], ['PAS', sel.pas]] : [['VEL', sel.pac], ['TIR', sel.sho], ['PAS', sel.pas], ['REG', sel.dri], ['DEF', sel.def], ['FIS', sel.sta]]) : [];
    const info = sel ? `<div class="selp"><b>${flagHTML(sel)} ${esc(sel.name)}</b><small>${sel.pos} · ${esc(cardClub(sel).short)} · ${sel.ovr}${lv ? ' (+' + lv + ')' : ''}</small>
        <div class="sst">${stats.map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join('')}</div>
        <button class="mini up academy-open" data-open-training="${selId}">${lv<trainingLimit(card(selId).ovr)?'Entrenar jugador '+money(upCost(selId,lv),'gem'):'Ver entrenamiento · Máximo'}</button>
        ${starter ? '' : `<button class="mini sell" data-sell="${selId}">Vender ${My.sellValue(selId)}</button>`}
        <small class="hint">Toca otra carta para cambiarlos</small></div>`
      : `<p class="help">Toca una carta y luego otra para cambiarlas (titular ↔ suplente o dos titulares).</p>`;
    v.innerHTML = `<div class="xiwrap">
      <aside class="xiside"><label class="formsel">▦ <select id="myform">${FORM_NAMES.map(n => `<option ${n === s.form ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="chembar"><small>Química ${ch.team}</small><div><span style="width:${ch.team}%"></span></div></div>
        <button class="mini best" id="mybest">★ Mejor equipo</button>${info}</aside>
      ${pitch}
      <aside class="subs"><h4>SUPLENTES <small>${rest.length}</small></h4><div class="subsgrid">${rest.map(id => miniCard(cardOf(id), { lv: up[id] || 0, sel: id === selId })).join('')}</div></aside></div>`;
  } else if(view==='stadium'){v.innerHTML=stadiumHTML(s);
    { const st=s.stadium,host=v.querySelector('#stadium3d-host'),club=My.club(); if(mountStadiumPreview(host,st,{seat:club.c1,home:club.c1,fill:Math.min(1,0.3+st.stands*0.12+st.lights*0.04),name:s.name}))host.classList.add('live3d'); }
  } else if(view==='training'){v.innerHTML=academyHTML(s);
  } else if(view==='codes'){v.innerHTML=codesHTML(s);
  } else if(view==='totw'){v.innerHTML=totwHTML(s);
  } else if(view==='wallet'){v.innerHTML=walletHTML(s);
  } else if (view === 'packs') {
    v.innerHTML = `<div class="packs">${PACKS.map(p => `<button class="pack ${p.cls}" data-pack="${p.id}" ${s.coins < p.price ? 'disabled' : ''}>
      <img class="pack-art" src="assets/ui/player-pack.webp" alt="" width="160" height="240"><b>${p.name}</b><small>${p.desc}</small>${money(p.price)}<em class="pack-action">Abrir sobre →</em></button>`).join('')}</div>
      <div class="packs-odds">${PACKS.map(p => `<div><h4>${p.name}</h4>${oddsHTML(p.id)}</div>`).join('')}</div>
      <p class="help">Los sobres se abren solo con monedas del juego, nunca con dinero real. Si sale un jugador repetido, se convierte en monedas.</p>`;
  } else {
    const m = My.market();
    v.innerHTML = `<div class="grid">${m.map(id => { const p = card(id), pr = price(p.ovr); return cardHTML(p, `<button class="mini buy" data-buy="${id}" ${s.coins < pr ? 'disabled' : ''}>${money(pr)}</button>`); }).join('')}</div>
      <p class="help">El mercado cambia después de cada partido.</p>`;
  }
  faces(v);
}
// Sobre: se abre, las cartas salen de una en una (la mejor, la última y más grande, con destello según su nivel)
function openPackAnim(id, given) {
  const out = given || My.openPack(id); if (!out) return;
  out.sort((a, b) => a.p.ovr - b.p.ovr);
  const o = $('packo'), box = $('packcards'), n = out.length, best = out[n - 1].p;
  // v54: si sale una carta buena (84+), antes de las cartas "sale al campo": país, posición y escudo, con focos
  const W = best.ovr >= 84 ? 3.3 : 0;
  o.style.setProperty('--w', W + 's');
  let wk = $('packwalk'); if (!wk) { wk = document.createElement('div'); wk.id = 'packwalk'; o.appendChild(wk); }
  wk.className = W ? 'on t-' + tier(best.ovr) + (best.super ? ' t-super' : '') : '';
  wk.innerHTML = W ? `<i class="beam"></i><i class="beam b2"></i><i class="beam b3"></i><div class="wk s1">${flagHTML(best)}<small>${esc((country(best) || {}).name || '')}</small></div><div class="wk s2"><b>${esc(best.pos)}</b></div><div class="wk s3"><img src="${crestURL(cardClub(best), 96)}" alt=""></div><div class="wk flash"></div>` : '';
  box.innerHTML = out.map(({ p, dup }, i) => `<div class="flip${i === n - 1 ? ' top' : ''}" data-t="${tier(p.ovr)}" style="--d:${W + 1.1 + i * 0.55 + (i === n - 1 ? 0.6 : 0)}s">${cardHTML(p, dup ? `<div class="dup">Repetido +${money(dup)}</div>` : '<div class="new">¡NUEVO!</div>')}</div>`).join('');
  const cls = id === 'totw' ? 'star totwpk' : PACKS.find(p => p.id === id).cls;
  o.className = 'screen ' + cls;
  $('packbag').className = 'bag ' + cls; $('packbag').innerHTML='<img src="assets/ui/player-pack.webp" alt="">';
  $('packbest').textContent = best.ovr >= 80 ? '¡' + best.name + ' · ' + best.ovr + '!' : '';
  // v51: sonido del sobre: zumbido al abrir y brillo al girar cada carta (más fuerte la mejor)
  if (window.__Sound) { const S = window.__Sound; S.fx('whoosh'); out.forEach((c, i) => setTimeout(() => S.fx(i === n - 1 && best.ovr >= 80 ? 'sparkle' : 'coin'), (W + 1.1 + i * 0.55 + (i === n - 1 ? 0.6 : 0)) * 1000));
    if (W) { [1.2, 2.2, 3.2].forEach(t => setTimeout(() => S.fx('whoosh'), t * 1000)); setTimeout(() => { S.fx('sparkle'); S.roar && S.roar(); }, 4300); } }
  o.classList.remove('hide'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go');
  o.style.setProperty('--n', n); faces(box);
  render(); onChange && onChange();
}

function bind() {
  $('mytabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; view=b.dataset.v;notice='';selSlot = null; selId = null; render(); });
  $('myview').addEventListener('input',e=>{if(e.target.id==='redeem-code')codeDraft=e.target.value;});
  $('myview').addEventListener('submit',async e=>{
    if(e.target.id!=='redeem-form')return;e.preventDefault();if(redeeming)return;
    codeDraft=$('redeem-code').value;redeeming=true;render();
    try{lastRedemption=await My.redeemCode(codeDraft);if(lastRedemption.ok){codeDraft='';onChange&&onChange();}}
    catch(_){lastRedemption={ok:false,reason:'storage'};}
    finally{redeeming=false;render();}
  });
  $('club-gems').onclick=()=>{view='wallet';notice='';render();};
  $('myclose').onclick = () => { $('mym').classList.add('hide'); onChange && onChange(); };
  $('packclose').onclick = () => $('packo').classList.add('hide');
  $('myview').addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'myform') { My.setForm(t.value); render(); onChange && onChange(); return; }
  });
  $('myview').addEventListener('click', e => {
    const t=e.target.closest('button')||e.target,s=load();
    if(t.dataset.view){view=t.dataset.view;notice='';render();return;}
    if(t.dataset.openTraining!=null){trainId=+t.dataset.openTraining;view='training';notice='';render();return;}
    if(t.dataset.trainPlayer!=null){trainId=+t.dataset.trainPlayer;notice='';render();return;}
    if(t.dataset.train!=null){if(performance.now()<trainLock)return;trainLock=performance.now()+500;const result=My.trainCard(+t.dataset.train);if(result){notice=card(result.id).name+' · '+result.from+' → '+result.to+' OVR';render();onChange&&onChange();}else{notice='No se ha podido guardar el entrenamiento. Revisa tu saldo y el espacio disponible.';render();}return;}
    if(t.dataset.coach){coachOpen=true;const r=My.hireCoach(t.dataset.coach);notice=r?(r.paid?'Has fichado a '+hireable(r.id).name:hireable(r.id).name+' vuelve al banquillo'):'No tienes monedas suficientes';render();r&&onChange&&onChange();return;}
    if(t.dataset.stadium){const r=My.upgradeStadium(t.dataset.stadium);notice=r?FACILITIES.find(f=>f.id===r.id).name+' mejorado a nivel '+r.lv:'No tienes monedas suficientes';render();r&&onChange&&onChange();return;}
    if(t.dataset.exchange){if(My.exchangeGems(t.dataset.exchange)){notice='Gemas añadidas a tu saldo';render();onChange&&onChange();}return;}
    if (t.id === 'mybest') { My.autoXI(); selId = null; render(); onChange && onChange(); return; }
    const mc = e.target.closest('.mc');
    if (mc && view === 'xi' && t.dataset.openTraining==null && !t.dataset.sell) {
      const id = +mc.dataset.id;
      if (selId == null || selId === id) selId = selId === id ? null : id;
      else {
        const a = s.xi.indexOf(selId), b = s.xi.indexOf(id);
        if (a >= 0) My.setXI(a, id); else if (b >= 0) My.setXI(b, selId);   // con un titular de por medio: cambio
        selId = null; onChange && onChange();
      }
      render(); return;
    }
    if (t.id === 'myplay') { $('mym').classList.add('hide'); onPlay && onPlay(); return; }
    if (t.id === 'myreset') { if (confirm('¿Seguro? Pierdes tu plantilla, monedas y gemas.')) { My.reset(); render(); } return; }
    if (t.dataset.pack) { openPackAnim(t.dataset.pack); return; }
    if (t.dataset.totwPack) { const out = My.openTotwPack(); if (out) openPackAnim('totw', out); return; }
    if (t.dataset.buy) { if (My.buy(+t.dataset.buy)) render(); return; }
    if (t.dataset.sell) { if (!My.sell(+t.dataset.sell)) alert('No puedes vender a un titular ni bajar de 14 jugadores.'); render(); return; }
    const tr = t.closest('tr[data-id]');
    if (tr && view === 'xi') {
      const slot = tr.dataset.slot != null ? +tr.dataset.slot : null, id = +tr.dataset.id;
      if (selSlot == null) { if (slot != null) selSlot = slot; }
      else { if (slot !== selSlot) My.setXI(selSlot, id); selSlot = null; }
      render();
    }
  });
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind); else bind();
