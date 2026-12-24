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
import {showControlGuide,hideControlGuide,setGuideScheme} from './gesture-guide.js';
import { Stick, cleanJoy } from './stick.js';
const DRIFT = 15;   // px/s
const heldButtons=new Map();   // botón → { type, cancel, soft } mientras un dedo lo mantiene
function showGesture(el,g){input.gesture=g?{btn:el.id,g}:null;showControlGuide(el,g);}
// sector de 45º del gesto: arriba / abajo / lado / diagonal arriba / diagonal abajo (+ dirección en pantalla = mundo)
const swipeStyle = (sx, sy, e) => {
  const dx = e.clientX - sx, dy = e.clientY - sy, m = Math.hypot(dx, dy); if (m < 26 || joyCfg.scheme === 'clasico') return null;   // clásico: deslizar no cambia la acción
  const a = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI;   // -90 (abajo) .. 90 (arriba)
  const g = a > 67.5 ? 'up' : a > 22.5 ? 'dup' : a > -22.5 ? 'side' : a > -67.5 ? 'ddown' : 'down';
  lastGesture = { g, x: dx / m, z: dy / m }; return g;
};
export let lastGesture = null;
const joy = { id: null, x: 0, y: 0, type: '', hold: null };   // hold: el dedo sigue puesto pero no cuenta (se paró el juego)
let sprintAt = 0, knob, jbase, CB = null, joyRest = null;

// ---------- Opciones del joystick (Ajustes): se guardan en 'gl_joy' ----------
const JOY_KEY = 'gl_joy';
let joyCfg = cleanJoy(null);
try { joyCfg = cleanJoy(JSON.parse(localStorage.getItem(JOY_KEY) || 'null')); } catch (_) {}
const stick = new Stick(joyCfg);
export const joyOpts = () => ({ ...joyCfg });
export function setJoyOpts(o) {
  joyCfg = cleanJoy({ ...joyCfg, ...o }); stick.cfg = joyCfg;
  try { localStorage.setItem(JOY_KEY, JSON.stringify(joyCfg)); } catch (_) {}
  resetControls(); joyClass(); return joyOpts();
}
function joyClass() { setGuideScheme(joyCfg.scheme === 'clasico'); document.body.classList.toggle('joy-dyn', joyCfg.mode === 'dinamico'); document.body.classList.toggle('joy-fijo', joyCfg.mode === 'fijo'); }

