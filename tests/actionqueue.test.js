// Cola de acciones (js/actionqueue.js) y respuesta del joystick (js/stick.js): módulos puros.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ActionQueue, TTL, FOLLOW_TTL, receiveTtl, staleReason } from '../js/actionqueue.js';
import { Stick, response, cleanJoy, JOY_DEFAULTS, MODES, SENS, DEAD, deadZone, fullTravel, NOISE, SCHEMES } from '../js/stick.js';
import { guideFor } from '../js/gesture-guide.js';

const A = { name: 'A' }, B = { name: 'B' };
const mk = () => { const drops = []; const q = new ActionQueue((it, why) => drops.push(it.kind + ':' + why)); return { q, drops }; };

test('sale en cuanto es legal y una sola vez', () => {
  const { q, drops } = mk(); q.push({ kind: 'pass', who: A, t: 1, ctx: 'attacking', run: 7 });
  assert.equal(q.take({ t: 1.1, who: A, ctx: 'attacking' }, () => false), null);
  const it = q.take({ t: 1.2, who: A, ctx: 'attacking' }, () => true);
  assert.equal(it.kind, 'pass'); assert.equal(it.run, 7);
  assert.equal(q.take({ t: 1.21, who: A, ctx: 'attacking' }, () => true), null); assert.equal(q.size, 0); assert.deepEqual(drops, []);
});
test('caduca según el tipo (0,35-0,6 s) aunque entonces ya se pudiera', () => {
  for (const [kind, ttl] of Object.entries(TTL)) {
    assert.ok(ttl >= 0.35 && ttl <= 0.6, kind);
    const { q, drops } = mk(), ctx = kind === 'tackle' ? 'defending' : 'attacking'; q.push({ kind, who: A, t: 2, ctx });
    assert.equal(q.take({ t: 2 + ttl + 0.02, who: A, ctx }, () => true), null); assert.deepEqual(drops, [kind + ':expired']);
    q.push({ kind, who: A, t: 2, ctx }); assert.equal(q.take({ t: 2 + ttl, who: A, ctx }, () => true).kind, kind);
  }
});
test('se tira si cambia la situación: un tiro no se vuelve entrada ni una entrada, tiro', () => {
  const { q, drops } = mk();
  q.push({ kind: 'shot', who: A, t: 0 }); assert.equal(q.take({ t: 0.1, who: A, ctx: 'defending' }, () => true), null);
  q.push({ kind: 'tackle', who: A, t: 0, ctx: 'defending' }); assert.equal(q.take({ t: 0.1, who: A, ctx: 'attacking' }, () => true), null);
  q.push({ kind: 'pass', who: A, t: 0 }); assert.equal(q.take({ t: 0.1, who: A, ctx: 'mate' }, () => true), null);
  assert.deepEqual(drops, ['shot:context', 'tackle:context', 'pass:context']);
});
test('se tira si cambia el jugador, salvo lo pedido para el receptor (follow)', () => {
  const { q, drops } = mk();
  q.push({ kind: 'pass', who: A, t: 0 }); assert.equal(q.take({ t: 0.1, who: B, ctx: 'receiving' }, () => true), null); assert.deepEqual(drops, ['pass:player']);
  q.push({ kind: 'shot', who: A, t: 0, follow: true }); assert.equal(q.find('shot').ttl, FOLLOW_TTL);
  assert.equal(q.take({ t: 0.1, who: B, ctx: 'receiving' }, () => true).kind, 'shot');
  assert.equal(staleReason({ kind: 'shot', who: A, t: 0, ttl: 1, follow: true }, { t: 0.1, who: B, ctx: 'attacking' }), 'player');
});
test('pulsar dos veces no la repite: manda la última; la entrada va aparte', () => {
  const { q, drops } = mk();
  q.push({ kind: 'skill', who: A, t: 0 }); q.push({ kind: 'pass', who: A, t: 0.1 }); q.push({ kind: 'pass', who: A, t: 0.2 });
  assert.equal(q.size, 1); assert.equal(q.kind, 'pass'); assert.deepEqual(drops, ['skill:replaced', 'pass:replaced']);
  let n = 0; for (let t = 0.2; t < 1; t += 1 / 60) if (q.take({ t, who: A, ctx: 'attacking' }, () => true)) n++; assert.equal(n, 1);
  q.push({ kind: 'tackle', who: A, t: 0, ctx: 'defending' }); q.push({ kind: 'shot', who: A, t: 0 }); assert.equal(q.size, 2);
  q.clear('ball'); assert.equal(q.kind, 'tackle'); q.clear(); assert.equal(q.size, 0);
});
test('con el balón en camino aguanta hasta que llega, con tope', () => {
  assert.equal(receiveTtl(0), 0.6); assert.ok(Math.abs(receiveTtl(0.6) - 0.95) < 1e-9); assert.equal(receiveTtl(5), 1.2); assert.equal(receiveTtl(NaN), 0.6);
});

