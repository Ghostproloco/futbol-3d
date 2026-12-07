// Golazo Liga · prototipo de fútbol arcade 3D (Three.js, sin build)
import * as THREE from '../lib/three.module.min.js';

// ---------- Constantes del campo (metros) ----------
const HL = 52.5, HW = 34, GOAL_W = 3.66, GOAL_H = 2.44, R = 0.22, G = 9.8;
const MATCH_SECONDS = 240;           // 4 minutos reales = 90'
const DIFFS = [
  { name: 'Fácil',  cpuSpeed: 0.86, steal: 0.55, gk: 0.75, cpuShot: 0.55 },
  { name: 'Normal', cpuSpeed: 0.95, steal: 0.95, gk: 0.88, cpuShot: 0.75 },
  { name: 'Difícil',cpuSpeed: 1.04, steal: 1.45, gk: 0.96, cpuShot: 0.9 },
];
const TEAMS = [
  { name: 'Halcones FC', short: 'HAL', shirt: 0x1556d8, shorts: 0xffffff, gk: 0x22c55e },
  { name: 'Tormenta CF', short: 'TOR', shirt: 0xd6262b, shorts: 0x1a1a1a, gk: 0xf2c014 },
];
// 4-4-2: x relativo (negativo = campo propio), z
const FORM = [
  ['GK', -50, 0],
  ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
  ['MF', -18, -22], ['MF', -20, -7], ['MF', -20, 7], ['MF', -18, 22],
  ['FW', -9, -6], ['FW', -11, 6],
];

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let flip = 1;
const dirOf = t => (t === 0 ? flip : -flip);

// ---------- Render ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pr = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(pr);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1b2a);
scene.fog = new THREE.Fog(0x0d1b2a, 110, 220);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
scene.add(new THREE.HemisphereLight(0xdfefff, 0x2a5a2a, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-30, 60, 40);
scene.add(sun);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1.2 ? 60 : 40;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Césped con líneas dibujadas en un canvas
function pitchTexture() {
  const s = 18, W = 105 * s, H = 68 * s;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f8f3a' : '#37a043'; g.fillRect(i * W / 14, 0, W / 14 + 1, H); }
  g.strokeStyle = '#f4f4f4'; g.lineWidth = 0.13 * s; g.fillStyle = '#f4f4f4';
  const X = x => (x + HL) * s, Z = z => (z + HW) * s;
  g.strokeRect(X(-HL), Z(-HW), 105 * s, 68 * s);
  g.beginPath(); g.moveTo(X(0), Z(-HW)); g.lineTo(X(0), Z(HW)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * s, 0, 7); g.stroke();
  for (const d of [-1, 1]) {
    const gx = d * HL;
    g.strokeRect(Math.min(X(gx), X(gx - d * 16.5)), Z(-20.16), 16.5 * s, 40.32 * s);
    g.strokeRect(Math.min(X(gx), X(gx - d * 5.5)), Z(-9.16), 5.5 * s, 18.32 * s);
    g.beginPath(); g.arc(X(gx - d * 11), Z(0), 0.25 * s, 0, 7); g.fill();
    g.beginPath();
    const a = Math.acos(5.5 / 9.15);
    if (d > 0) g.arc(X(gx - 11), Z(0), 9.15 * s, Math.PI - a, Math.PI + a);
    else g.arc(X(gx + 11), Z(0), 9.15 * s, -a, a);
    g.stroke();
  }
  g.beginPath(); g.arc(X(0), Z(0), 0.25 * s, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
{
  const around = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshLambertMaterial({ color: 0x2a8536 }));
  around.rotation.x = -Math.PI / 2; around.position.y = -0.02; scene.add(around);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), new THREE.MeshLambertMaterial({ map: pitchTexture() }));
  pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
}

// Porterías
function buildGoal(d) {
  const grp = new THREE.Group();
  const post = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const cyl = (h, r) => new THREE.CylinderGeometry(r, r, h, 10);
  for (const z of [-GOAL_W, GOAL_W]) {
    const p = new THREE.Mesh(cyl(GOAL_H, 0.07), post); p.position.set(0, GOAL_H / 2, z); grp.add(p);
  }
  const bar = new THREE.Mesh(cyl(GOAL_W * 2 + 0.14, 0.07), post);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); grp.add(bar);
  // red
  const pts = [], depth = 2.0;
  for (let i = 0; i <= 24; i++) { const z = -GOAL_W + i * GOAL_W * 2 / 24; pts.push(0, GOAL_H, z, depth, GOAL_H * 0.75, z, depth, GOAL_H * 0.75, z, depth, 0, z); }
  for (let j = 0; j <= 8; j++) { const y = j * GOAL_H * 0.75 / 8; pts.push(depth, y, -GOAL_W, depth, y, GOAL_W); }
  for (let j = 0; j <= 6; j++) { const x = j * depth / 6, y = GOAL_H - (GOAL_H * 0.25) * j / 6; pts.push(x, y, -GOAL_W, x, y, GOAL_W); for (const z of [-GOAL_W, GOAL_W]) pts.push(x, 0, z, x, y, z); }
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  grp.add(net);
  grp.position.x = d * HL;
  if (d < 0) grp.rotation.y = Math.PI;
  scene.add(grp);
}
buildGoal(1); buildGoal(-1);

// Gradas con público
function crowdTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#20252e'; g.fillRect(0, 0, 512, 128);
  const cols = ['#1556d8', '#d6262b', '#ffffff', '#ffd23c', '#e0b090', '#7a4a2a', '#333'];
  for (let y = 4; y < 128; y += 8) for (let x = 2; x < 512; x += 6) {
    g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x + rnd(-1, 1), y + rnd(-1, 1), 4, 5);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
{
  const tex = crowdTexture();
  const mk = (len, rep) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); return new THREE.MeshLambertMaterial({ map: t }); };
  const stand = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), mk(w, w / 30));
    m.position.set(x, 6, z); m.rotation.set(-0.75, ry, 0, 'YXZ'); scene.add(m);
  };
  stand(130, 0, -48, 0); stand(130, 0, 48, Math.PI); stand(84, -65, 0, Math.PI / 2); stand(84, 65, 0, -Math.PI / 2);
  // vallas publicitarias
  const ad = new THREE.MeshLambertMaterial({ color: 0x0f2d6b });
  for (const [w, x, z, ry] of [[110, 0, -37, 0], [110, 0, 37, 0], [70, -56, 0, Math.PI / 2], [70, 56, 0, Math.PI / 2]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 0.2), ad); b.position.set(x, 0.5, z); b.rotation.y = ry; scene.add(b);
  }
}

// Sombras redondas (más baratas que shadow maps en móvil)
const shadowTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
})();
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function blob(size) { const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.set(size, 1, size); m.position.y = 0.02; scene.add(m); return m; }

