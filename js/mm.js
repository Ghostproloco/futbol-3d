// v117: MOTION MATCHING. En vez de repetir un bucle de andar, otro de trotar y otro de correr mezclados por velocidad, el
// jugador busca varias veces por segundo, entre minutos de captura real (assets/players/mm.bin), el instante que mejor
// encaja con lo que hace: a dónde va a ir en el próximo segundo, hacia dónde va a mirar y cómo tiene ahora los pies y la
// cadera. Así salen solos el arranque, la frenada, el apoyo del cambio de dirección o el paso corto con balón.
// Este módulo es matemática pura (sin Three.js ni partido): se prueba en tests/mm.test.js.
//
// Espacio del modelo: x = izquierda, y = arriba, z = delante. Una pose son 22 cuaterniones locales + posición de la cadera.
// «Raíz» = el punto del suelo bajo la cadera, con la orientación del cuerpo: la pone el juego, no la captura.
export const NB = 22, FPS = 30, STRIDE = NB * 4 + 4, NF = 27;
export const LEGS = [[14, 15, 16, 17], [18, 19, 20, 21]];   // muslo, gemelo, pie, punta (izquierda, derecha)
const MIRB = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
const HOR = [6, 12, 20];                                      // horizonte de la trayectoria: 0,2 · 0,4 · 0,67 s
export const HORIZON = HOR.map(h => h / FPS);
// peso de cada grupo: posición futura, orientación futura, posición de los pies, velocidad de los pies, velocidad de la cadera
const W = [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1.2, 1.2, 1.2];
// escala de cada grupo (m, sin unidad, m/s): fija, para que añadir capturas no cambie el equilibrio
const SC = [0.35, 0.35, 0.7, 0.7, 1.15, 1.15, 0.5, 0.5, 0.6, 0.6, 0.7, 0.7, 0.13, 0.08, 0.22, 0.13, 0.08, 0.22, 1.1, 0.8, 1.9, 1.1, 0.8, 1.9, 0.8, 0.4, 1.6];
const K = Float32Array.from(W, (w, i) => Math.sqrt(w) / SC[i]);

