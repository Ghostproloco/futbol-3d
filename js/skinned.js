// Futbolista con malla de una pieza y esqueleto real (maniquí CC0 de Quaternius, assets/players/LICENCIA.txt).
// Movimiento por capas:
//  1. Captura de movimiento (mocap): parado, andar, trotar y esprintar mezclados por velocidad y sincronizados con
//     la zancada del juego (p.phase), para que los pies sigan el ritmo real del jugador.
//  2. Pose procedural de models.js: tiros, pases, regates, entradas, porteros, celebraciones, caídas... El esqueleto
//     invisible de siempre (p.legs, p.knees, ...) se sigue animando igual y su pose se copia a los huesos.
//  Se pasa de una capa a otra con un fundido corto por hueso.
// La equipación se pinta en el shader por zonas del cuerpo (camiseta, pantalón, medias, botas, piel) a partir de la
// posición de cada vértice en la pose de reposo: no hace falta textura y cada equipo cambia sólo unos uniformes.
import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../lib/addons/SkeletonUtils.js';
import { mergeGeometries } from '../lib/addons/BufferGeometryUtils.js';

const URL_GLB = new URL('../assets/players/futbolista.glb', import.meta.url).href;
// Zonas del cuerpo (atributo aRegion)
const R = { head: 0, neck: 1, torso: 2, upper: 3, fore: 4, hand: 5, hips: 6, thigh: 7, shin: 8, foot: 9 };
const regionOf = n => /head/.test(n) ? R.head : /neck/.test(n) ? R.neck : /spine|shoulder/.test(n) ? R.torso
  : /upper_arm/.test(n) ? R.upper : /forearm/.test(n) ? R.fore : /hand|f_|thumb/.test(n) ? R.hand
  : /hips/.test(n) ? R.hips : /thigh/.test(n) ? R.thigh : /shin/.test(n) ? R.shin : /foot|toe/.test(n) ? R.foot : R.torso;

// Hueso del maniquí <- articulación del esqueleto procedural (models.js). 'body+pelvis' = la pelvis lleva también
// la rotación del cuerpo entero (estiradas, plancha, caídas).
const MAP = [
  ['DEF-hips', 'pelvis'], ['DEF-spine001', 'spine'], ['DEF-spine002', 'spine'], ['DEF-spine003', 'upper'],
  ['DEF-shoulderL', 'upper'], ['DEF-shoulderR', 'upper'], ['DEF-neck', 'neck'], ['DEF-head', 'head'],
  ['DEF-upper_armL', 'arms0'], ['DEF-forearmL', 'elbows0'], ['DEF-handL', 'wrists0'],
  ['DEF-upper_armR', 'arms1'], ['DEF-forearmR', 'elbows1'], ['DEF-handR', 'wrists1'],
  ['DEF-thighL', 'legs0'], ['DEF-shinL', 'knees0'], ['DEF-footL', 'feet0'], ['DEF-toeL', 'toes0'],
  ['DEF-thighR', 'legs1'], ['DEF-shinR', 'knees1'], ['DEF-footR', 'feet1'], ['DEF-toeR', 'toes1'],
];
const LOCO = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'];
const LOCO_SPEED = [0, 1.5, 4.3, 7.4];               // m/s a los que cada ciclo se ve natural

let BASE = null;
export const skinReady = new GLTFLoader().loadAsync(URL_GLB).then(prepare).catch(e => { console.warn('futbolista.glb', e); return null; });
export const skinLoaded = () => !!BASE;

const M = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);   // ejes del juego -> maniquí
const MI = M.clone().invert();

