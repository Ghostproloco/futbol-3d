// Modelos de jugador low-poly con articulaciones (rodillas, codos) y equipación con textura.
import * as THREE from '../lib/three.module.min.js';

const SKIN = [0xf1c7a0, 0xd9a77c, 0xa8714a, 0x6b4428].map(c => new THREE.MeshLambertMaterial({ color: c }));
const HAIR = [0x1b1208, 0x4a2c12, 0xd9b46a, 0x0e0e0e].map(c => new THREE.MeshLambertMaterial({ color: c }));
const BOOTS = [0x111111, 0xf4f4f4, 0x00e0a0, 0xff5a1f, 0x2d6bff].map(c => new THREE.MeshLambertMaterial({ color: c }));
const GLOVE = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 });

const caps = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const G = {
  torso: new THREE.CylinderGeometry(0.215, 0.175, 0.56, 16),
  shoulder: new THREE.SphereGeometry(0.085, 10, 8),
  neck: new THREE.CylinderGeometry(0.052, 0.06, 0.12, 8),
  head: new THREE.SphereGeometry(0.115, 16, 12),
  hairShort: new THREE.SphereGeometry(0.124, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
  hairBuzz: new THREE.SphereGeometry(0.119, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hairAfro: new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
  hairBack: new THREE.BoxGeometry(0.1, 0.17, 0.2),
  hips: new THREE.CylinderGeometry(0.185, 0.2, 0.24, 12),
  upperArm: caps(0.056, 0.17).translate(0, -0.13, 0),
  foreArm: caps(0.045, 0.19).translate(0, -0.13, 0),
  hand: new THREE.SphereGeometry(0.052, 8, 6).translate(0, -0.29, 0),
  thigh: caps(0.078, 0.28).translate(0, -0.2, 0),
  shortLeg: new THREE.CylinderGeometry(0.092, 0.086, 0.2, 10).translate(0, -0.08, 0),
  shin: caps(0.062, 0.3).translate(0, -0.21, 0),
  boot: new THREE.BoxGeometry(0.25, 0.085, 0.11).translate(0.05, -0.43, 0),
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
  else if (pat === 'sash') for (const cx of [64, 192]) { g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx - 40, 0); g.lineTo(cx + 70, H); g.lineTo(cx + 40, H); g.fill(); }
  g.fillStyle = c2; g.fillRect(0, 0, W, 6);                       // cuello
  g.fillRect(0, H - 5, W, 5);                                      // bajo
  const dark = lum(c1) > 0.6;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 62px system-ui,sans-serif'; g.lineWidth = 6;
  g.strokeStyle = dark ? '#ffffff' : '#000000'; g.fillStyle = dark ? '#111111' : '#ffffff';
  g.strokeText(String(num), 192, 62); g.fillText(String(num), 192, 62);
  g.font = '900 22px system-ui,sans-serif'; g.lineWidth = 3;
  g.strokeText(String(num), 64, 40); g.fillText(String(num), 64, 40);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (kitCache[key] = t);
}
const matCache = {};
const mat = (c) => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: new THREE.Color(c) }));

// info: { kit, num, gk(bool), skin, hair, hairCol }
export function buildPlayer(info) {
  const { kit } = info;
  const shirtCol = info.gk ? kit.gk : kit.c1;
  const shirt = mat(shirtCol), shortsM = mat(info.gk ? '#1a1a1a' : kit.shorts), sock = mat(info.gk ? '#1a1a1a' : kit.socks);
  const skin = SKIN[info.skin % 4], hair = HAIR[info.hairCol % 4];
  const kitM = new THREE.MeshLambertMaterial({ map: kitTexture(kit, info.num, info.gk ? kit.gk : null) });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const add = (geo, m, x, y, z, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  const torso = add(G.torso, [kitM, shirt, shirt], 0, 1.24, 0); torso.scale.set(0.64, 1, 1);
  add(G.shoulder, shirt, 0, 1.47, -0.19); add(G.shoulder, shirt, 0, 1.47, 0.19);
  add(G.neck, skin, 0, 1.57, 0);
  const head = add(G.head, skin, 0.005, 1.71, 0); head.scale.set(0.92, 1.08, 0.9);
  const hs = info.hair % 5;
  if (hs === 0 || hs === 4) add(G.hairShort, hair, -0.01, 1.73, 0);
  if (hs === 1) add(G.hairBuzz, hair, 0, 1.735, 0);
  if (hs === 2) add(G.hairAfro, hair, -0.015, 1.73, 0);
  if (hs === 4) add(G.hairBack, hair, -0.085, 1.66, 0);
  const hips = add(G.hips, shortsM, 0, 0.96, 0); hips.scale.set(0.7, 1, 1);

  const legs = [], knees = [], arms = [], elbows = [];
  const bootM = BOOTS[(info.num * 7 + info.skin) % BOOTS.length];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0, 0.92, s * 0.1); body.add(hip);
    add(G.thigh, skin, 0, 0, 0, hip); add(G.shortLeg, shortsM, 0, 0, 0, hip);
    const knee = new THREE.Group(); knee.position.set(0, -0.44, 0); hip.add(knee);
    add(G.shin, sock, 0, 0, 0, knee); add(G.boot, bootM, 0, 0, 0, knee);
    legs.push(hip); knees.push(knee);
    const sh = new THREE.Group(); sh.position.set(0, 1.47, s * 0.235); body.add(sh);
    add(G.upperArm, info.gk ? shirt : shirt, 0, 0, 0, sh);
    const el = new THREE.Group(); el.position.set(0, -0.27, 0); sh.add(el);
    add(G.foreArm, info.gk ? shirt : skin, 0, 0, 0, el); add(G.hand, info.gk ? GLOVE : skin, 0, 0, 0, el);
    sh.rotation.x = s * 0.12;
    arms.push(sh); elbows.push(el);
  }
  const sc = 0.96 + ((info.num * 13) % 10) / 100;
  root.scale.setScalar(sc);
  return { g: root, body, legs, knees, arms, elbows };
}