// ---------- cuaterniones planos ----------
const qmul = (o, i, a, ai, b, bi) => { const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const qrot = (o, i, q, qi, x, y, z) => { const a = q[qi], b = q[qi + 1], c = q[qi + 2], w = q[qi + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[i] = x + w * tx + b * tz - c * ty; o[i + 1] = y + w * ty + c * tx - a * tz; o[i + 2] = z + w * tz + a * ty - b * tx; };
export { qmul, qrot };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- carga ----------
// el fichero va con gzip (tools/dev/bake-mm.cjs); si el servidor ya lo entregó descomprimido, se usa tal cual.
// Preparar la base son ~0,2-0,4 s de cálculo en un ordenador (bastante más en un móvil): los pasos están en un generador
// para poder hacerlos de un tirón (parseMM: trabajador, pruebas) o a trozos sin congelar la pantalla (readMM con `slice`).
export async function readMM(buf, slice = 0) {
  const h = new Uint8Array(buf, 0, 2), steps = parseSteps(h[0] === 0x1f && h[1] === 0x8b ? await gunzip(buf) : buf);
  let r = steps.next(), t = now(); while (!r.done) { if (slice && now() - t > slice) { await new Promise(ok => setTimeout(ok, 0)); t = now(); } r = steps.next(); }
  return r.value;
}
const now = () => performance.now();
// Safari anterior a 16.4 no tiene DecompressionStream: se descomprime con js/inflate.js (sólo se descarga si hace falta)
async function gunzip(buf) {
  if (typeof DecompressionStream === 'function') try { return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch (e) { console.warn('DecompressionStream', e); }
  return (await import('./inflate.js')).gunzipSync(buf);
}
export function parseMM(buf) { const g = parseSteps(buf); let r; do r = g.next(); while (!r.done); return r.value; }
function* parseSteps(buf) {
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), S = 73, F = head.frames, by = new Uint8Array(buf, 4 + hl), T = F * S;
  if (by.length < T * 2) throw new Error('mm.bin incompleto');
  const A0 = new Int32Array(T);
  for (let ch = 0; ch < S; ch++) { channel(by, A0, ch, S, F, T); if (ch % 8 === 7) yield; }
  const R = new Int32Array(F * 3), A = new Int16Array(F * STRIDE);
  for (let f = 0; f < F; f += 512) { unpack(A0, A, R, f, Math.min(F, f + 512), S); yield; }
  return yield* buildSteps(head, R, A);
}
function channel(by, A0, ch, S, F, T) { let p = 0, d = 0; for (let i = 0, k = ch * F; i < F; i++, k++) { let e = by[k] | by[T + k] << 8; if (e > 32767) e -= 65536; if (ch < 69) { e += d; d = e; } p += e; A0[i * S + ch] = p; } }
function unpack(A0, A, R, f0, f1, S) {
  for (let f = f0; f < f1; f++) { const o = f * S, a = f * STRIDE;
    for (let q = 0; q < NB; q++) { const x = A0[o + q * 3] * 4, y = A0[o + q * 3 + 1] * 4, z = A0[o + q * 3 + 2] * 4; A[a + q * 4] = x; A[a + q * 4 + 1] = y; A[a + q * 4 + 2] = z; A[a + q * 4 + 3] = Math.sqrt(Math.max(0, 1.024e9 - x * x - y * y - z * z)); }
    for (let j = 0; j < 3; j++) { A[a + 88 + j] = A0[o + 66 + j]; R[f * 3 + j] = A0[o + 70 + j]; } A[a + 91] = A0[o + 69]; }
}
export const ROOTQ = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], ROOTQI = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];   // hueso «root» del modelo
// las carreras cerradas en ciclo van con etiqueta propia («cyc»): cuando el jugador va recto y estable tienen preferencia
const tagOf = c => c.loop && c.tag === 'loco' ? 'cyc' : c.tag;
export function buildDB(head, R, A) { const g = buildSteps(head, R, A); let r; do r = g.next(); while (!r.done); return r.value; }
function* buildSteps(head, R, A) {
  const N = head.frames, T = N * 2, par = head.par;
  const quat = new Int16Array(T * NB * 4), pel = new Float32Array(T * 3), root = new Float32Array(T * 3), con = new Uint8Array(T), feet = new Float32Array(T * 12);
  const off = head.off, rest = head.rest.flat(), restI = rest.map((v, i) => i % 4 === 3 ? v : -v), clips = [], X = { N, R, A, par, off, rest, restI, quat, pel, root, con, feet };
  for (const c of head.clips) clips.push({ ...c, tag: tagOf(c), ps: c.s, r: 1, mir: false, touches: c.t || [] });
  for (const c of head.clips) clips.push({ ...c, tag: tagOf(c), s: c.s + N, ps: c.s + N, r: 1, mir: true, foot: c.foot == null ? undefined : 1 - c.foot, touches: (c.t || []).map(([f, s]) => [f, 1 - s]) });
  for (const c of clips) for (let i = 0; i < c.n; i += 32) { poses(X, c, i, Math.min(c.n, i + 32)); yield; }
  // nivela el suelo: en algunas capturas el suelo está torcido y el pie se hundía varios cm. Se mide en los apoyos y se
  // reparte entre ellos
  for (const c of clips) { const e = []; for (let i = 0; i < c.n; i++) { const f = c.s + i; let m = 9; for (let s = 0; s < 2; s++) if (con[f] >> s & 1) m = Math.min(m, feet[f * 12 + s * 6 + 4]); if (m < 0.12) e.push([i, m - 0.018]); }
    if (!e.length) continue; let k = 0; const fix = new Float32Array(c.n); for (let i = 0; i < c.n; i++) { while (k < e.length - 1 && e[k + 1][0] <= i) k++; const [a, u] = e[k], [b, v] = e[Math.min(e.length - 1, k + 1)]; fix[i] = i <= a || b === a ? u : u + (v - u) * (i - a) / (b - a); }
    for (let i = 0; i < c.n; i++) { let v = 0, n = 0; for (let j = -3; j <= 3; j++) { const g = c.loop ? (i + j + c.n - 1) % (c.n - 1) : i + j; if (g >= 0 && g < c.n) { v += fix[g]; n++; } } v = Math.max(-0.12, Math.min(0.12, v / n)); const f = c.s + i; pel[f * 3 + 1] -= v; for (const q of [1, 4, 7, 10]) feet[f * 12 + q] -= v; } }
  yield;
  // copias más rápidas de una captura (la captura no llega a esprintar): comparten las posturas y sólo cambian los rasgos
  let T2 = T; for (const c of clips.slice()) for (const r of c.x || []) { clips.push({ ...c, name: c.name + '_x' + r, s: T2, r }); T2 += c.n; }
  const clipOf = new Int16Array(T2), feat = new Float32Array(T2 * NF);
  for (let i = 0; i < clips.length; i++) { const c = clips[i]; for (let a = 0; a < c.n; a += 128) { features(X, c, i, clipOf, feat, a, Math.min(c.n, a + 128)); yield; } }
  const raw = feat.slice(); for (let f = 0; f < T2; f++) for (let k = 0; k < NF; k++) feat[f * NF + k] *= K[k];
  yield;
  // cajas de 8 fotogramas y, encima, cajas de 8 cajas: descartan trozos enteros sin mirar dentro. En arrays planos por etiqueta
  const BL = 8, GR = 8, tmp = {};
  clips.forEach(c => { const last = c.loop ? c.n - 1 : c.n - (c.tag === 'loco' ? 15 : 10), l = tmp[c.tag] || (tmp[c.tag] = []); for (let i = 0; i < last; i += BL) l.push([c.s + i, c.s + Math.min(last, i + BL)]); });
  const byTag = {}; for (const tag in tmp) { const l = tmp[tag], n = l.length, g = Math.ceil(n / GR), t = byTag[tag] = { n, g, a: new Int32Array(n), b: new Int32Array(n), lo: new Float32Array(n * NF).fill(1e9), hi: new Float32Array(n * NF).fill(-1e9), glo: new Float32Array(g * NF).fill(1e9), ghi: new Float32Array(g * NF).fill(-1e9) };
    for (let i = 0; i < n; i++) { grow(feat, t, i, l[i][0], l[i][1], GR); if (i % 64 === 63) yield; } }
  const byName = {}; clips.forEach((c, i) => { byName[c.name + (c.mir ? '_m' : '')] = i; });
  return { head, N: T2, quat, pel, root, con, clipOf, feat, raw, feet, clips, byTag, byName, off, par };
}