// ---------- Jugadores ----------
const geo = {
  torso: new THREE.CylinderGeometry(0.27, 0.22, 0.7, 8),
  shorts: new THREE.BoxGeometry(0.34, 0.24, 0.46),
  leg: new THREE.BoxGeometry(0.15, 0.72, 0.16).translate(0, -0.36, 0),
  arm: new THREE.BoxGeometry(0.11, 0.6, 0.11).translate(0, -0.3, 0),
  head: new THREE.SphereGeometry(0.17, 12, 10),
  hair: new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  boot: new THREE.BoxGeometry(0.3, 0.1, 0.17).translate(0.07, -0.7, 0),
  num: new THREE.PlaneGeometry(0.3, 0.3),
};
const bootM = new THREE.MeshLambertMaterial({ color: 0x111111 });
const numMats = {};
function numMat(team, role, n) {
  const k = team + role + n; if (numMats[k]) return numMats[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = role === 'GK' ? '#111' : '#fff'; g.fillText(String(n), 32, 36);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (numMats[k] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}
const skins = [0xf1c7a0, 0xc68a5b, 0x8d5a3b, 0x5e3a24].map(c => new THREE.MeshLambertMaterial({ color: c }));
const hairM = [0x1b1208, 0x4a2c12, 0xd9b46a, 0x111111].map(c => new THREE.MeshLambertMaterial({ color: c }));
const sockM = new THREE.MeshLambertMaterial({ color: 0xffffff });

function buildPlayer(team, role, num) {
  const T = TEAMS[team];
  const shirt = new THREE.MeshLambertMaterial({ color: role === 'GK' ? T.gk : T.shirt });
  const shorts = new THREE.MeshLambertMaterial({ color: T.shorts });
  const skin = skins[(Math.random() * 4) | 0];
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const torso = new THREE.Mesh(geo.torso, shirt); torso.position.y = 1.18; body.add(torso);
  const np = new THREE.Mesh(geo.num, numMat(team, role, num)); np.position.set(-0.255, 1.22, 0); np.rotation.y = -Math.PI / 2; body.add(np);
  const sh = new THREE.Mesh(geo.shorts, shorts); sh.position.y = 0.8; body.add(sh);
  const head = new THREE.Mesh(geo.head, skin); head.position.y = 1.7; body.add(head);
  const hair = new THREE.Mesh(geo.hair, hairM[(Math.random() * 4) | 0]); hair.position.y = 1.72; body.add(hair);
  const legs = [], arms = [];
  for (const z of [-0.1, 0.1]) {
    const l = new THREE.Group(); l.position.set(0, 0.76, z);
    const m = new THREE.Mesh(geo.leg, sockM); l.add(m); l.add(new THREE.Mesh(geo.boot, bootM));
    const thigh = new THREE.Mesh(geo.leg, skin); thigh.scale.set(1.02, 0.45, 1.02); l.add(thigh);
    body.add(l); legs.push(l);
    const a = new THREE.Group(); a.position.set(0, 1.48, z * 3);
    const am = new THREE.Mesh(geo.arm, shirt); a.add(am); body.add(a); arms.push(a);
  }
  scene.add(g);
  return { g, body, legs, arms, shadow: blob(1.3) };
}

const players = [], roster = [];
let teams = [[], []];
function makeTeams() {
  for (let t = 0; t < 2; t++) {
    FORM.forEach(([role, hx, hz], i) => {
      const m = buildPlayer(t, role, i + 1);
      const p = {
        team: t, idx: i, role, home: { x: hx * dirOf(t), z: hz * dirOf(t) },
        x: 0, z: 0, vx: 0, vz: 0, face: t === 0 ? 0 : Math.PI, phase: Math.random() * 6,
        stun: 0, tackleT: 0, tackled: false, think: 0, hold: 0, saveCd: 0, yellow: 0, num: i + 1, ...m,
      };
      players.push(p); roster.push(p); teams[t].push(p);
    });
  }
}
makeTeams();
function setHomes() { for (const p of roster) p.home = { x: FORM[p.idx][1] * dirOf(p.team), z: FORM[p.idx][2] * dirOf(p.team) }; }
function resetRoster() {
  players.length = 0; players.push(...roster);
  teams = [roster.filter(p => p.team === 0), roster.filter(p => p.team === 1)];
  for (const p of roster) { p.g.visible = true; p.shadow.visible = true; p.yellow = 0; }
}

// Indicador del jugador controlado
const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.95, depthWrite: false }));
ring.position.y = 0.03; scene.add(ring);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23c }));
scene.add(arrow);

// ---------- Balón ----------
function ballTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#151515';
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const cx = i * 43 + (j % 2) * 21, cy = 20 + j * 44; g.beginPath();
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; g.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); } g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), new THREE.MeshLambertMaterial({ map: ballTexture() }));
scene.add(ballMesh);
const ballShadow = blob(0.7);
const ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: 0, lastP: null, offside: null, target: null, noPick: null, noPickT: 0 };

// ---------- Estado de partido ----------
let diff = DIFFS[1], state = 'menu', score = [0, 0], clock = 0, freeze = 0, ctrl = null, celebrate = 0;
let half = 1, setPiece = null, celebrant = null, stamina = 1, replayDone = false;
let restartAct = null;   // función a ejecutar cuando termina la congelación
let shake = 0;

// ---------- Audio (WebAudio, sin archivos) ----------
let ac = null, crowdGain = null, master = null;
let soundOn = true, voiceOn = true;
try { soundOn = localStorage.getItem('gl_snd') !== '0'; voiceOn = localStorage.getItem('gl_voice') !== '0'; } catch (e) {}
function say(t) {
  if (!voiceOn || !soundOn) return;
  try { const sy = window.speechSynthesis; if (!sy) return; sy.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.05; sy.speak(u); } catch (e) {}
}
function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(ac.destination);
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
    crowdGain = ac.createGain(); crowdGain.gain.value = 0.04;
    src.connect(f).connect(crowdGain).connect(master); src.start();
    window.__noise = buf;
  } catch (e) { ac = null; }
}
function sfxKick(power) {
  if (!ac) return;
  const s = ac.createBufferSource(); s.buffer = window.__noise;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400 + power * 600;
  const g = ac.createGain(); g.gain.setValueAtTime(0.25 + power * 0.3, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.09);
  s.connect(f).connect(g).connect(master); s.start(); s.stop(ac.currentTime + 0.1);
}
function sfxWhistle(n = 1) {
  if (!ac) return;
  for (let i = 0; i < n; i++) {
    const t0 = ac.currentTime + i * 0.45, o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
    o.frequency.value = 2900; lfo.frequency.value = 40; lg.gain.value = 120; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
    o.connect(g).connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + 0.4); lfo.stop(t0 + 0.4);
  }
}
function roar(level, dur) {
  if (!crowdGain) return;
  const t = ac.currentTime; crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(level, t + 0.2);
  crowdGain.gain.linearRampToValueAtTime(0.04, t + dur);
}

