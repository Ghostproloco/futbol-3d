// Futbolista realista con esqueleto (cuerpo CC0 "Universal Base Characters" de Quaternius, assets/players/LICENCIA.txt).
// Movimiento por capas, de abajo arriba:
//  1. Captura de movimiento de locomoción (parado, andar, trotar, esprintar) mezclada por velocidad y sincronizada con
//     la zancada del juego (p.phase).
//  2. Acciones capturadas (assets/players/anims.json): golpeos reales de la base de datos CMU (tiros y pases, con
//     versión de pierna izquierda reflejada), entrada en plancha, caídas, levantarse, saque del portero, celebraciones.
//     Cada acción se ajusta al tiempo del juego: el contacto del clip coincide con el instante en que sale el balón.
//  3. Pose procedural de models.js para lo que no tiene captura (regates, controles, porteros en estirada,
//     cabezazos, saques de banda, correr de lado o de espaldas). El esqueleto invisible se copia a los huesos.
// La ropa se pinta en el shader por zonas del cuerpo (camiseta, pantalón, medias, botas), con tela sin los músculos de la
// textura y un poco hinchada; la piel se tiñe al tono de cada jugador; el pelo es una capa que sigue la forma real de la
// cabeza (corto, rapado, afro, cresta, degradado...) y la barba se pinta sobre la cara.
import * as THREE from '../lib/three.module.min.js';
import { STRIKE_FOLLOW } from './motion.js';   // lo que dura el gesto tras el contacto: el mismo valor que usa el juego
import { GLTFLoader } from '../lib/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../lib/addons/SkeletonUtils.js';
import { loadMM } from './mm-load.js';
import { makeBody, stepMM, solve, mmSource, actSource, clipSource, PAR } from './bodydrive.js';
import { actFor, saveFor, trapFor } from './acts.js';
import { designFor, teamTexture, backTexture, releaseDecal } from './kitdesign.js';

const URL_GLB = new URL('../assets/players/jugador.glb', import.meta.url).href;
const URL_ANIM = new URL('../assets/players/anims.json', import.meta.url).href;
const URL_MM = new URL('../assets/players/mm.bin', import.meta.url).href;   // v117: base de motion matching (js/mm.js)
const URL_LOD = new URL('../assets/players/jugador-lod.bin', import.meta.url).href;   // v81: índices simplificados (2 512 triángulos)
// Zonas del cuerpo (atributo aRegion)
const R = { head: 0, neck: 1, torso: 2, upper: 3, fore: 4, hand: 5, hips: 6, thigh: 7, shin: 8, foot: 9 };
const regionOf = n => /^Head/.test(n) ? R.head : /neck/.test(n) ? R.neck : /spine|clavicle/.test(n) ? R.torso
  : /upperarm/.test(n) ? R.upper : /lowerarm/.test(n) ? R.fore : /hand|index|middle|pinky|ring|thumb/.test(n) ? R.hand
  : /pelvis/.test(n) ? R.hips : /thigh/.test(n) ? R.thigh : /calf/.test(n) ? R.shin : /foot|ball/.test(n) ? R.foot : R.torso;

// Hueso <- articulación del esqueleto procedural (models.js)
const MAP = [
  ['pelvis', 'pelvis'], ['spine_01', 'spine'], ['spine_02', 'spine'], ['spine_03', 'upper'],
  ['clavicle_l', 'upper'], ['clavicle_r', 'upper'], ['neck_01', 'neck'], ['Head', 'head'],
  ['upperarm_l', 'arms0'], ['lowerarm_l', 'elbows0'], ['hand_l', 'wrists0'],
  ['upperarm_r', 'arms1'], ['lowerarm_r', 'elbows1'], ['hand_r', 'wrists1'],
  ['thigh_l', 'legs0'], ['calf_l', 'knees0'], ['foot_l', 'feet0'], ['ball_l', 'toes0'],
  ['thigh_r', 'legs1'], ['calf_r', 'knees1'], ['foot_r', 'feet1'], ['ball_r', 'toes1'],
];
// v49: andar, trotar y correr con captura real (CMU 07_01, 16_35, 09_01); el esprint sigue siendo el de Quaternius.
// Hacia atrás y de lado también con captura (143_39, 141_33 y su reflejo), mezclados según la dirección de marcha.
const KICKS = ['10_01', '10_02', '10_03', '10_05', '10_06', '11_01'];
const SHOT_KICKS = ['10_02', '10_03', '10_05', '10_06', '11_01', 'AR09', 'AR10', 'AR11'], PASS_KICKS = ['10_01', '10_05', '10_03', 'AR08', 'AR08'];
// v82: capturas de fútbol de Anderson Rohr (pack «Soccer», uso comercial permitido): golpeos (AR09 empeine, AR10/AR11
// penaltis con carrerilla, AR08 pase con el interior), saque de banda, celebraciones, tarjeta del árbitro, portero
// preparado y defensa de cara. Ver LICENCIAS.md: sólo se publica lo convertido, nunca el pack original.
const AR_CELE = { 4: 'AR_Cele_Knee', 6: 'AR_Cele_Arms', 1: 'AR_Cele_Jump' };
const pingPong = (t, d) => { const u = t % (2 * d); return u < d ? u : 2 * d - u; };
export const arCele = p => !!(BASE && AR_CELE[p.celeType | 0] && BASE.clips[AR_CELE[p.celeType | 0]]);

let BASE = null;
// v117: la base de motion matching se prepara aparte (js/mm-load.js, en un trabajador): si tarda, falla o llega rota, el
// juego arranca igual con los ciclos de siempre y la base se engancha en cuanto esté, aunque sea a mitad de partido.
// Si la descarga falla se reintenta una vez, ya con el juego en marcha.
const MM_WAIT = 5000, mmTry = () => loadMM(URL_MM).catch(e => { console.warn('mm.bin', e); return null; }), mmP = mmTry();
const mmSoon = Promise.race([mmP, new Promise(r => setTimeout(r, MM_WAIT, null))]);
export const skinReady = Promise.all([new GLTFLoader().loadAsync(URL_GLB, e => globalThis.__boot && globalThis.__boot.set(0.15 + 0.65 * Math.min(1, e.loaded / (e.total || 1150000)))), fetch(URL_ANIM).then(r => r.json()), fetch(URL_LOD).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), mmSoon])
  .then(([g, a, lod, mm]) => { const base = prepare(g, a, lod, mm); if (!mm) mmP.then(late => late || new Promise(r => setTimeout(r, 4000)).then(mmTry)).then(late => { if (late) { base.mm = late; base.off = late.off; } }); return base; }).catch(e => { console.warn('jugador.glb', e); return null; });
export const skinLoaded = () => !!BASE;

const M = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);   // ejes del juego -> modelo
const MI = M.clone().invert();

// v117: clips planos (ya no pasan por el mezclador de Three.js): ver js/bodydrive.js
function clipsFrom(data) {
  const out = {};
  for (const c of data.clips) out[c.name] = { name: c.name, duration: c.d, fps: c.fps, n: Math.round(c.d * c.fps) + 1, loop: !!c.loop, q: Int16Array.from(c.q), p: Int16Array.from(c.p), userData: { contact: c.contact } };
  return out;
}

// v91: caída de la tela. El cuerpo es un modelo desnudo y musculado: pintar la ropa encima marcaba pectorales,
// abdominales y glúteos. Aquí, una vez al cargar, se alisa la malla en las zonas de ropa (suavizado laplaciano con los
// bordes fijos en cuello, brazos y piernas) y cada vértice sólo puede salir hacia fuera: la tela rellena los huecos entre
// músculos y queda holgada, como una camiseta de verdad. Se guarda el desplazamiento (aCloth) y la normal lisa (aClothN).
function clothDrape(geo, reg) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count;
  const isCloth = i => { const r = reg[i], y = pos.getY(i), ax = Math.abs(pos.getX(i));
    return r === R.torso || r === R.hips || (r === R.neck && y < 1.47) || ((r === R.upper || r === R.fore) && ax < 0.34) || (r === R.thigh && y > 0.7) || r === R.foot; };   // v92: el pie también, para que la bota tape los dedos
  // vértices duplicados en las costuras de UV: se unen por posición
  const key = i => Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
  const uid = new Int32Array(n), map = new Map(); let U = 0;
  for (let i = 0; i < n; i++) { const k = key(i); let u = map.get(k); if (u === undefined) { u = U++; map.set(k, u); } uid[i] = u; }
  const P = new Float32Array(U * 3), N0 = new Float32Array(U * 3), cl = new Uint8Array(U), rg = new Uint8Array(U);
  for (let i = 0; i < n; i++) { const u = uid[i]; P[u * 3] = pos.getX(i); P[u * 3 + 1] = pos.getY(i); P[u * 3 + 2] = pos.getZ(i);
    N0[u * 3] += nor.getX(i); N0[u * 3 + 1] += nor.getY(i); N0[u * 3 + 2] += nor.getZ(i); if (isCloth(i)) cl[u] = 1; rg[u] = reg[i]; }
  const nb = Array.from({ length: U }, () => new Set()), idx = geo.index ? geo.index.array : null, T = idx ? idx.length : n;
  const vi = t => uid[idx ? idx[t] : t];
  for (let t = 0; t < T; t += 3) { const a = vi(t), b = vi(t + 1), c = vi(t + 2); nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const nbA = nb.map(x => Int32Array.from(x)), S = P.slice(), tmp = new Float32Array(U * 3);
  for (let it = 0; it < 45; it++) {
    for (let u = 0; u < U; u++) { if (!cl[u]) { tmp[u * 3] = S[u * 3]; tmp[u * 3 + 1] = S[u * 3 + 1]; tmp[u * 3 + 2] = S[u * 3 + 2]; continue; }
      const L = nbA[u]; let x = 0, y = 0, z = 0; for (const v of L) { x += S[v * 3]; y += S[v * 3 + 1]; z += S[v * 3 + 2]; }
      const k = 1 / L.length; tmp[u * 3] = 0.4 * S[u * 3] + 0.6 * x * k; tmp[u * 3 + 1] = 0.4 * S[u * 3 + 1] + 0.6 * y * k; tmp[u * 3 + 2] = 0.4 * S[u * 3 + 2] + 0.6 * z * k; }
    S.set(tmp);
  }
  // desplazamiento: sólo hacia fuera (rellena huecos), más una holgura base; los pantalones se abren hacia el bajo
  const off = new Float32Array(U * 3), Q = new Float32Array(U * 3);
  for (let u = 0; u < U; u++) {
    if (!cl[u]) { Q[u * 3] = P[u * 3]; Q[u * 3 + 1] = P[u * 3 + 1]; Q[u * 3 + 2] = P[u * 3 + 2]; continue; }
    let nx = N0[u * 3], ny = N0[u * 3 + 1], nz = N0[u * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const dx = S[u * 3] - P[u * 3], dy = S[u * 3 + 1] - P[u * 3 + 1], dz = S[u * 3 + 2] - P[u * 3 + 2];
    const y = P[u * 3 + 1], r = rg[u];
    let d = Math.max(0, dx * nx + dy * ny + dz * nz);
    const shorts = r === R.thigh || (r === R.hips && y < 0.98);
    let base = r === R.upper || r === R.fore ? 0.009 : shorts ? 0.012 + 0.022 * Math.min(1, Math.max(0, (0.86 - y) / 0.15)) : 0.015;
    if (r === R.hips && y >= 0.98) base += 0.01 * Math.min(1, (1.06 - y) / 0.08);       // la camiseta cae por encima del pantalón
    if (r === R.neck) base = 0.006;
    if (r === R.foot) { base = 0.003; if (ny < -0.4) { d = 0; base = 0; } }   // la suela se queda en el suelo
    d = Math.min(d, 0.05) + base;
    off[u * 3] = nx * d; off[u * 3 + 1] = r === R.foot ? 0 : ny * d * 0.3; off[u * 3 + 2] = nz * d;
    Q[u * 3] = P[u * 3] + off[u * 3]; Q[u * 3 + 1] = P[u * 3 + 1] + off[u * 3 + 1]; Q[u * 3 + 2] = P[u * 3 + 2] + off[u * 3 + 2];
  }
  // normales lisas de la tela (de la malla alisada) para que la luz no dibuje los músculos
  const SN = new Float32Array(U * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < T; t += 3) { const a = vi(t), b = vi(t + 1), c = vi(t + 2);
    A.set(S[b * 3] - S[a * 3], S[b * 3 + 1] - S[a * 3 + 1], S[b * 3 + 2] - S[a * 3 + 2]); B.set(S[c * 3] - S[a * 3], S[c * 3 + 1] - S[a * 3 + 1], S[c * 3 + 2] - S[a * 3 + 2]); C.crossVectors(A, B);
    for (const v of [a, b, c]) { SN[v * 3] += C.x; SN[v * 3 + 1] += C.y; SN[v * 3 + 2] += C.z; } }
  const aOff = new Float32Array(n * 3), aN = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = uid[i]; if (!cl[u]) continue;
    aOff[i * 3] = off[u * 3]; aOff[i * 3 + 1] = off[u * 3 + 1]; aOff[i * 3 + 2] = off[u * 3 + 2];
    let x = SN[u * 3], y = SN[u * 3 + 1], z = SN[u * 3 + 2]; const l = Math.hypot(x, y, z) || 1;
    // misma orientación que la normal original (por si el orden de los triángulos va al revés)
    if (x * N0[u * 3] + y * N0[u * 3 + 1] + z * N0[u * 3 + 2] < 0) { x = -x; y = -y; z = -z; }
    aN[i * 3] = x / l; aN[i * 3 + 1] = y / l; aN[i * 3 + 2] = z / l; }
  geo.setAttribute('aCloth', new THREE.BufferAttribute(aOff, 3));
  geo.setAttribute('aClothN', new THREE.BufferAttribute(aN, 3));
}

