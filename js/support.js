// Opciones de pase y movimientos sin balón. Funciones puras (sin Three.js ni estado del partido): las usan la IA de
// los compañeros para elegir dónde ofrecerse, el diagnóstico de jugadas (__game.lab.options) y tests/support.test.js.
// Coordenadas del campo: x a lo largo (dir = +1/-1 sentido de ataque), z a lo ancho. HL=52.5, HW=34.
import { groundPassSpeed, travelTime } from './engine.js';
export const HL = 52.5, HW = 34;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Distancia de q al segmento a→b y posición relativa t (0 en a, 1 en b)
export function segDist(qx, qz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
  const t = clamp(((qx - ax) * vx + (qz - az) * vz) / L2, 0, 1);
  return [Math.hypot(qx - ax - vx * t, qz - az - vz * t), t];
}
// Margen (s) de un pase raso a→b: para cada rival, lo que le falta para llegar a algún punto de la trayectoria
// cuando pasa el balón (reacción 0,4 s, alcance 0,6 m, 6 m/s). Positivo = el balón llega antes.
// Calibrado con 45 pases reales del motor (10/18/26 m, rival a 30/60/90 % y a 1–6 m de la línea): acierta 41;
// la medida anterior en metros (laneMargin) acertaba 31 y siempre fallaba diciendo "tapado" cuando el pase llegaba.
export const REACT = 0.15, REACH = 1.6;   // reacción (s) y alcance sin correr (m) del rival que corta un pase raso
export const PASS_ARRIVAL = 13.6;          // m/s con que llega un pase raso de la IA (passTo: 12.5 + pas/70)
export function passMargin(ax, az, bx, bz, opps, arrival = PASS_ARRIVAL) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) return 9;
  const v = groundPassSpeed(L, arrival), ux = (bx - ax) / L, uz = (bz - az) / L;
  let m = 9;
  for (const o of opps) {
    for (let i = 1; i <= 24; i++) {
      const s = L * i / 24; if (s > L - 0.8) break;
      const dd = Math.hypot(ax + ux * s - o.x, az + uz * s - o.z);
      // a menos de 0,7 m de un rival la línea está tapada: el cuerpo o la pierna la cortan sin tener que reaccionar.
      // Antes se le daban 0,4 s de reacción también a él y un pase pegado al que presiona salía "abierto" (+0,3 s)
      // cuando el motor lo cortaba 4 de cada 4 veces (calibración ampliada, NOTAS.md).
      if (dd < 0.7) { m = Math.min(m, -0.5); continue; }
      // alcance sin correr ~1,6 m (pierna estirada, paso lateral) tras ~0,15 s de reacción, luego 6 m/s. Medido en partidos
      // IA contra IA (tools/decisiones.cjs, 856 pases): con un rival a 1,2–1,7 m de la línea y el balón pasando a los
      // 0,15–0,4 s se cortaban el 58 %; el modelo anterior (0,4 s + 0,6 m) las daba por abiertas con +0,2 s.
      const td = REACT + Math.max(0, dd - REACH) / 6;
      m = Math.min(m, td - travelTime(s, v));
    }
  }
  return m;
}
// Valor de un pase raso EN MOVIMIENTO (no sólo la foto del instante):
//  lane - holgura de la línea (s): la peor entre los rivales donde están y donde estarán en 0,4 s siguiendo su carrera
//         (antes un rival que venía corriendo hacia la línea parecía lejos: 14 de 14 pases así se perdieron)
//  recv - holgura al recibir (s): lo que tarda el rival más rápido en llegar al punto menos lo que tarda el balón en
//         llegar y en controlarlo (0,3 s). Negativa = le entran mientras controla (15 pérdidas junto al receptor).
//  tBall - tiempo de viaje del balón.
export function passLane(ax, az, bx, bz, opps, arrival = PASS_ARRIVAL) {
  const L = Math.hypot(bx - ax, bz - az), v = groundPassSpeed(Math.max(L, 0.5), arrival), tBall = L < 0.5 ? 0 : travelTime(L, v);
  const moved = opps.map(o => ({ x: o.x + (o.vx || 0) * 0.4, z: o.z + (o.vz || 0) * 0.4 }));
  const lane = Math.min(passMargin(ax, az, bx, bz, opps, arrival), passMargin(ax, az, bx, bz, moved, arrival));
  let reach = 9;
  for (let i = 0; i < opps.length; i++) for (const q of [opps[i], moved[i]]) reach = Math.min(reach, 0.3 + Math.max(0, Math.hypot(q.x - bx, q.z - bz) - 1.0) / 6.5);
  return { lane, recv: reach - (tBall + 0.3), tBall };
}
// Pase por alto: lo que importa es quién llega antes al punto de caída (bx,bz) en T s de vuelo. Devuelve la holgura
// (s) del receptor frente al rival más rápido, contando 0,4 s para controlar un balón alto. Antes la IA lo valoraba con
// un margen en metros casi siempre favorable y, al endurecer el raso, cambió rasos por envíos largos que se perdían.
export function airContest(bx, bz, T, opps, recv) {
  let reach = 9;
  for (const o of opps) for (const k of [0, 0.4]) {
    const x = o.x + (o.vx || 0) * k, z = o.z + (o.vz || 0) * k;
    reach = Math.min(reach, 0.3 + Math.max(0, Math.hypot(x - bx, z - bz) - 1.2) / 6.5);
  }
  const mine = recv ? Math.max(T, 0.2 + Math.max(0, Math.hypot(recv.x - bx, recv.z - bz) - 1) / 7) : T;
  return reach - (mine + 0.4);
}
// Igual que passMargin pero dice QUIÉN corta la línea, dónde (s, metros desde el pasador) y los dos tiempos
// (balón y rival). Sólo para diagnóstico (tools/decisiones.cjs).
export function passThreat(ax, az, bx, bz, opps, arrival = PASS_ARRIVAL) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) return { m: 9 };
  const v = groundPassSpeed(L, arrival), ux = (bx - ax) / L, uz = (bz - az) / L;
  let r = { m: 9 };
  for (const o of opps) for (let i = 1; i <= 24; i++) {
    const s = L * i / 24; if (s > L - 0.8) break;
    const dd = Math.hypot(ax + ux * s - o.x, az + uz * s - o.z), tb = travelTime(s, v);
    const to = dd < 0.7 ? 0 : REACT + Math.max(0, dd - REACH) / 6, m = dd < 0.7 ? -0.5 : to - tb;
    if (m < r.m) r = { m: +m.toFixed(2), who: o.name, s: +s.toFixed(1), tBall: +tb.toFixed(2), tOpp: +to.toFixed(2), dd: +dd.toFixed(1) };
  }
  return r;
}
// Holgura de la línea de pase raso (medida antigua, en metros; se conserva para comparar): margen (m) del rival que mejor la corta. Un rival lejos del pasador cubre más
// (tiene más tiempo para llegar mientras rueda el balón): se descuenta 0.28 m por metro recorrido.
export function laneMargin(ax, az, bx, bz, opps) {
  const L = Math.hypot(bx - ax, bz - az); let m = 9;
  for (const o of opps) {
    const [dd, t] = segDist(o.x, o.z, ax, az, bx, bz);
    if (t < 0.03) continue;
    m = Math.min(m, dd - 0.8 - 0.28 * t * L);
  }
  return m;
}
export const nearestDist = (x, z, opps) => opps.reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.z - z)), 99);
// Penúltimo defensor (línea de fuera de juego) en coordenadas de ataque (x*dir)
export function offsideLine(opps, dir) {
  const xs = opps.map(o => o.x * dir).sort((a, b) => b - a);
  return xs.length > 1 ? xs[1] : -1e9;
}