// cb: { action(kind, on), pause(), active() -> bool, live() -> bool (balón en juego), touch() (primer toque: desbloquea el audio) }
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
  // JOYSTICK (v117: fijo, flotante o dinámico; la geometría y la respuesta están en stick.js). Cada dedo lleva su id: un
  // segundo dedo en la zona no lo roba. Si el juego se para con el pulgar puesto (saque, falta), el valor se queda en cero
  // y vuelve solo al reanudarse o al mover el dedo: antes había que levantarlo y volver a tocar.
  const joyEl = $('joy'); knob = $('knob'); jbase = $('jbase'); joyClass();
  let shift = { x: 0, y: 0 };
  const setShift = (x, y) => { shift = { x, y }; jbase.style.translate = x || y ? `${x}px ${y}px` : ''; };
  const geom = () => { const r = jbase.getBoundingClientRect(); return { cx: r.left + r.width / 2 - shift.x, cy: r.top + r.height / 2 - shift.y, r: r.width / 2, max: r.width * 0.42, k: r.width / (jbase.offsetWidth || r.width) || 1, W: innerWidth, H: innerHeight }; };
  const joyDraw = () => {
    joy.x = stick.x; joy.y = stick.y; const g = stick.g;
    setShift(stick.ox - g.cx, stick.oy - g.cy); knob.style.transform = `translate(${stick.kx / g.k}px,${stick.ky / g.k}px)`; jbase.classList.toggle('rim', stick.sprint);
  };
  // hard: se olvida el dedo; si no, sigue siendo suyo y sólo se pone a cero
  joyRest = (hard = true) => {
    if (joy.id === null) hard = true;
    if (hard) { joy.id = null; joy.hold = null; stick.up(); knob.style.transform = ''; setShift(0, 0); jbase.classList.remove('on', 'rim'); }
    else joy.hold = { x: joy.px, y: joy.py };
    joy.x = joy.y = 0;
  };
  joyEl.addEventListener('pointerdown', e => {
    if (e.button > 0) return; cb.touch();
    if (joy.id !== null && joy.id !== e.pointerId) return;   // segundo dedo: no roba el joystick
    if (joy.id !== null) joyRest();
    if (!stick.down(e.clientX, e.clientY, geom())) return;
    joy.id = e.pointerId; joy.type = e.pointerType; joy.hold = null; joy.px = e.clientX; joy.py = e.clientY;
    try { joyEl.setPointerCapture(e.pointerId); } catch (_) {}
    jbase.classList.add('on'); joyDraw();
  });
  const RAW = 'onpointerrawupdate' in window;   // Chrome: la muestra llega antes que con pointermove (que luego la repetiría)
  const joyMove = e => {
    if (e.pointerId !== joy.id) return;
    const list = e.getCoalescedEvents && !(RAW && e.type === 'pointermove') ? e.getCoalescedEvents() : [], pts = list.length ? list : [e];
    for (const q of pts) stick.move(q.clientX, q.clientY);
    const l = pts[pts.length - 1]; joy.px = l.clientX; joy.py = l.clientY;
    if (joy.hold && Math.hypot(joy.px - joy.hold.x, joy.py - joy.hold.y) < 4) return;   // parado: hasta que no se mueva de verdad, no cuenta
    joy.hold = null; joyDraw();
  };
  joyEl.addEventListener('pointermove', joyMove);
  if (RAW) joyEl.addEventListener('pointerrawupdate', joyMove);
  const joyEnd = e => { if (e.pointerId === joy.id) joyRest(); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) joyEl.addEventListener(ev, joyEnd);
  const bindBtn=(id,down,up)=>{
    const el=$(id);let sx=0,sy=0,last=null,pointer=null,downAt=0;
    function finish(e,cancel=false){
      if(pointer===null||(e&&e.pointerId!==pointer))return;
      const q=pointer;pointer=null;heldButtons.delete(id);try{el.releasePointerCapture(q);}catch(_){}el.classList.remove('down');input.gesture=null;hideControlGuide(id);
      if(cancel){cb.cancel?.(id);return;}
      up&&up(swipeStyle(sx,sy,e&&e.clientX!=null?e:last));
    }
    el.addEventListener('pointerdown',e=>{
      if(e.button>0||!cb.active())return;
      if(pointer!==null){if(pointer!==e.pointerId)return;finish(null,true);}   // otro dedo en el mismo botón no cuenta; el mismo id otra vez = el anterior se perdió
      e.preventDefault();cb.touch();sx=e.clientX;sy=e.clientY;last=e;pointer=e.pointerId;downAt=e.timeStamp;
      // soft: el juego se paró con el dedo puesto (sólo SPRINT lo aprovecha: sigue pulsado al reanudarse)
      heldButtons.set(id,{type:e.pointerType,cancel:()=>finish(null,true),rebase:()=>{sx=last.clientX;sy=last.clientY;input.gesture=null;}});el.classList.add('down');try{el.setPointerCapture(e.pointerId);}catch(_){}
      down&&down();showGesture(el,null);
    });
    el.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      // SPRINT se mantiene muchos segundos y el pulgar se va corriendo poco a poco: el origen del gesto le sigue despacio
      // (15 px/s), así esa deriva no acaba en un sombrero al soltar; un deslizamiento de verdad es mucho más rápido
      if(id==='b-sprint'&&e.timeStamp-downAt>400){const dx=e.clientX-sx,dy=e.clientY-sy,m=Math.hypot(dx,dy),k=m>0?Math.min(1,DRIFT*Math.min(.25,Math.max(0,e.timeStamp-last.timeStamp)/1000)/m):0;sx+=dx*k;sy+=dy*k;}
      last=e;showGesture(el,swipeStyle(sx,sy,e));
    });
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
  addEventListener('pointercancel', e => { if (sw && e.pointerId === sw.id) sw = null; });
  addEventListener('pointerup', e => {
    if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, m = Math.hypot(dx, dy), dt = performance.now() - sw.t; sw = null;
    if (m > 45 && dt < 450) cb.action('skill', true, { x: dx / m, z: dy / m });
  });
  // SPRINT: mantener = correr; toque corto con balón = regate
  // arrastrar SPRINT en una dirección = regate especial (sombrero, amago, ruleta, elástica, caño)
  bindBtn('b-sprint', () => { input.sprintBtn = true; sprintAt = performance.now(); }, g => { input.sprintBtn = false; if (g) cb.action('skill', true, { move: g, x: lastGesture.x, z: lastGesture.z }); else if (performance.now() - sprintAt < 200) cb.action('skill'); });

  // ---------- Botones del marcador con otro dedo puesto ----------
  // El navegador sólo da 'click' al dedo que está solo: con el pulgar en el joystick, PAUSA, la táctica o el receptor del
  // saque no respondían. Aquí se pulsan a mano; si además llega el click de verdad, se ignora (no cuenta dos veces).
  let hud = null, made = null;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !cb.active() || (joy.id === null && !heldButtons.size)) return;
    const el = e.target.closest && e.target.closest('button:not(.b)'); if (el && el.id !== 'appealb') hud = { el, id: e.pointerId, x: e.clientX, y: e.clientY };   // appealb ya va con pointerdown
  }, true);
  addEventListener('pointercancel', e => { if (hud && hud.id === e.pointerId) hud = null; }, true);
  addEventListener('pointerup', e => {
    if (!hud || hud.id !== e.pointerId) return; const h = hud; hud = null;
    if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 24 || !h.el.isConnected) return;
    made = null; h.el.click(); made = { el: h.el, t: performance.now() };
  });
  addEventListener('click', e => { if (made && e.isTrusted && performance.now() - made.t < 700 && made.el.contains(e.target)) { made = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // ---------- Dedos perdidos ----------
  // La lista de toques del sistema manda: si un control cree que tiene un dedo y ya no está (una llamada, el centro de
  // control, un aviso… en iPhone a veces no llega el pointercancel), se suelta en cuanto toca o levanta cualquier otro.
  const reconcile = e => {
    const on = sel => [...e.touches].some(t => t.target && t.target.closest && t.target.closest(sel));
    if (joy.id !== null && joy.type === 'touch' && !on('#joy')) joyRest();
    for (const [id, h] of [...heldButtons]) if (h.type === 'touch' && !on('#' + id)) h.cancel();
  };
  for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, reconcile, { capture: true, passive: true });
  // la app deja de verse o cambia de orientación: todo suelto (también online, donde la pausa no para el partido)
  addEventListener('blur', () => resetControls()); addEventListener('pagehide', () => resetControls()); addEventListener('orientationchange', () => resetControls());
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetControls(); }); document.addEventListener('freeze', () => resetControls());
  // cambio de tamaño (barra de Safari, giro): el círculo vuelve a colocarse bajo el pulgar sin soltarlo; si la pantalla gira, se suelta
  let wide = innerWidth > innerHeight;
  addEventListener('resize', () => {
    const w = innerWidth > innerHeight; if (w !== wide) { wide = w; resetControls(); return; }
    if (joy.id !== null) { const o = stick.g; stick.g = geom(); if (joyCfg.mode === 'fijo') { stick.ox += stick.g.cx - o.cx; stick.oy += stick.g.cy - o.cy; } if (!joy.hold) joyDraw(); }
  });
  // iOS: sin zoom por doble toque, sin lupa ni menú de selección sobre los controles (no tienen 'click' que perder)
  for (const el of [joyEl, $('btns')]) { el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); for (const ev of ['dblclick', 'selectstart', 'dragstart']) el.addEventListener(ev, e => e.preventDefault()); }
}

