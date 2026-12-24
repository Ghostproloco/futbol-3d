// v117: de «qué hace el jugador» a «cómo se ve su cuerpo». Una sola tubería para todo, en este orden:
//  1. FUENTE de la pose: motion matching (correr, conducir, defender…), una acción capturada (tirar, regatear, estirada…) o,
//     para lo poco que no tiene captura, la pose del esqueleto procedural de models.js.
//  2. INERCIA: al cambiar de fuente o de gesto, la diferencia con lo que se veía se apaga sola con la velocidad que llevaba.
//  3. PESO: el cuerpo se inclina contra la aceleración (arrancar, frenar, girar) alrededor del suelo, no de la cadera.
//  4. PIES: el pie apoyado se queda CLAVADO en el césped mientras la captura dice que está apoyado; el que toca el balón va
//     al balón de verdad. La cadera sigue y las rodillas se adaptan (cinemática inversa de dos huesos).
// Todo es aritmética sobre arrays planos: no usa el mezclador de Three.js ni recalcula matrices de mundo.
import { NB, FPS, NF, LEGS, qmul, qrot, searchMM, sampleMM, sample2, makeInertia, inertiaStart, inertiaApply, trajFeatures, legIK, conAt } from './mm.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
const ROOTQ = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], ROOTQI = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
const G = new Float64Array(NB * 4), PF = new Float64Array(NB * 3), D = new Float64Array(4), E = new Float64Array(8), B4 = new Float64Array(4), C4 = new Float64Array(4);
const Q2 = new Float32Array(88), P2 = new Float32Array(3);
export const TUNE = { inertia: 0.075, lockMax: 0.24, leanLat: 0.55, leanFwd: 0.35, search: 0.1, better: 0.85, stay: 0.3, dwell: 0.1, bad: 6, calm: 3, lunge: 0.16, dropBall: 0.13, footLock: true, ballIK: true };

export function makeBody() {
  return { Q: new Float32Array(88), P: new Float32Array(3), O: new Float32Array(88), OP: new Float32Array(3), O1: new Float32Array(88), OP1: new Float32Array(3), O2: new Float32Array(88), OP2: new Float32Array(3), S1: new Float32Array(88),
    I: makeInertia(), key: null, n: 0, f: -1, tS: 0, q: new Float32Array(NF), foot: [{ on: false, x: 0, z: 0, rx: 0, rz: 0 }, { on: false, x: 0, z: 0, rx: 0, rz: 0 }], co: [[0, 0, 0], [0, 0, 0]], ank: new Float32Array(6), av: new Float32Array(6), leanX: 0, leanZ: 0, wd: 0, con: 0, jumps: 0, hold: 0 };
}

