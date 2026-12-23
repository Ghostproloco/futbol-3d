import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILL_ACT, POKES, lut, rel, arrival, actFor, saveFor, trapFor } from '../js/acts.js';
const all = () => true, P = (o = {}) => ({ x: 0, z: 0, face: 0, vx: 0, vz: 0, role: 'MF', ...o });

test('tabla de tiempos: sube sin retroceder y respeta los extremos', () => {
  for (const [n, A] of Object.entries(SKILL_ACT)) { let last = -1; for (let k = 0; k <= 1.001; k += 0.02) { const t = lut(A.T, k); assert.ok(t >= last, `${n} retrocede en ${k}`); last = t; } assert.equal(lut(A.T, 5), A.T.at(-1)[1]); }
});
test('regate a un lado y a otro: usa el espejo y cambia el pie', () => {
  const a = actFor(P({ skillT: 0.2, skillDur: 0.5, skillType: 'croq', skillDir: 1 }), null, {}, 1 / 60, all), b = actFor(P({ skillT: 0.2, skillDur: 0.5, skillType: 'croq', skillDir: -1 }), null, {}, 1 / 60, all);
  assert.equal(a.name, 'croq'); assert.equal(b.name, 'croq_m'); assert.equal(a.time, b.time); if (a.ball) assert.equal(a.ball.foot, 1 - b.ball.foot);
});
test('la ruleta da la vuelta entera', () => { const f = k => actFor(P({ skillT: 0.6 * (1 - k), skillDur: 0.6, skillType: 'roulette', skillDir: 1 }), null, {}, 1 / 60, all).turn; assert.ok(Math.abs(f(0.0001)) < 0.01); assert.ok(Math.abs(f(0.9999) - Math.PI * 2) < 0.01); });
test('sin la captura no inventa: devuelve null y el juego usa el gesto antiguo', () => { assert.equal(actFor(P({ skillT: 0.2, skillDur: 0.5, skillType: 'croq' }), null, {}, 1 / 60, () => false), null); assert.equal(actFor(P({ skillT: 0.2, skillDur: 0.5, skillType: 'rainbow' }), null, {}, 1 / 60, all), null); });
test('robo: el pie elegido es el del lado del balón y el gesto termina', () => {
  const st = {}, p = P({ pokeT: 0.3 }), b = { x: 0.7, z: 0.5 }; let g = actFor(p, b, st, 1 / 60, all); assert.ok(g && g.ball.foot === 1, 'balón a la derecha, pie derecho'); p.pokeT = 0; for (let i = 0; i < 60; i++) g = actFor(p, b, st, 1 / 60, all); assert.equal(g, null);
  assert.ok(POKES.every(q => q.c > 0.1 && q.c < 0.6));
});
test('relación y llegada del balón', () => {
  const r = rel(P(), { x: 1, z: 0.5 }); assert.ok(Math.abs(r.f - 1) < 1e-9 && Math.abs(r.l - 0.5) < 1e-9);
  assert.equal(arrival(P(), { x: 5, z: 0, vx: 3, vz: 0, owner: null }), null, 'se aleja'); assert.ok(Math.abs(arrival(P(), { x: 5.45, z: 0, vx: -10, vz: 0 }) - 0.5) < 0.01); assert.equal(arrival(P(), { x: 3, z: 0, vx: -10, vz: 0, owner: {} }), null);
});
test('el pie sale a buscar el pase raso antes de que llegue, y sólo si va para él', () => {
  const p = P(), st = {}, b = { x: 2, z: 0.2, y: 0.11, vx: -10, vz: 0, owner: null, target: p }; const g = trapFor(p, b, st, 1 / 60); assert.ok(g && g.w > 0 && g.foot === 1); assert.equal(trapFor(p, { ...b, target: P() }, {}, 1 / 60), null);
});
test('parada alta cercana con captura; el portero no se queda en el suelo', () => {
  const p = P({ role: 'GK', diveT: 0.6, diveDir: 1, dive: { kind: 'dive', height: 'high', travel: 0.6, t: 0.3 } }), st = {}; let g = saveFor(p, st, 1 / 60, all); assert.equal(g.name, 'gkHigh_m'); let n = 0; while (g && n < 400) { p.diveT = Math.max(0, p.diveT - 1 / 60); g = saveFor(p, st, 1 / 60, all); n++; } assert.ok(n < 200, `termina en ${n} fotogramas`);
});