function grow(feat, t, i, a, b, GR) { t.a[i] = a; t.b[i] = b; const { lo, hi, glo, ghi } = t, o = i * NF, go = (i / GR | 0) * NF; for (let f = a; f < b; f++) for (let k = 0; k < NF; k++) { const v = feat[f * NF + BORD[k]]; if (v < lo[o + k]) lo[o + k] = v; if (v > hi[o + k]) hi[o + k] = v; if (v < glo[go + k]) glo[go + k] = v; if (v > ghi[go + k]) ghi[go + k] = v; } }
// posturas, cadera, raíz y pies de los fotogramas [i0, i1) de un clip (el espejo se calcula aquí, no viene en el fichero)
const bL = new Float64Array(NB * 4), bG = new Float64Array(NB * 4), bD = new Float64Array(4), bM = new Float64Array(NB * 4), bP = new Float64Array(NB * 3), bI = new Float64Array(4);
function poses({ N, R, A, par, off, rest, restI, quat, pel, root, con, feet }, c, i0, i1) {
  const L = bL, G = bG, D = bD, M = bM, P = bP, mir = c.mir;
  for (let i = i0; i < i1; i++) {
    const f = c.s + i, src = mir ? f - N : f, a = src * STRIDE;
    const px = A[a + 88] / 1000, py = A[a + 89] / 1000, pz = A[a + 90] / 1000, cc = A[a + 91];
    for (let k = 0; k < NB * 4; k++) { const v = A[a + k]; if (!mir) quat[f * 88 + k] = v; L[k] = v / 32000; }
    qmul(G, 0, ROOTQ, 0, L, 0); for (let b = 1; b < NB; b++) qmul(G, b * 4, G, par[b] * 4, L, b * 4);
    if (mir) {   // reflejo: cada hueso copia el cambio de giro del hueso del otro lado, reflejado en el plano x = 0
      for (let b = 0; b < NB; b++) { const m = MIRB[b]; qmul(D, 0, G, m * 4, restI, m * 4); D[1] = -D[1]; D[2] = -D[2]; qmul(M, b * 4, D, 0, rest, b * 4); }
      for (let b = 0; b < NB; b++) { const pi = b ? par[b] * 4 : 0; if (b) { bI[0] = -M[pi]; bI[1] = -M[pi + 1]; bI[2] = -M[pi + 2]; bI[3] = M[pi + 3]; } else for (let k = 0; k < 4; k++) bI[k] = ROOTQI[k];
        qmul(L, b * 4, bI, 0, M, b * 4); const s = L[b * 4 + 3] < 0 ? -32000 : 32000; for (let k = 0; k < 4; k++) quat[f * 88 + b * 4 + k] = Math.round(L[b * 4 + k] * s); }
      G.set(M);
    }
    const sg = mir ? -1 : 1; pel[f * 3] = mir ? -px : px; pel[f * 3 + 1] = py; pel[f * 3 + 2] = pz;
    root[f * 3] = sg * R[src * 3] / 1000; root[f * 3 + 1] = R[src * 3 + 1] / 1000; root[f * 3 + 2] = sg * R[src * 3 + 2] / 1000;
    con[f] = mir ? (cc & 1) << 1 | cc >> 1 : cc;
    P[0] = pel[f * 3]; P[1] = pel[f * 3 + 1]; P[2] = pel[f * 3 + 2];
    for (let s = 0; s < 2; s++) { const g = LEGS[s]; let pb = 0;
      for (let j = 0; j < 4; j++) { const b = g[j], q = off[b]; qrot(D, 0, G, pb * 4, q[0], q[1], q[2]); P[b * 3] = P[pb * 3] + D[0]; P[b * 3 + 1] = P[pb * 3 + 1] + D[1]; P[b * 3 + 2] = P[pb * 3 + 2] + D[2]; pb = b; }
      const an = g[2] * 3, to = g[3] * 3; for (let k = 0; k < 3; k++) { feet[f * 12 + s * 6 + k] = P[an + k]; feet[f * 12 + s * 6 + 3 + k] = P[to + k]; } }
  }
}
// rasgos de cada fotograma. rootAt: raíz en el fotograma entero j del clip (más allá del final se repite el ciclo o se
// extrapola con la velocidad de los últimos fotogramas)
const rA = new Float64Array(3), rB = new Float64Array(3);
function rootAt(root, c, j, o) {
  if (c.loop) { const m = c.n - 1, k = j % m, turns = (j - k) / m, e = c.ps + m, base = c.ps + k; o[0] = root[base * 3] + turns * (root[e * 3] - root[c.ps * 3]); o[1] = root[base * 3 + 1] + turns * (root[e * 3 + 1] - root[c.ps * 3 + 1]); o[2] = root[base * 3 + 2]; return; }
  if (j < c.n) { const g = (c.ps + j) * 3; o[0] = root[g]; o[1] = root[g + 1]; o[2] = root[g + 2]; return; }
  const e = c.ps + c.n - 1, b = Math.max(c.ps, e - 3), n = e - b || 1, x = j - c.n + 1; for (let k = 0; k < 3; k++) o[k] = root[e * 3 + k] + (root[e * 3 + k] - root[b * 3 + k]) / n * x * (k === 2 ? 0.5 : 1);
}
function features({ root, pel, feet }, c, ci, clipOf, feat, i0, i1) {
  for (let i = i0; i < i1; i++) {
    const f = c.ps + i, o = (c.s + i) * NF, cs = Math.cos(root[f * 3 + 2]), sn = Math.sin(root[f * 3 + 2]); clipOf[c.s + i] = ci;
    for (let k = 0; k < 3; k++) { const j = i + HOR[k] * c.r, fl = Math.floor(j), w = j - fl; rootAt(root, c, fl, rA); if (!(w < 1e-6)) { rootAt(root, c, fl + 1, rB); for (let m = 0; m < 3; m++) rA[m] = rA[m] + (rB[m] - rA[m]) * w; }
      const dx = rA[0] - root[f * 3], dz = rA[1] - root[f * 3 + 1], dy = rA[2] - root[f * 3 + 2];
      feat[o + k * 2] = dx * cs - dz * sn; feat[o + k * 2 + 1] = dx * sn + dz * cs; feat[o + 6 + k * 2] = Math.sin(dy); feat[o + 6 + k * 2 + 1] = Math.cos(dy); }
    const a = c.ps + Math.max(0, i - 1), b = c.ps + Math.min(c.n - 1, i + 1), dt = (b - a) / FPS / c.r || 1;
    const vx = (root[b * 3] - root[a * 3]) / dt, vz = (root[b * 3 + 1] - root[a * 3 + 1]) / dt, lx = vx * cs - vz * sn, lz = vx * sn + vz * cs;
    for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) { feat[o + 12 + s * 3 + k] = feet[f * 12 + s * 6 + k]; feat[o + 18 + s * 3 + k] = (feet[b * 12 + s * 6 + k] - feet[a * 12 + s * 6 + k]) / dt + (k === 0 ? lx : k === 2 ? lz : 0); }
    feat[o + 24] = lx; feat[o + 25] = (pel[b * 3 + 1] - pel[a * 3 + 1]) / dt; feat[o + 26] = lz;
  }
}

