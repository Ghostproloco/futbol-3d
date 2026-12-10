// Entrada: teclado, joystick táctil y botones. Traduce todo a `input` (dirección, sprint) y a acciones
// ('passDown', 'passUp', 'shootDown', 'shootUp', 'long', 'cross', 'skill') que main.js resuelve en action().
// Mapa de teclado (mundo): flechas/WASD mueven, J pase/cambio, K tiro/entrada, L al hueco/presión,
// I centro/contención, Shift sprint (toque corto = regate), Esc/P pausa.
const $ = id => document.getElementById(id);
export const input = { x: 0, z: 0, sprint: false, press: false };
const keys = {};
// modificador de teclado al soltar: Q = arriba, F = abajo, E = lado, R = diagonal arriba, V = diagonal abajo
const keyStyle = () => keys.KeyQ ? 'up' : keys.KeyF ? 'down' : keys.KeyE ? 'side' : keys.KeyR ? 'dup' : keys.KeyV ? 'ddown' : null;
// gesto al soltar un botón: deslizar el dedo fuera del punto donde se pulsó (> 26 px)
// 8 direcciones agrupadas en 5: up, down, side (izq./der.), dup (diagonal arriba), ddown (diagonal abajo)
export {GESTURE} from './gesture-guide.js';
import {showControlGuide,hideControlGuide} from './gesture-guide.js';
const heldButtons=new Map();
function showGesture(el,g){input.gesture=g?{btn:el.id,g}:null;showControlGuide(el,g);}
// sector de 45º del gesto: arriba / abajo / lado / diagonal arriba / diagonal abajo (+ dirección en pantalla = mundo)
const swipeStyle = (sx, sy, e) => {
  const dx = e.clientX - sx, dy = e.clientY - sy, m = Math.hypot(dx, dy); if (m < 26) return null;
  const a = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI;   // -90 (abajo) .. 90 (arriba)
  const g = a > 67.5 ? 'up' : a > 22.5 ? 'dup' : a > -22.5 ? 'side' : a > -67.5 ? 'ddown' : 'down';
  lastGesture = { g, x: dx / m, z: dy / m }; return g;
};
export let lastGesture = null;
const joy = { id: null, x: 0, y: 0 };
let sprintAt = 0, knob, jbase, CB = null;

