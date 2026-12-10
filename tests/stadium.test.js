import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateStadium, buyUpgrade, stadiumIncome, upgradeCost, STADIUM_MAX, capacity } from '../js/stadium.js';

test('partidas antiguas reciben un estadio a nivel 0 sin perder monedas', () => {
  const s = migrateStadium({ coins: 500 });
  assert.deepEqual(s.stadium, { stands: 0, shop: 0, pitch: 0, lights: 0, roof: 0, screen: 0, vip: 0, museum: 0 });
  assert.equal(s.coins, 500);
  assert.equal(migrateStadium({ stadium: { stands: 99, shop: -2, pitch: 'x' } }).stadium.stands, STADIUM_MAX);
});
test('mejorar cuesta monedas, sube un nivel y no pasa del máximo', () => {
  const s = migrateStadium({ coins: 1e6 });
  const r = buyUpgrade(s, 'stands');
  assert.equal(r.lv, 1); assert.equal(s.coins, 1e6 - upgradeCost('stands', 0));
  for (let i = 0; i < 10; i++) buyUpgrade(s, 'stands');
  assert.equal(s.stadium.stands, STADIUM_MAX);
  assert.equal(buyUpgrade(s, 'stands'), null);
  assert.equal(buyUpgrade(s, 'nada'), null);
});
test('sin monedas no se mejora', () => {
  const s = migrateStadium({ coins: 10 });
  assert.equal(buyUpgrade(s, 'shop'), null); assert.equal(s.coins, 10);
});
test('un estadio mejor da más dinero y ganar llena más', () => {
  const a = migrateStadium({}).stadium, b = { stands: 3, shop: 2, pitch: 1, lights: 1 };
  assert.ok(stadiumIncome(b, 1, 0).total > stadiumIncome(a, 1, 0).total);
  assert.ok(stadiumIncome(b, 2, 0).total > stadiumIncome(b, 0, 2).total);
  assert.ok(stadiumIncome(b).fans <= capacity(b));
});

test('v52: el techo y los palcos necesitan el segundo anillo de grada', () => {
  const s = migrateStadium({ coins: 1e6 });
  assert.equal(buyUpgrade(s, 'roof'), null);
  s.stadium.stands = 2; assert.ok(buyUpgrade(s, 'roof')); assert.equal(s.stadium.roof, 1);
  const a = migrateStadium({}).stadium, b = { ...a, vip: 3, museum: 2 };
  assert.ok(stadiumIncome(b, 0, 1).total > stadiumIncome(a, 0, 1).total);
});
