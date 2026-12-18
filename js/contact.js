// Contacto entre jugadores y balón. Metros, segundos y m/s; sin Three.js, sin azar.
// Lo usa main.js para decidir controles, desvíos, entradas y faltas a partir de la geometría real.
import { clamp } from './engine.js';

// Zonas del cuerpo que pueden tocar el balón: pie/pierna, cuerpo (muslo-pecho) y cabeza.
export const ZONES = {
  foot: { yMin: 0, yMax: 0.62, radius: 0.6 },
  body: { yMin: 0.62, yMax: 1.62, radius: 0.36 },
  head: { yMin: 1.62, yMax: 2.15, radius: 0.32 },
};

// Distancia mínima entre el punto (px,pz) y el recorrido del balón en este paso, con su parámetro t y altura.
export function sweep(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
  const t = L ? clamp(((px - a.x) * dx + (pz - a.z) * dz) / L, 0, 1) : 0;
  return { d: Math.hypot(px - a.x - dx * t, pz - a.z - dz * t), t, y: a.y + (b.y - a.y) * t };
}
// Primer contacto de un jugador con el recorrido del balón (o null). extra amplía el alcance del receptor preparado.
export function bodyContact(p, a, b, extra = 0) {
  const s = sweep(p.x, p.z, a, b);
  for (const [zone, z] of Object.entries(ZONES)) {
    if (s.y < z.yMin || s.y > z.yMax) continue;
    const r = z.radius + (zone === 'foot' ? extra : extra * 0.4);
    if (s.d <= r) return { zone, t: s.t, d: s.d, y: s.y };
  }
  return null;
}

// Velocidad máxima (m/s) que un jugador puede dominar con un primer toque limpio.
// facing: coseno entre su orientación y la dirección hacia el balón (1 = de cara, -1 = de espaldas).
// v112: weak = penalización del pie malo (m/s), bounce = balón que llega botando a media altura (semivolea), run = velocidad
// del propio receptor (controlar esprintando cuesta más).
export function controlCapacity({ dri = 70, zone = 'foot', facing = 1, pressure = 0, prepared = false, balance = 1, weak = 0, bounce = false, run = 0 }) {
  let cap = 11 + dri * 0.12;                       // 70 → 19.4 m/s ; 90 → 21.8 m/s
  if (prepared) cap += 2.5;                        // receptor que espera el pase
  if (zone === 'body') cap -= 5;                   // pecho o muslo amortiguan peor
  if (zone === 'head') cap -= 9;
  cap -= (1 - clamp(facing, -1, 1)) * 2.8;         // de espaldas cuesta más
  cap -= clamp(pressure, 0, 1) * 2.5;              // rival encima
  cap -= weak;                                     // con el pie malo
  if (bounce) cap -= 2;                            // botando a media altura
  cap -= Math.max(0, run - 5) * 0.3;               // recibir esprintando
  return Math.max(3, cap * clamp(balance, 0.5, 1));
}
// v114: el que conduce con el balón pegado al pie puede apartarlo (pisarlo, recortar) cuando le meten el pie: sólo si
// regatea mejor de lo que defiende el rival (con 75 contra 75, igual que antes: la entrada se resuelve por contacto).
// 95 contra 75 ≈ 24 %; esprintando o con el balón adelantado cuesta más; en plancha, la mitad.
export function evadeChance({ dri = 70, def = 70, speed = 0, gap = 0, kind = 'poke' }) {
  let c = (dri - def) * 0.012;
  c -= Math.max(0, speed - 6) * 0.05;              // esprintando apenas puede reaccionar
  c -= Math.max(0, gap) * 0.8;                     // balón separado del pie (m más allá de lo normal)
  if (kind === 'slide') c *= 0.5;
  return clamp(c, 0, 0.4);
}
// Resultado del toque: control, control largo (se le escapa) o desvío.
export function touchOutcome(speed, capacity) {
  if (speed <= capacity) return { kind: 'control' };
  if (speed <= capacity + 7) return { kind: 'heavy', excess: speed - capacity };
  return { kind: 'deflect' };
}
// Desvío del balón al chocar con un cuerpo: se refleja respecto a la normal y pierde energía.
export function deflectVelocity(v, nx, nz, restitution = 0.35, keep = 0.55) {
  const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n;
  const dot = v.x * nx + v.z * nz;
  const nxv = dot < 0 ? -(1 + restitution) * dot : 0;       // sólo rebota si entra contra el cuerpo
  return { x: (v.x + nxv * nx) * keep + nx * 0.6, z: (v.z + nxv * nz) * keep + nz * 0.6 };
}

