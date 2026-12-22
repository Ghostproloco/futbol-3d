import test from 'node:test';
import assert from 'node:assert/strict';
import { moveVelocity, driveUser, bodyLoad, predictMove, MOVE, DRIB, carryLevel, carryDrag, touchSpeed, touchTravel, touchTime, touchKindOf } from '../js/engine.js';

// v117: movimiento con peso. Ventanas de respuesta medidas en pasos de 1/60 s, con las mismas puntas que el partido.
const dt = 1 / 60, topOf = r => 8.5 * (0.86 + (r - 60) * 0.0055), sp = p => Math.hypot(p.vx, p.vz);
const mk = (r, v = 0, extra = {}) => ({ x: 0, z: 0, vx: v, vz: 0, sta: 1, face: 0, info: { pac: r, dri: r, ...extra } });
const go = (p, vx, vz, user = true, ball = false) => { user ? driveUser(p, vx, vz, dt, ball) : moveVelocity(p, vx, vz, dt, ball); bodyLoad(p, dt); p.x += p.vx * dt; p.z += p.vz * dt; };
const until = (p, vx, vz, done, o = {}) => { let t = 0; p.min = sp(p); while (t < 5) { go(p, vx, vz, o.user ?? true, o.ball); t += dt; p.min = Math.min(p.min, sp(p)); if (done(p)) return t; } return Infinity; };
const heading = (p, a) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.vz, p.vx) - a), Math.cos(Math.atan2(p.vz, p.vx) - a))) < 0.21;
const inside = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(2)} (entre ${a} y ${b})`);

for (const user of [true, false]) test(`v117: respuesta de un jugador de 80 (${user ? 'el tuyo' : 'la IA'})`, () => {
  const o = { user }, top = topOf(80);
  inside(until(mk(80), top, 0, p => sp(p) >= 5, o), 0.5, 0.7, '0 → 5 m/s');
  inside(until(mk(80), top, 0, p => sp(p) >= 0.95 * top, o), 1.5, 2.2, '0 → 95 % de la punta');
  const s = mk(80, 6); inside(until(s, 0, 0, p => sp(p) < 0.3, o), 0.35, 0.5, 'parar desde 6 m/s'); inside(s.x, 1, 1.5, 'metros al parar');
  inside(until(mk(80, 4), 0, 4, p => heading(p, Math.PI / 2), o), 0.2, 0.32, '90º al trote');
  const q = mk(80, top); inside(until(q, 0, top, p => heading(p, Math.PI / 2), o), 0.4, 0.55, '90º esprintando'); inside(1 - q.min / top, 0.25, 0.4, 'velocidad perdida');
  inside(until(mk(80, 4), -4, 0, p => p.vx < -1, o), 0.33, 0.5, '180º al trote');
  inside(until(mk(80, top), -top, 0, p => p.vx < -1, o), 0.6, 0.8, '180º esprintando');
});

test('v117: el cuerpo empieza a responder en el primer paso y nunca pega un salto', () => {
  const p = mk(80, 6); go(p, 0, 6); assert.ok(Math.hypot(p.vx - 6, p.vz) > 0.1);
  for (const [vx, vz] of [[-6, 0], [0, 6], [6, 6], [0, 0], [8, -2]]) { const q = mk(90, 7); for (let i = 0; i < 60; i++) { const x = q.vx, z = q.vz; go(q, vx, vz); assert.ok(Math.hypot(q.vx - x, q.vz - z) / dt < 32, 'más de 3,2 g'); } }
});

test('v117: con balón algo más lento y abierto; ágil mejor que pesado', () => {
  const turn = (r, ball, extra) => until(mk(r, 5, extra), 0, 5, p => heading(p, Math.PI / 2), { ball }), start = (r, ball, extra) => until(mk(r, 0, extra), topOf(r), 0, p => sp(p) >= 5, { ball });
  assert.ok(start(80, true) > start(80, false) * 1.05 && start(80, true) < start(80, false) * 1.2);
  assert.ok(turn(80, true) > turn(80, false) && turn(80, true) < turn(80, false) * 1.3);
  assert.ok(turn(60, false) > turn(90, false) * 1.25, `${turn(60, false)} ${turn(90, false)}`);
  assert.ok(turn(75, false, { build: 1.07, height: 1.06 }) > turn(75, false, { build: 0.93, height: 0.95 }));
});

test('v117: recorte con apoyo: pie de fuera, frena y sale; contrato con la animación', () => {
  for (const [z, foot, sign] of [[6, 0, 1], [-6, 1, -1]]) {
    const p = mk(80, 6); go(p, 0, z); assert.ok(p.cut, 'hay recorte'); assert.equal(p.cut.foot, foot); assert.equal(Math.sign(p.cut.ang), sign);
    assert.ok(Math.abs(p.cut.v0 - 6) < 0.01 && p.cut.dur > 0.15 && p.cut.dur < 0.7);
    let brake = 0, lat = 0, n = 0; while (p.cut && n++ < 90) { go(p, 0, z); brake = Math.max(brake, p.brake); lat = Math.max(lat, p.latK * sign); }
    assert.ok(n < 60, 'el recorte acaba'); assert.ok(brake > 0.3 && lat > 0.4, `${brake} ${lat}`);
  }
  const a = mk(80, 6); go(a, 6 * Math.cos(0.7), 6 * Math.sin(0.7)); assert.ok(!a.cut, 'un giro de 40º no clava el pie');
  const b = mk(80, 2); go(b, 0, 2); assert.ok(!b.cut, 'andando tampoco');
  const c = mk(80); go(c, 7, 0); go(c, 7, 0); go(c, 7, 0); go(c, 7, 0); assert.ok(c.accelK > 0.4 && c.brake === 0);
  assert.deepEqual([c.tvx, c.tvz], [7, 0]);
});

test('v117: el toque manda el balón justo a donde estará el pie', () => {
  for (const T of [0.25, 0.5, 0.8]) for (const d of [1, 3, 5]) assert.ok(Math.abs(touchTravel(touchSpeed(d, T), T) - d) < 1e-4, `${d} m en ${T} s`);
  // la cuenta coincide con la rodadura paso a paso que hace el partido
  let v = touchSpeed(4, 0.6), x = 0; for (let i = 0; i < 36; i++) { v = Math.max(0, v - carryDrag(v) * dt); x += v * dt; } assert.ok(Math.abs(x - 4) < 0.1, x);
  const p = mk(80, 5), q = predictMove(p, 0, 5, 0.4, true); assert.equal(p.vx, 5, 'predecir no mueve al jugador'); assert.ok(q.z > 0.5 && q.vz > 3);
});

test('v117: cuatro niveles de conducción según velocidad, espacio y presión', () => {
  assert.equal(carryLevel(1.8, 2, 20), 'fino'); assert.equal(carryLevel(4, 4, 20), 'normal'); assert.equal(carryLevel(5.8, 6, 20), 'carrera'); assert.equal(carryLevel(7.4, 7.6, 20), 'esprint');
  assert.equal(carryLevel(4, 4, 1.5), 'fino'); assert.equal(carryLevel(7.4, 7.6, 5), 'carrera');
  const L = DRIB.levels; let last = 0; for (const k of ['fino', 'normal', 'carrera', 'esprint']) { assert.ok(L[k].contact > last && L[k].peak > L[k].contact); last = L[k].contact; }
  assert.ok(touchTime('carrera', 6, 0.22, 0.95) <= touchTime('carrera', 6, 0.22, 0.2), 'el buen regateador toca más a menudo');
});

test('v117: pie y superficie del toque', () => {
  assert.equal(touchKindOf(0.05, 1), 'laces');
  assert.equal(touchKindOf(1, 0), 'inside'); assert.equal(touchKindOf(1, 1), 'outside');     // a la derecha: interior del izquierdo o exterior del derecho
  assert.equal(touchKindOf(-1, 1), 'inside'); assert.equal(touchKindOf(-1, 0), 'outside');
  assert.equal(touchKindOf(3, 0), 'sole'); assert.equal(touchKindOf(0, 1, true), 'sole');
  assert.ok(MOVE.cutAngle > 0.9);
});