// ---------- Entrada ----------
const input = { x: 0, z: 0, sprint: false, press: false };
const keys = {};
let joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
let shootHeld = false, shootPow = 0;
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = true;
  if (state !== 'play' && state !== 'freeze') return;
  if (e.code === 'KeyJ') action('pass');
  if (e.code === 'KeyL') action('long', true);
  if (e.code === 'KeyK') action('shootDown');
  if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyK') action('shootUp');
  if (e.code === 'KeyL') action('long', false);
});
const joyEl = $('joy'), knob = $('knob');
joyEl.addEventListener('pointerdown', e => {
  initAudio(); joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
  knob.style.left = e.clientX + 'px'; knob.style.top = e.clientY + 'px'; knob.classList.add('on');
  joyEl.setPointerCapture(e.pointerId);
});
joyEl.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const m = Math.hypot(dx, dy), max = 55;
  if (m > max) { dx *= max / m; dy *= max / m; }
  joy.x = dx / max; joy.y = dy / max;
  knob.style.background = `radial-gradient(circle at ${50 + joy.x * 30}% ${50 + joy.y * 30}%,#fff6 0 26%,#0000 27%)`;
});
const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.classList.remove('on'); };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function bindBtn(id, down, up) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); el.classList.add('down'); el.setPointerCapture(e.pointerId); down && down(); });
  const end = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); up && up(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
bindBtn('b-pass', () => action('pass'));
bindBtn('b-shoot', () => action('shootDown'), () => action('shootUp'));
bindBtn('b-long', () => action('long', true), () => action('long', false));
bindBtn('b-sprint', () => (input.sprintBtn = true), () => (input.sprintBtn = false));

function readInput() {
  let x = joy.x, z = joy.y;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) z -= 1; if (keys.ArrowDown || keys.KeyS) z += 1;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  input.x = x; input.z = z;
  input.sprint = !!(keys.ShiftLeft || keys.ShiftRight || input.sprintBtn);
}

function action(kind, on) {
  if (!ctrl || state === 'menu' || state === 'end') return;
  const attacking = ball.owner === ctrl;
  if (kind === 'pass') {
    if (attacking) { if (state === 'play' || freeze < 0.6) doPass(ctrl, inputDir(ctrl), false); }
    else if (!ball.owner || ball.owner.team === 1) switchPlayer();
  } else if (kind === 'long') {
    if (on && attacking) doPass(ctrl, inputDir(ctrl), true);
    else input.press = !!on && !attacking;
  } else if (kind === 'shootDown') {
    if (attacking) { shootHeld = true; shootPow = 0; }
    else if (state === 'play' && ctrl.stun <= 0 && ctrl.tackleT <= 0) { ctrl.tackleT = 0.4; ctrl.tackled = false; }
  } else if (kind === 'shootUp') {
    if (shootHeld && ball.owner === ctrl) doShot(ctrl, Math.max(0.15, shootPow), input.z);
    shootHeld = false; shootPow = 0;
  }
}
function inputDir(p) {
  if (Math.hypot(input.x, input.z) > 0.25) return { x: input.x, z: input.z };
  return { x: Math.cos(p.face), z: Math.sin(p.face) };
}

// ---------- Acciones con balón ----------
function kick(p, vx, vy, vz, power) {
  ball.owner = null; ball.vx = vx; ball.vy = vy; ball.vz = vz; ball.last = p.team; ball.lastP = p; ball.offside = null; setPiece = null;
  ball.noPick = p; ball.noPickT = 0.3; ball.target = null;
  sfxKick(power);
  if (state === 'freeze') { state = 'play'; freeze = 0; }
}
function bestReceiver(p, dir, lofted) {
  let best = null, bs = -1e9;
  for (const t of teams[p.team]) {
    if (t === p) continue;
    const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 4 || d > (lofted ? 60 : 42)) continue;
    if (t.role === 'GK' && dir && dir.x * dirOf(p.team) > -0.5) continue;
    let open = 99;
    for (const o of teams[1 - p.team]) open = Math.min(open, Math.hypot(o.x - t.x, o.z - t.z));
    let s = Math.min(open, 8) * 0.25 - d * 0.03 + (dx * dirOf(p.team)) * 0.03;
    if (dir) { const dot = (dx * dir.x + dz * dir.z) / d; if (dot < 0.3) continue; s += dot * 4; }
    if (s > bs) { bs = s; best = t; }
  }
  return best;
}
function offLine(team) { const d = dirOf(team); const xs = teams[1 - team].map(o => o.x * d).sort((a, b) => b - a); return xs.length > 1 ? xs[1] : -1e9; }
function offsideMark(p, t) { const d = dirOf(p.team); return t.x * d > 0 && t.x * d > ball.x * d + 0.3 && t.x * d > offLine(p.team) + 0.3 ? t : null; }
function doPass(p, dir, lofted) {
  const wasSet = state === 'freeze';
  const t = bestReceiver(p, dir, lofted);
  if (!t) {
    const d = dir || { x: Math.cos(p.face), z: Math.sin(p.face) };
    kick(p, d.x * 16, lofted ? 7 : 0, d.z * 16, 0.5); return;
  }
  const lead = lofted ? 0.9 : 0.45;
  const tx = clamp(t.x + t.vx * lead + (lofted ? dirOf(p.team) * 3 : 0), -HL + 1, HL - 1);
  const tz = clamp(t.z + t.vz * lead, -HW + 1, HW - 1);
  const dx = tx - ball.x, dz = tz - ball.z, d = Math.hypot(dx, dz) || 1;
  if (lofted) {
    const T = 0.9 + d / 32, h = d / T;
    kick(p, dx / d * h, G * T / 2, dz / d * h, 0.7);
  } else {
    const v = clamp(d * 0.95 + 6, 10, 28);
    kick(p, dx / d * v, 0, dz / d * v, 0.4);
  }
  ball.target = t; ball.offside = wasSet ? null : offsideMark(p, t);
  if (t.team === 0 && t.role !== 'GK') ctrl = t;
}
function doShot(p, power, aimZ) {
  const d = dirOf(p.team), gx = d * (HL + 0.5);
  const dist = Math.hypot(gx - p.x, p.z);
  const acc = p.team === 0 ? 1 : diff.cpuShot;
  const spread = (0.4 + dist / 18) * (1.3 - acc) * 2.2;
  const tz = clamp(aimZ * 3.0 + rnd(-spread, spread) + (Math.abs(aimZ) < 0.2 ? rnd(-2, 2) : 0), -5, 5);
  const dx = gx - ball.x, dz = tz - ball.z, m = Math.hypot(dx, dz) || 1;
  const v = 17 + power * 17, T = m / (v * 0.96);
  const h = 0.45 + power * 1.45 + (power > 0.95 ? 0.7 : 0) + rnd(-0.2, 0.25) * (p.team === 0 ? 1 : 2 - acc);
  const vy = Math.max(0.5, (h - ball.y + 0.5 * G * T * T) / T);
  kick(p, dx / m * v, vy, dz / m * v, 0.6 + power * 0.4);
  shake = 0.15 * power;
}