// Opciones del poseedor: cada compañero con distancia, holgura de la línea, libertad, avance y categoría
// (detrás/lado/delante). 'buena' = se le puede pasar raso con margen y sin fuera de juego.
export function passOptions(c, mates, opps, dir, ball = c) {
  const ol = offsideLine(opps, dir), out = [];
  for (const m of mates) {
    if (m === c || m.role === 'GK') continue;
    const L = Math.hypot(m.x - c.x, m.z - c.z);
    const lane = passMargin(c.x, c.z, m.x, m.z, opps), open = nearestDist(m.x, m.z, opps);
    const prog = (m.x - c.x) * dir;
    const offside = m.x * dir > 0 && m.x * dir > ball.x * dir + 0.3 && m.x * dir > ol + 0.3;
    const cat = prog > 5 ? 'delante' : prog < -5 ? 'detras' : 'lado';
    const good = !offside && L >= 5 && L <= 35 && lane > 0.1 && open > 2.5;
    out.push({ p: m, name: m.name, L, lane, open, prog, offside, cat, good });
  }
  return out;
}
export function summarize(opts) {
  const s = { delante: 0, lado: 0, detras: 0, fuera: 0, buenas: 0, total: opts.length };
  for (const o of opts) { if (o.offside) s.fuera++; if (o.good) { s.buenas++; s[o.cat]++; } }
  return s;
}

