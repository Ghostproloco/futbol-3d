// Modelos de jugador low-poly con esqueleto completo: pelvis, columna (2 tramos), cuello, cabeza, hombros, codos,
// muñecas, dedos (2 falanges + pulgar), caderas, rodillas, tobillos y punta del pie. Cada jugador tiene su propio
// aspecto (piel, pelo, color de pelo, barba, altura y complexión). Animaciones procedurales por capas.
import {legPose,STRIKE_FOLLOW,SKILL_KF,skillKey} from './motion.js';
import * as THREE from '../lib/three.module.min.js';
import {PARTS} from './bodyparts.js';
import { attachSkin, driveSkin, skinLoaded, dirW } from './skinned.js';

const L = c => new THREE.MeshStandardMaterial({ color: c,roughness:0.92,metalness:0 });
export const SKIN_TONES = [0xf6d3b3, 0xeec39c, 0xe0ac82, 0xc98f62, 0xa8714a, 0x8a5636, 0x6b3f26, 0x4a2a19];
export const HAIR_COLORS = [0x15100a, 0x3b2412, 0x6b4423, 0xc9a35a, 0xe8d29a, 0x8c3b1c, 0xdedede];
export const HAIR_NAMES = ['Corto', 'Rapado', 'Afro', 'Melena', 'Moño', 'Cresta', 'Rizos', 'Calvo', 'Trenzas', 'Tupé', 'Degradado', 'Rizos con degradado', 'Rastas', 'Raya al lado', 'Rizos largos', 'Mullet'];
export const BEARD_NAMES = ['Sin barba', 'Sombra', 'Perilla', 'Barba', 'Bigote'];
const SKIN = SKIN_TONES.map(L), HAIR = HAIR_COLORS.map(L);
const BOOTS = [0x111111, 0xf4f4f4, 0x00e0a0, 0xff5a1f, 0x2d6bff, 0xff2d87, 0xffd23c].map(L);
const GLOVE = L(0xf4f4f4), GLOVE2 = L(0x22c55e), EYE = L(0x1a1410), WHITE = L(0xf2efe8), LIP = L(0x9a5a4a), SOLE = L(0x222222);

const caps = (r, l, s = 8) => new THREE.CapsuleGeometry(r, l, 3, s);
// Extremidad torneada desde la articulación hacia abajo: prof = [[radio, y], ...] con y <= 0.
// Cierra los extremos con media esfera aplanada para que las juntas no dejen huecos al doblar.
const limb = (prof, seg = 10) => {
  const pts = [new THREE.Vector2(0, prof[0][1] + prof[0][0] * 0.6)];
  for (let i = 0; i <= 3; i++) { const a = (1 - i / 3) * Math.PI / 2; pts.push(new THREE.Vector2(prof[0][0] * Math.cos(a), prof[0][1] + prof[0][0] * 0.6 * Math.sin(a))); }
  for (const [r, y] of prof.slice(1)) pts.push(new THREE.Vector2(r, y));
  const [rl, yl] = prof[prof.length - 1];
  for (let i = 1; i <= 3; i++) { const a = i / 3 * Math.PI / 2; pts.push(new THREE.Vector2(rl * Math.cos(a), yl - rl * 0.6 * Math.sin(a))); }
  return new THREE.LatheGeometry(pts.map(v => new THREE.Vector2(Math.max(v.x, 1e-4), v.y)).reverse(), seg);
};
const G = {
  pelvis: new THREE.CylinderGeometry(0.17, 0.2, 0.22, 12),
  abdomen: new THREE.CylinderGeometry(0.18, 0.168, 0.26, 16).translate(0, 0.13, 0),
  chest: new THREE.CylinderGeometry(0.232, 0.182, 0.34, 18).translate(0, 0.17, 0),   // en V: hombros anchos, cintura estrecha
  shoulder: new THREE.SphereGeometry(0.094, 12, 9),
  neck: new THREE.CylinderGeometry(0.06, 0.076, 0.13, 12).translate(0, 0.05, 0),
  trap: new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.32),   // trapecios: une cuello y hombros
  collar: new THREE.TorusGeometry(0.072, 0.014, 5, 14).rotateX(Math.PI / 2),
  head: new THREE.SphereGeometry(0.115, 24, 18),
  jaw: new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
  nose: new THREE.ConeGeometry(0.014, 0.028, 6).rotateZ(-Math.PI / 2),
  ear: new THREE.SphereGeometry(0.02, 6, 5),
  eye: new THREE.SphereGeometry(0.008, 6, 5),
  eyeW: new THREE.SphereGeometry(0.015, 6, 5),
  brow: new THREE.BoxGeometry(0.01, 0.007, 0.036),
  mouth: new THREE.BoxGeometry(0.01, 0.01, 0.05),
  hairShort: new THREE.SphereGeometry(0.124, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
  hairBuzz: new THREE.SphereGeometry(0.118, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hairAfro: new THREE.SphereGeometry(0.155, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  hairLong: new THREE.CylinderGeometry(0.125, 0.115, 0.2, 14, 1, true, Math.PI * 0.25, Math.PI * 1.5),
  bun: new THREE.SphereGeometry(0.05, 8, 6),
  mohawk: new THREE.BoxGeometry(0.2, 0.06, 0.04),
  curl: new THREE.SphereGeometry(0.04, 6, 5),
  braid: caps(0.016, 0.16, 5),
  quiff: new THREE.SphereGeometry(0.07, 8, 6),
  beard: new THREE.SphereGeometry(0.098, 10, 8, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.45, Math.PI * 0.45),
  goatee: new THREE.SphereGeometry(0.035, 6, 5),
  moust: new THREE.BoxGeometry(0.015, 0.014, 0.06),
  upperArm: limb([[0.064, 0], [0.069, -0.08], [0.058, -0.17], [0.046, -0.26]]),
  sleeveTube: new THREE.CylinderGeometry(0.076, 0.07, 0.13, 10).translate(0, -0.045, 0),
  foreArm: limb([[0.046, 0], [0.05, -0.06], [0.04, -0.17], [0.031, -0.24]]),
  palm: new THREE.SphereGeometry(0.042, 10, 8).scale(0.55, 1.05, 0.95).translate(0, -0.04, 0),
  finger1: new THREE.CapsuleGeometry(0.016, 0.03, 3, 6).scale(1, 1, 2.1).translate(0, -0.022, 0),
  finger2: new THREE.CapsuleGeometry(0.014, 0.026, 3, 6).scale(1, 1, 2.2).translate(0, -0.02, 0),
  thumb: caps(0.013, 0.035, 5).translate(0, -0.025, 0),
  thigh: limb([[0.097, -0.05], [0.104, -0.1], [0.09, -0.24], [0.068, -0.38], [0.058, -0.44]], 12),
  shortLeg: new THREE.CylinderGeometry(0.118, 0.112, 0.22, 12).translate(0, -0.08, 0),
  kneeCap: new THREE.SphereGeometry(0.066, 8, 6),
  shin: limb([[0.058, 0], [0.069, -0.09], [0.06, -0.2], [0.042, -0.33], [0.037, -0.41]], 12),
  heel: new THREE.CapsuleGeometry(0.047, 0.11, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.92, 1.08).translate(0.01, -0.032, 0),
  toe: new THREE.SphereGeometry(0.052, 12, 8).scale(1.35, 0.66, 0.98).translate(0.045, -0.034, 0),
  sole: new THREE.BoxGeometry(0.26, 0.014, 0.094).translate(0.05, -0.076, 0),
};
// Piezas modeladas en Blender (tools/blender/jugadores.py -> js/bodyparts.js): sustituyen a las primitivas de
// arriba con los mismos puntos de giro y medidas. Si alguna falta o falla, se queda la primitiva.
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
for (const [k, [p, n, uv, ix]] of Object.entries(PARTS || {})) {
  try {
    const P = b64(p, Int16Array), N = b64(n, Int8Array), U = b64(uv, Uint16Array), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P, v => v / 16384), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N, v => v / 127), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(U, v => v / 65535), 2));
    g.setIndex(new THREE.BufferAttribute(b64(ix, Uint16Array), 1)); g.computeBoundingSphere();
    if (G[k]) G[k].dispose(); G[k] = g;
  } catch (e) { console.warn('pieza', k, e); }
}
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
  else if (pat === 'centre') for(const cx of [W/4,W*3/4])g.fillRect(cx-24,0,48,H);
  else if (pat === 'band') g.fillRect(0, 46, W, 22);
  else if (pat === 'sash') for (const cx of [64, 192]) { g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx - 40, 0); g.lineTo(cx + 70, H); g.lineTo(cx + 40, H); g.fill(); }
  g.fillStyle = c2; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 5, W, 5);
  g.globalAlpha = 0.5; g.fillRect(0, 10, 6, H); g.fillRect(122, 10, 12, H); g.fillRect(250, 10, 6, H); g.globalAlpha = 1;
  // sombreado suave para que no parezca plástico
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const dark = lum(c1) > 0.6 && pat !== 'stripes';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 62px system-ui,sans-serif'; g.lineWidth = 6;
  g.strokeStyle = dark ? '#ffffff' : '#000000'; g.fillStyle = dark ? '#111111' : '#ffffff';
  g.strokeText(String(num), 192, 64); g.fillText(String(num), 192, 64);
  g.font = '900 20px system-ui,sans-serif'; g.lineWidth = 3;
  g.strokeText(String(num), 44, 38); g.fillText(String(num), 44, 38);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData.kitKey=key; t.userData.refs=0;
  return (kitCache[key] = t);
}
// Cara pintada sobre la cabeza (la esfera mapea u=0,5 hacia delante, +x): ojos con iris y brillo, párpado, cejas del
// color del pelo, sombras de la nariz, labios y barba de pocos días. De cerca se lee como una cara; de lejos no cuesta nada.
const faceCache = {};
const shade = (hex, k, r = 0, g = 0, b = 0) => { const n = hex; const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(v * k + [r, g, b][i])))); return `rgb(${c})`; };
function faceMaterial(skinI, hairI, beard) {
  const key = skinI + '|' + hairI + '|' + beard;
  if (faceCache[key]) return faceCache[key];
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), sk = SKIN_TONES[skinI], hc = HAIR_COLORS[hairI], cx = W / 2;
  const X = u => cx + u * W, Y = t => t * H;               // u: desplazamiento horizontal (vueltas), t: 0 arriba, 1 abajo
  g.fillStyle = shade(sk, 1); g.fillRect(0, 0, W, H);
  // volumen: mejillas algo más oscuras a los lados y sombra bajo la mandíbula
  let gr = g.createRadialGradient(cx, Y(0.55), 10, cx, Y(0.55), W * 0.22); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createLinearGradient(0, Y(0.7), 0, Y(0.9)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = gr; g.fillRect(0, Y(0.7), W, Y(0.3));
    // barba (debajo de todo lo demás)
  if (beard === 1 || beard === 3) {
    g.fillStyle = shade(hc, 1); g.globalAlpha = beard === 1 ? 0.22 : 0.9;
    g.beginPath(); g.moveTo(X(-0.115), Y(0.42)); g.lineTo(X(-0.1), Y(0.66)); g.quadraticCurveTo(X(-0.06), Y(0.92), cx, Y(0.93)); g.quadraticCurveTo(X(0.06), Y(0.92), X(0.1), Y(0.66));
    g.lineTo(X(0.115), Y(0.42)); g.lineTo(X(0.095), Y(0.42)); g.quadraticCurveTo(X(0.07), Y(0.64), X(0.03), Y(0.64)); g.lineTo(X(-0.03), Y(0.64)); g.quadraticCurveTo(X(-0.07), Y(0.64), X(-0.095), Y(0.42)); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.fillStyle = shade(sk, 1); g.beginPath(); g.ellipse(cx, Y(0.66), W * 0.03, Y(0.03), 0, 0, Math.PI * 2); g.globalAlpha = beard === 1 ? 0 : 0.0; g.fill(); g.globalAlpha = 1;
  }
  if (beard === 2) { g.fillStyle = shade(hc, 1); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(cx, Y(0.76), W * 0.025, Y(0.05), 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  // ojos
  for (const s of [-1, 1]) {
    const ex = X(s * 0.064), ey = Y(0.455);
    g.fillStyle = shade(sk, 0.82); g.beginPath(); g.ellipse(ex, ey + 1, 15, 8, 0, 0, Math.PI * 2); g.fill();   // cuenca
    g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(ex, ey, 12, 5.6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a3423'; g.beginPath(); g.arc(ex + s * -1, ey, 4.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#120c08'; g.beginPath(); g.arc(ex + s * -1, ey, 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + s * -1 + 1.5, ey - 1.5, 1.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = shade(sk, 0.45); g.lineWidth = 2.4; g.beginPath(); g.ellipse(ex, ey + 1.5, 12.5, 6.6, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    // ceja
    g.strokeStyle = shade(hc, skinI >= 5 && hairI === 0 ? 0.6 : 0.9); g.lineWidth = 4.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(X(s * 0.03), Y(0.37)); g.quadraticCurveTo(X(s * 0.06), Y(0.34), X(s * 0.095), Y(0.375)); g.stroke();
  }
  // nariz: sombras laterales y aletas
  g.strokeStyle = shade(sk, 0.82); g.lineWidth = 1.5;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * 0.014), Y(0.54)); g.quadraticCurveTo(X(s * 0.02), Y(0.59), X(s * 0.022), Y(0.6)); g.stroke(); }
  g.fillStyle = shade(sk, 0.62); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X(s * 0.01), Y(0.615), 2.4, 1.5, 0, 0, Math.PI * 2); g.fill(); }
  // boca
  const lip = shade(sk, 0.9, 18, -2, -4);
  g.fillStyle = lip; g.beginPath(); g.ellipse(cx, Y(0.7), W * 0.028, Y(0.016), 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = shade(sk, 0.62, 10); g.lineWidth = 1.4; g.beginPath(); g.moveTo(X(-0.028), Y(0.697)); g.quadraticCurveTo(cx, Y(0.704), X(0.028), Y(0.697)); g.stroke();
  if (beard === 3 || beard === 4) { g.strokeStyle = shade(hc, 1); g.lineWidth = 4.5; g.beginPath(); g.moveTo(X(-0.036), Y(0.665)); g.quadraticCurveTo(cx, Y(0.645), X(0.036), Y(0.665)); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (faceCache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0 }));
}
const matCache = {};
const mat = (c) => matCache[c] || (matCache[c] = L(new THREE.Color(c)));