function prepare(gltf, animData, lodBuf, mm) {
  const src = gltf.scene; src.updateMatrixWorld(true);
  const meshes = []; src.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const body = meshes.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
  const skel = body.skeleton, names = skel.bones.map(b => b.name);
  // zona de cada vértice según el hueso que más lo mueve
  const geo = body.geometry;
  for (const k of ['position', 'normal']) {                // sin cuantizar (el shader usa la posición real en metros)
    const a = geo.attributes[k]; if (a.normalized || !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let j = 0; j < 3; j++) f[i * 3 + j] = a.getComponent(i, j); geo.setAttribute(k, new THREE.BufferAttribute(f, 3)); }
  }
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = si.count, reg = new Float32Array(n);
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > bw) { bw = w; best = si.getComponent(i, j); } } reg[i] = regionOf(names[best]); }
  geo.setAttribute('aRegion', new THREE.BufferAttribute(reg, 1));
  clothDrape(geo, reg);
  for (const m of meshes) { m.frustumCulled = false; }
  const clips = clipsFrom(animData);
  // pose de referencia = la del esqueleto procedural en reposo: brazos colgando, palmas hacia dentro
  const restWorld = {}; for (const b of skel.bones) restWorld[b.name] = b.getWorldQuaternion(new THREE.Quaternion());
  const down = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3();
  for (const s of ['l', 'r']) {
    const ua = src.getObjectByName('upperarm_' + s), fa = src.getObjectByName('lowerarm_' + s);
    ua.getWorldPosition(a); fa.getWorldPosition(c); dir.subVectors(c, a).normalize();
    const swq = new THREE.Quaternion().setFromUnitVectors(dir, down);
    for (const nm of ['upperarm_', 'lowerarm_', 'hand_']) restWorld[nm + s] = swq.clone().multiply(restWorld[nm + s]);
  }
  const K = {}; for (const [bn] of MAP) K[bn] = MI.clone().multiply(restWorld[bn]);
  const pelvis = src.getObjectByName('pelvis');
  // v81: malla lejana. Los mismos vértices (piel, colores y zonas idénticos) con un índice simplificado con
  // meshoptimizer (12 566 → 2 512 triángulos, error 0,24 %): cambiar de una a otra no mueve nada, sólo quita detalle.
  let lodGeo = null;
  if (lodBuf && lodBuf.byteLength % 6 === 0) { const ix = new Uint16Array(lodBuf); let ok = true; for (let i = 0; i < ix.length; i++) if (ix[i] >= geo.attributes.position.count) { ok = false; break; }
    if (ok) { lodGeo = new THREE.BufferGeometry(); for (const k in geo.attributes) lodGeo.setAttribute(k, geo.attributes[k]); lodGeo.setIndex(new THREE.BufferAttribute(ix, 1)); } }
  // v117: huesos en el orden de las poses planas y su posición local de reposo (para saber dónde cae cada pie)
  const order = animData.bones, off = order.map(n => src.getObjectByName(n).position.toArray());
  const jointOf = Object.fromEntries(MAP), procJ = order.map(n => jointOf[n]);
  BASE = { lodGeo, tpl: src, clips, K, mm, order, off: mm ? mm.off : off, procJ, procK: order.map(n => K[n]), pelvisRest: pelvis.position.clone() };
  return BASE;
}

