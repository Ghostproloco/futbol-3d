// Mi Equipo: plantilla propia con monedas, sobres, mercado y once titular (se guarda en este móvil).
import { CLUBS, POS, ALL_IDS, card, crestURL, renamePlayer, setLook } from './data.js';
import { fillFaces, faceKey } from './portrait.js';
import { SKIN_TONES, HAIR_COLORS, HAIR_NAMES, BEARD_NAMES } from './models.js';
import { FORMS, FORM_NAMES, fit } from './formations.js';

const KEY = 'gl_my';
const BENCH_POS = ['POR', 'DFC', 'LD', 'MC', 'MI', 'DC', 'DC'];
const NUMS = [1, 3, 4, 5, 2, 11, 8, 6, 7, 9, 10, 13, 15, 12, 16, 14, 19, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
export const COLORS = ['#f6f6f6', '#111111', '#d71920', '#0047ab', '#6cabdd', '#00954c', '#ffe100', '#ff7a1a', '#7a263a', '#5b2d8e', '#ff5aa5', '#1aa3a3'];
export const PATTERNS = ['solid', 'stripes', 'hoops', 'sash', 'band', 'sleeves', 'halves'];
const PAT_NAME = { solid: 'Lisa', stripes: 'Rayas', hoops: 'Aros', sash: 'Banda', band: 'Franja', sleeves: 'Mangas', halves: 'Mitades' };
export const PACKS = [
  { id: 'basic', name: 'Sobre Básico', price: 500, n: 3, desc: '3 jugadores', cls: 'bronze' },
  { id: 'gold', name: 'Sobre Oro', price: 1500, n: 5, desc: '5 jugadores · todos 75+', cls: 'gold' },
  { id: 'star', name: 'Sobre Estrellas', price: 4000, n: 3, desc: '3 jugadores · uno 84+ seguro', cls: 'star' },
];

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
  return { coins: 2000, name: 'Mi Equipo', short: 'MIE', c1: '#5b2d8e', c2: '#ffe100', pattern: 'solid', cards, xi: cards.slice(0, 11), market: null, w: 0, d: 0, l: 0,
    form: '4-4-2', up: {}, div: 10, season: { p: 0, pts: 0, w: 0, d: 0, l: 0 }, daily: null, best: 10 };
}
// partidas guardadas de antes de estas funciones: se completan sin perder nada
function upgrade(s) {
  if (!s.form || !FORMS[s.form]) s.form = '4-4-2';
  if (!s.up) s.up = {}; if (!s.div) s.div = 10; if (!s.best) s.best = s.div;
  if (!s.season) s.season = { p: 0, pts: 0, w: 0, d: 0, l: 0 };
  return s;
}