// info: { kit, num, gk(bool), skin 0-7, hair 0-15, hairCol 0-6, beard 0-4, height, build }
// piezas pequeñas que sólo se dibujan de cerca (rizos y trenzas sueltos, orejas, cuello, moño): de lejos no se
// distinguen y cada una es una llamada de dibujo más (v43: ~520 → menos por fotograma)
const DETAIL_GEO = new Set([G.curl, G.braid, G.ear, G.collar, G.bun, G.goatee]);
// v91: facciones de cada jugador [mandíbula, barbilla, nariz, pómulos], fijas por nombre y dorsal; la mandíbula va con
// la complexión (los más fuertes, más anchos)
function faceFor(info) {
  let h = 2166136261; for (const ch of String(info.name || '') + '#' + (info.num ?? '') + '#' + (info.skin ?? '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = k => (((h >>> (k * 7)) & 127) / 127) * 2 - 1;     // -1..1
  const build = (info.build || 1) - 1;
  return [Math.max(-0.12, Math.min(0.16, r(0) * 0.11 + build * 1.5)), r(1) * 0.01, 0.003 + r(2) * 0.009, r(3) * 0.08];
}
export function buildPlayer(info) {
  const { kit } = info;
  const shirt = mat(info.gk ? kit.gk : kit.c1), sleeve = mat(info.gk ? kit.gk : kit.pattern === 'sleeves' ? kit.c2 : kit.c1);
  const shortsM = mat(info.gk ? '#1a1a1a' : kit.shorts), sock = mat(info.gk ? '#1a1a1a' : kit.socks);
  const skin = SKIN[(info.skin ?? 1) % SKIN.length], hair = HAIR[(info.hairCol ?? 0) % HAIR.length];
  const kitM = new THREE.MeshStandardMaterial({ roughness:0.95, map: kitTexture(kit, info.num, info.gk ? kit.gk : null) });
  const detail = [];                                     // piezas pequeñas que se ocultan de lejos
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);        // raíz del cuerpo: saltos, caídas y estiradas
  // Con el maniquí con huesos (skinned.js) el cuerpo es una sola malla: aquí sólo se crean la cabeza con cara y el
  // pelo; el resto de piezas se quedan en objetos vacíos para que el código de abajo no cambie.
  const SK = skinLoaded() && !info.legacy;
  let headG = null;
  const add = (geo, m, x, y, z, parent, small) => {
    if (SK && (parent !== headG || geo !== G.bun)) { const o = new THREE.Object3D(); o.position.set(x, y, z); return o; }
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); if (small || DETAIL_GEO.has(geo)) detail.push(o); return o; };
  const grp = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const build = info.build || 1;

  const pelvis = grp(0, 0.96, 0, body);
  add(G.pelvis, shortsM, 0, 0, 0, pelvis).scale.set(0.72, 1, build);
  // columna en dos tramos: abdomen (spine) y pecho (upper)
  const spine = grp(0, 0.06, 0, pelvis);
  const kitM2 = new THREE.MeshStandardMaterial({ roughness:0.95, map: kitTexture(kit, '', info.gk ? kit.gk : null) });
  add(G.abdomen, kitM2, 0, 0, 0, spine).scale.set(0.62, 1, build);
  const upper = grp(0, 0.24, 0, spine);
  add(G.chest, kitM, 0, 0, 0, upper).scale.set(0.66, 1, build);
  for (const s of [-1, 1]) add(G.shoulder, sleeve, 0, 0.282, s * 0.21 * build, upper).scale.set(0.82, 0.68, 0.86);
  if (!PARTS?.chest) add(G.trap, info.gk ? shirt : kitM2, -0.005, 0.27, 0, upper).scale.set(0.75, 0.55, 1.35 * build);
  add(G.collar, mat(info.gk ? '#111111' : kit.c2), 0, 0.345, 0, upper).scale.set(0.85, 1, 1);
  const neck = grp(0, 0.33, 0, upper);
  add(G.neck, skin, 0, 0, 0, neck);
  const head = grp(0.005, 0.2, 0, neck);
  headG = head;
  const bdI = (info.beard ?? 0) % 5;
  add(G.head, faceMaterial((info.skin ?? 1) % SKIN_TONES.length, (info.hairCol ?? 0) % HAIR_COLORS.length, bdI), 0, -0.006, 0, head).scale.set(0.93, 1.13, 0.86);
  add(G.nose, skin, 0.104, -0.016, 0, head, true).scale.set(1.25, 1.45, 1.2);
  add(G.ear, skin, -0.005, 0, -0.103, head); add(G.ear, skin, -0.005, 0, 0.103, head);
  // ojos, cejas y boca van pintados en la cara (faceMaterial)
  // pelo
  const hs = Math.max(0, Math.min(16, info.hair ?? 0));
  const cap = (geo, y = 0.045, material = hair) => { const o = add(geo, material, -0.022, y + 0.006, 0, head); o.rotation.z = 0.42; return o; };   // inclinado atrás: deja ver la frente y las cejas
  if (hs === 0) cap(G.hairShort);
  if (hs === 1) cap(G.hairBuzz, 0.04);
  if (hs === 2) cap(G.hairAfro, 0.035);
  if (hs === 3) { cap(G.hairShort); add(G.hairLong, hair, -0.02, -0.06, 0, head).rotation.y = Math.PI / 2; }
  if (hs === 4) { cap(G.hairShort); add(G.bun, hair, -0.1, 0.09, 0, head); }
  if (hs === 5) { cap(G.hairBuzz, 0.04).scale.set(1, 0.9, 0.85); add(G.mohawk, hair, -0.01, 0.12, 0, head); }
  if (hs === 6) { cap(G.hairBuzz, 0.04); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(G.curl, hair, Math.cos(a) * 0.07 - 0.01, 0.1, Math.sin(a) * 0.075, head); } }
  if (hs === 8) { cap(G.hairBuzz, 0.04); for (let i = -3; i <= 3; i++) add(G.braid, hair, -0.09, -0.04, i * 0.03, head).rotation.z = 0.3; }
  if (hs === 9) { cap(G.hairShort); add(G.quiff, hair, 0.05, 0.1, 0, head).scale.set(1.2, 0.8, 1.3); }
  if (hs === 10 || hs === 11) {
    cap(G.hairBuzz, 0.025, hs===11 && info.hairCol>=3 && info.skin>=3 ? HAIR[0] : hair).scale.set(0.98, 0.8, 0.98);
    if(hs===10)cap(G.hairShort, 0.025).scale.set(.91, .75, .91);
    else for(let i=0;i<13;i++) {const a=i*2.39996,r=.078*Math.sqrt((i+.5)/13);add(G.curl,hair,Math.cos(a)*r,.105+(.07-r)*.25,Math.sin(a)*r,head);}
  }
  if (hs === 12) {
    cap(G.hairBuzz, .035, info.hairCol>=3 && info.skin>=3 ? HAIR[0] : hair);
    for(let i=0;i<11;i++){const a=i/11*Math.PI*2;const o=add(G.braid,hair,Math.cos(a)*.075,.115,Math.sin(a)*.08,head);o.rotation.x=Math.cos(a)*.8;o.rotation.z=-Math.sin(a)*.8;o.scale.set(.85,.65,.85);}
  }
  if (hs === 13) {
    cap(G.hairShort,.008).scale.set(1,.82,1);
    const sweep=add(G.quiff,hair,.025,.095,-.025,head);sweep.scale.set(1.05,.48,1.25);sweep.rotation.x=.22;
  }
  if (hs === 14) {
    cap(G.hairAfro,.01).scale.set(.95,.9,.95);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;add(G.curl,hair,Math.cos(a)*.115,-.02,Math.sin(a)*.12,head).scale.set(1,1.7,1);}
  }
  if (hs === 15) {
    cap(G.hairShort,.008);const tail=add(G.hairLong,hair,-.075,-.025,0,head);tail.scale.set(.7,.75,.9);tail.rotation.y=Math.PI/2;
    add(G.quiff,hair,.075,.025,0,head).scale.set(.65,.5,1.3);
  }

  // Super-card medium brown cut: swept fringe, covered sides and short nape.
  if(hs===16){
    cap(G.hairShort,.008).scale.set(1.02,1.08,1.06);
    const fringe=add(G.quiff,hair,.065,.065,-.02,head);fringe.scale.set(.95,.55,1.2);fringe.rotation.x=.25;
    const nape=add(G.hairLong,hair,-.075,-.025,0,head);nape.rotation.y=Math.PI/2;nape.scale.set(.72,.45,.85);
  }

  // barba
  const bd = (info.beard ?? 0) % 5;
  // 1 (sombra), 2 (perilla) y 4 (bigote) van pintados; la barba completa además tiene volumen
  // (la barba completa también va pintada: la pieza 3D parecía una patilla pegada)

  const legs = [], knees = [], feet = [], toes = [], arms = [], elbows = [], wrists = [], fingers = [], fingers2 = [], thumbs = [];
  const bootM = BOOTS[(info.num * 7 + (info.skin || 0)) % BOOTS.length];
  const gloveM = info.gk ? ((info.num % 2) ? GLOVE2 : GLOVE) : skin;
  for (const s of [-1, 1]) {
    const hip = grp(0, -0.04, s * 0.1 * build, pelvis);
    add(G.thigh, skin, 0, 0, 0, hip); add(G.shortLeg, shortsM, 0, 0, 0, hip);
    const knee = grp(0, -0.44, 0, hip);
    if (!PARTS?.thigh) add(G.kneeCap, skin, 0.02, 0.02, 0, knee, true);   // el muslo de Blender ya trae rótula
    add(G.shin, sock, 0, 0, 0, knee);
    const foot = grp(0, -0.42, 0, knee);
    add(G.heel, bootM, 0, 0, 0, foot); add(G.sole, SOLE, 0, 0, 0, foot, true);
    const toe = grp(0.085, -0.01, 0, foot);
    add(G.toe, bootM, 0, 0, 0, toe);
    legs.push(hip); knees.push(knee); feet.push(foot); toes.push(toe);
    const sh = grp(0, 0.3, s * 0.235 * build, upper);
    add(G.upperArm, info.gk ? sleeve : skin, 0, 0, 0, sh); add(G.sleeveTube, sleeve, 0, 0, 0, sh);
    const el = grp(0, -0.27, 0, sh);
    add(G.foreArm, info.gk ? shirt : skin, 0, 0, 0, el);
    const wr = grp(0, -0.25, 0, el);
    add(G.palm, gloveM, 0, 0, 0, wr);
    const f1 = grp(0, -0.075, 0, wr); add(G.finger1, gloveM, 0, 0, 0, f1, true);
    const f2 = grp(0, -0.045, 0, f1); add(G.finger2, gloveM, 0, 0, 0, f2, true);
    const th = grp(0.02, -0.03, -s * 0.035, wr); add(G.thumb, gloveM, 0, 0, 0, th, true);
    arms.push(sh); elbows.push(el); wrists.push(wr); fingers.push(f1); fingers2.push(f2); thumbs.push(th);
  }
  const sc = info.height || (0.95 + ((info.num * 13 + (info.skin || 0) * 7) % 11) / 100);
  root.scale.setScalar(sc);
  kitM.map.userData.refs++; kitM2.map.userData.refs++;
  const P = { ownedMaterials: [kitM,kitM2], g: root, body, pelvis, spine, upper, neck, head, legs, knees, feet, toes, arms, elbows, wrists, fingers, fingers2, thumbs, detail, _joints: null, _pv: null, _det: undefined };
  if (SK) {
    const gk = !!info.gk;
    P.skin = attachSkin(P, {
      c1: gk ? kit.gk : kit.c1, c2: gk ? '#111111' : kit.c2, pattern: gk ? 'solid' : kit.pattern,
      shorts: gk ? '#1a1a1a' : kit.shorts, socks: gk ? '#1a1a1a' : kit.socks, boot: bootM.color.getHex(), boot2: BOOTS[(BOOTS.indexOf(bootM) + 2 + (info.num || 0) % 4) % BOOTS.length].color.getHex(), cap: !!info.cap,
      skin: SKIN_TONES[(info.skin ?? 1) % SKIN_TONES.length], glove: gk ? gloveM.color.getHex() : null,
      sleeve: gk ? 0.70 : 0.34, num: info.num, name: info.name || '', short: kit.short || '', face: info.face || faceFor(info), decal: !kit.plain,
      c3: gk ? null : kit.c3, collar: gk ? 0 : kit.collar, tone: gk ? 3 : kit.tone, sponsor: kit.sponsor,
      hair: Math.max(0, Math.min(16, info.hair ?? 0)), hairColor: HAIR_COLORS[(info.hairCol ?? 0) % HAIR_COLORS.length], beard: (info.beard ?? 0) % 5,
      tattoo: info.tattoo ?? (((info.num || 0) * 7 + (info.hair || 0) * 3 + (info.skin || 0)) % 5 === 0 ? 1 + ((info.num || 0) * 5 + (info.hair || 0)) % 6 : 0),   // v48: ~1 de cada 5 con tatuajes (v103: 6 estilos)
    });
    if (P.skin) { for (const o of [...head.children]) P.skin.head.add(o); P.ownedMaterials.push(P.skin.mesh.material); }
  }
  return P;
}