// ---------- materiales ----------
const PAT = { solid: 0, stripes: 1, hoops: 2, halves: 3, centre: 4, band: 5, sash: 6, sleeves: 7, pinstripes: 8, thinhoops: 9, fade: 10, chevron: 11, quarters: 12, panels: 13, diagonal: 14 };
const lum = h => { const c = new THREE.Color(h); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
// Pelo por estilo (HAIR_NAMES de models.js): frente (altura del nacimiento delante), nuca, grosor, volumen arriba,
// lados (0 = igual que arriba, 1 = rapados), cresta (sólo una franja central), rizo (textura)
const HAIR = [
  { f: 1.752, b: 1.615, t: 0.009, top: 0.5, side: 0.25, curl: 0 },  // Corto
  { f: 1.745, b: 1.62, t: 0.0035, top: 0, side: 0, curl: 0 },       // Rapado
  { f: 1.735, b: 1.60, t: 0.03, top: 1.3, side: 0, curl: 1 },       // Afro
  { f: 1.74, b: 1.53, t: 0.02, top: 0.4, side: 0, curl: 0 },        // Melena
  { f: 1.742, b: 1.60, t: 0.012, top: 0.3, side: 0, curl: 0 },      // Moño
  { f: 1.745, b: 1.62, t: 0.03, top: 0.8, side: 1, curl: 0, mohawk: 1 },   // Cresta
  { f: 1.738, b: 1.60, t: 0.026, top: 0.8, side: 0.3, curl: 1 },    // Rizos
  { f: 9, b: 9, t: 0, top: 0, side: 0, curl: 0 },                   // Calvo
  { f: 1.74, b: 1.58, t: 0.014, top: 0.4, side: 0, curl: 2 },       // Trenzas
  { f: 1.742, b: 1.62, t: 0.022, top: 1.2, side: 0.7, curl: 0 },    // Tupé
  { f: 1.742, b: 1.62, t: 0.014, top: 0.9, side: 0.9, curl: 0 },    // Degradado
  { f: 1.74, b: 1.62, t: 0.02, top: 1.0, side: 0.9, curl: 1 },      // Rizos con degradado
  { f: 1.738, b: 1.57, t: 0.026, top: 0.6, side: 0, curl: 2 },      // Rastas
  { f: 1.744, b: 1.615, t: 0.012, top: 0.7, side: 0.4, curl: 0 },   // Raya al lado
  { f: 1.735, b: 1.55, t: 0.032, top: 0.8, side: 0, curl: 1 },      // Rizos largos
  { f: 1.742, b: 1.54, t: 0.016, top: 0.5, side: 0.5, curl: 0 },    // Mullet
  { f: 1.742, b: 1.60, t: 0.015, top: 0.5, side: 0.1, curl: 0 },    // (16) melena corta clásica
];
const VERT = `attribute float aRegion;\nattribute vec3 aCloth;\nattribute vec3 aClothN;\nflat varying float vReg;\nvarying vec3 vBind;\nvarying vec3 vBN;\nuniform vec4 uHair;\nuniform vec4 uHair2;\nuniform vec4 uFace;\n
float hairMask(vec3 P) {
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  { float ax = abs(P.x), fr = smoothstep(0.0, 0.05, P.z);                 // v106: entradas en las sienes y borde menos recto
    line += fr * (0.0035 + 0.009 * uHair2.y) * exp(-(ax - 0.045) * (ax - 0.045) / 0.0004) - fr * 0.004 * smoothstep(0.05, 0.075, ax) + fr * 0.002 * (1.0 - smoothstep(0.0, 0.03, ax)); }
  float m = smoothstep(line - 0.005, line + 0.005, P.y);
  if (abs(P.x) > 0.062 && P.z > -0.05 && P.y < 1.70) m *= 0.0;           // orejas y patillas
  if (uHair2.w > 0.5) m *= smoothstep(0.034, 0.026, abs(P.x));             // cresta
  return m;
}
float hairMaskV(vec3 P) {                    // para el volumen: borde más suave (la cabeza tiene pocos vértices)
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  { float ax = abs(P.x), fr = smoothstep(0.0, 0.05, P.z);                 // v106: entradas en las sienes y borde menos recto
    line += fr * (0.0035 + 0.009 * uHair2.y) * exp(-(ax - 0.045) * (ax - 0.045) / 0.0004) - fr * 0.004 * smoothstep(0.05, 0.075, ax) + fr * 0.002 * (1.0 - smoothstep(0.0, 0.03, ax)); }
  float m = smoothstep(line - 0.01, line + 0.03, P.y);
  m *= 1.0 - smoothstep(0.055, 0.075, abs(P.x)) * step(-0.05, P.z) * (1.0 - smoothstep(1.68, 1.72, P.y));
  if (uHair2.w > 0.5) m *= smoothstep(0.04, 0.02, abs(P.x));
  return m;
}\n`;
const FRAG = `flat varying float vReg;\nvarying vec3 vBind;\nvarying vec3 vBN;\nuniform vec3 uC1,uC2,uC3,uShorts,uSocks,uBoot,uBoot2,uSkin,uGlove,uHairC;\nuniform vec2 uDirt;\nuniform float uCap,uPat,uSleeve,uNumOn,uBeard,uTat,uCollar,uTone,uDecal,uMouth,uSweat;\nuniform vec4 uSkinF;\nuniform vec4 uHair;\nuniform vec4 uHair2;\nuniform sampler2D uNum;\nuniform sampler2D uTeam;\n
float hash3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float hairMask(vec3 P) {
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  { float ax = abs(P.x), fr = smoothstep(0.0, 0.05, P.z);                 // v106: entradas en las sienes y borde menos recto
    line += fr * (0.0035 + 0.009 * uHair2.y) * exp(-(ax - 0.045) * (ax - 0.045) / 0.0004) - fr * 0.004 * smoothstep(0.05, 0.075, ax) + fr * 0.002 * (1.0 - smoothstep(0.0, 0.03, ax)); }
  float m = smoothstep(line - 0.005, line + 0.005, P.y + (hash3(floor(P * 260.0)) - 0.5) * 0.004);
  if (abs(P.x) > 0.062 && P.z > -0.05 && P.y < 1.70) m *= 0.0;
  if (uHair2.w > 0.5) m *= smoothstep(0.034, 0.026, abs(P.x));
  return m;
}\n`;
const FRAG_COLOR = `
  float rg = floor(vReg + 0.5);
  vec3 P = vBind;
  float cloth = 0.0; vec3 col = diffuseColor.rgb * uSkin;               // piel: textura teñida al tono del jugador
  vec3 shirt = uC1;
  int pt = int(uPat + 0.5);
  if (pt == 1 && fract(P.x * 7.0 + 0.25) < 0.45) shirt = uC2;
  else if (pt == 2 && fract(P.y * 6.5) < 0.4) shirt = uC2;
  else if (pt == 3 && P.x > 0.0) shirt = uC2;
  else if (pt == 4 && abs(P.x) < 0.065) shirt = uC2;
  else if (pt == 5 && P.y > 1.2 && P.y < 1.27) shirt = uC2;
  else if (pt == 6 && P.z > 0.0 && abs(P.x - (P.y - 1.24) * 0.9) < 0.06) shirt = uC2;
  else if (pt == 8 && fract(P.x * 16.0 + 0.5) < 0.13) shirt = uC2;                         // rayas finas
  else if (pt == 9 && fract(P.y * 13.0) < 0.3) shirt = uC2;                                // aros finos
  else if (pt == 10) shirt = mix(uC2, uC1, smoothstep(1.0, 1.42, P.y));                   // degradado
  else if (pt == 11 && P.z > 0.0 && abs((1.37 - P.y) - abs(P.x) * 0.8) < 0.035) shirt = uC2;   // pico en el pecho
  else if (pt == 12 && ((P.x > 0.0) != (P.y > 1.24))) shirt = uC2;                        // cuartos
  else if (pt == 13 && abs(vBN.x) > 0.72) shirt = uC2;                                    // paneles laterales
  else if (pt == 14 && fract((P.x * 0.8 + P.y) * 5.5) < 0.4) shirt = uC2;                 // rayas diagonales
  // v91: trama sutil del tejido (como las camisetas de ahora): franjas tono sobre tono, diagonal, ondas o degradado
  { int tn = int(uTone + 0.5); float tone = 1.0;
    if (tn == 1) tone = 0.95 + 0.05 * step(0.5, fract(P.x * 9.0));
    else if (tn == 2) tone = 0.955 + 0.045 * step(0.5, fract((P.x + P.y) * 26.0));
    else if (tn == 3) tone = 0.95 + 0.05 * smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(P.x * 55.0 + sin(P.y * 22.0) * 2.2));
    else if (tn == 4) tone = mix(0.86, 1.0, smoothstep(0.98, 1.32, P.y));
    shirt *= tone; }
  vec3 sleeve = pt == 7 ? uC2 : (pt == 1 || pt == 8 || pt == 14 || pt == 6 || pt == 11 || pt == 4) ? uC1 : shirt;
  // cuello: redondo, de pico (corte en V delante) o polo (más ancho, con tapeta y botones)
  float cn = 1.475, cband = uCollar > 1.5 ? 0.022 : 0.012;
  float vcut = (uCollar > 0.5 && uCollar < 1.5 && P.z > 0.02) ? cn - max(0.0, 0.08 - abs(P.x) * 1.8) : 9.0;
  if (rg < 0.5) {                                                        // cabeza: pelo y barba
    float hm = hairMask(P);
    float n = hash3(floor(P * (uHair2.z > 1.5 ? vec3(60.0, 18.0, 60.0) : uHair2.z > 0.5 ? vec3(130.0) : vec3(420.0, 90.0, 420.0))));
    vec3 hc = uHairC * (0.72 + 0.4 * n);
    // v106: detalles de piel propios de cada jugador (genéricos, sacados de su número y nombre): mejillas sonrosadas,
    // ojeras, sombra de barba de un par de días y algún lunar. La piel también se oscurece un poco hacia la mandíbula.
    if (P.z > 0.0) { float ax = abs(P.x);
      float ck = exp(-((ax - 0.046) * (ax - 0.046)) / 0.00022 - ((P.y - 1.664) * (P.y - 1.664)) / 0.00016);
      col = mix(col, col * vec3(1.10, 0.86, 0.84), uSkinF.x * ck * 0.55);
      float nt = exp(-(P.x * P.x) / 0.00006 - ((P.y - 1.652) * (P.y - 1.652)) / 0.00008) * smoothstep(0.1, 0.12, P.z);
      col = mix(col, col * vec3(1.06, 0.9, 0.88), uSkinF.x * nt * 0.4);
      float ue = exp(-((ax - 0.032) * (ax - 0.032)) / 0.00012 - ((P.y - 1.687) * (P.y - 1.687)) / 0.00002);
      col *= 1.0 - uSkinF.w * ue * 0.16;
      col *= 0.94 + 0.06 * smoothstep(1.585, 1.64, P.y);
      if (uSkinF.y > 0.01 && uBeard < 0.5 && P.y < 1.662 && P.y > 1.578) {
        float area = smoothstep(0.074, 0.05, ax - (P.y - 1.58) * 0.15) * (1.0 - step(ax, 0.026) * step(1.617, P.y) * step(P.y, 1.637))
                   * (1.0 - smoothstep(0.03, 0.0, ax) * smoothstep(1.645, 1.655, P.y));
        float dots = step(0.5, hash3(floor(P * 900.0)));
        col = mix(col, uHairC * 0.6 + col * 0.25, uSkinF.y * area * (0.25 + 0.3 * dots)); }
      if (uSkinF.z > 0.5) { vec2 mp = vec2((fract(uSkinF.z * 7.31) > 0.5 ? 1.0 : -1.0) * (0.024 + fract(uSkinF.z * 5.13) * 0.028), 1.612 + fract(uSkinF.z * 3.17) * 0.06);
        vec2 d = vec2(P.x, P.y) - mp; col = mix(col, col * vec3(0.45, 0.36, 0.32), smoothstep(0.0000065, 0.000003, dot(d, d))); } }
    if (uBeard > 0.5 && P.z > 0.02 && P.y < 1.668 && P.y > 1.575) {
      float lips = step(abs(P.x), 0.026) * step(1.618, P.y) * step(P.y, 1.636);
      float bm = uBeard < 1.5 ? 0.35 : uBeard < 2.5 ? step(abs(P.x), 0.032) * step(P.y, 1.62) * 0.9
               : uBeard < 3.5 ? 0.7 * smoothstep(1.652, 1.638, P.y + max(0.0, 0.03 - abs(P.x)) * 0.0)
               : step(abs(P.x), 0.034) * step(1.633, P.y) * step(P.y, 1.645) * 0.85;
      bm *= (1.0 - lips) * smoothstep(0.072, 0.05, abs(P.x) - (P.y - 1.58) * 0.15) * (0.55 + 0.6 * hash3(floor(P * 700.0)));
      col = mix(col, uHairC * 0.75 + col * 0.1, clamp(bm, 0.0, 1.0));
    }
    // v102: boca abierta (gritar, celebrar, protestar, respirar fuerte): hueco oscuro con un filo de dientes arriba
    if (uMouth > 0.02 && P.z > 0.06) {
      float cy = 1.627 - 0.005 * uMouth, ry = 0.0025 + 0.011 * uMouth, rx = 0.016 + 0.004 * uMouth;
      float d = (P.x * P.x) / (rx * rx) + (P.y - cy) * (P.y - cy) / (ry * ry);
      if (d < 1.0) { float teeth = smoothstep(cy + ry * 0.35, cy + ry * 0.75, P.y) * step(0.35, uMouth);
        col = mix(vec3(0.16, 0.04, 0.05), vec3(0.72, 0.66, 0.56), teeth * 0.8); }
      else if (d < 1.6) col *= 0.82;                                      // labios
    }
    col = mix(col, hc, hm);
  }
  else if (rg < 2.5) {                                                   // cuello y torso: escote redondo independiente de la malla
    float cnv = min(cn, vcut);
    float rr = length(vec2(P.x, P.z + 0.012));
    float cd = (P.y - cnv) - max(0.0, rr - 0.068) * 2.6;
    if (cd < 0.0) { cloth = 1.0; col = cd > -cband ? uC3 : shirt;
      if (uCollar > 1.5 && P.z > 0.0 && abs(P.x) < 0.013 && cd > -0.1) { col = uC3;            // tapeta del polo con dos botones
        vec2 b1 = vec2(P.x, cd + 0.045), b2 = vec2(P.x, cd + 0.075);
        if (dot(b1, b1) < 0.000025 || dot(b2, b2) < 0.000025) col = mix(uC3, vec3(0.92), 0.6); } } }
  else if (rg < 4.5) { float ax = abs(P.x); if (uCap > 0.5 && P.x > 0.0 && ax > 0.252 && ax < 0.292) { cloth = 1.0;      // v92: brazalete de capitán (brazo izquierdo)
      col = (ax < 0.257 || ax > 0.287) ? vec3(0.08) : vec3(1.0, 0.8, 0.12); }
    else if (ax < uSleeve) { col = ax > uSleeve - 0.024 ? (ax > uSleeve - 0.016 && ax < uSleeve - 0.010 ? uC1 : uC3) : sleeve; cloth = 1.0; }
    // v48: tatuajes (1 manga en el brazo derecho, 2 los dos brazos, 3 sólo antebrazo izquierdo): tinta con motivo propio
    // v103: más estilos, todos genéricos (4 brazalete tribal en el bíceps, 5 dos aros con puntos en los antebrazos, 6 manga entera de
    // motivos geométricos con estrella en el hombro). No copian tatuajes de nadie.
    else if (uTat > 0.5) {
      bool arm = uTat < 1.5 ? P.x < 0.0 : uTat < 2.5 ? true : uTat < 3.5 ? (P.x > 0.0 && ax > 0.46) : uTat < 4.5 ? true : uTat < 5.5 ? ax > 0.47 : true;
      if (arm && ax < 0.655) {
        float a = atan(P.z, P.y - 1.42), ink = 0.0;
        float edge = smoothstep(uSleeve, uSleeve + 0.03, ax) * smoothstep(0.655, 0.62, ax);
        if (uTat < 3.5) {
          float w = sin(ax * 95.0 + sin(a * 3.0) * 2.2) * sin(a * 5.0 + ax * 40.0);
          float ring = smoothstep(0.012, 0.0, abs(fract(ax * 11.0) - 0.5) - 0.44);
          ink = max(smoothstep(0.35, 0.6, abs(w)), ring * 0.8) * edge;
        } else if (uTat < 4.5) {                                          // brazalete tribal con puntas
          float c = 0.385, spike = 0.012 + 0.014 * pow(abs(sin(a * 4.0)), 3.0);
          ink = smoothstep(0.004, 0.0, abs(ax - c) - spike) * step(uSleeve + 0.01, ax);
        } else if (uTat < 5.5) {                                          // dos aros finos con una fila de puntos en el antebrazo
          float lineA = smoothstep(0.004, 0.0, abs(ax - 0.530) - 0.004), lineB = smoothstep(0.004, 0.0, abs(ax - 0.570) - 0.004);
          vec2 dq = vec2((ax - 0.550) * 160.0, fract(a * 2.5) - 0.5);
          ink = lineA + lineB + smoothstep(0.30, 0.18, length(dq));
        } else {                                                          // manga geométrica + estrella
          vec2 q = vec2(ax * 26.0, a * 1.6); vec2 f = abs(fract(q) - 0.5);
          float tri = smoothstep(0.09, 0.0, abs(f.x + f.y - 0.38)) + step(f.x + f.y, 0.12) * 0.9;
          vec2 sq = vec2((ax - 0.40) * 40.0, sin(a - 0.4) * 1.2); float r = length(sq), th = atan(sq.y, sq.x);
          float star = smoothstep(0.05, -0.05, r - 0.32 - 0.16 * cos(th * 5.0));
          ink = max(tri * edge, star * step(uSleeve + 0.005, ax));
        }
        col = mix(col, vec3(0.05, 0.06, 0.09) + col * 0.15, ink * 0.78);
      } } }
  else if (rg < 5.5) { if (uGlove.r >= 0.0) { col = uGlove; cloth = 0.6; } }
  else if (rg < 6.5) { cloth = 1.0; col = P.y > 1.0 ? shirt : (P.y > 0.975 ? uC3 : uShorts);
    if (P.y <= 0.975 && abs(vBN.x) > 0.8) col = uC2 == uShorts ? uC3 : uC2; }
  else if (rg < 7.5) { if (P.y > 0.69) { col = P.y < 0.708 ? uC3 : uShorts; cloth = 1.0;
    if (P.y >= 0.708 && abs(vBN.x) > 0.8) col = uC2 == uShorts ? uC3 : uC2; } }
  else if (rg < 8.5) { if (P.y < 0.48) { cloth = 1.0; col = uSocks;
    if (P.y > 0.462) col = mix(uSocks, uC3, 0.85); else if ((P.y > 0.438 && P.y < 0.446) || (P.y > 0.452 && P.y < 0.458)) col = uC2 == uSocks ? uC3 : uC2; } }
  else if (P.y > 0.092) { cloth = 1.0; col = uSocks; }                 // v92: tobillo con la media (sin dientes en el borde)
  else { cloth = 1.0; col = uBoot;                                     // v92: bota de dos colores (franja lateral, talón y suela)
    if (P.y < 0.012) col = vec3(0.05); else if (P.y < 0.024) col = uBoot * 0.72;
    else if (abs(vBN.x) > 0.55 && P.y > 0.034 && P.y < 0.052 + vBN.z * 0.02) col = uBoot2;
    else if (vBN.z < -0.6 && P.y < 0.075) col = uBoot2; }
  // v91: escudo (pecho izquierdo), marca (pecho derecho), patrocinador (centro), nombre y dorsal (espalda), número en el pantalón
  if (uDecal > 0.5 && rg > 1.5 && rg < 2.5 && cloth > 0.0) {
    if (P.z > 0.03) {
      if (P.x > 0.055 && P.x < 0.125 && P.y > 1.312 && P.y < 1.382) { vec4 t = texture2D(uTeam, vec2((P.x - 0.055) / 0.07 * 0.25, 0.5 + (P.y - 1.312) / 0.07 * 0.5)); col = mix(col, t.rgb, t.a); }
      else if (P.x < -0.065 && P.x > -0.115 && P.y > 1.322 && P.y < 1.372) { vec4 t = texture2D(uTeam, vec2(0.25 + (P.x + 0.115) / 0.05 * 0.25, 0.5 + (P.y - 1.322) / 0.05 * 0.5)); col = mix(col, t.rgb, t.a * 0.95); }
      else if (abs(P.x) < 0.14 && P.y > 1.17 && P.y < 1.24) { vec4 t = texture2D(uTeam, vec2(0.5 + P.x / 0.28, (P.y - 1.17) / 0.07 * 0.5)); col = mix(col, t.rgb, t.a); }
    } else if (uNumOn > 0.5 && P.z < -0.03 && abs(P.x) < 0.15 && P.y > 1.08 && P.y < 1.46) {
      vec4 t = texture2D(uNum, vec2(0.5 - P.x / 0.30, (P.y - 1.08) / 0.38)); col = mix(col, t.rgb, t.a);
    }
  }
  if (uNumOn > 0.5 && uDecal > 0.5 && rg > 6.5 && rg < 7.5 && P.z > 0.02 && P.x > 0.065 && P.x < 0.125 && P.y > 0.735 && P.y < 0.795) {
    vec4 t = texture2D(uNum, vec2(0.15 + (P.x - 0.065) / 0.06 * 0.7, (P.y - 0.735) / 0.06 * 0.8));
    vec3 W3 = vec3(0.3, 0.59, 0.11); vec3 sc = dot(uShorts, W3) > 0.55 ? (dot(uC2, W3) < 0.45 ? uC2 : vec3(0.07)) : (dot(uC2, W3) > 0.6 ? uC2 : vec3(1.0));
    col = mix(col, sc, t.a);
  }
  // v91: pliegues suaves de la tela en la cintura y bajo las axilas
  if (cloth > 0.0 && rg > 1.5 && rg < 6.5 && P.y > 0.97) col *= 1.0 - 0.05 * smoothstep(1.16, 0.99, P.y) * (0.5 + 0.5 * sin(P.y * 70.0 + sin(P.x * 32.0) * 1.8));
  if (cloth > 0.0) col *= 0.93 + 0.07 * hash3(floor(P * 900.0));          // trama de la tela
  // v93: barro y hierba (entradas y caídas) y ropa mojada con lluvia
  if (cloth > 0.0 && (uDirt.x > 0.01 || uDirt.y > 0.01)) {
    float w = rg > 5.5 && rg < 7.5 ? 1.0 + 0.4 * step(P.z, 0.0) : rg > 7.5 ? 0.85 : (rg > 1.5 && rg < 2.5 && P.y < 1.25) ? 0.55 * step(P.z, 0.02) : 0.25;
    float n = vnoise(P * 26.0) * 0.65 + vnoise(P * 71.0) * 0.35;
    float th = 0.95 - 0.46 * uDirt.x * w;
    float st = smoothstep(th, th + 0.15, n) * step(0.01, uDirt.x);
    vec3 mud = mix(vec3(0.24, 0.2, 0.12), vec3(0.2, 0.33, 0.12), vnoise(P * 9.0 + 3.1));
    col = mix(col, col * 0.4 + mud * 0.6, st * 0.85);
    col *= 1.0 - 0.24 * uDirt.y;
  }
  diffuseColor.rgb = col;
  float vCloth = cloth;
`;
// La textura del cuerpo ya es piel clara-media: se tiñe con la razón (suavizada) entre el tono pedido y el de la textura,
// sin dejar que los tonos oscuros se queden negros con la iluminación del estadio.
const SKIN_REF = new THREE.Color(0xe0ac82);
// v106: cejas con forma propia. La malla de las cejas va de x ±0,062, y 1,695-1,725, z 0,057-0,094 (posición de reposo).
// Grosor (se estira en vertical alrededor de su línea), arco (sube el centro de cada ceja), altura e inclinación de la cola.
// El color sale del pelo, algo más oscuro si es rubio o canoso (las cejas suelen serlo).
function browMaterial(src, look) {
  const m = src.clone(), hc = new THREE.Color(look.hairColor ?? 0x15100a);
  if (lum(hc) > 0.25) hc.multiplyScalar(0.62);
  m.color.copy(hc);
  const B = { uBrow: { value: new THREE.Vector4(...faceDetail(look).brow) } };
  m.userData.B = B;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, B);
    sh.vertexShader = 'uniform vec4 uBrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ax = abs(position.x), mid = 1.7085 + (0.03 - ax) * 0.06;
        transformed.y = mid + (transformed.y - mid) * uBrow.x;
        transformed.y += uBrow.y * 0.0028 * exp(-(ax - 0.033) * (ax - 0.033) / 0.00018);
        transformed.y += uBrow.z * 0.0022 + uBrow.w * (ax - 0.03) * 0.07; }`);
  };
  m.customProgramCacheKey = () => 'brow106';
  return m;
}
// v106: rasgos pequeños de cada cara, deterministas por nombre y dorsal (nadie se parece a una persona real a propósito).
// sk = [mejillas 0-1, sombra de barba 0-1, lunar (0 = no; >0.5 = semilla de posición), ojeras 0-1]
// brow = [grosor 0.75-1.35, arco -1..1, altura -1..1, inclinación -1..1]
export function faceDetail(o) {
  let h = 2166136261; for (const ch of String(o.name || '') + '|' + (o.num ?? '') + '|' + (o.skin ?? '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = k => { let x = Math.imul(h ^ (k * 0x9e3779b9), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const light = lum(o.skin ?? 0xc98f62) > 0.29;                     // en piel clara se nota más el rubor
  return {
    sk: [(light ? 0.35 : 0.12) + r(1) * (light ? 0.65 : 0.3), r(2) < 0.45 ? 0.45 + r(3) * 0.55 : 0, r(4) < 0.3 ? 0.6 + r(5) * 9 : 0, r(6) * 0.9],
    brow: [0.75 + r(7) * 0.6, r(8) * 2 - 1, r(9) * 2 - 1, r(10) * 2 - 1, r(11)],   // [4] = entradas (0-1)
  };
}
function skinTint(hex) {
  const c = new THREE.Color(hex);
  return new THREE.Color(Math.pow(c.r / SKIN_REF.r, 0.55), Math.pow(c.g / SKIN_REF.g, 0.55), Math.pow(c.b / SKIN_REF.b, 0.55));
}
export function kitMaterial(base, o) {
  const hs = HAIR[o.hair ?? 0] || HAIR[0];
  const D = designFor({ short: o.short, name: o.short, c1: o.c1, c2: o.c2, pattern: o.pattern, c3: o.c3, collar: o.collar, tone: o.tone, sponsor: o.sponsor });
  const U = {
    uC1: { value: new THREE.Color(o.c1) }, uC2: { value: new THREE.Color(o.c2) }, uShorts: { value: new THREE.Color(o.shorts) },
    uSocks: { value: new THREE.Color(o.socks) }, uBoot: { value: new THREE.Color(o.boot) }, uBoot2: { value: new THREE.Color(o.boot2 ?? 0xffffff) }, uCap: { value: o.cap ? 1 : 0 }, uDirt: { value: new THREE.Vector2(0, 0) },
    uSkin: { value: skinTint(o.skin) },
    uGlove: { value: o.glove != null ? new THREE.Color(o.glove) : new THREE.Color(-1, -1, -1) }, uHairC: { value: new THREE.Color(o.hairColor ?? 0x15100a) },
    uPat: { value: PAT[o.pattern] ?? 0 }, uSleeve: { value: o.sleeve ?? 0.34 }, uBeard: { value: o.beard ?? 0 },
    uHair: { value: new THREE.Vector4(hs.f, hs.b, hs.t, hs.top) }, uHair2: { value: new THREE.Vector4(hs.side, faceDetail(o).brow[4], hs.curl, hs.mohawk ? 1 : 0) },
    uNumOn: { value: o.num !== '' && o.num != null ? 1 : 0 }, uTat: { value: o.tattoo || 0 }, uMouth: { value: 0 }, uSweat: { value: 0 }, uSkinF: { value: new THREE.Vector4(...faceDetail(o).sk) },
    uNum: { value: backTexture(o.num ?? '', o.name || '', lum(o.c1) > 0.6 ? '#111111' : '#ffffff', lum(o.c1) > 0.6 ? '#ffffff' : '#000000') },
    uFace: { value: new THREE.Vector4(...(o.face || [0, 0, 0, 0])) },
    uC3: { value: new THREE.Color(D.c3) }, uCollar: { value: D.collar }, uTone: { value: D.tone },
    uTeam: { value: teamTexture({ short: o.short || '', c1: o.c1, c2: o.c2, pattern: o.pattern }, D) }, uDecal: { value: o.decal === false ? 0 : 1 },
  };
  const m = base.clone();
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if (dot(aClothN, aClothN) > 0.5) objectNormal = aClothN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vReg = aRegion; vBind = position; vBN = normal;
      transformed += aCloth;                                   // v91: caída de la tela (calculada al cargar)
      // v91: facciones propias de cada jugador (medidas sobre la cabeza del modelo: nariz y=1,655 z=0,115; barbilla
      // y≈1,59; pómulos y≈1,69): ancho de mandíbula, barbilla, nariz y pómulos. Los ojos y cejas no se tocan.
      if (aRegion < 0.5) { vec3 q = position;
        float face = smoothstep(-0.06, 0.02, q.z);
        float wj = smoothstep(1.675, 1.60, q.y) * face;
        float wc = smoothstep(1.62, 1.685, q.y) * smoothstep(1.755, 1.70, q.y) * smoothstep(0.045, 0.07, abs(q.x));
        transformed.x *= 1.0 + uFace.x * wj + uFace.w * wc;
        float wch = smoothstep(1.625, 1.585, q.y) * smoothstep(0.02, 0.07, q.z);
        transformed.y -= uFace.y * wch; transformed.z += uFace.y * 0.6 * wch;
        float wn = exp(-(q.x * q.x) / 0.00035 - (q.y - 1.655) * (q.y - 1.655) / 0.0005) * smoothstep(0.08, 0.108, q.z);
        transformed.z += uFace.z * wn; transformed.x *= 1.0 + uFace.z * 9.0 * wn; }
      { float rg = floor(aRegion + 0.5);
        float inflate = 0.0;
        if (rg < 0.5 && uHair.z > 0.0) { float hm = hairMaskV(position); float topk = smoothstep(1.66, 1.81, position.y);
          float sidek = 1.0 - uHair2.x * smoothstep(0.04, 0.08, abs(position.x)) * (1.0 - topk);
          inflate = hm * uHair.z * (0.55 + uHair.w * topk) * max(0.15, sidek); }
        transformed += objectNormal * inflate; }`);
    sh.fragmentShader = FRAG + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.88 - 0.38 * uDirt.y, vCloth);\n roughnessFactor = mix(roughnessFactor, roughnessFactor * (1.0 - 0.45 * uSweat), 1.0 - vCloth);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, vCloth * 0.95));');
  };
  m.addEventListener('dispose', () => { releaseDecal(U.uNum.value); releaseDecal(U.uTeam.value); });
  m.customProgramCacheKey = () => 'kitskin7';
  return m;
}

