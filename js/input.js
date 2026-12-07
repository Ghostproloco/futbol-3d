// Entrada: teclado, joystick táctil y botones. Traduce todo a `input` (dirección, sprint) y a acciones
// ('passDown', 'passUp', 'shootDown', 'shootUp', 'long', 'cross', 'skill') que main.js resuelve en action().
// Mapa de teclado (mundo): flechas/WASD mueven, J pase/cambio, K tiro/entrada, L al hueco/presión,
// I centro/contención, Shift sprint (toque corto = regate), Esc/P pausa.
const $ = id => document.getElementById(id);
export const input = { x: 0, z: 0, sprint: false, press: false };
const keys = {};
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
    if (e.code === 'KeyK') cb.action('shootUp');
    if (e.code === 'KeyJ') cb.action('passUp');
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && performance.now() - sprintAt < 200) cb.action('skill');
    if (e.code === 'KeyL') cb.action('long', false);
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
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); cb.touch(); el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (_) {} down && down(); });
    const end = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); up && up(); };
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  bindBtn('b-pass', () => cb.action('passDown'), () => cb.action('passUp'));
  bindBtn('b-shoot', () => cb.action('shootDown'), () => cb.action('shootUp'));
  bindBtn('b-cross', () => cb.action('cross', true), () => cb.action('cross', false));
  bindBtn('b-long', () => cb.action('long', true), () => cb.action('long', false));
  // SPRINT: mantener = correr; toque corto con balón = regate
  bindBtn('b-sprint', () => { input.sprintBtn = true; sprintAt = performance.now(); }, () => { input.sprintBtn = false; if (performance.now() - sprintAt < 200) cb.action('skill'); });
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
