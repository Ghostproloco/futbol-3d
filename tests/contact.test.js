import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyContact, controlCapacity, touchOutcome, deflectVelocity, footPoint, tackleContact, cardFor, evadeChance } from '../js/contact.js';
import { crossing, keeperAbility, planSave, keeperContact, saveResult } from '../js/keeper.js';

test('a fast ball that crosses a player between two steps is detected', () => {
  const p = { x: 10, z: 0.2 };
  const hit = bodyContact(p, { x: 9.6, y: 0.18, z: 0 }, { x: 10.05 + 0.4, y: 0.18, z: 0 });
  assert.ok(hit); assert.equal(hit.zone, 'foot');
  assert.equal(bodyContact(p, { x: 9.6, y: 0.18, z: 2 }, { x: 10.4, y: 0.18, z: 2 }), null);
});
test('first touch: a firm pass is controlled, a 26 m/s strike is not', () => {
  const cap = controlCapacity({ dri: 75, prepared: true });
  assert.equal(touchOutcome(14, cap).kind, 'control');
  assert.notEqual(touchOutcome(26, controlCapacity({ dri: 75 })).kind, 'control');
  // de espaldas y presionado controla peor que de cara y libre
  assert.ok(controlCapacity({ dri: 75, facing: -1, pressure: 1 }) < controlCapacity({ dri: 75 }) - 6);
  assert.ok(controlCapacity({ dri: 75, zone: 'body' }) < controlCapacity({ dri: 75 }));
});
test('a deflection off a body loses energy and does not pass through', () => {
  const v = deflectVelocity({ x: 25, z: 0 }, -1, 0);
  assert.ok(v.x < 0 && Math.hypot(v.x, v.z) < 15);
});
test('tackle geometry: from the front the foot reaches the ball, from behind it reaches the legs', () => {
  const victim = { x: 0, z: 0, face: Math.PI };                       // mira hacia -x, balón por delante en -0.5
  const ball = { x: -0.5, z: 0, y: 0.18 };
  const front = { x: -1.5, z: 0, face: 0 };
  assert.equal(tackleContact({ kind: 'poke', foot: footPoint(front, 'poke', 0.2), tackler: front, ball, victim }).hit, 'ball');
  const behind = { x: 1.3, z: 0, face: Math.PI };
  const r = tackleContact({ kind: 'slide', foot: footPoint(behind, 'slide', 0.45), tackler: behind, ball, victim });
  assert.equal(r.hit, 'player'); assert.ok(r.behind > 0.5);
  const far = { x: -3.5, z: 0, face: 0 };
  assert.equal(tackleContact({ kind: 'poke', foot: footPoint(far, 'poke', 0.2), tackler: far, ball, victim }).hit, 'miss');
});
test('cards follow the kind of contact', () => {
  assert.equal(cardFor({ kind: 'poke', behind: -1, speed: 3, fouls: 1 }), null);
  assert.equal(cardFor({ kind: 'slide', behind: 0.9, speed: 6, fouls: 1 }), 'yellow');
  assert.equal(cardFor({ kind: 'slide', behind: 0.9, speed: 8.5, fouls: 1 }), 'red');
  assert.equal(cardFor({ kind: 'slide', behind: -1, speed: 8, lastMan: true, fouls: 0 }), 'red');
});
test('keeper: reachable shot is planned as a dive whose hands meet the ball', () => {
  const ab = keeperAbility(80), gk = { x: 51.7, z: 0 };
  const ball = { x: 34.5, y: 0.18, z: 0, vx: 18 / 0.75, vz: 2 / 0.75, vy: (1 - 0.18 + 4.9 * 0.5625) / 0.75 };
  const c = crossing(ball, gk.x);
  assert.ok(c && Math.abs(c.z - 1.97) < 0.1);
  // con tiempo de sobra no se tira aún: se desplaza de lado (v46: antes caía al suelo antes de que llegara el balón)
  const early = planSave(gk, c, ab, c.t - ab.reaction);
  assert.equal(early.kind, 'step'); assert.ok(early.shuffle && Math.abs(early.z - c.z) < 1e-9);
  const late = 0.32, plan = planSave(gk, c, ab, late);
  assert.equal(plan.kind, 'dive'); assert.equal(plan.dir, 1);
  // simula la estirada (lanzada a 0,32 s del cruce) hasta que cruza el balón
  const t0 = c.t - late; let t = t0, body = { ...gk }, moved = 0, hit = null; const dt = 1 / 60;
  let bx = { ...ball }; for (let s = 0; s < 60 && !hit; s++) {
    const a = { x: bx.x + bx.vx * t, y: bx.y + bx.vy * t - 4.9 * t * t, z: bx.z + bx.vz * t };
    const tb = t + dt, b = { x: bx.x + bx.vx * tb, y: bx.y + bx.vy * tb - 4.9 * tb * tb, z: bx.z + bx.vz * tb };
    const step = Math.min(Math.abs(plan.vz) * dt, plan.travel - moved); moved += step; body.z += Math.sign(plan.vz) * step;
    hit = keeperContact(body, a, b, ab, plan, t - t0); t = tb;
  }
  assert.ok(hit, 'the dive meets the ball');
  // un balón a la escuadra a 3,3 m queda fuera del alcance
  const far = planSave(gk, { t: 0.62, z: 3.3, y: 2.1 }, ab, 0.62 - ab.reaction);
  assert.ok(far.travel + far.arm * 0.9 + 0.26 < 3.3);
});
test('keeper: hard shots are parried, soft central shots are held', () => {
  const ab = keeperAbility(80);
  assert.equal(saveResult(12, { part: 'body', quality: 1 }, ab, false), 'catch');
  assert.equal(saveResult(30, { part: 'hands', quality: 0.5 }, ab, true), 'parry');
});

test('v114: a better dribbler can pull the ball away from a poke, never automatically', () => {
  assert.equal(evadeChance({ dri: 75, def: 75 }), 0);                       // igualados: decide el contacto, como antes
  assert.equal(evadeChance({ dri: 60, def: 75 }), 0);
  const top = evadeChance({ dri: 95, def: 75 });
  assert.ok(top > 0.15 && top <= 0.4, String(top));                          // se nota, pero no es invencible
  assert.ok(evadeChance({ dri: 99, def: 40 }) <= 0.4);
  assert.ok(evadeChance({ dri: 95, def: 75, speed: 8.5 }) < top);           // esprintando cuesta más
  assert.ok(evadeChance({ dri: 95, def: 75, gap: 0.3 }) < top);             // con el balón adelantado, también
  assert.ok(evadeChance({ dri: 95, def: 75, kind: 'slide' }) < top);
});
