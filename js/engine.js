// Shared match mathematics. Metres, seconds; independent from Three.js and rendering.
import { accelScale } from './athletics.js';
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const TACTICS = {
  // width/depth/support: forma con balón · block: altura del bloque sin balón · outlet: delanteros arriba al defender
  // prog/safe/through/carry/back: pesos de decisión del poseedor · tempo: tiempo de decisión · press: presión arriba
  balanced: { name: 'Equilibrado', width: 1, depth: 0, support: 11, tempo: 1, block: 0, outlet: 0, prog: 1, safe: 1, through: 0, carry: 0, back: 1, press: 1 },
  possession: { name: 'Posesión', width: 1.15, depth: 4, support: 8, tempo: 0.95, block: 5, outlet: 0, prog: 0.85, safe: 1.3, through: -0.7, carry: 0, back: 0.75, press: 1 },
  counter: { name: 'Contraataque', width: 0.9, depth: -2, support: 14, tempo: 0.7, block: -9, outlet: 7, prog: 2.2, safe: 0.7, through: 2, carry: 0.9, back: 2, press: 0 },
  // v52: presión alta (estilo de algunos entrenadores): bloque alto, ritmo rápido, va al espacio
  // v56: juego directo: balón largo a la espalda de la defensa y segundas jugadas
  direct: { name: 'Juego directo', width: 1.05, depth: 2, support: 13, tempo: 0.8, block: -2, outlet: 4, prog: 2, safe: 0.75, through: 1.8, carry: 0.2, back: 1.4, press: 1 },
  press: { name: 'Presión alta', width: 1.05, depth: 3, support: 10, tempo: 0.8, block: 7, outlet: 0, prog: 1.3, safe: 0.9, through: 0.8, carry: 0.3, back: 0.9, press: 1 },
  // mentalidad de la IA según el marcador (no se eligen en la previa)
  allout: { name: 'Al ataque', width: 1.1, depth: 6, support: 10, tempo: 0.85, block: 8, outlet: 0, prog: 1.5, safe: 0.8, through: 1, carry: 0.5, back: 0.7, press: 1 },
  park: { name: 'Encerrarse', width: 0.85, depth: -4, support: 12, tempo: 1.15, block: -10, outlet: 0, prog: 0.7, safe: 1.35, through: -0.3, carry: 0, back: 1.2, press: 0 },
};
export const ROLL_DECEL = 1.65;
export function groundPassSpeed(distance, arrival = 7) {
  return Math.sqrt(arrival * arrival + 2 * ROLL_DECEL * distance);
}
export function groundTravel(speed, seconds) {
  const t = Math.min(seconds, speed / ROLL_DECEL);
  return Math.max(0, speed * t - 0.5 * ROLL_DECEL * t * t);
}
export function travelTime(distance, speed) {
  const disc = speed * speed - 2 * ROLL_DECEL * distance;
  return disc >= 0 ? (speed - Math.sqrt(disc)) / ROLL_DECEL : Infinity;
}
export function segmentDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz;
  const t = len ? clamp(((px - ax) * dx + (pz - az) * dz) / len, 0, 1) : 0;
  return { distance: Math.hypot(px - ax - t * dx, pz - az - t * dz), t };
}
export function moveVelocity(p, vx, vz, dt, carrying, boost = 1) {
  p.tvx = vx; p.tvz = vz;                                     // v117: lo que se pide (para la animación)
  const speed = Math.hypot(p.vx, p.vz), target = Math.hypot(vx, vz);
  const agility = ((p.info?.dri ?? 70) + (p.info?.pac ?? 70)) / 2;
  const ax = vx - p.vx, az = vz - p.vz, delta = Math.hypot(ax, az);
  // Braking is stronger than acceleration; still allows a responsive standing turn.
  const dot = speed * target > 0.01 ? (p.vx * vx + p.vz * vz) / (speed * target) : 1;
  const brake = target < speed || dot < 0;
  // boost: el jugador que manejas responde más rápido (arranque y frenada), como en los juegos de fútbol de consola
  const limit = (brake ? (15 + agility * 0.065) * (1 + (boost - 1) * 0.5) : (7 + agility * 0.065) * boost) * (carrying ? 0.91 : 1) * dt;
  // v113: al ganar velocidad cuenta el físico, el cansancio y lo rápido que ya va (ver athletics.js). Sólo la parte del
  // cambio que va en la dirección de la carrera: corregir el rumbo (ir al balón, cerrar a un rival) sigue igual que antes.
  // (En la primera versión se escalaba todo el cambio y, lanzado, el receptor no podía corregir hacia el pase.)
  if (!brake) {
    if (speed < 0.5) { const acc = accelScale(p.info, p.sta, speed), k = delta > 0 ? Math.min(1, limit * acc / delta) : 1; p.vx += ax * k; p.vz += az * k; return; }
    const ux = p.vx / speed, uz = p.vz / speed, along = ax * ux + az * uz, k = delta > 0 ? Math.min(1, limit / delta) : 1;
    // igual que antes (mismo límite para todo el cambio), pero la parte que gana velocidad hacia delante se multiplica
    // por la capacidad de arranque
    const kp = along > 0 ? k * Math.min(accelScale(p.info, p.sta, speed), 1 / k) : k;   // nunca más allá del objetivo
    p.vx += ux * along * kp + (ax - ux * along) * k; p.vz += uz * along * kp + (az - uz * along) * k; return;
  }
  const k = delta > 0 ? Math.min(1, limit / delta) : 1;
  p.vx += ax * k; p.vz += az * k;
}
// v57: MANEJO DEL JUGADOR QUE CONTROLAS. En vez de sumar aceleraciones (que hacía los giros lentos y "de coche"),
// el jugador gira su rumbo hacia el stick a un ritmo alto (casi instantáneo andando, algo menos esprintando) y ajusta
// su rapidez por separado. En un cambio de sentido brusco (> 125º) a velocidad clava el pie: frena muy rápido y sale
// hacia el otro lado. Así responde al dedo en 0,1-0,3 s sin perder la sensación de peso.
export function driveUser(p, vx, vz, dt, carrying) {
  p.tvx = vx; p.tvz = vz;                                     // v117: lo que se pide (para la animación)
  const speed = Math.hypot(p.vx, p.vz), target = Math.hypot(vx, vz);
  const agility = clamp((((p.info?.dri ?? 70) + (p.info?.pac ?? 70)) / 2 - 50) / 45, 0, 1);   // 0 (malo) .. 1 (crack)
  if (target < 0.05) {                                        // stick suelto: frena (sin patinar)
    const next = Math.max(0, speed - (carrying ? 26 : 30) * dt);
    if (speed > 0) { p.vx *= next / speed; p.vz *= next / speed; }
    p.plantT = 0; p._sT = false; return;
  }
  // filtro corto del stick (≈40 ms): un pulgar que tiembla o zigzaguea muy rápido no hace bailar al jugador ni al
  // balón; un cambio de sentido claro (más de ~125º) pasa al momento
  if (p._sx == null || p._sT !== true || speed < 0.35) { p._sx = vx; p._sz = vz; }
  else {
    const dot = (vx * p._sx + vz * p._sz) / ((Math.hypot(p._sx, p._sz) || 1) * target);
    if (dot < -0.55) { p._sx = vx; p._sz = vz; }
    else { const k = 1 - Math.exp(-dt / 0.04); p._sx += (vx - p._sx) * k; p._sz += (vz - p._sz) * k; }
  }
  p._sT = true;
  const want = Math.atan2(p._sz, p._sx);
  let head = speed > 0.35 ? Math.atan2(p.vz, p.vx) : want;   // parado: sale directamente hacia el stick
  const da = Math.atan2(Math.sin(want - head), Math.cos(want - head)), ada = Math.abs(da);
  let sp = speed;
  if (ada > 2.18 && speed > 3) {                              // cambio de sentido: clavar el pie
    sp = Math.max(0, speed - (34 + agility * 10) * dt); p.plantT = 0.18;
    if (sp < 2.2) { head = want; sp = Math.min(sp, 1.5); }
  } else {
    // ritmo de giro (rad/s): andando gira al momento; corriendo menos; esprintando aún menos; con balón algo menos
    const rate = (speed < 2 ? 26 : speed < 5 ? 15 : speed < 7 ? 10.5 : 7.5) * (0.85 + agility * 0.3) * (carrying ? 0.9 : 1);
    head += clamp(da, -rate * dt, rate * dt);
    const turnLoss = 1 - 0.22 * Math.min(1, ada / Math.PI * 1.6);   // en la curva pierde algo de velocidad
    const goal = target * turnLoss, acc = (14 + agility * 6) * (carrying ? 0.92 : 1) * (goal > sp ? accelScale(p.info, p.sta, sp) : 1), brk = 28;   // v113: arranque según físico y cansancio
    sp = goal > sp ? Math.min(goal, sp + acc * dt) : Math.max(goal, sp - brk * dt);
    if (p.plantT > 0) p.plantT -= dt;
  }
  p.vx = Math.cos(head) * sp; p.vz = Math.sin(head) * sp;
}
// slot (v56): puesto de la formación [papel, x, z] cuando no es el 4-4-2 de serie. Da el carril (z) y adelanta o
// retrasa al jugador respecto a su línea (un mediocentro defensivo va por detrás, un mediapunta por delante).
const ROLE_X = { GK: -50, DF: -35, MF: -20, FW: -9 };
export function shapeTarget(role, index, bx, bz, possession, offsideLine, tactic = 'balanced', slot = null) {
  const t = TACTICS[tactic] || TACTICS.balanced;
  const lanes = [0, -23, -8, 8, 23, -25, -8, 8, 25, -7, 7];
  const lane = slot ? slot[2] * (Math.abs(slot[2]) > 18 ? 1.08 : 1.1) : lanes[index], dx = slot ? (slot[1] - (ROLE_X[role] ?? slot[1])) * 0.7 : 0;
  const fullback = slot ? role === 'DF' && Math.abs(slot[2]) > 18 : role === 'DF' && (index === 1 || index === 4);
  let x;
  if (possession) {
    x = role === 'DF' ? clamp(bx - 26, -36, 10) : role === 'MF' ? clamp(bx - 7, -21, 31) : clamp(bx + 15, 5, 44);
    x += dx;
    if (fullback && bx > -8) x += 8;
    x += t.depth;
    x = Math.min(x, Math.max(offsideLine, bx, 0) - 1.5);
  } else {
    const line = clamp(bx - 15 + t.block, -43, -9);
    x = line + (role === 'DF' ? 0 : role === 'MF' ? 12 : 25 + t.outlet) + dx * 0.6;
    // Two banks with staggered midfielders instead of eleven players chasing the ball.
    if (!slot && role === 'MF' && (index === 6 || index === 7)) x -= 2;
  }
  const width = possession ? t.width : 0.78;
  const z = lane * width + clamp(bz * (possession ? 0.14 : 0.28), -8, 8);
  return { x: clamp(x, -46, 47), z: clamp(z, -30.5, 30.5) };
}
// Punto donde un jugador puede llegar antes al balón: avanza el vuelo (parábola) y luego la rodada con
// deceleración constante, y devuelve el primer punto al que llega corriendo a vmax tras su reacción.
export function interceptPoint(ball, p, vmax, g = 9.8, react = 0.15, reach = 0.6) {
  const hs = Math.hypot(ball.vx, ball.vz), ux = hs > 0.01 ? ball.vx / hs : 0, uz = hs > 0.01 ? ball.vz / hs : 0;
  const tAir = ball.y > 0.3 || ball.vy > 0.5 ? Math.max(0, (ball.vy + Math.sqrt(Math.max(0, ball.vy * ball.vy + 2 * g * (ball.y - 0.3)))) / g) : 0;
  const at = t => {
    const s = t <= tAir ? hs * t : hs * tAir + groundTravel(hs * (tAir > 0 ? 0.75 : 1), t - tAir);
    return { x: ball.x + ux * s, z: ball.z + uz * s };
  };
  const tEnd = tAir + hs / ROLL_DECEL;
  for (let t = 0; t <= Math.min(tEnd, 5); t += 1 / 30) {
    // en el aire: espera a que baje a una altura jugable (pecho, 1,5 m). Antes bastaba con faltar 0,25 s para caer,
    // y en un envío largo el balón aún pasaba a 2 m: el receptor esperaba debajo y se le escapaba por encima
    if (t < tAir && ball.y + ball.vy * t - g * t * t / 2 > 1.5) continue;
    const q = at(t);
    if (Math.hypot(q.x - p.x, q.z - p.z) - reach <= vmax * Math.max(0, t - react)) return { ...q, t };
  }
  const q = at(Math.min(tEnd, 5)); return { ...q, t: Math.min(tEnd, 5) };
}
