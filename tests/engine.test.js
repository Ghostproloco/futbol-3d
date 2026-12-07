import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groundPassSpeed, groundTravel, travelTime, moveVelocity, shapeTarget, segmentDistance, interceptPoint } from '../js/engine.js';
test('ground passes reach 5–50m with the requested receiving speed', () => {
  for (const distance of [5, 12, 25, 42, 50]) {
    const speed = groundPassSpeed(distance, 7), t = travelTime(distance, speed);
    assert.ok(Number.isFinite(t));
    assert.ok(Math.abs(groundTravel(speed, t) - distance) < 1e-8);
    assert.ok(Math.abs(speed - 1.65 * t - 7) < 1e-8);
  }
});
test('swept collision detects fast balls crossing a defender between steps', () => {
  const hit = segmentDistance(0, 0, -2, 0, 2, 0);
  assert.equal(hit.distance, 0); assert.equal(hit.t, 0.5);
  assert.ok(segmentDistance(0, 2, -2, 0, 2, 0).distance > 1);
});
test('acceleration is invariant across render frame rates and can reverse', () => {
  const run = hz => { const p = { vx: 0, vz: 0, info: { dri: 80, pac: 80 } };
    for (let i=0;i<hz;i++) moveVelocity(p, 8, 0, 1/hz, false);
    for (let i=0;i<hz*2;i++) moveVelocity(p, -8, 0, 1/hz, false);
    return p; };
  for (const hz of [30, 60, 120]) { const p = run(hz); assert.ok(p.vx < -7.9); assert.equal(p.vz, 0); }
});
test('defensive lines retain width; forwards stay onside while attacking', () => {
  const back = [1,2,3,4].map(i=>shapeTarget('DF', i, -15, 12, false, 30));
  assert.ok(Math.max(...back.map(p=>p.x))-Math.min(...back.map(p=>p.x)) < 1);
  assert.ok(back[3].z-back[0].z > 30);
  for (const tactic of ['balanced','possession','counter']) {
    const f=shapeTarget('FW',9,20,0,true,28,tactic); assert.ok(f.x <= 26.5);
  }
});

test('interception: a chaser runs to where the ball will be, not behind it', () => {
  // balón rodando a 9 m/s hacia +x; jugador al lado, a 1 m, corriendo a 7.5 m/s
  const ball = { x: 0, y: 0.11, z: 0, vx: 9, vy: 0, vz: 0 };
  const q = interceptPoint(ball, { x: 0, z: 1 }, 7.5);
  assert.ok(q.x > 3, 'the point is ahead of the ball, x=' + q.x.toFixed(2));
  // the player can reach that point in that time
  assert.ok(Math.hypot(q.x, q.z - 1) - 0.6 <= 7.5 * (q.t - 0.15) + 1e-6);
  // a player standing in the ball's path meets it almost at once
  const r = interceptPoint(ball, { x: 4, z: 0 }, 7.5);
  assert.ok(r.t < 0.6 && r.x < 4, JSON.stringify(r));
  // a lofted ball: the point is near where it comes down, not under its launch
  const l = interceptPoint({ x: 0, y: 0.11, z: 0, vx: 12, vy: 8, vz: 0 }, { x: 18, z: 0 }, 7);
  assert.ok(l.x > 12, JSON.stringify(l));
});

test('tactics: counter sits deeper and leaves forwards up; possession is wider with the ball', () => {
  const b = shapeTarget('DF', 2, 0, 0, false, 0, 'balanced'), c = shapeTarget('DF', 2, 0, 0, false, 0, 'counter'), p = shapeTarget('DF', 2, 0, 0, false, 0, 'possession');
  assert.ok(c.x < b.x - 5 && p.x > b.x, JSON.stringify({ b, c, p }));
  const fb = shapeTarget('FW', 9, 0, 0, false, 0, 'balanced'), fc = shapeTarget('FW', 9, 0, 0, false, 0, 'counter');
  assert.ok(fc.x - c.x > fb.x - b.x + 5, 'counter keeps an outlet further from its own line');
  const wb = shapeTarget('MF', 5, 10, 0, true, 30, 'balanced'), wp = shapeTarget('MF', 5, 10, 0, true, 30, 'possession');
  assert.ok(Math.abs(wp.z) > Math.abs(wb.z));
});