const G = { cx: 86, cy: 308, r: 60, max: 50, W: 844, H: 390 };
const mags = cfg => { const s = new Stick(cfg); s.down(G.cx, G.cy, G); const out = []; for (let d = 1; d <= 60; d++) { s.move(G.cx + d, G.cy); out.push(Math.hypot(s.x, s.y)); } return out; };
test('opciones guardadas: lo desconocido vuelve al valor por defecto', () => {
  assert.deepEqual(cleanJoy(null), JOY_DEFAULTS); assert.deepEqual(cleanJoy('x'), JOY_DEFAULTS);
  assert.deepEqual(cleanJoy({ mode: 'raro', sens: 'alta', dead: 3, rim: 1 }), { ...JOY_DEFAULTS, sens: 'alta' });
});
test('respuesta: siempre crece, cero en la zona muerta y tope al alcance en todas las combinaciones', () => {
  for (const mode of MODES) for (const sens of SENS) for (const dead of DEAD) {
    const m = mags({ mode, sens, dead }); for (let i = 1; i < m.length; i++) assert.ok(m[i] >= m[i - 1] - 1e-9);
    assert.equal(m[0], 0); assert.equal(m[59], 1); assert.ok(m.filter(v => v > 0 && v < 0.12).length === 0, 'sin tramo muerto escondido (el juego ignora < 0,1)');
  }
  assert.ok(deadZone({ dead: 'pequena' }) < deadZone({ dead: 'media' }) && deadZone({ dead: 'media' }) < deadZone({ dead: 'grande' }));
  assert.ok(fullTravel({ sens: 'alta' }) < fullTravel({ sens: 'media' }) && fullTravel({ sens: 'media' }) < fullTravel({ sens: 'baja' }));
});
test('andar, trotar y correr son zonas cómodas (≥ 5 px de pulgar cada una)', () => {
  const m = mags(JOY_DEFAULTS), px = (a, b) => m.filter(v => v >= a && v <= b).length;
  assert.ok(px(0.28, 0.42) >= 5, 'andar ' + px(0.28, 0.42)); assert.ok(px(0.55, 0.70) >= 5, 'trotar ' + px(0.55, 0.70)); assert.ok(px(1, 1) >= 5, 'correr ' + px(1, 1));
});
test('temblor de ±1 px: ni la dirección ni la velocidad bailan; un giro de verdad pasa entero', () => {
  const s = new Stick(); s.down(G.cx, G.cy, G); s.move(G.cx + 30, G.cy); let lo = 9, hi = -9;
  for (let i = 0; i < 100; i++) { s.move(G.cx + 30 - NOISE / 2 + 0.7 * Math.sin(i * 2.1), G.cy + 0.7 * Math.cos(i * 1.3)); const a = Math.atan2(s.y, s.x) * 57.3; lo = Math.min(lo, a); hi = Math.max(hi, a); }
  assert.ok(hi - lo < 1.5, 'grados ' + (hi - lo)); s.move(G.cx, G.cy - 45); assert.ok(s.y < -0.99 && Math.abs(s.x) < 0.05);
});
test('fijo: no se mueve y no acepta toques lejos; flotante va bajo el pulgar; dinámico siempre nace en cero', () => {
  let s = new Stick({ mode: 'fijo' }); assert.equal(s.down(G.cx + 150, G.cy - 60, G), false); assert.equal(s.active, false);
  assert.equal(s.down(G.cx + 20, G.cy, G), true); s.move(G.cx + 200, G.cy); assert.equal(s.ox, G.cx); assert.equal(s.x, 1);
  s = new Stick({ mode: 'flotante' }); s.down(G.cx + 150, G.cy - 60, G); assert.equal(s.ox, G.cx + 150); assert.equal(Math.hypot(s.x, s.y), 0); s.move(G.cx + 400, G.cy - 60); assert.equal(s.x, 1); assert.ok(s.ox > G.cx + 290, 'le sigue');
  s = new Stick({ mode: 'dinamico' }); s.down(G.cx + 10, G.cy, G); assert.equal(Math.hypot(s.x, s.y), 0); assert.equal(s.ox, G.cx + 10);
});
test('pegado al borde de la pantalla también se llega a tope hacia fuera', () => {
  const s = new Stick({ mode: 'dinamico' }); s.down(26, 200, G); s.move(2, 200); assert.equal(Math.round(Math.hypot(s.x, s.y) * 100), 100);
});
test('esprintar por el borde: sólo si está activado, con histéresis', () => {
  let s = new Stick(); s.down(G.cx, G.cy, G); s.move(G.cx + 75, G.cy); assert.equal(s.sprint, false);
  s = new Stick({ rim: true, mode: 'fijo' }); s.down(G.cx, G.cy, G); s.move(G.cx + 55, G.cy); assert.equal(s.sprint, false); s.move(G.cx + 70, G.cy); assert.equal(s.sprint, true);
  s.move(G.cx + 60, G.cy); assert.equal(s.sprint, true); s.move(G.cx + 50, G.cy); assert.equal(s.sprint, false); s.move(G.cx + 70, G.cy); s.up(); assert.equal(s.sprint, false); assert.equal(s.x, 0);
});

