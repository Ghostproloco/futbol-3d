import test from 'node:test';
import assert from 'node:assert/strict';
import { coachFor, coachBoost, HIREABLE, STYLES, hireable } from '../js/coaches.js';
import { CLUBS } from '../js/data.js';

test('cada club tiene siempre el mismo entrenador, con estilo y nota válidos', () => {
  for (let i = 0; i < CLUBS.length; i++) {
    const a = coachFor(i, CLUBS[i].rating), b = coachFor(i, CLUBS[i].rating);
    assert.deepEqual(a, b);
    assert.ok(STYLES[a.style]); assert.ok(a.rating >= 60 && a.rating <= 92); assert.match(a.name, /\S+ \S+/);
  }
  const styles = new Set(CLUBS.map((c, i) => coachFor(i, c.rating).style)); assert.equal(styles.size, Object.keys(STYLES).length);
});
test('la nota del entrenador da de -2 a +3 y los contratables suben de precio con la nota', () => {
  assert.equal(coachBoost(60), -2); assert.equal(coachBoost(75), 0); assert.equal(coachBoost(92), 3);
  for (let i = 1; i < HIREABLE.length; i++) assert.ok(HIREABLE[i].price > HIREABLE[i - 1].price && HIREABLE[i].rating > HIREABLE[i - 1].rating);
  assert.equal(hireable('nada').id, 'c1');
});
