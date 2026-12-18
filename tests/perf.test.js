// v116: panel de rendimiento (js/perf.js): percentiles, tirones, latencia y texto del informe
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPerf, pct, perfReport, PERF_CAP } from '../js/perf.js';

test('percentiles sobre una lista ordenada', () => {
  const a = Array.from({ length: 101 }, (_, i) => i);
  assert.equal(pct(a, 50), 50); assert.equal(pct(a, 95), 95); assert.equal(pct(a, 99), 99); assert.equal(pct([], 50), 0);
});

test('FPS medios, tirones y percentiles de fotogramas', () => {
  const p = createPerf();
  for (let i = 0; i < 590; i++) p.frame(16.7, 1, 3);
  for (let i = 0; i < 10; i++) p.frame(80, 2, 5);                 // 10 tirones
  const s = p.stats();
  assert.equal(s.frames, 600); assert.equal(s.jank, 10);
  assert.ok(s.fps > 50 && s.fps < 60, 'media ≈ 55 FPS: ' + s.fps);
  assert.equal(s.p50, 16.7); assert.equal(s.p99, 80); assert.equal(s.max, 80);
  assert.ok(s.simAvg >= 1 && s.simAvg <= 1.1);
});

test('ignora pausas largas y guarda sólo el último minuto', () => {
  const p = createPerf(100);
  p.frame(5000, 0, 0); p.frame(0, 0, 0); assert.equal(p.stats().frames, 0);
  for (let i = 0; i < 250; i++) p.frame(i < 150 ? 40 : 10, 0, 0);
  const s = p.stats(); assert.equal(s.frames, 100); assert.equal(s.p99, 10); assert.equal(s.totalFrames, 250);
  assert.equal(PERF_CAP, 3600);
});

test('latencia de entrada: del primer toque al siguiente fotograma dibujado', () => {
  const p = createPerf();
  p.input(100); p.input(105); p.presented(130);    // el segundo toque del mismo fotograma no cuenta aparte
  p.presented(200);                                // sin toque pendiente: nada
  p.input(300); p.presented(310);
  const s = p.stats(); assert.equal(s.latN, 2); assert.equal(s.latAvg, 20);
});

test('online: intervalos entre mensajes', () => {
  const p = createPerf(); p.netMsg(1000); p.netMsg(1050); p.netMsg(1150);
  const s = p.stats(); assert.equal(s.netN, 2); assert.equal(s.netAvg, 75); assert.equal(s.netMax, 100);
});

test('el informe separa lo medido de lo estimado y no inventa datos del dispositivo', () => {
  const p = createPerf(); for (let i = 0; i < 60; i++) p.frame(16.7, 1, 2);
  const t = perfReport(p.stats(), { version: 'v116', calls: 120, tris: 90000, textures: 30, res: '1280×590', pr: 1.5, quality: 'auto', cap: 'Máxima', players: 22, ua: 'Test', screen: '844×390', dpr: 3 });
  assert.match(t, /MEDIDO/); assert.match(t, /ESTIMADO/); assert.match(t, /120 llamadas/);
  assert.match(t, /no es el tiempo de la GPU/); assert.match(t, /temperatura, memoria exacta y uso de la GPU/);
  assert.match(t, /sin partido online/); assert.match(t, /sin toques registrados/);
});
