// Mi Equipo: plantilla propia con monedas, sobres, mercado y once titular (se guarda en este móvil).
import { CLUBS, POS, ALL_IDS, card, crestURL, renamePlayer, setLook } from './data.js';
import { fillFaces, faceKey } from './portrait.js';
import { SKIN_TONES, HAIR_COLORS, HAIR_NAMES, BEARD_NAMES } from './models.js';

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
  return { coins: 2000, name: 'Mi Equipo', short: 'MIE', c1: '#5b2d8e', c2: '#ffe100', pattern: 'solid', cards, xi: cards.slice(0, 11), market: null, w: 0, d: 0, l: 0 };
}
let S = null;
function load() {
  if (S) return S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.cards)) S = fresh();
  return S;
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
    const list = [...xi.filter(id => id != null), ...free.slice(0, 7)].map((id, i) => ({ ...card(id), num: NUMS[i] }));
    return list;
  },
  ovr() { const l = this.lineup().slice(0, 11); return Math.round(l.reduce((a, p) => a + p.ovr, 0) / Math.max(1, l.length)); },
  // rival con media parecida
  rival() {
    const o = this.ovr(), c = CLUBS.map((x, i) => [i, Math.abs(x.rating - o)]).filter(a => a[1] <= 6);
    return c.length ? pick(c)[0] : (Math.random() * CLUBS.length) | 0;
  },
  reward(gf, ga) {
    const s = load(), r = gf > ga ? 300 : gf === ga ? 150 : 80, total = r + 25 * gf;
    s.coins += total; if (gf > ga) s.w++; else if (gf === ga) s.d++; else s.l++;
    s.market = null; save();
    return total;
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
  $('myovr').textContent = 'Media ' + My.ovr() + ` · ${s.w}V ${s.d}E ${s.l}D`;
  for (const b of $('mytabs').children) b.classList.toggle('on', b.dataset.v === view);
}
function render() {
  head();
  const v = $('myview'), s = load();
  if (view === 'club') {
    const sw = (k) => COLORS.map(c => `<button class="sw${s[k] === c ? ' on' : ''}" data-k="${k}" data-c="${c}" style="background:${c}"></button>`).join('');
    v.innerHTML = `<button class="cta" id="myplay">Jugar partido</button>
      <p class="help">Victoria 300 · empate 150 · derrota 80 · +25 por gol. Rival de media parecida.</p>
      <div class="kit"><div><small>Color principal</small><div class="sws">${sw('c1')}</div></div>
      <div><small>Color secundario</small><div class="sws">${sw('c2')}</div></div>
      <button class="link" id="mypat">Diseño: ${PAT_NAME[s.pattern] || s.pattern}</button></div>
      <button class="link" id="myreset">Empezar de cero</button>`;
  } else if (view === 'xi') {
    const xi = s.xi, rest = s.cards.filter(id => !xi.includes(id)).sort((a, b) => card(b).ovr - card(a).ovr);
    const row = (id, label, slot) => {
      const p = card(id), wrongGK = slot != null && (POS[slot] === 'POR') !== (p.pos === 'POR');
      return `<tr class="${slot === selSlot && slot != null ? 'sel' : ''}${wrongGK ? ' warn' : ''}" data-id="${id}" ${slot != null ? `data-slot="${slot}"` : ''}>
        <td>${label}</td><td class="l"><span class="nm">${esc(p.name)}</span> <small>${p.pos} · ${CLUBS[p.club].short}</small></td><td><b class="o ${tier(p.ovr)}">${p.ovr}</b></td>
        <td><button class="mini ed" data-ed="${id}" aria-label="Cambiar nombre">✎</button> <button class="mini lk" data-look="${id}" aria-label="Aspecto">👤</button></td>
        <td>${slot == null ? `<button class="mini sell" data-sell="${id}">Vender ${My.sellValue(id)}</button>` : ''}</td></tr>${lookOpen === id ? lookRow(p) : ''}`;
    };
    v.innerHTML = `<p class="help">${selSlot == null ? 'Toca un puesto del once y luego el jugador que quieras poner.' : 'Ahora toca el jugador para el puesto <b>' + POS[selSlot] + '</b>.'}</p>
      <div class="tblwrap"><table class="xi">${xi.map((id, i) => row(id, POS[i], i)).join('')}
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
    const t = e.target; if (!t.dataset.lk) return;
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
