import test from 'node:test';
import assert from 'node:assert/strict';
import { TOTW_LIST, TOTW_IDS, TOTW_BY_ID, TOTW_WEEK, TOTW_PACK, TOTW_ALL } from '../js/totw-data.js';
import { isSpecialCardId, SPECIAL_CARD_COUNT, SPECIAL_CARDS } from '../js/special-cards.js';

const KINDS = new Set(['win', 'goals', 'cleanwin', 'big', 'g3', 'headers', 'passes', 'shots', 'tackles', 'comeback', 'brace']);
const POS = new Set(['POR', 'LI', 'DFC', 'LD', 'MI', 'MC', 'MD', 'DC']);

test('Equipo de la Semana: once jugadores con ids únicos fuera de las plantillas', () => {
  assert.equal(TOTW_LIST.length, 11);
  assert.equal(new Set(TOTW_IDS).size, TOTW_IDS.length);
  for (const e of TOTW_LIST) {
    assert.ok(e.id >= 991000 && e.id < 992000, 'id reservado para EDLS');
    assert.ok(!Object.hasOwn(SPECIAL_CARDS, e.id));
    assert.equal(TOTW_BY_ID[e.id], e);
    assert.ok(POS.has(e.pos), e.pos);
    assert.ok(KINDS.has(e.k), e.k);
    assert.ok(Number.isInteger(e.n) && e.n > 0);
    assert.ok(e.ovr >= 75 && e.ovr <= 99);
    assert.ok(e.fact && e.txt);
    assert.ok(e.base || (e.name && e.own && e.own.historicalClub), 'base real o ficha propia');
  }
  assert.equal(TOTW_LIST.filter(e => e.pos === 'POR').length, 1);
});

test('las cartas EDLS cuentan como cartas especiales válidas en las partidas guardadas', () => {
  for (const id of TOTW_IDS) assert.ok(isSpecialCardId(id));
  assert.equal(isSpecialCardId(991699), false);
  assert.equal(SPECIAL_CARD_COUNT, Object.keys(SPECIAL_CARDS).length + TOTW_IDS.length);
});

test('semana, sobre y premio final bien definidos', () => {
  assert.ok(TOTW_WEEK.round > 0 && TOTW_WEEK.label && TOTW_WEEK.dates);
  assert.ok(TOTW_PACK.gems > 0 && TOTW_PACK.dupCoins > 0);
  assert.ok(TOTW_ALL.coins > 0 && TOTW_ALL.gems > 0);
});
