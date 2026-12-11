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
import { GLTFLoader } from '../lib/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../lib/addons/SkeletonUtils.js';

const URL_GLB = new URL('../assets/players/jugador.glb', import.meta.url).href;
const URL_ANIM = new URL('../assets/players/anims.json', import.meta.url).href;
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
const LOCO = ['Idle_Loop', 'Walk_CMU', 'Jog_CMU', 'Run_CMU', 'Sprint_Loop', 'Back_CMU', 'SideL_CMU', 'SideR_CMU'];
const LOCO_SPEED = [0, 1.5, 3, 4.2, 10.5], NF = LOCO_SPEED.length;
const KICKS = ['10_01', '10_02', '10_03', '10_05', '10_06', '11_01'];
const SHOT_KICKS = ['10_02', '10_03', '10_05', '10_06', '11_01', 'AR09', 'AR10', 'AR11'], PASS_KICKS = ['10_01', '10_05', '10_03', 'AR08', 'AR08'];
// v82: capturas de fútbol de Anderson Rohr (pack «Soccer», uso comercial permitido): golpeos (AR09 empeine, AR10/AR11
// penaltis con carrerilla, AR08 pase con el interior), saque de banda, celebraciones, tarjeta del árbitro, portero
// preparado y defensa de cara. Ver LICENCIAS.md: sólo se publica lo convertido, nunca el pack original.
const AR_CELE = { 4: 'AR_Cele_Knee', 6: 'AR_Cele_Arms', 1: 'AR_Cele_Jump' };
const pingPong = (t, d) => { const u = t % (2 * d); return u < d ? u : 2 * d - u; };
export const arCele = p => !!(BASE && AR_CELE[p.celeType | 0] && BASE.clips[AR_CELE[p.celeType | 0]]);

let BASE = null;
export const skinReady = Promise.all([new GLTFLoader().loadAsync(URL_GLB, e => globalThis.__boot && globalThis.__boot.set(0.15 + 0.65 * Math.min(1, e.loaded / (e.total || 1150000)))), fetch(URL_ANIM).then(r => r.json()), fetch(URL_LOD).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)])
  .then(([g, a, lod]) => prepare(g, a, lod)).catch(e => { console.warn('jugador.glb', e); return null; });
export const skinLoaded = () => !!BASE;

const M = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);   // ejes del juego -> modelo
const MI = M.clone().invert();

function clipsFrom(data) {
  const out = {};
  for (const c of data.clips) {
    const n = Math.round(c.d * c.fps) + 1, times = new Float32Array(n);
    for (let i = 0; i < n; i++) times[i] = i / c.fps;
    const tracks = data.bones.map((b, j) => {
      const v = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) v[i * 4 + k] = c.q[(i * data.bones.length + j) * 4 + k] / 10000;
      return new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, v);
    });
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, Float32Array.from(c.p, v => v / 1000)));
    const clip = new THREE.AnimationClip(c.name, c.d, tracks);
    clip.userData = { contact: c.contact, loop: c.loop };
    out[c.name] = clip;
  }
  return out;
}

function prepare(gltf, animData, lodBuf) {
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
  BASE = { lodGeo, tpl: src, clips, K, pelvisRest: pelvis.position.clone(), rootQI: pelvis.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), phaseOff: {} };
  // desfase de cada ciclo: momento en que el pie izquierdo va más adelantado (en el juego, p.phase = π/2)
  const tmp = cloneSkinned(src), mx = new THREE.AnimationMixer(tmp), fl = tmp.getObjectByName('foot_l'), fr = tmp.getObjectByName('foot_r');
  const pl = new THREE.Vector3(), pr = new THREE.Vector3();
  for (const nm of LOCO.slice(1)) {
    const act = mx.clipAction(clips[nm]); act.play(); let best = 0, bv = -1e9;
    for (let i = 0; i < 48; i++) { act.time = clips[nm].duration * i / 48; mx.update(0); tmp.updateMatrixWorld(true); fl.getWorldPosition(pl); fr.getWorldPosition(pr); if (pl.z - pr.z > bv) { bv = pl.z - pr.z; best = i / 48; } }
    BASE.phaseOff[nm] = best; act.stop();
  }
  return BASE;
}

