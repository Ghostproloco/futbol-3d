// Modelos de jugador low-poly totalmente articulados: caderas, rodillas, tobillos (bota), tronco que gira,
// hombros, codos y cabeza que sigue el balón. Animaciones procedurales según el estado del jugador.
import * as THREE from '../lib/three.module.min.js';

const SKIN = [0xf1c7a0, 0xd9a77c, 0xa8714a, 0x5e3a24].map(c => new THREE.MeshLambertMaterial({ color: c }));
const HAIR = [0x1b1208, 0x4a2c12, 0xd9b46a, 0x0e0e0e].map(c => new THREE.MeshLambertMaterial({ color: c }));
const BOOTS = [0x111111, 0xf4f4f4, 0x00e0a0, 0xff5a1f, 0x2d6bff, 0xff2d87].map(c => new THREE.MeshLambertMaterial({ color: c }));
const GLOVE = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 });

const caps = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const G = {
  torso: new THREE.CylinderGeometry(0.215, 0.175, 0.56, 16),
  chest: new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  shoulder: new THREE.SphereGeometry(0.085, 10, 8),
  neck: new THREE.CylinderGeometry(0.052, 0.06, 0.12, 8),
  head: new THREE.SphereGeometry(0.115, 16, 12),
  nose: new THREE.SphereGeometry(0.022, 6, 5),
  ear: new THREE.SphereGeometry(0.028, 6, 5),
  hairShort: new THREE.SphereGeometry(0.124, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
  hairBuzz: new THREE.SphereGeometry(0.119, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hairAfro: new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
  hairBack: new THREE.BoxGeometry(0.1, 0.17, 0.2),
  hips: new THREE.CylinderGeometry(0.185, 0.2, 0.24, 12),
  upperArm: caps(0.056, 0.17).translate(0, -0.13, 0),
  foreArm: caps(0.045, 0.19).translate(0, -0.13, 0),
  hand: new THREE.SphereGeometry(0.052, 8, 6),
  thigh: caps(0.078, 0.28).translate(0, -0.2, 0),
  shortLeg: new THREE.CylinderGeometry(0.092, 0.086, 0.2, 10).translate(0, -0.08, 0),
  shin: caps(0.062, 0.3).translate(0, -0.21, 0),
  boot: new THREE.BoxGeometry(0.25, 0.085, 0.11).translate(0.06, -0.03, 0),
};
const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
const kitCache = {};
// Textura de la camiseta: u=0.25 es el pecho, u=0.75 la espalda (así mapea CylinderGeometry)
function kitTexture(kit, num, gk) {
  const key = [kit.c1, kit.c2, kit.pattern, num, gk || ''].join();
  if (kitCache[key]) return kitCache[key];
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const c1 = gk || kit.c1, c2 = gk ? '#111111' : kit.c2, pat = gk ? 'solid' : kit.pattern;
  g.fillStyle = c1; g.fillRect(0, 0, W, H);
  g.fillStyle = c2;
  if (pat === 'stripes') for (let x = 0; x < W; x += 32) g.fillRect(x + 9, 0, 14, H);
  else if (pat === 'hoops') for (let y = 8; y < H; y += 30) g.fillRect(0, y, W, 13);
  else if (pat === 'halves') g.fillRect(64, 0, 128, H);
  else if (pat === 'band') g.fillRect(0, 46, W, 22);
  else if (pat === 'sash') for (const cx of [64, 192]) { g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx - 40, 0); g.lineTo(cx + 70, H); g.lineTo(cx + 40, H); g.fill(); }
  g.fillStyle = c2; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 5, W, 5);
  // franjas laterales
  g.globalAlpha = 0.5; g.fillRect(0, 10, 6, H); g.fillRect(122, 10, 12, H); g.fillRect(250, 10, 6, H); g.globalAlpha = 1;
  const dark = lum(c1) > 0.6 && pat !== 'stripes';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 62px system-ui,sans-serif'; g.lineWidth = 6;
  g.strokeStyle = dark ? '#ffffff' : '#000000'; g.fillStyle = dark ? '#111111' : '#ffffff';
  g.strokeText(String(num), 192, 64); g.fillText(String(num), 192, 64);
  g.font = '900 20px system-ui,sans-serif'; g.lineWidth = 3;
  g.strokeText(String(num), 44, 38); g.fillText(String(num), 44, 38);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (kitCache[key] = t);
}
const matCache = {};
const mat = (c) => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: new THREE.Color(c) }));