// ---------- Divisiones: 10 (la más baja) a 1. Temporada de 7 partidos: 13+ puntos asciende, menos de 7 desciende ----------
export const SEASON_N = 7, PROMOTE = 13, STAY = 7;
const divTarget = div => Math.round(86 - (div - 1) * 2.7);          // media de los rivales en cada división
// ---------- Química: por jugador 0-3 (puesto, compañeros del mismo club, de la misma liga) → 0-100 el equipo ----------
// Efecto en el partido: cada titular suma (química del jugador − 1) a todas sus estadísticas (de −1 a +2).
export function chemistry(s) {
  const F = FORMS[s.form] || FORMS['4-4-2'], xi = s.xi.map(id => card(id));
  const per = xi.map((p, i) => {
    let c = fit(p.pos, F.pos[i]) === 2 ? 1 : fit(p.pos, F.pos[i]) === 1 ? 0.5 : 0;
    const sameClub = xi.filter((q, j) => j !== i && q.club === p.club).length;
    const sameLeague = xi.filter((q, j) => j !== i && CLUBS[q.club].league === CLUBS[p.club].league).length;
    c += sameClub >= 2 ? 1 : sameClub === 1 ? 0.5 : 0;
    c += sameLeague >= 4 ? 1 : sameLeague >= 2 ? 0.5 : 0;
    return Math.round(c * 2) / 2;
  });
  return { per, team: Math.round(per.reduce((a, b) => a + b, 0) / 33 * 100) };
}
// ---------- Mejorar cartas: +1 a la media y a todas las estadísticas, hasta +5 ----------
export const UP_MAX = 5;
export const upCost = (id, lv) => Math.round(price(card(id).ovr) * (0.22 + lv * 0.08) / 10) * 10;
const STATS = ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk'];
function withUp(p, n) { if (!n) return p; const q = { ...p, ovr: Math.min(99, p.ovr + n), up: n }; for (const k of STATS) q[k] = Math.min(99, p[k] + n); return q; }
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
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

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
      if (i < 11) { const b = Math.round(ch[i] - 1); for (const k of STATS) p[k] = Math.max(1, Math.min(99, p[k] + b)); p.chem = ch[i]; }
      return p;
    });
    return list;
  },
  ovr() { const l = this.lineup().slice(0, 11); return Math.round(l.reduce((a, p) => a + p.ovr, 0) / Math.max(1, l.length)); },
  get form() { return load().form; },
  get chem() { return chemistry(load()).team; },
  get div() { return load().div; },
  get season() { return load().season; },
  get daily() { const s = load(), d = dailyOf(s); save(); return d; },
  // rival de la división (media objetivo de la división, ± 3)
  rival() {
    const o = divTarget(load().div), c = CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).filter(a => a[1] <= 3);
    return c.length ? pick(c)[0] : CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).sort((a, b) => a[1] - b[1])[0][0];
  },
  // fin de partido: monedas (más en divisiones altas), temporada y objetivos. st: { tackles, passes, shots }
  reward(gf, ga, st = {}) {
    const s = load(), r = gf > ga ? 300 : gf === ga ? 150 : 80, mult = 1 + (10 - s.div) * 0.08;
    let total = Math.round((r + 25 * gf) * mult);
    if (gf > ga) s.w++; else if (gf === ga) s.d++; else s.l++;
    const se = s.season; se.p++; se.pts += gf > ga ? 3 : gf === ga ? 1 : 0; se[gf > ga ? 'w' : gf === ga ? 'd' : 'l']++;
    const notes = [];
    if (se.p >= SEASON_N) {
      const before = s.div;
      if (se.pts >= PROMOTE && s.div > 1) { s.div--; total += 1000; notes.push('¡ASCENSO a División ' + s.div + '! +1000'); }
      else if (se.pts >= PROMOTE) { total += 1500; notes.push('¡Campeón de la División 1! +1500'); }
      else if (se.pts < STAY && s.div < 10) { s.div++; notes.push('Descenso a División ' + s.div); }
      else notes.push('Te mantienes en División ' + s.div);
      s.best = Math.min(s.best || 10, s.div); s.lastSeason = { div: before, pts: se.pts };
      s.season = { p: 0, pts: 0, w: 0, d: 0, l: 0 };
    }
    const d = dailyOf(s), add = { win: gf > ga ? 1 : 0, goals: gf, clean: ga === 0 ? 1 : 0, tackles: st.tackles || 0, passes: st.passes || 0, shots: st.shots || 0, played: 1 };
    for (const o of d.list) if (!o.done) { o.have = Math.min(o.n, o.have + (add[o.k] || 0)); if (o.have >= o.n) { o.done = true; total += o.coins; notes.push('Objetivo: ' + o.txt + ' +' + o.coins); } }
    s.coins += total; s.market = null; save();
    this.lastNotes = notes;
    return total;
  },
  lastNotes: [],
  setForm(f) { if (FORMS[f]) { load().form = f; save(); } },
  upgradeCard(id) {
    const s = load(), lv = s.up[id] || 0;
    if (lv >= UP_MAX || !s.cards.includes(id)) return false;
    const c = upCost(id, lv); if (s.coins < c) return false;
    s.coins -= c; s.up[id] = lv + 1; save(); return true;
  },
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
    s.coins += this.sellValue(id); s.cards = s.cards.filter(x => x !== id); save(); return true;
  },
  setXI(slot, id) {
    const s = load(), j = s.xi.indexOf(id);
    if (j >= 0) s.xi[j] = s.xi[slot];
    s.xi[slot] = id; save();
  },
  set(k, v) { load()[k] = v; save(); },
  reset() { S = fresh(); save(); },
};

// ---------- Interfaz ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function cardHTML(p, extra = '') {
  const stats = p.pos === 'POR' ? [['POR', p.gk], ['REF', p.def], ['VEL', p.pac], ['PAS', p.pas]] : [['VEL', p.pac], ['TIR', p.sho], ['PAS', p.pas], ['REG', p.dri], ['DEF', p.def], ['FIS', p.sta]];
  return `<div class="pc ${tier(p.ovr)}"><div class="pt"><b>${p.ovr}</b><small>${p.pos}</small><img src="${crestURL(CLUBS[p.club], 32)}" alt=""></div>
    <img class="face" data-face="${faceKey(p)}" alt="">
    <div class="pn">${esc(p.name)}</div>
    <div class="ps">${stats.map(([k, v]) => `<span><b>${v}</b> ${k}</span>`).join('')}</div>${extra}</div>`;
}
const byKey = k => card(+k.split(':')[0]);
export const faces = root => fillFaces(root, byKey);

