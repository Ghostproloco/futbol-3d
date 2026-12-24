import test from 'node:test';
import assert from 'node:assert/strict';
import { moveVelocity, driveUser, bodyLoad, predictMove, MOVE, DRIB, carryLevel, carryDrag, touchSpeed, touchTravel, touchTime, touchKindOf, contactAt, runReach, interceptPoint, groundTravel, ROLL_DECEL, carryPeak, defReaction, watchPose, seenPose } from '../js/engine.js';
import { receptionPoint } from '../js/assistance.js';
import { receivingVelocity } from '../js/motion.js';
import { createOnlineSync } from '../js/online-sync.js';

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

// ---- revisión de v117 ----
test('v117: runReach da los metros que de verdad corre el jugador', () => {
  for (const r of [55, 80, 95]) for (const sta of [1, 0.4]) for (const v0 of [0, 5, 7]) for (const cap of [4, 6, 7.8]) {
    const vm = cap * (0.86 + (r - 60) * 0.0055), p = { ...mk(r, v0), sta }; if (v0 > vm) continue;
    for (let i = 1; i <= 132; i++) { moveVelocity(p, vm, 0, dt, false); p.x += p.vx * dt; if (i % 18 === 0) inside(runReach({ info: p.info, sta }, v0, vm, i * dt), p.x - 0.15, p.x + 0.15, `r${r} sta${sta} v0 ${v0} hasta ${vm.toFixed(1)} en ${(i * dt).toFixed(1)} s`); }
  }
  // corriendo en contra: primero hay que frenar
  assert.ok(runReach(mk(80), -4, 7, 0.2) < 0 && runReach(mk(80), -4, 7, 1) < runReach(mk(80), 0, 7, 1) - 1.2);
});

test('v117: el que va a por el balón llega a la vez que el balón cuando la cuenta dice que llega', () => {
  const roll = (b, h) => { const s = Math.hypot(b.vx, b.vz), d = groundTravel(s, h), k = s ? Math.max(0, s - ROLL_DECEL * h) / s : 0; if (s) { b.x += b.vx / s * d; b.z += b.vz / s * d; } b.vx *= k; b.vz *= k; };
  for (const [fn, cap] of [['corte', 7.4], ['recepción', 7.8]]) {
    let n = 0; const miss = [];
    for (const r of [60, 80, 90]) for (const [z, vx, vz] of [[2, 0, 0], [4, 0, 0], [4, 5, 0], [4, 0, 4], [-6, -3, 2]]) for (const v of [6, 9, 12, 15]) {
      const vm = cap * (0.86 + (r - 60) * 0.0055), p = { ...mk(r), x: 20, z, vx, vz }, b = { x: 0, y: 0.18, z: 0, vx: v, vy: 0, vz: 0 }, at = () => fn === 'corte' ? interceptPoint(b, p, vm) : receptionPoint(b, p, vm, 200, 200);
      const q0 = at(); if (fn === 'corte' ? q0.t > 4.9 : !q0.reachable) continue;
      let best = 9; for (let i = 0; i < 300 && best > 0.6; i++) { const w = receivingVelocity(p, at(), vm); moveVelocity(p, w.x, w.z, dt, false); p.x += p.vx * dt; p.z += p.vz * dt; roll(b, dt); best = Math.min(best, Math.hypot(b.x - p.x, b.z - p.z)); }
      n++; if (best > 0.75) miss.push(`r${r} z ${z} (${vx},${vz}) balón a ${v}: a ${best.toFixed(2)} m`);
    }
    assert.ok(n >= 55 && miss.length <= 1, `${fn}: ${miss.length} de ${n} · ${miss.join(' · ')}`);
  }
});

test('v117: acelerando tras un giro el rumbo no tiembla', () => {
  for (const user of [true, false]) for (const deg of [20, 60, 120, 180]) for (const v0 of [1, 3, 7]) {
    const a = deg * Math.PI / 180, p = mk(80, v0), top = topOf(80); p.vz = 0.05; let flips = 0, sign = 0;
    for (let i = 0; i < 90; i++) { go(p, Math.cos(a) * top, Math.sin(a) * top, user); const e = Math.atan2(Math.sin(Math.atan2(p.vz, p.vx) - a), Math.cos(Math.atan2(p.vz, p.vx) - a)); if (sp(p) > 0.5 && Math.abs(e) > 0.01 && Math.abs(e) < 1.5) { if (sign && Math.sign(e) !== sign) flips++; sign = Math.sign(e); } }
    assert.ok(flips <= 1, `${deg}º desde ${v0} m/s (${user ? 'persona' : 'IA'}): cruza el rumbo ${flips} veces`);
  }
});