// info: { kit, num, gk(bool), skin, hair, hairCol }
export function buildPlayer(info) {
  const { kit } = info;
  const shirt = mat(info.gk ? kit.gk : kit.c1), sleeve = mat(info.gk ? kit.gk : kit.pattern === 'sleeves' ? kit.c2 : kit.c1);
  const shortsM = mat(info.gk ? '#1a1a1a' : kit.shorts), sock = mat(info.gk ? '#1a1a1a' : kit.socks);
  const skin = SKIN[info.skin % 4], hair = HAIR[info.hairCol % 4];
  const kitM = new THREE.MeshLambertMaterial({ map: kitTexture(kit, info.num, info.gk ? kit.gk : null) });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);             // todo el cuerpo (inclinaciones, saltos)
  const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  const hips = add(G.hips, shortsM, 0, 0.96, 0, body); hips.scale.set(0.7, 1, 1);
  const upper = new THREE.Group(); upper.position.set(0, 1.0, 0); body.add(upper);   // tronco: gira y se inclina
  const torso = add(G.torso, [kitM, shirt, shirt], 0, 0.24, 0, upper); torso.scale.set(0.64, 1, 1);
  add(G.shoulder, sleeve, 0, 0.47, -0.19, upper); add(G.shoulder, sleeve, 0, 0.47, 0.19, upper);
  add(G.neck, skin, 0, 0.57, 0, upper);
  const head = new THREE.Group(); head.position.set(0.005, 0.71, 0); upper.add(head);
  const hm = add(G.head, skin, 0, 0, 0, head); hm.scale.set(0.92, 1.08, 0.9);
  add(G.nose, skin, 0.105, -0.01, 0, head);
  add(G.ear, skin, -0.005, 0, -0.105, head); add(G.ear, skin, -0.005, 0, 0.105, head);
  const hs = info.hair % 5;
  if (hs === 0 || hs === 4) add(G.hairShort, hair, -0.015, 0.02, 0, head);
  if (hs === 1) add(G.hairBuzz, hair, -0.005, 0.025, 0, head);
  if (hs === 2) add(G.hairAfro, hair, -0.02, 0.02, 0, head);
  if (hs === 4) add(G.hairBack, hair, -0.09, -0.05, 0, head);

  const legs = [], knees = [], feet = [], arms = [], elbows = [], hands = [];
  const bootM = BOOTS[(info.num * 7 + info.skin) % BOOTS.length];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0, 0.92, s * 0.1); body.add(hip);
    add(G.thigh, skin, 0, 0, 0, hip); add(G.shortLeg, shortsM, 0, 0, 0, hip);
    const knee = new THREE.Group(); knee.position.set(0, -0.44, 0); hip.add(knee);
    add(G.shin, sock, 0, 0, 0, knee);
    const foot = new THREE.Group(); foot.position.set(0, -0.42, 0); knee.add(foot);
    add(G.boot, bootM, 0, 0, 0, foot);
    legs.push(hip); knees.push(knee); feet.push(foot);
    const sh = new THREE.Group(); sh.position.set(0, 0.47, s * 0.235); upper.add(sh);
    add(G.upperArm, sleeve, 0, 0, 0, sh);
    const el = new THREE.Group(); el.position.set(0, -0.27, 0); sh.add(el);
    add(G.foreArm, info.gk ? shirt : skin, 0, 0, 0, el);
    hands.push(add(G.hand, info.gk ? GLOVE : skin, 0, -0.29, 0, el));
    arms.push(sh); elbows.push(el);
  }
  const sc = 0.95 + ((info.num * 13 + info.skin * 7) % 11) / 100;
  root.scale.setScalar(sc);
  return { g: root, body, upper, head, legs, knees, feet, arms, elbows };
}

