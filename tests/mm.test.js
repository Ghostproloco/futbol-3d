import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { readMM, searchMM, sampleMM, trajFeatures, conAt, NF, NB, FPS } from '../js/mm.js';
import { makeBody, stepMM, solve, mmSource, actSource } from '../js/bodydrive.js';
import { gunzipSync } from '../js/inflate.js';

const file = fs.readFileSync(new URL('../assets/players/mm.bin', import.meta.url));
const db = await readMM(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const walk = (secs, plan) => {          // jugador virtual: plan(t) -> velocidad pedida; devuelve lo que se ve
  const B = makeBody(), dt = 1 / 60, out = []; let x = 0, z = 0, vx = 0, vz = 0, face = 0;
  for (let i = 0; i < secs * 60; i++) { const [tx, tz] = plan(i * dt), dx = tx - vx, dz = tz - vz, d = Math.hypot(dx, dz), k = d > 7 * dt ? 7 * dt / d : 1; vx += dx * k; vz += dz * k; x += vx * dt; z += vz * dt;
    if (Math.hypot(vx, vz) > 0.5) face = Math.atan2(vz, vx); const c = Math.cos(face), s = Math.sin(face);
    stepMM(db, B, { vx, vz, tvx: tx, tvz: tz, face, aim: null, tags: { loco: 0 }, tagKey: 'free', far: false, touch: null }, dt);
    solve(B, db.off, mmSource(db, B), { x, z, yaw: face, sc: 1, vl: vx * s - vz * c, vf: vx * c + vz * s, latA: 0, fwdA: 0, ball: null, plant: null, near: true }, dt);
    out.push({ v: Math.hypot(vx, vz), cv: Math.hypot(db.raw[Math.floor(B.f) * NF + 24], db.raw[Math.floor(B.f) * NF + 26]), clip: db.clips[db.clipOf[Math.floor(B.f)]], jumps: B.jumps, q: Float32Array.from(B.O), on: B.foot.map(f => f.on), pos: B.foot.map(f => [f.x, f.z]) }); }
  return out; };

test('mm.bin se lee entero: cuaterniones unitarios y rasgos finitos', () => {
  assert.ok(db.clips.length > 100); assert.equal(db.head.bones.length, NB);
  for (const v of db.feat) assert.ok(Number.isFinite(v));
  for (let i = 0; i < db.quat.length; i += 4 * 97) { const n = Math.hypot(db.quat[i], db.quat[i + 1], db.quat[i + 2], db.quat[i + 3]) / 32000; assert.ok(Math.abs(n - 1) < 0.01, `cuaternión ${i}: ${n}`); }
});
test('cada captura tiene su espejo y las copias rápidas van más deprisa con las mismas posturas', () => {
  for (const c of db.head.clips) { assert.ok(db.byName[c.name] != null, c.name); assert.ok(db.byName[c.name + '_m'] != null, c.name + '_m'); }
  const a = db.clips[db.byName.run_fast_c], b = db.clips[db.byName['run_fast_c_x1.4']]; assert.equal(b.ps, a.ps);
  assert.ok(Math.abs(db.raw[(b.s + 5) * NF + 26] / db.raw[(a.s + 5) * NF + 26] - 1.4) < 0.01);
});
test('los ciclos cierran: la última postura es la primera', () => {
  for (const c of db.clips.filter(c => c.loop && c.r === 1)) { for (let b = 0; b < NB; b++) { let d = 0; for (let k = 0; k < 4; k++) d += db.quat[c.ps * 88 + b * 4 + k] * db.quat[(c.ps + c.n - 1) * 88 + b * 4 + k]; assert.ok(Math.abs(d) / 1.024e9 > 0.999, `${c.name} hueso ${b}`); } }
});
test('con el pie apoyado, la punta queda a ras de césped', () => {
  let bad = 0, n = 0; for (const c of db.clips) if (c.r === 1 && (c.tag === 'loco' || c.tag === 'cyc')) for (let i = 0; i < c.n; i++) { const f = c.ps + i; if (!db.con[f]) continue; let m = 9; for (let s = 0; s < 2; s++) if (db.con[f] >> s & 1) m = Math.min(m, db.feet[f * 12 + s * 6 + 4]); n++; if (m < -0.04 || m > 0.09) bad++; }
  assert.ok(bad / n < 0.03, `${bad} de ${n}`);
});
test('la búsqueda por cajas da lo mismo que mirar todos los fotogramas', () => {
  const q = new Float32Array(NF), scale = Float32Array.from({ length: NF }, (_, k) => { for (let f = 0; f < db.N; f++) if (Math.abs(db.raw[f * NF + k]) > 0.01) return db.feat[f * NF + k] / db.raw[f * NF + k]; return 1; });
  for (let t = 0; t < 60; t++) { const f0 = (t * 7919) % db.N; for (let k = 0; k < NF; k++) q[k] = db.raw[f0 * NF + k] * (1 + 0.2 * Math.sin(t + k)); const r = searchMM(db, q, { loco: 0, cyc: 0 }, -1, 0);
    let best = 1e9; for (const T of [db.byTag.loco, db.byTag.cyc]) for (let i = 0; i < T.n; i++) for (let f = T.a[i]; f < T.b[i]; f++) { let c = 0; for (let k = 0; k < NF; k++) { const d = q[k] * scale[k] - db.feat[f * NF + k]; c += d * d; } if (c < best) best = c; }
    assert.ok(Math.abs(best - r.cost) < 1e-2 * Math.max(1, best), `${best} / ${r.cost}`); }
});
test('elige captura acorde a la velocidad: parado, andar, trotar, correr, esprintar', () => {
  for (const v of [0, 1.5, 3.4, 5.5, 7.5]) { const o = walk(5, () => [v, 0]), e = o[o.length - 1], cv = e.cv; assert.ok(Math.abs(cv - v) < 0.35 * v + 0.35, `${v} m/s: ${e.clip.name} va a ${cv.toFixed(2)}`); }
});
test('corriendo recto no salta de una captura a otra ni pega tirones', () => {
  const o = walk(10, () => [5.5, 0]).slice(150); assert.ok(o[o.length - 1].jumps - o[0].jumps <= 8, `cambios ${o[o.length - 1].jumps - o[0].jumps}`);
  let m = 0; for (let i = 1; i < o.length; i++) for (let b = 0; b < 88; b += 4) { let d = 0; for (let k = 0; k < 4; k++) d += o[i].q[b + k] * o[i - 1].q[b + k]; m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(d))) * 57.3); } assert.ok(m < 35, `giro máximo ${m.toFixed(0)}º por fotograma`);
});
test('el pie apoyado se queda clavado mientras dura el apoyo', () => {
  const o = walk(6, () => [5, 0]).slice(90); let runs = 0; for (let s = 0; s < 2; s++) for (let i = 1; i < o.length; i++) if (o[i].on[s] && o[i - 1].on[s]) { runs++; assert.deepEqual(o[i].pos[s], o[i - 1].pos[s]); } assert.ok(runs > 60);
});
test('las acciones no se salen de su captura', () => {
  const Q = new Float32Array(88), P = new Float32Array(3); for (const n of ['step', 'croq', 'turn', 'drag', 'poke', 'chest', 'gkHigh']) for (const t of [-1, 0, 0.3, 99]) { const s = actSource(db, n, t, 1); s.sample(0, Q, P); for (const v of Q) assert.ok(Number.isFinite(v)); assert.ok(P[1] > 0.1 && P[1] < 1.6, `${n} ${t} cadera ${P[1]}`); }
});
// ---------- carga y coste (v117, rendimiento) ----------
const bytes = () => file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const same = (a, b) => { for (const k of ['quat', 'pel', 'root', 'con', 'clipOf', 'feat', 'raw', 'feet']) assert.deepEqual(a[k], b[k], k); assert.deepEqual(a.clips, b.clips); for (const t in a.byTag) for (const k of ['a', 'b', 'lo', 'hi', 'glo', 'ghi']) assert.deepEqual(a.byTag[t][k], b.byTag[t][k], t + k); };
test('preparada a trozos sale la misma base que de un tirón', async () => { same(await readMM(bytes(), 2), db); });
test('sin DecompressionStream (Safari antiguo) también se lee; un fichero roto o cortado da error y no una base a medias', async () => {
  assert.deepEqual(Buffer.from(gunzipSync(bytes())), zlib.gunzipSync(file));
  const D = globalThis.DecompressionStream; try { globalThis.DecompressionStream = undefined; same(await readMM(bytes()), db);
    const bad = new Uint8Array(bytes()); bad[222222] ^= 8; await assert.rejects(readMM(bad.buffer)); await assert.rejects(readMM(bytes().slice(0, 200000))); } finally { globalThis.DecompressionStream = D; }
  await assert.rejects(readMM(zlib.gunzipSync(file).buffer.slice(0, 300000)));
});
test('el listón de la búsqueda no cambia la decisión: cambia de captura cuando antes y sólo entonces', () => {
  const q = new Float32Array(NF); let jumps = 0;
  for (let t = 0; t < 200; t++) { const cur = (t * 6151) % (db.N - 40), g = t % 3 ? cur + t % 9 : (t * 7919) % db.N; for (let k = 0; k < NF; k++) q[k] = db.raw[(k < 12 ? g : cur) * NF + k];
    const tags = { loco: t % 2 ? 3 : 0, cyc: 0, drib: 0.6 }, full = searchMM(db, q, tags, cur, 0), lim = searchMM(db, q, tags, cur, 0.15, null, 0.3); assert.equal(lim.curCost, full.curCost);
    const want = full.f !== cur && !(full.cost > full.curCost * 0.85 - 0.3); assert.equal(lim.f !== cur, want, `consulta ${t}`); if (want) { jumps++; assert.equal(lim.f, full.f); } }
  assert.ok(jumps > 20 && jumps < 190, `${jumps} cambios`);
});
test('si hay muchas búsquedas a la vez espera su turno, pero nunca más de dos', () => {
  const B = makeBody(), st = { vx: 5, vz: 0, tvx: 5, tvz: 0, face: 0, aim: null, tags: { loco: 0 }, tagKey: 'free', far: false, touch: null, wait: true }; let last = 0, worst = 0;
  for (let i = 0; i < 300; i++) { B.did = false; stepMM(db, B, st, 1 / 60); if (B.did) { if (i) worst = Math.max(worst, i - last); last = i; } } assert.ok(worst <= 9, `${worst} fotogramas entre búsquedas`);
});
