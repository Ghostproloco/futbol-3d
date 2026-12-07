// Portero: predicción del tiro, cinemática de la estirada y contacto de manos y cuerpo. Sin azar.
import { clamp } from './engine.js';
const G = 9.8;

// Dónde y a qué altura cruza el balón el plano x = planeX (o null si no llega o va hacia fuera).
export function crossing(ball, planeX) {
  if (Math.abs(ball.vx) < 0.5) return null;
  const t = (planeX - ball.x) / ball.vx;
  if (t <= 0) return null;
  let y = ball.y + ball.vy * t - G * t * t / 2;
  if (y < 0.18) y = 0.18 + Math.abs(y) * 0.25;        // aproximación del bote
  return { t, z: ball.z + ball.vz * t, y };
}
// Capacidades físicas del portero según su media de portero (gk).
export function keeperAbility(gk = 70) {
  return {
    reaction: clamp(0.32 - gk / 400, 0.08, 0.22),      // 60 → 0.17 s ; 88 → 0.10 s
    bodyTravel: 1.1 + gk / 100,                        // desplazamiento lateral del cuerpo en la estirada
    diveSpeed: 3.6 + gk / 40,                          // m/s laterales al impulsarse
    arm: 0.78 + gk / 600,                              // alcance de las manos desde el centro del cuerpo
    stand: 0.55 + gk / 600,                            // alcance lateral sin tirarse
    jump: 2.25 + gk / 350,                             // altura máxima de las manos
    catchSpeed: 14 + gk * 0.11,                        // hasta qué velocidad bloca un balón bien recibido
  };
}
// Estirada: posición de las manos en un instante (elapsed desde el impulso).
export function diveHands(gk, dive, elapsed) {
  const ext = clamp(elapsed / 0.22, 0.25, 1);
  const h = dive.height === 'high' ? 1.85 : dive.height === 'low' ? 0.3 : 0.95;
  const lat = dive.dir * (0.25 + (dive.arm - 0.25) * ext);
  return { x: gk.x, z: gk.z + lat, y: dive.height === 'high' ? h + (dive.jump - 2.25) * ext : h };
}
// Distancia 3D de un punto al segmento A-B
function segPoint(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz;
  const t = L ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / L, 0, 1) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t, p.z - a.z - dz * t);
}
// Contacto del recorrido del balón (a→b) con el portero. Devuelve { part, quality } o null.
// part: 'hands' | 'body' ; quality 0-1 (1 = balón al centro de las manos o del cuerpo).
export function keeperContact(gk, a, b, ability, dive, elapsed) {
  const N = 6;
  let best = null;
  for (let i = 0; i <= N; i++) {
    const k = i / N, p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    if (Math.abs(p.x - gk.x) > 0.6) continue;
    let hit = null;
    if (dive) {
      const hand = diveHands(gk, dive, elapsed), base = { x: gk.x, y: dive.height === 'low' ? 0.2 : 0.55, z: gk.z };
      const dh = Math.hypot(p.x - hand.x, p.y - hand.y, p.z - hand.z);
      if (dh < 0.26) hit = { part: 'hands', quality: 1 - dh / 0.26 * 0.6 };
      else if (segPoint(p, base, hand) < 0.3) hit = { part: 'body', quality: 0.55 };
    } else {
      const dz = Math.abs(p.z - gk.z);
      if (p.y < ability.jump && dz < ability.stand) hit = { part: p.y > 0.9 || dz > 0.32 ? 'hands' : 'body', quality: 1 - dz / ability.stand * 0.5 };
    }
    if (hit) { best = { ...hit, k }; break; }
  }
  return best;
}
// Plan ante un tiro: colocarse andando, o estirarse (lado, altura y velocidad lateral).
export function planSave(gk, cross, ability, available) {
  const dz = cross.z - gk.z, far = Math.abs(dz);
  const stepSpeed = 4.2;
  if (far < ability.stand * 0.85 || far - ability.stand < stepSpeed * available * 0.3) return { kind: 'step', z: cross.z };
  const height = cross.y > 1.45 ? 'high' : cross.y < 0.55 ? 'low' : 'mid';
  const need = Math.max(0, far - ability.arm * (height === 'high' ? 0.9 : 1));
  const travel = Math.min(need, ability.bodyTravel * (height === 'high' ? 0.85 : 1));
  const speed = Math.min(ability.diveSpeed, travel / Math.max(0.15, Math.min(available, 0.5)));
  return { kind: 'dive', dir: Math.sign(dz) || 1, height, vz: Math.sign(dz) * speed, travel, arm: ability.arm, jump: ability.jump };
}
// Qué hace con el balón: blocar o desviar, según velocidad, parte que toca y calidad del contacto.
export function saveResult(speed, contact, ability, diving) {
  const limit = ability.catchSpeed * (contact.part === 'body' ? 1.1 : 1) * (0.55 + 0.45 * contact.quality) * (diving ? 0.85 : 1);
  return speed <= limit ? 'catch' : 'parry';
}
