// Botones configurables: mover y cambiar el tamaño del joystick y de los botones del partido.
// Se guarda en localStorage ('gl_layout') como { id: { dx, dy, s, o } } (o = opacidad, v117; si falta, 1) y se aplica con las
// propiedades CSS `translate` y `scale` (no chocan con el `transform` de .b.down ni del joystick).
const KEY = 'gl_layout';
const ITEMS = [
  { id: 'jbase', move: 'joy', name: 'Joystick' },
  { id: 'b-shoot', name: 'Tiro' }, { id: 'b-pass', name: 'Pase' },
  { id: 'b-long', name: 'Al hueco' }, { id: 'b-cross', name: 'Centro' }, { id: 'b-sprint', name: 'Sprint' },
];
const S_MIN = 0.7, S_MAX = 1.6, O_MIN = 0.25;
const $ = id => document.getElementById(id);
// lo guardado se limpia al leerlo: un valor roto (texto, null, NaN) dejaba el botón sin sitio o rompía el editor
export function cleanLayout(raw) {
  const out = {}, num = (v, d, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
  if (raw && typeof raw === 'object') for (const it of ITEMS) {
    const v = raw[it.id]; if (!v || typeof v !== 'object') continue;
    out[it.id] = { dx: num(v.dx, 0, -4000, 4000), dy: num(v.dy, 0, -4000, 4000), s: num(v.s, 1, S_MIN, S_MAX) };
    if (Number.isFinite(v.o)) out[it.id].o = num(v.o, 1, O_MIN, 1);
  }
  return out;
}
const load = () => { try { return cleanLayout(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { return {}; } };
let lay = load();

function save() { try { localStorage.setItem(KEY, JSON.stringify(lay)); } catch (_) {} }
const get = id => lay[id] || (lay[id] = { dx: 0, dy: 0, s: 1 });

export function applyLayout() {
  for (const it of ITEMS) {
    const v = lay[it.id] || { dx: 0, dy: 0, s: 1 };
    const mv = $(it.move || it.id), el = $(it.id);
    if (!mv || !el) continue;
    // joystick dinámico: la zona es toda la mitad izquierda y no se mueve; sólo cambia dónde descansa el círculo
    const fixed = it.id === 'jbase' && document.body.classList.contains('joy-dyn');
    mv.style.translate = !fixed && (v.dx || v.dy) ? `${v.dx}px ${v.dy}px` : '';
    if (it.id === 'jbase') el.style.margin = fixed && (v.dx || v.dy) ? `0 0 ${-v.dy}px ${v.dx}px` : '';
    el.style.scale = v.s !== 1 ? String(v.s) : '';
    // colocado en otra pantalla (otro móvil, con o sin la barra de Safari, girado): si aquí se sale, se mete sin tocar lo guardado
    if (!editing && !fixed && (v.dx || v.dy) && !el.classList.contains('on') && el.getBoundingClientRect().width) {
      const q = inside(it, { ...v }); if (q.dx !== v.dx || q.dy !== v.dy) mv.style.translate = `${q.dx}px ${q.dy}px`;
    }
    if (v.o != null && v.o < 1) el.style.setProperty('--op', String(Math.max(O_MIN, v.o))); else el.style.removeProperty('--op');
  }
}

// Escala del contenedor (#btns se reduce a .85 en pantallas bajas): los px de arrastre se dividen por ella.
function parentScale(el) {
  const p = el.offsetParent; if (!p || !p.offsetWidth) return 1;
  return p.getBoundingClientRect().width / p.offsetWidth || 1;
}

// Mantener el elemento dentro de la pantalla.
const keepInside = it => inside(it, get(it.id));
function inside(it, v) {
  const el = $(it.id), r = el.getBoundingClientRect(), k = parentScale($(it.move || it.id));
  const W = innerWidth, H = innerHeight, m = 4;
  if (r.left < m) v.dx += (m - r.left) / k; else if (r.right > W - m) v.dx -= (r.right - W + m) / k;
  if (r.top < m) v.dy += (m - r.top) / k; else if (r.bottom > H - m) v.dy -= (r.bottom - H + m) / k;
  v.dx = Math.round(v.dx); v.dy = Math.round(v.dy); return v;
}

let editing = false, sel = null, drag = null, onDone = null;

function select(it) {
  sel = it;
  for (const i of ITEMS) $(i.id).classList.toggle('laysel', i === it);
  if (it) { const r = $(it.id).getBoundingClientRect(); $('laybar').classList.toggle('low', r.top + r.height / 2 < innerHeight * 0.5); }
  $('lay-name').textContent = it ? it.name + ' · ' + Math.round(get(it.id).s * 100) + '%' : 'Todos los controles';
  // con todos: la media (al moverlo se igualan)
  const list = it ? [it] : ITEMS, o = list.reduce((s, i) => s + (get(i.id).o ?? 1), 0) / list.length;
  $('lay-op').value = Math.round((1 - o) * 100); $('lay-opv').textContent = $('lay-op').value + '%';
}
const itemAt = t => ITEMS.find(it => t.closest('#' + it.id));

function down(e) {
  if (!editing) return;
  if (e.target.closest('#laybar')) return;
  e.preventDefault(); e.stopPropagation();
  const it = itemAt(e.target); if (!it) { select(null); return; }   // fuera: − / + y la transparencia valen para todos
  select(it);
  const v = get(it.id);
  drag = { id: e.pointerId, it, x: e.clientX, y: e.clientY, dx: v.dx, dy: v.dy, k: parentScale($(it.move || it.id)) };
}
function move(e) {
  if (!editing || !drag || e.pointerId !== drag.id) return;
  e.preventDefault(); e.stopPropagation();
  const v = get(drag.it.id);
  v.dx = Math.round(drag.dx + (e.clientX - drag.x) / drag.k); v.dy = Math.round(drag.dy + (e.clientY - drag.y) / drag.k);
  applyLayout();
}
function up(e) {
  if (!editing) return;
  if (e.target.closest && e.target.closest('#laybar')) return;
  e.preventDefault(); e.stopPropagation();
  if (drag && e.pointerId === drag.id) { keepInside(drag.it); applyLayout(); select(drag.it); drag = null; }
}
for (const [ev, fn] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]) addEventListener(ev, fn, true);

function resize(f) {
  const list = sel ? [sel] : ITEMS;
  for (const it of list) { const v = get(it.id); v.s = Math.round(Math.min(S_MAX, Math.max(S_MIN, v.s + f)) * 100) / 100; }
  applyLayout(); for (const it of list) keepInside(it); applyLayout(); select(sel);
}
function setTransparency(pct) {
  const o = Math.round(Math.min(1, Math.max(O_MIN, 1 - pct / 100)) * 100) / 100;
  for (const it of sel ? [sel] : ITEMS) get(it.id).o = o;
  applyLayout(); $('lay-opv').textContent = Math.round((1 - o) * 100) + '%';
}

export function openLayoutEditor(done) {
  editing = true; onDone = done;
  document.body.classList.add('editlay'); $('hud').classList.remove('hide'); $('laybar').classList.remove('hide');
  applyLayout(); select(null);
}
function close(keep) {
  if (!keep) lay = load(); else save();
  editing = false; drag = null; select(null);
  document.body.classList.remove('editlay'); $('hud').classList.add('hide'); $('laybar').classList.add('hide');
  applyLayout(); onDone && onDone();
}

export function setupLayout() {
  $('lay-minus').onclick = () => resize(-0.1);
  $('lay-plus').onclick = () => resize(0.1);
  $('lay-op').oninput = e => setTransparency(+e.target.value);
  $('lay-reset').onclick = () => { lay = {}; applyLayout(); select(null); };
  $('lay-ok').onclick = () => close(true);
  $('lay-cancel').onclick = () => close(false);
  applyLayout();
  // el HUD sólo tiene medidas cuando se ve: al aparecer (empieza el partido) y al cambiar de tamaño o girar, se comprueba que todo cabe
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (!editing && !$('hud').classList.contains('hide')) applyLayout(); }).observe($('hud'));
}
export const layoutState = () => JSON.parse(JSON.stringify(lay));