// ---------- Reinicios ----------
function placeAll(kickTeam) {
  for (const p of players) {
    p.x = p.home.x; p.z = p.home.z; p.vx = p.vz = 0; p.stun = 0; p.tackleT = 0;
    if (Math.abs(p.x) < 10) p.x = -dirOf(p.team) * 10;
    p.face = p.team === 0 ? 0 : Math.PI;
  }
  const t = teams[kickTeam], d = dirOf(kickTeam);
  const fw = t.filter(q => q.role === 'FW'), mid = t.filter(q => q.role !== 'GK');
  const k1 = fw[0] || mid[0], k2 = fw[1] || mid[1] || k1;
  k1.x = -d * 0.4; k1.z = 0; k2.x = -d * 1.5; k2.z = 3;
  ball.x = 0; ball.z = 0; ball.y = R; ball.vx = ball.vy = ball.vz = 0;
  ball.owner = k1; ball.target = null; ball.offside = null; recCount = 0; setPiece = null;
  const u = teams[0].find(q => q.role === 'FW') || teams[0].find(q => q.role !== 'GK');
  ctrl = kickTeam === 0 ? k1 : u;
  k1.think = 0.9;
  state = 'freeze'; freeze = 1.2;
}
function restartWith(p, x, z, msg, opts = {}) {
  for (const q of players) { q.vx = q.vz = 0; q.stun = 0; q.tackleT = 0; }
  p.x = x; p.z = z; ball.x = x; ball.z = z; ball.y = R; ball.vx = ball.vy = ball.vz = 0;
  ball.owner = p; ball.target = null; ball.offside = null; recCount = 0; p.think = opts.think || 1.0;
  p.face = Math.atan2(-z * 0.5, dirOf(p.team) * 20 - x * 0.2);
  if (p.team === 0 && p.role !== 'GK') ctrl = p;
  const minD = opts.dist || 6;
  for (const q of teams[1 - p.team]) {
    if (q.role === 'GK' && opts.keepGK) continue;
    const dd = Math.hypot(q.x - x, q.z - z);
    if (dd < minD) { const k = (minD - dd) / (dd || 1); q.x = clamp(q.x + (q.x - x) * k, -HL + 0.5, HL - 0.5); q.z = clamp(q.z + (q.z - z) * k, -HW + 0.5, HW - 0.5); }
  }
  setPiece = opts.kind || null;
  state = 'freeze'; freeze = opts.freeze || 1.0;
  if (msg) flash(msg, 1200);
}
function freeKick(att, x, z, msg) {
  x = clamp(x, -HL + 1, HL - 1); z = clamp(z, -HW + 1, HW - 1);
  restartWith(nearestOf(att, x, z), x, z, msg, { kind: 'fk', dist: 9, freeze: 1.4, keepGK: true });
}
function penalty(att, msg) {
  const d = dirOf(att), taker = teams[att].find(q => q.role === 'FW') || nearestOf(att, d * HL, 0);
  restartWith(taker, d * (HL - 11), 0, (msg ? msg + ' · ' : '') + 'PENALTI', { kind: 'pen', freeze: 1e9, think: 1.6, dist: 0 });
  say('Penalti');
  let k = 0;
  for (const q of players) {
    if (q === taker) continue;
    if (q.role === 'GK' && q.team !== att) { q.x = d * (HL - 0.8); q.z = 0; continue; }
    q.x = d * (HL - 21.5) + rnd(-1.5, 1.5); q.z = (k++) * 2.7 - 28; q.vx = q.vz = 0;
  }
}
function sendOff(p) {
  p.g.visible = false; p.shadow.visible = false;
  const i = players.indexOf(p); if (i >= 0) players.splice(i, 1);
  teams[p.team] = teams[p.team].filter(q => q !== p);
  if (ctrl === p) ctrl = null;
  if (ball.owner === p) ball.owner = null;
}
function foul(offender, victim, sev) {
  sfxWhistle(1);
  let card = null, txt = 'FALTA';
  if (offender.role !== 'GK') { const r = Math.random(); card = r < sev * 0.12 ? 'red' : r < sev ? 'yellow' : null; }
  if (card === 'yellow' && ++offender.yellow >= 2) card = 'red';
  if (card) txt = (card === 'red' ? 'ROJA' : 'AMARILLA') + ' · #' + offender.num + ' ' + TEAMS[offender.team].short;
  const ox = victim.x, oz = victim.z, att = victim.team, d = dirOf(att);
  if (card === 'red') sendOff(offender);
  if (ox * d > HL - 16.5 && Math.abs(oz) < 20.16) penalty(att, txt);
  else freeKick(att, ox, oz, txt);
}
function nearestOf(team, x, z, noGK = true) {
  let b = null, bd = 1e9;
  for (const p of teams[team]) { if (noGK && p.role === 'GK') continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }
  return b;
}
function switchPlayer() {
  let b = null, bd = 1e9;
  for (const p of teams[0]) {
    if (p === ctrl || p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.z - ball.z); if (d < bd) { bd = d; b = p; }
  }
  if (b) ctrl = b;
}

let bannerT = null;
function flash(text, ms) {
  const b = $('banner'); b.textContent = text; b.classList.add('on');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), ms);
}

// ---------- IA ----------
function steer(p, tx, tz, speed, dt) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  let vx = 0, vz = 0;
  if (d > 0.3) { const s = speed * Math.min(1, d / 2.5); vx = dx / d * s; vz = dz / d * s; }
  accel(p, vx, vz, dt);
}
function accel(p, vx, vz, dt) {
  const k = 1 - Math.exp(-dt * 7);
  p.vx += (vx - p.vx) * k; p.vz += (vz - p.vz) * k;
}
function nearestOpp(p) {
  let b = null, bd = 1e9;
  for (const o of teams[1 - p.team]) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } }
  return [b, bd];
}
function ballLanding() {
  // punto aproximado donde se podrá controlar el balón
  if (ball.owner) return { x: ball.x, z: ball.z };
  let t = 0.35;
  if (ball.y > 1) t = (ball.vy + Math.sqrt(Math.max(0, ball.vy * ball.vy + 2 * G * (ball.y - 0.5)))) / G;
  return { x: ball.x + ball.vx * t, z: ball.z + ball.vz * t };
}

function ownerAI(p, dt) {
  const d = dirOf(p.team), gx = d * HL;
  const [opp, od] = nearestOpp(p);
  const distGoal = Math.hypot(gx - p.x, p.z);
  const sm = p.team === 1 ? diff.cpuSpeed : 1;
  p.think -= dt;
  if (p.think <= 0) {
    p.think = rnd(0.2, 0.4);
    if (state === 'freeze') {
      if (setPiece === 'pen' || (setPiece === 'fk' && distGoal < 30 && Math.random() < 0.75)) doShot(p, setPiece === 'pen' ? rnd(0.55, 0.85) : rnd(0.6, 0.9), rnd(-0.9, 0.9));
      else doPass(p, null, false);
      return;
    }
    if (distGoal < 24 && Math.abs(p.z) < 18 && Math.random() < (distGoal < 15 ? 0.7 : 0.25)) {
      doShot(p, rnd(0.35, 0.75), rnd(-1, 1) * 0.9); return;
    }
    if (od < 3.2 && Math.random() < 0.55) { const t = bestReceiver(p, { x: d, z: 0 }, false) || bestReceiver(p, null, false); if (t) { doPass(p, null, false); return; } }
    if (Math.random() < 0.05) { doPass(p, { x: d, z: rnd(-0.6, 0.6) }, Math.random() < 0.4); return; }
  }
  if (state === 'freeze') { accel(p, 0, 0, dt); return; }
  let tx = gx, tz = p.z * 0.6;
  if (opp && od < 6) { tz += (p.z - opp.z) / (od || 1) * 8; }
  steer(p, tx, clamp(tz, -HW + 3, HW - 3), 6.4 * sm, dt);
}

