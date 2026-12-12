// Copia de la partida (Ajustes → Copia de mi partida): código de texto que se puede guardar y recuperar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeSave, decodeSave, checksum } from '../js/backup.js';

const CARDS = Array.from({ length: 20 }, (_, i) => 500 + (i < 10 ? i : 90 + i));   // clubes 5 y 6 (máx. 18 cartas por club)
const save = () => ({ gl_my: { coins: 12345, gems: 77, cards: CARDS.slice(), xi: CARDS.slice(0, 11), w: 3, d: 1, l: 2 }, gl_career: { season: 2, club: 5 }, gl_tut_done: '1' });

test('ida y vuelta comprimida conserva todo', async () => {
  const code = await encodeSave(save(), 1765500000000);
  assert.match(code, /^ER27Z-[A-Za-z0-9_-]+$/);
  const r = await decodeSave(code);
  assert.equal(r.t, 1765500000000);
  assert.equal(r.save.gl_my.coins, 12345);
  assert.equal(r.save.gl_my.cards.length, 20);
  assert.deepEqual(r.save.gl_career, { season: 2, club: 5 });
});
test('acepta espacios y saltos de línea al pegar', async () => {
  const code = await encodeSave(save());
  const r = await decodeSave('  ' + code.replace(/(.{40})/g, '$1\n ') + '\n');
  assert.equal(r.save.gl_my.coins, 12345);
});
test('código cortado o tocado: dañado', async () => {
  const code = await encodeSave(save());
  await assert.rejects(decodeSave(code.slice(0, -12)), /backup-damaged/);
  const json = 'ER27J-' + Buffer.from(JSON.stringify({ app: 'er27', v: 1, t: 1, h: checksum(JSON.stringify(save())), s: { ...save(), gl_my: { ...save().gl_my, coins: 9999999 } } })).toString('base64url');
  await assert.rejects(decodeSave(json), /backup-damaged/);
});
test('texto cualquiera: no es una copia', async () => {
  await assert.rejects(decodeSave('hola qué tal'), /backup-invalid/);
  await assert.rejects(decodeSave(''), /backup-invalid/);
  await assert.rejects(decodeSave('ER27J-' + Buffer.from('{"app":"otra"}').toString('base64url')), /backup-invalid/);
});
test('formato sin comprimir (navegadores viejos) también se lee', async () => {
  const s = save(), body = JSON.stringify(s);
  const code = 'ER27J-' + Buffer.from(JSON.stringify({ app: 'er27', v: 1, t: 5, h: checksum(body), s })).toString('base64url');
  const r = await decodeSave(code);
  assert.equal(r.save.gl_my.gems, 77);
});