const ease = (k) => k * k * (3 - 2 * k);
// Reinicia la pose cada frame y aplica capas: locomoción -> acciones -> estados especiales.
export function animate(p, t) {
  const sp = Math.hypot(p.vx, p.vz), amp = Math.min(1, sp / 7.5), sprint = Math.max(0, (sp - 6.5) / 3);
  // dirección del movimiento respecto a donde mira: hacia atrás (repliegue) y de lado (jockey)
  const fx = Math.cos(p.face), fz = Math.sin(p.face), fwd = sp > 0.3 ? (p.vx * fx + p.vz * fz) / sp : 1, lat = sp > 0.3 ? (p.vz * fx - p.vx * fz) / sp : 0;
  const back = fwd < -0.35;
  const s = Math.sin(p.phase) * (back ? -1 : 1), c = Math.cos(p.phase);
  const [hl, hr] = p.legs, [kl, kr] = p.knees, [fl, fr] = p.feet, [al, ar] = p.arms, [el, er] = p.elbows;
  const b = p.body, u = p.upper;
  b.rotation.set(0, 0, 0); b.position.set(0, 0, 0);
  u.rotation.set(0, 0, -0.04 - amp * 0.18 - sprint * 0.08);
  for (const x of [hl, hr, kl, kr, fl, fr, al, ar, el, er]) x.rotation.set(0, 0, 0);
  al.rotation.x = -0.12; ar.rotation.x = 0.12;

  // Locomoción (o reposo con respiración)
  if (amp > 0.05) {
    b.position.y = Math.abs(s) * (0.05 + sprint * 0.03) * amp;
    hl.rotation.z = s * (0.75 + sprint * 0.25) * amp; hr.rotation.z = -s * (0.75 + sprint * 0.25) * amp;
    kl.rotation.z = -amp * (0.2 + (1.1 + sprint * 0.4) * Math.max(0, c)) - 0.05; kr.rotation.z = -amp * (0.2 + (1.1 + sprint * 0.4) * Math.max(0, -c)) - 0.05;
    fl.rotation.z = Math.max(0, -s) * 0.4 * amp; fr.rotation.z = Math.max(0, s) * 0.4 * amp;
    al.rotation.z = -s * (0.6 + sprint * 0.35) * amp; ar.rotation.z = s * (0.6 + sprint * 0.35) * amp;
    el.rotation.z = er.rotation.z = 0.3 + amp * 1.0;
    u.rotation.y = s * 0.12 * amp;                                  // el tronco contrarrota
    if (Math.abs(lat) > 0.5 && !back) { b.rotation.y = -lat * 0.45; u.rotation.y -= -lat * 0.35; }   // paso lateral
    if (back) { u.rotation.z += 0.22; b.position.y *= 0.6; }                                         // repliegue: tronco erguido
  } else {
    const br = Math.sin(t * 2.2 + p.phase) * 0.015;
    u.rotation.z = -0.03 + br; el.rotation.z = er.rotation.z = 0.25; al.rotation.x = -0.18; ar.rotation.x = 0.18;
    kl.rotation.z = kr.rotation.z = -0.12; hl.rotation.z = hr.rotation.z = 0.06; b.position.y = -0.015;
  }
  // Portero en guardia: piernas flexionadas, brazos abiertos al frente
  if (p.gkReady && !p.diveT && !p.holdBall) {
    b.position.y -= 0.14; hl.rotation.z += 0.45; hr.rotation.z += 0.45; kl.rotation.z -= 0.8; kr.rotation.z -= 0.8;
    fl.rotation.z += 0.35; fr.rotation.z += 0.35; u.rotation.z -= 0.25;
    al.rotation.z = ar.rotation.z = 0.8; al.rotation.x = -0.55; ar.rotation.x = 0.55; el.rotation.z = er.rotation.z = 0.5;
  }
  // Cabeza: mira al balón (yaw relativo, limitado)
  p.head.rotation.set(0, clampN(p.lookYaw || 0, -1.1, 1.1), 0);
  p.head.rotation.z = (p.lookPitch || 0) - u.rotation.z * 0.5;

  // Acciones
  if (p.kickT > 0) {                        // chut / pase fuerte con la derecha
    const k = 1 - p.kickT / 0.32;
    hr.rotation.z = k < 0.35 ? -0.9 * ease(k / 0.35) : -0.9 + 2.3 * ease((k - 0.35) / 0.65);
    kr.rotation.z = k < 0.35 ? -1.5 * ease(k / 0.35) : -1.5 + 1.5 * ease((k - 0.35) / 0.65);
    fr.rotation.z = 0.3; hl.rotation.z = 0.12; kl.rotation.z = -0.3;
    al.rotation.z = -0.5; al.rotation.x = -0.7; ar.rotation.z = 0.6; u.rotation.y = 0.35 - k * 0.6; u.rotation.z = 0.08;
  }
  if (p.passT > 0) {                        // pase con el interior: pierna hacia dentro
    const k = 1 - p.passT / 0.25;
    hr.rotation.x = 0.5 * Math.sin(k * Math.PI); hr.rotation.z = -0.4 + 0.9 * k; kr.rotation.z = -0.4 * (1 - k);
    fr.rotation.y = -0.9; al.rotation.x = -0.5; u.rotation.y = -0.25 * Math.sin(k * Math.PI);
  }
  if (p.skillT > 0) {                       // regate: bicicleta + cambio de ritmo
    const k = 1 - p.skillT / 0.5, side = p.skillDir || 1;
    const leg = side > 0 ? hr : hl, knee = side > 0 ? kr : kl;
    leg.rotation.x = side * 0.7 * Math.sin(k * Math.PI * 2); leg.rotation.z = 0.35 * Math.sin(k * Math.PI); knee.rotation.z = -0.6;
    b.rotation.x = -side * 0.22 * Math.sin(k * Math.PI); u.rotation.y = side * 0.4 * Math.sin(k * Math.PI);
    al.rotation.x = -0.9; ar.rotation.x = 0.9; b.position.y -= 0.06;
  }
  if (p.headT > 0) {                        // cabezazo: salto y golpe de cuello
    const k = 1 - p.headT / 0.6;
    b.position.y = Math.sin(k * Math.PI) * 0.55; u.rotation.z = k < 0.5 ? 0.35 : -0.6 * Math.sin((k - 0.5) * Math.PI * 2);
    kl.rotation.z = kr.rotation.z = -0.9; hl.rotation.z = hr.rotation.z = 0.3;
    al.rotation.z = ar.rotation.z = 1.3; al.rotation.x = -0.8; ar.rotation.x = 0.8;
  }
  if (p.throwT > 0 || p.holdThrow) {        // saque de banda: balón sobre la cabeza
    const k = p.holdThrow ? 0 : 1 - p.throwT / 0.45;
    al.rotation.z = ar.rotation.z = 3.0 - k * 1.8; el.rotation.z = er.rotation.z = 1.2 - k * 1.0;
    al.rotation.x = -0.2; ar.rotation.x = 0.2; u.rotation.z = 0.25 - k * 0.55; hl.rotation.z = -0.15; hr.rotation.z = 0.35;
  }
  if (p.holdBall) {                         // portero con el balón en el pecho
    al.rotation.z = ar.rotation.z = 0.9; el.rotation.z = er.rotation.z = 1.6; al.rotation.x = -0.35; ar.rotation.x = 0.35;
  }
  if (p.gkThrowT > 0) {                     // portero saca con la mano (por arriba)
    const k = 1 - p.gkThrowT / 0.5;
    ar.rotation.z = 3.2 - k * 3.6; er.rotation.z = 0.5; al.rotation.z = 1.0; u.rotation.y = -0.5 + k * 0.9; hr.rotation.z = 0.3; hl.rotation.z = -0.2;
  }
  if (p.catchT > 0) {                       // blocaje: brazos al frente
    al.rotation.z = ar.rotation.z = 1.4; el.rotation.z = er.rotation.z = 0.4; al.rotation.x = -0.25; ar.rotation.x = 0.25; u.rotation.z = 0.1;
  }
  if (p.slideT > 0) {                       // entrada en plancha
    b.rotation.z = 1.05; b.position.y = -0.5; u.rotation.z = 0.2;
    hr.rotation.z = 1.35; kr.rotation.z = -0.05; hl.rotation.z = 0.9; kl.rotation.z = -1.3;
    al.rotation.z = -0.6; ar.rotation.z = 0.4; el.rotation.z = er.rotation.z = 0.2;
  }
  if (p.diveT > 0) {                        // estirada del portero
    const k = Math.min(1, (0.75 - p.diveT) / 0.2);
    b.rotation.x = p.diveDir * 1.4 * ease(k); b.position.y = 0.45 * Math.sin(Math.min(1, k) * Math.PI) * (p.diveHigh ? 1.6 : 1) - 0.15 * k;
    al.rotation.z = ar.rotation.z = 2.9; el.rotation.z = er.rotation.z = 0.05;
    al.rotation.x = -0.25 + p.diveDir * 0.3; ar.rotation.x = 0.25 + p.diveDir * 0.3;
    hl.rotation.x = -p.diveDir * 0.3; hr.rotation.x = -p.diveDir * 0.3; kl.rotation.z = kr.rotation.z = -0.4;
  }
  if (p.celebrating) {
    const ty = p.celeType | 0;
    if (ty === 0) { al.rotation.z = ar.rotation.z = 2.8; el.rotation.z = er.rotation.z = 0.15; b.position.y = Math.abs(Math.sin(t * 9)) * 0.35; }
    else if (ty === 1) { b.position.y = -0.55; b.rotation.z = 0.5; kl.rotation.z = kr.rotation.z = -2.2; hl.rotation.z = hr.rotation.z = 0.6; al.rotation.x = -1.4; ar.rotation.x = 1.4; u.rotation.z = 0.5; }
    else if (ty === 2) { al.rotation.x = -1.5; ar.rotation.x = 1.5; el.rotation.z = er.rotation.z = 0; b.rotation.x = Math.sin(t * 3) * 0.3; }
    else { ar.rotation.z = 2.4 + Math.sin(t * 12) * 0.4; er.rotation.z = 1.8; al.rotation.z = -0.3; b.position.y = Math.abs(Math.sin(t * 6)) * 0.2; }
  }
  if (p.stun > 0.25 && !p.slideT && !p.diveT) {   // derribado
    b.rotation.z = 1.35; b.position.y = -0.62;
    hl.rotation.z = hr.rotation.z = 0.2; kl.rotation.z = kr.rotation.z = -0.2;
  }
  blendPose(p);
}
// Transiciones suaves: cada articulación se acerca a la pose nueva en vez de saltar
const JOINTS = p => [p.body, p.upper, ...p.legs, ...p.knees, ...p.feet, ...p.arms, ...p.elbows];
function blendPose(p) {
  const js = p._joints || (p._joints = JOINTS(p));
  const fast = p.kickT > 0 || p.passT > 0 || p.diveT > 0 || p.headT > 0 || p.slideT > 0 || p.gkThrowT > 0 || p.throwT > 0;
  const a = fast ? 0.6 : 0.3;
  if (!p._pv || p._pv.length !== js.length * 3 + 1) { p._pv = new Float32Array(js.length * 3 + 1); js.forEach((j, i) => { p._pv[i * 3] = j.rotation.x; p._pv[i * 3 + 1] = j.rotation.y; p._pv[i * 3 + 2] = j.rotation.z; }); p._pv[js.length * 3] = p.body.position.y; return; }
  const v = p._pv;
  js.forEach((j, i) => {
    const r = j.rotation;
    r.x = v[i * 3] += (r.x - v[i * 3]) * a; r.y = v[i * 3 + 1] += (r.y - v[i * 3 + 1]) * a; r.z = v[i * 3 + 2] += (r.z - v[i * 3 + 2]) * a;
  });
  const k = js.length * 3; p.body.position.y = v[k] += (p.body.position.y - v[k]) * (fast ? 0.6 : 0.35);
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