let view = 'club', selSlot = null, onPlay = null, onChange = null, lookOpen = null;
// Aspecto del jugador (piel, pelo, color, barba): lo eliges tú; no se copia el de ninguna persona real
const hx = n => '#' + n.toString(16).padStart(6, '0');
const HAIRC = ['Negro', 'Castaño oscuro', 'Castaño', 'Rubio oscuro', 'Rubio', 'Pelirrojo', 'Canoso'];
function lookRow(p) {
  const sel = (k, names, v, sw) => `<label>${k === 'skin' ? 'Piel' : k === 'hair' ? 'Pelo' : k === 'hairCol' ? 'Color' : 'Barba'}<select data-lk="${k}" data-id="${p.id}">${names.map((n, i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${n}</option>`).join('')}</select>${sw ? `<span class="sw" style="background:${sw}"></span>` : ''}</label>`;
  return `<tr class="lookrow"><td colspan="5"><div class="lookbox"><img class="face" data-face="${faceKey(p)}" alt="">
    <div>${sel('skin', SKIN_TONES.map((_, i) => 'Tono ' + (i + 1)), p.skin, hx(SKIN_TONES[p.skin]))}${sel('hair', HAIR_NAMES, p.hair)}${sel('hairCol', HAIRC, p.hairCol, hx(HAIR_COLORS[p.hairCol]))}${sel('beard', BEARD_NAMES, p.beard)}</div></div></td></tr>`;
}
export function openMy(play, change, tab) {
  onPlay = play; onChange = change; if (tab) view = tab;
  $('mym').classList.remove('hide'); render();
}
function head() {
  const s = load();
  $('mycrest').src = crestURL(My.club(), 64);
  $('myname').value = s.name; $('myshort').value = s.short;
  $('mycoins').textContent = s.coins.toLocaleString('es-ES');
  $('myovr').textContent = 'Media ' + My.ovr() + ' · Química ' + My.chem + ' · División ' + s.div + ` · ${s.w}V ${s.d}E ${s.l}D`;
  for (const b of $('mytabs').children) b.classList.toggle('on', b.dataset.v === view);
}
function render() {
  head();
  const v = $('myview'), s = load();
  if (view === 'club') {
    const sw = (k) => COLORS.map(c => `<button class="sw${s[k] === c ? ' on' : ''}" data-k="${k}" data-c="${c}" style="background:${c}"></button>`).join('');
    const se = s.season, d = My.daily, need = Math.max(0, PROMOTE - se.pts), left = SEASON_N - se.p;
    const dots = Array.from({ length: SEASON_N }, (_, i) => `<i class="${i < se.p ? 'on' : ''}"></i>`).join('');
    v.innerHTML = `<div class="divbox"><div class="divn"><small>División</small><b>${s.div}</b></div>
        <div class="divs"><b>Temporada · ${se.pts} pts</b> <small>${se.w}V ${se.d}E ${se.l}D · quedan ${left}</small><div class="sdots">${dots}</div>
        <small>${s.div > 1 ? (need === 0 ? '¡Ascenso asegurado!' : need > left * 3 ? 'Ya no llegas al ascenso: evita bajar (' + STAY + ' pts)' : 'Ascenso con ' + PROMOTE + ' pts · te faltan ' + need) : 'División 1: ' + PROMOTE + ' pts = campeón'}</small></div></div>
      <button class="cta" id="myplay">Jugar partido de liga</button>
      <p class="help">Rivales de la División ${s.div} (media ~${divTarget(s.div)}). Victoria 300 · empate 150 · derrota 80 · +25 por gol, ×${(1 + (10 - s.div) * 0.08).toFixed(2)} en esta división.</p>
      <div class="objs"><b>Objetivos de hoy</b>${d.list.map(o => `<div class="obj${o.done ? ' done' : ''}"><span>${o.done ? '✓' : '○'} ${o.txt}</span><em>${o.done ? 'hecho' : o.have + '/' + o.n} · ${o.coins} 🪙</em></div>`).join('')}</div>
      <div class="kit"><div><small>Color principal</small><div class="sws">${sw('c1')}</div></div>
      <div><small>Color secundario</small><div class="sws">${sw('c2')}</div></div>
      <button class="link" id="mypat">Diseño: ${PAT_NAME[s.pattern] || s.pattern}</button></div>
      <button class="link" id="myreset">Empezar de cero</button>`;
  } else if (view === 'xi') {
    const xi = s.xi, rest = s.cards.filter(id => !xi.includes(id)).sort((a, b) => cardOf(b).ovr - cardOf(a).ovr);
    const F = FORMS[s.form] || FORMS['4-4-2'], ch = chemistry(s), LAB = F.pos;
    const chemDot = c => `<span class="chem c${Math.round(c)}" title="Química ${c}/3">${'●'.repeat(Math.floor(c))}${c % 1 ? '◐' : ''}${'○'.repeat(3 - Math.ceil(c))}</span>`;
    const row = (id, label, slot) => {
      const p = cardOf(id), lv = (s.up || {})[id] || 0, wrongGK = slot != null && (LAB[slot] === 'POR') !== (p.pos === 'POR');
      const upB = lv < UP_MAX ? `<button class="mini up" data-up="${id}" ${s.coins < upCost(id, lv) ? 'disabled' : ''}>⬆ ${upCost(id, lv)}</button>` : '<small>máx.</small>';
      return `<tr class="${slot === selSlot && slot != null ? 'sel' : ''}${wrongGK ? ' warn' : ''}" data-id="${id}" ${slot != null ? `data-slot="${slot}"` : ''}>
        <td>${label}</td><td class="l"><span class="nm">${esc(p.name)}</span> <small>${p.pos} · ${CLUBS[p.club].short}</small>${slot != null ? ' ' + chemDot(ch.per[slot]) : ''}</td><td><b class="o ${tier(p.ovr)}">${p.ovr}</b>${lv ? `<sup>+${lv}</sup>` : ''}</td>
        <td><button class="mini ed" data-ed="${id}" aria-label="Cambiar nombre">✎</button> <button class="mini lk" data-look="${id}" aria-label="Aspecto">👤</button> ${upB}</td>
        <td>${slot == null ? `<button class="mini sell" data-sell="${id}">Vender ${My.sellValue(id)}</button>` : ''}</td></tr>${lookOpen === id ? lookRow(p) : ''}`;
    };
    v.innerHTML = `<div class="formrow"><label>Formación <select id="myform">${FORM_NAMES.map(n => `<option ${n === s.form ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="chembar"><small>Química ${ch.team}</small><div><span style="width:${ch.team}%"></span></div></div></div>
      <p class="help">${selSlot == null ? 'Toca un puesto del once y luego el jugador que quieras poner. Química: jugador en su puesto, compañeros de su club y de su liga (cada titular suma de −1 a +2 a sus estadísticas). ⬆ mejora la carta (+1, hasta +5).' : 'Ahora toca el jugador para el puesto <b>' + LAB[selSlot] + '</b>.'}</p>
      <div class="tblwrap"><table class="xi">${xi.map((id, i) => row(id, LAB[i], i)).join('')}
      <tr><th colspan="5">Reservas (${rest.length})</th></tr>${rest.map(id => row(id, '·', null)).join('')}</table></div>`;
  } else if (view === 'packs') {
    v.innerHTML = `<div class="packs">${PACKS.map(p => `<button class="pack ${p.cls}" data-pack="${p.id}" ${s.coins < p.price ? 'disabled' : ''}>
      <b>${p.name}</b><small>${p.desc}</small><span>${p.price.toLocaleString('es-ES')} 🪙</span></button>`).join('')}</div>
      <p class="help">Si sale un jugador repetido, se convierte en monedas.</p>`;
  } else {
    const m = My.market();
    v.innerHTML = `<div class="grid">${m.map(id => { const p = card(id), pr = price(p.ovr); return cardHTML(p, `<button class="mini buy" data-buy="${id}" ${s.coins < pr ? 'disabled' : ''}>${pr.toLocaleString('es-ES')} 🪙</button>`); }).join('')}</div>
      <p class="help">El mercado cambia después de cada partido.</p>`;
  }
  faces(v);
}
// Sobre: se abre, las cartas salen de una en una (la mejor, la última y más grande, con destello según su nivel)
function openPackAnim(id) {
  const out = My.openPack(id); if (!out) return;
  out.sort((a, b) => a.p.ovr - b.p.ovr);
  const o = $('packo'), box = $('packcards'), n = out.length, best = out[n - 1].p;
  box.innerHTML = out.map(({ p, dup }, i) => `<div class="flip${i === n - 1 ? ' top' : ''}" data-t="${tier(p.ovr)}" style="--d:${1.1 + i * 0.55 + (i === n - 1 ? 0.6 : 0)}s">${cardHTML(p, dup ? `<div class="dup">Repetido +${dup} 🪙</div>` : '<div class="new">¡NUEVO!</div>')}</div>`).join('');
  o.className = 'screen ' + PACKS.find(p => p.id === id).cls;
  $('packbag').className = 'bag ' + PACKS.find(p => p.id === id).cls; $('packbag').textContent = PACKS.find(p => p.id === id).name;
  $('packbest').textContent = best.ovr >= 80 ? '¡' + best.name + ' · ' + best.ovr + '!' : '';
  o.classList.remove('hide'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go');
  o.style.setProperty('--n', n); faces(box);
  render(); onChange && onChange();
}

function bind() {
  $('mytabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; view = b.dataset.v; selSlot = null; render(); });
  $('myclose').onclick = () => { $('mym').classList.add('hide'); onChange && onChange(); };
  $('myname').addEventListener('change', e => { My.set('name', e.target.value.trim().slice(0, 20) || 'Mi Equipo'); head(); });
  $('myshort').addEventListener('change', e => { My.set('short', (e.target.value.trim().toUpperCase().slice(0, 3) || 'MIE')); head(); });
  $('packclose').onclick = () => $('packo').classList.add('hide');
  $('myview').addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'myform') { My.setForm(t.value); render(); onChange && onChange(); return; }
    if (!t.dataset.lk) return;
    const p = card(+t.dataset.id), look = { skin: p.skin, hair: p.hair, hairCol: p.hairCol, beard: p.beard, [t.dataset.lk]: +t.value };
    setLook(p.id, look); render(); onChange && onChange();
  });
  $('myview').addEventListener('click', e => {
    const t = e.target.closest('button') || e.target, s = load();
    if (t.id === 'myplay') { $('mym').classList.add('hide'); onPlay && onPlay(); return; }
    if (t.id === 'mypat') { My.set('pattern', PATTERNS[(PATTERNS.indexOf(s.pattern) + 1) % PATTERNS.length]); render(); return; }
    if (t.id === 'myreset') { if (confirm('¿Seguro? Pierdes tu plantilla y tus monedas.')) { My.reset(); render(); } return; }
    if (t.dataset.k) { My.set(t.dataset.k, t.dataset.c); render(); return; }
    if (t.dataset.pack) { openPackAnim(t.dataset.pack); return; }
    if (t.dataset.buy) { if (My.buy(+t.dataset.buy)) render(); return; }
    if (t.dataset.up) { if (My.upgradeCard(+t.dataset.up)) { render(); onChange && onChange(); } return; }
    if (t.dataset.sell) { if (!My.sell(+t.dataset.sell)) alert('No puedes vender a un titular ni bajar de 14 jugadores.'); render(); return; }
    if (t.dataset.ed) { editName(t.closest('tr').querySelector('.nm'), +t.dataset.ed, render); return; }
    if (t.dataset.look) { lookOpen = lookOpen === +t.dataset.look ? null : +t.dataset.look; render(); return; }
    const tr = t.closest('tr[data-id]');
    if (tr && view === 'xi') {
      const slot = tr.dataset.slot != null ? +tr.dataset.slot : null, id = +tr.dataset.id;
      if (selSlot == null) { if (slot != null) selSlot = slot; }
      else { if (slot !== selSlot) My.setXI(selSlot, id); selSlot = null; }
      render();
    }
  });
}
// Editor de nombre en línea (lo usa también la plantilla de los clubes)
export function editName(span, id, done) {
  if (!span || span.querySelector('input')) return;
  const old = span.textContent, inp = document.createElement('input');
  inp.value = old; inp.maxLength = 22; inp.className = 'nameinp';
  span.textContent = ''; span.appendChild(inp); inp.focus(); inp.select();
  let fin = false;
  const end = ok => { if (fin) return; fin = true; if (ok && inp.value.trim() !== old) renamePlayer(id, inp.value); done && done(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); });
  inp.addEventListener('blur', () => end(true));
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind); else bind();