function keeperAI(p, dt) {
  const d = dirOf(p.team), line = -d * (HL - 0.8);
  p.saveCd -= dt;
  if (ball.owner === p) {
    p.hold += dt; accel(p, 0, 0, dt);
    if (p.hold > 1.1) { p.hold = 0; doPass(p, { x: d, z: rnd(-0.5, 0.5) }, Math.random() < 0.5); }
    return;
  }
  p.hold = 0;
  let tx = line + d * clamp(Math.abs(ball.x - line) * 0.06, 0.5, 3), tz = clamp(ball.z * 0.18, -2.6, 2.6), sp = 5;
  // ¿tiro a puerta?
  const toward = -d * ball.vx;
  if (!ball.owner && toward > 4) {
    const t = (line - ball.x) / ball.vx;
    if (t > 0 && t < 1.6) { tz = clamp(ball.z + ball.vz * t, -GOAL_W - 0.5, GOAL_W + 0.5); sp = 7.5; }
  }
  // salir a por balón suelto cerca
  const inBox = Math.abs(ball.x - line) < 15 && Math.abs(ball.z) < 18;
  if (!ball.owner && inBox && nearestOf(p.team, ball.x, ball.z, false) === p && Math.hypot(ball.vx, ball.vz) < 12) { tx = ball.x; tz = ball.z; sp = 7; }
  steer(p, tx, tz, sp, dt);
  // parada
  if (!ball.owner && p.saveCd <= 0 && ball.y < GOAL_H + 0.4) {
    const dist = Math.hypot(ball.x - p.x, ball.z - p.z), reach = 1.15 + Math.max(0, ball.y - 1.8) * 0 + 0.9 * (toward > 8 ? 1 : 0);
    if (dist < reach) {
      p.saveCd = 0.5;
      const spd = Math.hypot(ball.vx, ball.vz, ball.vy);
      if (ball.last === p.team && spd < 14) { takeBall(p); return; }
      const skill = p.team === 1 ? diff.gk : 0.9;
      const chance = clamp(1.15 - spd / 38, 0.25, 0.95) * skill + (dist < 0.8 ? 0.15 : 0);
      if (Math.random() < chance) {
        if (spd < 24 || Math.random() < 0.5) { takeBall(p); flash('¡PARADA!', 700); }
        else { ball.vx = d * Math.abs(ball.vx) * 0.35; ball.vz = rnd(-6, 6); ball.vy = rnd(2, 5); ball.last = p.team; ball.noPick = p; ball.noPickT = 0.4; flash('¡DESPEJE!', 700); }
        sfxKick(0.6);
      }
    }
  }
}

function takeBall(p) {
  if (ball.offside === p && state === 'play') { ball.offside = null; sfxWhistle(1); freeKick(1 - p.team, p.x, p.z, 'FUERA DE JUEGO'); return; }
  ball.offside = null;
  ball.owner = p; ball.target = null; ball.last = p.team; ball.vx = ball.vy = ball.vz = 0;
  p.think = rnd(0.25, 0.5);
  if (p.team === 0 && p.role !== 'GK') ctrl = p;
}

function fieldAI(p, dt, chasers) {
  const d = dirOf(p.team);
  const poss = ball.owner ? ball.owner.team : -1;
  const sm = p.team === 1 ? diff.cpuSpeed : 1;
  const T = performance.now() / 1000;
  if (ball.target === p && !ball.owner) {
    const l = ballLanding(); steer(p, l.x, l.z, 7.5 * sm, dt); return;
  }
  if (chasers.includes(p)) {
    const o = ball.owner;
    const tx = o ? o.x + o.vx * 0.25 - d * 0.6 : ballLanding().x;
    const tz = o ? o.z + o.vz * 0.25 : ballLanding().z;
    steer(p, tx, tz, 7.6 * sm, dt); return;
  }
  let tx, tz;
  if (poss === p.team) {
    tx = p.home.x * 0.5 + ball.x * 0.5 + d * 9 + (p.role === 'FW' ? d * 7 : 0);
    tz = p.home.z + (ball.z - p.home.z) * 0.2 + Math.sin(T * 0.7 + p.idx) * 3;
    tx = Math.min(tx * d, Math.max(ball.x * d, offLine(p.team)) - 0.8) * d;
  } else {
    tx = p.home.x * 0.6 + ball.x * 0.4 - d * 3;
    tz = p.home.z * 0.85 + ball.z * 0.25;
    if (p.role === 'DF') tx = d > 0 ? Math.min(tx, ball.x - 2) : Math.max(tx, ball.x + 2);
  }
  steer(p, clamp(tx, -HL + 2, HL - 2), clamp(tz, -HW + 2, HW - 2), poss === p.team ? 5.8 * sm : 6.4 * sm, dt);
}

function pickChasers(team) {
  const list = teams[team].filter(p => p.role !== 'GK' && p !== ctrl)
    .map(p => [p, Math.hypot(p.x - ball.x, p.z - ball.z)]).sort((a, b) => a[1] - b[1]);
  const poss = ball.owner ? ball.owner.team : -1;
  if (poss === team) return [];
  if (team === 0) {
    if (poss === -1 && ctrl && Math.hypot(ctrl.x - ball.x, ctrl.z - ball.z) < list[0][1]) return [];
    return input.press || poss === -1 ? [list[0][0]] : [];
  }
  const own = Math.sign(ball.x) === -dirOf(team);
  return list.slice(0, poss === -1 ? 1 : own ? 2 : 1).map(a => a[0]);
}