test('esquema de botones: quien ya jugaba sigue con los gestos; clásico no enseña flechas', () => {
  assert.deepEqual(SCHEMES, ['clasico', 'avanzado']);
  assert.equal(cleanJoy({ mode: 'fijo' }).scheme, 'avanzado'); assert.equal(cleanJoy({ scheme: 'clasico' }).scheme, 'clasico'); assert.equal(cleanJoy({ scheme: 'x' }).scheme, 'avanzado');
  for (const id of ['b-shoot', 'b-pass', 'b-long', 'b-sprint']) {
    assert.ok(guideFor(id, { attacking: true, classic: false }).options.length > 0, id);
    const g = guideFor(id, { attacking: true, classic: true }); assert.equal(g.options.length, 0, id); assert.ok(g.hint && !/desliza/i.test(g.hint), id);
  }
  assert.equal(guideFor('b-shoot', { attacking: false, classic: true }).title, 'ENTRADA');
});
test('con el balón suelto entre dos toques la acción espera a recuperarlo y se tira si lo coge otro', () => {
  const { q, drops } = mk(); q.push({ kind: 'shot', who: A, t: 0, ctx: 'loose', ttl: receiveTtl(0.3) }); let n = 0;
  const ready = () => true, env = ctx => ({ t: 0.4, who: A, ctx });
  assert.equal(staleReason(q.find('shot'), env('loose')), null); if (q.take(env('attacking'), ready)) n++; if (q.take(env('attacking'), ready)) n++; assert.equal(n, 1);
  q.push({ kind: 'shot', who: A, t: 0, ctx: 'loose', ttl: receiveTtl(0.3) }); assert.equal(q.take(env('defending'), ready), null); assert.deepEqual(drops, ['shot:context']);
});