function prepare(gltf) {
  const src = gltf.scene; src.updateMatrixWorld(true);
  const meshes = []; src.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const skel = meshes[0].skeleton, names = skel.bones.map(b => b.name);
  // Una sola geometría (las dos primitivas del maniquí usan el mismo esqueleto): una llamada de dibujo por jugador
  const geos = meshes.map(m => { const g = m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k); return g; });
  for (const g of geos) for (const k of ['position', 'normal', 'skinWeight']) {           // quitar cuantización
    const a = g.attributes[k]; if (a.normalized || !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); }
  }
  let geo = mergeGeometries(geos);
  // Zona de cada vértice según el hueso que más lo mueve; fuera la cabeza (va la cabeza con cara de models.js)
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = si.count, reg = new Float32Array(n);
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > bw) { bw = w; best = si.getComponent(i, j); } } reg[i] = regionOf(names[best]); }
  const idx = geo.index.array, keep = [];
  for (let t = 0; t < idx.length; t += 3) if (!(reg[idx[t]] === R.head && reg[idx[t + 1]] === R.head && reg[idx[t + 2]] === R.head)) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  geo.setIndex(keep); geo.setAttribute('aRegion', new THREE.BufferAttribute(reg, 1));
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.6;     // margen para poses estiradas
  // Plantilla: el mismo árbol de huesos con una única malla
  const tpl = src.clone(true);
  const rm = []; tpl.traverse(o => { if (o.isSkinnedMesh) rm.push(o); }); for (const o of rm) o.parent.remove(o);
  const holder = tpl.getObjectByName(meshes[0].parent.name) || tpl;
  const bones = names.map(nm => tpl.getObjectByName(nm));
  const sm = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  sm.name = 'futbolista'; sm.frustumCulled = false;
  holder.add(sm); sm.bind(new THREE.Skeleton(bones, skel.boneInverses.map(m => m.clone())), meshes[0].bindMatrix.clone());
  const clips = {}; for (const c of gltf.animations) clips[c.name] = c;
  // Pose de referencia = la del esqueleto procedural en reposo: brazos colgando, palmas hacia dentro
  tpl.updateMatrixWorld(true);
  const restWorld = {}; for (const b of bones) restWorld[b.name] = b.getWorldQuaternion(new THREE.Quaternion());
  const down = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3();
  for (const s of ['L', 'R']) {
    const ua = tpl.getObjectByName('DEF-upper_arm' + s), fa = tpl.getObjectByName('DEF-forearm' + s);
    ua.getWorldPosition(a); fa.getWorldPosition(c); dir.subVectors(c, a).normalize();
    const sw = new THREE.Quaternion().setFromUnitVectors(dir, down);
    for (const nm of ['DEF-upper_arm', 'DEF-forearm', 'DEF-hand']) restWorld[nm + s] = sw.clone().multiply(restWorld[nm + s]);
  }
  // K = (rotación del hueso en la pose de referencia, en ejes del juego): hueso = articulación · K
  const K = {}; for (const [bn] of MAP) K[bn] = MI.clone().multiply(restWorld[bn]);
  const hips = tpl.getObjectByName('DEF-hips');
  BASE = { tpl, clips, K, hipsRest: hips.position.clone(), rootQI: hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), hipsY: hips.getWorldPosition(new THREE.Vector3()).y, phaseOff: {} };
  // Desfase de cada ciclo: momento en que el pie izquierdo va más adelantado (el juego lo tiene en p.phase = π/2)
  const tmp = cloneSkinned(tpl), mx = new THREE.AnimationMixer(tmp), fl = tmp.getObjectByName('DEF-footL'), fr = tmp.getObjectByName('DEF-footR');
  const pl = new THREE.Vector3(), pr = new THREE.Vector3();
  for (const nm of LOCO.slice(1)) {
    const act = mx.clipAction(clips[nm]); act.play(); let best = 0, bv = -1e9;
    for (let i = 0; i < 48; i++) { act.time = clips[nm].duration * i / 48; mx.update(0); tmp.updateMatrixWorld(true); fl.getWorldPosition(pl); fr.getWorldPosition(pr); if (pl.z - pr.z > bv) { bv = pl.z - pr.z; best = i / 48; } }
    BASE.phaseOff[nm] = best; act.stop();
  }
  return BASE;
}

