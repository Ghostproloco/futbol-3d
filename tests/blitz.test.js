// v111: Reto Relámpago (js/blitz.js): jugadas del día, puntos, estrellas y récords
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const B = await import('../js/blitz.js');

test('las 5 jugadas del día son distintas, de ataque con portero y las mismas para la misma fecha', () => {
  const a = B.dayRounds('2026-12-14'), b = B.dayRounds('2026-12-14'), c = B.dayRounds('2026-12-15');
  assert.equal(a.length, B.ROUNDS);
  assert.deepEqual(a.map(r => r.id), b.map(r => r.id));
  assert.equal(new Set(a.map(r => r.id)).size, B.ROUNDS);
  assert.notDeepEqual(a.map(r => r.id), c.map(r => r.id));
  for (const r of B.POOL) { assert.equal(r.goal, 'gol'); assert.ok(r.gk, r.id); assert.ok(r.a.length >= 1 && r.name && r.hint, r.id); }
});

test('puntos: base, rapidez, pases, bonus y racha (máximo ×2)', () => {
  const slow = B.goalPoints({ t: B.ROUND_T, passes: 0, dist: 8 });
  assert.equal(slow.pts, 1000); assert.deepEqual(slow.tags, []);
  const g = B.goalPoints({ t: 4, passes: 6, dist: 25, skill: true, perfect: true, streak: 1 });
  assert.equal(g.base, 1000 + 400 + 600 + 400 + 250 + 300);
  assert.equal(g.mult, 1.25); assert.equal(g.pts, Math.round(g.base * 1.25));
  assert.equal(B.goalPoints({ t: 10, streak: 9 }).mult, 2);
  assert.ok(B.goalPoints({ t: 10, header: true, dist: 30 }).tags.some(t => t[0] === 'De cabeza'));
  assert.ok(!B.goalPoints({ t: 10, header: true, dist: 30 }).tags.some(t => t[0] === 'Desde lejos'));
});

test('estrellas y récords: récord del día, total, racha de días y monedas sólo la primera partida', () => {
  assert.deepEqual([0, 900, 4000, 7999, 8000].map(B.stars), [0, 1, 2, 2, 3]);
  store.clear();
  let r = B.record(0, '2026-12-12'); assert.deepEqual([r.dayBest, r.best, r.newBest], [0, 0, false]);   // primera partida sin goles
  store.clear();
  r = B.record(3000, '2026-12-13');
  assert.deepEqual([r.newDay, r.newBest, r.firstToday, r.streakDays], [true, true, true, 1]);
  r = B.record(2000, '2026-12-13'); assert.deepEqual([r.newDay, r.newBest, r.firstToday, r.dayBest], [false, false, false, 3000]);
  r = B.record(2500, '2026-12-14'); assert.deepEqual([r.newDay, r.newBest, r.firstToday, r.streakDays, r.dayBest, r.best], [true, false, true, 2, 2500, 3000]);
  r = B.record(100, '2026-12-16'); assert.equal(r.streakDays, 1);
  assert.equal(B.coinsFor(3, true), 300); assert.equal(B.coinsFor(3, false), 0);
});