// v102: ojos de cada jugador: la textura del ojo (iris centrado) se desplaza para mirar a un lado u otro, y el
// parpadeo tiñe el ojo del tono de la piel (párpado cerrado). Un programa para todos; cada jugador, sus valores.
function eyeMaterial(base, look) {
  const m = base.clone(), lid = new THREE.Color(0.78, 0.56, 0.46).multiply(skinTint(look.skin));
  const E = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0 }, uLid: { value: lid } };
  m.userData.E = E;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, E);
    sh.fragmentShader = 'uniform vec2 uGaze;\nuniform float uBlink;\nuniform vec3 uLid;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n diffuseColor *= texture2D(map, clamp(vMapUv + uGaze, 0.02, 0.98));\n#endif\n diffuseColor.rgb = mix(diffuseColor.rgb, uLid, uBlink);');
  };
  m.customProgramCacheKey = () => 'eyes102';
  return m;
}

// ---------- instancia por jugador ----------
let skinSeq = 0;   // turno de cada jugador: los que se animan 1 de cada 2 (o 4) fotogramas no caen todos en el mismo
export function attachSkin(p, look) {
  if (!BASE) return null;
  const model = cloneSkinned(BASE.tpl);
  const wrap = new THREE.Group(); wrap.quaternion.copy(MI); wrap.add(model);
  const lean = new THREE.Group(); lean.add(wrap); p.g.add(lean);
  const owned = [], small = []; let mesh = null, eyeU = null;
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    if (o.geometry.attributes.aRegion) { o.material = kitMaterial(o.material, look); mesh = o; owned.push(o.material); }
    else small.push(o);                               // cejas y ojos: de lejos no se ven (menos llamadas de dibujo)
    if (!o.geometry.attributes.aRegion && /Eye/.test(o.material.name) && o.material.map) { o.material = eyeMaterial(o.material, look); eyeU = o.material.userData.E; owned.push(o.material); }   // v102: ojos que miran y parpadean
    if (!o.geometry.attributes.aRegion && /Hair/.test(o.material.name)) { o.material = browMaterial(o.material, look); owned.push(o.material); }   // cejas (v106: cada uno con su forma)
  });
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  // accesorio en la cabeza (moño): grupo pegado al hueso con los ejes del juego
  const hb = bones.Head, att = new THREE.Group();
  model.updateMatrixWorld(true);
  const mq = model.getWorldQuaternion(new THREE.Quaternion()), qb = mq.clone().invert().multiply(hb.getWorldQuaternion(new THREE.Quaternion()));
  const pb = hb.getWorldPosition(new THREE.Vector3()).sub(model.getWorldPosition(new THREE.Vector3())).applyQuaternion(mq.clone().invert()).divide(model.getWorldScale(new THREE.Vector3()));
  att.quaternion.copy(qb.clone().invert().multiply(M));
  att.position.set(0, 1.71 - pb.y, -0.01 - pb.z).applyQuaternion(qb.clone().invert());
  hb.add(att);
  // v81: recorte por cámara. El esqueleto mueve el cuerpo fuera de la pose de unión, así que la esfera es generosa
  // (2,4 m alrededor de la cadera: cubre estiradas y planchas). Antes se dibujaban los 22 aunque no salieran en pantalla.
  { const hip = bones.pelvis.getWorldPosition(new THREE.Vector3());
    model.traverse(o => { if (!o.isSkinnedMesh) return; const sc = o.getWorldScale(new THREE.Vector3()).x || 1;
      o.boundingSphere = new THREE.Sphere(o.worldToLocal(hip.clone()), 2.4 / sc); o.frustumCulled = true; }); }
  return { geoHi: mesh && mesh.geometry, model, mesh, owned, small, bones, lean, head: att, w: 0, wa: 0, body: makeBody(), arr: BASE.order.map(n => bones[n]), ph: skinSeq++ % 4, eyeU, U: mesh && mesh.material.userData.U };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _l = new THREE.Quaternion(), _v = new THREE.Vector3();
