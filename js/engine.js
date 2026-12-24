// Shared match mathematics. Metres, seconds; independent from Three.js and rendering.
import { accelScale, accelFactor, fatigueAccel, topRef, FALL } from './athletics.js';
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
// ---------- v117: MOVIMIENTO CON PESO ----------
// Todos los jugadores (el tuyo y la IA de los dos equipos) usan la MISMA física: el pie sólo puede empujar el cuerpo
// hasta cierto límite. Se separa el cambio de velocidad pedido en dos partes respecto a la carrera: hacia delante o atrás
// (arrancar / frenar) y de lado (girar). Las dos comparten el agarre (elipse): quien frena a fondo gira menos.
// g: agilidad 0..1 (media de regate y velocidad: 50 → 0, 95 → 1; menos si es grande o pesado).
export const MOVE = {
  accel: 11.6,              // m/s² al arrancar parado (jugador medio); se multiplica por accelScale (físico, cansancio y curva)
  brake: [11, 5.4],         // m/s² de frenada: base + g·extra (parar desde 6 m/s: ~0,4 s y ~1,2 m)
  cutBrake: 1.1,           // al clavar el pie en un recorte se frena algo más fuerte que al dejar de correr
  lateral: [15, 13],        // m/s² de giro: base + g·extra (~24 en un jugador de 80, 18 en uno de 60, 27 en uno de 90)
  sprintLat: 0.8,           // a más de 7,5 m/s sólo queda este tanto del agarre lateral (desde 5,5 m/s baja poco a poco)
  turnAccel: 0.65,          // girando a tope se pierde este tanto de la aceleración hacia delante
  ball: { accel: 0.9, brake: 0.9, lateral: 0.86 },   // con el balón en los pies: algo más lento y más abierto
  tired: 0.2,               // agotado, frena y gira un 20 % peor
  cutAngle: 0.96, cutSpeed: 3,   // recorte con apoyo: cambio de más de ~55º a más de 3 m/s
  stick: 0.022,             // s: filtro corto del stick (pulgar que tiembla)
  accRef: 11, latRef: 24,   // referencias de accelK y latK (inclinación del cuerpo)
};
// (los grandes y pesados frenan y giran peor, igual que arrancan peor: accelFactor en athletics.js)
const agilityOf = p => clamp((((p.info?.dri ?? 70) + (p.info?.pac ?? 70)) / 2 - 50) / 45 - ((p.info?.build || 1) - 1) * 1.5 - ((p.info?.height || 1) - 1) * 1.5, 0, 1);
// Un paso de física: acerca (p.vx, p.vz) a (vx, vz) sin pasarse de los límites. cut: está clavando el pie.
export function pushVelocity(p, vx, vz, dt, carrying, cut = false) {
  const s = Math.hypot(p.vx, p.vz), g = agilityOf(p), C = carrying ? MOVE.ball : null;
  const A = MOVE.accel * accelScale(p.info, p.sta, s) * (C ? C.accel : 1) * dt;
  const ex = vx - p.vx, ez = vz - p.vz;
  if (s < 0.3) {                                              // parado: sale hacia donde quiera
    const e = Math.hypot(ex, ez), k = e > A ? A / e : 1; p.vx += ex * k; p.vz += ez * k; return;
  }
  const grip = 1 - MOVE.tired * (1 - clamp(p.sta ?? 1, 0, 1));
  const B = (MOVE.brake[0] + MOVE.brake[1] * g) * (cut ? MOVE.cutBrake : 1) * (C ? C.brake : 1) * grip * dt;
  const L = (MOVE.lateral[0] + MOVE.lateral[1] * g) * (1 - (1 - MOVE.sprintLat) * clamp((s - 5.5) / 2, 0, 1)) * (C ? C.lateral : 1) * grip * dt;
  const ux = p.vx / s, uz = p.vz / s, par = ex * ux + ez * uz, lat = ez * ux - ex * uz;
  let a, l;
  if (par < 0) {                                              // frenar (y girar): reparten el agarre
    const m = Math.hypot(par / B, lat / L), k = m > 1 ? 1 / m : 1; a = par * k; l = lat * k;
  } else {                                                    // girar primero; lo que sobra, para ganar velocidad
    // de lado, sólo lo justo para quedar en el rumbo pedido a la velocidad que lleva (con el lateral entero de la
    // velocidad pedida se pasaba al otro lado en cada paso y el cuerpo temblaba ±8º mientras aceleraba)
    const to = s + par; l = clamp(lat * (s + Math.min(par, A)) / to, -L, L); a = Math.min(par, A * (1 - MOVE.turnAccel * Math.abs(l) / L));
    if (Math.abs(l) > Math.abs(lat) * (s + a) / to) l = lat * (s + a) / to;
  }
  p.vx += ux * a - uz * l; p.vz += uz * a + ux * l;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Metros que avanza en línea recta en t s, saliendo a v0 m/s hacia ese lado (negativo: va en contra y primero frena) y
// sin pasar de vmax. Es la cuenta exacta de la curva de pushVelocity (a = a0·(1 − FALL·v/punta)). La usan la recepción
// y la persecución del balón suelto: con sus cuentas viejas (11 m/s² constantes, o la punta tras 0,15 s) creían llegar
// 0,8-1,9 m más lejos de lo que ahora se corre en 1 s, y el jugador iba a un punto por el que el balón ya había pasado.
export function runReach(p, v0, vmax, t) {
  let d = 0;
  if (v0 < 0) {
    const B = MOVE.brake[0] + MOVE.brake[1] * agilityOf(p), tb = -v0 / B;
    if (t <= tb) return v0 * t + B * t * t / 2;
    d = -v0 * v0 / (2 * B); t -= tb; v0 = 0;
  }
  if (v0 >= vmax) return d + vmax * t;
  const top = topRef(p.info), k = FALL * MOVE.accel * accelFactor(p.info) * fatigueAccel(p.sta) / top, vi = top / FALL;
  const tt = vmax < vi * 0.999 ? Math.min(t, Math.log((vi - v0) / (vi - vmax)) / k) : t;
  return d + vi * tt - (vi - v0) * (1 - Math.exp(-k * tt)) / k + vmax * (t - tt);
}
// Dónde estará y a qué velocidad irá dentro de T s si sigue pidiendo (vx, vz). La usa la conducción (touchPlan).
export function predictMove(p, vx, vz, T, carrying) {
  const q = { x: p.x, z: p.z, vx: p.vx, vz: p.vz, info: p.info, sta: p.sta }, cut = !!p.cut;
  const n = Math.max(1, Math.ceil(T * 30)), h = T / n;
  for (let i = 0; i < n; i++) { pushVelocity(q, vx, vz, h, carrying, cut); q.x += q.vx * h; q.z += q.vz * h; }
  return q;
}
// CONTRATO CON LA ANIMACIÓN (js/skinned.js). Los rellenan pushVelocity/startCut y bodyLoad (stepPlayer) en cada paso de
// 1/60 s para TODOS los jugadores:
//  p.cut    = null, o { t, dur, ang, foot, v0, dir } mientras clava el pie y sale hacia otro lado:
//             t segundos desde que empezó, dur lo que dura (previsto), ang ángulo del recorte en radianes (+ hacia la
//             derecha del jugador), foot pie que clava (el de fuera: 0 izquierdo, 1 derecho), v0 velocidad de entrada
//             (m/s), dir rumbo de salida. Primera mitad: frena sobre ese pie; segunda: empuja hacia dir.
//  p.brake  = 0..1, lo fuerte que frena ahora mismo.
//  p.accelK = -1..1, aceleración hacia delante / MOVE.accRef (negativa: frena). p.latK = -1..1, aceleración lateral /
//             MOVE.latRef (+ hacia la derecha del jugador). Suavizadas ~50 ms: sirven tal cual para inclinar el cuerpo.
//  p.nextTouch, p.touchFoot, p.touchKind: próximo toque al conducir (ver carryBall en main.js).
function startCut(p, vx, vz, dt, carrying) {
  const s = Math.hypot(p.vx, p.vz), t = Math.hypot(vx, vz), c = p.cut;
  if (s < MOVE.cutSpeed || t < 1.5) return;
  const dir = Math.atan2(vz, vx), ang = wrap(dir - Math.atan2(p.vz, p.vx));
  if (Math.abs(ang) < MOVE.cutAngle || (c && Math.abs(wrap(dir - c.dir)) < 0.7)) return;   // el mismo recorte sigue
  if (c && c.t < 0.1) { c.dir = dir; return; }                // aún está cayendo sobre el pie: sólo cambia la salida
  // cuánto va a durar: la misma física hasta ir a menos de ~12º del rumbo nuevo
  const q = { vx: p.vx, vz: p.vz, info: p.info, sta: p.sta }; let T = 0;
  while (T < 1) { pushVelocity(q, vx, vz, 1 / 60, carrying, true); T += 1 / 60; if (Math.hypot(q.vx, q.vz) > 0.8 && Math.abs(wrap(dir - Math.atan2(q.vz, q.vx))) < 0.21) break; }
  p.cut = { t: 0, dur: Math.max(0.16, T), ang, foot: ang > 0 ? 0 : 1, v0: s, dir };
}
// boost se conserva por compatibilidad (v57-v116: el jugador de la persona tenía 1,5 × de aceleración). Ya no hace nada:
// todos tienen los mismos límites.
export function moveVelocity(p, vx, vz, dt, carrying, boost = 1) {
  p.tvx = vx; p.tvz = vz;                                     // v117: lo que se pide (para la animación)
  startCut(p, vx, vz, dt, carrying);
  pushVelocity(p, vx, vz, dt, carrying, !!p.cut);
}
// v57 / v117: EL JUGADOR QUE CONTROLAS. Antes giraba el rumbo hacia el stick casi al instante, como un cursor (90º en
// 0,1 s, punta en 0,5 s). Ahora obedece la misma física que los demás; sólo cambia que el stick pasa un filtro corto (un
// pulgar que tiembla no hace bailar al jugador; un cambio claro, de más de ~70º, pasa al momento). El cuerpo empieza a
// responder en el primer paso.
export function driveUser(p, vx, vz, dt, carrying) {
  p.tvx = vx; p.tvz = vz;                                     // v117: lo que se pide (para la animación)
  const speed = Math.hypot(p.vx, p.vz), target = Math.hypot(vx, vz);
  if (target < 0.05) { p._sT = false; pushVelocity(p, 0, 0, dt, carrying, false); return; }
  if (p._sx == null || p._sT !== true || speed < 0.35) { p._sx = vx; p._sz = vz; }
  else {
    const dot = (vx * p._sx + vz * p._sz) / ((Math.hypot(p._sx, p._sz) || 1) * target);
    if (dot < 0.34) { p._sx = vx; p._sz = vz; }
    else { const k = 1 - Math.exp(-dt / MOVE.stick); p._sx += (vx - p._sx) * k; p._sz += (vz - p._sz) * k; }
  }
  p._sT = true;
  moveVelocity(p, p._sx, p._sz, dt, carrying);
}
// Carga del cuerpo para la animación, medida del cambio REAL de velocidad en el último paso (vale también para golpeos,
// entradas y choques, que no pasan por moveVelocity). Ver el contrato de arriba. busy: otra acción manda (sin recorte).
export function bodyLoad(p, dt, busy = false) {
  if (!(dt > 0)) return;
  const ax = p._lvx == null ? 0 : (p.vx - p._lvx) / dt, az = p._lvx == null ? 0 : (p.vz - p._lvz) / dt;
  const ref = p._lvx == null ? 0 : Math.hypot(p._lvx, p._lvz), s = Math.hypot(p.vx, p.vz);
  let ux = Math.cos(p.face || 0), uz = Math.sin(p.face || 0);
  if (ref > 0.6) { ux = p._lvx / ref; uz = p._lvz / ref; } else if (s > 0.6) { ux = p.vx / s; uz = p.vz / s; }
  p._lvx = p.vx; p._lvz = p.vz;
  const k = 1 - Math.exp(-dt / 0.05), jump = Math.hypot(ax, az) > 90;   // colocado a mano o choque seco: no es carrera
  const f = jump ? 0 : ax * ux + az * uz, l = jump ? 0 : az * ux - ax * uz;
  p.accelK = (p.accelK || 0) + (clamp(f / MOVE.accRef, -1, 1) - (p.accelK || 0)) * k;
  p.latK = (p.latK || 0) + (clamp(l / MOVE.latRef, -1, 1) - (p.latK || 0)) * k;
  p.brake = clamp((-p.accelK - 0.2) / 0.8, 0, 1);
  if (p.cut) { p.cut.t += dt; if (busy || p.cut.t >= p.cut.dur || s + ref < 0.2 && p.cut.t > p.cut.dur * 0.7) p.cut = null; }
}
// ---------- v117: CONDUCCIÓN POR TOQUES ----------
// El balón es un balón: sólo cambia de velocidad cuando un pie lo toca. Entre toques rueda y frena solo. Cada toque se
// planea: se calcula dónde estará el jugador cuando su pie vuelva a poder tocarlo (la misma física de MOVE) y se le da al
// balón la velocidad justa para llegar ahí a la vez. Para girar hay que tocarlo; si está lejos, primero hay que llegar.
export const DRIB = {
  drag: [4, 0.6],           // m/s² que frena el balón conducido: a + b·v (toque con algo de efecto hacia atrás, césped)
  // niveles: contact = a qué distancia del cuerpo lo toca el pie · peak = lo más lejos que se lo adelanta · steps = pasos entre toques como mucho ·
  // time = segundos entre toques como mucho (mientras el balón va lejos del pie no se puede girar: con toques de 0,75-0,85 s el
  // jugador tardaba hasta 1,2 s en completar un giro esprintando)
  levels: {
    fino: { contact: 0.28, peak: 0.46, steps: 2 },        // andando o con un rival encima
    normal: { contact: 0.44, peak: 0.84, steps: 3 },      // trote
    carrera: { contact: 0.62, peak: 1.25, steps: 3, time: 0.6 },     // corriendo con espacio, o esprintando con un rival cerca
    esprint: { contact: 0.8, peak: 1.8, steps: 4, time: 0.66 },      // esprintando con campo por delante
  },
  skillPeak: [1.14, 0.26],  // el buen regateador lo lleva más corto: peak × (a − b·técnica)
  // hasta dónde llega el pie estirando la pierna, del cuerpo al centro del balón: a + b·velocidad (m). Medido en la
  // animación: la punta del pie llega a 0,75-0,85 m corriendo (con 0,72 + 0,058·v se tocaban balones a 1,1 m, en el aire)
  stretch: [0.68, 0.027],
  footTime: 0.07,           // s que tarda el pie en llegar al balón cuando pide un cambio
  close: [1.15, 0.2],       // con un rival a menos de 4 m, si el balón se iba a separar más de peak × 1,15 el toque se acorta (hasta 0,2 s)
  minGap: 0.12,             // s mínimos entre dos toques
  turnNeed: 0.32,           // rad: a partir de este cambio de dirección hay que volver a tocarlo ya
  error: [0.035, 0.04, 0.07, 0.05],   // rad de desvío por toque (técnica 0): base, a tope de velocidad, girando 180º, presionado
  follow: 2.2,              // m/s: como mucho lo que el jugador corrige sus pasos de lado para ir al balón
  fetch: 3,                 // m/s: si pide girar y el balón está lejos, llega a él esto más rápido que el balón
  open: 0.35,               // m: mientras llega al balón ya se abre esto hacia el lado al que quiere girar
  ease: 0.93,               // y si quiere parar o darse la vuelta, ya va este tanto de rápido
  pace: [0.06, 0.05],       // y hacia delante: afloja hasta un 6 % o aprieta hasta un 5 % de lo que pide el stick
};
export const techniqueOf = dri => clamp((dri - 45) / 50, 0, 1);
export function carryLevel(speed, want, near) {
  let l = speed < 2.6 && want < 3 ? 0 : want > 6.9 && speed > 5 ? 3 : want > 5 ? 2 : 1;
  if (near < 1.9) l = Math.min(l, speed > 6 ? 1 : 0); else if (near < 4) l = Math.min(l, speed > 6 ? 2 : 1); else if (near < 7) l = Math.min(l, 2);
  return ['fino', 'normal', 'carrera', 'esprint'][l];
}
// a qué distancia toca el pie en cada nivel (nunca donde no llega estirando la pierna a esa velocidad)
export const contactAt = (level, speed) => Math.min(DRIB.levels[level].contact, DRIB.stretch[0] + DRIB.stretch[1] * speed - 0.03);
export const carryDrag = v => DRIB.drag[0] + DRIB.drag[1] * v;
// velocidad inicial para recorrer `dist` en T s frenando con carryDrag (y lo que recorre con una velocidad dada)
export function touchSpeed(dist, T) {
  const [a, b] = DRIB.drag, v = Math.max(0, (dist + a * T / b) * b / (1 - Math.exp(-b * T)) - a / b);
  if (Math.log(1 + v * b / a) / b >= T) return v;
  let lo = 0, hi = v; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (touchTravel(m, T) < dist) lo = m; else hi = m; } return hi;   // toque flojo: se para antes de T, justo ahí
}
export function touchTravel(v, T) {
  const [a, b] = DRIB.drag, stop = Math.log(1 + v * b / a) / b, t = Math.min(T, stop);
  return (v + a / b) * (1 - Math.exp(-b * t)) / b - a * t / b;
}
// Cada cuánto lo toca (s): un número entero de pasos, los más que quepan sin adelantárselo más que el tope del nivel.
export function touchTime(level, speed, stepT, tech) {
  const V = DRIB.levels[level], amp = Math.max(0.06, V.peak * (DRIB.skillPeak[0] - DRIB.skillPeak[1] * tech) - V.contact);
  const Tmax = Math.sqrt(8 * amp / carryDrag(speed)), n = clamp(Math.floor(Math.min(Tmax, V.time || 9) / stepT), 1, V.steps);
  return clamp(n * stepT, 0.22, Math.max(0.22, Tmax));
}
// Lo más que se separa el balón del jugador en los T s siguientes a un toque (la carrera de MOVE y el freno de carryDrag)
export function carryPeak(p, b, wx, wz, T) {
  const q = { x: p.x, z: p.z, vx: p.vx, vz: p.vz, info: p.info, sta: p.sta }, cut = !!p.cut, n = Math.max(1, Math.ceil(T * 30)), h = T / n;
  let x = b.x, z = b.z, vx = b.vx, vz = b.vz, m = 0;
  for (let i = 0; i < n; i++) {
    pushVelocity(q, wx, wz, h, true, cut); q.x += q.vx * h; q.z += q.vz * h;
    const s = Math.hypot(vx, vz), k = s > 0 ? Math.max(0, s - carryDrag(s) * h) / s : 0; x += vx * h; z += vz * h; vx *= k; vz *= k;
    m = Math.max(m, Math.hypot(x - q.x, z - q.z));
  }
  return m;
}
// Con qué parte del pie: turn = ángulo entre la carrera y la salida (+ a la derecha), foot = pie que llega (0 izq., 1 der.)
export function touchKindOf(turn, foot, stop = false) {
  const t = Math.abs(turn);
  if (stop || t > 2.2) return 'sole';
  if (t < 0.2) return 'laces';
  return (turn > 0) === (foot === 1) ? 'outside' : 'inside';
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
export function interceptPoint(ball, p, vmax, g = 9.8, react = 0.05, reach = 0.6) {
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
    const q = at(t), dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz), v0 = L > 0.01 ? ((p.vx || 0) * dx + (p.vz || 0) * dz) / L : 0;
    if (L - reach <= runReach(p, v0, vmax, Math.max(0, t - react))) return { ...q, t };
  }
  const q = at(Math.min(tEnd, 5)); return { ...q, t: Math.min(tEnd, 5) };
}

// v117: tiempo de reacción del que defiende al conductor (s): 0,16 con 99 de defensa, 0,21 con 75, 0,24 con 60
export const defReaction = def => clamp(0.36 - def / 500, 0.15, 0.3);
// últimos 0,6 s del conductor; vuelve a empezar si se dejó de mirar o si el reloj retrocede (otro partido)
export function watchPose(H, o, now) {
  if (!H || !H.length || now - H[H.length - 1].t > 0.1 || now < H[H.length - 1].t) H = [];
  if (!H.length || H[H.length - 1].t < now) { H.push({ t: now, x: o.x, z: o.z, vx: o.vx, vz: o.vz }); while (now - H[0].t > 0.6) H.shift(); }
  return H;
}
// dónde lo ve quien reacciona en `late` segundos: lo de hace ese rato, suponiendo que sigue recto
export function seenPose(H, now, late) {
  let h = H[0]; for (let i = H.length - 1; i >= 0; i--) if (H[i].t <= now - late) { h = H[i]; break; }
  const k = now - h.t; return { x: h.x + h.vx * k, z: h.z + h.vz * k, vx: h.vx, vz: h.vz };
}