// ---------- materiales ----------
const numCache = {};
function numberTexture(num, fg, edge) {
  const key = num + fg + edge; if (numCache[key]) return numCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 100px system-ui,sans-serif';
  g.lineWidth = 8; g.strokeStyle = edge; g.fillStyle = fg; g.strokeText(String(num), 64, 70); g.fillText(String(num), 64, 70);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (numCache[key] = t);
}
const PAT = { solid: 0, stripes: 1, hoops: 2, halves: 3, centre: 4, band: 5, sash: 6, sleeves: 7 };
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
const VERT = `attribute float aRegion;\nflat varying float vReg;\nvarying vec3 vBind;\nuniform vec4 uHair;\nuniform vec4 uHair2;\n
float hairMask(vec3 P) {
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  float m = smoothstep(line - 0.004, line + 0.004, P.y);
  if (abs(P.x) > 0.062 && P.z > -0.05 && P.y < 1.70) m *= 0.0;           // orejas y patillas
  if (uHair2.w > 0.5) m *= smoothstep(0.034, 0.026, abs(P.x));             // cresta
  return m;
}
float hairMaskV(vec3 P) {                    // para el volumen: borde más suave (la cabeza tiene pocos vértices)
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  float m = smoothstep(line - 0.01, line + 0.03, P.y);
  m *= 1.0 - smoothstep(0.055, 0.075, abs(P.x)) * step(-0.05, P.z) * (1.0 - smoothstep(1.68, 1.72, P.y));
  if (uHair2.w > 0.5) m *= smoothstep(0.04, 0.02, abs(P.x));
  return m;
}\n`;
const FRAG = `flat varying float vReg;\nvarying vec3 vBind;\nuniform vec3 uC1,uC2,uShorts,uSocks,uBoot,uSkin,uGlove,uHairC;\nuniform float uPat,uSleeve,uNumOn,uBeard,uTat;\nuniform vec4 uHair;\nuniform vec4 uHair2;\nuniform sampler2D uNum;\n
float hash3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float hairMask(vec3 P) {
  float line = mix(uHair.x, uHair.y, smoothstep(0.03, -0.09, P.z));
  float m = smoothstep(line - 0.004, line + 0.004, P.y);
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
  vec3 sleeve = pt == 7 ? uC2 : shirt;
  if (rg < 0.5) {                                                        // cabeza: pelo y barba
    float hm = hairMask(P);
    float n = hash3(floor(P * (uHair2.z > 1.5 ? vec3(60.0, 18.0, 60.0) : uHair2.z > 0.5 ? vec3(130.0) : vec3(420.0, 90.0, 420.0))));
    vec3 hc = uHairC * (0.72 + 0.4 * n);
    if (uBeard > 0.5 && P.z > 0.02 && P.y < 1.668 && P.y > 1.575) {
      float lips = step(abs(P.x), 0.026) * step(1.618, P.y) * step(P.y, 1.636);
      float bm = uBeard < 1.5 ? 0.35 : uBeard < 2.5 ? step(abs(P.x), 0.032) * step(P.y, 1.62) * 0.9
               : uBeard < 3.5 ? 0.7 * smoothstep(1.652, 1.638, P.y + max(0.0, 0.03 - abs(P.x)) * 0.0)
               : step(abs(P.x), 0.034) * step(1.633, P.y) * step(P.y, 1.645) * 0.85;
      bm *= (1.0 - lips) * smoothstep(0.072, 0.05, abs(P.x) - (P.y - 1.58) * 0.15) * (0.55 + 0.6 * hash3(floor(P * 700.0)));
      col = mix(col, uHairC * 0.75 + col * 0.1, clamp(bm, 0.0, 1.0));
    }
    col = mix(col, hc, hm);
  }
  else if (rg < 1.5) { if (P.y < 1.475) { col = uC2; cloth = 1.0; } }    // cuello de la camiseta
  else if (rg < 2.5) { col = shirt; cloth = 1.0; }
  else if (rg < 4.5) { float ax = abs(P.x); if (ax < uSleeve) { col = ax > uSleeve - 0.022 ? uC2 : sleeve; cloth = 1.0; }
    // v48: tatuajes (1 manga en el brazo derecho, 2 los dos brazos, 3 sólo antebrazo izquierdo): tinta con motivo propio
    else if (uTat > 0.5) {
      bool arm = uTat < 1.5 ? P.x < 0.0 : uTat < 2.5 ? true : (P.x > 0.0 && ax > 0.46);
      if (arm && ax < 0.655) {
        float a = atan(P.z, P.y - 1.42);
        float w = sin(ax * 95.0 + sin(a * 3.0) * 2.2) * sin(a * 5.0 + ax * 40.0);
        float ring = smoothstep(0.012, 0.0, abs(fract(ax * 11.0) - 0.5) - 0.44);
        float ink = max(smoothstep(0.35, 0.6, abs(w)), ring * 0.8) * smoothstep(uSleeve, uSleeve + 0.03, ax) * smoothstep(0.655, 0.62, ax);
        col = mix(col, vec3(0.05, 0.06, 0.09) + col * 0.15, ink * 0.78);
      } } }
  else if (rg < 5.5) { if (uGlove.r >= 0.0) { col = uGlove; cloth = 0.6; } }
  else if (rg < 6.5) { cloth = 1.0; col = P.y > 1.0 ? shirt : (P.y > 0.975 ? mix(uShorts, uC2, 0.6) : uShorts); }
  else if (rg < 7.5) { if (P.y > 0.69) { col = P.y < 0.71 ? mix(uShorts, uC2, 0.5) : uShorts; cloth = 1.0; } }
  else if (rg < 8.5) { if (P.y < 0.48) { col = P.y > 0.455 ? mix(uSocks, uC2, 0.6) : uSocks; cloth = 1.0; } }
  else { cloth = 1.0; col = P.y < 0.022 ? vec3(0.06) : uBoot; }
  if (uNumOn > 0.5 && rg > 1.5 && rg < 2.5) {
    if (P.z < -0.04 && abs(P.x) < 0.14 && P.y > 1.10 && P.y < 1.40) {
      vec4 t = texture2D(uNum, vec2(0.5 - P.x / 0.28, (P.y - 1.10) / 0.3)); col = mix(col, t.rgb, t.a);
    } else if (P.z > 0.06 && P.x < -0.05 && P.x > -0.13 && P.y > 1.30 && P.y < 1.39) {
      vec4 t = texture2D(uNum, vec2((P.x + 0.13) / 0.08, (P.y - 1.30) / 0.09)); col = mix(col, t.rgb, t.a);
    } else if (P.z > 0.06 && P.x > 0.06 && P.x < 0.13 && P.y > 1.30 && P.y < 1.39) {
      vec2 q = vec2((P.x - 0.095) / 0.022, (P.y - 1.35) / 0.028); float r2 = dot(q, q); if (r2 < 1.0) col = r2 > 0.6 ? mix(uC2, vec3(1.0), 0.5) : uC2;
    }
  }
  if (cloth > 0.0) col *= 0.93 + 0.07 * hash3(floor(P * 900.0));          // trama de la tela
  diffuseColor.rgb = col;
  float vCloth = cloth;
`;
// La textura del cuerpo ya es piel clara-media: se tiñe con la razón (suavizada) entre el tono pedido y el de la textura,
// sin dejar que los tonos oscuros se queden negros con la iluminación del estadio.
const SKIN_REF = new THREE.Color(0xe0ac82);
function skinTint(hex) {
  const c = new THREE.Color(hex);
  return new THREE.Color(Math.pow(c.r / SKIN_REF.r, 0.55), Math.pow(c.g / SKIN_REF.g, 0.55), Math.pow(c.b / SKIN_REF.b, 0.55));
}
export function kitMaterial(base, o) {
  const hs = HAIR[o.hair ?? 0] || HAIR[0];
  const U = {
    uC1: { value: new THREE.Color(o.c1) }, uC2: { value: new THREE.Color(o.c2) }, uShorts: { value: new THREE.Color(o.shorts) },
    uSocks: { value: new THREE.Color(o.socks) }, uBoot: { value: new THREE.Color(o.boot) },
    uSkin: { value: skinTint(o.skin) },
    uGlove: { value: o.glove != null ? new THREE.Color(o.glove) : new THREE.Color(-1, -1, -1) }, uHairC: { value: new THREE.Color(o.hairColor ?? 0x15100a) },
    uPat: { value: PAT[o.pattern] ?? 0 }, uSleeve: { value: o.sleeve ?? 0.34 }, uBeard: { value: o.beard ?? 0 },
    uHair: { value: new THREE.Vector4(hs.f, hs.b, hs.t, hs.top) }, uHair2: { value: new THREE.Vector4(hs.side, 0, hs.curl, hs.mohawk ? 1 : 0) },
    uNumOn: { value: o.num !== '' && o.num != null ? 1 : 0 }, uTat: { value: o.tattoo || 0 },
    uNum: { value: numberTexture(o.num ?? '', lum(o.c1) > 0.6 ? '#111111' : '#ffffff', lum(o.c1) > 0.6 ? '#ffffff' : '#000000') },
  };
  const m = base.clone();
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vReg = aRegion; vBind = position;
      { float rg = floor(aRegion + 0.5);
        float inflate = (rg > 1.5 && rg < 2.5) || (rg > 5.5 && rg < 7.5 && position.y > 0.69) ? 0.012 : (rg > 2.5 && rg < 4.5 && abs(position.x) < 0.34) ? 0.008 : 0.0;
        if (rg < 0.5 && uHair.z > 0.0) { float hm = hairMaskV(position); float topk = smoothstep(1.66, 1.81, position.y);
          float sidek = 1.0 - uHair2.x * smoothstep(0.04, 0.08, abs(position.x)) * (1.0 - topk);
          inflate = hm * uHair.z * (0.55 + uHair.w * topk) * max(0.15, sidek); }
        transformed += objectNormal * inflate; }`);
    sh.fragmentShader = FRAG + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.88, vCloth);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, vCloth * 0.95));');
  };
  m.customProgramCacheKey = () => 'kitskin3';
  return m;
}

// ---------- instancia por jugador ----------
export function attachSkin(p, look) {
  if (!BASE) return null;
  const model = cloneSkinned(BASE.tpl);
  const wrap = new THREE.Group(); wrap.quaternion.copy(MI); wrap.add(model);
  const lean = new THREE.Group(); lean.add(wrap); p.g.add(lean);
  const owned = [], small = []; let mesh = null;
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    if (o.geometry.attributes.aRegion) { o.material = kitMaterial(o.material, look); mesh = o; owned.push(o.material); }
    else small.push(o);                               // cejas y ojos: de lejos no se ven (menos llamadas de dibujo)
    if (!o.geometry.attributes.aRegion && /Hair/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(look.hairColor ?? 0x15100a); owned.push(o.material); }   // cejas
  });
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const mixer = new THREE.AnimationMixer(model);
  const loco = LOCO.map(nm => { const a = mixer.clipAction(BASE.clips[nm]); a.play(); a.setEffectiveWeight(0); return a; });
  const act = {}; for (const nm in BASE.clips) if (!LOCO.includes(nm)) { const a = mixer.clipAction(BASE.clips[nm]); a.setEffectiveWeight(0); act[nm] = a; }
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
  return { geoHi: mesh && mesh.geometry, model, mesh, owned, small, mixer, loco, act, cur: null, bones, lean, head: att, w: 1, list: MAP.map(([bn, j]) => [bones[bn], BASE.K[bn], j]) };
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
  if ((p.holdThrow || p.throwT > 0) && BASE.clips.AR_Throw) {   // v82: saque de banda: balón sobre la cabeza y lanzamiento
    if (p.holdThrow) return { name: 'AR_Throw', time: 1.3 + Math.sin(S.nowT * 2.2) * 0.04, weight: 1 };
    return { name: 'AR_Throw', time: 1.45 + 0.75 * Math.min(1, 1 - p.throwT / 0.45), weight: 1 };
  }
  const kick = p.swingK > 0 || p.kickT > 0 || p.passT > 0;
  if (kick && !(p.headT > 0) && !p.holdBall) {
    const shot = p.strikeKind === 'shot' || p.kickT > 0;
    if (!S.kick || S.kick.over) {                         // elige un golpeo nuevo para cada tiro o pase
      const list = (shot ? SHOT_KICKS : PASS_KICKS).filter(id => BASE.clips['Kick_' + id + '_R']);
      S.kick = { id: list[hashN(p, S.kickN = (S.kickN || 0) + 1) % list.length], foot: p.kickingFoot === 0 ? 'L' : 'R', shot };
    }
    const clip = BASE.clips['Kick_' + S.kick.id + '_' + S.kick.foot], tc = clip.userData.contact;
    const W = S.kick.shot ? 0.62 : 0.45, F = S.kick.shot ? 0.7 : 0.5;     // armado y seguimiento usados del clip
    let time;
    if (p.swingK > 0 && !(p.kickT > 0) && !(p.passT > 0)) time = tc - W * (1 - p.swingK);
    else { const left = p.kickT > 0 ? p.kickT : p.passT, total = p.kickT > 0 ? 0.42 : 0.3; time = tc + F * Math.min(1, 1 - left / total); }
    return { name: clip.name, time, weight: 1 };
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
  if (p.jumpY > 0.02 && BASE.clips.Jump_Loop) return { name: 'Jump_Loop', time: null, weight: 1 };   // v55: barrera que salta
  if (p.gkThrowT > 0) return { name: 'OverhandThrow', time: (1 - p.gkThrowT / 0.5) * 0.9 + 0.2, weight: 1 };
  if (p.celebrating && arCele(p)) {               // v82: celebración capturada; mientras corre hacia el banderín, corre
    const nm = AR_CELE[p.celeType | 0], d = BASE.clips[nm].duration, sp = Math.hypot(p.vx || 0, p.vz || 0);
    if (!(S.ceE > 0) && sp > (nm === 'AR_Cele_Knee' ? 4.5 : 1.6)) return moveAct(p, S, dt);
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
    if (p.jockeyD > 0 && p.jockeyD < 4.5 && sp < 1.3 && !(p.pokeT > 0) && !(p.tackleT > 0) && !(p.blockT > 0) && BASE.clips.AR_Jockey)
      return { name: 'AR_Jockey', time: pingPong(S.nowT * 0.9 + hashN(p, 5) * 0.01, BASE.clips.AR_Jockey.duration), weight: 1 }; }
  return moveAct(p, S, dt);
}
// v54: frenada en seco y giro brusco con captura real (CMU 16_08 y 16_41/16_43; en los giros se quitó el giro del
// cuerpo al convertirlos: queda el gesto de apoyar, inclinarse y empujar, y la orientación la sigue poniendo el juego).
// El tiempo del clip avanza con lo que ha frenado o girado el jugador, no con el reloj: los pies van con el cuerpo.
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const STOP_V = 3.6, STOP_DEC = 5, TURN_RATE = 2.4;
function moveAct(p, S, dt) {
  const sp = Math.hypot(p.vx || 0, p.vz || 0), M0 = S.mo || (S.mo = { lsp: sp, lhd: null, st: null, tu: null });
  if (!(S.nowT - (M0.t ?? -9) < 0.5)) { M0.lsp = M0.lspHi = sp; M0.lhd = null; M0.st = M0.tu = null; }   // venía de otra acción: sin historia
  M0.t = S.nowT;
  const hd = sp > 1.2 ? Math.atan2(p.vz, p.vx) : null, rate = hd != null && M0.lhd != null && dt > 0 ? wrapA(hd - M0.lhd) / dt : 0;
  const dec = dt > 0 ? (M0.lsp - sp) / dt : 0;
  M0.lsp = sp; M0.lhd = hd;
  const busy = procWanted(p, sp);
  if (busy) { M0.st = M0.tu = null; return null; }
  // giro brusco a media velocidad (antes que la frenada: al girar el juego también frena un poco)
  if (!M0.tu && !M0.st && sp > 2 && sp < 7.5 && Math.abs(rate) > TURN_RATE) M0.tu = { sd: Math.sign(rate), a: 0, slow: 0, e: 0, u: 0 };
  if (M0.tu) {
    const tu = M0.tu; tu.e += dt; tu.a += Math.max(0, rate * tu.sd) * dt;
    tu.slow = Math.abs(rate) < 0.9 || rate * tu.sd < 0 ? tu.slow + dt : 0;
    const clip = BASE.clips[tu.sd > 0 ? 'TurnR_CMU' : 'TurnL_CMU'];
    tu.u = Math.min(1, tu.u + Math.max(0, Math.min(Math.max(tu.a / (Math.PI / 2), tu.e / 0.95) - tu.u, dt / 0.45)));   // como mucho ~2x
    if (tu.u >= 1 || sp < 0.6 && tu.e > 0.3) M0.tu = null;
    else return { name: clip.name, time: tu.u * clip.duration, weight: 1 };
  }
  // frenada: venía corriendo y frena fuerte sin girar
  if (!M0.st && M0.lspHi > STOP_V && dec > STOP_DEC && sp < M0.lspHi * 0.7 && Math.abs(rate) < 1.5) M0.st = { u: 0, e: 0, lo: sp, v0: M0.lspHi };
  M0.lspHi = Math.max(sp, (M0.lspHi || 0) * Math.exp(-dt * 3));
  if (M0.st) {
    const st = M0.st; st.e += dt; st.lo = Math.min(st.lo, sp);
    // el juego frena en ~0,3 s: el gesto (último apoyo, flexión y recuperación) dura al menos ~0,6 s
    st.u = Math.min(1, st.u + Math.max(0, Math.min(Math.max(1 - sp / st.v0, st.e / 1.1) - st.u, dt / 0.6)));
    if (sp > st.lo + 1.2 || st.u >= 1) M0.st = null;   // vuelve a arrancar, o terminó el gesto
    else return { name: 'Stop_CMU', time: st.u * BASE.clips.Stop_CMU.duration, weight: 1 };
  }
  return null;
}
function procWanted(p, sp) {
  if (p.skillT > 0 || p.controlT > 0 || p.heelT > 0 || p.blockT > 0 || p.windup > 0) return 1;
  if (p.headT > 0 || p.throwT > 0 || p.holdThrow || p.holdBall || p.catchT > 0 || p.punchT > 0) return 1;
  if (p.pokeT > 0 || p.diveT > 0 || p.getUpT > 0 || (p.slideT > 0 && p.role === 'GK')) return 1;
  if ((p.celebrating && !arCele(p)) || p.waving || p.celeMate || p.drinking || p.lifting > 0) return 1;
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
export function driveSkin(p, t, dt) {
  const S = p.skin; if (!S) return;
  S.acc = (S.acc || 0) + dt;
  S.f = (S.f || 0) + 1;
  if (p._vis === false ? S.f % 4 : (p._camD || 0) > 30 && S.f % 2) return;   // v81: fuera de cámara, 1 de cada 4 fotogramas
  dt = S.acc; S.acc = 0;
  const near = (p._camD || 0) < 22; if (S.smallOn !== near) { S.smallOn = near; for (const o of S.small) o.visible = near; }
  if (BASE.lodGeo && S.mesh) { const far = (p._camD || 0) > (S.lod ? 24 : 27); if (S.lod !== far) { S.lod = far; S.mesh.geometry = far ? BASE.lodGeo : S.geoHi; } }   // v81: malla lejana (con margen para no parpadear)
  const sp = Math.hypot(p.vx || 0, p.vz || 0);
  // capa 2: acción capturada
  S.nowT = t;
  const A = actionFor(p, S, dt);
  if (A) {
    if (S.cur !== A.name) { S.prevAct = S.cur; S.cur = A.name; S.aT = 0; }
    S.aT += dt;
  } else if (S.cur) { S.prevAct = S.cur; S.cur = null; }
  const wantA = A ? 1 : 0;
  S.wa = (S.wa || 0) + (wantA - (S.wa || 0)) * (1 - Math.exp(-dt * (wantA ? 22 : 8)));
  if (S.wa < 0.003) S.wa = 0; if (S.wa > 0.997) S.wa = 1;
  const want = A ? 0 : procWanted(p, sp);
  const fast = want && (p.diveT > 0 || p.headT > 0 || p.pokeT > 0 || p.skillT > 0);
  S.w += (want - S.w) * (1 - Math.exp(-dt * (fast ? 30 : 10)));
  if (S.w < 0.002) S.w = 0; if (S.w > 0.998) S.w = 1;
  const w = S.w, wa = S.wa;
  // capas 1+2 en el mezclador
  if (w < 1) {
    let a = 0, b = 1, k = 0;
    if (sp <= LOCO_SPEED[1]) k = Math.max(0, (sp - 0.35) / (LOCO_SPEED[1] - 0.35));
    else { for (a = 1; a < NF - 2 && sp > LOCO_SPEED[a + 1]; a++); b = a + 1; k = Math.min(1, (sp - LOCO_SPEED[a]) / (LOCO_SPEED[b] - LOCO_SPEED[a])); }
    const ph = frac((p.phase || 0) / TAU - 0.25), lw = 1 - wa;
    // dirección de marcha, suavizada para que no parpadee al cambiar
    const dw = dirW(p, sp), D = S.dw || (S.dw = { f: 1, b: 0, l: 0, r: 0 }), ek = 1 - Math.exp(-dt * 9);
    for (const q in D) D[q] += (dw[q] - D[q]) * ek;
    const dk = Math.min(1, sp / 1.2);   // parado: el idle va en la mezcla de frente
    const fW = 1 - dk * (D.b + D.l + D.r);
    S.loco.forEach((act, i) => {
      const wv = i < NF ? (i === a ? 1 - k : i === b ? k : 0) * fW : dk * (i === NF ? D.b : i === NF + 1 ? D.l : D.r);
      act.setEffectiveWeight(wv * lw);
      const c = act.getClip();
      act.time = i === 0 ? (t * 0.9 + (p.num || 0) * 0.37) % c.duration : frac(ph + BASE.phaseOff[c.name]) * c.duration;
    });
    for (const nm in S.act) {
      const ac = S.act[nm], on = nm === S.cur && A;
      if (on) {
        if (!ac.isRunning()) ac.play();
        const d = ac.getClip().duration;
        ac.time = A.time != null ? Math.max(0, Math.min(d - 2e-3, A.time)) + (S.f & 1) * 1e-3 : (S.aT % d);
        // (v82: el +1 ms alterno obliga al mezclador a reescribir los huesos: si el tiempo no cambia, three.js no los
        // vuelve a escribir y la mezcla con la pose procedural de debajo los iba arrastrando fotograma a fotograma)
        ac.setEffectiveWeight(wa);
      } else if (ac.isRunning()) {
        if (nm === S.prevAct && wa > 0 && !S.cur) ac.setEffectiveWeight(wa); else { ac.setEffectiveWeight(0); ac.stop(); }
      }
    }
    S.mixer.update(0);
    if (wa < 1) { const hp = S.bones.pelvis.position; hp.x = BASE.pelvisRest.x * (1 - wa) + hp.x * wa; hp.y = BASE.pelvisRest.y * (1 - wa) + hp.y * wa; }
  }
  // capa 3: pose procedural
  if (w > 0) {
    rigWorld(p);
    const gq = p.g.getWorldQuaternion(_q2);
    const PW = S.pw || (S.pw = {});
    const root = S.bones.pelvis.parent; root.getWorldQuaternion(PW[root.name] || (PW[root.name] = new THREE.Quaternion()));
    for (const [bone, K, j] of S.list) {
      const tgt = _q.copy(gq).multiply(WQ[j]).multiply(K);
      const local = _l.copy(PW[bone.parent.name]).invert().multiply(tgt);
      (PW[bone.name] || (PW[bone.name] = new THREE.Quaternion())).copy(tgt);
      if (w >= 1) bone.quaternion.copy(local); else bone.quaternion.slerp(local, w);
    }
    _v.set(0, 0.96, 0).applyQuaternion(p.body.quaternion).add(p.body.position); _v.y -= 0.96; _v.multiplyScalar(0.99).applyQuaternion(M).applyQuaternion(BASE.rootQI);
    const hp = S.bones.pelvis.position;
    const tx = BASE.pelvisRest.x + _v.x, ty = BASE.pelvisRest.y + _v.y, tz = BASE.pelvisRest.z + _v.z;
    if (w >= 1) hp.set(tx, ty, tz); else hp.lerp(_v.set(tx, ty, tz), w);
  }
  S.lean.rotation.x = (1 - w) * (1 - wa) * clamp((p._turn || 0) * sp * 0.02, -0.25, 0.25);
  const yaw = clamp(p.lookYaw || 0, -1.2, 1.2) * (1 - w) * (1 - wa);
  if (yaw) { const nb = S.bones.neck_01; nb.getWorldQuaternion(_q); _v.set(0, 1, 0).applyQuaternion(_q.invert()); nb.quaternion.multiply(_q2.setFromAxisAngle(_v, yaw * 0.6)); }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