const WQ = {};
function rigWorld(p) {
  const qb = WQ.body = (WQ.body || new THREE.Quaternion()).copy(p.body.quaternion);
  const set = (k, parent, o) => (WQ[k] = (WQ[k] || new THREE.Quaternion()).copy(parent).multiply(o.quaternion));
  set('pelvis', qb, p.pelvis); set('spine', WQ.pelvis, p.spine); set('upper', WQ.spine, p.upper);
  set('neck', WQ.upper, p.neck); set('head', WQ.neck, p.head);
  for (let i = 0; i < 2; i++) {
    set('legs' + i, WQ.pelvis, p.legs[i]); set('knees' + i, WQ['legs' + i], p.knees[i]); set('feet' + i, WQ['knees' + i], p.feet[i]); set('toes' + i, WQ['feet' + i], p.toes[i]);
    set('arms' + i, WQ.upper, p.arms[i]); set('elbows' + i, WQ['arms' + i], p.elbows[i]); set('wrists' + i, WQ['elbows' + i], p.wrists[i]);
  }
}
const hashN = (p, k) => ((((p.num || 0) * 7 + (p.team || 0) * 13 + k) % 997) + 997) % 997;
// Acción capturada que toca ahora: { name, time } (tiempo dentro del clip) o null
function actionFor(p, S, dt) {
  if (p.forceAct) return p.forceAct;                     // pruebas: fija una acción y un instante
  if (p.cardShow != null && BASE.clips.AR_Card) return { name: 'AR_Card', time: p.cardShow, weight: 1 };   // v82: árbitro enseña la tarjeta
  if (p.gesture === 'no' && BASE.clips.Idle_No_Loop && !(p.stun > 0.25)) return { name: 'Idle_No_Loop', time: null, weight: 1 };   // v102: niega con la cabeza
  if (p.gesture === 'fold' && BASE.clips.Idle_FoldArms_Loop && !(p.stun > 0.25)) return { name: 'Idle_FoldArms_Loop', time: null, weight: 1 };
  if ((p.holdThrow || p.throwT > 0) && BASE.clips.AR_Throw) {   // v82: saque de banda: balón sobre la cabeza y lanzamiento
    if (p.holdThrow) return { name: 'AR_Throw', time: 1.3 + Math.sin(S.nowT * 2.2) * 0.04, weight: 1 };
    return { name: 'AR_Throw', time: 1.45 + 0.75 * Math.min(1, 1 - p.throwT / 0.45), weight: 1 };
  }
  const kick = p.swingK > 0 || p.strikeT > 0 || p.kickT > 0 || p.passT > 0;   // (strikeT: el fotograma de soltar, aún sin swingK)
  // v99: cargando el tiro o el pase (botón mantenido): el golpeo capturado va avanzando con la carga (carrera, apoyo,
  // pierna atrás) y se queda arriba; al soltar sigue desde ahí hasta el contacto. Antes: pose fija del muñeco mientras se
  // cargaba y, al soltar, 0,6 s de clip metidos en 0,2 s (parecía que la animación saltaba)
  const charge = !kick && p.windup > 0 && p.windKind && !p.holdBall && !p.holdThrow && Math.hypot(p.vx || 0, p.vz || 0) < 2.4;   // v117: cargando en carrera sigue corriendo y arma la pierna al soltar (antes se deslizaba con la pose del armado)
  if ((kick || charge) && !(p.headT > 0) && !p.holdBall) {
    const shot = kick ? p.strikeKind === 'shot' || p.kickT > 0 : p.windKind === 'shot';
    if (!S.kick || S.kick.over) {                         // elige un golpeo nuevo para cada tiro o pase
      const list = (shot ? SHOT_KICKS : PASS_KICKS).filter(id => BASE.clips['Kick_' + id + '_R']);
      S.kick = { id: list[hashN(p, S.kickN = (S.kickN || 0) + 1) % list.length], foot: (charge && p.windFoot != null ? p.windFoot : p.kickingFoot) === 0 ? 'L' : 'R', shot, t0: null };
    }
    { const want = (charge && p.windFoot != null ? p.windFoot : p.kickingFoot) === 0 ? 'L' : 'R'; if (S.kick.foot !== want && !(p.kickT > 0) && !(p.passT > 0)) S.kick.foot = want; }   // v117: siempre la pierna que de verdad golpea
    const clip = BASE.clips['Kick_' + S.kick.id + '_' + S.kick.foot], tc = clip.userData.contact;
    const W = S.kick.shot ? 0.62 : 0.45, F = S.kick.shot ? 0.7 : 0.5;     // armado y seguimiento usados del clip
    const B = S.kick.shot ? 0.2 : 0.14;                                   // lo que queda del armado al tope de la carga (bajada de la pierna)
    let time;
    if (charge) {
      const c = Math.min(1, p.windC || 0), e = c * c * (3 - 2 * c);
      time = S.kick.t0 = Math.max(S.kick.t0 ?? 0, tc - W + (W - B) * e);   // nunca hacia atrás
      return { name: clip.name, time, weight: 1, kick: true, tc };
    }
    if ((p.swingK > 0 || p.strikeT > 0) && !(p.kickT > 0) && !(p.passT > 0)) { const t0 = S.kick.t0 ?? tc - (S.kick.shot ? 0.4 : 0.3); time = t0 + (tc - t0) * (p.swingK || 0); }   // sin carga (IA): sólo el final del armado, para no ir acelerado
    else { const left = p.kickT > 0 ? p.kickT : p.passT, total = p.kickT > 0 ? STRIKE_FOLLOW.shot : STRIKE_FOLLOW.pass; time = tc + F * Math.min(1, 1 - left / total); }
    return { name: clip.name, time, weight: 1, kick: true, tc };
  }
  if (S.kick) S.kick.over = true;
  if (p.slideT > 0 && p.role !== 'GK') {                  // entrada en plancha (0,6 s)
    const e = 0.6 - p.slideT; return e < 0.5 ? { name: 'Slide_Start', time: e * 1.5, weight: 1 } : { name: 'Slide_Exit', time: (e - 0.5) * 2, weight: 1 };
  }
  if (p.stun > 0.25 && !(p.slideT > 0) && !(p.diveT > 0)) {   // derribado: cae y se levanta
    S.stunE = (S.stunE || 0) + dt; S.stunMax = Math.max(S.stunMax || 0, p.stun + S.stunE);
    const tot = S.stunMax, e = S.stunE;
    if (tot < 0.6) return { name: 'Hit_Chest', time: Math.min(0.33, e), weight: 1 };
    const fallT = Math.min(tot * 0.55, 0.9);
    if (e < fallT) return { name: 'Death01', time: e * (1.25 / fallT), weight: 1 };
    return { name: 'GetUp_Side', time: Math.min(BASE.clips.GetUp_Side.duration, 3.4 + (e - fallT) * 3), weight: 1 };
  }
  S.stunE = 0; S.stunMax = 0;
  if (p.staggerT > 0 && BASE.clips.Hit_Chest && !(p.slideT > 0) && !(p.diveT > 0) && !(p.kickT > 0) && !(p.passT > 0)) return { name: 'Hit_Chest', time: Math.min(0.33, 0.4 - p.staggerT), weight: 1 };   // v113: tambaleo tras un choque
  if (p.jumpY > 0.02 && BASE.clips.Jump_Loop) return { name: 'Jump_Loop', time: null, weight: 1 };   // v55: barrera que salta
  if (p.gkThrowT > 0) return { name: 'OverhandThrow', time: (1 - p.gkThrowT / 0.5) * 0.9 + 0.2, weight: 1 };
  if (p.celebrating && arCele(p)) {               // v82: celebración capturada; mientras corre hacia el banderín, corre
    const nm = AR_CELE[p.celeType | 0], d = BASE.clips[nm].duration, sp = Math.hypot(p.vx || 0, p.vz || 0);
    if (!(S.ceE > 0) && sp > (nm === 'AR_Cele_Knee' ? 4.5 : 1.6)) return null;
    S.ceE = (S.ceE || 0) + dt; return { name: nm, time: Math.min(d - 0.02, S.ceE), weight: 1 };
  }
  if (!p.celebrating) S.ceE = 0;
  if (p.celebrating) {
    const ty = p.celeType | 0;
    if (ty === 3) return { name: 'Dance_Loop', time: null, weight: 1 };
    if (ty === 7 || ty === 0) return { name: 'Yes', time: null, weight: 1 };
  }
  if (p.dejected) return { name: 'Idle_No_Loop', time: null, weight: 1 };
  if (p.introAct && BASE.clips[p.introAct]) return { name: p.introAct, time: p.introActT ?? null, weight: 1 };   // v47: calentamiento de la presentación
  { const sp = Math.hypot(p.vx || 0, p.vz || 0);   // v82: posturas capturadas (en el sitio: sólo cuando apenas se mueve)
    if (p.role === 'GK' && p.gkReady && sp < 1 && !(p.diveT > 0) && !(p.catchT > 0) && !(p.punchT > 0) && !p.holdBall && !(p.getUpT > 0) && BASE.clips.AR_GK_Ready)
      return { name: 'AR_GK_Ready', time: pingPong(S.nowT * 0.8 + hashN(p, 3) * 0.01, BASE.clips.AR_GK_Ready.duration), weight: 1 };
    if (!(mmOn && BASE.mm) && p.jockeyD > 0 && p.jockeyD < 4.5 && sp < 1.3 && !(p.pokeT > 0) && !(p.tackleT > 0) && !(p.blockT > 0) && BASE.clips.AR_Jockey)
      return { name: 'AR_Jockey', time: pingPong(S.nowT * 0.9 + hashN(p, 5) * 0.01, BASE.clips.AR_Jockey.duration), weight: 1 }; }
  return null;
}
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function procWanted(p, sp) {
  if (mmOn && BASE.mm) {   // v117: con la base de capturas, conducir, controlar, proteger, girar con el balón y esperar el tiro ya no son poses a mano
    if (p.skillT > 0 && !SOFT[p.skillType]) return 1;
    if (p._kf || p.heelT > 0 || p.blockT > 0 || p.windup > 0 && !p.windKind) return 1;
    if (p.headT > 0 || p.throwT > 0 || p.holdThrow || p.punchT > 0 || (p.slideT > 0 && p.role === 'GK')) return 1;
    if ((p.celebrating && !arCele(p)) || p.waving || p.celeMate || p.drinking || p.lifting > 0 || (p.gesture && !(p.stun > 0.25))) return 1;
    return 0;                                              // (blocar, abrazar el balón y proteger: piernas de captura y brazos del gesto, ver armsWanted)
  } else if (p.skillT > 0 || p.controlT > 0 || p.heelT > 0 || p.blockT > 0 || p.windup > 0) return 1;
  if (p.headT > 0 || p.throwT > 0 || p.holdThrow || p.holdBall || p.catchT > 0 || p.punchT > 0) return 1;
  if ((p.pokeT > 0 && !(mmOn && BASE.mm)) || p.diveT > 0 || p.getUpT > 0 || (p.slideT > 0 && p.role === 'GK')) return 1;
  if ((p.celebrating && !arCele(p)) || p.waving || p.celeMate || p.drinking || p.lifting > 0) return 1;
  if (p.gesture && !(p.stun > 0.25)) return 1;   // v102: gestos (protestar, pedir VAR, encararse...)
  if (p.gkReady || (p.shield || 0) > 0 || (p.carryT > 0 && Math.abs(p.turnK || 0) > 0.9 && sp < 6)) return 1;
  // v49: hacia atrás y de lado ya no pasan al muñeco procedural: hay clips de captura para eso
  return 0;
}
// v49: peso de cada dirección de marcha respecto a donde mira (delante, atrás, izquierda, derecha; suman 1)
export function dirW(p, sp) {
  if (sp < 0.4) return { f: 1, b: 0, l: 0, r: 0 };
  const fx = Math.cos(p.face || 0), fz = Math.sin(p.face || 0), fwd = (p.vx * fx + p.vz * fz) / sp, lat = (p.vz * fx - p.vx * fz) / sp;
  const k = Math.min(1, (sp - 0.4) / 0.5), f = Math.max(0, fwd) ** 2, b = Math.max(0, -fwd) ** 2, l = Math.max(0, -lat) ** 2, r = Math.max(0, lat) ** 2;   // (lat > 0 = hacia la derecha del jugador; medido: el pie apoyado debe ir al revés que la marcha)
  return { f: 1 - k + k * f, b: k * b, l: k * l, r: k * r };
}
const TAU = Math.PI * 2, frac = x => x - Math.floor(x);
// pose del esqueleto procedural (models.js) en el mismo formato plano que las capturas
const Q0I = MI.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)).invert();
const PW = Array.from({ length: 22 }, () => new THREE.Quaternion());
function procSample(p, Q, P) {
  rigWorld(p);
  for (let b = 0; b < 22; b++) {
    PW[b].copy(WQ[BASE.procJ[b]]).multiply(BASE.procK[b]);
    _l.copy(b ? _q.copy(PW[PAR[b]]).invert() : Q0I).multiply(PW[b]); Q[b * 4] = _l.x; Q[b * 4 + 1] = _l.y; Q[b * 4 + 2] = _l.z; Q[b * 4 + 3] = _l.w;
  }
  _v.set(0, 0.96, 0).applyQuaternion(p.body.quaternion).add(p.body.position); _v.y -= 0.96; _v.multiplyScalar(0.99).applyQuaternion(M);
  P[0] = _v.x; P[1] = BASE.pelvisRest.z + _v.y; P[2] = -BASE.pelvisRest.y + _v.z;
}
// v117: cada gesto del muñeco procedural con su nombre: al pasar de uno a otro también se suaviza por inercia
const procKey = p => 'proc' + (p.skillT > 0 ? p.skillType : p.diveT > 0 ? 'dive' : p.getUpT > 0 ? 'up' : p.catchT > 0 ? 'catch' : p.punchT > 0 ? 'punch' : p.headT > 0 ? 'head' : p.pokeT > 0 ? 'poke' : p.controlT > 0 ? 'ctl' : p.gesture || (p.holdBall ? 'hold' : p.windup > 0 ? 'wind' : ''));
// recargo de cada familia de capturas según lo que está haciendo (0 = la preferida)
const TAGS = { free: { loco: 0 }, ball: { drib: 0, loco: 0.6 }, fast: { loco: 0, drib: 0.5 }, def: { def: 0, loco: 0.5 } };
let mmOn = true;
export function setMM(v) { mmOn = !!v; }                       // pruebas: comparar con y sin
// búsquedas por fotograma: si coinciden muchas (el árbitro pita y los 22 cambian de plan), las que sobran esperan al
// siguiente. El que lleva el balón no espera nunca y nadie espera más de dos turnos (ver stepMM)
const SEARCH_MAX = 4; let srchT = -1, srchN = 0;
function locoSource(p, S, B, dt, sp) {
  const owner = TAP_BALL && TAP_BALL.owner, own = owner === p, db = BASE.mm;
  if (!db || !mmOn) {   // sin la base (no se pudo cargar): el ciclo más cercano, como antes
    const nm = sp < 0.4 ? 'Idle_Loop' : sp < 2.2 ? 'Walk_CMU' : sp < 3.6 ? 'Jog_CMU' : sp < 7 ? 'Run_CMU' : 'Sprint_Loop', c = BASE.clips[nm];
    B.fromMM = false; return clipSource(c, sp < 0.4 ? S.nowT : frac((p.phase || 0) / TAU - 0.25) * c.duration, 0, { con: 0 });
  }
  const jock = !own && p.jockeyD > 0 && p.jockeyD < 4.5 || own && (p.shield || 0) > 0, tagKey = own && !jock ? (sp > 4.6 ? 'fast' : 'ball') : jock && db.byTag.def ? 'def' : 'free';
  const has = p.wantX != null && Number.isFinite(p.wantX);
  if (S.nowT !== srchT) { srchT = S.nowT; srchN = 0; }
  B.did = false; stepMM(db, B, { wait: !own && srchN >= SEARCH_MAX, vx: p.vx || 0, vz: p.vz || 0, tvx: has ? p.wantX : p.vx || 0, tvz: has ? p.wantZ : p.vz || 0, face: p.face || 0, aim: p.aim ?? null,
    tags: TAGS[tagKey], tagKey, far: (p._camD || 0) > 45 || p._vis === false, touch: own && p.nextTouch != null && p.nextTouch < 0.5 ? { t: p.nextTouch, foot: p.touchFoot ?? p.kickingFoot ?? 1, w: 0.8 } : null }, dt);
  if (B.did) srchN++; return mmSource(db, B);
}
// regates sin captura propia: el cuerpo corre con motion matching y el pie va de verdad al balón entre esos momentos
const SOFT = { knock: [0.05, 0.4], nutmeg: [0.05, 0.5] };
const hasAct = n => BASE.mm.byName[n] != null;
// mezcla los huesos de los dos brazos (6..13) hacia la pose B
function sampleMix(Q, B, k) { for (let m = 24; m < 56; m += 4) { const s = Q[m] * B[m] + Q[m + 1] * B[m + 1] + Q[m + 2] * B[m + 2] + Q[m + 3] * B[m + 3] < 0 ? -k : k; let n = 0; for (let j = 0; j < 4; j++) { Q[m + j] = Q[m + j] * (1 - k) + B[m + j] * s; n += Q[m + j] ** 2; } n = 1 / (Math.sqrt(n) || 1); for (let j = 0; j < 4; j++) Q[m + j] *= n; } }
const armsWanted = p => p.holdBall || p.catchT > 0 && p.role === 'GK' || (p.shield || 0) > 0 && TAP_BALL && TAP_BALL.owner === p;
const AQ = new Float32Array(88), AP = new Float32Array(3);
function realAct(p, st, dt) {
  if (p.role === 'GK') { const g = saveFor(p, st, dt, hasAct); if (g) { g.mm = true; p._kf = null; return g; } }
  if (p.holdBall || p.holdThrow || p.headT > 0 || p.heelT > 0 || p.blockT > 0 || p.getUpT > 0 || p.celebrating || p.punchT > 0 || (p.gesture && !(p.skillT > 0))) return null;
  const a = p.role === 'GK' && !(p.skillT > 0) ? null : actFor(p, TAP_BALL, st, dt, hasAct); if (a) a.mm = true; return a;
}
export function driveSkin(p, t, dt) {
  const S = p.skin; if (!S) return;
  S.acc = (S.acc || 0) + dt;
  S.f = (S.f || 0) + 1;
  if (p._vis === false ? (S.f + S.ph) % 4 : (p._camD || 0) > 30 && (S.f + S.ph) % 2) return;   // v81: fuera de cámara, 1 de cada 4 fotogramas
  dt = Math.min(0.1, S.acc); S.acc = 0;
  const near = (p._camD || 0) < 22; if (S.smallOn !== near) { S.smallOn = near; for (const o of S.small) o.visible = near; }
  if (BASE.lodGeo && S.mesh) { const far = (p._camD || 0) > (S.lod ? 24 : 27); if (S.lod !== far) { S.lod = far; S.mesh.geometry = far ? BASE.lodGeo : S.geoHi; } }   // v81: malla lejana (con margen para no parpadear)
  const sp = Math.hypot(p.vx || 0, p.vz || 0), B = S.body;
  S.nowT = t;
  // 1. fuente
  const M1 = mmOn && BASE.mm, st = S.act || (S.act = {}), A = actionFor(p, S, dt) || (M1 ? realAct(p, st, dt) : null); let src;
  if (A && A.mm) {
    if (S.cur !== A.name) { S.cur = A.name; S.aS = (S.aS || 0) + 1; }
    src = actSource(BASE.mm, A.name, A.time, S.aS, { half: A.half, lean: A.lean ?? 0.6, turn: A.turn });
    B.fromMM = false;
  } else if (A) {
    const nm = A.name; if (S.cur !== nm) { S.cur = nm; S.aT = 0; S.aS = (S.aS || 0) + 1; } else S.aT += dt;
    const tm = A.time != null ? A.time : S.aT; if (tm < (S.lastTm ?? 0) - 0.08 && A.time != null) S.aS++; S.lastTm = tm;
    src = clipSource(BASE.clips[nm], tm, S.aS, { noFeet: true });
    if (nm.startsWith('Kick_')) { const inner = src.sample; src.sample = (k, Q, P) => { inner(k, Q, P); P[0] = 0; P[2] = 0; }; }   // v99: el avance de la carrera lo pone el juego
    B.fromMM = false;
  } else {
    S.cur = null;
    if (procWanted(p, sp)) { src = { key: procKey(p), con: 0, still: true, sample: (k, Q, P) => procSample(p, Q, P), lean: 0, air: true, half: p.diveT > 0 || p.headT > 0 || p.pokeT > 0 || p.skillT > 0 ? 0.045 : 0.07 }; B.fromMM = false; }
    else src = locoSource(p, S, B, dt, sp);
  }
  if (B.fromMM || A && A.save && p.holdBall) {   // brazos del gesto sobre las piernas capturadas (portero con el balón, protección)
    const want = armsWanted(p) ? 1 : 0; S.arm = (S.arm || 0) + (want - (S.arm || 0)) * (1 - Math.exp(-dt * 13));
    if (S.arm > 0.02) { procSample(p, AQ, AP); const inner = src.sample, k = S.arm; src.sample = (b, Q, P) => { inner(b, Q, P); sampleMix(Q, AQ, k); }; }
  }
  S.wa = A ? 1 : 0; S.w = !A && !B.fromMM ? 1 : 0;           // (para las mediciones: qué capa lleva el cuerpo)
  // aceleración de verdad (de la velocidad que lleva), suavizada: es la que inclina el cuerpo
  const fx = Math.cos(p.face || 0), fz = Math.sin(p.face || 0), ax = ((p.vx || 0) - (S.pvx ?? p.vx ?? 0)) / dt, az = ((p.vz || 0) - (S.pvz ?? p.vz ?? 0)) / dt, ka = 1 - Math.exp(-dt * 12);
  S.pvx = p.vx || 0; S.pvz = p.vz || 0; S.aL = (S.aL || 0) + (clamp(ax * fz - az * fx, -14, 14) - (S.aL || 0)) * ka; S.aF = (S.aF || 0) + (clamp(ax * fx + az * fz, -14, 14) - (S.aF || 0)) * ka;
  // pie al balón: toque de conducción (sube y baja en 0,22 s, con el contacto en medio) o golpeo
  let ball = null; const tb = TAP_BALL;
  if (tb && !p.holdBall && (p._camD || 0) < 40) {
    const at = z => ({ x: tb._rx ?? tb.x, z: tb._rz ?? tb.z, y: clamp((tb.y || 0.18) - 0.18, 0, 0.6), force: true, ...z, ...(z.sole ? { back: 0.02, up: 0.17, lat: 0 } : null) }), tr = M1 && !(A && A.mm) ? trapFor(p, tb, st, dt) : null;
    // peso del toque de conducción: sube y baja con el gesto, y si el balón llega unas centésimas tarde el pie lo espera
    const nt = tb.owner === p && !A ? p.nextTouch : null, tapW = Math.max(p.tapT > 0 ? Math.min(1, 1.35 * Math.sin(clamp(1 - p.tapT / 0.22, 0, 1) * Math.PI)) : 0, nt != null && nt < 0.09 ? 1 - nt / 0.09 : 0);
    if (A && A.mm) { if (A.ball && A.ball.w > 0) ball = at(A.ball); }
    else if (M1 && !A && p.skillT > 0 && SOFT[p.skillType]) { const [k0, k1] = SOFT[p.skillType], k = 1 - p.skillT / (p.skillDur || 0.5); if (k > k0 && k < k1) ball = at({ foot: (p.skillDir || 1) > 0 ? 1 : 0, w: Math.sin((k - k0) / (k1 - k0) * Math.PI) }); }
    else if (tr && !A && tr.w >= tapW) ball = at(tr);
    else if (tapW > 0.01) ball = { x: tb._rx ?? tb.x, z: tb._rz ?? tb.z, y: clamp((tb.y || 0.18) - 0.18, 0, 0.35), w: tapW, foot: p.touchFoot ?? p.kickingFoot ?? 1 };
    else if (A && A.kick && p.strikeT > 0) { const k = clamp((p.swingK - 0.55) / 0.45, 0, 1); ball = { x: tb._rx ?? tb.x, z: tb._rz ?? tb.z, y: clamp((tb.y || 0.18) - 0.18, 0, 0.7), w: k * k * (3 - 2 * k), foot: p.kickingFoot === 0 ? 0 : 1, force: true, back: 0.16 }; }   // (tras el contacto el pie sigue su recorrido: bodydrive suelta la corrección poco a poco)
  }
  // golpeo: el pie de apoyo se clava al lado del balón desde 0,2 s antes del contacto hasta 0,2 s después, y el cuerpo se
  // vence hacia ese lado para dejar sitio a la pierna que golpea
  let plant = null;
  if (A && A.kick && tb && (p._camD || 0) < 40) { const u = A.time - A.tc, sh = p.strikeKind === 'shot' || p.kickT > 0;
    if (u > -0.24 && u < 0.3 && !(p.windup > 0 && !(p.strikeT > 0))) plant = { foot: p.kickingFoot === 0 ? 1 : 0, w: clamp((u + 0.24) / 0.12, 0, 1) * clamp((0.3 - u) / 0.12, 0, 1), x: tb._rx ?? tb.x, z: tb._rz ?? tb.z, live: p.strikeT > 0, tilt: (sh ? 0.2 : 0.1) * Math.exp(-((u / 0.16) ** 2)) }; }
  // 2-4. inercia, peso y pies
  const g = p.g, w = { x: p._rx ?? p.x ?? 0, z: p._rz ?? p.z ?? 0, yaw: p._rf ?? p.face ?? 0, sc: g.scale.x || 1, latA: S.aL, fwdA: S.aF, vl: (p.vx || 0) * fz - (p.vz || 0) * fx, vf: (p.vx || 0) * fx + (p.vz || 0) * fz, ball, plant, near: !src.noFeet && (p._camD || 0) < 48 && p._vis !== false || !!ball || !!plant };
  solve(B, BASE.off, src, w, dt);
  const O = B.O; for (let b = 0; b < 22; b++) S.arr[b].quaternion.set(O[b * 4], O[b * 4 + 1], O[b * 4 + 2], O[b * 4 + 3]);
  S.arr[0].position.set(B.OP[0], -B.OP[2], B.OP[1]);
  // la cabeza sigue al balón (y baja la vista cuando lo tiene en los pies)
  const free = A ? (A.kick ? 0.35 : 0) : B.fromMM ? 1 : 0; S.hk = (S.hk || 0) + (free - (S.hk || 0)) * (1 - Math.exp(-dt * 8));
  const yaw = clamp(p.lookYaw || 0, -1.2, 1.2) * S.hk, dn = tb && tb.owner === p ? 0.22 : clamp(-(p.lookPitch || 0) * 0.5, -0.2, 0.2); S.dn = (S.dn || 0) + (dn * S.hk - (S.dn || 0)) * (1 - Math.exp(-dt * 6));
  if (Math.abs(yaw) > 0.01 || Math.abs(S.dn) > 0.01) lookHead(S, O, yaw, S.dn);
  faceLife(p, S, t, dt, sp);
}
// v102: vida en la cara y el pecho (sólo cerca de la cámara): parpadeo cada 2-5 s, ojos que siguen al balón con
// pequeños saltos, boca que se abre al gritar, protestar o respirar fuerte, respiración que se ve en el pecho (más
// rápida y marcada tras esprintar o con poca resistencia) y piel con brillo de sudor según el cansancio.
function faceLife(p, S, t, dt, sp) {
  S.ex = clamp((S.ex || 0) + (sp > 6 ? dt * 0.25 : -dt * 0.06), 0, 1);           // esfuerzo reciente
  const tired = 1 - (p.sta ?? 1), puff = clamp(S.ex * 0.8 + tired * 0.6, 0, 1);
  S.br = (S.br || 0) + dt * (1.6 + puff * 2.8);                                    // fase de la respiración (rad)
  const breath = Math.sin(S.br);
  if ((p._camD || 0) < 30) {
    const sc = 1 + (0.006 + 0.016 * puff) * breath;                              // el pecho se hincha (y el cuello lo compensa)
    S.bones.spine_03.scale.setScalar(sc); S.bones.neck_01.scale.setScalar(1 / sc);
  }
  if (S.U) {
    const g = p.gesture, talk = g === 'argue' || g === 'appeal' || g === 'talk' || g === 'push';
    let m = Math.max(0, breath) * (0.12 + 0.4 * puff) * (sp > 3 || g === 'tired' ? 1 : 0.4);
    if (talk) m = Math.max(m, 0.25 + 0.45 * Math.abs(Math.sin(t * 9 + (p.num || 0))));
    if (p.celebrating || p.celeMate || p.lifting > 0) m = Math.max(m, 0.75 + 0.25 * Math.sin(t * 6));
    if (p.stun > 0.25) m = Math.max(m, 0.45);
    S.mth = (S.mth || 0) + (m - (S.mth || 0)) * Math.min(1, dt * 14); S.U.uMouth.value = S.mth;
    S.U.uSweat.value = clamp(tired * 1.3 + S.ex * 0.4, 0, 1);
  }
  const E = S.eyeU; if (!E || !S.smallOn) return;
  S.blT = (S.blT ?? 1 + Math.random() * 3) - dt;
  if (S.blT <= 0) { S.blT = 2 + Math.random() * 3.2; S.blk = 0.15; }
  S.blk = Math.max(0, (S.blk || 0) - dt);
  const bk = S.blk > 0 ? Math.sin(S.blk / 0.15 * Math.PI) : 0;
  E.uBlink.value = Math.max(bk, p.stun > 0.25 ? 0.9 : p.gesture === 'tired' ? 0.4 : 0);
  // mirada: al balón (o a la cámara si celebra), relativa a hacia dónde mira la cabeza; saltos cortos cada ~0,6 s
  let gx = 0, gy = 0;
  if (TAP_BALL && !p.celebrating) { const rel = wrapA(Math.atan2(TAP_BALL.z - p.z, TAP_BALL.x - p.x) - (p.face || 0)) - clamp(p.lookYaw || 0, -1.2, 1.2) * 0.6; gx = clamp(rel / 1.1, -1, 1); gy = clamp((TAP_BALL.y - 1.5) / 5, -0.5, 1); }
  S.sacT = (S.sacT || 0) - dt; if (S.sacT <= 0) { S.sacT = 0.4 + Math.random() * 0.8; S.sx = (Math.random() - 0.5) * 0.3; S.sy = (Math.random() - 0.5) * 0.2; }
  const k = Math.min(1, dt * 18); S.gx = (S.gx || 0) + (gx + (S.sx || 0) - (S.gx || 0)) * k; S.gy = (S.gy || 0) + (gy + (S.sy || 0) - (S.gy || 0)) * k;
  E.uGaze.value.set(GAZE_X * S.gx, GAZE_Y * S.gy);
}
const GAZE_X = -0.07, GAZE_Y = 0.045;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// v97: el balón del partido (lo pasa main.js) para que el pie apunte a donde está de verdad
let TAP_BALL = null;
export function setSkinBall(b) { TAP_BALL = b; }
// gira cuello y cabeza en ejes del modelo: yaw a la izquierda, dn hacia abajo (mitad en cada hueso)
const CH = [0, 1, 2, 3, 4], _hq = new THREE.Quaternion(), _hd = new THREE.Quaternion(), _he = new THREE.Euler(), RTQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
function lookHead(S, O, yaw, dn) {
  _hq.copy(RTQ); for (const b of CH) _hq.multiply(_l.set(O[b * 4], O[b * 4 + 1], O[b * 4 + 2], O[b * 4 + 3]));   // mundo del cuello (sin su giro nuevo)
  const nb = S.arr[4]; _he.set(dn * 0.6, yaw * 0.6, 0, 'YXZ'); _hd.setFromEuler(_he);
  nb.quaternion.copy(_l.set(O[16], O[17], O[18], O[19])).multiply(_q.copy(_hq).invert().multiply(_hd).multiply(_hq));
  const hb = S.arr[5]; _he.set(dn * 0.5, yaw * 0.25, 0, 'YXZ'); _hd.setFromEuler(_he);
  _hq.multiply(_l.set(O[20], O[21], O[22], O[23])); hb.quaternion.multiply(_q.copy(_hq).invert().multiply(_hd).multiply(_hq));
}