// ---------- material de la equipación ----------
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
const VERT_HEAD = `attribute float aRegion;\nvarying float vReg;\nvarying vec3 vBind;\n`;
const FRAG_HEAD = `varying float vReg;\nvarying vec3 vBind;\nuniform vec3 uC1,uC2,uShorts,uSocks,uBoot,uSkin,uGlove;\nuniform float uPat,uSleeve,uNumOn;\nuniform sampler2D uNum;\n`;
const FRAG_COLOR = `
  float rg = floor(vReg + 0.5);
  vec3 P = vBind, col = uSkin;
  vec3 shirt = uC1;
  int pt = int(uPat + 0.5);
  if (pt == 1 && fract(P.x * 7.0 + 0.25) < 0.45) shirt = uC2;
  else if (pt == 2 && fract(P.y * 6.5) < 0.4) shirt = uC2;
  else if (pt == 3 && P.x > 0.0) shirt = uC2;
  else if (pt == 4 && abs(P.x) < 0.065) shirt = uC2;
  else if (pt == 5 && P.y > 1.2 && P.y < 1.27) shirt = uC2;
  else if (pt == 6 && P.z > 0.0 && abs(P.x - (P.y - 1.22) * 0.9) < 0.06) shirt = uC2;
  vec3 sleeve = pt == 7 ? uC2 : shirt;
  if (rg < 1.5) col = (P.y > 1.455) ? uSkin : uC2;                              // cuello y ribete
  else if (rg < 2.5) col = shirt;
  else if (rg < 4.5) { float ax = abs(P.x); col = ax < uSleeve ? (ax > uSleeve - 0.025 ? uC2 : sleeve) : uSkin; }
  else if (rg < 5.5) col = uGlove;
  else if (rg < 6.5) col = P.y > 0.985 ? shirt : (P.y > 0.965 ? uC2 * 0.8 + uShorts * 0.2 : uShorts);
  else if (rg < 7.5) col = P.y > 0.66 ? (P.y < 0.68 ? mix(uShorts, uC2, 0.5) : uShorts) : uSkin;
  else if (rg < 8.5) col = P.y < 0.47 ? (P.y > 0.45 ? uC2 * 0.5 + uSocks * 0.5 : uSocks) : uSkin;
  else col = P.y < 0.018 ? vec3(0.08) : uBoot;
  // dorsal y número pequeño en el pecho
  if (uNumOn > 0.5 && rg > 1.5 && rg < 2.5) {
    if (P.z < -0.02 && abs(P.x) < 0.14 && P.y > 1.08 && P.y < 1.38) {
      vec4 t = texture2D(uNum, vec2(0.5 - P.x / 0.28, (P.y - 1.08) / 0.3)); col = mix(col, t.rgb, t.a);
    } else if (P.z > 0.05 && P.x < -0.05 && P.x > -0.13 && P.y > 1.28 && P.y < 1.37) {
      vec4 t = texture2D(uNum, vec2((P.x + 0.13) / 0.08, (P.y - 1.28) / 0.09)); col = mix(col, t.rgb, t.a);
    } else if (P.z > 0.05 && P.x > 0.06 && P.x < 0.13 && P.y > 1.28 && P.y < 1.37) {
      vec2 q = vec2((P.x - 0.095) / 0.035, (P.y - 1.33) / 0.045); if (dot(q, q) < 1.0) col = mix(uC2, vec3(1.0), 0.25);   // escudo
    }
  }
  vec4 diffuseColor = vec4(col, opacity);
`;
export function kitMaterial(o) {
  const U = {
    uC1: { value: new THREE.Color(o.c1) }, uC2: { value: new THREE.Color(o.c2) }, uShorts: { value: new THREE.Color(o.shorts) },
    uSocks: { value: new THREE.Color(o.socks) }, uBoot: { value: new THREE.Color(o.boot) }, uSkin: { value: new THREE.Color(o.skin) },
    uGlove: { value: new THREE.Color(o.glove ?? o.skin) }, uPat: { value: PAT[o.pattern] ?? 0 }, uSleeve: { value: o.sleeve ?? 0.42 },
    uNumOn: { value: o.num !== '' && o.num != null ? 1 : 0 },
    uNum: { value: numberTexture(o.num ?? '', lum(o.c1) > 0.6 ? '#111111' : '#ffffff', lum(o.c1) > 0.6 ? '#ffffff' : '#000000') },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vReg = aRegion; vBind = position;');
    sh.fragmentShader = FRAG_HEAD + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', FRAG_COLOR);
  };
  m.customProgramCacheKey = () => 'kitskin1';
  return m;
}