test('v117: con un rival encima, el toque que arranca o gira no se va más lejos que los demás', () => {
  // parado o andando y pidiendo salir a tope: el toque de siempre (planeado sólo por tiempo) lo mandaba a 0,7-0,9 m
  const V = DRIB.levels.fino, cap = V.peak * (DRIB.skillPeak[0] - DRIB.skillPeak[1] * 0.7) * DRIB.close[0]; let long = 0;
  for (const v0 of [0, 1.5, 3, 5]) for (const deg of [0, 60, 120, 180]) {
    const p = mk(80, v0), a = deg * Math.PI / 180, wx = Math.cos(a) * 6, wz = Math.sin(a) * 6, plan = T => {
      const q = predictMove(p, wx, wz, T, true), h = Math.atan2(q.vz, q.vx), dx = q.x + Math.cos(h) * V.contact - 0.3, dz = q.z + Math.sin(h) * V.contact, L = Math.hypot(dx, dz), v = touchSpeed(L, T);
      return carryPeak(p, { x: 0.3, z: 0, vx: dx / L * v, vz: dz / L * v }, wx, wz, T);
    };
    const t0 = plan(0.45), t1 = plan(DRIB.close[1]); if (t0 > cap) long++;
    assert.ok(t1 <= Math.max(cap, 0.6), `${v0} m/s, ${deg}º: el toque corto se va a ${t1.toFixed(2)} m`); assert.ok(t1 <= t0 + 0.02);
  }
  assert.ok(long > 0, 'sin acortarlo, algún toque se pasa del tope');
});

test('v117: ningún toque previsto donde el pie no llega', () => {
  const reach = v => DRIB.stretch[0] + DRIB.stretch[1] * v;
  assert.ok(reach(8.6) <= 0.92, `alcance a tope: ${reach(8.6)}`);
  for (const k in DRIB.levels) for (let v = 0; v < 9; v += 0.5) assert.ok(contactAt(k, v) < reach(v) && contactAt(k, v) <= 0.8 && contactAt(k, v) > 0.2, `${k} a ${v} m/s`);
});

test('v117 online: el invitado recibe el pie y el próximo toque, y no arrastra lo que pidió su propia simulación', () => {
  const pl = o => ({ x: 0, z: 0, face: 0, vx: 5, vz: 0, phase: 0, g: { visible: true, scale: { x: 1 } }, shadow: { visible: true }, info: { pac: 80, dri: 80 }, ...o });
  const mkSync = p => createOnlineSync({ roster: [p], ball: { x: 1, y: 0.18, z: 0, vx: 6, vy: 0, vz: 0, owner: p }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
  const st = { state: 'play', clock: 10, half: 1, flip: 1, score: [0, 0], ctrl: null, setPiece: null, restart: null, focus: null, replayAngle: 0 };
  for (const [nt, foot] of [[0.21, 1], [0, 0], [null, 0]]) {
    const guest = pl({ wantX: 9, wantZ: 9, aim: 1, cut: { t: 0 }, nextTouch: 0.4 }), H = mkSync(pl({ nextTouch: nt, touchFoot: foot })), Gu = mkSync(guest);
    Gu.receive(JSON.parse(JSON.stringify(H.snapshot(st)))); Gu.interpolate(1 / 60, () => {});
    assert.equal(guest.nextTouch, nt); assert.equal(guest.touchFoot, foot); assert.equal(guest.wantX, null); assert.equal(guest.aim, null); assert.equal(guest.cut, null);
  }
});

test('v117: el que defiende reacciona tarde a un recorte, pero no a una carrera recta', () => {
  assert.ok(defReaction(90) < defReaction(60)); for (const d of [30, 60, 75, 90, 99]) inside(defReaction(d), 0.15, 0.3, `reacción con ${d}`);
  const late = defReaction(75), o = mk(80, 6); let H, now = 0;
  const run = (vx, vz, n) => { for (let i = 0; i < n; i++) { go(o, vx, vz); now += dt; H = watchPose(H, o, now); } return seenPose(H, now, late); };
  const off = e => Math.hypot(e.x - o.x, e.z - o.z);
  assert.ok(off(run(6, 0, 60)) < 0.05, 'en recto lo ve donde está');
  const e = run(0, 6, Math.round(late * 60)); assert.ok(off(e) > 0.2 && e.vz < 1, `recién cortado aún lo ve seguir recto (${off(e).toFixed(2)} m)`);
  assert.ok(off(run(0, 6, 60)) < 0.05, 'un segundo después ya lo tiene otra vez');
  assert.ok(H.length <= 40, 'no guarda más de 0,6 s'); now += 5; assert.equal(watchPose(H, o, now).length, 1); assert.equal(watchPose(H, o, 0).length, 1);
});

test('v117: desde parado no se llega a rematar un centro tenso a 5,5 m, y sí a uno a la distancia que da runReach', () => {
  const p = mk(75), T = 0.86, d = runReach(p, 0, 7.8, T); assert.ok(d < 3.5, `llega a ${d.toFixed(2)} m`);
  let t = 0; while (t < T) { go(p, 7.8, 0, false); t += dt; } assert.ok(Math.abs(p.x - d) < 0.35, `corre ${p.x.toFixed(2)} m, la cuenta dice ${d.toFixed(2)}`);
});