// Animación según el estado del jugador (p.vx, p.vz, p.phase, p.kickT, p.slideT, p.diveT, p.diveDir, p.celebrating, p.stun)
export function animate(p, t) {
  const sp = Math.hypot(p.vx, p.vz), amp = Math.min(1, sp / 7.5);
  const s = Math.sin(p.phase), c = Math.cos(p.phase);
  const [hl, hr] = p.legs, [kl, kr] = p.knees, [al, ar] = p.arms, [el, er] = p.elbows;
  const b = p.body;
  b.rotation.set(0, 0, -0.05 - amp * 0.2); b.position.y = Math.abs(s) * 0.06 * amp;
  hl.rotation.z = s * 0.85 * amp; hr.rotation.z = -s * 0.85 * amp;
  kl.rotation.z = -amp * (0.2 + 1.2 * Math.max(0, c)) - 0.05; kr.rotation.z = -amp * (0.2 + 1.2 * Math.max(0, -c)) - 0.05;
  al.rotation.z = -s * 0.75 * amp; ar.rotation.z = s * 0.75 * amp;
  el.rotation.z = er.rotation.z = 0.25 + amp * 1.0;
  if (p.kickT > 0) {                      // chut con la pierna derecha
    const k = 1 - p.kickT / 0.32;
    hr.rotation.z = k < 0.35 ? -0.8 * k / 0.35 : -0.8 + 2.2 * (k - 0.35) / 0.65;
    kr.rotation.z = k < 0.35 ? -1.4 * k / 0.35 : -1.4 + 1.4 * (k - 0.35) / 0.65;
    hl.rotation.z = 0.1; kl.rotation.z = -0.25; al.rotation.z = -0.6; ar.rotation.z = 0.7; b.rotation.z = 0.08;
  }
  if (p.slideT > 0) {                     // entrada en plancha
    b.rotation.z = 1.05; b.position.y = -0.5;
    hr.rotation.z = 1.35; kr.rotation.z = -0.05; hl.rotation.z = 0.9; kl.rotation.z = -1.3;
    al.rotation.z = -0.6; ar.rotation.z = 0.4; el.rotation.z = er.rotation.z = 0.2;
  }
  if (p.diveT > 0) {                      // estirada del portero
    const k = Math.min(1, (0.7 - p.diveT) / 0.2);
    b.rotation.x = p.diveDir * 1.35 * k; b.position.y = 0.35 * Math.sin(Math.min(1, k) * Math.PI) - 0.1 * k;
    al.rotation.z = ar.rotation.z = 2.9; el.rotation.z = er.rotation.z = 0;
    al.rotation.x = -0.3; ar.rotation.x = 0.3;
  } else { al.rotation.x = -0.12; ar.rotation.x = 0.12; }
  if (p.celebrating) {
    al.rotation.z = ar.rotation.z = 2.7; el.rotation.z = er.rotation.z = 0.2;
    b.position.y = Math.abs(Math.sin(t * 9)) * 0.35;
  }
  if (p.stun > 0.25 && !p.slideT && !p.diveT) {   // derribado
    b.rotation.z = 1.35; b.position.y = -0.62;
    hl.rotation.z = hr.rotation.z = 0.2; kl.rotation.z = kr.rotation.z = -0.2;
  }
}
