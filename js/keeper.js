// Portero: predicción del tiro, cinemática de la estirada y contacto de manos y cuerpo. Sin azar.
import { clamp } from './engine.js';
const G = 9.8;

// Dónde y a qué altura cruza el balón el plano x = planeX (o null si no llega o va hacia fuera).
// Simula el vuelo igual que el motor (gravedad, efecto/rosca, botes, rodar con rozamiento): el portero ya no
// se tira a la línea recta de un tiro con rosca ni llega tarde a un raso que frena al rodar.
const RB = 0.18, ROLL = 1.65;
export function crossing(ball, planeX, maxT = 3) {
  if (Math.abs(ball.vx) < 0.5 || (planeX - ball.x) * ball.vx <= 0) return null;
  let x = ball.x, y = ball.y, z = ball.z, vx = ball.vx, vy = ball.vy, vz = ball.vz, curl = ball.shot ? (ball.curl || 0) : 0, t = 0;
  const dt = 1 / 120;
  while (t < maxT) {
    const bs0 = Math.hypot(vx, vz);
    if (curl) { if (bs0 > 4) { const a = curl * dt, nx = -vz / bs0, nz = vx / bs0; vx += nx * a; vz += nz * a; } curl *= Math.exp(-0.5 * dt); if (Math.abs(curl) < 0.2 || bs0 <= 4) curl = 0; }
    vy -= G * dt;
    const bs = Math.hypot(vx, vz), rolling = y <= RB + 0.02 && vy <= 0;
    const px = x, py = y, pz = z;
    x += vx * dt; z += vz * dt; y += vy * dt;
    if (y < RB) { y = RB; if (vy < -2) { vy = -vy * 0.5; vx *= 0.8; vz *= 0.8; } else vy = 0; }
    const f = rolling ? Math.max(0, bs - ROLL * dt) / (bs || 1) : Math.exp(-0.08 * dt);
    vx *= f; vz *= f; t += dt;
    if ((px - planeX) * (x - planeX) <= 0) {
      const k = (planeX - px) / ((x - px) || 1e-9);
      return { t: t - dt + k * dt, z: pz + (z - pz) * k, y: Math.max(0.18, py + (y - py) * k) };
    }
    if (Math.abs(vx) < 0.3) return null;
  }
  return null;
}
// Capacidades físicas del portero según su media de portero (gk).
export function keeperAbility(gk = 70) {
  return {
    reaction: clamp(0.4 - gk / 400, 0.15, 0.3),        // tiempo humano: 60 → 0.25 s ; 88 → 0.18 s
    bodyTravel: 1.1 + gk / 100,                        // desplazamiento lateral del cuerpo en la estirada
    diveSpeed: 3.6 + gk / 40,                          // m/s laterales al impulsarse
    arm: 0.78 + gk / 600,                              // alcance de las manos desde el centro del cuerpo
    stand: 0.55 + gk / 600,                            // alcance lateral sin tirarse
    jump: 2.25 + gk / 350,                             // altura máxima de las manos
    catchSpeed: 16 + gk * 0.15,                        // hasta qué velocidad bloca un balón bien recibido (v46: bloca los tiros flojos de lejos; v43: 11+gk·0,1)
  };
}
// Estirada: posición de las manos en un instante (elapsed desde el impulso).
export function diveHands(gk, dive, elapsed) {
  const ext = clamp(elapsed / 0.22, 0.25, 1);
  // las manos van a la altura prevista del balón (dive.y), no a una altura fija por tipo de estirada
  const h0 = dive.height === 'high' ? 1.85 : dive.height === 'low' ? 0.3 : 0.95;
  const h = dive.y != null ? clamp(dive.y, 0.22, dive.jump) : h0;
  const lat = dive.dir * (0.25 + (dive.arm - 0.25) * ext);
  return { x: gk.x, z: gk.z + lat, y: dive.y != null ? h0 + (h - h0) * ext : dive.height === 'high' ? h + (dive.jump - 2.25) * ext : h };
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
      if (dh < 0.32) hit = { part: 'hands', quality: 1 - dh / 0.32 * 0.6 };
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
  const travel = Math.min(need + 0.08, ability.bodyTravel * (height === 'high' ? 0.85 : 1));   // un poco de margen: las manos llegan al balón, no al borde
  // Tiro lejano: no se tira nada más verlo (llegaría al suelo antes que el balón). Se desplaza de lado hacia donde va
  // a pasar y se estira en el último momento, cuando la estirada tarda lo mismo que le queda al balón.
  const tDive = travel / ability.diveSpeed + 0.14;
  if (available > tDive + 0.1) return { kind: 'step', z: cross.z, shuffle: true };
  const speed = Math.min(ability.diveSpeed, travel / Math.max(0.15, Math.min(available, 0.5)));
  return { kind: 'dive', dir: Math.sign(dz) || 1, height, y: cross.y, vz: Math.sign(dz) * speed, travel, t: available, arm: ability.arm, jump: ability.jump };
}
// Qué hace con el balón: blocar o desviar, según velocidad, parte que toca y calidad del contacto.
export function saveResult(speed, contact, ability, diving) {
  const limit = ability.catchSpeed * (contact.part === 'body' ? 1.1 : 1) * (0.6 + 0.4 * contact.quality) * (diving ? 0.82 : 1);
  return speed <= limit ? 'catch' : 'parry';
}