// ---------- búsqueda ----------
// q: rasgos sin escalar (NF). tags: etiquetas permitidas con su recargo { loco: 0, drib: 0.4 }. cur: fotograma actual (se
// sigue en él salvo que otro cueste menos que curCost·(1 − stay) − sub: ese listón descarta casi todo de entrada).
// Devuelve { f, cost, curCost }; si se queda en cur, cost es el listón.
const Qs = new Float32Array(NF), Qb = new Float32Array(NF);
// orden en que las cajas miran los rasgos: primero los que más separan (velocidad y trayectoria), así se descartan antes.
// No cambia el resultado (es una suma de cuadrados), sólo cuánto se tarda
const BORD = [26, 5, 3, 1, 12, 15, 24, 23, 20, 18, 21, 16, 19, 10, 13, 22, 17, 14, 25, 8, 0, 4, 2, 6, 11, 9, 7];
// recargo por no llevar un toque de balón a tiempo y con el pie que toca
function touchCost(db, f, touch) { const c = db.clips[db.clipOf[f]], T = c.touches; if (!T.length) return touch.w; let m = 0.5; const i = f - c.s; for (let k = 0; k < T.length; k++) { const tf = T[k][0]; if (tf < i - 1) continue; const d = Math.abs((tf - i) / FPS / c.r - touch.t) + (T[k][1] === touch.foot ? 0 : 0.2); if (d < m) m = d; } return touch.w * m * 2; }
// recorre una etiqueta. SB: [mejor coste hasta ahora, recargo]. Van en un array de decimales, y las cajas se comparan aquí
// mismo, a propósito: devolver decimales desde funciones crea basura y un recargo que a veces es 0 y a veces 0,6 hacía que el
// navegador tirase y recompilase el código optimizado una y otra vez
const SB = new Float64Array(2);
function scan(db, t, s0, s1, touch) {
  const { a: ta, b: tb, lo, hi, glo, ghi, n, g: ng } = t, F = db.feat, Q = Qs, U = Qb, ex = SB[1]; let best = SB[0], bf = -1;
  for (let g = 0; g < ng; g++) {
    let s = ex; for (let k = 0, o = g * NF; k < NF && s < best; k++, o++) { const v = U[k], a = glo[o], b = ghi[o]; if (v < a) s += (a - v) * (a - v); else if (v > b) s += (v - b) * (v - b); } if (s >= best) continue;
    for (let i = g * 8, e = Math.min(n, i + 8); i < e; i++) {
      s = ex; for (let k = 0, o = i * NF; k < NF && s < best; k++, o++) { const v = U[k], a = lo[o], b = hi[o]; if (v < a) s += (a - v) * (a - v); else if (v > b) s += (v - b) * (v - b); } if (s >= best) continue;
      for (let f = ta[i], fe = tb[i]; f < fe; f++) { if (f > s0 && f < s1) continue;
        let c = ex; if (touch) c += touchCost(db, f, touch); for (let k = 0, o = f * NF; k < NF && c < best; k++, o++) { const d = Q[k] - F[o]; c += d * d; }
        if (c < best) { best = c; bf = f; } } } }
  SB[0] = best; return bf;
}
export function searchMM(db, q, tags, cur = -1, stay = 0.12, touch = null, sub = stay * 0.4) {
  for (let k = 0; k < NF; k++) Qs[k] = q[k] * K[k];
  for (let k = 0; k < NF; k++) Qb[k] = Qs[BORD[k]];
  let bf = -1, curCost = 1e9; SB[0] = 1e9;
  if (cur >= 0) { const c = db.clips[db.clipOf[cur]]; if (tags[c.tag] != null && (c.loop || cur < c.s + c.n - 7)) { SB[1] = tags[c.tag]; let s = SB[1]; if (touch) s += touchCost(db, cur, touch); const F = db.feat; for (let k = 0, o = cur * NF; k < NF; k++) { const d = Qs[k] - F[o + k]; s += d * d; } curCost = s; SB[0] = s * (1 - stay) - sub; bf = cur; } }
  const s0 = cur >= 0 ? cur - 6 : -1, s1 = cur >= 0 ? cur + 7 : -1;   // el fotograma actual y sus vecinos no cuentan
  for (const tag in tags) { const t = db.byTag[tag]; if (!t) continue; SB[1] = tags[tag]; const f = scan(db, t, s0, s1, touch); if (f >= 0) bf = f; }
  return { f: bf, cost: SB[0], curCost };
}