// ---------- 1. fuente: motion matching ----------
// st: { vx, vz, tvx, tvz (mundo), face, aim (mundo o null), tags, touch, far, wait }
export function stepMM(db, B, st, dt) {
  const cf = Math.cos(st.face), sf = Math.sin(st.face), l = (x, z) => x * sf - z * cf, f = (x, z) => x * cf + z * sf;
  const vl = l(st.vx, st.vz), vf = f(st.vx, st.vz), tl = l(st.tvx, st.tvz), tf = f(st.tvx, st.tvz), sp = Math.hypot(vl, vf);
  const q = B.q; trajFeatures(q, vl, vf, tl, tf, 0, st.aim == null ? null : -wrap(st.aim - st.face), 0.18);
  let jump = false; B.tS -= dt; B.dw = (B.dw || 0) + dt;
  if (B.f >= 0) {
    const i = Math.min(db.N - 1, Math.floor(B.f)), c = db.clips[db.clipOf[i]], as = Math.hypot(db.raw[i * NF + 24], db.raw[i * NF + 26]);
    // la captura corre un poco más o menos deprisa para ir a la velocidad del jugador (así el pie apoyado no patina)
    const want = as > 0.5 && sp > 0.4 ? clamp(sp / as, 0.8, 1.3) : 1; B.rate = (B.rate || 1) + (want - (B.rate || 1)) * Math.min(1, dt * 12);
    B.f += dt * FPS * B.rate * c.r;
    if (c.loop && B.f >= c.s + c.n - 1) B.f -= c.n - 1; else if (!c.loop && B.f > c.s + c.n - 8) B.tS = 0;
    // giro o frenada pedidos de golpe: no espera a la próxima búsqueda
    const turn = Math.abs(tl - (B.ptl || 0)) + Math.abs(tf - (B.ptf || 0)); if (turn > 1.5 && B.tS < TUNE.search - 0.034) B.tS = 0;
  } else B.tS = 0;
  if (B.tags !== st.tagKey) { B.tags = st.tagKey; B.tS = 0; }
  if (B.tS <= 0 && !(st.wait && B.fromMM && B.f >= 0 && (B.late = (B.late || 0) + 1) <= 2)) {   // (st.wait: demasiadas búsquedas en este fotograma, se deja para el siguiente)
    B.did = true; B.late = 0; B.tS = TUNE.search * (st.far ? 2.5 : 1) * (0.9 + ((B.n = (B.n * 7 + 3) % 11) / 55)); B.ptl = tl; B.ptf = tf;
    const cur = B.f >= 0 ? Math.min(db.N - 1, Math.floor(B.f)) : -1, R = db.raw;
    if (cur >= 0 && B.fromMM) { const o = cur * NF; for (let k = 12; k < 24; k++) q[k] = R[o + k]; q[25] = R[o + 25]; }
    else { for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) { q[12 + s * 3 + k] = B.ank[s * 3 + k]; q[18 + s * 3 + k] = clamp(B.av[s * 3 + k], -6, 6); } q[25] = 0; }
    // carrera estable (va como se le pide y no gira): prefiere los ciclos, que no se acaban; una captura de arranque o de
    // curva se terminaría a media carrera y habría que saltar a otra
    const calm = sp > 1 ? clamp(1 - Math.hypot(tl - vl, tf - vf) / 1.2, 0, 1) : 0, tags = B.tgOf === st.tags ? B.tg : (B.tgOf = st.tags, B.tg = {});
    for (const k in st.tags) { tags[k] = st.tags[k]; if (k === 'loco') { tags.cyc = st.tags[k]; tags[k] += calm * TUNE.calm; } }
    // sólo cambia de captura si la nueva es claramente mejor (en proporción y en absoluto) y no acaba de cambiar: con una
    // base grande siempre hay otra «un pelo mejor» y el cuerpo iría saltando entre copias parecidas. El listón va dentro de
    // la búsqueda: mientras la captura actual encaja bien no hace falta mirar casi nada
    const r = searchMM(db, q, tags, B.fromMM ? cur : -1, 1 - TUNE.better, st.touch, TUNE.stay); B.cost = r.f === cur ? r.curCost : r.cost;
    const keep = B.dw < TUNE.dwell && r.curCost < TUNE.bad;
    if (r.f >= 0 && r.f !== cur && !keep) { B.f = r.f; B.rate = clamp(sp / (Math.hypot(R[r.f * NF + 24], R[r.f * NF + 26]) || 1), 0.8, 1.3); if (sp < 0.4) B.rate = 1; jump = true; B.jumps++; B.dw = 0; }
  }
  B.fromMM = true; return jump;
}

