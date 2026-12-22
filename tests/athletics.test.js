import test from 'node:test';
import assert from 'node:assert/strict';
import { massOf, accelFactor, accelCurve, accelScale, bumpImpulse, bumpEffect, looseScore, looseOutcome } from '../js/athletics.js';
import { moveVelocity, driveUser } from '../js/engine.js';

// Corre 30 m en línea recta con la misma regla de velocidad punta que el partido (spd en main.js).
const top = (pac, sta) => 7.4 * (0.86 + (pac - 60) * 0.0055) * (0.84 + 0.16 * sta);
function sprint(info, sta = 1, user = false) {
  const p = { x: 0, z: 0, vx: 0, vz: 0, info, sta }, v = top(info.pac, sta), dt = 1 / 60, at = {};
  for (let t = 0; t < 10 && p.x < 30; t += dt) {
    if (user) driveUser(p, v, 0, dt, false); else moveVelocity(p, v, 0, dt, false, 1);
    p.x += p.vx * dt;
    for (const m of [5, 10, 30]) if (at[m] == null && p.x >= m) at[m] = t + dt;
  }
  return at;
}
const LIGHT = { pac: 90, dri: 85, build: 0.93, height: 0.94 }, MID = { pac: 72, dri: 70, build: 1, height: 1 }, HEAVY = { pac: 58, dri: 55, build: 1.07, height: 1.06 };
const FAST_BIG = { pac: 90, dri: 70, build: 1.07, height: 1.05 };

// v117: antes pedía 1,75 s ± 0,08, que era clavar la física vieja (0 → 5 m/s en 0,35 s, punta en 0,6 s: ningún ser humano).
// Con la curva de arranque nueva un jugador medio tarda ~1,9 s, lo que da un futbolista de verdad desde parado (1,7-2,1 s).
test('v117: el jugador medio hace 10 m y 30 m en tiempos de futbolista de verdad', () => {
  const m = sprint(MID);
  assert.ok(m[10] > 1.75 && m[10] < 2.05, `10 m en ${m[10].toFixed(2)} s`);
  assert.ok(m[30] > 4.3 && m[30] < 5, `30 m en ${m[30].toFixed(2)} s`);
});

test('v113: arrancar depende del físico, no sólo de la velocidad punta', () => {
  const l = sprint(LIGHT), h = sprint(HEAVY), fb = sprint(FAST_BIG);
  assert.ok(h[5] - l[5] > 0.2, `5 m: ligero ${l[5].toFixed(2)} s, pesado ${h[5].toFixed(2)} s`);
  // mismo pac 90: el grande sale peor en los primeros metros pero llega casi igual a los 30
  assert.ok(fb[5] - l[5] > 0.06, `5 m: ${l[5].toFixed(2)} vs ${fb[5].toFixed(2)}`);
  assert.ok(fb[30] - l[30] < fb[5] - l[5] + 0.08, 'en 30 m la diferencia no crece');
  assert.ok(accelFactor(LIGHT) > 1.1 && accelFactor(HEAVY) < 0.9);
});

test('v113: cansado arranca peor (más que sólo perder punta)', () => {
  const f = sprint(MID, 1), t = sprint(MID, 0.3);
  assert.ok(t[5] - f[5] > 0.08, `5 m fresco ${f[5].toFixed(2)} s, cansado ${t[5].toFixed(2)} s`);
  assert.ok(accelScale(MID, 0.3, 0) < accelScale(MID, 1, 0) * 0.85);
});

test('v113: se acelera más en los primeros pasos que cerca de la punta', () => {
  assert.ok(accelCurve(0, 7) > 2 * accelCurve(6.5, 7));
  assert.ok(accelCurve(9, 7) > 0, 'nunca se queda sin aceleración');
});

// v117: el tuyo ya no acelera 1,5 veces más que el resto: la misma física para todos (ni más ni menos).
test('v117: el jugador que manejas corre con la misma física que la IA', () => {
  const u = sprint(MID, 1, true), ai = sprint(MID);
  for (const m of [5, 10, 30]) assert.ok(Math.abs(u[m] - ai[m]) < 0.02, `${m} m: tuyo ${u[m].toFixed(2)} s, IA ${ai[m].toFixed(2)} s`);
  assert.ok(u[5] < 1.3, `5 m desde parado en ${u[5].toFixed(2)} s`);
});

test('v113: en un choque el ligero sale más despedido y se conserva el impulso', () => {
  const ma = massOf(HEAVY), mb = massOf(LIGHT);
  assert.ok(ma > mb);
  const { da, db } = bumpImpulse(ma, mb, 6);
  assert.ok(db > da, 'el ligero cambia más de velocidad');
  assert.ok(Math.abs(ma * da - mb * db) < 1e-9, 'impulso igual y opuesto');
  assert.deepEqual(bumpImpulse(1, 1, -2), { da: 0, db: 0 }, 'si se alejan no hay choque');
  assert.equal(bumpEffect(2.5), 'none'); assert.equal(bumpEffect(3.6), 'balance'); assert.equal(bumpEffect(5), 'stagger');
});

test('v113: balón dividido: gana más quien llega lanzado y con más cuerpo, pero no siempre', () => {
  let wins = 0, blocks = 0;
  for (let i = 0; i < 2000; i++) {
    const r1 = (i * 0.618) % 1, r2 = (i * 0.414 + 0.3) % 1, r3 = (i * 0.732 + 0.1) % 1;
    const a = looseScore({ mass: massOf(HEAVY), approach: 6, skill: 75, dist: 0.5, r: r1 });
    const b = looseScore({ mass: massOf(LIGHT), approach: 2, skill: 75, dist: 0.5, r: r2 });
    const out = looseOutcome(a, b, r3); if (out === 'a') wins++; else if (out === 'block') blocks++;
  }
  assert.ok(wins / 2000 > 0.55 && wins / 2000 < 0.95, `gana el lanzado y fuerte ${(wins / 20).toFixed(0)} %`);
  assert.ok(blocks > 0, 'a veces chocan');
  const near = looseScore({ dist: 0.2, r: 0.5 }), far = looseScore({ dist: 0.9, r: 0.5 });
  assert.ok(near > far, 'el que está más cerca tiene ventaja');
});