// ---------- muestreo ----------
// pose en un fotograma fraccionario del clip de f (interpolación lineal normalizada): Q (88) y P (3)
export function sampleMM(db, f, Q, P) {
  const c = db.clips[db.clipOf[Math.min(db.N - 1, Math.max(0, Math.floor(f)))]], e = c.ps + c.n - 1; f += c.ps - c.s; let i = Math.floor(f), k = f - i, j = i + 1;
  if (i >= e) { if (c.loop) { j = c.ps; i = Math.min(i, e); } else { i = j = e; k = 0; } }
  sample2(db.quat, i * 88, j * 88, k, 1 / 32000, Q);
  const p = db.pel; for (let m = 0; m < 3; m++) P[m] = p[i * 3 + m] + (p[j * 3 + m] - p[i * 3 + m]) * k;
  return c;
}
export function sample2(A, a, b, k, sc, Q) {
  for (let m = 0; m < 88; m += 4) { let x0 = A[a + m], y0 = A[a + m + 1], z0 = A[a + m + 2], w0 = A[a + m + 3], x1 = A[b + m], y1 = A[b + m + 1], z1 = A[b + m + 2], w1 = A[b + m + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k, w = w0 + (w1 - w0) * k, n = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
    Q[m] = x * n; Q[m + 1] = y * n; Q[m + 2] = z * n; Q[m + 3] = w * n; }
}

// ---------- transiciones por inercia ----------
// Al cambiar de gesto no se mezclan dos poses (eso hacía patinar los pies y «derretía» el cuerpo): se salta al gesto nuevo
// y la diferencia con lo que se veía, con la velocidad que llevaba, se apaga sola en ~0,2 s como un muelle amortiguado.
export function makeInertia() { return { x: new Float32Array(NB * 3), v: new Float32Array(NB * 3), px: new Float32Array(3), pv: new Float32Array(3), on: false }; }
function logq(q, i, o, oi) { let x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.sqrt(x * x + y * y + z * z), a = s < 1e-5 ? 2 : 2 * Math.atan2(s, w) / s; o[oi] = x * a; o[oi + 1] = y * a; o[oi + 2] = z * a; }
const t1 = new Float64Array(4), t2 = new Float64Array(4), l1 = new Float64Array(3);
// out0/out1: lo que se veía (último y anterior); src0/src1: el gesto nuevo ahora y un instante antes; dt entre los dos
export function inertiaStart(I, out0, out1, src0, src1, dt, p0, p1, sp0, sp1) {
  I.on = true; const vm = 1 / Math.max(dt, 1e-3);
  for (let b = 0; b < NB; b++) { const i = b * 4, o = b * 3;
    t2[0] = -src0[i]; t2[1] = -src0[i + 1]; t2[2] = -src0[i + 2]; t2[3] = src0[i + 3]; qmul(t1, 0, out0, i, t2, 0); logq(t1, 0, I.x, o);
    t2[0] = -src1[i]; t2[1] = -src1[i + 1]; t2[2] = -src1[i + 2]; t2[3] = src1[i + 3]; qmul(t1, 0, out1, i, t2, 0); logq(t1, 0, l1, 0);
    for (let k = 0; k < 3; k++) { let v = (I.x[o + k] - l1[k]) * vm; I.v[o + k] = v > 9 ? 9 : v < -9 ? -9 : v; } }
  for (let k = 0; k < 3; k++) { I.px[k] = p0[k] - sp0[k]; const v = (I.px[k] - (p1[k] - sp1[k])) * vm; I.pv[k] = v > 2 ? 2 : v < -2 ? -2 : v; }
}
export function inertiaApply(I, Q, P, dt, half = 0.075) {
  if (!I.on) return; const y = 1.3863 / half, e = Math.exp(-y * dt); let m = 0;
  for (let b = 0; b < NB; b++) { const o = b * 3, i = b * 4;
    for (let k = 0; k < 3; k++) { const j1 = I.v[o + k] + I.x[o + k] * y; I.x[o + k] = e * (I.x[o + k] + j1 * dt); I.v[o + k] = e * (I.v[o + k] - j1 * y * dt); }
    const x = I.x[o], yy = I.x[o + 1], z = I.x[o + 2], a = Math.sqrt(x * x + yy * yy + z * z); if (a > m) m = a; if (a < 1e-4) continue;
    const s = Math.sin(a / 2) / a; t2[0] = x * s; t2[1] = yy * s; t2[2] = z * s; t2[3] = Math.cos(a / 2); qmul(t1, 0, t2, 0, Q, i); Q[i] = t1[0]; Q[i + 1] = t1[1]; Q[i + 2] = t1[2]; Q[i + 3] = t1[3]; }
  for (let k = 0; k < 3; k++) { const j1 = I.pv[k] + I.px[k] * y; I.px[k] = e * (I.px[k] + j1 * dt); I.pv[k] = e * (I.pv[k] - j1 * y * dt); P[k] += I.px[k]; m = Math.max(m, Math.abs(I.px[k])); }
  if (m < 0.002) I.on = false;
}

// ---------- trayectoria prevista ----------
// v: velocidad ahora; tv: la que pide el juego (joystick o IA); face: orientación; aim: hacia dónde va a mirar (null: hacia
// donde corre). Todo en ángulos del modelo (0 = +z, giro hacia +x). Rellena los 12 primeros rasgos de Q y la velocidad.
export function trajFeatures(Q, vx, vz, tvx, tvz, face, aim, tau = 0.2) {
  const cs = Math.cos(face), sn = Math.sin(face), lx = (x, z) => x * cs - z * sn, lz = (x, z) => x * sn + z * cs;
  let yaw = 0, t0 = 0; const ax = vx - tvx, az = vz - tvz;
  for (let k = 0; k < 3; k++) { const t = HORIZON[k], e = Math.exp(-t / tau), x = tvx * t + ax * tau * (1 - e), z = tvz * t + az * tau * (1 - e);
    Q[k * 2] = lx(x, z); Q[k * 2 + 1] = lz(x, z);
    const wx = tvx + ax * e, wz = tvz + az * e; let to = yaw;
    if (aim != null) to = wrap(aim - face); else if (Math.hypot(wx, wz) > 0.5) to = Math.atan2(lx(wx, wz), lz(wx, wz));
    yaw += wrap(to - yaw) * (1 - Math.exp(-(t - t0) * 9)); t0 = t; Q[6 + k * 2] = Math.sin(yaw); Q[6 + k * 2 + 1] = Math.cos(yaw); }
  Q[24] = lx(vx, vz); Q[26] = lz(vx, vz);
}

// ---------- pierna de dos huesos ----------
// Lleva el tobillo a (tx,ty,tz) girando muslo y gemelo; la rodilla se queda en su plano. H cadera, K rodilla, A tobillo
// (mundo o modelo, da igual). Escribe en out dos giros de mundo: q1 (para el muslo) y q2 (para el gemelo, tras q1).
// Devuelve siempre los mismos dos arrays (rodilla y tobillo): se leen al momento, no se guardan. Todo con escalares: con
// arrays pequeños eran ~1 KB de basura por pierna y fotograma.
const IKN = [0, 0, 0], IKE = [0, 0, 0], IKO = { knee: IKN, ankle: IKE }, ikr = new Float64Array(3);
const ln3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z) || 1e-6;
export function legIK(H, Kn, A, T, out, pole = null) {
  const hx = H[0], hy = H[1], hz = H[2], kx = Kn[0] - hx, ky = Kn[1] - hy, kz = Kn[2] - hz, sx = A[0] - Kn[0], sy = A[1] - Kn[1], sz = A[2] - Kn[2];
  let ux = T[0] - hx, uy = T[1] - hy, uz = T[2] - hz; const l1 = ln3(kx, ky, kz), l2 = ln3(sx, sy, sz), lt = ln3(ux, uy, uz), d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 2e-3, lt)); ux /= lt; uy /= lt; uz /= lt;
  // plano de la rodilla: el de ahora (o el que se pida), quitando la parte paralela al nuevo eje
  let bx, by, bz; if (pole) { bx = pole[0]; by = pole[1]; bz = pole[2]; } else { const f = l1 / (l1 + l2); bx = kx - (A[0] - hx) * f; by = ky - (A[1] - hy) * f; bz = kz - (A[2] - hz) * f; if (ln3(bx, by, bz) < 0.012) { bx = 0; by = 0.2; bz = 1; } }
  const k = bx * ux + by * uy + bz * uz; bx -= ux * k; by -= uy * k; bz -= uz * k; const bl = ln3(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
  const ca = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), sa = Math.sqrt(1 - ca * ca), nx = ux * l1 * ca + bx * l1 * sa, ny = uy * l1 * ca + by * l1 * sa, nz = uz * l1 * ca + bz * l1 * sa;
  IKN[0] = hx + nx; IKN[1] = hy + ny; IKN[2] = hz + nz; IKE[0] = hx + ux * d; IKE[1] = hy + uy * d; IKE[2] = hz + uz * d;
  const ln = ln3(nx, ny, nz); fromTo3(kx / l1, ky / l1, kz / l1, nx / ln, ny / ln, nz / ln, out, 0);
  qrot(ikr, 0, out, 0, sx, sy, sz); const lr = ln3(ikr[0], ikr[1], ikr[2]), ex = ux * d - nx, ey = uy * d - ny, ez = uz * d - nz, le = ln3(ex, ey, ez);
  fromTo3(ikr[0] / lr, ikr[1] / lr, ikr[2] / lr, ex / le, ey / le, ez / le, out, 4);
  return IKO;
}
export const fromTo = (a, b, o, i) => fromTo3(a[0], a[1], a[2], b[0], b[1], b[2], o, i);
function fromTo3(ax, ay, az, bx, by, bz, o, i) {
  const w = 1 + ax * bx + ay * by + az * bz; let x, y, z, q = w;
  if (w < 1e-6) { q = 0; if (Math.abs(ax) > Math.abs(az)) { x = -ay; y = ax; z = 0; } else { x = 0; y = -az; z = ay; } } else { x = ay * bz - az * by; y = az * bx - ax * bz; z = ax * by - ay * bx; }
  const n = 1 / (Math.sqrt(x * x + y * y + z * z + q * q) || 1); o[i] = x * n; o[i + 1] = y * n; o[i + 2] = z * n; o[i + 3] = q * n;
}

export const conAt = (db, f) => { const g = Math.max(0, Math.min(db.N - 1, Math.floor(f))), c = db.clips[db.clipOf[g]]; return db.con[g - c.s + c.ps]; };