// ---------- Bucle de simulación ----------
function afterGoal() {
  if (half === 1 && clock >= MATCH_SECONDS / 2) startHalftime();
  else if (half === 2 && clock >= MATCH_SECONDS) endMatch();
  else placeAll(restartAct);
}
function startHalftime() {
  state = 'half'; celebrate = 3; ball.owner = null; shootHeld = false;
  flash('DESCANSO', 2800); sfxWhistle(2); say('Descanso');
}
function celebrateAI(dt) {
  for (const p of players) {
    if (celebrant && p === celebrant) steer(p, celebrant.x * 0.85, Math.sign(celebrant.z || 1) * (HW - 3), 6, dt);
    else if (celebrant && p.team === celebrant.team && Math.hypot(p.x - celebrant.x, p.z - celebrant.z) < 35) steer(p, celebrant.x, celebrant.z, 5.5, dt);
    else accel(p, 0, 0, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
  }
}
function update(dt) {
  if (state === 'half') {
    celebrate -= dt; ballPhysics(dt);
    for (const p of players) { accel(p, 0, 0, dt); p.x += p.vx * dt; p.z += p.vz * dt; }
    if (celebrate <= 0) { half = 2; flip = -1; setHomes(); placeAll(1); flash('2ª PARTE', 1400); sfxWhistle(1); }
    return;
  }
  if (state === 'goal') {
    celebrate -= dt; celebrateAI(dt); ballPhysics(dt);
    if (celebrate <= 0) { if (!replayDone && recCount > 40) startReplay(); else afterGoal(); }
    return;
  }
  if (state === 'replay') { stepReplay(dt); return; }
  if (state !== 'play' && state !== 'freeze') return;
  readInput();
  if (input.sprint && Math.hypot(input.x, input.z) > 0.2 && stamina > 0.04) stamina -= dt * 0.25;
  else stamina = Math.min(1, stamina + dt * 0.12);
  if (state === 'freeze') { freeze -= dt; if (freeze <= 0) state = 'play'; }
  else clock += dt;
  if (state === 'play') {
    if (half === 1 && clock >= MATCH_SECONDS / 2) { startHalftime(); return; }
    if (half === 2 && clock >= MATCH_SECONDS) { endMatch(); return; }
  }

  if (shootHeld) { shootPow = Math.min(1, shootPow + dt * 1.25); }

  const ch0 = pickChasers(0), ch1 = pickChasers(1);
  for (const p of players) {
    p.stun -= dt; p.tackleT -= dt;
    if (p.stun > 0) { accel(p, 0, 0, dt * 0.5); }
    else if (p === ctrl) controlUser(p, dt);
    else if (p.role === 'GK') keeperAI(p, dt);
    else if (ball.owner === p) ownerAI(p, dt);
    else if (state === 'freeze') accel(p, 0, 0, dt);
    else fieldAI(p, dt, p.team === 0 ? ch0 : ch1);
  }
  // movimiento + separación
  for (const p of players) {
    p.x = clamp(p.x + p.vx * dt, -HL - 3, HL + 3); p.z = clamp(p.z + p.vz * dt, -HW - 2.5, HW - 0 + 2.5);
  }
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d > 0 && d < 0.75) { const push = (0.75 - d) / 2; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; }
  }
  tackles(dt);
  ballPhysics(dt);
  if (state === 'play') checkPickup(), checkBounds();
  autoSwitch();
}

function controlUser(p, dt) {
  if (state === 'freeze' && ball.owner === p) { accel(p, 0, 0, dt); if (Math.hypot(input.x, input.z) > 0.2) p.face = Math.atan2(input.z, input.x); return; }
  const m = Math.hypot(input.x, input.z);
  if (p.tackleT > 0) { // entrada: embestida corta
    accel(p, Math.cos(p.face) * 9.5, Math.sin(p.face) * 9.5, dt); return;
  }
  if (m < 0.1) {
    if (!ball.owner && (ball.target === p || Math.hypot(ball.x - p.x, ball.z - p.z) < 3)) { const l = ballLanding(); steer(p, l.x, l.z, 7, dt); }
    else accel(p, 0, 0, dt);
    return;
  }
  const has = ball.owner === p;
  const sp = (has ? 6.1 : 6.8) + (input.sprint && stamina > 0.04 ? (has ? 1.9 : 2.0) : 0);
  accel(p, input.x * sp, input.z * sp, dt);
}

function tackles(dt) {
  const o = ball.owner;
  // entrada del usuario
  if (ctrl && ctrl.tackleT > 0 && !ctrl.tackled) {
    const target = o && o.team === 1 ? o : null;
    if (target && Math.hypot(target.x - ctrl.x, target.z - ctrl.z) < 1.6) {
      ctrl.tackled = true;
      if (Math.random() < 0.68) { target.stun = 0.7; takeBall(ctrl); sfxKick(0.3); }
      else if (Math.random() < 0.4) { foul(ctrl, target, 0.3); return; }
      else { ctrl.stun = 0.55; }
    } else if (ctrl.tackleT < 0.05) { ctrl.tackled = true; ctrl.stun = 0.25; }
  }
  if (!o || state !== 'play') return;
  // robos automáticos de la IA
  for (const p of teams[1 - o.team]) {
    if (p === ctrl || p.stun > 0 || p.role === 'GK') continue;
    const d = Math.hypot(p.x - o.x, p.z - o.z);
    if (d < 1.25) {
      const rate = p.team === 1 ? diff.steal * (input.sprint && o === ctrl ? 0.8 : 1) : 0.6;
      if (Math.random() < rate * dt) {
        if (Math.random() < 0.06) { foul(p, o, 0.25); return; }
        o.stun = 0.45; ball.owner = null; ball.last = p.team;
        ball.vx = (p.x - o.x) * 2 + rnd(-2, 2); ball.vz = (p.z - o.z) * 2 + rnd(-2, 2); ball.vy = 0;
        ball.noPick = o; ball.noPickT = 0.5; sfxKick(0.2);
      }
    }
  }
}

function ballPhysics(dt) {
  ball.noPickT -= dt;
  const o = ball.owner;
  if (o) {
    const sp = Math.hypot(o.vx, o.vz), lead = 0.5 + sp * 0.03 + Math.sin(o.phase * 2) * 0.06 * Math.min(1, sp / 4);
    const tx = o.x + Math.cos(o.face) * lead, tz = o.z + Math.sin(o.face) * lead;
    const k = 1 - Math.exp(-dt * 18);
    ball.vx = (tx - ball.x) / Math.max(dt, 1e-3) * k; ball.vz = (tz - ball.z) / Math.max(dt, 1e-3) * k;
    ball.x += (tx - ball.x) * k; ball.z += (tz - ball.z) * k; ball.y = R; ball.vy = 0;
  } else {
    const px = ball.x;
    ball.vy -= G * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    if (ball.y < R) {
      ball.y = R;
      if (ball.vy < -2) { ball.vy = -ball.vy * 0.5; ball.vx *= 0.8; ball.vz *= 0.8; sfxKick(0.05); }
      else ball.vy = 0;
    }
    const f = Math.exp(-(ball.y <= R + 0.01 ? 0.85 : 0.08) * dt);
    ball.vx *= f; ball.vz *= f;
    // postes y larguero
    for (const s of [-1, 1]) {
      const gx = s * HL;
      if ((px - gx) * (ball.x - gx) <= 0 || Math.abs(ball.x - gx) < 0.3) {
        const nearPost = Math.abs(Math.abs(ball.z) - GOAL_W) < R + 0.07 && ball.y < GOAL_H;
        const nearBar = Math.abs(ball.y - GOAL_H) < R + 0.07 && Math.abs(ball.z) < GOAL_W;
        if ((nearPost || nearBar) && Math.sign(px) === s && Math.abs(px) < HL) {
          ball.x = gx - s * 0.3; ball.vx = -ball.vx * 0.55; ball.vz += rnd(-2, 2);
          if (nearBar) ball.vy = -Math.abs(ball.vy) * 0.5;
          flash(nearBar ? '¡LARGUERO!' : '¡AL PALO!', 700); roar(0.25, 1.2); sfxKick(0.9);
        }
      }
    }
    if (state === 'goal') { // dentro de la red
      const s = Math.sign(ball.x);
      if (Math.abs(ball.x) > HL + 1.9) { ball.x = s * (HL + 1.9); ball.vx *= -0.2; }
      if (Math.abs(ball.z) > GOAL_W - R) { ball.z = Math.sign(ball.z) * (GOAL_W - R); ball.vz *= -0.3; }
    }
  }
  if (ball.target && Math.hypot(ball.vx, ball.vz) < 1 && !ball.owner) ball.target = null;
}