// cb: { action(kind, on), pause(), active() -> bool, touch() (primer toque: desbloquea el audio) }
export function setupControls(cb) {
  CB = cb;
  addEventListener('keydown', e => {
    if (e.repeat) return; keys[e.code] = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') sprintAt = performance.now();
    if (!cb.active()) return;
    if (e.code === 'KeyJ') cb.action('passDown');
    if (e.code === 'KeyL') cb.action('long', true);
    if (e.code === 'KeyI') cb.action('cross', true);
    if (e.code === 'KeyK') cb.action('shootDown');
    if (e.code === 'Escape' || e.code === 'KeyP') cb.pause();
  });
  addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'KeyK') cb.action('shootUp', false, keyStyle());
    if (e.code === 'KeyJ') cb.action('passUp', false, keyStyle());
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && performance.now() - sprintAt < 200) { const ks = keyStyle(); cb.action('skill', true, ks ? { move: ks, x: 0, z: 0 } : null); }
    if (e.code === 'KeyL') cb.action('long', false, keyStyle());
    if (e.code === 'KeyI') cb.action('cross', false);
  });
  // v57: JOYSTICK FLOTANTE. Si el pulgar cae lejos del círculo, el círculo se mueve debajo del pulgar (antes el
  // desplazamiento se medía desde la esquina: tocar un poco más arriba ya era correr a tope hacia arriba y costaba
  // apuntar). Zona muerta del 10 % y curva suave para poder andar y ajustar fino; a partir del 85 % es velocidad máxima.
  // Si el pulgar se va muy lejos, el círculo le sigue (no se queda "atascado" al tope).
  const joyEl = $('joy'); knob = $('knob'); jbase = $('jbase');
  let ox = 0, oy = 0, shift = { x: 0, y: 0 };
  const baseCenter = () => { const r = jbase.getBoundingClientRect(); return { x: r.left + r.width / 2 - shift.x, y: r.top + r.height / 2 - shift.y, w: r.width }; };
  const setShift = (x, y) => { shift = { x, y }; jbase.style.translate = x || y ? `${x}px ${y}px` : ''; };
  const joyMove = e => {
    const max = jbase.getBoundingClientRect().width * 0.42;
    let dx = e.clientX - ox, dy = e.clientY - oy, m = Math.hypot(dx, dy);
    if (m > max * 1.6) { const k = (m - max * 1.6) / m; ox += dx * k; oy += dy * k; const c = baseCenter(); setShift(ox - c.x, oy - c.y); dx = e.clientX - ox; dy = e.clientY - oy; m = Math.hypot(dx, dy); }
    if (m > max) { dx *= max / m; dy *= max / m; }
    const r = Math.hypot(dx, dy) / max, mag = r < 0.1 ? 0 : Math.min(1, Math.pow((r - 0.1) / 0.75, 0.85));
    joy.x = r ? dx / max / r * mag : 0; joy.y = r ? dy / max / r * mag : 0;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  joyEl.addEventListener('pointerdown', e => {
    cb.touch(); joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (_) {}
    const c = baseCenter(), near = Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.w * 0.55;
    if (near || document.body.classList.contains('editlay')) { ox = c.x; oy = c.y; setShift(0, 0); }
    else { ox = e.clientX; oy = e.clientY; setShift(ox - c.x, oy - c.y); }
    jbase.classList.add('on'); joyMove(e);
  });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
  const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; setShift(0, 0); jbase.classList.remove('on'); };
  joyEl.addEventListener('lostpointercapture', joyEnd);
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  const bindBtn=(id,down,up)=>{
    const el=$(id);let sx=0,sy=0,last=null,pointer=null;
    function finish(e,cancel=false){
      if(pointer===null||(e&&e.pointerId!==pointer))return;
      pointer=null;heldButtons.delete(id);el.classList.remove('down');input.gesture=null;hideControlGuide(id);
      if(cancel){cb.cancel?.(id);return;}
      up&&up(swipeStyle(sx,sy,e&&e.clientX!=null?e:last));
    }
    el.addEventListener('pointerdown',e=>{
      if(!cb.active()||pointer!==null)return;e.preventDefault();cb.touch();sx=e.clientX;sy=e.clientY;last=e;pointer=e.pointerId;
      heldButtons.set(id,()=>finish(null,true));el.classList.add('down');try{el.setPointerCapture(e.pointerId);}catch(_){}
      down&&down();showGesture(el,null);
    });
    el.addEventListener('pointermove',e=>{if(e.pointerId===pointer){last=e;showGesture(el,swipeStyle(sx,sy,e));}});
    el.addEventListener('pointerup',e=>finish(e));
    el.addEventListener('pointercancel',e=>finish(e,true));
    el.addEventListener('lostpointercapture',e=>finish(e,true));
  };
  bindBtn('b-pass', () => cb.action('passDown'), g => cb.action('passUp', false, g));
  bindBtn('b-shoot', () => cb.action('shootDown'), g => cb.action('shootUp', false, g));
  bindBtn('b-cross', () => cb.action('cross', true), () => cb.action('cross', false));
  bindBtn('b-long', () => cb.action('long', true), g => cb.action('long', false, g));
  // regate con gesto: deslizar rápido por el campo (fuera del joystick y los botones) = regate hacia ese lado
  let sw = null;
  addEventListener('pointerdown', e => { if (!cb.active() || e.target.closest('#joy,#btns,button,#restart-panel,#trainbar,.panel')) return; sw = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
  addEventListener('pointerup', e => {
    if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, m = Math.hypot(dx, dy), dt = performance.now() - sw.t; sw = null;
    if (m > 45 && dt < 450) cb.action('skill', true, { x: dx / m, z: dy / m });
  });
  // SPRINT: mantener = correr; toque corto con balón = regate
  // arrastrar SPRINT en una dirección = regate especial (sombrero, amago, ruleta, elástica, caño)
  bindBtn('b-sprint', () => { input.sprintBtn = true; sprintAt = performance.now(); }, g => { input.sprintBtn = false; if (g) cb.action('skill', true, { move: g, x: lastGesture.x, z: lastGesture.z }); else if (performance.now() - sprintAt < 200) cb.action('skill'); });
}

// Stick virtual (pruebas y entrenamiento guiado): mismo camino que el joystick táctil
export function setStick(x, z) { joy.x = x; joy.y = z; }

// Se llama una vez por paso de simulación: combina joystick y teclado en una dirección de módulo <= 1
export function readInput() {
  pollPad();
  let x = joy.x + pad.x, z = joy.y + pad.z;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) z -= 1; if (keys.ArrowDown || keys.KeyS) z += 1;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  input.x = x; input.z = z;
  input.sprint = !!(keys.ShiftLeft || keys.ShiftRight || input.sprintBtn || pad.sprint);
}

// Suelta todo (pausa, pérdida de foco): sin esto una tecla o un dedo "pegado" seguía moviendo al jugador
export function resetControls() {
  for (const k in keys) keys[k] = false;
  input.x = input.z = joy.x = joy.y = 0; input.press = input.sprint = input.sprintBtn = input.jockey = false; joy.id = null;
  if (knob) knob.style.transform = ''; if (jbase) { jbase.classList.remove('on'); jbase.style.translate = ''; }
  for(const cancel of [...heldButtons.values()])cancel();
  input.gesture=null;hideControlGuide();
  document.querySelectorAll('.b.down').forEach(el => el.classList.remove('down'));
}