const ease = (k) => k * k * (3 - 2 * k);
export const KICK_FOLLOW=STRIKE_FOLLOW.shot,PASS_FOLLOW=STRIKE_FOLLOW.pass;   // s de animación tras el contacto
const LEG = 0.9;                                    // cadera al suelo (m) con escala 1
// Radianes de fase por metro recorrido (main.js avanza p.phase con esto).
// v49: longitud de un ciclo (dos pasos) según la velocidad, ajustada midiendo cuánto patina el pie apoyado (m/s) en el laboratorio de poses (tools/dev/skin-lab.html), v48 → v49:
// andar 0,79→0,80, trotar 1,01→0,53, correr 2,62→0,89, 5,8 m/s 1,12→1,42, esprint 5,41→4,11, atrás 1,38→0,52, lado 1,58→0,67.
// Al esprintar los clips tienen zancada más corta que un esprínter real (CMU no tiene esprint): término medio.
const CYC = [[0, 1.2], [1.5, 1.95], [3, 2.16], [4.2, 2.52], [5.8, 2.45], [7.4, 3.0], [10, 3.5]];
const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (x - a) / (b - a); } return T[T.length - 1][1]; };
export const stepRate = sp => Math.PI * 2 / (lerpT(CYC, sp));
// ciclo hacia atrás (1,0 m a 1,7 m/s) y de lado (0,85 m a 1,45 m/s) en los clips; mezclado con el de frente según la dirección
const CYC_B = [[0, 0.8], [1.7, 1.0], [4, 1.6]], CYC_S = [[0, 0.7], [1.45, 0.85], [4, 1.5]];
export function stepRateDir(p, sp) {
  const w = dirW(p, sp);
  return Math.PI * 2 / (w.f * lerpT(CYC, sp) + w.b * lerpT(CYC_B, sp) + (w.l + w.r) * lerpT(CYC_S, sp));
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
// Mano: curl 0 = abierta (portero), 1 = puño; spread abre el pulgar
function hand(p, i, curl, spread) {
  p.fingers[i].rotation.set(0, 0, -curl * 1.3); p.fingers2[i].rotation.set(0, 0, -curl * 1.5);
  p.thumbs[i].rotation.set((i ? 1 : -1) * (0.5 + spread * 0.5), 0, -curl * 0.9);
}

// Reinicia la pose cada frame y aplica capas: locomoción -> postura -> acciones -> estados especiales.
export function animate(p, t, dt = 1 / 60) {
  const sp = Math.hypot(p.vx, p.vz);
  // velocidad de giro (inclinarse en las curvas) y aceleración (inclinarse al arrancar / frenar)
  let dFace = p.face - (p._lf ?? p.face); while (dFace > Math.PI) dFace -= Math.PI * 2; while (dFace < -Math.PI) dFace += Math.PI * 2;
  p._lf = p.face; p._turn = (p._turn || 0) * 0.85 + (dFace / Math.max(dt, 1e-3)) * 0.15;
  const acc = (sp - (p._lsp ?? sp)) / Math.max(dt, 1e-3); p._lsp = sp; p._acc = (p._acc || 0) * 0.88 + acc * 0.12;
  const walk = sp < 2.2, amp = Math.min(1, sp / 7), sprint = clampN((sp - 6.2) / 2.5, 0, 1);
  const fx = Math.cos(p.face), fz = Math.sin(p.face);
  const fwd = sp > 0.3 ? (p.vx * fx + p.vz * fz) / sp : 1, lat = sp > 0.3 ? (p.vz * fx - p.vx * fz) / sp : 0;
  const back = fwd < -0.35, side = Math.abs(lat) > 0.6 && !back;
  const ph = p.phase, c = Math.cos(ph);
  const [hl, hr] = p.legs, [kl, kr] = p.knees, [fl, fr] = p.feet, [tl, tr] = p.toes, [al, ar] = p.arms, [el, er] = p.elbows, [wl, wr] = p.wrists;
  const b = p.body, u = p.upper, sn = p.spine, pv = p.pelvis;
  for (const x of [b, u, sn, pv, p.neck, hl, hr, kl, kr, fl, fr, tl, tr, al, ar, el, er, wl, wr]) x.rotation.set(0, 0, 0);
  b.position.set(0, 0, 0);
  al.rotation.x = -0.12; ar.rotation.x = 0.12;
  let curl = 0.45;

  if (sp > 0.35) {
    // Locomoción: andar / trotar / esprintar con fase de apoyo y de vuelo
    // Amplitud de cadera ligada a la cadencia: el pie de apoyo retrocede a la misma velocidad que avanza el
    // cuerpo (pierna ~0.9 m), así que no patina. Más flexión delante que extensión detrás, como al correr de verdad.
    const legA = Math.min(0.75, 1 / (LEG * stepRate(sp)));
    const kneeS = walk ? 0.5 : 0.95 + sprint * 0.85;
    const legL = Math.sin(ph), legR = -legL, swL = Math.max(0, c), swR = Math.max(0, -c);
    const dirM = back ? -0.7 : side ? 0.45 : 1;
    const hipA = v => (v > 0 ? v * 1.15 : v * 0.85) * legA;
    hl.rotation.z = hipA(legL) * dirM; hr.rotation.z = hipA(legR) * dirM;
    // rodilla: flexión fuerte en el vuelo (talón hacia el glúteo) y leve amortiguación en el apoyo
    const stL = Math.max(0, -c) * Math.max(0, 1 - Math.abs(legL) * 1.4), stR = Math.max(0, c) * Math.max(0, 1 - Math.abs(legR) * 1.4);
    kl.rotation.z = -(0.1 + kneeS * swL ** 1.4 + stL * (walk ? 0.08 : 0.3));
    kr.rotation.z = -(0.1 + kneeS * swR ** 1.4 + stR * (walk ? 0.08 : 0.3));
    // tobillo: talón al apoyar, punta al despegar; la punta del pie se dobla al empujar
    fl.rotation.z = 0.25 * legL - 0.35 * Math.max(0, -legL) * (walk ? 0.6 : 1); fr.rotation.z = 0.25 * legR - 0.35 * Math.max(0, -legR) * (walk ? 0.6 : 1);
    tl.rotation.z = 0.6 * Math.max(0, -legL) * Math.max(0.4, amp); tr.rotation.z = 0.6 * Math.max(0, -legR) * Math.max(0.4, amp);
    // brazos opuestos a las piernas; codo a 90º corriendo
    const armA = walk ? 0.25 + sp * 0.06 : 0.5 + amp * 0.3 + sprint * 0.35;
    al.rotation.z = -legL * armA; ar.rotation.z = -legR * armA;
    el.rotation.z = er.rotation.z = walk ? 0.25 + sp * 0.08 : 1.05 + sprint * 0.35;
    wl.rotation.z = wr.rotation.z = walk ? 0.05 : 0.15;
    curl = walk ? 0.35 : 0.55 + sprint * 0.4;
    // la pelvis gira con la pierna adelantada y el pecho contrarrota
    pv.rotation.y = legL * (walk ? 0.08 : 0.14); u.rotation.y = -legL * (walk ? 0.1 : 0.2);
    pv.rotation.x = Math.sin(ph) * 0.04;
    b.position.y = walk ? Math.abs(Math.sin(ph)) * 0.025 - 0.01 : Math.abs(Math.sin(ph)) * (0.045 + sprint * 0.035) * amp - 0.02;
    // inclinación: delante al correr/acelerar, atrás al frenar, hacia dentro en las curvas
    const lean = (walk ? 0.03 : 0.1 + sprint * 0.16) + clampN(p._acc * 0.03, -0.25, 0.22);
    sn.rotation.z = -lean * 0.55; u.rotation.z = -lean * 0.45;
    b.rotation.x = clampN(p._turn * sp * 0.025, -0.32, 0.32);
    if (side) {                                             // paso lateral: piernas se abren y cierran
      const o = Math.sin(ph) * 0.28 * Math.sign(lat);
      hl.rotation.x = Math.abs(o) + 0.05; hr.rotation.x = -Math.abs(o) - 0.05; b.position.y *= 0.5;
    }
    if (back) { sn.rotation.z += 0.12; u.rotation.z += 0.1; b.position.y *= 0.6; }
  } else {
    // Reposo: respira, cambia el peso de pierna y mueve un poco los brazos
    const br = Math.sin(t * 2.1 + p.phase) * 0.018, sw = Math.sin(t * 0.6 + p.phase * 3);
    u.rotation.z = -0.02 + br; sn.rotation.z = -0.02;
    el.rotation.z = er.rotation.z = 0.22 + br; al.rotation.x = -0.16; ar.rotation.x = 0.16;
    kl.rotation.z = -0.1 - Math.max(0, sw) * 0.15; kr.rotation.z = -0.1 - Math.max(0, -sw) * 0.15; hl.rotation.z = hr.rotation.z = 0.05;
    pv.rotation.x = sw * 0.04; b.position.y = -0.012 - Math.abs(sw) * 0.01;
    curl = 0.3;
  }
  // Portero en guardia: agachado, peso delante, manos abiertas al frente
  const gkPose = p.gkReady && !(p.diveT > 0) && !(p.getUpT > 0) && !p.holdBall;
  if (gkPose) {
    b.position.y -= 0.16; hl.rotation.z += 0.5; hr.rotation.z += 0.5; kl.rotation.z -= 0.85; kr.rotation.z -= 0.85;
    fl.rotation.z += 0.35; fr.rotation.z += 0.35; sn.rotation.z -= 0.2; u.rotation.z -= 0.12;
    al.rotation.z = ar.rotation.z = 0.75; al.rotation.x = -0.5; ar.rotation.x = 0.5; el.rotation.z = er.rotation.z = 0.55;
    wl.rotation.z = wr.rotation.z = -0.3; curl = 0.1;
    const lat = Math.hypot(p.vx || 0, p.vz || 0);
    if (lat > 0.6) {                        // pasos laterales cortos sin cruzar las piernas
      const ph = Math.sin(performance.now() / 75), w = Math.min(1, lat / 3);
      hl.rotation.x += 0.28 * ph * w; hr.rotation.x -= 0.28 * ph * w; b.position.y += 0.035 * Math.abs(ph) * w;
    }
  }
  // Cabeza y cuello siguen al balón
  const yaw = clampN(p.lookYaw || 0, -1.2, 1.2);
  p.neck.rotation.y = yaw * 0.4; p.head.rotation.set(0, yaw * 0.6, (p.lookPitch || 0) - (u.rotation.z + sn.rotation.z) * 0.5);

  // Cushion an incoming pass with the inside of the receiving foot.
  if(p.controlT > 0 && !(p.kickT>0) && !(p.passT>0) && !p.holdBall) {
    if(p.controlKind==='chest') {u.rotation.z=0.17;sn.rotation.z=-0.08;al.rotation.x=-0.45;ar.rotation.x=0.45;kl.rotation.z=kr.rotation.z=-0.3;}
    else {hr.rotation.z=0.25; kr.rotation.z=-0.65; fr.rotation.y=-0.7;}
    kl.rotation.z=-0.3; sn.rotation.z=-0.06; el.rotation.z=er.rotation.z=0.5;
  }
  // Con el balón: toque con el pie que lo lleva, giro con la suela al cambiar de sentido y cuerpo para protegerlo
  p.carryT = (p.carryT || 0) - dt; p.tapT = (p.tapT || 0) - dt;
  const busy = p.kickT > 0 || p.passT > 0 || p.swingK > 0 || p.skillT > 0 || p.windup > 0 || p.controlT > 0 || p.slideT > 0 || p.stun > 0.25;
  if (p.carryT > 0 && !busy) {
    const tk = Math.abs(p.turnK || 0), sd = (p.turnK || 0) > 0 ? 1 : -1;
    if ((p.shield || 0) > 0) {              // protección: bajo, piernas abiertas, brazos separando al rival, espalda al contrario
      b.position.y -= 0.07; hl.rotation.x += 0.22; hr.rotation.x -= 0.22; kl.rotation.z -= 0.45; kr.rotation.z -= 0.45;
      hl.rotation.z += 0.22; hr.rotation.z += 0.22; sn.rotation.z -= 0.12; u.rotation.z -= 0.05;
      al.rotation.z = ar.rotation.z = 0.35; al.rotation.x = -1.0; ar.rotation.x = 1.0; el.rotation.z = er.rotation.z = 0.35; curl = 0.6;
    } else if (tk > 0.9 && sp < 6) {        // giro con la suela: pisa el balón y lo arrastra hacia el nuevo sentido
      const w = clampN((tk - 0.9) / 0.8, 0, 1), leg = sd > 0 ? hl : hr, knee = sd > 0 ? kl : kr, ft = sd > 0 ? fl : fr, other = sd > 0 ? kr : kl;
      leg.rotation.z = 0.55 * w; leg.rotation.x = (sd > 0 ? -0.25 : 0.25) * w; knee.rotation.z = -0.55 * w; ft.rotation.z = 0.55 * w;
      other.rotation.z -= 0.35 * w; pv.rotation.y += sd * 0.6 * w; u.rotation.y += sd * 0.25 * w; sn.rotation.z += 0.08 * w; b.position.y -= 0.04 * w;
      al.rotation.x -= 0.45 * w; ar.rotation.x += 0.45 * w;
    } else if (p.tapT > 0 && sp > 0.35) {   // toque de conducción con el exterior/interior del pie del lado del balón
      // empuje hacia delante con el empeine/interior: la pierna sale hacia el balón y vuelve (largo si va esprintando)
      const k = Math.sin(clampN(1 - p.tapT / 0.22, 0, 1) * Math.PI), right = (p.tapSide || 1) > 0, L = p.tapLong ? 1.35 : 1;
      const leg = right ? hr : hl, ft = right ? fr : fl, knee = right ? kr : kl;
      leg.rotation.z += 0.42 * k * L; knee.rotation.z = Math.min(0, knee.rotation.z + 0.32 * k); ft.rotation.z += 0.25 * k; ft.rotation.y += (right ? -0.3 : 0.3) * k;
      leg.rotation.x += (right ? 0.1 : -0.1) * k; pv.rotation.y += (right ? -0.12 : 0.12) * k; u.rotation.y += (right ? 0.08 : -0.08) * k;
    }
  }
  // Acciones
  const swing = p.swingK > 0 && !(p.kickT > 0) && !(p.passT > 0) ? p.swingK : 0;   // armado antes del golpeo (0→1)
  if (p.windup > 0 && !swing && !(p.kickT > 0) && !(p.passT > 0)) {   // cargando: pierna atrás, brazo contrario abierto
    const w = ease(Math.min(1, p.windup));
    hr.rotation.z = -1.15 * w; kr.rotation.z = -1.9 * w; fr.rotation.z = -0.55 * w; hl.rotation.z = 0.15; kl.rotation.z = -0.35 * w;
    al.rotation.z = -0.4 * w; al.rotation.x = -1.0 * w; ar.rotation.z = 0.7 * w; pv.rotation.y = 0.35 * w; sn.rotation.z = -0.1;
  }
  const shooting=p.kickT>0||swing&&p.strikeKind==='shot',passing=p.passT>0||swing&&p.strikeKind==='pass';
  if(shooting||passing){
    const follow=shooting?p.kickT:p.passT,total=shooting?KICK_FOLLOW:PASS_FOLLOW;
    const progress=follow>0?1+(1-follow/total):swing;
    const side=p.kickingFoot===0?0:1,sign=side?1:-1;
    const leg=p.legs[side],knee=p.knees[side],foot=p.feet[side],toe=p.toes[side];
    const support=p.legs[1-side],supportKnee=p.knees[1-side],supportFoot=p.feet[1-side];
    const contact=p.strikeContact||{x:.46,y:.18,z:sign*.1};
    const cx=clampN(contact.x-.09,-.25,.68),cy=clampN(contact.y-.88,-.80,-.48);
    // Golpeo con fotogramas clave del pie (cadera = 0,0; suelo y = -0.86): armado amplio con el talón arriba,
    // latigazo hasta el balón y seguimiento alto (tiro) o corto con el interior (pase). La pierna se resuelve con IK.
    const K=shooting?[[0,-.06,-.84],[.55,-.5,-.34],[1,cx,cy],[1.32,cx+.66,-.1],[2,.22,-.72]]   // armado y seguimiento más amplios: se lee desde la cámara
                    :[[0,-.04,-.84],[.5,-.3,-.62],[1,cx,cy],[1.38,cx+.34,-.6],[2,.08,-.82]];
    const charged=clampN(p.strikeW0||0,0,1);
    if(charged>0&&progress<K[1][0]){K[0][1]+=(K[1][1]-K[0][1])*charged;K[0][2]+=(K[1][2]-K[0][2])*charged;}
    let ki=0;while(ki<K.length-2&&progress>K[ki+1][0])ki++;
    const k0=K[ki],k1=K[ki+1],kt=ease(clampN((progress-k0[0])/(k1[0]-k0[0]),0,1));
    const x=k0[1]+(k1[1]-k0[1])*kt,y=k0[2]+(k1[2]-k0[2])*kt;
    const back=progress<1?Math.sin(clampN(progress/K[1][0],0,1)*Math.PI/2)*(progress<K[1][0]?1:1-ease((progress-K[1][0])/(1-K[1][0]))):0;   // 1 en el armado
    const thru=progress>1?Math.sin(clampN((progress-1)/.45,0,1)*Math.PI/2)*(1-clampN((progress-1.5)/.5,0,1)):0;               // 1 en el seguimiento
    const pose=legPose(x,y),plant=legPose(-.04+.06*thru,-.8+.03*thru);
    b.position.y=-.05+(shooting?.06:.02)*thru;b.rotation.x=0;pv.rotation.set(0,0,0);
    support.rotation.set(0,0,plant.hip);supportKnee.rotation.z=plant.knee-.25*(back+thru*.6);
    supportFoot.rotation.set(0,0,-plant.hip-plant.knee+.2*(back+thru*.6));
    leg.rotation.set(-clampN((contact.z-sign*.1)/.75,-.4,.4)*Math.sin(Math.min(1,progress)*Math.PI/2),0,pose.hip);
    knee.rotation.z=pose.knee;foot.rotation.set(0,passing?-sign*.9:0,-pose.hip-pose.knee+(shooting?-.35*Math.max(back,thru)-.1:.05));toe.rotation.z=0;
    // tronco: abre la cadera y se echa un poco atrás al armar; cierra y se inclina sobre el balón al golpear
    const S=shooting?1:.55;
    pv.rotation.y=sign*(.38*back-.3*thru)*S;u.rotation.y=sign*(.25*back-.35*thru)*S;
    sn.rotation.z=(.1*back-.22*thru)*S-(shooting?.06:.03);u.rotation.z=(.06*back-.14*thru)*S;
    // brazos: el contrario a la pierna se abre y va adelante (equilibrio); el del lado de la pierna, atrás
    const arm=Math.max(back,thru*.9)*S+.25;
    al.rotation.x=-(.35+.75*arm);ar.rotation.x=.35+.75*arm;
    al.rotation.z=-sign*(.3+.9*back-.7*thru)*S;ar.rotation.z=sign*(.35+.9*back-.7*thru)*S;
    el.rotation.z=er.rotation.z=.35+.35*arm;curl=.3;
    if(p.kickStyle==='chip'){sn.rotation.z=.1;u.rotation.z=.08;}
    else if(p.kickStyle==='finesse'||p.kickStyle==='trivela')foot.rotation.y=-sign*.75;
    else if(p.kickStyle==='low')sn.rotation.z=-.2;
  }
  if (p.heelT > 0) {                       // pase de tacón: la pierna golpea hacia atrás con el talón
    const k = Math.sin((1 - p.heelT / 0.4) * Math.PI);
    hr.rotation.z = -0.55 * k; kr.rotation.z = -1.2 * k; fr.rotation.z = 0.3 * k; sn.rotation.z = 0.08 * k; al.rotation.x = -0.4; ar.rotation.x = 0.4;
  }
  if (p.blockT > 0 && !(p.skillT > 0)) {   // se tira a tapar el tiro que no llega: pierna estirada y cuerpo de lado
    const k = Math.sin((1 - p.blockT / 0.4) * Math.PI);
    hl.rotation.z = 0.9 * k; kl.rotation.z = -0.1; hr.rotation.z = -0.2 * k; kr.rotation.z = -0.8 * k; b.position.y -= 0.12 * k;
    sn.rotation.z += 0.2 * k; al.rotation.z = ar.rotation.z = 0.9 * k;
  }
  if (p.skillT > 0) {                       // regates: bicicleta, croqueta, cola de vaca/arrastre, autopase
    const k = clampN(1 - p.skillT / (p.skillDur || 0.5), 0, 1), sd = p.skillDir || 1, ty = p.skillType || 'step';
    const leg = sd > 0 ? hr : hl, knee = sd > 0 ? kr : kl, ft = sd > 0 ? fr : fl, other = sd > 0 ? hl : hr;
    const KF = SKILL_KF[ty];
    if (KF && KF.A) {                       // v53: bicicleta, croqueta, arrastre y autopase con fotogramas del pie (SKILL_KF)
      // pierna A = la del gesto (lado KF.a respecto a la salida), B = la otra; "lado" positivo = hacia la salida
      const rightA = KF.a * sd > 0, legA = rightA ? hr : hl, kneeA = rightA ? kr : kl, ftA = rightA ? fr : fl;
      const legB = rightA ? hl : hr, kneeB = rightA ? kl : kr, ftB = rightA ? fl : fr;
      const put = (leg, knee, ft, right, K, sole) => { const [x, y, l] = skillKey(K, k), P = legPose(x, y), h = right ? 0.1 : -0.1;
        leg.rotation.set(-Math.asin(clampN((l * sd - h) / 0.86, -0.75, 0.75)), 0, P.hip); knee.rotation.z = P.knee; ft.rotation.set(0, 0, -P.hip - P.knee + (sole || 0)); };
      put(legA, kneeA, ftA, rightA, KF.A, KF.sole ? skillKey(KF.sole, k)[0] : 0); put(legB, kneeB, ftB, !rightA, KF.B, 0);
      const ln = skillKey(KF.lean, k)[0] * sd;   // se inclina hacia el lado del amago (-) y luego hacia la salida (+)
      b.rotation.x = -0.22 * ln; u.rotation.y = 0.3 * ln; pv.rotation.y = -0.2 * ln; sn.rotation.z = 0.14;
      b.position.y -= 0.05 + 0.03 * Math.abs(ln);
      // v115: brazos abiertos a los lados y codos doblados para equilibrarse (antes iban estirados hacia delante, como un zombi);
      // sube más el brazo del lado contrario a la inclinación
      al.rotation.z = 0.12 + 0.18 * Math.max(0, -ln); ar.rotation.z = 0.12 + 0.18 * Math.max(0, ln);
      al.rotation.x = -(0.5 + 0.3 * Math.max(0, ln)); ar.rotation.x = 0.5 + 0.3 * Math.max(0, -ln); el.rotation.z = er.rotation.z = 0.7;
    } else if (ty === 'roulette') {         // ruleta: pisa con un pie, gira de espaldas 360º y la arrastra con el otro
      b.rotation.y = sd * Math.PI * 2 * ease(k); leg.rotation.z = 0.55 * Math.sin(k * Math.PI * 2); ft.rotation.z = 0.5;
      other.rotation.z = 0.4 * Math.sin(Math.max(0, k - 0.5) * Math.PI * 2); knee.rotation.z = -0.5; b.position.y -= 0.05; sn.rotation.z = -0.1;
    } else if (ty === 'elastico') {         // elástica: el exterior empuja fuera y el interior la trae de vuelta, sin soltarla
      const w = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55;
      leg.rotation.x = -sd * 0.7 * w + sd * 0.5 * Math.max(0, k - 0.45); ft.rotation.y = sd * (k < 0.45 ? 0.7 : -0.7);
      knee.rotation.z = -0.35; u.rotation.y = -sd * 0.35 * w; pv.rotation.y = sd * 0.3 * (1 - w); b.rotation.x = -sd * 0.15 * w;
    } else if (ty === 'rainbow') {          // sombrero: pisa, la sube por la espalda con el talón de un pie y la pasa por encima
      const up = Math.sin(Math.min(1, k * 1.6) * Math.PI);
      hr.rotation.z = -0.4 * up; kr.rotation.z = -1.9 * up; fr.rotation.z = -0.6 * up; hl.rotation.z = 0.25 * up;
      kl.rotation.z = -0.6 * up; b.position.y += 0.1 * up; sn.rotation.z = 0.15 * up; u.rotation.z = 0.1 * up;
    } else if (ty === 'nutmeg') {           // caño: toque corto con el interior entre las piernas del rival y arranca
      leg.rotation.x = sd * 0.5 * Math.sin(k * Math.PI); leg.rotation.z = 0.5 * Math.sin(k * Math.PI); ft.rotation.y = -sd * 0.8;
      knee.rotation.z = -0.4; sn.rotation.z = -0.22; u.rotation.z = -0.12;
    } else if (ty === 'fake') {             // amago de tiro: arma la pierna como para chutar y la pasa por encima
      const w = Math.sin(Math.min(1, k * 1.4) * Math.PI);
      hr.rotation.z = -1.0 * w + 0.5 * Math.max(0, k - 0.5); kr.rotation.z = -1.6 * w; fr.rotation.z = -0.5 * w; hl.rotation.z = 0.15;
      kl.rotation.z = -0.4 * w; al.rotation.z = -0.4 * w; ar.rotation.z = 0.7 * w; pv.rotation.y = 0.35 * w - sd * 0.4 * Math.max(0, k - 0.5);
    } else {                                // autopase: toque largo y arrancada
      leg.rotation.z = 0.9 * Math.sin(k * Math.PI); knee.rotation.z = -0.3; sn.rotation.z = -0.3; u.rotation.z = -0.15;
    }
    if (!(KF && KF.A)) { al.rotation.x = -0.6; ar.rotation.x = 0.6; if (ty !== 'fake') al.rotation.z = ar.rotation.z = 0.15; el.rotation.z = er.rotation.z = 0.65; }
    b.position.y -= 0.06; curl = 0.2;
  }
  if (p.headT > 0) {                        // cabezazo: salto, arco de espalda y golpe de cuello
    const k = 1 - p.headT / 0.6;
    b.position.y = Math.sin(k * Math.PI) * 0.55; sn.rotation.z = k < 0.5 ? 0.25 : -0.4 * Math.sin((k - 0.5) * Math.PI * 2);
    u.rotation.z = k < 0.5 ? 0.15 : -0.35 * Math.sin((k - 0.5) * Math.PI * 2); p.neck.rotation.z = k < 0.5 ? 0.2 : -0.4;
    kl.rotation.z = kr.rotation.z = -1.0; hl.rotation.z = hr.rotation.z = 0.3; fl.rotation.z = fr.rotation.z = -0.4;
    al.rotation.z = ar.rotation.z = 1.3; al.rotation.x = -0.8; ar.rotation.x = 0.8; curl = 0.2;
  }
  if (p.throwT > 0 || p.holdThrow) {        // saque de banda: balón sobre la cabeza
    const k = p.holdThrow ? (p.restartWindup||0)*0.4 : 0.4+(1-p.throwT/0.45)*0.6;
    al.rotation.z = ar.rotation.z = 3.0 - k * 1.8; el.rotation.z = er.rotation.z = 1.2 - k * 1.0;
    al.rotation.x = -0.2; ar.rotation.x = 0.2; sn.rotation.z = 0.2 - k * 0.4; u.rotation.z = 0.15 - k * 0.3; hl.rotation.z = -0.15; hr.rotation.z = 0.35;
    wl.rotation.z = wr.rotation.z = -0.6; curl = 0.25;
  }
  if (p.holdBall) {                         // portero con el balón abrazado
    al.rotation.z = ar.rotation.z = 0.28; el.rotation.z = er.rotation.z = 1.75; al.rotation.x = -0.1; ar.rotation.x = 0.1; curl = 0.5;   // v117: al pecho (antes quedaba a la altura de la cara)
  }
  if (p.drinking) {                        // v48: pausa de hidratación: botella a la boca con la derecha
    const sip = p.drinking;                  // 0..1: cuánto inclina la botella
    ar.rotation.z = 1.35 + sip * 0.35; er.rotation.z = 2.25; ar.rotation.x = 0.6; wr.rotation.z = -0.3 - sip * 0.4;
    al.rotation.z = 0.15; u.rotation.z = -0.08 - sip * 0.12; curl = 0.6;
  }
  if (p.gkThrowT > 0) {                     // saque con la mano por arriba
    const k = 1 - p.gkThrowT / 0.5;
    ar.rotation.z = 3.2 - k * 3.6; er.rotation.z = 0.5; al.rotation.z = 1.0; pv.rotation.y = -0.4 + k * 0.7; u.rotation.y = -0.3 + k * 0.5;
    hr.rotation.z = 0.3; hl.rotation.z = -0.2; curl = k > 0.6 ? 0.1 : 0.4;
  }
  if (p.catchT > 0) {                       // blocaje según la altura: alto (sobre la cabeza), al pecho, abajo (recoge de cuclillas) o rechace
    const ck = p.catchKind || 'chest', k = Math.min(1, (0.45 - p.catchT) / 0.12 + 0.3);
    if (ck === 'high') {
      al.rotation.z = ar.rotation.z = 2.85; el.rotation.z = er.rotation.z = 0.35; al.rotation.x = -0.22; ar.rotation.x = 0.22;
      wl.rotation.z = wr.rotation.z = -0.45; b.position.y += 0.1 * k; kl.rotation.z = kr.rotation.z = -0.15; hl.rotation.z = 0.25; kl.rotation.z = -0.6; sn.rotation.z = -0.12; curl = 0.3;
    } else if (ck === 'low') {
      sn.rotation.z = -0.45; u.rotation.z = -0.2; al.rotation.z = ar.rotation.z = 0.55; al.rotation.x = -0.12; ar.rotation.x = 0.12;
      el.rotation.z = er.rotation.z = 0.15; wl.rotation.z = wr.rotation.z = 0.3; hl.rotation.z = hr.rotation.z = 0.75; kl.rotation.z = kr.rotation.z = -1.2; fl.rotation.z = fr.rotation.z = 0.4;
      b.position.y -= 0.24 * k; curl = 0.2;
    } else if (ck === 'parry') {             // rechace con las palmas, brazos firmes
      al.rotation.z = ar.rotation.z = 1.7; el.rotation.z = er.rotation.z = 0.1; al.rotation.x = -0.45; ar.rotation.x = 0.45; wl.rotation.z = wr.rotation.z = -0.9;
      sn.rotation.z = -0.1; kl.rotation.z = kr.rotation.z = -0.45; curl = 0;
    } else {
      al.rotation.z = ar.rotation.z = 1.35; el.rotation.z = er.rotation.z = 0.45; al.rotation.x = -0.3; ar.rotation.x = 0.3;
      wl.rotation.z = wr.rotation.z = -0.5; sn.rotation.z = 0.12; curl = 0.15;
    }
  }
  if (p.punchT > 0) {                       // despeje de puños: salto y los dos puños arriba
    const k = Math.sin(Math.min(1, (1 - p.punchT / 0.4) * 1.2) * Math.PI);
    al.rotation.z = ar.rotation.z = 1.9 + 1.0 * k; el.rotation.z = er.rotation.z = 1.0 * (1 - k); al.rotation.x = -0.12; ar.rotation.x = 0.12;
    b.position.y += 0.38 * k; hl.rotation.z = 0.55 * k; kl.rotation.z = -1.0 * k; kr.rotation.z = -0.35 * k; sn.rotation.z = -0.18 * k; u.rotation.z = -0.08 * k;
    wl.rotation.z = wr.rotation.z = 0; curl = 1;
  }
  if (p.slideT > 0 && p.role === 'GK') {   // salida a los pies: se tira de lado con los brazos por delante para tapar
    b.rotation.set(1.45, 0, 0); b.position.y = -0.52; al.rotation.z = ar.rotation.z = 2.6; el.rotation.z = er.rotation.z = 0.15;
    al.rotation.x = -0.2; ar.rotation.x = 0.2; hl.rotation.z = 0.35; kl.rotation.z = -0.9; hr.rotation.z = 0.1; kr.rotation.z = -0.3; curl = 0.1;
  } else if (p.slideT > 0) {                // entrada en plancha
    b.rotation.set(0, 0, 1.05); b.position.y = -0.5; u.rotation.z = 0.2;
    hr.rotation.z = 1.35; kr.rotation.z = -0.05; fr.rotation.z = -0.4; hl.rotation.z = 0.9; kl.rotation.z = -1.3;
    al.rotation.z = -0.6; ar.rotation.z = 0.4; el.rotation.z = er.rotation.z = 0.2; curl = 0.1;
  }
  if (p.pokeT > 0 && !(p.slideT > 0)) {     // entrada de pie: estira la pierna al balón y flexiona la de apoyo
    const k = 1 - p.pokeT / 0.3, reach = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * (k > 0.75 ? 1 - (k - 0.75) * 2 : 1);
    hr.rotation.z = 1.25 * reach; kr.rotation.z = -0.15 - 0.6 * (1 - reach); fr.rotation.z = -0.25; fr.rotation.y = -0.5 * reach;
    hl.rotation.z = -0.35 * reach; kl.rotation.z = -0.75 * reach; b.position.y = -0.14 * reach;
    sn.rotation.z = -0.22 * reach; u.rotation.z = -0.1 * reach; pv.rotation.y = -0.3 * reach;
    al.rotation.z = 0.5; al.rotation.x = -0.9 * reach; ar.rotation.z = -0.3; ar.rotation.x = 0.6 * reach; el.rotation.z = er.rotation.z = 0.35; curl = 0.25;
  }
  if (keeperFall(p, dt, { b, sn, u, hl, hr, kl, kr, fl, fr, al, ar, el, er, wl, wr })) curl = p.holdBall ? 0.35 : 0.05;
  if (p.lifting > 0) {                     // v54: levanta el trofeo: los dos brazos arriba, codos algo doblados, manos juntas
    const k = Math.min(1, p.lifting);
    al.rotation.z = ar.rotation.z = 2.95 * k; al.rotation.x = -0.32 * k; ar.rotation.x = 0.32 * k; el.rotation.z = er.rotation.z = 0.55 * k;
    u.rotation.z = -0.12 * k; p.head.rotation.z = -0.35 * k; curl = 1;
  }
  if (p.celebrating) {
    const ty = p.celeType | 0;
    if (ty === 0) { al.rotation.z = ar.rotation.z = 2.8; el.rotation.z = er.rotation.z = 0.15; b.position.y = Math.abs(Math.sin(t * 9)) * 0.35; curl = 1; }
    else if (ty === 1) { b.position.y = -0.55; b.rotation.z = 0.5; kl.rotation.z = kr.rotation.z = -2.2; hl.rotation.z = hr.rotation.z = 0.6; al.rotation.x = -1.4; ar.rotation.x = 1.4; u.rotation.z = 0.5; curl = 0; }
    else if (ty === 2) { al.rotation.x = -1.5; ar.rotation.x = 1.5; el.rotation.z = er.rotation.z = 0; b.rotation.x = Math.sin(t * 3) * 0.3; curl = 0; }
    else if (ty === 3) { ar.rotation.z = 2.4 + Math.sin(t * 12) * 0.4; er.rotation.z = 1.8; al.rotation.z = -0.3; b.position.y = Math.abs(Math.sin(t * 6)) * 0.2; curl = 1; }
    else if (ty === 4) {                    // rodillazo deslizando: de rodillas, espalda atrás, brazos abiertos
      b.position.y = -0.48; hl.rotation.z = hr.rotation.z = 0.05; kl.rotation.z = kr.rotation.z = -2.3; fl.rotation.z = fr.rotation.z = 0.6;
      sn.rotation.z = 0.35; u.rotation.z = 0.2; al.rotation.z = ar.rotation.z = 1.2; al.rotation.x = -1.3; ar.rotation.x = 1.3; el.rotation.z = er.rotation.z = 0.3;
      p.head.rotation.z = 0.35; curl = 0.1;
    } else if (ty === 5) {                  // avión: brazos en cruz y se inclina a los lados
      al.rotation.x = -1.55; ar.rotation.x = 1.55; el.rotation.z = er.rotation.z = 0.05; b.rotation.x = Math.sin(t * 2.6) * 0.35;
      sn.rotation.z = -0.15; curl = 0;
    } else if (ty === 6) {                  // señala al cielo con los dos índices
      al.rotation.z = ar.rotation.z = 2.6; al.rotation.x = -0.35; ar.rotation.x = 0.35; el.rotation.z = er.rotation.z = 0.25;
      sn.rotation.z = 0.22; u.rotation.z = 0.15; p.head.rotation.z = 0.5; curl = 0.8;
    } else {                                // puño cerrado y salto con giro
      ar.rotation.z = 1.2 + Math.max(0, Math.sin(t * 8)) * 0.9; er.rotation.z = 1.9; al.rotation.z = -0.2; al.rotation.x = -0.3;
      kr.rotation.z = -1.3; hr.rotation.z = 0.7; b.position.y = Math.abs(Math.sin(t * 4)) * 0.25; sn.rotation.z = -0.15; curl = 1;
    }
  }
  else if (p.waving) {                    // jugador del partido: saluda a la grada con la mano y aplaude a ratos
    const w = Math.sin(t * 7), clap = Math.sin(t * 1.3) > 0.55;
    if (clap) { const c = Math.abs(Math.sin(t * 11)); al.rotation.z = ar.rotation.z = 1.25; al.rotation.x = 0.35 - c * 0.3; ar.rotation.x = -0.35 + c * 0.3; el.rotation.z = er.rotation.z = 1.2; }
    else { ar.rotation.z = 2.55; ar.rotation.x = 0.25 + w * 0.28; er.rotation.z = 0.55 + w * 0.2; al.rotation.z = 0.15; al.rotation.x = -0.2; el.rotation.z = 0.3; }
    sn.rotation.z = 0.05; p.head.rotation.z = 0.12; curl = clap ? 0.2 : 0.5;
  }
  else if (p.celeMate) {                   // compañero que llega: brazos arriba y saltitos, cada uno a su ritmo
    const w = Math.sin(t * 8 + (p.phase || 0));
    al.rotation.z = 2.3 + w * 0.3; ar.rotation.z = 2.3 - w * 0.3; el.rotation.z = er.rotation.z = 0.4; b.position.y = Math.max(0, w) * 0.18; curl = 1;
  } else if (p.dejected) {                 // ha encajado: manos a la cintura y cabeza baja
    al.rotation.z = ar.rotation.z = 0.55; al.rotation.x = -0.5; ar.rotation.x = 0.5; el.rotation.z = er.rotation.z = 1.9;
    p.head.rotation.z = -0.38; sn.rotation.z = -0.08; curl = 1;
  }
  // v102: gestos (protestar, pedir falta / VAR / fuera de juego, encararse, separar, el árbitro hablando, cabizbajo).
  // p.gesture lo pone main.js; p.gestureLeft (s) lo quita solo.
  if (p.gesture) {
    p.gestureT = (p.gestureT || 0) + dt;
    if (p.gestureLeft != null && (p.gestureLeft -= dt) <= 0) { p.gesture = null; p.gestureLeft = null; }
  }
  if (p.gesture && !p.celebrating && !(p.stun > 0.25)) {
    const g = p.gesture, gt = p.gestureT || 0, w = Math.sin(t * 5 + (p.phase || 0)), hd = p.head;
    if (g === 'appeal') {                  // brazos abiertos, palmas arriba: «¿pero qué pita?»
      al.rotation.z = ar.rotation.z = 0.95 + w * 0.12; al.rotation.x = -1.0; ar.rotation.x = 1.0; el.rotation.z = er.rotation.z = 0.85;
      wl.rotation.z = wr.rotation.z = -0.45; u.rotation.z = 0.08; hd.rotation.z = 0.18; curl = 0;
    } else if (g === 'var') {              // dibuja la pantalla con los dedos: juntas, se separan, bajan y se juntan
      const k = (gt * 0.85) % 1, s = k < 0.3 ? k / 0.3 : k < 0.5 ? 1 : k < 0.8 ? 1 - (k - 0.5) / 0.3 : 0, dn = k < 0.3 ? 0 : k < 0.5 ? (k - 0.3) / 0.2 : 1;
      al.rotation.z = ar.rotation.z = 1.8 - dn * 0.45; al.rotation.x = -(0.12 + s * 0.6); ar.rotation.x = 0.12 + s * 0.6; el.rotation.z = er.rotation.z = 0.3 + (1 - s) * 0.55; curl = 0.85;
    } else if (g === 'offside') {          // brazo arriba pidiendo fuera de juego
      ar.rotation.z = 2.95; ar.rotation.x = 0.1; er.rotation.z = 0.05; al.rotation.z = 0.3 + w * 0.1; hd.rotation.z = 0.2; curl = 0.6;
    } else if (g === 'point') {            // señala (saque de banda, córner, «es nuestra»)
      ar.rotation.z = 1.55; ar.rotation.x = 0.25; er.rotation.z = 0.05; al.rotation.z = 0.2; curl = 0.7;
    } else if (g === 'argue') {            // se encara: pecho fuera, cabeza adelante, gesticula
      sn.rotation.z = -0.12; u.rotation.z = -0.1; hd.rotation.z = -0.12;
      al.rotation.z = -0.3 + Math.max(0, w) * 1.1; ar.rotation.z = -0.3 + Math.max(0, -w) * 1.1; al.rotation.x = -0.35; ar.rotation.x = 0.35; el.rotation.z = er.rotation.z = 0.7; curl = 0.9;
    } else if (g === 'push') {             // empujón con las dos manos
      const k = Math.sin(Math.min(1, gt / 0.35) * Math.PI);
      al.rotation.z = ar.rotation.z = 1.4; al.rotation.x = -0.18; ar.rotation.x = 0.18; el.rotation.z = er.rotation.z = 0.95 - 0.85 * k; sn.rotation.z = -0.18 * k; curl = 0;
    } else if (g === 'calm') {             // separa: palmas hacia abajo, «tranquilos»
      al.rotation.z = ar.rotation.z = 1.25 + w * 0.1; al.rotation.x = -0.3; ar.rotation.x = 0.3; el.rotation.z = er.rotation.z = 0.25; wl.rotation.z = wr.rotation.z = 0.6; curl = 0;
    } else if (g === 'talk') {             // árbitro: señala con el dedo mientras habla, la otra mano abierta
      ar.rotation.z = 1.45 + w * 0.14; er.rotation.z = 0.2; al.rotation.z = 0.6 + Math.max(0, -w) * 0.25; al.rotation.x = -0.35; el.rotation.z = 1.0; hd.rotation.z = -0.05; curl = 0.7;
    } else if (g === 'sad') {              // expulsado o abatido: manos a la cintura, cabeza baja
      al.rotation.z = ar.rotation.z = 0.55; al.rotation.x = -0.5; ar.rotation.x = 0.5; el.rotation.z = er.rotation.z = 1.9; hd.rotation.z = -0.42; sn.rotation.z = -0.1; curl = 1;
    } else if (g === 'tired') {            // v102: manos en las rodillas, respirando fuerte
      const br = Math.sin(t * 4.2 + (p.phase || 0));
      sn.rotation.z = -0.62 - br * 0.04; u.rotation.z = -0.1; hd.rotation.z = 0.5; hl.rotation.z = hr.rotation.z = 0.35; kl.rotation.z = kr.rotation.z = -0.55;
      b.position.y -= 0.1; al.rotation.z = ar.rotation.z = 0.75; al.rotation.x = -0.12; ar.rotation.x = 0.12; el.rotation.z = er.rotation.z = 0.15; curl = 0.3;
    }
  }
  if (p.stun > 0.25 && !(p.slideT > 0) && !(p.diveT > 0)) {   // derribado
    b.rotation.set(0, 0, 1.35); b.position.y = -0.62;
    hl.rotation.z = hr.rotation.z = 0.2; kl.rotation.z = kr.rotation.z = -0.2; curl = 0.2;
  }
  // convenio: rotation.x positiva separa el brazo/pierna izquierda del cuerpo; la derecha es al revés
  al.rotation.x = -al.rotation.x; ar.rotation.x = -ar.rotation.x;
  const open = (gkPose || p.diveT > 0 || p.catchT > 0) && !(p.punchT > 0) ? 1 : 0;
  hand(p, 0, curl, open); hand(p, 1, curl, open);
  blendPose(p,dt);
  if (p._kf || p.slideT > 0 || p.stun > 0.25 || p.catchT > 0) keepAboveGround(p);
  if (p.skin) driveSkin(p, t, dt);
}
// v117: ESTIRADA. Antes el portero caía tumbado en 0,17 s, esperaba el balón en el suelo y se levantaba tieso como una
// tabla en 0,1 s. Ahora la estirada dura lo que tarda el balón: carga la pierna, empuja, vuela con la rodilla de arriba
// recogida, llega estirado justo al contacto, cae, encoge el cuerpo, apoya las rodillas y se pone de pie. Sólo es el dibujo:
// lo que para y lo que no lo sigue decidiendo js/keeper.js.
//          giro    y     cadera/rodilla empuje  cadera/rodilla arriba  brazo codo  espalda
const FALL_AIR = { low: [[0, 0, -.06, .2, -.4, .2, -.4, .6, .9, -.12], [.32, .32, -.2, .5, -1.15, .55, -1.1, 1.2, .7, -.28], [.68, 1.05, -.16, -.05, -.2, .85, -1.25, 2.1, .3, 0], [1, 1.5, -.4, .05, -.3, .5, -.85, 2.5, .1, .02]],
  mid: [[0, 0, -.06, .2, -.4, .2, -.4, .6, .9, -.12], [.32, .26, -.2, .5, -1.15, .55, -1.1, 1.3, .7, -.28], [.68, .8, .1, -.15, -.12, 1, -1.35, 2.5, .25, .06], [1, 1.35, .12, 0, -.2, .65, -1.05, 2.85, .04, .06]],
  high: [[0, 0, -.06, .2, -.4, .2, -.4, .6, .9, -.12], [.34, .16, -.24, .55, -1.25, .6, -1.2, 1.4, .7, -.3], [.68, .5, .22, -.18, -.08, 1.05, -1.4, 2.8, .2, .1], [1, 1, .5, -.05, -.12, .75, -1.15, 2.98, .02, .12]] };
const FALL_LAND = [[.2, 1.52, -.62, .3, -.65, .65, -1.15, 2.2, .35, -.08], [.34, 1.35, -.62, .7, -1.3, 1, -1.5, 1.5, .5, -.25], [.6, .72, -.5, 1.05, -1.95, 1.35, -1.75, .95, .35, -.4], [.8, .3, -.26, .75, -1.35, .8, -1.2, .6, .5, -.3], [1.02, 0, 0, .06, -.12, .06, -.12, .25, .6, -.04]];
export function keeperFall(p, dt, J) {
  let K = p._kf;
  if (p.diveT > 0 && (!K || p.diveT > K.dl + 0.1)) K = p._kf = { el: Math.max(0, 0.75 - p.diveT), T: clampN(p.dive?.t ?? 0.34, 0.24, 0.62), h: p.diveHigh ? 'high' : p.diveLow ? 'low' : 'mid', dd: p.diveDir || 1 };
  if (!K) return false;
  K.dl = p.diveT; const sp = Math.hypot(p.vx, p.vz);
  K.el += dt * (K.el > K.T && !(p.diveT > 0) && !(p.getUpT > 0) && sp > 1.6 ? 2 : 1);   // si ya tiene que correr, se levanta más deprisa
  const s = K.el - K.T;
  if (s > 1.02 || p.gkThrowT > 0 || p.kickT > 0 || p.swingK > 0 || p.role !== 'GK') { p._kf = null; return false; }
  const A = FALL_AIR[K.h], row = s <= 0 ? keyRow(A, K.el / K.T) : keyRow([[0, ...A[A.length - 1].slice(1)], ...FALL_LAND], s), [roll, y, hp, kp, hq, kq, arm, elb, spi] = row, dd = K.dd;
  J.b.rotation.set(dd * roll, 0, 0); J.b.position.y = y; J.sn.rotation.z = spi; J.u.rotation.z = spi * 0.4;
  const up = dd > 0, [h1, k1, h2, k2] = up ? [J.hl, J.kl, J.hr, J.kr] : [J.hr, J.kr, J.hl, J.kl];   // empuja la pierna contraria al lado al que se tira
  h1.rotation.set(-dd * 0.28 * Math.min(1, roll), 0, hp); k1.rotation.z = kp; h2.rotation.set(-dd * 0.1, 0, hq); k2.rotation.z = kq; J.fl.rotation.z = J.fr.rotation.z = -0.25 * Math.min(1, roll);
  const hug = p.holdBall && s > 0 ? clampN(s / 0.22, 0, 1) : 0, az = arm + (0.45 - arm) * hug, ez2 = elb + (1.75 - elb) * hug, lean = dd * (K.h === 'low' ? 0.5 : 0.33) * Math.min(1, roll) * (1 - hug);
  J.al.rotation.set(-0.16 + lean, 0, az); J.ar.rotation.set(0.16 + lean, 0, az); J.el.rotation.z = J.er.rotation.z = ez2; J.wl.rotation.z = J.wr.rotation.z = -0.2;
  return true;
}
function keyRow(R, k) { let i = 0; while (i < R.length - 2 && k > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = ease(clampN((k - a[0]) / ((b[0] - a[0]) || 1), 0, 1)); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t); }
// En el suelo (estirada, levantarse, plancha, derribado): nada del cuerpo puede quedar bajo el césped.
// Antes, al acabar la estirada el portero quedaba medio hundido y la salida a los pies lo metía entero bajo tierra.
const _wp = new THREE.Vector3();
function keepAboveGround(p) {
  p.g.updateMatrixWorld(true);
  const base = p.g.getWorldPosition(_wp).y; let need = 0;
  const chk = (o, r) => { if (!o) return; const y = o.getWorldPosition(_wp).y - base; if (r - y > need) need = r - y; };
  chk(p.head, 0.14); for (const o of [...p.feet, ...p.toes, ...p.knees, ...p.wrists, ...p.elbows]) chk(o, 0.06);
  if (need > 0.001) { p.body.position.y += need; if (p._pv) p._pv[p._pv.length - 1] += need; }
}
// Transiciones suaves: cada articulación se acerca a la pose nueva en vez de saltar
const JOINTS = p => [p.body, p.pelvis, p.spine, p.upper, p.neck, ...p.legs, ...p.knees, ...p.feet, ...p.toes, ...p.arms, ...p.elbows, ...p.wrists];
function blendPose(p,dt) {
  const js = p._joints || (p._joints = JOINTS(p)), n = js.length * 3;
  const fast = p.kickT > 0 || p.passT > 0 || p.swingK > 0 || p.diveT > 0 || p._kf || p.headT > 0 || p.slideT > 0 || p.pokeT > 0 || p.gkThrowT > 0 || p.throwT > 0 || p.skillT > 0 || p.punchT > 0 || p.catchT > 0;
  const a=(p.swingK>0||p.kickT>0||p.passT>0)?1:1-Math.exp(-dt*(fast?45:23));
  if (!p._pv || p._pv.length !== n + 1) {
    p._pv = new Float32Array(n + 1);
    js.forEach((j, i) => { p._pv[i * 3] = j.rotation.x; p._pv[i * 3 + 1] = j.rotation.y; p._pv[i * 3 + 2] = j.rotation.z; });
    p._pv[n] = p.body.position.y; return;
  }
  const v = p._pv;
  js.forEach((j, i) => {
    const r = j.rotation;
    r.x = v[i * 3] += (r.x - v[i * 3]) * a; r.y = v[i * 3 + 1] += (r.y - v[i * 3 + 1]) * a; r.z = v[i * 3 + 2] += (r.z - v[i * 3 + 2]) * a;
  });
  p.body.position.y = v[n] += (p.body.position.y - v[n]) * a;
}
// Detalle (cara, dedos, rodilleras) sólo para los jugadores cerca de la cámara
export function setDetail(p, on) { if (p._det === on) return; p._det = on; for (const o of p.detail) o.visible = on; }

// Release only per-player resources: skeleton geometries and colour materials are shared.
export function releasePlayer(p) {
  for(const material of p.ownedMaterials || []) {
    const texture=material.map;
    if(texture && --texture.userData.refs <= 0) { delete kitCache[texture.userData.kitKey]; texture.dispose(); }
    material.dispose();
  }
  p.ownedMaterials=[];
  // Lanzamiento: cada malla con huesos sube una textura de huesos a la GPU (3 por jugador). Sin esto cada partido dejaba
  // 66 texturas vivas (132 → 198 → 264…) y en un móvil la app acaba cerrándose tras varios partidos seguidos.
  const sk=p.skin; if(sk) {
    const seen=new Set();
    sk.model.traverse(o=>{ if(o.isSkinnedMesh && o.skeleton && !seen.has(o.skeleton)) { seen.add(o.skeleton); o.skeleton.dispose(); } });
    for(const m of sk.owned || []) if(!seen.has(m)) { seen.add(m); m.dispose(); }
  }
}

export function modelResources() {
  const textures=Object.values(kitCache);
  return { kitTextures:textures.length, materialReferences:textures.reduce((n,t)=>n+t.userData.refs,0) };
}
