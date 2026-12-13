// Diccionario de inglés: las marcas {x} de cada traducción existen en el original y nada queda vacío.
import test from 'node:test';
import assert from 'node:assert/strict';
import EN from '../js/lang/en.js';
import { t, tx, LANG } from '../js/i18n.js';

test('en.js: traducciones no vacías y marcas coherentes', () => {
  const keys = Object.keys(EN);
  assert.ok(keys.length > 1000, 'diccionario demasiado pequeño: ' + keys.length);
  for (const [es, en] of Object.entries(EN)) {
    assert.equal(typeof en, 'string', es);
    assert.ok(en.trim().length > 0, 'traducción vacía: ' + es);
    const src = new Set([...es.matchAll(/\{(\w+)\}/g)].map(m => m[1]));
    for (const m of en.matchAll(/\{(\w+)\}/g)) assert.ok(src.has(m[1]), `marca {${m[1]}} que no está en el original: ${es}`);
  }
});

test('en Node el juego sigue en español (las pruebas del motor no cambian)', () => {
  assert.equal(LANG, 'es');
  assert.equal(t('Jugar'), 'Jugar');
  assert.equal(tx('¡GOLAZO!'), '¡GOLAZO!');
  assert.equal(t('Copia del {f}', { f: '1/2' }), 'Copia del 1/2');
});