// ---------- la tubería ----------
// src: { key, sample(k, Q, P) (k = segundos antes de ahora: 0 o dt), con (pies apoyados: bit 0 izq., bit 1 dcho.), half }
// w: { x, z, yaw, sc (posición del dibujo), latA, fwdA (m/s², laterales a la izquierda y hacia delante), ball, strike, near }
export function solve(B, off, src, w, dt) {
  const { Q, P, O, OP, O1, OP1, O2, OP2 } = B;
  src.sample(0, Q, P);
  let start = B.key !== src.key;
  if (!start && B.hot) {                                     // la fuente saltó sin avisar (pose a mano que cambia de golpe): también se suaviza
    let m = 0; for (let b = 0; b < NB; b++) { if (src.wild && b > 13) break; const i = b * 4, d = Math.abs(Q[i] * B.S1[i] + Q[i + 1] * B.S1[i + 1] + Q[i + 2] * B.S1[i + 2] + Q[i + 3] * B.S1[i + 3]); if (1 - d > m) m = 1 - d; }
    if (m > 0.018 * Math.max(1, (dt * 60) ** 2)) start = true;     // ~22º en un fotograma
  }
  B.S1.set(Q);
  if (start && B.hot) { src.sample(dt, Q2, P2); inertiaStart(B.I, O1, O2, Q, src.still ? Q : Q2, dt, OP1, OP2, P, src.still ? P : P2); }
  B.key = src.key;
  O.set(Q); OP.set(P);
  inertiaApply(B.I, O, OP, dt, src.half || TUNE.inertia);
  // guarda lo que se ve ANTES de los pies y la inclinación (son correcciones, no parte del gesto)
  O2.set(O1); OP2.set(OP1); O1.set(O); OP1.set(OP); B.hot = true;
  fkLegs(off, O, OP);
  for (let s = 0; s < 2; s++) { const a = LEGS[s][2] * 3; for (let k = 0; k < 3; k++) { const v = (PF[a + k] - B.ank[s * 3 + k]) / Math.max(dt, 1e-3) + (k === 0 ? w.vl : k === 2 ? w.vf : 0); B.av[s * 3 + k] += (v - B.av[s * 3 + k]) * 0.6; B.ank[s * 3 + k] = PF[a + k]; } }
  if (!w.near) return;
  legs(B, off, src, w, dt);
}
function fkLegs(off, Q, P) {
  qmul(G, 0, ROOTQ, 0, Q, 0); PF[0] = P[0]; PF[1] = P[1]; PF[2] = P[2];
  for (const L of LEGS) { let pb = 0; for (const b of L) { qmul(G, b * 4, G, pb * 4, Q, b * 4); qrot(D, 0, G, pb * 4, off[b][0], off[b][1], off[b][2]); PF[b * 3] = PF[pb * 3] + D[0]; PF[b * 3 + 1] = PF[pb * 3 + 1] + D[1]; PF[b * 3 + 2] = PF[pb * 3 + 2] + D[2]; pb = b; } }
}
const REST_ANK = 0.075, REST_TOE = 0.018, v3 = (i, o = [0, 0, 0]) => { o[0] = PF[i * 3]; o[1] = PF[i * 3 + 1]; o[2] = PF[i * 3 + 2]; return o; };
// memoria de trabajo de legs(): se rellena entera en cada llamada (crear estos arrays por jugador y fotograma era basura)
const VA = [0, 0, 0], VT = [0, 0, 0], VH = [0, 0, 0], VK = [0, 0, 0], TI = [0, 0, 0], TG = [[0, 0, 0, 0], [0, 0, 0, 0]], NT = [[0, 0, 0, 0], [0, 0, 0, 0]], FG = [[0, 0, 0, 0], [0, 0, 0, 0]], POLE = [0, 0.25, 1], LEGB = [0, ...LEGS[0], ...LEGS[1]];
const set4 = (o, a, b, c, d) => { o[0] = a; o[1] = b; o[2] = c; o[3] = d; };
function legs(B, off, src, w, dt) {
  const O = B.O, OP = B.OP, cy = Math.cos(w.yaw), sy = Math.sin(w.yaw), sc = w.sc || 1;
  // modelo -> mundo: girar yaw alrededor de y. Aquí x = izquierda y z = delante; el mundo del juego mira a +x con yaw = 0
  const toW = (x, z) => [w.x + sc * (z * cy + x * sy), w.z + sc * (z * sy - x * cy)], toM = (wx, wz) => { const a = (wx - w.x) / sc, b = (wz - w.z) / sc; return [a * sy - b * cy, a * cy + b * sy]; };
  const tgt = TG, footG = FG;
  for (let s = 0; s < 2; s++) {
    const [, , an, to] = LEGS[s], A = v3(an, VA), T = v3(to, VT), F = B.foot[s], c = TUNE.footLock && !src.noLock && (src.con >> s & 1) && T[1] < 0.12;
    const [wx, wz] = toW(T[0] , T[2]);
    let dx = 0, dz = 0;
    if (c && !F.on) { F.on = true; F.x = wx + F.rx; F.z = wz + F.rz; }
    if (F.on) { dx = F.x - wx; dz = F.z - wz; const m = Math.hypot(dx, dz), lim = TUNE.lockMax * sc;
      if (!c || m > lim) { if (m > lim * 1.6) { dx = dz = 0; } F.on = false; F.rx = dx; F.rz = dz; } }
    if (!F.on) { dx = F.rx; dz = F.rz; const e = Math.exp(-dt * 14); F.rx *= e; F.rz *= e; } else { F.rx = dx; F.rz = dz; }
    const mx = (dx * sy - dz * cy) / sc, mz = (dx * cy + dz * sy) / sc;
    set4(tgt[s], A[0] + mx, A[1], A[2] + mz, T[1]); set4(NT[s], A[0] + mx, A[1], A[2] + mz, T[1]); set4(footG[s], G[an * 4], G[an * 4 + 1], G[an * 4 + 2], G[an * 4 + 3]);
  }
  // las correcciones hacia el balón o el suelo se sueltan poco a poco (co): el pie sigue su camino, no vuelve de golpe
  const nat = NT, act = [0, 0];
  // 4a. pie de apoyo en el golpeo: junto al balón (0,24 m al lado, algo por detrás) y quieto en el césped
  const pl = w.plant;
  if (pl && pl.w > 0.01) {
    const s = pl.foot, t = tgt[s], [bx, bz] = toM(pl.x, pl.z), side = s === 0 ? 1 : -1;
    if (pl.live || !B.pl) { if (!B.pl || pl.w < 0.99) { const gx = clamp(bx + side * 0.24, side > 0 ? 0.02 : -0.34, side > 0 ? 0.34 : -0.02), gz = clamp(bz - 0.12, t[2] - 0.1, 0.42), [px, pz] = toW(gx, gz); B.pl = { x: px, z: pz }; } }
    const [mx, mz] = toM(B.pl.x, B.pl.z), far = Math.hypot(mx - t[0], mz - t[2]), W = pl.w * clamp((0.75 - far) / 0.25, 0, 1);
    t[0] += (mx - t[0]) * W; t[2] += (mz - t[2]) * W; t[1] += (REST_ANK - t[1]) * W; t[3] += (REST_TOE - t[3]) * W; B.foot[s].on = false; B.foot[s].rx = B.foot[s].rz = 0; act[s] = W;
  } else B.pl = null;
  // 4b. pie al balón: en el toque de conducción y en el golpeo
  const tp = w.ball; let bs = -1; B.bw = 0;
  if (TUNE.ballIK && tp && tp.w > 0.01) {
    const [bx, bz] = toM(tp.x, tp.z); bs = tp.foot;
    // de los dos pies, el que está en el aire; si los dos valen, el que dice el juego
    const air = s => !(src.con >> s & 1), dist = s => Math.hypot(tgt[s][0] - bx, tgt[s][2] - bz);
    if (!tp.force) { if (B.bf != null && B.bfT > 0) bs = B.bf; else { if (air(1 - bs) && !air(bs)) bs = 1 - bs; else if (air(0) === air(1) && dist(1 - bs) < dist(bs) - 0.12) bs = 1 - bs; B.bf = bs; } B.bfT = 0.08; }
    const side = bs === 0 ? 1 : -1, back = tp.back ?? 0.15, r = Math.hypot(bx, bz), k = r > 1.15 ? 1.15 / r : 1, W = tp.w * clamp((1.7 - r) / 0.5, 0, 1), t = tgt[bs];
    const gx = bx * k + side * (tp.lat ?? 0.05), gz = bz * k - back, gy = REST_ANK + (tp.up ?? 0.02) + (tp.y || 0);
    t[0] += (gx - t[0]) * W; t[2] += (gz - t[2]) * W; t[1] += (gy - t[1]) * W; B.foot[bs].on = false; B.bw = W; act[bs] = Math.max(act[bs], W);
  }
  for (let s = 0; s < 2; s++) { const o = B.co[s], t = tgt[s], e = Math.exp(-dt * 13), k = 1 - act[s];
    for (let i = 0; i < 3; i++) { o[i] *= e; const d = t[i] - nat[s][i]; if (act[s] > 0.02 && (Math.abs(d) > Math.abs(o[i]) || act[s] > 0.85)) o[i] = d; else t[i] = nat[s][i] + o[i] * k + d * (1 - k); }
    if (!(pl && pl.foot === s && act[s] > 0.02)) t[3] = nat[s][3] + t[1] - nat[s][1];   // la punta sube y baja con el tobillo (si no, se hundía en el césped)
    if (act[s] > 0.02 || Math.abs(o[0]) + Math.abs(o[2]) > 0.05) { B.foot[s].on = false; B.foot[s].rx = B.foot[s].rz = 0; } }
  B.bfT = (B.bfT || 0) - dt;
  // 3. inclinación: el tronco se vence hacia donde acelera, girando alrededor del suelo; los pies se quedan donde están
  const kL = 1 - Math.exp(-dt * 9), lz = clamp(w.latA / 9.8 * TUNE.leanLat * (src.lean ?? 1), -0.3, 0.3), lx = clamp(w.fwdA / 9.8 * TUNE.leanFwd * (src.lean ?? 1), -0.2, 0.22);
  const tilt = pl ? (pl.foot === 0 ? -1 : 1) * -pl.tilt : 0; B.tilt = (B.tilt || 0) + (tilt - (B.tilt || 0)) * (1 - Math.exp(-dt * 20));
  B.leanZ += (lz - B.leanZ) * kL; B.leanX += (lx - B.leanX) * kL;
  const LZ = B.leanZ + B.tilt; if (Math.abs(LZ) + Math.abs(B.leanX) > 0.004) {
    // giro alrededor de x (hacia delante) y de z (hacia la izquierda = -z)
    const a = B.leanX / 2, b = -LZ / 2; E[0] = Math.sin(a); E[1] = 0; E[2] = 0; E[3] = Math.cos(a); E[4] = 0; E[5] = 0; E[6] = Math.sin(b); E[7] = Math.cos(b); qmul(C4, 0, E, 4, E, 0);
    qrot(D, 0, C4, 0, OP[0], OP[1], OP[2]); OP[0] = D[0]; OP[1] = D[1]; OP[2] = D[2];
    qmul(B4, 0, C4, 0, G, 0); qmul(D, 0, ROOTQI, 0, B4, 0); O[0] = D[0]; O[1] = D[1]; O[2] = D[2]; O[3] = D[3];
    fkLegs(off, O, OP);
  }
  // balón lejos: la cadera se adelanta hacia él (zancada larga), como quien estira la pierna para llegar
  let hx = 0, hz = 0; if (bs >= 0 && B.bw > 0.02) { const [th, ca, an] = LEGS[bs], H = v3(th), L = (Math.hypot(...off[ca]) + Math.hypot(...off[an])) * 0.985, t = tgt[bs], dx = t[0] - H[0], dz = t[2] - H[2], d = Math.hypot(dx, dz), h = H[1] - TUNE.dropBall - t[1], far = d - Math.sqrt(Math.max(0, L * L - h * h)); if (far > 0) { const m = Math.min(TUNE.lunge, far) * B.bw / (d || 1); hx = dx * m; hz = dz * m; } }
  const kH = 1 - Math.exp(-dt * 20); B.hx = (B.hx || 0) + (hx - (B.hx || 0)) * kH; B.hz = (B.hz || 0) + (hz - (B.hz || 0)) * kH;
  if (Math.abs(B.hx) + Math.abs(B.hz) > 0.002) { OP[0] += B.hx; OP[2] += B.hz; for (const b of [0, ...LEGS[0], ...LEGS[1]]) { PF[b * 3] += B.hx; PF[b * 3 + 2] += B.hz; } }
  // si un pie clavado queda lejos, la cadera baja un poco en vez de estirar la pierna como un palo
  let drop = 0; for (let s = 0; s < 2; s++) { const [th, ca, an] = LEGS[s], H = v3(th), L = Math.hypot(...off[ca]) + Math.hypot(...off[an]), t = tgt[s], d = Math.hypot(t[0] - H[0], t[2] - H[2]), need = H[1] - Math.max(REST_ANK, t[1]), can = Math.sqrt(Math.max(0, (L * 0.992) ** 2 - d * d)); if (need > can) drop = Math.max(drop, Math.min(s === bs ? TUNE.dropBall : 0.09, need - can)); }
  B.drop = (B.drop || 0) + (drop - (B.drop || 0)) * (1 - Math.exp(-dt * 18));
  if (B.drop > 0.001) { OP[1] -= B.drop; for (const b of LEGB) PF[b * 3 + 1] -= B.drop; }
  for (let s = 0; s < 2; s++) {
    const [th, ca, an, to] = LEGS[s], t = tgt[s], up = Math.max(0, REST_TOE - t[3]), ty = Math.max(REST_ANK * 0.9, t[1] + (src.air ? 0 : up));
    const H = v3(th, VH), K = v3(ca, VK), A = v3(an, VA); if (Math.hypot(t[0] - A[0], ty - A[1], t[2] - A[2]) < 0.002 && Math.abs(LZ) + Math.abs(B.leanX) < 0.004) continue;
    TI[0] = t[0]; TI[1] = ty; TI[2] = t[2]; legIK(H, K, A, TI, E, s === bs && B.bw > 0.3 ? POLE : null);
    // muslo: q1 · mundo; gemelo: q2 · q1 · mundo; pie: conserva la orientación que tenía
    qmul(D, 0, E, 0, G, th * 4); qmul(C4, 0, E, 0, G, ca * 4); qmul(B4, 0, E, 4, C4, 0);
    setLocal(O, th, 0, D); G.set(D, th * 4); setLocal(O, ca, th, B4); G.set(B4, ca * 4);
    const g = footG[s]; if (s === bs && B.bw > 0.05) { const a = (s === 0 ? 1 : -1) * 0.25 * B.bw; E[0] = 0; E[1] = Math.sin(a / 2); E[2] = 0; E[3] = Math.cos(a / 2); qmul(D, 0, E, 0, g, 0); } else { D[0] = g[0]; D[1] = g[1]; D[2] = g[2]; D[3] = g[3]; }
    setLocal(O, an, ca, D); G.set(D, an * 4);
  }
}
const I4 = new Float64Array(4);
function setLocal(O, b, par, W) { const p = par * 4; I4[0] = -G[p]; I4[1] = -G[p + 1]; I4[2] = -G[p + 2]; I4[3] = G[p + 3]; qmul(O, b * 4, I4, 0, W, 0); }