// ---------- Mando (PlayStation / Xbox por Bluetooth o USB, "standard mapping" de la Gamepad API) ----------
// En el partido: stick izq. mueve · ✕/A pase (mantén = largo) · ○/B tiro · □/X centro (sin balón: contención) ·
// △/Y al hueco (sin balón: presión) · R1/RB o R2/RT sprint (toque = regate) · L1/LB cambiar jugador ·
// L2/LT o stick derecho = regate hacia donde lo muevas · OPTIONS/START pausa.
// En los menús: cruceta o stick para moverte entre botones, ✕/A pulsar, ○/B volver.
const pad = { x: 0, z: 0, sprint: false, prev: [], on: false, rs: false, navT: 0, sprintAt: 0 };
export const padState = pad;
const PAD_ACT = [ // botón → [al pulsar, al soltar]
  [0, () => CB.action('passDown'), () => CB.action('passUp', false, null)],
  [1, () => CB.action('shootDown'), () => CB.action('shootUp', false, null)],
  [2, () => CB.action('cross', true), () => CB.action('cross', false)],
  [3, () => CB.action('long', true), () => CB.action('long', false, null)],
  [4, () => CB.action('switch', true), null],
  [6, () => CB.action('skill', true, Math.hypot(pad.x, pad.z) > 0.3 ? { x: pad.x, z: pad.z } : null), null],
];
function focusables() { return [...document.querySelectorAll('.screen:not(.hide) button, .screen:not(.hide) select, .screen:not(.hide) input, dialog[open] button, #onlinem:not(.hide) button, #onlinem:not(.hide) input')].filter(el => el.offsetParent !== null && !el.disabled); }
function padNav(dir) {
  const list = focusables(); if (!list.length) return;
  const cur = document.activeElement, i = list.indexOf(cur);
  if (i < 0) { list[0].focus(); return; }
  // al más cercano en esa dirección (cuadrícula de tarjetas), si no, siguiente/anterior
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bd = 1e9;
  for (const el of list) { if (el === cur) continue; const q = el.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
    const along = dir === 'r' ? dx : dir === 'l' ? -dx : dir === 'd' ? dy : -dy, across = dir === 'r' || dir === 'l' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 4) continue; const sc = along + across * 2; if (sc < bd) { bd = sc; best = el; } }
  (best || list[(i + (dir === 'r' || dir === 'd' ? 1 : -1) + list.length) % list.length]).focus();
  document.activeElement?.scrollIntoView?.({ block: 'nearest' });
}
function pollPad() {
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
  if (!gp) { if (pad.on) { pad.on = false; pad.x = pad.z = 0; pad.sprint = false; document.body.classList.remove('pad'); } return; }
  if (!pad.on) { pad.on = true; document.body.classList.add('pad'); CB?.touch?.(); padToast('🎮 Mando conectado · ✕ pase · ○ tiro · □ centro · △ al hueco · R1 sprint · L1 cambio'); }
  const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  const dz = v => Math.abs(v) < 0.18 ? 0 : v;
  let x = dz(gp.axes[0] || 0), z = dz(gp.axes[1] || 0);
  if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) z = -1; if (b(13)) z = 1;
  const playing = CB && CB.active();
  const was = i => !!pad.prev[i], now = [];
  for (let i = 0; i < 17; i++) now[i] = b(i);
  if (playing) {
    pad.x = x; pad.z = z;
    for (const [i, dn, up] of PAD_ACT) { if (now[i] && !was(i)) dn(); else if (!now[i] && was(i) && up) up(); }
    const spr = now[5] || now[7];
    if (spr && !pad.sprint) pad.sprintAt = performance.now();
    if (!spr && pad.sprint && performance.now() - pad.sprintAt < 200) CB.action('skill', true, null);   // toque corto = regate
    pad.sprint = spr;
    const rx = dz(gp.axes[2] || 0), rz = dz(gp.axes[3] || 0), rm = Math.hypot(rx, rz);
    if (rm > 0.7 && !pad.rs) { pad.rs = true; CB.action('skill', true, { x: rx / rm, z: rz / rm }); } else if (rm < 0.3) pad.rs = false;
  } else {
    pad.x = pad.z = 0; pad.sprint = false;
    const t = performance.now();
    if (Math.hypot(x, z) > 0.5 && t > pad.navT) { pad.navT = t + (pad.navHeld ? 160 : 320); pad.navHeld = true; padNav(Math.abs(x) > Math.abs(z) ? (x > 0 ? 'r' : 'l') : (z > 0 ? 'd' : 'u')); }
    else if (Math.hypot(x, z) <= 0.5) { pad.navHeld = false; pad.navT = 0; }
    if (now[0] && !was(0)) { const el = document.activeElement; if (el && el !== document.body) el.click(); else focusables()[0]?.focus(); }
    if (now[1] && !was(1)) { const bk = [...document.querySelectorAll('.screen:not(.hide) .back, #onlinem:not(.hide) #on-close')].find(el => el.offsetParent !== null); bk?.click(); }
  }
  if ((now[9] && !was(9)) && playing) CB.pause();
  pad.prev = now;
}
// en los menús no hay bucle del partido: se sondea el mando aparte
(function menuPadLoop() { if (!CB || !CB.active()) pollPad(); requestAnimationFrame(menuPadLoop); })();
function padToast(t) {
  const el = document.createElement('div'); el.className = 'padtoast'; el.textContent = t; document.body.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}