// ---------- Movimientos sin balón ----------
// Busca alrededor de un punto base el sitio con línea de pase limpia desde el poseedor y lejos de rivales
// ("salir de la sombra"): prueba desplazamientos de hasta `r` m y puntúa holgura, libertad y cercanía al base.
export function escapeShadow(base, carrier, opps, r = 5, keepX = null) {
  let best = base, bs = -1e9;
  for (let i = 0; i < 13; i++) {
    const a = i === 0 ? 0 : (i - 1) / 12 * Math.PI * 2, k = i === 0 ? 0 : r;
    const x = keepX ?? (base.x + Math.cos(a) * k), z = base.z + Math.sin(a) * k;
    if (Math.abs(x) > HL - 1.5 || Math.abs(z) > HW - 1.5) continue;
    const lane = passMargin(carrier.x, carrier.z, x, z, opps), open = nearestDist(x, z, opps);
    const s = Math.min(lane, 0.5) * 10 + Math.min(open, 7) * 0.5 - Math.hypot(x - base.x, z - base.z) * 0.25;
    if (s > bs) { bs = s; best = { x, z }; }
  }
  return best;
}

// Huecos de apoyo alrededor del poseedor (en coordenadas de ataque: ax = x*dir): por detrás, a cada lado y por
// delante. Se reparten sin repetir: cada compañero va al hueco que mejor le queda y nadie corre al mismo sitio.
// ctx: { ax, z (del poseedor), ol (línea de fuera de juego, ataque), wing (−1/0/1 banda del balón) }
export function supportSlots(ctx) {
  const { ax, z, ol } = ctx, inside = -Math.sign(z || 1);       // hacia el centro del campo
  const ahead = Math.min(ax + 12, ol - 1.2);
  const slots = [
    { k: 'detras', x: ax - 10, z: z + inside * 6 },
    { k: 'lado', x: ax + 3, z: z + inside * 11 },
    { k: 'delante', x: ahead, z: z + inside * 5 },
  ];
  if (Math.abs(z) < 22) slots.push({ k: 'lado2', x: ax + 3, z: z - inside * 11 });   // por el centro: apoyo a ambos lados
  else slots.push({ k: 'banda', x: Math.min(ax + 7, ol - 1.2), z: Math.sign(z) * (HW - 3) });   // subida por banda
  return slots.map(s => ({ ...s, x: clamp(s.x, -HL + 4, HL - 3), z: clamp(s.z, -HW + 2, HW - 2) }));
}
// Reparto codicioso (pocos jugadores y huecos): minimiza la distancia total sin asignar dos al mismo hueco
export function assignSlots(players, slots, dist) {
  const pairs = [];
  for (const p of players) for (const s of slots) pairs.push([dist(p, s), p, s]);
  pairs.sort((a, b) => a[0] - b[0]);
  const used = new Set(), got = new Map();
  for (const [, p, s] of pairs) { if (got.has(p) || used.has(s)) continue; got.set(p, s); used.add(s); }
  return got;
}

// Zonas de remate al llegar el balón a banda en el último tercio (coordenadas de ataque):
// primer palo, segundo palo, punto de penalti y frontal (rechace / pase atrás).
export function boxSpots(side) {
  return [
    { k: 'primer_palo', x: HL - 6, z: side * 3.5 },
    { k: 'segundo_palo', x: HL - 7, z: -side * 4.5 },
    { k: 'penalti', x: HL - 11.5, z: -side * 1 },
    { k: 'frontal', x: HL - 19, z: side * 2 },
  ];
}
