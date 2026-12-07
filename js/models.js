// Modelos de jugador low-poly con esqueleto completo: pelvis, columna (2 tramos), cuello, cabeza, hombros, codos,
// muñecas, dedos (2 falanges + pulgar), caderas, rodillas, tobillos y punta del pie. Cada jugador tiene su propio
// aspecto (piel, pelo, color de pelo, barba, altura y complexión). Animaciones procedurales por capas.
import * as THREE from '../lib/three.module.min.js';

const L = c => new THREE.MeshStandardMaterial({ color: c,roughness:0.92,metalness:0 });
export const SKIN_TONES = [0xf6d3b3, 0xeec39c, 0xe0ac82, 0xc98f62, 0xa8714a, 0x8a5636, 0x6b3f26, 0x4a2a19];
export const HAIR_COLORS = [0x15100a, 0x3b2412, 0x6b4423, 0xc9a35a, 0xe8d29a, 0x8c3b1c, 0xdedede];
export const HAIR_NAMES = ['Corto', 'Rapado', 'Afro', 'Melena', 'Moño', 'Cresta', 'Rizos', 'Calvo', 'Trenzas', 'Tupé'];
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
  abdomen: new THREE.CylinderGeometry(0.185, 0.17, 0.26, 14).translate(0, 0.13, 0),
  chest: new THREE.CylinderGeometry(0.215, 0.19, 0.34, 16).translate(0, 0.17, 0),
  shoulder: new THREE.SphereGeometry(0.088, 10, 8),
  neck: new THREE.CylinderGeometry(0.056, 0.07, 0.13, 10).translate(0, 0.05, 0),
  trap: new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.32),   // trapecios: une cuello y hombros
  collar: new THREE.TorusGeometry(0.072, 0.014, 5, 14).rotateX(Math.PI / 2),
  head: new THREE.SphereGeometry(0.115, 16, 12),
  jaw: new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
  nose: new THREE.ConeGeometry(0.014, 0.028, 6).rotateZ(-Math.PI / 2),
  ear: new THREE.SphereGeometry(0.02, 6, 5),
  eye: new THREE.SphereGeometry(0.008, 6, 5),
  eyeW: new THREE.SphereGeometry(0.015, 6, 5),
  brow: new THREE.BoxGeometry(0.01, 0.007, 0.036),
  mouth: new THREE.BoxGeometry(0.01, 0.01, 0.05),
  hairShort: new THREE.SphereGeometry(0.124, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
  hairBuzz: new THREE.SphereGeometry(0.118, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hairAfro: new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hairLong: new THREE.CylinderGeometry(0.125, 0.115, 0.2, 14, 1, true, Math.PI * 0.25, Math.PI * 1.5),
  bun: new THREE.SphereGeometry(0.05, 8, 6),
  mohawk: new THREE.BoxGeometry(0.2, 0.06, 0.04),
  curl: new THREE.SphereGeometry(0.04, 6, 5),
  braid: caps(0.016, 0.16, 5),
  quiff: new THREE.SphereGeometry(0.07, 8, 6),
  beard: new THREE.SphereGeometry(0.098, 10, 8, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.45, Math.PI * 0.45),
  goatee: new THREE.SphereGeometry(0.035, 6, 5),
  moust: new THREE.BoxGeometry(0.015, 0.014, 0.06),
  upperArm: limb([[0.06, 0], [0.064, -0.07], [0.056, -0.17], [0.046, -0.26]]),
  sleeveTube: new THREE.CylinderGeometry(0.076, 0.07, 0.13, 10).translate(0, -0.045, 0),
  foreArm: limb([[0.046, 0], [0.05, -0.06], [0.04, -0.17], [0.031, -0.24]]),
  palm: new THREE.BoxGeometry(0.035, 0.075, 0.075).translate(0, -0.04, 0),
  finger1: new THREE.BoxGeometry(0.03, 0.045, 0.07).translate(0, -0.022, 0),
  finger2: new THREE.BoxGeometry(0.026, 0.04, 0.066).translate(0, -0.02, 0),
  thumb: caps(0.013, 0.035, 5).translate(0, -0.025, 0),
  thigh: limb([[0.097, -0.05], [0.104, -0.1], [0.09, -0.24], [0.068, -0.38], [0.058, -0.44]], 12),
  shortLeg: new THREE.CylinderGeometry(0.118, 0.112, 0.22, 12).translate(0, -0.08, 0),
  kneeCap: new THREE.SphereGeometry(0.066, 8, 6),
  shin: limb([[0.058, 0], [0.069, -0.09], [0.06, -0.2], [0.042, -0.33], [0.037, -0.41]], 12),
  heel: new THREE.BoxGeometry(0.16, 0.085, 0.105).translate(0.01, -0.03, 0),
  toe: new THREE.BoxGeometry(0.11, 0.065, 0.1).translate(0.05, -0.02, 0),
  sole: new THREE.BoxGeometry(0.27, 0.015, 0.1).translate(0.05, -0.075, 0),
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
const matCache = {};
const mat = (c) => matCache[c] || (matCache[c] = L(new THREE.Color(c)));

// info: { kit, num, gk(bool), skin 0-7, hair 0-9, hairCol 0-6, beard 0-4, height, build }
export function buildPlayer(info) {
  const { kit } = info;
  const shirt = mat(info.gk ? kit.gk : kit.c1), sleeve = mat(info.gk ? kit.gk : kit.pattern === 'sleeves' ? kit.c2 : kit.c1);
  const shortsM = mat(info.gk ? '#1a1a1a' : kit.shorts), sock = mat(info.gk ? '#1a1a1a' : kit.socks);
  const skin = SKIN[(info.skin ?? 1) % SKIN.length], hair = HAIR[(info.hairCol ?? 0) % HAIR.length];
  const kitM = new THREE.MeshStandardMaterial({ roughness:0.95, map: kitTexture(kit, info.num, info.gk ? kit.gk : null) });
  const detail = [];                                     // piezas pequeñas que se ocultan de lejos
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);        // raíz del cuerpo: saltos, caídas y estiradas
  const add = (geo, m, x, y, z, parent, small) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); if (small) detail.push(o); return o; };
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
  for (const s of [-1, 1]) add(G.shoulder, sleeve, 0, 0.285, s * 0.205 * build, upper).scale.set(0.95, 0.78, 1);
  add(G.trap, info.gk ? shirt : kitM2, -0.005, 0.27, 0, upper).scale.set(0.75, 0.55, 1.35 * build);
  add(G.collar, mat(info.gk ? '#111111' : kit.c2), 0, 0.345, 0, upper).scale.set(0.85, 1, 1);
  const neck = grp(0, 0.33, 0, upper);
  add(G.neck, skin, 0, 0, 0, neck);
  const head = grp(0.005, 0.2, 0, neck);
  add(G.head, skin, 0, 0, 0, head).scale.set(0.93, 1.08, 0.88);
  add(G.jaw, skin, 0.012, -0.045, 0, head).scale.set(1, 1, 0.95);
  add(G.nose, skin, 0.11, -0.012, 0, head, true);
  add(G.ear, skin, -0.005, 0, -0.103, head); add(G.ear, skin, -0.005, 0, 0.103, head);
  for (const s of [-1, 1]) {
    add(G.eyeW, WHITE, 0.088, 0.018, s * 0.04, head, true);
    add(G.eye, EYE, 0.104, 0.018, s * 0.04, head, true);
    add(G.brow, hair, 0.1, 0.048, s * 0.042, head, true).rotation.x = s * 0.15;
  }
  add(G.mouth, LIP, 0.1, -0.058, 0, head, true);
  // pelo
  const hs = (info.hair ?? 0) % 10;
  const cap = (geo, y = 0.045) => { const o = add(geo, hair, -0.018, y, 0, head); o.rotation.z = 0.32; return o; };
  if (hs === 0) cap(G.hairShort);
  if (hs === 1) cap(G.hairBuzz, 0.04);
  if (hs === 2) cap(G.hairAfro, 0.035);
  if (hs === 3) { cap(G.hairShort); add(G.hairLong, hair, -0.02, -0.06, 0, head).rotation.y = Math.PI / 2; }
  if (hs === 4) { cap(G.hairShort); add(G.bun, hair, -0.1, 0.09, 0, head); }
  if (hs === 5) { cap(G.hairBuzz, 0.04).scale.set(1, 0.9, 0.85); add(G.mohawk, hair, -0.01, 0.12, 0, head); }
  if (hs === 6) { cap(G.hairBuzz, 0.04); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(G.curl, hair, Math.cos(a) * 0.07 - 0.01, 0.1, Math.sin(a) * 0.075, head); } }
  if (hs === 8) { cap(G.hairBuzz, 0.04); for (let i = -3; i <= 3; i++) add(G.braid, hair, -0.09, -0.04, i * 0.03, head).rotation.z = 0.3; }
  if (hs === 9) { cap(G.hairShort); add(G.quiff, hair, 0.05, 0.1, 0, head).scale.set(1.2, 0.8, 1.3); }
  // barba
  const bd = (info.beard ?? 0) % 5;
  if (bd === 1) add(G.beard, hair, 0.01, -0.035, 0, head).scale.set(1.02, 1, 1.02);
  if (bd === 2) add(G.goatee, hair, 0.09, -0.085, 0, head, true);
  if (bd === 3) { add(G.beard, hair, 0.012, -0.04, 0, head).scale.set(1.1, 1.15, 1.1); add(G.moust, hair, 0.104, -0.04, 0, head, true); }
  if (bd === 4) add(G.moust, hair, 0.104, -0.04, 0, head, true);

  const legs = [], knees = [], feet = [], toes = [], arms = [], elbows = [], wrists = [], fingers = [], fingers2 = [], thumbs = [];
  const bootM = BOOTS[(info.num * 7 + (info.skin || 0)) % BOOTS.length];
  const gloveM = info.gk ? ((info.num % 2) ? GLOVE2 : GLOVE) : skin;
  for (const s of [-1, 1]) {
    const hip = grp(0, -0.04, s * 0.1 * build, pelvis);
    add(G.thigh, skin, 0, 0, 0, hip); add(G.shortLeg, shortsM, 0, 0, 0, hip);
    const knee = grp(0, -0.44, 0, hip);
    add(G.kneeCap, skin, 0.02, 0.02, 0, knee, true);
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
  return { ownedMaterials: [kitM,kitM2], g: root, body, pelvis, spine, upper, neck, head, legs, knees, feet, toes, arms, elbows, wrists, fingers, fingers2, thumbs, detail, _joints: null, _pv: null, _det: undefined };
}