// Stick virtual (pruebas y entrenamiento guiado): mismo camino que el joystick táctil
export function setStick(x, z) { joy.x = x; joy.y = z; joy.hold = null; }
// ¿hay alguien tocando? (un dedo, una tecla o un botón del mando mantenidos, aunque no se muevan)
export const handsOn = () => joy.id !== null || heldButtons.size > 0 || Object.values(keys).some(Boolean) || (pad.on && pad.prev.some(Boolean));
// estado de los toques (pruebas)
export const touchState = () => ({ joy: joy.id, hold: !!joy.hold, x: joy.x, z: joy.y, rim: stick.sprint, held: [...heldButtons.keys()], sprint: !!input.sprintBtn });

// Se llama una vez por paso de simulación: combina joystick y teclado en una dirección de módulo <= 1
export function readInput() {
  pollPad();
  // el dedo seguía puesto cuando se paró el juego: al volver a jugarse, vuelve a contar
  if (CB?.live?.()) { if (joy.hold) { joy.hold = null; joy.x = stick.x; joy.y = stick.y; } if (sprintHeld && !input.sprintBtn) input.sprintBtn = heldButtons.has('b-sprint'); sprintHeld = false; }
  let x = joy.x + pad.x, z = joy.y + pad.z;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) z -= 1; if (keys.ArrowDown || keys.KeyS) z += 1;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  input.x = x; input.z = z;
  input.sprint = !!(keys.ShiftLeft || keys.ShiftRight || input.sprintBtn || pad.sprint || (stick.sprint && joy.id !== null && !joy.hold));
}

// Suelta todo (pausa, pérdida de foco): sin esto una tecla o un dedo "pegado" seguía moviendo al jugador.
// soft (saque, falta, cambio de jugador automático): se borra lo que hubiera, pero el pulgar del joystick y el de SPRINT
// siguen siendo suyos y vuelven a contar cuando el balón está en juego (ver readInput)
let sprintHeld = false;
export function resetControls(soft = false) {
  for (const k in keys) keys[k] = false;
  if (joyRest) joyRest(!soft); else joy.x = joy.y = 0;
  input.x = input.z = 0; input.press = input.sprint = input.sprintBtn = input.jockey = false; sprintHeld = false;
  for (const [id, h] of [...heldButtons]) if (soft && id === 'b-sprint') { sprintHeld = true; sprintAt = -1e9; h.rebase(); } else h.cancel();
  input.gesture=null;hideControlGuide();
  document.querySelectorAll('.b.down').forEach(el => { if (!heldButtons.has(el.id)) el.classList.remove('down'); });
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
  if (!gp) { if (pad.on) {   // se apaga o se queda sin batería con un botón pulsado: ese botón ya no se va a soltar, así que se anula
    for (const [i, id] of [[0, 'b-pass'], [1, 'b-shoot'], [2, 'b-cross'], [3, 'b-long']]) if (pad.prev[i]) CB?.cancel?.(id);
    pad.prev = []; pad.rs = false; pad.on = false; pad.x = pad.z = 0; pad.sprint = false; document.body.classList.remove('pad'); } return; }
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
