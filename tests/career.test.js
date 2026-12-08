import { test } from 'node:test';
import assert from 'node:assert/strict';
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const { Career, valueOf } = await import('../js/career.js');
const { CLUBS } = await import('../js/data.js');

test('una temporada: 7 de liga + copa intercalada, resumen y evolución', () => {
  const s = Career.start(5);
  assert.equal(s.squad.length, 18);
  assert.ok(s.obj && s.obj.text);
  let n = 0, cups = 0, sum = null;
  while (Career.next() && n < 20) {
    const nx = Career.next(); if (nx.cup) cups++;
    const r = Career.result(2, 0, null, [s.squad[9].id, s.squad[9].id], s.squad.slice(0, 11).map(p => p.id));
    if (r.summary) sum = r.summary;
    n++;
  }
  assert.equal(n, 10);                 // ganándolo todo: 7 de liga + 3 de copa
  assert.equal(cups, 3);
  assert.ok(sum && sum.cupWon && sum.pos === 1 && sum.ok);
  assert.equal(Career.state.squad[9].goals, 20);
  const age0 = Career.state.squad.map(p => p.age);
  assert.ok(Career.state.over);
  Career.nextSeason();
  assert.equal(Career.state.season, 2);
  assert.equal(Career.state.squad[9].goals, 0);
  assert.ok(Career.state.squad.every((p, i) => p.age === age0[i] || p.age === 17));
});
test('perdiendo en copa la temporada sigue con la liga; despido si la confianza llega a 0', () => {
  Career.start(30);
  let n = 0; while (Career.next() && !Career.state.fired && n < 20) { Career.result(0, 4); n++; }
  assert.ok(Career.state.fired || Career.state.over);
  assert.ok(Career.state.fired, 'perdiendo todo te despiden');
});
test('fichajes: precio, venta del que sale y porteros sólo por porteros', () => {
  const s = Career.start(12); s.budget = 500;
  const m = Career.market(); assert.ok(m.length > 0);
  const fw = m.find(p => p.role !== 'GK');
  assert.equal(Career.sign(fw.id, s.squad[0].id).ok, false);           // no por el portero
  const out = s.squad.find(p => p.role !== 'GK' && p.role === fw.role) || s.squad[9];
  const r = Career.sign(fw.id, out.id);
  assert.ok(r.ok, r.why);
  assert.ok(Career.state.squad.some(p => p.id === fw.id));
  assert.ok(!Career.state.market.includes(fw.id));
  assert.ok(valueOf({ ovr: 90, age: 22 }) > valueOf({ ovr: 75, age: 32 }));
});
