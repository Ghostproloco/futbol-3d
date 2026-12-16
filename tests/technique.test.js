import test from 'node:test';
import assert from 'node:assert/strict';
import { hashStr, footProfile, weakFootPenalty, chooseFoot, touchSeverity, longTouchChance } from '../js/technique.js';
import { controlCapacity } from '../js/contact.js';
import { CLUBS, squad } from '../js/data.js';

test('v112: the same player always has the same foot, about a quarter are left-footed', () => {
  assert.equal(hashStr('Ana'), hashStr('Ana'));
  const a = footProfile({ name: 'Ana Ruiz', dri: 80, sho: 78 }), b = footProfile({ name: 'Ana Ruiz', dri: 80, sho: 78 });
  assert.deepEqual(a, b);
  const all = CLUBS.flatMap((c, i) => squad(i));
  assert.ok(all.length > 500, 'hay plantillas para medir');
  const left = all.filter(p => footProfile(p).foot === 'L').length / all.length;
  assert.ok(left > 0.17 && left < 0.31, 'zurdos ' + left.toFixed(2));
  const wf = all.map(p => footProfile(p).wf);
  assert.ok(wf.every(w => w >= 1 && w <= 5));
  const five = wf.filter(w => w === 5).length / wf.length, one = wf.filter(w => w === 1).length / wf.length;
  assert.ok(five < 0.12 && one < 0.2, `5★ ${five.toFixed(2)} 1★ ${one.toFixed(2)}`);
  assert.deepEqual(footProfile({ name: 'X', foot: 'L', wf: 4 }), { foot: 'L', wf: 4 });
});
test('v112: the weak foot costs accuracy and power; an ambidextrous player pays nothing', () => {
  assert.deepEqual(weakFootPenalty(5), { spread: 1, power: 1, pass: 1, control: 0 });
  const bad = weakFootPenalty(1);
  assert.ok(bad.spread > 1.4 && bad.power < 0.9 && bad.pass > 1.5 && bad.control > 2);
});
test('v112: with time a player uses the strong foot; rushed, the foot on the side of the ball', () => {
  assert.equal(chooseFoot({ foot: 'R', wf: 2, lateral: -0.2, rushed: false }), 1);
  assert.equal(chooseFoot({ foot: 'L', wf: 2, lateral: 0.2, rushed: false }), 0);
  assert.equal(chooseFoot({ foot: 'R', wf: 2, lateral: -0.2, rushed: true }), 0);
  assert.equal(chooseFoot({ foot: 'R', wf: 2, lateral: -0.05, rushed: true }), 1, 'balón casi centrado: pie bueno');
  assert.equal(chooseFoot({ foot: 'R', wf: 4, lateral: -0.25, rushed: false }), 0, 'buen pie malo: el natural');
});
test('v112: first touch gets harder on the weak foot, with a bouncing ball and while sprinting', () => {
  const base = controlCapacity({ dri: 75, prepared: true });
  assert.ok(controlCapacity({ dri: 75, prepared: true, weak: weakFootPenalty(1).control }) < base - 2.5);
  assert.ok(controlCapacity({ dri: 75, prepared: true, bounce: true }) < base - 1.5);
  assert.ok(controlCapacity({ dri: 75, prepared: true, run: 8.5 }) < base - 0.9);
  assert.equal(controlCapacity({ dri: 75, prepared: true, run: 4 }), base, 'trotando no cambia');
  assert.equal(touchSeverity(0.5), 0); assert.equal(touchSeverity(0.25), 0);
  assert.ok(touchSeverity(0.1) > 0.5 && touchSeverity(0) === 1);
});
test('v112: long touches are rare for good dribblers, never when walking, more for poor dribblers under pressure', () => {
  assert.equal(longTouchChance({ dri: 60, speed: 3 }), 0);
  const good = longTouchChance({ dri: 88, speed: 8.5 }), poor = longTouchChance({ dri: 58, speed: 8.5 });
  assert.ok(good > 0 && good < 0.03, 'bueno ' + good);
  assert.ok(poor > good * 2.5, 'malo ' + poor);
  assert.ok(longTouchChance({ dri: 58, speed: 8.5, pressure: 1, sta: 0.4, turn: 1.2 }) <= 0.2);
  assert.ok(longTouchChance({ dri: 70, speed: 8.5, sta: 0.3 }) > longTouchChance({ dri: 70, speed: 8.5, sta: 1 }));
});