// ---------- instancia por jugador ----------
// p: el objeto de buildPlayer (con el esqueleto procedural). Devuelve el estado de la malla con huesos.
export function attachSkin(p, look) {
  if (!BASE) return null;
  const model = cloneSkinned(BASE.tpl);
  const wrap = new THREE.Group(); wrap.quaternion.copy(MI); wrap.add(model);
  const lean = new THREE.Group(); lean.add(wrap); p.g.add(lean);
  let mesh = null; model.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mesh.material = kitMaterial(look);
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const mixer = new THREE.AnimationMixer(model);
  const loco = LOCO.map(nm => { const a = mixer.clipAction(BASE.clips[nm]); a.play(); a.setEffectiveWeight(0); return a; });
  // la cabeza con cara y pelo de models.js va pegada al hueso de la cabeza
  const hb = bones['DEF-head'], att = new THREE.Group();
  model.updateMatrixWorld(true);
  const hq = hb.getWorldQuaternion(new THREE.Quaternion()), hp = hb.getWorldPosition(new THREE.Vector3());
  const mq = model.getWorldQuaternion(new THREE.Quaternion()), mp = model.getWorldPosition(new THREE.Vector3());
  // en ejes del maniquí: centro de la cabeza a 1,70 m y la cara mirando a +z (el juego usa +x delante: giro M)
  const qb = mq.clone().invert().multiply(hq), pb = hp.sub(mp).applyQuaternion(mq.clone().invert()).divide(model.getWorldScale(new THREE.Vector3()));
  att.quaternion.copy(qb.clone().invert().multiply(M));
  att.position.set(0, 1.70 - pb.y, 0.012 - pb.z).applyQuaternion(qb.clone().invert());
  hb.add(att);
  return { model, mesh, mixer, loco, bones, lean, head: att, w: 1, list: MAP.map(([bn, j]) => [bones[bn], BASE.K[bn], j]), q: {} };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _l = new THREE.Quaternion(), _v = new THREE.Vector3();
const WQ = {};                               // rotación de cada articulación procedural respecto a p.g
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
// ¿Está haciendo algo que la captura de movimiento no cubre? Entonces manda la pose procedural.
function procWanted(p, sp) {
  if (p.kickT > 0 || p.passT > 0 || p.swingK > 0 || p.windup > 0 || p.skillT > 0 || p.controlT > 0 || p.heelT > 0 || p.blockT > 0) return 1;
  if (p.headT > 0 || p.throwT > 0 || p.holdThrow || p.holdBall || p.gkThrowT > 0 || p.catchT > 0 || p.punchT > 0) return 1;
  if (p.slideT > 0 || p.pokeT > 0 || p.diveT > 0 || p.getUpT > 0 || p.stun > 0.25) return 1;
  if (p.celebrating || p.waving || p.celeMate || p.dejected) return 1;
  if (p.gkReady || (p.shield || 0) > 0 || (p.carryT > 0 && Math.abs(p.turnK || 0) > 0.9 && sp < 6)) return 1;
  if (sp > 0.35) {                                          // de lado o de espaldas: la captura sólo corre hacia delante
    const fx = Math.cos(p.face), fz = Math.sin(p.face), fwd = (p.vx * fx + p.vz * fz) / sp, lat = (p.vz * fx - p.vx * fz) / sp;
    if (fwd < -0.35 || (Math.abs(lat) > 0.6)) return 1;
  }
  return 0;
}
const TAU = Math.PI * 2, frac = x => x - Math.floor(x);
export function driveSkin(p, t, dt) {
  const S = p.skin; if (!S) return;
  // lejos de la cámara: los huesos se actualizan uno de cada dos fotogramas (no se nota y ahorra la mitad)
  S.acc = (S.acc || 0) + dt;
  if ((p._camD || 0) > 30 && (S.f = (S.f || 0) + 1) % 2) return;
  dt = S.acc; S.acc = 0;
  const sp = Math.hypot(p.vx || 0, p.vz || 0);
  const want = procWanted(p, sp);
  const fast = want && (p.kickT > 0 || p.passT > 0 || p.swingK > 0 || p.diveT > 0 || p.slideT > 0 || p.headT > 0 || p.pokeT > 0);
  S.w += (want - S.w) * (1 - Math.exp(-dt * (fast ? 30 : 10)));
  if (S.w < 0.002) S.w = 0; if (S.w > 0.998) S.w = 1;
  const w = S.w;
  // 1) captura de movimiento
  if (w < 1) {
    let a = 0, b = 0, k = 0;                               // tramo de velocidad y mezcla
    if (sp <= LOCO_SPEED[1]) { a = 0; b = 1; k = Math.max(0, (sp - 0.35) / (LOCO_SPEED[1] - 0.35)); }
    else if (sp <= LOCO_SPEED[2]) { a = 1; b = 2; k = (sp - LOCO_SPEED[1]) / (LOCO_SPEED[2] - LOCO_SPEED[1]); }
    else { a = 2; b = 3; k = Math.min(1, (sp - LOCO_SPEED[2]) / (LOCO_SPEED[3] - LOCO_SPEED[2])); }
    const ph = frac((p.phase || 0) / TAU - 0.25);
    S.loco.forEach((act, i) => {
      const wt = i === a ? 1 - k : i === b ? k : 0; act.setEffectiveWeight(wt);
      const c = act.getClip();
      act.time = i === 0 ? (t * 0.9 + (p.num || 0) * 0.37) % c.duration : frac(ph + BASE.phaseOff[c.name]) * c.duration;
    });
    S.mixer.update(0);
    const hp = S.bones['DEF-hips'].position; hp.x = BASE.hipsRest.x; hp.y = BASE.hipsRest.y;   // sin avance propio (el eje z del hueso raíz es la vertical)
  }
  // 2) pose procedural copiada a los huesos y mezclada con la anterior
  if (w > 0) {
    rigWorld(p);
    const gq = p.g.getWorldQuaternion(_q2);
    const PW = S.pw || (S.pw = {});                        // rotación procedural del padre de cada hueso (mundo)
    const root = S.bones['DEF-hips'].parent; root.getWorldQuaternion(PW[root.name] || (PW[root.name] = new THREE.Quaternion()));
    for (const [bone, K, j] of S.list) {
      const tgt = _q.copy(gq).multiply(WQ[j]).multiply(K);   // rotación deseada del hueso en el mundo
      const local = _l.copy(PW[bone.parent.name]).invert().multiply(tgt);
      (PW[bone.name] || (PW[bone.name] = new THREE.Quaternion())).copy(tgt);
      if (w >= 1) bone.quaternion.copy(local); else bone.quaternion.slerp(local, w);
    }
    // pelvis: altura y desplazamiento del cuerpo (saltos, estiradas, caídas)
    _v.set(0, 0.96, 0).applyQuaternion(p.body.quaternion).add(p.body.position); _v.y -= 0.96; _v.multiplyScalar(0.955).applyQuaternion(M).applyQuaternion(BASE.rootQI);
    const hp = S.bones['DEF-hips'].position;
    const tx = BASE.hipsRest.x + _v.x, ty = BASE.hipsRest.y + _v.y, tz = BASE.hipsRest.z + _v.z;
    if (w >= 1) hp.set(tx, ty, tz); else hp.lerp(_v.set(tx, ty, tz), w);
  }
  // inclinación en las curvas también con la captura de movimiento
  S.lean.rotation.x = (1 - w) * clamp((p._turn || 0) * sp * 0.02, -0.25, 0.25);
  // la cabeza mira al balón
  const yaw = clamp(p.lookYaw || 0, -1.2, 1.2) * (1 - w);
  if (yaw) { const nb = S.bones['DEF-neck']; nb.getWorldQuaternion(_q); _v.set(0, 1, 0).applyQuaternion(_q.invert()); nb.quaternion.multiply(_q2.setFromAxisAngle(_v, yaw * 0.6)); }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
