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
export const GESTURE = {
  'b-shoot': { up: 'VASELINA', down: 'RASO', side: 'ROSCA', dup: 'TRALLAZO', ddown: 'TRIVELA' },
  'b-pass': { up: 'BOMBEADO', down: 'RASO FUERTE', side: 'PARED', dup: 'CAMBIO DE JUEGO', ddown: 'TACÓN' },
  'b-long': { up: 'HUECO POR ARRIBA', down: 'HUECO RASO FUERTE' },
  'b-sprint': { up: 'SOMBRERO', down: 'AMAGO DE TIRO', side: 'RULETA', dup: 'ELÁSTICA', ddown: 'CAÑO' },
};
function showGesture(el, g) {
  const lb = $('glbl'), txt = g && GESTURE[el.id] && GESTURE[el.id][g];
  if (!lb) return; lb.hidden = !txt; if (!txt) return;
  lb.textContent = txt; lb.style.left = (el.offsetLeft + el.offsetWidth / 2) + 'px'; lb.style.top = (el.offsetTop - 6) + 'px';
}
// sector de 45º del gesto: arriba / abajo / lado / diagonal arriba / diagonal abajo (+ dirección en pantalla = mundo)
const swipeStyle = (sx, sy, e) => {
  const dx = e.clientX - sx, dy = e.clientY - sy, m = Math.hypot(dx, dy); if (m < 26) return null;
  const a = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI;   // -90 (abajo) .. 90 (arriba)
  const g = a > 67.5 ? 'up' : a > 22.5 ? 'dup' : a > -22.5 ? 'side' : a > -67.5 ? 'ddown' : 'down';
  lastGesture = { g, x: dx / m, z: dy / m }; return g;
};
export let lastGesture = null;
const joy = { id: null, x: 0, y: 0 };
let sprintAt = 0, knob, jbase;

// cb: { action(kind, on), pause(), active() -> bool, touch() (primer toque: desbloquea el audio) }
export function setupControls(cb) {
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
  // joystick fijo: el desplazamiento del pulgar respecto al centro, con zona muerta del 12 %
  const joyEl = $('joy'); knob = $('knob'); jbase = $('jbase');
  const joyMove = e => {
    const r = jbase.getBoundingClientRect(), max = r.width * 0.42;
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const m = Math.hypot(dx, dy); if (m > max) { dx *= max / m; dy *= max / m; }
    joy.x = dx / max; joy.y = dy / max;
    if (Math.hypot(joy.x, joy.y) < 0.12) joy.x = joy.y = 0;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  joyEl.addEventListener('pointerdown', e => { cb.touch(); joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (_) {} jbase.classList.add('on'); joyMove(e); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
  const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; jbase.classList.remove('on'); };
  joyEl.addEventListener('lostpointercapture', joyEnd);
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  const bindBtn = (id, down, up) => {
    const el = $(id); let sx = 0, sy = 0, last = null;
    el.addEventListener('pointerdown', e => { e.preventDefault(); cb.touch(); sx = e.clientX; sy = e.clientY; last = e; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (_) {} down && down(); });
    el.addEventListener('pointermove', e => { if (el.classList.contains('down')) { last = e; showGesture(el, swipeStyle(sx, sy, e)); } });
    const end = e => { if (!el.classList.contains('down')) return; el.classList.remove('down'); showGesture(el, null); up && up(swipeStyle(sx, sy, e && e.clientX != null ? e : last)); };
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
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
  let x = joy.x, z = joy.y;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) z -= 1; if (keys.ArrowDown || keys.KeyS) z += 1;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  input.x = x; input.z = z;
  input.sprint = !!(keys.ShiftLeft || keys.ShiftRight || input.sprintBtn);
}

// Suelta todo (pausa, pérdida de foco): sin esto una tecla o un dedo "pegado" seguía moviendo al jugador
export function resetControls() {
  for (const k in keys) keys[k] = false;
  input.x = input.z = joy.x = joy.y = 0; input.press = input.sprint = input.sprintBtn = input.jockey = false; joy.id = null;
  if (knob) knob.style.transform = ''; if (jbase) jbase.classList.remove('on');
  document.querySelectorAll('.b.down').forEach(el => el.classList.remove('down'));
}
