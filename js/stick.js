// Joystick táctil (v117): la geometría y la respuesta, sin DOM (js/input.js le pasa los toques y dibuja).
// - Fijo: el centro no se mueve; hay que tocar el círculo (o muy cerca).
// - Flotante: si el pulgar cae lejos, el círculo va debajo del pulgar; si se va muy lejos, le sigue.
// - Dinámico: aparece donde cae el pulgar en toda la mitad izquierda.
export const MODES = ['fijo', 'flotante', 'dinamico'], SENS = ['baja', 'media', 'alta'], DEAD = ['pequena', 'media', 'grande'];
// esquema de los botones: clásico = un botón, una acción (deslizar el dedo no la cambia); avanzado = deslizar al soltar elige
// el tipo de tiro, pase o regate (como hasta la v116; por eso es el de siempre para quien ya jugaba)
export const SCHEMES = ['clasico', 'avanzado'];
export const JOY_DEFAULTS = Object.freeze({ mode: 'flotante', sens: 'media', dead: 'media', rim: false, scheme: 'avanzado' });
// recorrido (en radios del círculo) para correr a tope, y forma de la respuesta
const FULL = { baja: 1, media: 0.85, alta: 0.62 }, POW = { baja: 1.2, media: 1, alta: 0.85 };
const DEADZONE = { pequena: 0.07, media: 0.13, grande: 0.22 };
// Andar, trotar y correr: tres zonas anchas (donde la curva casi no sube) unidas por rampas. Sigue siendo analógico:
// siempre crece, pero cuesta poco quedarse andando (~2 m/s) o trotando (~3,7 m/s).
const KNOTS = [[0, 0.16], [0.12, 0.30], [0.30, 0.36], [0.48, 0.58], [0.70, 0.66], [0.92, 1], [1, 1]];
export const NOISE = 1.2;                       // px: el temblor del dedo por debajo de esto no mueve nada
const FOLLOW = 1.6, RIM_ON = 1.3, RIM_OFF = 1.1;

export function cleanJoy(raw) {
  const o = raw && typeof raw === 'object' ? raw : {}, pick = (l, v, d) => l.includes(v) ? v : d;
  return { mode: pick(MODES, o.mode, JOY_DEFAULTS.mode), sens: pick(SENS, o.sens, JOY_DEFAULTS.sens), dead: pick(DEAD, o.dead, JOY_DEFAULTS.dead), rim: o.rim === true, scheme: pick(SCHEMES, o.scheme, JOY_DEFAULTS.scheme) };
}
export const fullTravel = cfg => FULL[cfg.sens];
export const deadZone = cfg => DEADZONE[cfg.dead];
// r = recorrido / radio → velocidad pedida (0..1). moving: ya se movía (el borde de la zona muerta no parpadea)
export function response(r, cfg, moving = false) {
  const d = deadZone(cfg); if (r < (moving ? d * 0.7 : d)) return 0;
  const u = Math.pow(Math.min(1, Math.max(0, (r - d) / (FULL[cfg.sens] - d))), POW[cfg.sens]);
  for (let i = 1; i < KNOTS.length; i++) if (u <= KNOTS[i][0]) { const [a, va] = KNOTS[i - 1], [b, vb] = KNOTS[i]; return va + (vb - va) * (u - a) / (b - a); }
  return 1;
}
// px libres desde (x,y) hacia (ux,uy) hasta el borde de la pantalla
function room(x, y, ux, uy, W, H) {
  const tx = ux > 1e-6 ? (W - x) / ux : ux < -1e-6 ? -x / ux : Infinity, tz = uy > 1e-6 ? (H - y) / uy : uy < -1e-6 ? -y / uy : Infinity;
  return Math.max(0, Math.min(tx, tz));
}

export class Stick {
  constructor(cfg = JOY_DEFAULTS) { this.cfg = cleanJoy(cfg); this.x = this.y = 0; this.sprint = false; this.active = false; this.ox = this.oy = this.kx = this.ky = 0; }
  // geom: { cx, cy, r (radio visible del círculo), max (recorrido de la bola), W, H }. Devuelve false si el toque no es suyo.
  down(x, y, geom) {
    const off = Math.hypot(x - geom.cx, y - geom.cy), mode = this.cfg.mode;
    if (mode === 'fijo' && off > geom.r * 1.7) return false;
    const home = mode === 'fijo' || (mode === 'flotante' && off < geom.r * 1.1);
    this.g = geom; this.ox = home ? geom.cx : x; this.oy = home ? geom.cy : y;
    this.fx = x; this.fy = y; this.active = true; this.moving = false; this.sprint = false; this.#calc(); return true;
  }
  move(x, y) {
    if (!this.active) return;
    // el punto útil va atado al dedo con un hilo de 1,2 px: el temblor no llega y un gesto de verdad no se retrasa
    const dx = x - this.fx, dy = y - this.fy, m = Math.hypot(dx, dy); if (m <= NOISE) return;
    this.fx = x - dx / m * NOISE; this.fy = y - dy / m * NOISE; this.#calc();
  }
  up() { this.active = this.moving = this.sprint = false; this.x = this.y = this.kx = this.ky = 0; }
  #calc() {
    const g = this.g, R = g.max; let dx = this.fx - this.ox, dy = this.fy - this.oy, m = Math.hypot(dx, dy);
    if (this.cfg.mode !== 'fijo' && m > R * FOLLOW) { const k = (m - R * FOLLOW) / m; this.ox += dx * k; this.oy += dy * k; dx = this.fx - this.ox; dy = this.fy - this.oy; m = R * FOLLOW; }
    if (m < 1e-6) { this.x = this.y = this.kx = this.ky = 0; this.moving = this.sprint = false; return; }
    const ux = dx / m, uy = dy / m;
    // cerca del borde de la pantalla queda menos recorrido: se acorta (hasta la mitad) para poder llegar a tope
    const k = Math.min(1, Math.max(0.5, (room(this.ox, this.oy, ux, uy, g.W, g.H) - 7) / (R * FULL[this.cfg.sens])));
    const v = response(m / (R * k), this.cfg, this.moving); this.moving = v > 0;
    this.sprint = this.cfg.rim && m > R * k * (this.sprint ? RIM_OFF : RIM_ON);
    this.x = ux * v; this.y = uy * v; const kn = Math.min(m, R); this.kx = ux * kn; this.ky = uy * kn;
  }
}