function checkPickup() {
  if (ball.owner || ball.y > 1.3) return;
  let best = null, bd = 1e9;
  for (const p of players) {
    if (p.stun > 0 || (p === ball.noPick && ball.noPickT > 0)) continue;
    if (p.role === 'GK') continue; // los porteros atrapan en keeperAI
    const r = p === ball.target ? 1.3 : 1.0;
    const d = Math.hypot(p.x - ball.x, p.z - ball.z);
    if (d < r && d < bd) { bd = d; best = p; }
  }
  if (best) takeBall(best);
}

function checkBounds() {
  // gol
  for (const s of [-1, 1]) {
    if (ball.x * s > HL + R && Math.abs(ball.z) < GOAL_W && ball.y < GOAL_H) {
      const scorer = dirOf(0) === s ? 0 : 1;
      score[scorer]++; updateScore();
      state = 'goal'; celebrate = 3.0; restartAct = 1 - scorer; replayDone = false;
      celebrant = (ball.lastP && ball.lastP.team === scorer && players.includes(ball.lastP)) ? ball.lastP : nearestOf(scorer, ball.x, ball.z);
      ball.owner = null; ball.vx *= 0.3; ball.vz *= 0.3;
      flash('¡GOOOL!', 2400); roar(0.6, 3); sfxWhistle(1); say('¡Goooool!'); shake = 0.4;
      return;
    }
  }
  if (Math.abs(ball.z) > HW + R) { // banda
    const team = 1 - ball.last, x = clamp(ball.x, -HL + 1, HL - 1), z = Math.sign(ball.z) * (HW - 0.3);
    restartWith(nearestOf(team, x, z), x, z, 'Saque de banda');
    return;
  }
  if (Math.abs(ball.x) > HL + R) {
    const s = Math.sign(ball.x), defender = dirOf(0) === s ? 1 : 0;
    if (ball.last !== defender) {
      const gk = teams[defender][0];
      restartWith(gk, s * (HL - 5.5), Math.sign(ball.z || 1) * 4, 'Saque de puerta');
    } else {
      const att = 1 - defender, cz = Math.sign(ball.z || 1) * (HW - 0.5);
      restartWith(nearestOf(att, s * (HL - 0.5), cz), s * (HL - 0.5), cz, 'Córner');
    }
  }
}

function autoSwitch() {
  if (!ctrl) { switchPlayer(); return; }
  if (ball.owner && ball.owner.team === 0) return;
  const dc = Math.hypot(ctrl.x - ball.x, ctrl.z - ball.z);
  if (dc < 18 || Math.hypot(input.x, input.z) > 0.2) return;
  const n = nearestOf(0, ball.x, ball.z);
  if (n && Math.hypot(n.x - ball.x, n.z - ball.z) < dc - 8) ctrl = n;
}

// ---------- Repetición de goles ----------
const REC_N = 480, REC_F = 22 * 6 + 3;
const rec = Array.from({ length: REC_N }, () => new Float32Array(REC_F)), recT = new Float64Array(REC_N);
let recI = 0, recCount = 0, recClock = 0, rp = null;
function record(dt) {
  recClock += dt; const f = rec[recI]; let k = 0;
  for (const p of roster) { f[k++] = p.x; f[k++] = p.z; f[k++] = p.face; f[k++] = p.phase; f[k++] = p.vx; f[k++] = p.vz; }
  f[k++] = ball.x; f[k++] = ball.y; f[k++] = ball.z;
  recT[recI] = recClock; recI = (recI + 1) % REC_N; recCount = Math.min(REC_N, recCount + 1);
}
function startReplay() {
  replayDone = true;
  const idx = [], newest = (recI - 1 + REC_N) % REC_N;
  for (let n = 0; n < recCount; n++) { const i = (newest - n + REC_N) % REC_N; if (recClock - recT[i] > 4) break; idx.push(i); }
  idx.reverse();
  if (idx.length < 20) { afterGoal(); return; }
  rp = { idx, t: 0, t0: recT[idx[0]], dur: recT[idx[idx.length - 1]] - recT[idx[0]], k: 0 };
  state = 'replay'; flash('REPETICIÓN', 9000);
}
function stepReplay(dt) {
  rp.t += dt * 0.7;
  if (rp.t >= rp.dur) { endReplay(); return; }
  const T = rp.t0 + rp.t, n = rp.idx.length;
  while (rp.k < n - 2 && recT[rp.idx[rp.k + 1]] <= T) rp.k++;
  const a = rec[rp.idx[rp.k]], b = rec[rp.idx[rp.k + 1]], ta = recT[rp.idx[rp.k]], tb = recT[rp.idx[rp.k + 1]];
  const w = clamp((T - ta) / Math.max(1e-4, tb - ta), 0, 1); let k = 0;
  for (const p of roster) {
    p.x = a[k] + (b[k] - a[k]) * w; p.z = a[k + 1] + (b[k + 1] - a[k + 1]) * w; p.face = a[k + 2];
    p.phase = a[k + 3] + (b[k + 3] - a[k + 3]) * w; p.vx = a[k + 4]; p.vz = a[k + 5]; k += 6;
  }
  ball.x = a[k] + (b[k] - a[k]) * w; ball.y = a[k + 1] + (b[k + 1] - a[k + 1]) * w; ball.z = a[k + 2] + (b[k + 2] - a[k + 2]) * w;
  const df = Math.max(1e-4, tb - ta); ball.vx = (b[k] - a[k]) / df; ball.vz = (b[k + 2] - a[k + 2]) / df;
}
function endReplay() { $('banner').classList.remove('on'); state = 'goal'; celebrate = 0; }
addEventListener('pointerdown', () => { if (state === 'replay') endReplay(); }, true);