// ---------- Entradas ----------
export const TACKLE = {
  poke: { reach: 1.05, ballR: 0.5, bodyR: 0.5, from: 0.06, to: 0.2, dur: 0.3 },
  slide: { reach: 1.35, ballR: 0.55, bodyR: 0.6, from: 0.05, to: 0.45, dur: 0.6 },
};
// Punto del pie que entra (desde la cadera en la dirección en que mira, extendiéndose con el tiempo)
export function footPoint(p, kind, elapsed) {
  const T = TACKLE[kind], ext = clamp((elapsed - T.from * 0.5) / Math.max(0.01, T.to - T.from), 0.35, 1);
  const reach = T.reach * ext;
  return { x: p.x + Math.cos(p.face) * reach, z: p.z + Math.sin(p.face) * reach };
}
// ¿Qué toca primero el pie: el balón, la pierna del rival o nada? El pie avanza desde la cadera en la dirección
// de la entrada hasta su alcance actual (|foot - tackler|) y toca lo primero que encuentra en ese recorrido.
// behind: >0.5 si la entrada llega por la espalda del rival.
export function tackleContact({ kind, foot, tackler, ball, victim, strict = false }) {
  const T = TACKLE[kind];
  const ux0 = foot.x - tackler.x, uz0 = foot.z - tackler.z, reach = Math.hypot(ux0, uz0) || 1e-6;
  const ux = ux0 / reach, uz = uz0 / reach;
  const along = (x, z) => { const dx = x - tackler.x, dz = z - tackler.z, s = dx * ux + dz * uz; return { s, perp: Math.abs(dx * uz - dz * ux) }; };
  const b = along(ball.x, ball.z);
  const ballHit = ball.y < 0.7 && b.s > -0.2 && b.s <= reach + T.ballR * 0.5 && Math.hypot(b.perp, Math.max(0, b.s - reach)) <= T.ballR;
  let bodyHit = false, behind = 0, v = null, easy = false, side = false;
  if (victim) {
    v = along(victim.x, victim.z);
    const wx = victim.x - tackler.x, wz = victim.z - tackler.z, L = Math.hypot(wx, wz) || 1;
    behind = (Math.cos(victim.face) * wx + Math.sin(victim.face) * wz) / L;
    side = !strict && behind < (kind === 'poke' ? 0.6 : 0.3);
    // v116: de lado o de frente se choca con las piernas (≈ 26 cm del centro), no con un círculo de 37 cm: el balón va a
    // 30-35 cm del cuerpo y con el radio de antes cualquier pie que llegaba al balón «tocaba» también al jugador
    easy = kind === 'poke' && side; const bR = T.bodyR * (easy ? 0.52 : side ? 0.7 : 1);
    bodyHit = v.s > 0 && v.s <= reach + bR * 0.3 && v.perp <= bR;
  }
  const dBall = Math.hypot(foot.x - ball.x, foot.z - ball.z), dBody = victim ? Math.hypot(foot.x - victim.x, foot.z - victim.z) : Infinity;
  // v80: la entrada de pie de frente o de lado que llega al balón lo gana aunque el cuerpo del rival esté a la par
  // (antes, de lado, el pie tenía que llegar 15 cm antes al balón que al cuerpo: 7 faltas de 20); por detrás, igual que antes.
  const lead = easy ? 0.3 : -0.15;   // strict: la lectura de la IA usa la regla de antes (si no, entra mucho más y hace más faltas)
  // v116: de lado o de frente (también en plancha) gana el balón si el pie lo tiene más cerca que el cuerpo del rival.
  // Antes se comparaba sólo el avance a lo largo de la pierna, y de lado el balón y el cuerpo quedan a la par: casi
  // toda plancha lateral que llegaba al balón era falta. Por detrás sigue la regla estricta.
  if (ballHit && (!bodyHit || b.s < v.s + lead || (side && dBall + 0.12 < dBody))) return { hit: 'ball', dBall: Math.min(dBall, b.perp), dBody, behind, body: bodyHit };   // v102 body: también tocó al rival (jugada para pedir falta)
  if (bodyHit) return { hit: 'player', dBall, dBody, behind };
  return { hit: 'miss', dBall, dBody, behind };
}
// Tarjeta según el tipo de contacto, sin azar. lastMan: el rival iba solo hacia la portería.
export function cardFor({ kind, behind, speed, lastMan, fouls }) {
  if (lastMan && kind === 'slide') return 'red';
  if (kind === 'slide' && behind > 0.5 && speed > 7.5) return 'red';
  if (kind === 'slide' && behind > 0.3) return 'yellow';
  if (lastMan) return 'yellow';
  if (behind > 0.5 && speed > 6) return 'yellow';
  if (fouls >= 3) return 'yellow';                 // faltas reiteradas
  return null;
}
