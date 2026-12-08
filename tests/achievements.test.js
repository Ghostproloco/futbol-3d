import { test } from 'node:test';
import assert from 'node:assert/strict';
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const { Ach, ACH } = await import('../js/achievements.js');
test('logros: se ganan una sola vez y según lo que pasó', () => {
  let g = Ach.check({ match: true, gf: 5, ga: 0, win: true, maxScorer: 3, diff: 2, weather: 'lluvia', wasBehind: false });
  assert.deepEqual(g.map(a => a.id).sort(), ['cero', 'dificil', 'gol', 'goleada', 'hat', 'lluvia'].sort());
  g = Ach.check({ match: true, gf: 5, ga: 0, win: true, maxScorer: 3, diff: 2, weather: 'lluvia' });
  assert.equal(g.length, 0);
  g = Ach.check({ match: true, gf: 2, ga: 2, win: true, pens: [4, 3], wasBehind: true, title: 'cup' });
  assert.deepEqual(g.map(a => a.id).sort(), ['copa', 'pens', 'remontada']);
  for (let i = 0; i < 7; i++) Ach.check({ match: true, gf: 0, ga: 1 });
  assert.ok(Ach.list().find(a => a.id === 'p10').done);
  assert.equal(Ach.played, 10);
  assert.equal(new Set(ACH.map(a => a.id)).size, ACH.length);
});