// ---------- Dibujo ----------
const camPos = new THREE.Vector3(0, 30, 40), camLook = new THREE.Vector3();
function render(dt) {
  for (const p of players) {
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.4) {
      let a = Math.atan2(p.vz, p.vx), da = a - p.face;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      p.face += da * Math.min(1, dt * 10);
    }
    p.phase += dt * (2 + sp * 1.6);
    const sw = Math.sin(p.phase) * Math.min(1, sp / 6) * 0.9;
    p.legs[0].rotation.z = sw; p.legs[1].rotation.z = -sw;
    p.arms[0].rotation.z = -sw * 0.8; p.arms[1].rotation.z = sw * 0.8;
    p.body.rotation.z = p.tackleT > 0 ? -0.6 : -Math.min(0.25, sp * 0.025);
    p.body.position.y = p.stun > 0.2 ? -0.15 : Math.abs(Math.sin(p.phase)) * 0.05 * Math.min(1, sp / 4);
    p.g.position.set(p.x, 0, p.z); p.g.rotation.y = -p.face;
    if (state === 'goal' && p === celebrant) { p.arms[0].rotation.z = p.arms[1].rotation.z = 2.7; p.body.position.y = Math.abs(Math.sin(performance.now() / 180)) * 0.35; }
    p.shadow.position.set(p.x + 0.25, 0.02, p.z + 0.2);
  }
  ballMesh.position.set(ball.x, ball.y, ball.z);
  const bs = Math.hypot(ball.vx, ball.vz);
  if (bs > 0.05) ballMesh.rotateOnWorldAxis(new THREE.Vector3(ball.vz / bs, 0, -ball.vx / bs), bs * dt / R);
  ballShadow.position.set(ball.x + ball.y * 0.25, 0.025, ball.z + ball.y * 0.2);
  const sc = 0.7 + ball.y * 0.12; ballShadow.scale.set(sc, 1, sc);

  if (ctrl) {
    ring.visible = arrow.visible = state !== 'menu' && state !== 'replay';
    ring.position.x = ctrl.x; ring.position.z = ctrl.z;
    arrow.position.set(ctrl.x, 2.35 + Math.sin(performance.now() / 160) * 0.08, ctrl.z);
  }
  // cámara estilo transmisión
  const portrait = camera.aspect < 1.2;
  const tx = clamp(ball.x, -HL + 6, HL - 6);
  let want, look;
  if (state === 'replay') { const sg = Math.sign(ball.x) || 1; want = new THREE.Vector3(ball.x - sg * 13, 6.5, ball.z + 12); look = new THREE.Vector3(ball.x, 1, ball.z); }
  else { want = new THREE.Vector3(tx, portrait ? 22 : 14, ball.z * 0.6 + (portrait ? 26 : 20)); look = new THREE.Vector3(tx, 0, ball.z * 0.75 - 1); }
  camPos.lerp(want, 1 - Math.exp(-dt * 3));
  camLook.lerp(look, 1 - Math.exp(-dt * 4));
  camera.position.copy(camPos);
  if (shake > 0) { shake -= dt; camera.position.x += rnd(-1, 1) * shake; camera.position.y += rnd(-1, 1) * shake; }
  camera.lookAt(camLook);
  renderer.render(scene, camera);
  drawHUD();
}

const radar = $('radar'), rg = radar.getContext('2d');
function drawHUD() {
  if (state === 'menu') return;
  const W = radar.width, H = radar.height, sx = W / 110, sz = H / 72;
  rg.fillStyle = '#145c26cc'; rg.fillRect(0, 0, W, H);
  rg.strokeStyle = '#ffffff88'; rg.lineWidth = 1.5; rg.strokeRect(2.5 * sx, 2 * sz, 105 * sx, 68 * sz);
  rg.beginPath(); rg.moveTo(W / 2, 2 * sz); rg.lineTo(W / 2, H - 2 * sz); rg.stroke();
  const P = (x, z) => [(x + 55) * sx, (z + 36) * sz];
  for (const p of players) {
    const [x, y] = P(p.x, p.z); rg.fillStyle = p === ctrl ? '#ffd23c' : p.team === 0 ? '#4d8dff' : '#ff4b4b';
    rg.beginPath(); rg.arc(x, y, p === ctrl ? 4.5 : 3.2, 0, 7); rg.fill();
  }
  const [bx, by] = P(ball.x, ball.z); rg.fillStyle = '#fff'; rg.beginPath(); rg.arc(bx, by, 2.6, 0, 7); rg.fill();
  const min = Math.min(90, Math.floor(clock / MATCH_SECONDS * 90));
  $('clock').textContent = min + "'";
  $('pw').style.height = (shootHeld ? shootPow * 100 : 0) + '%';
  $('sw').style.height = Math.round(stamina * 100) + '%';
  const att = ball.owner === ctrl;
  $('b-pass').firstChild.textContent = att ? 'PASE' : 'CAMBIO';
  $('b-shoot').firstChild.textContent = att ? 'TIRO' : 'ENTRADA';
  $('b-long').firstChild.textContent = att ? 'CENTRO' : 'PRESIÓN';
}
function updateScore() { $('sc').textContent = score[0] + ' - ' + score[1]; }

// ---------- Flujo de pantallas ----------
function startMatch() {
  initAudio();
  score = [0, 0]; clock = 0; half = 1; flip = 1; stamina = 1; replayDone = false; recCount = 0; shootHeld = false;
  resetRoster(); setHomes(); updateScore();
  ['menu', 'endm', 'pausem'].forEach(id => $(id).classList.add('hide'));
  $('hud').classList.remove('hide'); document.body.classList.add('playing');
  placeAll(0); sfxWhistle(1); flash('¡A jugar!', 900);
}
function endMatch() {
  state = 'end'; setPiece = null; sfxWhistle(3); say('Final del partido');
  const r = score[0] > score[1] ? '¡Victoria!' : score[0] < score[1] ? 'Derrota' : 'Empate';
  $('final').textContent = `${TEAMS[0].short} ${score[0]} - ${score[1]} ${TEAMS[1].short} · ${r}`;
  $('endm').classList.remove('hide');
}
let prevState = 'play';
function pauseGame() { if (state !== 'play' && state !== 'freeze') return; prevState = state; state = 'pause'; $('pausem').classList.remove('hide'); }
$('pause').onclick = pauseGame;
$('resume').onclick = () => { state = prevState; $('pausem').classList.add('hide'); };
const toMenu = () => { state = 'menu'; ['endm', 'pausem', 'hud'].forEach(id => $(id).classList.add('hide')); $('menu').classList.remove('hide'); document.body.classList.remove('playing'); };
$('quit').onclick = toMenu; $('tomenu').onclick = toMenu;
$('play').onclick = startMatch; $('again').onclick = startMatch;
$('diff').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  diff = DIFFS[+b.dataset.d];
  for (const x of $('diff').children) x.classList.toggle('on', x === b);
});

const setOpt = (id, label, on) => { const b = $(id); b.textContent = label + (on ? ': sí' : ': no'); b.classList.toggle('on', on); };
setOpt('o-snd', 'Sonido', soundOn); setOpt('o-voice', 'Comentarista', voiceOn);
$('o-snd').onclick = () => { soundOn = !soundOn; try { localStorage.setItem('gl_snd', soundOn ? '1' : '0'); } catch (e) {} if (master) master.gain.value = soundOn ? 1 : 0; setOpt('o-snd', 'Sonido', soundOn); };
$('o-voice').onclick = () => { voiceOn = !voiceOn; try { localStorage.setItem('gl_voice', voiceOn ? '1' : '0'); } catch (e) {} setOpt('o-voice', 'Comentarista', voiceOn); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('contextmenu', e => e.preventDefault());

// Escena de fondo en el menú
placeAll(0); state = 'menu';
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state === 'menu') { camPos.set(Math.sin(now / 6000) * 40, 26, 44); }
  update(dt);
  if (state === 'play' || (state === 'goal' && celebrate > 2.2)) record(dt);
  render(dt);
  if (state === 'play') {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2.5) { if (fpsAcc / fpsN > 1 / 38 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); resize(); } fpsAcc = 0; fpsN = 0; }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__game = { t: { foul, freeKick, penalty, startHalftime, offLine, get half() { return half; }, get flip() { return flip; }, get clock() { return clock; }, set clock(v) { clock = v; }, get n() { return players.length; } },  get state() { return state; }, ball, players, get score() { return score; }, get ctrl() { return ctrl; }, action, input };
