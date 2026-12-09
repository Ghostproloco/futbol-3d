import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraFrame } from '../js/camera.js';
const frame = (bx, bz, ctrl = null, extra = {}) => cameraFrame({ state: 'play', mode: 'broadcast', portrait: false, ball: { x: bx, z: bz, vx: 0 }, ctrl, restart: null, showroom: false, t: 0, ...extra });
test('banda cercana: la cámara mira casi al balón (antes miraba 17 m por detrás y lo dejaba bajo los controles)', () => {
  for (const x of [-40, 0, 40]) { const f = frame(x, 31); assert.ok(f.look[2] > 31 - 2, 'look ' + f.look[2]); }
});
test('banda lejana: el balón queda cerca del centro de la imagen', () => {
  const f = frame(0, -31); assert.ok(Math.abs(f.look[2] - -31) < 4);
});
test('el encuadre es continuo: mover el balón 1 m no mueve la cámara más de 1 m', () => {
  for (let z = -33; z < 33; z += 1) {
    const a = frame(10, z), b = frame(10, z + 1);
    for (let i = 0; i < 3; i++) { assert.ok(Math.abs(a.pos[i] - b.pos[i]) <= 1, 'pos ' + z); assert.ok(Math.abs(a.look[i] - b.look[i]) <= 1.01, 'look ' + z); }
  }
});
test('el jugador controlado cercano tira del encuadre, el lejano no', () => {
  const solo = frame(0, 0), cerca = frame(0, 0, { x: 0, z: 10 }), lejos = frame(0, 0, { x: 0, z: 30 });
  assert.ok(cerca.look[2] > solo.look[2] + 1); assert.deepEqual(lejos, solo);
});
test('balón parado: encuadra lanzador y destinatario', () => {
  const f = frame(0, 0, null, { state: 'freeze', restart: { taker: { x: 40, z: 30 }, selection: { x: 30, z: 10 } } });
  assert.ok(f.look[0] > 30 && f.look[0] < 40 && f.look[2] > 10 && f.look[2] < 22, JSON.stringify(f.look));
});
test('cámara pro: queda detrás de la jugada según hacia dónde se ataca y mira hacia delante', () => {
  for (const d of [1, -1]) {
    const f = frame(10, 5, null, { mode: 'pro', attackDir: d });
    assert.ok((f.look[0] - f.pos[0]) * d > 10, JSON.stringify(f)); assert.ok(f.pos[1] < 15);
  }
});