const ease = (k) => k * k * (3 - 2 * k);
export const KICK_FOLLOW = 0.2, PASS_FOLLOW = 0.15;   // s de animación tras el contacto
const LEG = 0.9;                                    // cadera al suelo (m) con escala 1
// Radianes de fase por metro recorrido: pasos cortos y rápidos al andar, zancada larga al esprintar
// (~2.6 pasos/s trotando a 4.5 m/s, ~4.5 pasos/s a 8.5 m/s). main.js avanza p.phase con esto.
export const stepRate = sp => 1.65 + 2.4 * Math.exp(-sp / 1.6);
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
  // Acciones
  if (p.windup > 0 && !(p.kickT > 0) && !(p.passT > 0)) {   // cargando: pierna atrás, brazo contrario abierto
    const w = ease(Math.min(1, p.windup));
    hr.rotation.z = -1.0 * w; kr.rotation.z = -1.7 * w; fr.rotation.z = -0.55 * w; hl.rotation.z = 0.15; kl.rotation.z = -0.35 * w;
    al.rotation.z = -0.4 * w; al.rotation.x = -1.0 * w; ar.rotation.z = 0.7 * w; pv.rotation.y = 0.35 * w; sn.rotation.z = -0.1;
  }
  if (p.kickT > 0) {                        // chut desde el contacto con el empeine (k=0.62, pierna vertical) hasta el seguimiento
    const k = 0.62 + 0.38 * (1 - p.kickT / KICK_FOLLOW);
    hr.rotation.z = k < 0.38 ? -1.0 * ease(k / 0.38) : -1.0 + 2.6 * ease((k - 0.38) / 0.62);
    kr.rotation.z = k < 0.38 ? -1.7 * ease(k / 0.38) : -1.7 + 1.7 * ease(Math.min(1, (k - 0.38) / 0.3));
    fr.rotation.z = -0.55; tr.rotation.z = -0.2; hl.rotation.z = 0.15; kl.rotation.z = -0.35; fl.rotation.z = 0.1; tl.rotation.z = 0;
    al.rotation.z = -0.4; al.rotation.x = -1.0; ar.rotation.z = 0.7; ar.rotation.x = 0.4; el.rotation.z = er.rotation.z = 0.4;
    pv.rotation.y = 0.35 - k * 0.7; u.rotation.y = -0.2 + k * 0.3; sn.rotation.z = k > 0.4 ? 0.12 : -0.1; b.position.y = -0.04;
    b.rotation.x = 0; curl = 0.3;
  }
  if (p.passT > 0) {                        // pase con el interior: pierna hacia dentro, tobillo bloqueado
    const k = 0.45 + 0.55 * (1 - p.passT / PASS_FOLLOW);   // desde el contacto con el interior
    hr.rotation.x = 0.55 * Math.sin(k * Math.PI); hr.rotation.z = -0.45 + 1.0 * k; kr.rotation.z = -0.45 * (1 - k);
    fr.rotation.y = -1.0; fr.rotation.z = 0.15; al.rotation.x = -0.6; ar.rotation.x = 0.3; pv.rotation.y = -0.25 * Math.sin(k * Math.PI);
    kl.rotation.z = -0.25; hl.rotation.z = 0.1; b.position.y = -0.03;
  }
  if (p.skillT > 0) {                       // regates: bicicleta, croqueta, cola de vaca/arrastre, autopase
    const k = 1 - p.skillT / 0.5, sd = p.skillDir || 1, ty = p.skillType || 'step';
    const leg = sd > 0 ? hr : hl, knee = sd > 0 ? kr : kl, ft = sd > 0 ? fr : fl, other = sd > 0 ? hl : hr;
    if (ty === 'step') {                    // bicicleta: la pierna rodea el balón por encima
      leg.rotation.x = sd * 0.8 * Math.sin(k * Math.PI * 2); leg.rotation.z = 0.45 * Math.sin(k * Math.PI); knee.rotation.z = -0.8;
      b.rotation.x = -sd * 0.25 * Math.sin(k * Math.PI); u.rotation.y = sd * 0.45 * Math.sin(k * Math.PI);
    } else if (ty === 'croq') {             // croqueta: balón de un pie a otro con un saltito lateral
      hl.rotation.x = -0.35 * Math.sin(k * Math.PI); hr.rotation.x = 0.35 * Math.sin(k * Math.PI);
      b.position.y += 0.08 * Math.sin(k * Math.PI); b.rotation.x = sd * 0.2 * Math.sin(k * Math.PI); kl.rotation.z = kr.rotation.z = -0.5;
    } else if (ty === 'drag') {             // arrastre: suela sobre el balón y giro de cadera
      leg.rotation.z = 0.5 - k * 0.9; knee.rotation.z = -0.4 - k * 0.6; ft.rotation.z = 0.5; other.rotation.z = -0.1;
      pv.rotation.y = sd * 0.9 * ease(k); u.rotation.y = sd * 0.3; sn.rotation.z = 0.12;
    } else {                                // autopase: toque largo y arrancada
      leg.rotation.z = 0.9 * Math.sin(k * Math.PI); knee.rotation.z = -0.3; sn.rotation.z = -0.3; u.rotation.z = -0.15;
    }
    al.rotation.x = -0.9; ar.rotation.x = 0.9; b.position.y -= 0.06; curl = 0.2;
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
    al.rotation.z = ar.rotation.z = 0.9; el.rotation.z = er.rotation.z = 1.6; al.rotation.x = -0.35; ar.rotation.x = 0.35; curl = 0.5;
  }
  if (p.gkThrowT > 0) {                     // saque con la mano por arriba
    const k = 1 - p.gkThrowT / 0.5;
    ar.rotation.z = 3.2 - k * 3.6; er.rotation.z = 0.5; al.rotation.z = 1.0; pv.rotation.y = -0.4 + k * 0.7; u.rotation.y = -0.3 + k * 0.5;
    hr.rotation.z = 0.3; hl.rotation.z = -0.2; curl = k > 0.6 ? 0.1 : 0.4;
  }
  if (p.catchT > 0) {                       // blocaje: brazos al frente, manos en W
    al.rotation.z = ar.rotation.z = 1.35; el.rotation.z = er.rotation.z = 0.45; al.rotation.x = -0.3; ar.rotation.x = 0.3;
    wl.rotation.z = wr.rotation.z = -0.5; sn.rotation.z = 0.12; curl = 0.15;
  }
  if (p.slideT > 0) {                       // entrada en plancha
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
  if (p.diveT > 0) {                        // estirada: impulso con una pierna, cuerpo de lado, brazos al balón
    const el2 = 0.75 - p.diveT, k = clampN(el2 / 0.22, 0, 1), land = clampN((el2 - 0.4) / 0.3, 0, 1);
    const hi = p.diveHigh ? 1.55 : 1, dd = p.diveDir || 1;
    b.rotation.set(dd * 1.4 * ease(k), 0, 0);
    b.position.y = Math.max(-0.55, 0.42 * Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.85) * hi - 0.5 * land);
    al.rotation.z = ar.rotation.z = 2.95; el.rotation.z = er.rotation.z = 0.05; wl.rotation.z = wr.rotation.z = -0.25;
    al.rotation.x = -0.15 + dd * 0.35; ar.rotation.x = 0.15 + dd * 0.35;
    const push = dd > 0 ? hl : hr, trail = dd > 0 ? hr : hl;
    hl.rotation.z = hr.rotation.z = 0.1; push.rotation.x = -dd * 0.45; trail.rotation.x = -dd * 0.15;
    kl.rotation.z = kr.rotation.z = -0.35 - 0.3 * (1 - k); sn.rotation.z = 0.1; u.rotation.z = 0; curl = 0.05;
  }
  if (p.getUpT > 0 && !(p.diveT > 0)) {     // se levanta tras la estirada
    const k = 1 - p.getUpT / 0.5;
    b.rotation.set((p.diveDir || 1) * 1.3 * (1 - ease(k)), 0, 0); b.position.y = -0.5 * (1 - ease(k));
    kl.rotation.z = kr.rotation.z = -1.2 * (1 - k); hl.rotation.z = hr.rotation.z = 0.8 * (1 - k);
  }
  if (p.celebrating) {
    const ty = p.celeType | 0;
    if (ty === 0) { al.rotation.z = ar.rotation.z = 2.8; el.rotation.z = er.rotation.z = 0.15; b.position.y = Math.abs(Math.sin(t * 9)) * 0.35; curl = 1; }
    else if (ty === 1) { b.position.y = -0.55; b.rotation.z = 0.5; kl.rotation.z = kr.rotation.z = -2.2; hl.rotation.z = hr.rotation.z = 0.6; al.rotation.x = -1.4; ar.rotation.x = 1.4; u.rotation.z = 0.5; curl = 0; }
    else if (ty === 2) { al.rotation.x = -1.5; ar.rotation.x = 1.5; el.rotation.z = er.rotation.z = 0; b.rotation.x = Math.sin(t * 3) * 0.3; curl = 0; }
    else { ar.rotation.z = 2.4 + Math.sin(t * 12) * 0.4; er.rotation.z = 1.8; al.rotation.z = -0.3; b.position.y = Math.abs(Math.sin(t * 6)) * 0.2; curl = 1; }
  }
  if (p.stun > 0.25 && !(p.slideT > 0) && !(p.diveT > 0)) {   // derribado
    b.rotation.set(0, 0, 1.35); b.position.y = -0.62;
    hl.rotation.z = hr.rotation.z = 0.2; kl.rotation.z = kr.rotation.z = -0.2; curl = 0.2;
  }
  // convenio: rotation.x positiva separa el brazo/pierna izquierda del cuerpo; la derecha es al revés
  al.rotation.x = -al.rotation.x; ar.rotation.x = -ar.rotation.x;
  const open = gkPose || p.diveT > 0 || p.catchT > 0 ? 1 : 0;
  hand(p, 0, curl, open); hand(p, 1, curl, open);
  blendPose(p,dt);
}
// Transiciones suaves: cada articulación se acerca a la pose nueva en vez de saltar
const JOINTS = p => [p.body, p.pelvis, p.spine, p.upper, p.neck, ...p.legs, ...p.knees, ...p.feet, ...p.toes, ...p.arms, ...p.elbows, ...p.wrists];
function blendPose(p,dt) {
  const js = p._joints || (p._joints = JOINTS(p)), n = js.length * 3;
  const fast = p.kickT > 0 || p.passT > 0 || p.diveT > 0 || p.headT > 0 || p.slideT > 0 || p.pokeT > 0 || p.gkThrowT > 0 || p.throwT > 0 || p.skillT > 0;
  const a = 1-Math.exp(-dt*(fast ? 45 : 23));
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
}

export function modelResources() {
  const textures=Object.values(kitCache);
  return { kitTextures:textures.length, materialReferences:textures.reduce((n,t)=>n+t.userData.refs,0) };
}