// ---------- muestreadores ----------
// (la de cada jugador se reutiliza: se rellena en cada fotograma, nadie la guarda)
export function mmSource(db, B) {
  let S = B.src; if (!S || S.db !== db) S = B.src = { db, key: '', n: -1, con: 0, sample: null, own(back, Q, P) { const c = db.clips[db.clipOf[Math.min(db.N - 1, Math.floor(B.f))]]; sampleMM(db, Math.max(c.s, B.f - back * FPS * (B.rate || 1) * c.r), Q, P); } };
  if (S.n !== B.jumps) { S.n = B.jumps; S.key = 'mm' + B.jumps; } S.con = conAt(db, B.f); S.sample = S.own; return S;
}
// acción por nombre dentro de mm.bin
export function actSource(db, name, time, seq, extra) {
  const c = db.clips[db.byName[name]], at = t => c.s + clamp(t * FPS, 0, c.n - 1.001);
  return { key: name + '#' + seq, con: conAt(db, at(time)), sample(back, Q, P) { sampleMM(db, at(time - back), Q, P); if (extra && extra.turn) spin(Q, P, -extra.turn); }, ...extra };
}
// gira la pose entera sobre el suelo (ruleta): a la izquierda con ángulo positivo
function spin(Q, P, a) { E[0] = 0; E[1] = Math.sin(a / 2); E[2] = 0; E[3] = Math.cos(a / 2); qrot(D, 0, E, 0, P[0], P[1], P[2]); P[0] = D[0]; P[2] = D[2]; qmul(B4, 0, ROOTQI, 0, E, 0); qmul(C4, 0, B4, 0, ROOTQ, 0); qmul(D, 0, C4, 0, Q, 0); Q[0] = D[0]; Q[1] = D[1]; Q[2] = D[2]; Q[3] = D[3]; }
// clip de anims.json (22 cuaterniones ×10000 y cadera en mm, en ejes del hueso raíz)
export function clipSource(c, time, seq, extra) {
  return { key: c.name + '#' + seq, con: 0, sample(back, Q, P) { let t = time - back; if (c.loop) t = ((t % c.duration) + c.duration) % c.duration; const x = clamp(t * c.fps, 0, c.n - 1), i = Math.min(c.n - 1, Math.floor(x)), j = Math.min(c.n - 1, i + 1), k = x - i;
    sample2(c.q, i * 88, j * 88, k, 1e-4, Q); const m = n => (c.p[i * 3 + n] + (c.p[j * 3 + n] - c.p[i * 3 + n]) * k) / 1000; P[0] = m(0); P[1] = m(2); P[2] = -m(1); }, ...extra };
}
export { PAR };
