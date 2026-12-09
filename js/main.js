import {setControlGuideContext} from './gesture-guide.js';
import {actionIcon,money as walletMoney} from './ui-art.js';
import {createPitchTexture,createGrassDetail} from './pitch.js';
import {strikeDuration,strikeMotion,angleDelta,receivingVelocity} from './motion.js';
import {mountAccount} from './account-ui.js';
import { STORE } from './store-build.js';
import { Native, NATIVE } from './native.js';
import {writeProgress} from './progress-store.js';
// Eleven Reign 27 (ER27) · prototipo de fútbol arcade 3D (Three.js, sin build)
import * as THREE from '../lib/three.module.min.js';
import { CLUBS, LEAGUES, squad, teamOvr, lineRatings, kitsFor, crestURL } from './data.js';
import { My, openMy, faces } from './myteam.js';
import { pitchHTML, miniCard } from './lineup.js';
import { TUT_STEPS, TUT_REWARD } from './tutorial.js';
import { faceKey } from './portrait.js';
import { Music } from './music.js';
import { cameraFrame } from './camera.js';
import { airContest, passLane, passThreat, passOptions, passMargin, summarize, supportSlots, assignSlots, escapeShadow, boxSpots, laneMargin } from './support.js';
import { input, readInput, setupControls, resetControls, setStick } from './input.js';
import { buildPlayer, animate, stepRate, KICK_FOLLOW, PASS_FOLLOW, setDetail, releasePlayer, modelResources } from './models.js';
import { Sound } from './audio.js';
import { receptionPoint, receivingOverride, pressurePoint } from './assistance.js';
import { Restart, RESTART_RULES, inwardAim, throwTrajectory, firstExit, offsideExempt } from './restarts.js';
import { bodyContact, controlCapacity, touchOutcome, deflectVelocity, footPoint, tackleContact, cardFor, TACKLE } from './contact.js';
import { clipStart, clipFrame, clipStop, clipShare, lastClip, clipReset } from './clip.js';
import { crossing, keeperAbility, planSave, keeperContact, saveResult } from './keeper.js';
import { DRILLS } from './situations.js';
import { createOfficials } from './officials.js';
import { FORMS, FORM_NAMES } from './formations.js';
import { Comp, COMP_NAME, GROUPS } from './competitions.js';
import { Events } from './events.js';
import { Career, money, valueOf } from './career.js';
import { Ach, ACH } from './achievements.js';
import { applyLayout, setupLayout, openLayoutEditor, layoutState } from './layout.js';
import { judge as trainJudge } from './training.js';
import { createFX } from './fx.js';
import { Admin, adminTest } from './admin.js';
import { connect as netConnect, newCode, cleanCode } from './online.js';
import { moveVelocity, shapeTarget, TACTICS, groundPassSpeed, groundTravel, travelTime, segmentDistance, ROLL_DECEL, interceptPoint } from './engine.js';

// ---------- Constantes del campo (metros) ----------
const HL = 52.5, HW = 34, GOAL_W = 3.66, GOAL_H = 2.44, R = 0.18, G = 9.8;
let MATCH_SECONDS = 240;             // 4 minutos reales = 90' (se elige en la previa)
try { const m = +localStorage.getItem('gl_dur'); if (m >= 3 && m <= 8) MATCH_SECONDS = m * 60; } catch (e) {}
let addT = [0, 0], addShown = false;  // tiempo añadido (segundos reales) por parte
const halfEnd = () => (half === 1 ? MATCH_SECONDS / 2 + addT[0] : MATCH_SECONDS + addT[1]);
const msOf = p => p.info.ms || (p.info.ms = { g: 0, s: 0, p: 0, pc: 0, t: 0, sv: 0 });
function minuteStr() {
  const base = half === 1 ? MATCH_SECONDS / 2 : MATCH_SECONDS, cap = half === 1 ? 45 : 90;
  if (clock <= base) return String(Math.max(half === 1 ? 0 : 45, Math.min(cap, Math.floor(clock / MATCH_SECONDS * 90))));
  return cap + '+' + Math.max(1, Math.ceil((clock - base) / MATCH_SECONDS * 90));
}
const DIFFS = [
  // La dificultad cambia reacción, decisiones y errores de la CPU; nunca su velocidad ni su fuerza.
  { name: 'Fácil',  react: 0.16, gkReact: 0.08, err: 0.22, cpuShot: 0.55 },
  { name: 'Normal', react: 0.07, gkReact: 0.03, err: 0.1, cpuShot: 0.75 },
  { name: 'Difícil',react: 0, gkReact: 0, err: 0.03, cpuShot: 0.9 },
];
let tactic = 'balanced', cameraMode = navigator.webdriver ? 'broadcast' : 'pro', vibOn = true;   // cámara Pro por defecto (las pruebas siguen con la de retransmisión)
try { vibOn = localStorage.getItem('gl_vib') !== '0'; } catch (_) {}
// vibración (sólo donde el navegador la permite: Android; Safari en iPhone no tiene navigator.vibrate)
function buzz(pattern) { if (vibOn && !autoplay && navigator.vibrate) try { navigator.vibrate(pattern); } catch (_) {} }
try { tactic = localStorage.getItem('gl_tactic') || tactic; cameraMode = localStorage.getItem('gl_camera') || cameraMode; } catch (_) {}
if (!TACTICS[tactic]) tactic = 'balanced';
if (!['broadcast', 'tactical', 'close', 'pro'].includes(cameraMode)) cameraMode = 'broadcast';
let selHome = 5, selAway = 6;
try { const h = localStorage.getItem('gl_home'), a = localStorage.getItem('gl_away'); if (h !== null) selHome = +h % CLUBS.length; if (a !== null) selAway = +a % CLUBS.length; } catch (e) {}
if (selHome === selAway) selAway = (selHome + 1) % CLUBS.length;
let mode = 'quick';                     // 'quick' (dos clubes) | 'my' (Mi Equipo contra un club) | 'train' (entrenamiento)
let clubs = [CLUBS[selHome], CLUBS[selAway]];
const shortOf = t => clubs[t].short;
let kits = null, squads = null, benches = [[], []], subsLeft = [5, 5];
const st = (p, k) => (p && p.info ? p.info[k] : 70);
// velocidad según el atributo VEL y la resistencia que le queda
const spd = p => (0.86 + (st(p, 'pac') - 60) * 0.0055) * (0.84 + 0.16 * (p.sta ?? 1)) * (Admin.on ? (p.team === 0 && Admin.flags.speed ? 1.3 : p.team === 1 && Admin.flags.wall ? 0.45 : 1) : 1);   // admin: velocidad rayo / rivales congelados
// 4-4-2: x relativo (negativo = campo propio), z
// formación de cada equipo (js/formations.js). La del rival es siempre 4-4-2; la tuya se elige (gl_form / Mi Equipo).
let userForm = '4-4-2';
try { userForm = localStorage.getItem('gl_form') || userForm; } catch (_) {}
const forms = [FORMS['4-4-2'].slots, FORMS['4-4-2'].slots];
let formName0 = '4-4-2', htWait = false;   // htWait: en el descanso se espera a que la persona pulse Continuar

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let flip = 1;
const dirOf = t => (t === 0 ? flip : -flip);

// ---------- Render ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Calidad: auto (baja sola si va lento), alta, media, baja (menos píxeles, sin gradas ni jueces de línea)
const QUALS = ['auto', 'alta', 'media', 'baja'], QNAME = { auto: 'Automática', alta: 'Alta', media: 'Media', baja: 'Baja' };
let quality = 'auto'; try { quality = localStorage.getItem('gl_q') || 'auto'; } catch (_) {}
if (!QUALS.includes(quality)) quality = 'auto';
let lowDetail = false;
const prFor = q => q === 'baja' ? Math.min(devicePixelRatio, 0.85) : q === 'media' ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 2);
let pr = prFor(quality);
renderer.setPixelRatio(pr);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
{
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#050b1e'); gr.addColorStop(0.55, '#14284d'); gr.addColorStop(1, '#2d4a72');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.fog = new THREE.Fog(0x1a2d50, 140, 260);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
const hemi = new THREE.HemisphereLight(0xe8f2ff, 0x2a5a2a, 1.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e8, 1.8);
sun.position.set(-30, 60, 40);
scene.add(sun);
// ---------- Clima: noche (focos), tarde (sol) o lluvia (gris, gotas y césped mojado) ----------
const WEATHERS = ['noche', 'dia', 'lluvia', 'azar'];
let weatherPref = 'noche'; try { weatherPref = localStorage.getItem('gl_clima') || 'noche'; } catch (_) {}
if (!WEATHERS.includes(weatherPref)) weatherPref = 'noche';
let weather = 'noche';
const skyTex = (a, b, c) => {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, a); gr.addColorStop(0.55, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const SKIES = { noche: scene.background, dia: skyTex('#3f86d6', '#8cc2ee', '#dcecf7'), lluvia: skyTex('#2a3038', '#4a525c', '#6b737c') };
const WX = {
  noche: { fog: 0x1a2d50, near: 140, far: 260, hs: 0xe8f2ff, hg: 0x2a5a2a, hi: 1.5, sc: 0xfff6e8, si: 1.8, exp: 1.15, glow: true },
  dia: { fog: 0xc8def0, near: 150, far: 300, hs: 0xffffff, hg: 0x3d6b35, hi: 1.75, sc: 0xffeccc, si: 2.4, exp: 1.05, glow: false },
  lluvia: { fog: 0x56606a, near: 70, far: 210, hs: 0xc9d3dd, hg: 0x2b4630, hi: 1.25, sc: 0xdfe6ee, si: 0.9, exp: 1.1, glow: true },
};
const glows = [];
let rain = null;
function makeRain() {
  const n = 1400, pos = new Float32Array(n * 6), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed[i * 3] = Math.random() * 120 - 60; seed[i * 3 + 1] = Math.random() * 40; seed[i * 3 + 2] = Math.random() * 90 - 45; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbfd4e8, transparent: true, opacity: 0.45, depthWrite: false }));
  m.frustumCulled = false; m.userData = { n, seed }; scene.add(m); return m;
}
function rainTick(dt) {
  if (!rain || !rain.visible) return;
  const { n, seed } = rain.userData, pa = rain.geometry.attributes.position.array, cnt = lowDetail ? n >> 1 : n;
  const cx = camLook.x, cz = camLook.z;
  for (let i = 0; i < cnt; i++) {
    let y = seed[i * 3 + 1] - 26 * dt; if (y < 0) y += 40; seed[i * 3 + 1] = y;
    const x = cx + seed[i * 3], z = cz + seed[i * 3 + 2];
    const k = i * 6; pa[k] = x; pa[k + 1] = y; pa[k + 2] = z; pa[k + 3] = x + 0.12; pa[k + 4] = y + 0.9; pa[k + 5] = z;
  }
  rain.geometry.setDrawRange(0, cnt * 2); rain.geometry.attributes.position.needsUpdate = true;
}
function applyWeather(w) {
  weather = w === 'azar' ? ['noche', 'dia', 'lluvia'][Math.floor(Math.random() * 3)] : (WX[w] ? w : 'noche');
  const c = WX[weather];
  scene.background = SKIES[weather]; scene.fog.color.setHex(c.fog); scene.fog.near = c.near; scene.fog.far = c.far;
  hemi.color.setHex(c.hs); hemi.groundColor.setHex(c.hg); hemi.intensity = c.hi;
  sun.color.setHex(c.sc); sun.intensity = c.si; renderer.toneMappingExposure = c.exp;
  for (const g of glows) g.visible = c.glow;
  if (weather === 'lluvia' && !rain) rain = makeRain();
  if (rain) rain.visible = weather === 'lluvia';
  document.body.classList.toggle('wx-rain', weather === 'lluvia');
  return weather;
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1.2 ? 60 : 40;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Césped con textura determinista: detalle fino y desgaste sin añadir geometría.

const pitchMat = new THREE.MeshLambertMaterial({ map: createPitchTexture(renderer), bumpMap: createGrassDetail(), bumpScale: 0.6 });
{
  const around = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshLambertMaterial({ color: 0x2f6a45 }));
  around.rotation.x = -Math.PI / 2; around.position.y = -0.02; scene.add(around);
  // pista perimetral (tartán oscuro) entre las vallas y las gradas
  const track = new THREE.MeshLambertMaterial({ color: 0x3a2f2c });
  for (const [w, d, x, z] of [[134, 6, 0, -42], [134, 6, 0, 42], [6, 78, -61, 0], [6, 78, 61, 0]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), track); t.rotation.x = -Math.PI / 2; t.position.set(x, -0.015, z); scene.add(t); }
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), pitchMat);
  pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
  // banquillos con techo transparente a un lado
  const benchM = new THREE.MeshLambertMaterial({ color: 0x1b2433 }), seatM = new THREE.MeshLambertMaterial({ color: 0x2d7dd2 }), glassM = new THREE.MeshLambertMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.35 });
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 12, 0, -HW - 2.2);
    const back = new THREE.Mesh(new THREE.BoxGeometry(8, 1.6, 0.15), benchM); back.position.set(0, 0.8, -0.8); g.add(back);
    const seats = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.45, 0.6), seatM); seats.position.set(0, 0.45, -0.45); g.add(seats);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 8, 12, 1, true, 0, Math.PI), glassM); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI; roof.position.set(0, 0.9, -0.3); g.add(roof);
    scene.add(g);
  }
}
// Mi Equipo: el estadio que mejoras se ve en el partido (entrada y estado del césped)
function applyStadium() {
  if (mode === 'my') {
    const st = My.stadium, fill = Math.min(1, 0.3 + st.stands * 0.12 + st.lights * 0.04), c = My.club();
    setCrowd(fill, c.c1 || '#2b3342');
    pitchMat.color.setRGB(0.86 + st.pitch * 0.028, 0.86 + st.pitch * 0.028, 0.8 + st.pitch * 0.04);
  } else { setCrowd(0.94, '#2b3342'); pitchMat.color.setRGB(1, 1, 1); }
}

const FX = createFX(scene); let auraKey = '';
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
  grp.add(net); FX.addNet(net, d, depth);
  grp.position.x = d * HL;
  if (d < 0) grp.rotation.y = Math.PI;
  scene.add(grp);
}
buildGoal(1); buildGoal(-1);

// Gradas con público
const stands = []; let crowdJump = 0;   // gradas: el público salta (gol, ocasión) desplazando la textura
function crowdTexture(fill = 0.94, seat = '#2b3342') {
  // asientos del color del club, pasillos y gente según la entrada (fill 0..1)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#20252e'; g.fillRect(0, 0, 512, 128);
  const cols = ['#263446','#425267','#6b5650','#868c8e','#9a8b7b','#343b47','#202a37','#7a2a2a','#c9c2b0'];
  let seed = 7331; const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 4; y < 128; y += 8) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 5, 512, 2);   // escalón de cada fila
    for (let x = 2; x < 512; x += 6) {
      if (x % 128 < 8) continue;                                       // pasillo
      if (r() > fill) { g.fillStyle = seat; g.fillRect(x, y + 1, 4, 3); continue; }
      g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(x + (r() * 2 - 1), y, 3, 4);
      g.fillStyle = '#b8a18a'; g.globalAlpha = 0.5; g.fillRect(x + 1, y - 1, 2, 1); g.globalAlpha = 1;
    }
  }
  g.fillStyle = '#5d6470'; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 4, 128);   // escaleras
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
let crowdKey = '';
function setCrowd(fill, seat) {
  const key = fill.toFixed(2) + seat; if (key === crowdKey) return; crowdKey = key;
  const tex = crowdTexture(fill, seat);
  for (const m of stands) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(m.userData.w / 30, 1); const old = m.material.map; m.material.map = t; m.material.needsUpdate = true; old && old.dispose(); }
}
{
  const tex = crowdTexture();
  const mk = (len, rep) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); return new THREE.MeshLambertMaterial({ map: t }); };
  const stand = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), mk(w, w / 30)); m.userData.w = w;
    m.position.set(x, 6, z); m.rotation.set(-0.75, ry, 0, 'YXZ'); scene.add(m); stands.push(m);
  };
  stand(130, 0, -48, 0); stand(130, 0, 48, Math.PI); stand(84, -65, 0, Math.PI / 2); stand(84, 65, 0, -Math.PI / 2);
  // vallas publicitarias
  const adCv = document.createElement('canvas'); adCv.width = 1024; adCv.height = 64;
  const ag = adCv.getContext('2d'), ads = [['ELEVEN REIGN 27', '#0f2d6b', '#ffd23c'], ['SUPERBOTAS', '#111', '#3ddc84'], ['NARANJAS DEL SUR', '#f08a24', '#fff'], ['RADIO GOL', '#d6262b', '#fff']];
  ads.forEach(([t, b, f], i) => { ag.fillStyle = b; ag.fillRect(i * 256, 0, 256, 64); ag.fillStyle = f; ag.font = '900 italic 30px system-ui,sans-serif'; ag.textAlign = 'center'; ag.textBaseline = 'middle'; ag.fillText(t, i * 256 + 128, 34); });
  const adTex = new THREE.CanvasTexture(adCv); adTex.wrapS = THREE.RepeatWrapping; adTex.colorSpace = THREE.SRGBColorSpace;
  for (const [w, x, z, ry] of [[110, 0, -37, 0], [110, 0, 37, Math.PI], [70, -56, 0, Math.PI / 2], [70, 56, 0, -Math.PI / 2]]) {
    const t = adTex.clone(); t.needsUpdate = true; t.repeat.set(w / 40, 1);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshBasicMaterial({ map: t })); b.position.set(x, 0.5, z); b.rotation.y = ry; scene.add(b);
  }
  // techo de las gradas
  const roofM = new THREE.MeshLambertMaterial({ color: 0x1c2230 });
  for (const [w, d, x, z] of [[134, 10, 0, -55], [134, 10, 0, 55], [10, 92, -72, 0], [10, 92, 72, 0]]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, d), roofM); r.position.set(x, 16, z); scene.add(r);
  }
  // torres de focos con halo
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 64;
  { const g = glowCv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,250,220,.5)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const glowM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const poleM = new THREE.MeshLambertMaterial({ color: 0x6b7280 }), panelM = new THREE.MeshBasicMaterial({ color: 0xfffbe6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 30, 8), poleM); pole.position.set(sx * 66, 15, sz * 50); scene.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.6), panelM); panel.position.set(sx * 65, 31, sz * 49); panel.lookAt(0, 0, 0); scene.add(panel);
    const glow = new THREE.Sprite(glowM); glow.position.copy(panel.position); glow.scale.set(26, 26, 1); scene.add(glow); glows.push(glow);
  }
  // banderines de córner
  const flagM = new THREE.MeshBasicMaterial({ color: 0xffd23c, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleM); pole.position.set(sx * HL, 0.75, sz * HW); scene.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.32), flagM); f.position.set(sx * HL + 0.22, 1.35, sz * HW); scene.add(f);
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
const players = [], roster = [];
let teams = [[], []];
function teamData(t) {
  if (t === 0 && mode === 'my') return { club: My.club(), list: My.lineup() };
  if (t === 0 && mode === 'career' && Career.state) return { club: Career.club(), list: Career.squad() };
  const ci = t === 0 ? selHome : selAway;
  return { club: CLUBS[ci], list: squad(ci) };
}
const meshFor = (t, info, role) => buildPlayer({ kit: kits[t], num: info.num, gk: role === 'GK', skin: info.skin, hair: info.hair, hairCol: info.hairCol, beard: info.beard, height: info.height, build: info.build });
function makeTeams() {
  for (const p of roster) { scene.remove(p.g); scene.remove(p.shadow); releasePlayer(p); }
  players.length = 0; roster.length = 0; teams = [[], []];
  const d0 = teamData(0), d1 = teamData(1);
  clubs = [d0.club, d1.club]; kits = kitsFor(d0.club, d1.club); squads = [d0.list, d1.list];
  benches = [d0.list.slice(11), d1.list.slice(11)]; subsLeft = [5, 5];
  for (let t = 0; t < 2; t++) {
    forms[t].forEach(([role, hx, hz], i) => {
      const info = squads[t][i], m = meshFor(t, info, role);
      scene.add(m.g);
      const p = {
        team: t, idx: i, role, idx0: i, role0: role, fouls: 0, info, name: info.name, ovr: info.ovr, num: info.num,
        home: { x: hx * dirOf(t), z: hz * dirOf(t) },
        x: 0, z: 0, vx: 0, vz: 0, face: t === 0 ? 0 : Math.PI, phase: Math.random() * 6,
        stun: 0, tackleT: 0, tackled: true, think: 0, hold: 0, saveCd: 0, yellow: 0, sta: 1, immune: 0, skillCd: 0,
        kickT: 0, passT: 0, skillT: 0, headT: 0, throwT: 0, gkThrowT: 0, catchT: 0, slideT: 0, diveT: 0, getUpT: 0, react: 0, diveDir: 1,
        holdThrow: false, holdBall: false, gkReady: false, lookYaw: 0, lookPitch: 0, celeType: 0, celebrating: false, ...m, shadow: blob(1.3),
      };
      players.push(p); roster.push(p); teams[t].push(p);
    });
  }
}
// Cambio: el que entra ocupa el mismo puesto (el que sale no puede volver)
function replacePlayer(p, info) {
  const t = p.team, b = benches[t], i = b.indexOf(info);
  if (i < 0 || subsLeft[t] <= 0 || !players.includes(p)) return false;
  b.splice(i, 1); subsLeft[t]--;
  scene.remove(p.g); releasePlayer(p);
  const m = meshFor(t, info, p.role); scene.add(m.g);
  Object.assign(p, m, { info, name: info.name, ovr: info.ovr, num: info.num, sta: 1, yellow: 0, stun: 0 });
  flash('CAMBIO · ' + info.name + ' (' + shortOf(t) + ')', 1500); Sound.say('sub', 2);
  return true;
}
// La IA cambia a sus 2 jugadores más cansados en el descanso
function aiSubs(t) {
  const tired = teams[t].filter(p => p.role !== 'GK').sort((a, b) => a.sta - b.sta).slice(0, 2);
  for (const p of tired) {
    if (p.sta > 0.8) continue;
    const want = { DF: ['DFC', 'LD', 'LI'], MF: ['MC', 'MI', 'MD'], FW: ['DC'] }[p.role];
    const inf = benches[t].find(x => want.includes(x.pos)) || benches[t].find(x => x.pos !== 'POR');
    if (inf) replacePlayer(p, inf);
  }
}
makeTeams();
const exhibit=new THREE.Group(); scene.add(exhibit);
const officials = createOfficials(scene);   // árbitro y jueces de línea (sólo se dibujan)
const exhibitPlayers=[];
for(let i=0;i<2;i++) {
  const info={...squads[i][9],num:i?11:9}, m=meshFor(i,info,'FW');
  const p={...m, face:0, vx:0, vz:0, phase:i*2, lookYaw:0,lookPitch:0};
  p.g.position.set(i?-0.7:0.35,0,i?-0.9:0.15); p.g.rotation.y=i?-0.65:-0.8;
  exhibit.add(p.g); exhibitPlayers.push(p);
}
exhibit.visible=false;
function setHomes() { for (const p of roster) p.home = { x: forms[p.team][p.idx][1] * dirOf(p.team), z: forms[p.team][p.idx][2] * dirOf(p.team) }; }
function resetRoster() {
  players.length = 0; players.push(...roster);
  teams = [roster.filter(p => p.team === 0), roster.filter(p => p.team === 1)];
  for (const p of roster) { p.g.visible = true; p.shadow.visible = true; p.yellow = 0; p.fouls = 0; p.strikeT = p.swingK = 0; p.strikeFn=null;p.strikeAim=null;p.strikeFacing=null;p.strikeContact=null;p.strikeRecover=0; p.idx = p.idx0; p.role = p.role0; }
  setHomes();
}

// Indicador del jugador controlado
const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.95, depthWrite: false }));
ring.position.y = 0.03; scene.add(ring);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23c }));
scene.add(arrow);
// Quién lleva el balón: aro bajo el poseedor (azul tu equipo, rojo el rival); si es el tuyo, el amarillo se rellena
const ownerRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x4fb4ff, transparent: true, opacity: 0.85, depthWrite: false }));
ownerRing.position.y = 0.035; ownerRing.visible = false; scene.add(ownerRing);
const ctrlFill = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.28, depthWrite: false }));
ctrlFill.position.y = 0.028; ctrlFill.visible = false; scene.add(ctrlFill);
// Apuntado del tiro: mientras se carga TIRO, una franja en la portería dice adónde irá y cuánto puede desviarse
const aimBand = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
const aimDot = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
const aimLine = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)),
  new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.7, gapSize: 0.45, transparent: true, opacity: 0.8, depthTest: false }));
aimBand.renderOrder = aimDot.renderOrder = aimLine.renderOrder = 10;
aimBand.visible = aimDot.visible = aimLine.visible = false; scene.add(aimBand, aimDot, aimLine);

// Flechas del pase y del tiro que se preparan: puntos por el camino del balón y punta al final.
// Raso = pegado al césped (blanco; naranja si es raso fuerte); bombeado / vaselina = arco por el aire (azul);
// al hueco = verde; tiro = amarillo (rojo si va con toda la fuerza).
const TRAJ_N = 14;
const trajDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }), TRAJ_N);
const trajHead = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false }));
trajDots.renderOrder = trajHead.renderOrder = 11; trajDots.visible = trajHead.visible = false; scene.add(trajDots, trajHead);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _v3 = new THREE.Vector3();
function drawTraj(x0, z0, x1, z1, h, col, y0 = 0.15, y1 = 0.15) {
  trajDots.visible = trajHead.visible = true; trajDots.material.color.setHex(col); trajHead.material.color.setHex(col);
  const ph = performance.now() / 600 % 1, pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + h * 4 * t * (1 - t), z0 + (z1 - z0) * t];
  for (let i = 0; i < TRAJ_N; i++) { const t = Math.min(0.94, (i + ph) / TRAJ_N), [x, y, z] = pt(t), s = 0.7 + 0.5 * t;
    _m4.compose(_v3.set(x, y, z), _q.identity(), new THREE.Vector3(s, s, s)); trajDots.setMatrixAt(i, _m4); }
  trajDots.instanceMatrix.needsUpdate = true;
  const [ax, ay, az] = pt(0.96), [bx, by, bz] = pt(1); trajHead.position.set(bx, by, bz);
  _v3.set(bx - ax, by - ay, bz - az).normalize(); trajHead.quaternion.setFromUnitVectors(_up, _v3);
}
function updateTraj() {
  const c = ctrl, own = c && ball.owner === c && state === 'play';
  trajDots.visible = trajHead.visible = false;
  if (!own || c.strikeT > 0) return;
  const lg = input.gesture, st = (id) => lg && lg.btn === id ? lg.g : null;
  const dir = Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : { x: Math.cos(c.face), z: Math.sin(c.face) };
  if (passHeld || longHeld) {
    const g = passHeld ? st('b-pass') : st('b-long');
    let lofted = passHeld ? (g === 'up' || g === 'dup' || (!g && passPow >= 0.42)) : g === 'up';
    let col = longHeld ? 0x9dff6a : lofted ? 0x7fd8ff : g === 'down' ? 0xffa64d : 0xffffff;
    let d = dir; if (passHeld && g === 'ddown') d = { x: -Math.cos(c.face), z: -Math.sin(c.face) };
    const t = bestReceiver(c, g === 'dup' ? null : d, lofted);
    let tx, tz;
    if (t) { tx = t.x + t.vx * 0.6; tz = t.z + t.vz * 0.6; if (longHeld) { const L = Math.hypot(d.x, d.z) || 1; tx += d.x / L * 6; tz += d.z / L * 6; } }
    else { const L = Math.hypot(d.x, d.z) || 1, R0 = lofted ? 22 : 14; tx = c.x + d.x / L * R0; tz = c.z + d.z / L * R0; }
    const dist = Math.hypot(tx - ball.x, tz - ball.z);
    drawTraj(ball.x, ball.z, tx, tz, lofted ? Math.min(6, 1.2 + dist * 0.12) : 0, col);
  } else if (shootHeld && setPiece !== 'throw') {
    const g = st('b-shoot'), a = shotAim(c, input.z), gx = a.gx - Math.sign(a.gx) * 0.3, cz = clamp(a.z, -GOAL_W - 1, GOAL_W + 1);
    const chip = g === 'up', low = g === 'down';
    drawTraj(ball.x, ball.z, gx, cz, chip ? 3.2 : 0, shootPow > 0.95 ? 0xff4b4b : 0xffd23c, 0.15, chip ? 1.8 : low ? 0.2 : 0.4 + shootPow * 1.6);
  }
}
const restartPath=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(21*3),3)),new THREE.LineDashedMaterial({color:0xd5ff5f,dashSize:0.6,gapSize:0.4,transparent:true,opacity:0.85,depthTest:false}));
const receiverRing=new THREE.Mesh(new THREE.RingGeometry(0.65,0.78,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd5ff5f,side:THREE.DoubleSide,transparent:true,opacity:0.7}));
scene.add(restartPath,receiverRing);restartPath.visible=receiverRing.visible=false;
function drawRestart() {
  const visible=!!restart&&state==='freeze';
  $('restart-panel').classList.toggle('hide',!visible);
  restartPath.visible=receiverRing.visible=visible&&restart.placed&&restart.phase!=='formation'&&restart.team===0&&!autoplay;
  if(!visible)return;
  const ctx=restart;
  $('restart-label').textContent=ctx.rules.label;
  $('restart-help').textContent=ctx.phase==='stoppage'?'Juego detenido':ctx.phase==='formation'?'Recolocando los equipos…':ctx.team!==0||autoplay?'Saca el rival':ctx.phase==='setup'?'Preparando el saque…':ctx.phase==='windup'?'Lanzando…':ctx.kind==='throw'?'PASE corto · TIRO / CENTRO largo':'Elige dirección · PASE o TIRO';
  $('restart-receiver').textContent=ctx.selection?ctx.selection.name:'';
  $('restart-next').classList.toggle('hide',ctx.team!==0||!ctx.placed||ctx.phase==='formation'||ctx.phase==='windup');
  if(!restartPath.visible)return;
  const p=ctx.taker,side=Math.sign(ctx.spot.z)||1;
  const from={x:p.x,y:ctx.kind==='throw'?2.05:0.2,z:ctx.kind==='throw'?side*(HW-0.08):p.z};
  const to=ctx.selection?{x:ctx.selection.x,z:ctx.selection.z}:{x:p.x+Math.cos(p.face)*12,z:p.z+Math.sin(p.face)*12};
  const trajectory=ctx.kind==='throw'?throwTrajectory(from,to,ctx.pending?.action==='long'):null;
  const positions=restartPath.geometry.attributes.position;
  for(let i=0;i<21;i++) {
    const w=i/20,t=trajectory?trajectory.time*w:0;
    positions.setXYZ(i,trajectory?from.x+trajectory.vx*t:from.x+(to.x-from.x)*w,trajectory?Math.max(0.2,from.y+trajectory.vy*t-4.9*t*t):0.2,trajectory?from.z+trajectory.vz*t:from.z+(to.z-from.z)*w);
  }
  positions.needsUpdate=true;restartPath.geometry.computeBoundingSphere();restartPath.computeLineDistances();
  receiverRing.position.set(trajectory?trajectory.x:to.x,0.04,trajectory?trajectory.z:to.z);
}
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
// Estado del balón. owner = quien lo controla; lastTouch = último que lo tocó; lastP = último que lo golpeó;
// target = receptor previsto; shooter = autor del tiro; offsideSet = compañeros en fuera de juego al golpearlo;
// restartOrigin = reinicio del que viene (para doble toque y gol directo no válido).
const ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: 0, lastP: null, lastTouch: null, shooter: null, offside: null, offsideSet: null, target: null, noPick: null, noPickT: 0 };

// ---------- Estado de partido ----------
let diff = DIFFS[1], state = 'menu', score = [0, 0], clock = 0, freeze = 0, ctrl = null, celebrate = 0;
let saveCount = 0, passCount = 0, kickoffLock = -1, half = 1, setPiece = null, celebrant = null, replayDone = false, lastTurnover = -99, talkT = 2, lastZone = '';
let restartAct = null, restart = null;
let stats = { poss: [0, 0], shots: [0, 0], goals: [] };   // función a ejecutar cuando termina la congelación
let shake = 0, hitStop = 0, shotCam = null;
let replayAngle = 0, boxZoom = 0;   // repetición: 0 = lateral, 1 = detrás de la portería (cámara lenta) · zoom cercano al encarar en el área
// Registro de eventos del partido (contactos, robos, faltas, paradas): lo usan las estadísticas y las pruebas
const events = [];
function logEvent(type, data = {}) { const e = { type, t: +clock.toFixed(2), ...data }; events.push(e); if (events.length > 600) events.shift(); if (tut) tutEvent(e); }
// ---------- Tutorial ----------
var tut = null;   // { i, moved, done } (var: logEvent puede llamarse antes de esta línea al cargar)
function tutShow() {
  const st = TUT_STEPS[tut.i];
  $('tut-n').textContent = `Paso ${tut.i + 1} de ${TUT_STEPS.length}`; $('tut-t').textContent = st.t; $('tut-d').textContent = st.d;
  $('tut').classList.remove('hide', 'ok');
  document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl')); const el = $(st.el); if (el) el.classList.add('tut-hl');
}
function tutNext() {
  if (!tut || tut.done) return; tut.done = true; tut.wait = 0.9; $('tut').classList.add('ok'); Sound.kick(0.2); buzz(30);
}
function tutEvent(e) { const st = TUT_STEPS[tut.i]; if (st && st.ok && !tut.done && st.ok(e)) tutNext(); }
function tutTick(dt) {
  if (!tut) return;
  if (state === 'end' || !document.body.classList.contains('playing')) { tutEnd(false); return; }
  if (tut.done) { tut.wait -= dt; if (tut.wait <= 0) { tut.i++; tut.done = false; tut.moved = 0; if (tut.i >= TUT_STEPS.length) tutEnd(true); else tutShow(); } return; }
  const st = TUT_STEPS[tut.i]; if (st && st.move && (state === 'play' || state === 'freeze') && Math.hypot(input.x, input.z) > 0.5) { tut.moved += dt; if (tut.moved > 1.2) tutNext(); }
}
function tutEnd(completed) {
  tut = null; $('tut').classList.add('hide'); document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl'));
  if (!completed) return;
  let first = false; try { first = !localStorage.getItem('gl_tut_done'); writeProgress('gl_tut_done', '1'); } catch (_) {}
  if (first) { My.addCoins(TUT_REWARD); flash('¡TUTORIAL COMPLETADO! +' + TUT_REWARD + ' MONEDAS', 2600); } else flash('¡TUTORIAL COMPLETADO!', 2000);
  Sound.roar(); Ach.check({ tutorial: true });
}
function startTutorial() { mode = 'quick'; diff = DIFFS[0]; startMatch(); tut = { i: 0, moved: 0, done: false }; tutShow(); }

// ---------- Entrada ----------
let shootHeld = false, shootPow = 0, passHeld = false, passPow = 0, firstTime = null, longHeld = false, passStyle = null;
// ---------- Online: dos personas en el mismo partido ----------
// El anfitrión simula todo. Su jugador usa las variables de siempre (ranura 0); el del invitado (equipo 1) tiene su
// propia ranura 1 con su controlado, su joystick y sus pulsaciones. withSlot(1, fn) cambia las variables a la ranura 1
// mientras corre fn: así el mismo código de controles sirve para los dos sin duplicarlo.
let online = null;            // { role: 'host' | 'guest', net, ... } mientras hay partido online
let curSlot = 0;
const slots = [null, null];
const onlineHost = () => !!(online && online.role === 'host' && online.live);
const onlineGuest = () => !!(online && online.role === 'guest' && online.live);
const humanTeam = t => t === 0 ? !autoplay && !idleAI : onlineHost();
const IN_KEYS = ['x', 'z', 'sprint', 'press', 'jockey', 'sprintBtn', 'gesture'];
function newSlot() { return { ctrl: null, shootHeld: false, shootPow: 0, passHeld: false, passPow: 0, firstTime: null, longHeld: false, passStyle: null, switchLock: 0, input: { x: 0, z: 0, sprint: false, press: false, jockey: false, sprintBtn: false, gesture: null } }; }
function saveSlot() {
  const o = slots[curSlot] || (slots[curSlot] = newSlot());
  Object.assign(o, { ctrl, shootHeld, shootPow, passHeld, passPow, firstTime, longHeld, passStyle, switchLock });
  for (const k of IN_KEYS) o.input[k] = input[k];
}
function loadSlot(t) {
  const o = slots[t] || (slots[t] = newSlot());
  ({ ctrl, shootHeld, shootPow, passHeld, passPow, firstTime, longHeld, passStyle, switchLock } = o);
  for (const k of IN_KEYS) input[k] = o.input[k];
  curSlot = t;
}
function withSlot(t, fn) {
  if (t === curSlot || (t === 1 && !onlineHost())) return fn();
  const prev = curSlot; saveSlot(); loadSlot(t);
  try { return fn(); } finally { saveSlot(); loadSlot(prev); }
}
// ranura de un jugador: la 1 sólo para el equipo del invitado en un partido online
const slotOf = p => (p && p.team === 1 && onlineHost()) ? 1 : 0;
const ctrlOf = t => t === curSlot ? ctrl : (slots[t] ? slots[t].ctrl : null);
const isCtrl = p => !!p && (p === ctrl || (onlineHost() && slots[1 - curSlot] && slots[1 - curSlot].ctrl === p));
// el equipo t pasa a controlar a p (si lo maneja una persona)
function setCtrl(p) { if (!p || !humanTeam(p.team)) return; if (p.team === curSlot) ctrl = p; else if (onlineHost()) (slots[p.team] || (slots[p.team] = newSlot())).ctrl = p; }
// lectura del joystick: en la ranura del invitado los valores ya llegan por la red; con la cámara Pro (o la del invitado,
// girada) el joystick va relativo a la pantalla
function readIn() {
  if (curSlot === 1) return;
  readInput();
  if (camRel && (input.x || input.z)) { const x = input.x, z = input.z; input.x = x * camRel.rx + z * camRel.fx; input.z = x * camRel.rz + z * camRel.fz; }
}
let camRel = null;   // { rx, rz, fx, fz }: ejes de la pantalla en el campo (derecha y "abajo")
const SHOT_STYLE = { up: 'chip', down: 'low', side: 'finesse', dup: 'power', ddown: 'trivela' };
// SPRINT arrastrado: regate especial según la dirección
const SPRINT_MOVE = { up: 'rainbow', down: 'fake', side: 'roulette', dup: 'elastico', ddown: 'nutmeg' };
// teclado, joystick y botones táctiles viven en input.js; aquí sólo se reciben las acciones
setupControls({ action, cancel:cancelControl, pause: () => pauseGame(), active: () => state === 'play' || state === 'freeze', touch: () => Sound.init() });

function cancelControl(id){if(id==='b-pass'){passHeld=false;passPow=0;}if(id==='b-shoot'){shootHeld=false;shootPow=0;passHeld=false;passPow=0;}if(id==='b-long'){longHeld=false;input.press=false;}if(id==='b-cross')input.jockey=false;if(id==='b-sprint')input.sprintBtn=false;firstTime=null;}

// style (gesto al soltar el botón o tecla modificadora): 'up' | 'down' | 'side' | null
//  TIRO: arriba = vaselina, abajo = raso, lado = con rosca · PASE: arriba = bombeado, abajo = raso fuerte · AL HUECO: arriba = bombeado
//  skill: style = dirección del gesto {x, z} (deslizar por el campo)
function action(kind, on, style = null) {
  // justo tras marcar: cada botón es una celebración (para tu goleador)
  if (state === 'goal' && on !== false && CELE_BTN[kind] != null && celebrant && humanTeam(celebrant.team) && (onlineGuest() ? false : celebrant.team === curSlot)) { celebrant.celeType = CELE_BTN[kind]; return; }
  if (onlineGuest()) { if (state === 'play' || state === 'freeze') guestAction(kind, on, style); return; }
  if (!ctrl || (state !== 'play' && state !== 'freeze')) return;
  if (kind === 'switch') { if (!restart && ball.owner !== ctrl) switchPlayer(); return; }   // mando: L1/LB
  if (restart && state==='freeze') { restartInput(kind,on); return; }
  const attacking = ball.owner === ctrl;
  if(kind==='shootDown'&&!attacking&&!ball.owner&&ball.target!==ctrl&&ball.y>1.35&&Math.hypot(ball.x-ctrl.x,ball.z-ctrl.z)<5) {ctrl.wantHeader=0.7;return;}
  // Primer toque: si el balón viene hacia el jugador controlado (pase de un compañero), pulsar PASE o AL HUECO lo
  // deja preparado y sale al controlar, sin pararse (pared, combinaciones rápidas). Dirección: el stick al controlar.
  // también balones sueltos (rechaces, despejes, centros del rival) que pasan cerca del jugador en el próximo segundo y medio
  const nearPath = (() => { if (ball.owner || !ctrl) return false; const v2 = ball.vx * ball.vx + ball.vz * ball.vz; if (v2 < 9) return false;
    const t = ((ctrl.x - ball.x) * ball.vx + (ctrl.z - ball.z) * ball.vz) / v2; if (t < 0 || t > 1.5) return false;
    return Math.hypot(ball.x + ball.vx * t - ctrl.x, ball.z + ball.vz * t - ctrl.z) < 2.4; })();
  const passIn = !ball.owner && ball.target === ctrl && ball.last === ctrl.team, incoming = passIn || nearPath;
  if (incoming && (kind === 'passDown' || (kind === 'long' && on))) { readIn(); firstTime = { p: ctrl, loose: !passIn, kind: kind === 'long' ? 'through' : 'pass', t: 1.6, dir: Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : null }; return; }
  if (incoming && kind === 'shootDown') { firstTime = { p: ctrl, loose: !passIn, kind: 'shot', t: 1.6, held: 0 }; if(ball.y>1.65)ctrl.wantHeader=.7; return; }   // remate de primeras (antes: entrada a un balón de un compañero)
  if (kind === 'shootUp' && firstTime && firstTime.kind === 'shot') { firstTime.pow = Math.max(0.3, Math.min(1, 0.3 + firstTime.held * 1.25)); return; }
  if (kind === 'passUp' && firstTime) return;
  if (kind === 'passDown') {
    // toque = pase corto; mantener = pase largo (más lejos cuanto más tiempo)
    if (attacking) { passHeld = true; passPow = 0; }
    else if (!ball.owner || ball.owner.team === 1) switchPlayer();
  } else if (kind === 'passUp') {
    if (passHeld && ball.owner === ctrl && (state === 'play' || freeze < 0.6)) {
      const c = ctrl, pw = passPow;
      if (style === 'up') strike(c, 'pass', () => doPass(c, inputDir(c), true, Math.max(0.3, pw)));          // bombeado (corto o largo según la carga)
      else if (style === 'down') strike(c, 'pass', () => { passStyle = 'driven'; doPass(c, inputDir(c), false); passStyle = null; });   // raso y fuerte
      else if (style === 'side') strike(c, 'pass', () => doWall(c, inputDir(c)));                                // pared: la devuelve de primeras
      else if (style === 'dup') strike(c, 'pass', () => doSwitch(c));                                               // cambio de juego al otro costado
      else if (style === 'ddown') doHeel(c);                                               // de tacón, al de atrás (sin armado: es un toque)
      else if (pw < 0.42) strike(c, 'pass', () => doPass(c, inputDir(c), false)); else strike(c, 'pass', () => doPass(c, inputDir(c), true, pw));
    }
    passHeld = false; passPow = 0;
  } else if (kind === 'long') {
    // al hueco sale al SOLTAR (así el gesto decide si va raso o bombeado)
    if (on && attacking) longHeld = true;
    else if (!on && longHeld) { longHeld = false; if (ball.owner === ctrl && (state === 'play' || freeze < 0.6)) { const c = ctrl, sd = style === 'down', su = style === 'up'; strike(c, 'pass', () => { if (sd) passStyle = 'driven'; doThrough(c, inputDir(c), null, su); passStyle = null; }); } }
    else { longHeld = false; input.press = !!on && !attacking; }
  } else if (kind === 'cross') {
    if (on && attacking && (state === 'play' || freeze < 0.6)) { const c = ctrl; strike(c, 'pass', () => doPass(c, inputDir(c), true, 0.65)); }
    else input.jockey = !!on && !attacking;
  } else if (kind === 'skill') {
    if (attacking && state === 'play') {
      if (style && style.move) startSkill(ctrl, Math.hypot(style.x, style.z) > 0.1 ? style : null, SPRINT_MOVE[style.move]);
      else startSkill(ctrl, style && typeof style === 'object' ? style : null);
    }
  } else if (kind === 'shootDown') {
    if (attacking && setPiece === 'throw') { passHeld = true; passPow = 0; }
    else if (attacking) { shootHeld = true; shootPow = 0; }
    else if (state === 'play' && !startTackle(ctrl)) ctrl.tackleQueued = 0.3;   // pulsado durante un tropiezo o al levantarse: entra al recuperarse
  } else if (kind === 'shootUp') {
    if (shootHeld && ball.owner === ctrl && ctrl.holdBall) { const c = ctrl; strike(c, 'shot', () => gkLong(c, inputDir(c)), true); logEvent('gk_punt', { by: c.name, human: 1 }); }   // portero: despeje largo de volea
    else if (shootHeld && ball.owner === ctrl) { const c = ctrl, pw = Math.max(0.15, shootPow), az = input.z, ks = SHOT_STYLE[style] || 'normal'; strike(c, 'shot', () => doShot(c, pw, az, ks)); }
    else if (passHeld && ball.owner === ctrl) action('passUp');
    shootHeld = false; shootPow = 0;
  }
}
// Entrada: 'poke' (de pie, corta) o 'slide' (plancha, comprometida: no puede cambiar de dirección).
// Se gira hacia el balón como mucho 70º antes de meter el pie; el resultado lo decide tackles() por contacto.
function startTackle(p, kind) {
  if (p.tackleT > 0 || p.recoverT > 0 || p.stun > 0) return false;
  const sp = Math.hypot(p.vx, p.vz);
  // a quien maneja la persona: plancha si va esprintando o si el balón está fuera del alcance del pie (1,5-3,4 m),
  // así ENTRADA a media distancia es tirarse al suelo a por el balón; pegado al rival, entrada de pie
  const db = Math.hypot(ball.x - p.x, ball.z - p.z);
  kind = kind || ((sp > 5.5 && (p !== ctrl || input.sprint)) || (p === ctrl && db > 1.5 && db < 3.4) ? 'slide' : 'poke');
  const lead = kind === 'slide' ? clamp(db / 8, 0.12, 0.4) : 0.12;      // la plancha apunta adonde estará el balón
  const tx = ball.x + ball.vx * lead, tz = ball.z + ball.vz * lead;
  let face = p.face;
  if (Math.hypot(tx - p.x, tz - p.z) < 7) { const da = Math.atan2(Math.sin(Math.atan2(tz - p.z, tx - p.x) - face), Math.cos(Math.atan2(tz - p.z, tx - p.x) - face)); face += clamp(da, -1.2, 1.2); }
  else if (p === ctrl && Math.hypot(input.x, input.z) > 0.2) face = Math.atan2(input.z, input.x);
  p.face = face; p.tackleKind = kind; p.tackleEl = 0; p.tackleDone = false; p.tackleT = TACKLE[kind].dur; p.tackleSpeed = sp;
  if (kind === 'slide') { p.slideV = Math.max(7, sp + 1); p.slideT = 0.6; }
  else { p.pokeT = 0.3; p.vx *= 0.45; p.vz *= 0.45; }
  logEvent('tackle_start', { by: p.name, team: p.team, kind });
  return true;
}
// Movimiento durante la entrada: la plancha desliza en línea recta y frena; la de pie casi para al jugador
function tackleMove(p, dt) {
  if (p.tackleKind === 'slide') {
    const k = clamp(p.tackleEl / 0.6, 0, 1), v = p.slideV * Math.pow(1 - k, 0.7);
    p.vx = Math.cos(p.face) * v; p.vz = Math.sin(p.face) * v;
  } else { p.vx *= Math.exp(-dt * 8); p.vz *= Math.exp(-dt * 8); }
}
// Regate: éxito según REG (regate). Si sale bien, se va del rival y no le pueden robar durante el amago.
// Regates según hacia dónde empujas el stick respecto a donde mira el jugador:
// sin dirección = bicicleta (amago), a un lado = croqueta, hacia atrás = cola de vaca (giro), hacia delante = autopase
const SKILL_NAME = { step: 'BICICLETA', croq: 'CROQUETA', drag: 'COLA DE VACA', knock: 'AUTOPASE', roulette: 'RULETA', elastico: 'ELÁSTICA', rainbow: 'SOMBRERO', nutmeg: 'CAÑO', fake: 'AMAGO DE TIRO' };
const SKILL_DUR = { roulette: 0.62, elastico: 0.42, rainbow: 0.55, nutmeg: 0.45, fake: 0.5 };
// Regates de SPRINT arrastrado: cada uno sirve en su situación (sombrero y caño, con el rival delante y cerca;
// amago de tiro, cerca del área; ruleta y elástica, para salir hacia un lado). Fuera de su situación salen peor.
function skillFit(type, p, o, od) {
  if (!o) return 0;
  const fx = Math.cos(p.face), fz = Math.sin(p.face), front = ((o.x - p.x) * fx + (o.z - p.z) * fz) / (od || 1);
  const goalD = Math.hypot(dirOf(p.team) * HL - p.x, p.z);
  if (type === 'rainbow') return front > 0.6 && od < 3.2 ? 0.5 : -0.35;
  if (type === 'nutmeg') return front > 0.7 && od < 2.6 ? 0.5 : -0.45;
  if (type === 'fake') return goalD < 34 ? 0.45 : -0.2;
  if (type === 'roulette') return od < 2.8 ? 0.4 : -0.1;
  if (type === 'elastico') return st(p, 'dri') >= 80 ? 0.45 : 0.1;
  return 0;
}
// ¿Le sale el regate? (sin azar: calidad, distancia e inercia del rival — un rival lanzado se come el amago)
// Como en el fútbol real: el amago gana al defensor que se lanza (viene hacia ti con inercia), no al que espera de cara
// a la distancia justa. Pegado (< 1,2 m) no hay sitio; lejos (> 4,5 m) el defensor no se ha comprometido y no compra nada.
function skillQuality(p, o, od) {
  if (!o) return 0.5;
  const oppDef = o.role !== 'GK' ? st(o, 'def') : 55;
  const rush = Math.max(0, -((o.vx * (o.x - p.x) + o.vz * (o.z - p.z)) / (od || 1)));
  const dist = od < 1.2 ? -0.4 : od < 3.2 ? 0.25 : od < 4.5 ? 0 : -0.5;
  const patient = rush < 1.5 ? -0.25 : 0;                               // defensor parado de cara (contener): difícil
  return (st(p, 'dri') - oppDef) / 30 + dist + Math.min(rush, 6) * 0.08 + patient - (p.sta < 0.3 ? 0.3 : 0) + (o.balanceT > 0 ? 0.3 : 0) - 0.45;   // ya desequilibrado: fácil
}
function skillWins(p, o, od) { return skillQuality(p, o, od) > 0; }
function startSkill(p, gesture = null, forced = null) {
  if (p.skillT > 0 || p.skillCd > 0 || ball.owner !== p || p.holdBall || p.holdThrow) return;
  const dri = st(p, 'dri'), fx = Math.cos(p.face), fz = Math.sin(p.face), [o, od] = nearestOpp(p);
  let dx = 0, dz = 0;
  if (gesture) { dx = gesture.x; dz = gesture.z; }
  else if (p === ctrl) { readIn(); dx = input.x; dz = input.z; }   // stick de este mismo instante
  else if (o) {                                   // la IA elige el regate según dónde está el rival
    const ox = o.x - p.x, oz = o.z - p.z, of = (ox * fx + oz * fz) / (od || 1), ol = (oz * fx - ox * fz) / (od || 1);
    const goalFwd = dirOf(p.team) * fx;
    if (of > 0.5 && od < 2.2) { const sd = -Math.sign(ol) || 1; dx = -fz * sd; dz = fx * sd; if (Math.random() < 0.3) dx = dz = 0; }
    else if (goalFwd < -0.3 && Math.random() < 0.6) { dx = -fx; dz = -fz; }
    else if (of < 0.3) { dx = fx; dz = fz; }
  }
  if (!forced && p !== ctrl && o && st(p, 'dri') >= 78 && Math.random() < 0.35) {   // los buenos regateadores de la IA también usan los especiales
    const c = ['roulette', 'elastico', 'rainbow', 'nutmeg', 'fake'].filter(t => skillFit(t, p, o, od) > 0);
    if (c.length) forced = c[Math.floor(Math.random() * c.length)];
  }
  const m = Math.hypot(dx, dz), fwd = m > 0.3 ? (dx * fx + dz * fz) / m : 0, lat = m > 0.3 ? (dz * fx - dx * fz) / m : 0;
  const type = forced || (m < 0.3 ? 'step' : fwd > 0.6 ? 'knock' : fwd < -0.45 ? 'drag' : 'croq');
  // sin lado en el gesto: lejos del rival
  const oLat = o ? Math.sign(((o.z - p.z) * fx - (o.x - p.x) * fz)) : 0;
  const side = Math.sign(lat) || (oLat ? -oLat : (Math.random() < 0.5 ? -1 : 1));
  const oppDef = o && o.role !== 'GK' ? st(o, 'def') : 55;
  // sin azar: sale si el regateador supera al defensor en calidad, distancia e inercia (un rival que llega
  // lanzado hacia él se come el amago; uno parado y cerca, no)
  const fit = forced ? skillFit(type, p, o, od) + 0.1 : 0;   // regate especial elegido a propósito: algo más de margen
  const sq = skillQuality(p, o, od) + fit, ok = sq > 0 || (!o && !!forced);
  p.skillT = SKILL_DUR[type] || 0.5; p.skillDur = p.skillT; p.skillCd = 0.8; p.skillDir = side; p.skillType = type; p.skillOk = ok;
  if (ok && p.info && p.info.super) FX.sparkle(p.x, 0.4, p.z, 10);
  logEvent('skill', { by: p.name, team: p.team, move: type, ok, q: +sq.toFixed(2), od: o ? +od.toFixed(1) : null, dri: st(p, 'dri'), def: o ? st(o, 'def') : null });
  const px = -fz * side, pz = fx * side, q = ok ? 1 : 0.55;              // perpendicular hacia el lado elegido
  if (type === 'step') p.skillV = { x: fx * 1.5 + px * 2.5 * q, z: fz * 1.5 + pz * 2.5 * q };
  else if (type === 'croq') p.skillV = { x: fx * 2 + px * 6 * q, z: fz * 2 + pz * 6 * q };
  else if (type === 'drag') { p.skillV = { x: -fx * 3.2 + px * 1.2, z: -fz * 3.2 + pz * 1.2 }; p.skillT = 0.55; }
  else if (type === 'roulette') p.skillV = { x: fx * 2.6 + px * 4.6 * q, z: fz * 2.6 + pz * 4.6 * q };       // giro de 360º pisándola, sale de lado
  else if (type === 'elastico') p.skillV = { x: fx * 3 + px * 6.5 * q, z: fz * 3 + pz * 6.5 * q };         // amaga fuera y sale rápido hacia dentro
  else if (type === 'fake') p.skillV = { x: fx * 0.6 + px * 3.2 * q, z: fz * 0.6 + pz * 3.2 * q };         // arma el tiro, frena y recorta
  else if (type === 'rainbow' || type === 'nutmeg') {
    // sombrero: el balón por encima del rival · caño: raso entre sus piernas. Suelta el balón y lo rodea corriendo.
    const lift = type === 'rainbow', v = lift ? 7.4 : 8.6;
    p.skillV = { x: fx * 7.5 + px * (lift ? 0 : 2.4), z: fz * 7.5 + pz * (lift ? 0 : 2.4) };
    ball.vx = fx * v; ball.vz = fz * v; ball.vy = lift ? 5.4 : 0; ball.last = p.team; ball.lastP = p; ball.lastTouch = p;
    p.touchT = lift ? 0.85 : 0.55;
    if (ok && o && od < 3.5) { ball.noPick = o; ball.noPickT = lift ? 0.9 : 0.5; } else { ball.noPick = null; ball.noPickT = 0; }
    p.immune = 0; kickoffLock = -1;
  }
  else {                                                                // autopase: suelta el balón por delante y arranca
    // es un toque largo que sigue siendo suyo: un rival puede cruzarse mientras el balón va lejos del pie;
    // mal hecho, el balón se va más largo y está más tiempo expuesto
    const v = (ok ? 9.2 : 11) + (dri - 70) * 0.03;
    p.skillV = { x: fx * 9, z: fz * 9 };
    ball.vx = fx * v; ball.vz = fz * v; ball.vy = 0.6; ball.last = p.team; ball.lastP = p; ball.lastTouch = p;
    p.touchT = ok ? 0.5 : 0.72; ball.noPick = null; ball.noPickT = 0;
    if (!ok) logEvent('heavy', { who: p.name, team: p.team, speed: +v.toFixed(1), knock: 1 });
    p.immune = 0; kickoffLock = -1;
  }
  if (ok) {
    p.immune = Math.max(p.immune, type === 'knock' || type === 'rainbow' || type === 'nutmeg' ? 0 : 0.25);
    if (type === 'fake' && o && od < 5 && o.role !== 'GK') { const L = Math.hypot(p.x - o.x, p.z - o.z) || 1; o.vx = (p.x - o.x) / L * 4; o.vz = (p.z - o.z) / L * 4; o.balanceT = Math.max(o.balanceT || 0, 0.45); o.blockT = 0.4; }
    if (o && od < 3.5 && o.role !== 'GK') {                             // el rival se come el amago: su inercia se va al lado contrario
      // nadie se cae (antes la IA quedaba "derribada" 0,3-0,6 s con cada amago): pierde el equilibrio un momento y
      // tiene que frenar y girar; cuanto mejor el regate frente a su defensa, más tarda en rehacerse
      const k = clamp(0.35 + skillQuality(p, o, od) * 0.3, 0.3, 0.55);   // (con el balón ya no pegado al pie, un amago bueno tiene que dar ventaja real)
      o.vx = -px * 3.5 + o.vx * 0.3; o.vz = -pz * 3.5 + o.vz * 0.3; o.balanceT = Math.max(o.balanceT || 0, k);
    }
    if (dri >= 80 || Math.random() < 0.45) Sound.say('skill', 1);   // sin texto en pantalla: se ve en la animación
    if (Sound.ooh && dri >= 85 && Math.random() < 0.35) Sound.ooh();
  } else { p.immune = 0; p.balanceT = Math.max(p.balanceT || 0, 0.25); if (!['knock', 'rainbow', 'nutmeg'].includes(type)) { p.skillV.x *= 0.5; p.skillV.z *= 0.5; } }   // amago leído: el que regatea queda a contrapié
}
function inputDir(p) {
  // stick leído en el momento del botón: si se movía en el mismo fotograma que el botón, antes se usaba la dirección
  // del fotograma anterior (pase al compañero equivocado y la asistencia de recepción se anulaba al instante)
  readIn();
  if(p.strikeAim)return p.strikeAim;
  if (Math.hypot(input.x, input.z) > 0.25) return { x: input.x, z: input.z };
  return { x: Math.cos(p.face), z: Math.sin(p.face) };
}

// ---------- Acciones con balón ----------
function kick(p, vx, vy, vz, power) {
  const sourceKind=setPiece;
  if(!p.holdBall&&!p.holdThrow){const dx=ball.x-p.x,dz=ball.z-p.z,sc=p.g.scale.x;p.strikeContact={x:(dx*Math.cos(p.face)+dz*Math.sin(p.face))/sc,z:(-dx*Math.sin(p.face)+dz*Math.cos(p.face))/sc,y:ball.y/sc};}

  ball.restartOrigin=sourceKind ? {kind:sourceKind,taker:p,team:p.team} : null;
  ball.delivery='foot';ball.aerialIntent=null; restart=null;
  // fuera de juego: se fija en el momento del golpeo (salvo banda, córner y saque de puerta)
  ball.offsideSet = offsideExempt(sourceKind) ? null : teams[p.team].filter(t => t !== p && offsideMark(p, t));
  if (ball.offsideSet && !ball.offsideSet.length) ball.offsideSet = null;
  ball.owner = null; ball.curl = 0; ball.vx = vx; ball.vy = vy; ball.vz = vz; ball.last = p.team; ball.lastP = p; ball.lastTouch = p; ball.shooter = null; ball.offside = null; setPiece = null;
  kickoffLock = -1; p.immune = 0; p.kickStyle = null;
  if (window.__kickTrace) logEvent('kick', { by: p.name, role: p.role, team: p.team, v: +Math.hypot(vx, vz).toFixed(1), vy: +vy.toFixed(1), from: (new Error().stack.split('\n')[2] || '').trim().split(' ')[1] });
  ball.noPick = p; ball.noPickT = 0.3; ball.target = null; ball.shot = false; ball.flightFrom = { x: p.x, team: p.team };
  if (p.holdThrow) { p.holdThrow = false; p.throwT = 0.45; }
  else if (p.holdBall) { p.holdBall = false; if (power >= 0.6 && vy > 3) p.kickT = KICK_FOLLOW; else p.gkThrowT = 0.5; }   // largo: de volea; corto: con la mano
  // las animaciones empiezan en el contacto del pie: el armado previo se ve mientras se carga (p.windup)
  else if (power < 0.5) p.passT = PASS_FOLLOW; else p.kickT = KICK_FOLLOW;
  p.windup = 0;
  Sound.kick(p.throwT > 0.3 || p.gkThrowT > 0.3 ? 0.15 : power);
  if (!(p.throwT > 0.3 || p.gkThrowT > 0.3) && ball.y < 0.6) { const sp = Math.hypot(vx, vz) || 1; FX.kickBurst(ball.x, ball.z, vx / sp, vz / sp, power); }
  if (state === 'freeze') { state = 'play'; freeze = 0; }
}
// Golpeo con armado: la pierna va atrás y viene al balón ANTES de que salga (antes el balón salía al instante y sólo se
// veía el final del gesto, 0,2 s: con un toque rápido parecía que nadie chutaba). Sólo con el balón en los pies y en juego;
// a balón parado, de primeras, de cabeza o con las manos sigue siendo inmediato. Si le quitan el balón mientras arma, no sale.
function strike(p, kind, fn, hands = false, aim = null) {
  if (ball.owner !== p || (p.holdBall && !hands) || p.holdThrow || setPiece || state !== 'play' || window.__noStrike) { fn(); return; }
  if (p.strikeT > 0) return;
  const dir=aim||(kind==='shot'?{x:dirOf(p.team)*HL-p.x,z:-p.z}:p===ctrl?inputDir(p):{x:Math.cos(p.face),z:Math.sin(p.face)});
  p.strikeAim={x:dir.x,z:dir.z};p.strikeFacing=Math.atan2(dir.z,dir.x);
  p.strikeT=p.strikeDur=strikeDuration(kind,Math.hypot(p.vx,p.vz),angleDelta(p.face,p.strikeFacing),p.windup||0);
  p.kickingFoot=(-Math.sin(p.face)*(ball.x-p.x)+Math.cos(p.face)*(ball.z-p.z))<-.04?0:1;
  p.strikeKind=kind;p.strikeFn=fn;p.strikeW0=p.windup||0;p.strikeRecover=0;p.touchT=0;p.kickT=p.passT=0;
  logEvent('strike_prepare',{by:p.name,team:p.team,kind,duration:+p.strikeDur.toFixed(3)});
}
function strikeTick(p, dt) {
  if (!(p.strikeT > 0)) return false;
  if (ball.owner !== p || state !== 'play' || p.stun > 0 || p.tackleT > 0) { p.strikeT = 0; p.strikeFn = null; p.swingK = 0;p.strikeAim=null;p.strikeFacing=null; return false; }
  p.strikeT -= dt; p.swingK = 1 - Math.max(0, p.strikeT) / p.strikeDur;
  strikeMotion(p,dt); // adjustment step, plant and orient before contact
  if(p.strikeT<=0&&!p.holdBall&&Math.hypot(ball.x-p.x,ball.z-p.z)>1.25){p.strikeFn=null;p.strikeAim=null;p.strikeFacing=null;p.swingK=0;ball.owner=null;ball.noPick=p;ball.noPickT=.15;logEvent('strike_cancel',{by:p.name,reason:'ball_out_of_reach'});return true;}
  if (p.strikeT <= 0) { const f = p.strikeFn; p.strikeFn = null; p.strikeT = 0; p.swingK = 0; if (f) withSlot(slotOf(p), f);p.strikeAim=null;p.strikeRecover=p.strikeKind==='shot'?.12:.045; }
  return true;
}
function bestReceiver(p, dir, lofted, want = 0) {
  let best = null, bs = -1e9;
  for (const t of teams[p.team]) {
    if (t === p) continue;
    const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 4 || d > (lofted ? (want ? 22 + want * 45 : 60) : 42)) continue;
    if (t.role === 'GK' && dir && dir.x * dirOf(p.team) > -0.5) continue;
    let open = 99;
    for (const o of teams[1 - p.team]) open = Math.min(open, Math.hypot(o.x - t.x, o.z - t.z));
    if (!offsideExempt(setPiece) && offsideMark(p, t)) continue;
    // en un envío alto la línea importa menos (el balón va por encima) y un rematador marcado es el destino normal de
    // un centro: antes el centro al delantero acababa en el centrocampista libre de atrás.
    // Raso, entre dos compañeros casi en línea gana el más cercano (un toque es un pase corto)
    let s = clamp(laneClear(p.team,p.x,p.z,t.x,t.z,lofted),-3,3) * (lofted ? 0.25 : 0.6) + Math.min(open, 8) * (lofted ? 0.12 : 0.25) - d * (lofted ? 0.03 : 0.05) + (dx * dirOf(p.team)) * 0.03 - (want ? Math.abs(d - (12 + want * 40)) * 0.06 : 0);
    // el ángulo apuntado manda: 9 puntos por radián de desvío (antes dot*4: con 30º de desvío la holgura de otra línea
    // pesaba más y el pase iba a un compañero distinto del apuntado; ahora sólo corrige desvíos de ~10–20º).
    // Nadie a menos de 45º de donde se apunta → el pase va al espacio apuntado (antes hasta 72º: salía hacia otro lado)
    if (dir) { const dot = (dx * dir.x + dz * dir.z) / (d * (Math.hypot(dir.x, dir.z) || 1)); if (dot < 0.7) continue; s += 4 - Math.acos(Math.min(1, dot)) * 9; }
    if (s > bs) { bs = s; best = t; }
  }
  return best;
}
function offLine(team) { const d = dirOf(team); const xs = teams[1 - team].map(o => o.x * d).sort((a, b) => b - a); return xs.length > 1 ? xs[1] : -1e9; }
function offsideMark(p, t) { const d = dirOf(p.team); return t.x * d > 0 && t.x * d > ball.x * d + 0.3 && t.x * d > offLine(p.team) + 0.3 ? t : null; }
function doPass(p, dir, lofted, pow = 0) {
  if(p.holdThrow) { launchThrow(p,restart?.selection || bestReceiver(p,dir,true),lofted,dir); return; }
  const throwIn = p.holdThrow;
  const t = bestReceiver(p, dir, lofted, pow);
  if (!t) {
    logEvent('pass', { by: p.name, team: p.team, to: null, kind: 'sin_receptor', lofted: !!lofted });
    const d = dir || { x: Math.cos(p.face), z: Math.sin(p.face) }, v = throwIn ? 11 : lofted ? 12 + pow * 14 : 16;
    kick(p, d.x * v, lofted ? 5 + pow * 5 : throwIn ? 2 : 0, d.z * v, lofted ? 0.7 : 0.4); return;
  }
  passTo(p, t, lofted);
}
// Pasa y muévete: tras un pase raso a un compañero cercano, el pasador (no portero ni último defensa) sigue la
// jugada unos 10 m hacia delante para ofrecer la devolución (pared). Lo planifica planSupport con p.runT.
function passAndMove(p, t) {
  if (p.role === 'GK' || p.role === 'DF' && p.x * dirOf(p.team) < -15) return;
  const d = dirOf(p.team), L = Math.hypot(t.x - p.x, t.z - p.z);
  if (L > 25) return;
  p.runT = 1.8; p.runX = p.x * d + 10; p.runWhy = 'pared';
  p.runZ = clamp(p.z + (t.z > p.z ? -2 : 2), -HW + 3, HW - 3);   // por el lado contrario al del receptor
  // arranca ya: antes esperaba al siguiente replanteo de apoyos (hasta 0,4 s) y la devolución le llegaba parado
  const plan = supportPlan[p.team];
  if (plan && plan.map) plan.map.set(p, { x: Math.min(p.runX, offLine(p.team) - 1, HL - 8) * d, z: p.runZ, v: 7.6, why: 'pared' });
}
// Punto al que va un pase al compañero t (mismo cálculo al decidir —aiDecide— y al golpear —passTo—). Antes la IA
// decidía mirando la línea a los pies del receptor y el balón iba a otro punto (adelantado), a veces cerrado.
function passPoint(p, t, lofted, throwIn = false) {
  const distance = Math.hypot(t.x-ball.x,t.z-ball.z);
  // anticipación = tiempo real de vuelo (alto: T = 0,9 + d/32 como en el golpeo de abajo; antes 0,8 s fijos y el
  // balón caía por detrás del receptor en los envíos largos)
  // centro en juego (desde la banda, cerca del área): tenso, ~1,4 s para 30 m. Antes salía tan bombeado como un
  // envío largo (~2 s) y el central llegaba siempre antes al punto de caída.
  const isCross = lofted && !setPiece && Math.abs(p.z) > 16 && p.x * dirOf(p.team) > HL - 25;
  const airT = dd => isCross ? 0.55 + dd / 40 : 0.9 + dd / 32;
  const lead = lofted ? Math.min(2.2, airT(distance)) : Math.min(1.4, travelTime(distance,groundPassSpeed(distance)));
  // dónde estará el receptor: sigue su carrera, pero si va a un hueco de apoyo se para en él (antes el pase se
  // adelantaba con su velocidad del instante y pasaba 4–5 m por delante de un compañero que ya estaba frenando)
  let ex = t.x + t.vx * lead, ez = t.z + t.vz * lead;
  // en envíos largos no se adivinan más de 6 m de carrera (con 2 s de vuelo un cambio de ritmo lo mandaba a la banda)
  if (lofted) { const mx = ex - t.x, mz = ez - t.z, mm = Math.hypot(mx, mz); if (mm > 6) { ex = t.x + mx / mm * 6; ez = t.z + mz / mm * 6; } }
  const job = supportPlan[t.team].map.get(t);
  if (job) { const run = Math.hypot(ex - t.x, ez - t.z), toJob = Math.hypot(job.x - t.x, job.z - t.z); if (run > toJob) { ex = job.x; ez = job.z; } }
  // raso: el pasador elige entre adelantarlo del todo, a medias o al pie, según qué línea deja menos opción al rival
  // (misma medida de holgura en tiempo que usa la IA). Antes siempre adelantado: a veces directo a un central.
  if (!lofted && !throwIn) {
    let bm = -1e9, bx = ex, bz = ez;
    for (const f of [1, 0.5, 0.15]) {
      const cx = t.x + (ex - t.x) * f, cz = t.z + (ez - t.z) * f;
      const m = passLane(ball.x, ball.z, cx, cz, teams[1 - p.team]).lane + f * 0.15;    // a igualdad, mejor adelantado
      if (m > bm) { bm = m; bx = cx; bz = cz; }
    }
    ex = bx; ez = bz;
  }
  const tx = clamp(ex + (lofted && !isCross ? dirOf(p.team) * 3 : 0), -HL + 1, HL - 1);   // el centro, al rematador (no 3 m por delante: ahí está el central)
  const tz = clamp(ez, -HW + 1, HW - 1);
  return { tx, tz, isCross, airT };
}
function passTo(p, t, lofted) {
  if(p.holdThrow) { launchThrow(p,t,lofted); return; }
  passCount++; msOf(p).p++;
  passAndMove(p, t);
  logEvent('pass', { by: p.name, team: p.team, to: t.name, kind: lofted ? 'alto' : 'raso', d: +Math.hypot(t.x - p.x, t.z - p.z).toFixed(1) });
  const exempt = offsideExempt(setPiece), throwIn = p.holdThrow;
  const { tx, tz, isCross, airT } = passPoint(p, t, lofted, throwIn);
  if (window.__passLog) window.__passLog.push({ t: clock, by: p.name, team: p.team, to: t.name, ai: p !== ctrl || autoplay, lofted: !!lofted, d: +Math.hypot(tx - ball.x, tz - ball.z).toFixed(1),
    m: lofted ? null : +passMargin(ball.x, ball.z, tx, tz, teams[1 - p.team]).toFixed(2), feet: lofted ? null : +passMargin(ball.x, ball.z, t.x, t.z, teams[1 - p.team]).toFixed(2), pressed: +nearestOpp(p)[1].toFixed(1), ox: ball.x, oz: ball.z,
    tx: +tx.toFixed(1), tz: +tz.toFixed(1), rx: +t.x.toFixed(1), rz: +t.z.toFixed(1), rvx: +t.vx.toFixed(1), rvz: +t.vz.toFixed(1), face: +p.face.toFixed(2), thr: lofted ? null : passThreat(ball.x, ball.z, tx, tz, teams[1 - p.team]) });   // diagnóstico (tools/perdidas.cjs)
  let dx = tx - ball.x, dz = tz - ball.z; const d = Math.hypot(dx, dz) || 1;
  { const err = (Math.random() * 2 - 1) * Math.max(0, 100 - st(p, 'pas')) / 100 * (lofted ? 0.16 : 0.1), c = Math.cos(err), sn = Math.sin(err); [dx, dz] = [dx * c - dz * sn, dx * sn + dz * c];
    if (window.__passLog && window.__passLog.length) window.__passLog[window.__passLog.length - 1].err = +err.toFixed(3); }
  if (lofted) {
    let T = airT(d);
    if (isCross) {
      // el centrador elige la trayectoria: tensa si nadie la corta; si hay un jugador (de cualquier equipo) debajo de la
      // línea a menos de 2,5 m de altura, más bombeada para pasarle por encima (antes chocaba con el compañero del 1er palo)
      // (cada jugador donde estará cuando pase el balón, siguiendo su carrera: el del primer palo se mete en la línea)
      const clear = TT => { const vy0 = G * TT / 2; return players.every(q => { if (q === p || q === t || q.sentOff) return true;
        for (const k of [0, 0.5, 1]) {
          const qx = q.x + q.vx * TT * k * 0.8, qz = q.z + q.vz * TT * k * 0.8;
          const [dd, u] = segDist(qx, qz, ball.x, ball.z, ball.x + dx, ball.z + dz); if (dd > 1.1 || u > 0.92) continue;
          const tt = u * TT; if (Math.abs(tt - TT * k) < TT * 0.35 && vy0 * tt - G * tt * tt / 2 < 2.5) return false;
        }
        return true; }); };
      for (const TT of [T, T + 0.35, T + 0.7, 0.9 + d / 32]) if (clear(TT)) { T = TT; break; }
    }
    // el aire frena el balón (×e^(−0,08·t), ver ballPhysics): el golpeo lo compensa para que caiga donde se apunta.
    // Antes h = d/T y un envío de 50 m caía ~5 m corto, por delante del receptor y a merced del rival.
    const h = Math.max(d * 0.08 / (1 - Math.exp(-0.08 * T)), 7);
    kick(p, dx / d * h, G * T / 2, dz / d * h, 0.7);
    // el receptor ataca el punto de caída (como en las jugadas a balón parado), no la trayectoria por arriba
    t.runTo = { x: tx, z: tz, t: T + 0.3 };
    const dd = dirOf(p.team);
    if (Math.abs(p.z) > 18 && t.x * dd > HL - 20 && Math.abs(t.z) < 16) Sound.say('cross', 1);
    else if (d > 32) Sound.say('longball', 1);
  } else if (throwIn) {
    const v = clamp(d * 0.75 + 4, 8, 16);
    kick(p, dx / d * v, 2.2, dz / d * v, 0.3);
  } else {
    let v = groundPassSpeed(d, 12.5 + st(p, 'pas') / 70);
    // peso del pase: si el receptor necesita más tiempo para llegar al punto que el balón, se pasa más suave (hasta
    // llegar a ~5 m/s). Antes salía siempre fuerte y, si el compañero aún estaba lejos del punto, el balón pasaba antes
    // que él y se iba por la banda (visto en el ejercicio de pases)
    if (passStyle === 'driven') v = Math.max(v, groundPassSpeed(d, 16));   // raso fuerte: llega antes y vivo (más difícil de controlar)
    else { const tR = Math.hypot(tx - t.x, tz - t.z) / (6.8 * spd(t)), T0 = travelTime(d, v);
      if (tR > T0 + 0.1) { const vT = (d + 0.5 * ROLL_DECEL * tR * tR) / tR; v = Math.max(groundPassSpeed(d, 5), Math.min(v, vT)); } }
    if (passStyle === 'driven') logEvent('pass_style', { by: p.name, style: 'driven', v: +v.toFixed(1) });
    kick(p, dx / d * v, 0, dz / d * v, 0.4);
    // pase adelantado: el receptor va al punto donde se calculó que se encontraría con el balón (antes, controlado por
    // la persona con el stick suelto, dejaba su carrera para ir hacia el balón y éste le pasaba por delante a 3–4 m)
    if (Math.hypot(tx - t.x, tz - t.z) > 2 || Math.hypot(t.vx, t.vz) > 1.5) t.runTo = { x: tx, z: tz, t: travelTime(d, v) + 0.3 };   // (al pie de uno que corre: frena y viene)
  }
  ball.aerialIntent=lofted&&Math.abs(p.z)>16&&p.x*dirOf(p.team)>HL-25?'cross':'pass';
  ball.target = t; ball.offside = exempt ? null : offsideMark(p, t);
  const flightTime=lofted?airT(d):travelTime(d,Math.hypot(ball.vx,ball.vz)||12);
  prepareReceiver(t,flightTime);

}
function prepareReceiver(p,flightTime=2) {
  p.recvAssist=clamp((Number.isFinite(flightTime)?flightTime:3)+1,2,6);
  readIn();p.recvStick={x:input.x,z:input.z};p.recvCancel=0;p.recvManual=false;
  if(p.role!=='GK')setCtrl(p);
}
// Golpeo de primeras sin control: tiro, pase o al hueco directamente al llegar el balón.
function oneTouch(f) {
  const p = f.p; firstTime = null; readIn();
  const fd = Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : f.dir || null;
  ball.target = null; ball.noPick = null; ball.noPickT = 0; p.touchT = 0;
  const volley = ball.y > 0.45;
  if (f.kind === 'shot') { const gx = dirOf(p.team) * HL; p.face = Math.atan2(-p.z, gx - p.x); const inSp = Math.hypot(ball.vx, ball.vy, ball.vz);   // de primeras aprovecha la velocidad con la que llega el balón
    doShot(p, f.pow ?? Math.min(0.92, Math.max(0.35 + f.held * 1.25, 0.6 + inSp * 0.012)), Math.abs(input.z) > 0.2 ? input.z : f.aimZ || 0, volley ? 'power' : 'normal'); }
  else if (f.kind === 'through') { if (fd) p.face = Math.atan2(fd.z, fd.x); doThrough(p, fd); }
  else { if (fd) p.face = Math.atan2(fd.z, fd.x); doPass(p, fd, false); }
  p.windup = 0; logEvent('first_time', { by: p.name, kind: f.kind, direct: true, volley });
  if (p === ctrl) buzz(volley ? 40 : 25);
}
// pase al hueco a tu jugador: corre al punto del hueco (como la IA con runTo) y sólo al final ataca el balón.
// Antes la asistencia iba al primer punto donde podía cortar la trayectoria: volvía hacia el pasador y recibía
// delante de la defensa (pruebas attack/training "hueco" en rojo desde v3x).
function steerRun(p,dt) {
  const r=p.runTo;
  if(r&&r.t>0&&ball.target===p&&ball.aerialIntent==='through'&&Math.hypot(r.x-p.x,r.z-p.z)>1.6&&Math.hypot(ball.x-p.x,ball.z-p.z)>2.2) {r.t-=dt;steer(p,r.x,r.z,8*spd(p),dt);return;}
  steerReceiver(p,dt);
}
function steerReceiver(p,dt) {
  const target=recvPoint(p,dt);
  const v=receivingVelocity(p,target,7.8*spd(p));
  accel(p,v.x,v.z,dt);
}
// Pase al hueco: al espacio por delante del compañero que corre
// Punto de encuentro del pase al hueco al compañero best (doThrough lo usa al golpear y aiDecide para valorar la opción).
// sc: holgura (s) — la peor entre la línea de pase y la carrera contra el rival más rápido a ese punto.
function throughPoint(p, best) {
  const d = dirOf(p.team);
  const opps = teams[1 - p.team], vRun = 7.2 * spd(best), sp = Math.hypot(best.vx, best.vz);
  const lineX = offLine(p.team);
  let tx = best.x, tz = best.z, bestSc = -1e9;
  let ARR = 8.5;
  for (const arr of [8.5, 10.5, 12.5]) for (const lat of [0, -0.35, 0.35, -0.7, 0.7, null]) {
    let hx = d, hz = lat ?? 0;
    if (lat === null) { if (sp < 1) continue; hx = best.vx / sp; hz = best.vz / sp; if (hx * d < 0.2) continue; }
    const hm = Math.hypot(hx, hz); hx /= hm; hz /= hm;
    let cx = best.x, cz = best.z, T = 1;
    for (let i = 0; i < 5; i++) {
      // no más allá de unos metros por detrás de la línea: el pase al hueco se juega a la espalda, no al portero
      const reach = Math.min(vRun * (T + 0.15), Math.max(6, (lineX + 9) - best.x * d));
      cx = clamp(best.x + hx * reach, -HL + 2, HL - 2); cz = clamp(best.z + hz * reach, -HW + 2, HW - 2);
      if (cx * d > HL - 7) cx = (HL - 7) * d;
      const d0 = Math.hypot(cx - ball.x, cz - ball.z); T = travelTime(d0, groundPassSpeed(d0, arr));
    }
    const tRun = Math.hypot(cx - best.x, cz - best.z) / vRun;
    // carrera con cada rival contando con su inercia (el que ya corre hacia ese punto llega antes; antes se le suponía parado)
    let race = 9; for (const o of opps) { const k = Math.min(0.5, T), ox = o.x + o.vx * k, oz = o.z + o.vz * k;
      race = Math.min(race, 0.3 + k + Math.max(0, Math.hypot(ox - cx, oz - cz) - 1) / (o.role === 'GK' ? 7.5 : 7) - Math.max(tRun, T)); }
    const sc = Math.min(passMargin(ball.x, ball.z, cx, cz, opps, arr), race) - Math.abs(lat ?? 0.2) * 0.15;
    if (sc > bestSc) { bestSc = sc; tx = cx; tz = cz; ARR = arr; }
  }
  return { tx, tz, ARR, sc: bestSc };
}
// PASE arrastrado a un lado: pared. Pase raso al compañero, el pasador arranca y el receptor se la devuelve de primeras.
function doWall(p, dir) {
  doPass(p, dir, false);
  const t = ball.target;
  if (!t || t.team !== p.team) return;
  p.runT = 2.2; p.runWhy = 'pared'; p.runX = p.x * dirOf(p.team) + 12; p.runZ = clamp(p.z + (t.z > p.z ? -2 : 2), -HW + 3, HW - 3);
  firstTime = { p: t, kind: 'wall', back: p, t: 2.4 };
  logEvent('pass_style', { by: p.name, style: 'wall', to: t.name });
}
// Diagonal arriba: cambio de juego. Balón largo y alto al compañero más abierto del costado contrario.
function doSwitch(p) {
  const d = dirOf(p.team); let best = null, bs = -1e9;
  for (const t of teams[p.team]) {
    if (t === p || t.role === 'GK' || t.sentOff) continue;
    const lat = Math.abs(t.z - p.z), opp = Math.sign(t.z || 1) !== Math.sign(p.z || -1) ? 1 : 0;
    const s = lat * 0.5 + opp * 6 + (t.x - p.x) * d * 0.15 - Math.max(0, Math.hypot(t.x - p.x, t.z - p.z) - 50);
    if (lat > 14 && s > bs) { bs = s; best = t; }
  }
  if (!best) { doPass(p, inputDir(p), true, 0.8); return; }
  passTo(p, best, true); logEvent('pass_style', { by: p.name, style: 'switch', to: best.name });
}
// Diagonal abajo: de tacón. Pase raso corto al compañero que tiene detrás (sin girarse).
function doHeel(p) {
  const fx = Math.cos(p.face), fz = Math.sin(p.face); let best = null, bs = 1e9;
  for (const t of teams[p.team]) {
    if (t === p || t.role === 'GK' || t.sentOff) continue;
    const dx = t.x - p.x, dz = t.z - p.z, dd = Math.hypot(dx, dz);
    if (dd < 3 || dd > 22 || (dx * fx + dz * fz) / dd > -0.35) continue;
    if (dd < bs) { bs = dd; best = t; }
  }
  if (!best) { doPass(p, { x: -fx, z: -fz }, false); p.heelT = 0.4; return; }
  passTo(p, best, false); p.heelT = 0.4; logEvent('pass_style', { by: p.name, style: 'heel', to: best.name });
}
function doThrough(p, dir, forced = null, lob = false) {
  if (p.holdThrow || p.holdBall) { doPass(p, dir, false); return; }
  const exempt = offsideExempt(setPiece), d = dirOf(p.team);
  let best = forced, bs = -1e9;
  if (!forced) for (const t of teams[p.team]) {
    if (t === p || t.role === 'GK') continue;
    const dx = t.x - p.x, dz = t.z - p.z, dist = Math.hypot(dx, dz);
    if (dist < 5 || dist > 45) continue;
    let s = dx * d * 0.12 - dist * 0.02;
    if (dir) { const dot = (dx * dir.x + dz * dir.z) / dist; if (dot < 0.2) continue; s += dot * 3; }
    if (s > bs) { bs = s; best = t; }
  }
  if (!best) { doPass(p, dir, false); return; }
  logEvent('pass', { by: p.name, team: p.team, to: best.name, kind: 'hueco', d: +Math.hypot(best.x - p.x, best.z - p.z).toFixed(1) });
  // Punto de encuentro: el pasador elige el hueco. Se prueban varias direcciones de carrera del delantero (recto, en
  // diagonal a un lado u otro); para cada una se calcula dónde se encuentran balón (llega a 8,5 m/s) y delantero, y se
  // puntúa con (1) la holgura de la línea de pase frente a cada rival y (2) cuánto antes llega el delantero que el rival
  // más rápido a ese punto. Gana el mejor hueco; si ninguno es bueno el pase sigue saliendo (y el rival puede cortarlo).
  // Antes: un solo punto 20 m por delante del delantero con el balón lento → lo cortaba el central o lo cogía el portero.
  const { tx, tz, ARR } = throughPoint(p, best);
  let dx = tx - ball.x, dz = tz - ball.z; const dist = Math.hypot(dx, dz) || 1;
  { const err = (Math.random() * 2 - 1) * Math.max(0, 100 - st(p, 'pas')) / 100 * 0.12, c = Math.cos(err), sn = Math.sin(err); [dx, dz] = [dx * c - dz * sn, dx * sn + dz * c]; }
  let flight;
  if (lob) {                                // por encima de la defensa: cae en el hueco (más lento, pero no lo corta nadie a ras)
    const T = 0.75 + dist / 40, h = dist * 0.08 / (1 - Math.exp(-0.08 * T));
    kick(p, dx / dist * h, G * T / 2, dz / dist * h, 0.6); flight = T;
    logEvent('pass_style', { by: p.name, style: 'lob_through', T: +T.toFixed(2) });
  } else { const v = groundPassSpeed(dist, ARR) * (passStyle === 'driven' ? 1.18 : 1); kick(p, dx / dist * v, 0, dz / dist * v, 0.45); flight = travelTime(dist, v); }
  ball.target = best; ball.aerialIntent='through'; ball.offside = exempt ? null : offsideMark(p, best);
  best.runTo = { x: tx, z: tz, t: Math.max(2.5, flight + 0.5) };
  prepareReceiver(best,flight);
  Sound.say('through', 1);
}
// Adónde va el tiro (sin el azar) y cuánto puede desviarse: lo usa el tiro y la marca de apuntado en la portería.
// Con el stick suelto: lejos, al centro con duda (±2 m); cerca (< 16 m), al palo contrario al portero (definición).
function shotAim(p, aimZ, kind = 'normal') {
  const d = dirOf(p.team), gx = d * (HL + 0.5), dist = Math.hypot(gx - p.x, p.z);
  const acc = humanTeam(p.team) || (p.team === 0) ? 0.62 + st(p, 'sho') / 260 : diff.cpuShot * (0.75 + st(p, 'sho') / 400);
  const toGoal = Math.atan2(-p.z, gx - p.x), balance = Math.abs(Math.atan2(Math.sin(toGoal - p.face), Math.cos(toGoal - p.face)));
  const pressure = clamp((3 - nearestOpp(p)[1]) / 3, 0, 1);
  let spread = (0.35 + dist / 22) * (1.3 - acc) * 2 + balance * 0.32 + pressure * 0.45 + (1 - p.sta) * 0.45, z = aimZ * 3.0;
  if (Math.abs(aimZ) < 0.2 && kind === 'finesse') z = (p.z * dirOf(p.team) > 0 ? -1 : 1) * dirOf(p.team) * 2.6;   // rosca sin dirección: al palo largo
  else if (Math.abs(aimZ) < 0.2) {
    const gk = teams[1 - p.team].find(q => q.role === 'GK');
    if (dist < 16 && gk) z = (gk.z > p.z * 0.3 ? -1 : 1) * 2.3;
    else spread += 2;
  }
  if (!humanTeam(p.team) || autoplay) spread *= dist < 16 ? 1 : 1.35;   // IA: ~40–50% a puerta como en un partido real (antes casi todo entre palos)
  return { z: clamp(z, -6, 6), spread, gx };
}
// kind: 'normal' | 'finesse' (con rosca: más colocado, menos fuerte, curva hacia dentro) | 'low' (raso) | 'chip' (vaselina)
function doShot(p, power, aimZ, kind = 'normal') {
  const d = dirOf(p.team), gx = d * (HL + 0.5);
  const dist = Math.hypot(gx - p.x, p.z);
  const acc = humanTeam(p.team) || (p.team === 0) ? 0.62 + st(p, 'sho') / 260 : diff.cpuShot * (0.75 + st(p, 'sho') / 400);
  power = clamp(power,0.12,1);
  const toGoal = Math.atan2(-p.z,gx-p.x), balance = Math.abs(Math.atan2(Math.sin(toGoal-p.face),Math.cos(toGoal-p.face)));
  const aim = shotAim(p, aimZ, kind);
  const spread = aim.spread * (kind === 'finesse' ? 0.75 + (90 - clamp(st(p, 'sho'), 60, 90)) / 60 : kind === 'trivela' ? 0.9 + (90 - clamp(st(p, 'sho'), 60, 90)) / 50 : kind === 'chip' ? 0.8 : kind === 'low' ? 0.9 : kind === 'power' ? 1.35 : 1);
  const laser = Admin.on && Admin.flags.laser && p.team === 0;   // admin: tiro láser, sin error, dentro de los palos y más fuerte
  const tz = laser ? clamp(aim.z, -2.9, 2.9) : clamp(aim.z + rnd(-spread, spread), -7, 7);
  let dx = gx - ball.x, dz = tz - ball.z; const m = Math.hypot(dx, dz) || 1;
  let v = (17 + power * 17 + (st(p, 'sho') - 70) * 0.08) * (laser ? 1.3 : 1);
  if (kind === 'finesse') v *= 0.8; else if (kind === 'trivela') v *= 0.9; else if (kind === 'power') v *= 1.14; else if (kind === 'low') v *= 0.94; else if (kind === 'chip') v = 9 + power * 5 + dist * 0.12;
  const T = m / (v * 0.96);
  let h = 0.45 + power * 1.45 + (power > 0.95 ? 0.7 : 0) + rnd(-0.2, 0.25) * (p.team === 0 || humanTeam(p.team) ? 1 : 2 - acc);
  if (kind === 'low') h = 0.15 + rnd(0, 0.15); else if (kind === 'chip') h = 1.6 + rnd(-0.3, 0.4); else if (kind === 'finesse' || kind === 'trivela') h = 0.7 + power * 0.9; else if (kind === 'power') h = 0.9 + power * 1.2 + rnd(0, 0.5);
  if ((!humanTeam(p.team) || autoplay) && kind !== 'low' && kind !== 'chip' && dist > 11 && Math.random() < 0.06 + dist / 160) h += rnd(0.9, 1.8);   // IA: se le va por encima del larguero
  if (laser) h = Math.min(h, 1.7);
  const vy = kind === 'low' ? rnd(0.2, 0.9) : Math.max(0.5, (h - ball.y + 0.5 * G * T * T) / T);   // raso: pegado al césped
  // rosca: sale por fuera del palo y la curva (ball.curl, aceleración lateral) la mete hacia dentro
  let curl = 0;
  // trivela: con el exterior, sale por el otro lado y curva hacia fuera (de dentro hacia el palo)
  if (kind === 'finesse' || kind === 'trivela') { const side = (Math.sign(tz - ball.z * 0.15) || 1) * (kind === 'trivela' ? -1 : 1), a = 6.5, off = Math.min(3, 0.5 * a * T * T * 0.85);
    dz += side * off; const mm = Math.hypot(dx, dz); dx *= m / mm; dz *= m / mm; curl = -side * a * d; }
  kick(p, dx / m * v, vy, dz / m * v, 0.6 + power * 0.4);
  ball.curl = curl; p.kickStyle = kind; if (p === ctrl) buzz(25);
  ball.shot = true; ball.shooter = p; logEvent('shot', { by: p.name, team: p.team, dist: +dist.toFixed(1), power: +power.toFixed(2), tz: +tz.toFixed(1), kind }); stats.shots[p.team]++; msOf(p).s++; Sound.say(dist > 25 ? 'shot' : Math.random() < 0.5 ? 'shot' : 'danger', 1);
  shake = 0.15 * power;
  // impacto: parón de ~0,1 s al golpear (cámara lenta casi total) y la cámara se queda con el que chuta un instante
  if (p.team === 0 && p === ctrl && !autoplay) { hitStop = 0.06 + power * 0.06; shotCam = { p, t: 0.65 }; shake = 0.12 + 0.18 * power; }
}

// ---------- Reinicios ----------
function placeAll(kickTeam) {
  restart=null; ball.restartOrigin=ball.flightFrom=ball.noPick=null;ball.noPickT=0;ball.shot=false;
  for (const p of players) {
    p.x = p.home.x; p.z = p.home.z; p.vx = p.vz = 0; p.stun = 0; p.tackleT = p.slideT = p.pokeT = p.recoverT = p.diveT = p.getUpT = 0; p.dive = null; p.holdThrow = p.holdBall = false; p.runTo = null;
    if (Math.abs(p.x) < 10) p.x = -dirOf(p.team) * 10;
    p.face = dirOf(p.team) > 0 ? 0 : Math.PI;
  }
  const t = teams[kickTeam], d = dirOf(kickTeam);
  const fw = t.filter(q => q.role === 'FW'), mid = t.filter(q => q.role !== 'GK');
  const k1 = fw[0] || mid[0], k2 = fw[1] || mid[1] || k1;
  k1.x = -d * 0.4; k1.z = 0; k2.x = -d * 1.5; k2.z = 3;
  ball.x = 0; ball.z = 0; ball.y = R; ball.vx = ball.vy = ball.vz = 0;
  ball.owner = k1; ball.target = null; ball.offside = null; recCount = 0; setPiece = 'ko'; kickoffLock = kickTeam;
  for (const t of [0, 1]) { const u = teams[t].find(q => q.role === 'FW') || teams[t].find(q => q.role !== 'GK'); if (t === 0) ctrl = kickTeam === 0 ? k1 : u; else if (onlineHost()) setCtrl(kickTeam === 1 ? k1 : u); }
  k1.think = 1.1; k2.face = k1.face = Math.atan2(0, -d) + Math.PI;
  beginRestart('ko',kickTeam,k1,{x:k1.x,z:k1.z});
  if (kickTeam === 0 && !autoplay) flash('SAQUE: toca PASE', 1300);
}
function restartWith(p, x, z, msg, opts = {}) {
  if(!p) p=teams[opts.team ?? 0].find(q=>q.role!=='GK');
  if(!p) return;
  const kind=opts.kind || 'fk';
  for(const q of players) {
    q.vx=q.vz=q.stun=q.tackleT=q.slideT=q.pokeT=q.recoverT=q.diveT=q.getUpT=q.skillT=q.kickT=q.passT=q.headT=0;q.strikeT=q.swingK=0;q.strikeFn=null;q.strikeAim=null;q.strikeFacing=null;q.strikeRecover=0;q.strikeContact=null;q.dive=null;q.tackleRead=0;
    q.holdThrow=q.holdBall=false;q.runTo=null;q.recvAssist=0;q.recvManual=false;q.gkReady=false;q.touchT=q.controlT=0;
  }
  p.x=x;p.z=kind==='throw' ? Math.sign(z)*(HW+0.12) : z;
  ball.x=x;ball.z=z;ball.y=R;ball.vx=ball.vy=ball.vz=0;
  ball.owner=p;ball.target=ball.offside=ball.noPick=ball.flightFrom=ball.restartOrigin=null;
  ball.noPickT=0;ball.shot=false;ball.last=p.team;ball.lastP=p;recCount=0;kickoffLock=-1;
  setPiece=kind;p.face=Math.atan2(-z,dirOf(p.team)*20);
  if(kind==='throw') {p.holdThrow=true;p.face=Math.atan2(-Math.sign(z),0);}
  if(kind==='gk') p.face=Math.atan2(0,dirOf(p.team));
  setCtrl(p);
  beginRestart(kind,p.team,p,{x,z});
  if(msg) flash(kind==='gk'&&humanTeam(p.team)?msg+' · PASE corto · TIRO largo':msg,kind==='gk'?1800:1000);
}
function beginRestart(kind,team,taker,spot) {
  logEvent('restart', { kind, team, x: +(spot?.x ?? 0).toFixed(1), z: +(spot?.z ?? 0).toFixed(1) });
  clearInput();
  const presentation=['throw','corner','gk'].includes(kind)?{stoppage:.6,formation:1.25}:kind==='fk'?{stoppage:.3,formation:.65}:{};
  restart=new Restart(kind,team,taker,spot,presentation);state='freeze';freeze=restart.rules.setup;
  for(const p of players){p.vx=p.vz=0;p.recvAssist=0;p.recvCancel=0;p.recvManual=false;p.recvStick=null;p.runTo=null;p.pressRead=0;}
  supportPlan[0].map.clear();supportPlan[1].map.clear();supportPlan[0].t=supportPlan[1].t=0;
  setCtrl(taker);
  enforceRestartDistance();
  if(restart.phase==='setup')positionRestartTeams();
}
function positionRestartTeams() {
  const {kind,team,taker,spot}=restart;
  if(kind!=='ko'&&kind!=='pen') {
    for(const q of players) {
      if(q===taker)continue;
      const d=dirOf(q.team),own=q.team===team;
      if(q.role==='GK'){q.x=-d*(HL-2.2);q.z=clamp(spot.z*.08,-3,3);continue;}
      const shape=shapeTarget(q.role,q.idx,spot.x*d,spot.z*d,own,clamp(spot.x*d+15,-10,HL-2),q.team===0?tactic:'balanced');
      q.x=clamp(shape.x*d,-HL+1.5,HL-1.5);q.z=clamp(shape.z*d,-HW+1.5,HW-1.5);q.face=Math.atan2(spot.z-q.z,spot.x-q.x);
    }
    arrangeSetPiece(taker,spot.x,spot.z);
  }
  if(kind==='throw') {
    const side=Math.sign(spot.z),d=dirOf(team);
    const support=teams[team].filter(q=>q!==taker&&q.role!=='GK').sort((a,b)=>Math.hypot(a.x-spot.x,a.z-spot.z)-Math.hypot(b.x-spot.x,b.z-spot.z)).slice(0,3);
    const offsets=[[d*5,-side*7],[-d*7,-side*10],[d*16,-side*14]];
    support.forEach((q,i)=>{
      q.x=clamp(spot.x+offsets[i][0],-HL+2,HL-2);q.z=clamp(spot.z+offsets[i][1],-HW+2,HW-2);
      q.face=Math.atan2(spot.z-q.z,spot.x-q.x);restart.supports.push(q);
    });
    restart.selection=support[0]||null;
  } else if(kind==='gk') {
    const d=dirOf(team),g=-d*HL;
    const support=teams[team].filter(q=>q!==taker&&q.role==='DF').slice(0,2);
    support.forEach((q,i)=>{q.x=g+d*12;q.z=i?10:-10;});
    restart.supports=support;restart.selection=support[0]||null;
  } else if(kind==='ko') {
    restart.selection=teams[team].filter(q=>q!==taker&&q.role==='MF').sort((a,b)=>Math.hypot(a.x-taker.x,a.z-taker.z)-Math.hypot(b.x-taker.x,b.z-taker.z))[0]||null;
  } else if(kind==='pen') {
    taker.face=Math.atan2(0,dirOf(team));
  } else {
    const dx=dirOf(team)*(HL-9)-taker.x,dz=-taker.z,L=Math.hypot(dx,dz)||1;
    restart.selection=bestReceiver(taker,{x:dx/L,z:dz/L},kind==='corner');
    if(!restart.selection)restart.selection=teams[team].filter(q=>q!==taker&&q.role!=='GK').sort((a,b)=>Math.hypot(a.x-taker.x,a.z-taker.z)-Math.hypot(b.x-taker.x,b.z-taker.z))[0]||null;
  }
  for(const q of players) {q.vx=q.vz=q.touchT=q.controlT=q.diveT=q.getUpT=q.slideT=q.pokeT=q.tackleT=q.recoverT=q.skillT=q.kickT=q.passT=q.headT=0;q.strikeT=q.swingK=0;q.strikeFn=null;q.strikeAim=null;q.strikeFacing=null;q.strikeRecover=0;q.strikeContact=null;q.dive=null;q.restartWindup=0;q.think=0.5;}
  enforceRestartDistance();
  for(let n=0;n<3;n++)for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
    const a=players[i],b=players[j];if(a===taker||b===taker)continue;
    let dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L>=1.15)continue;
    if(L<.01){dx=1;dz=(i%2?.2:-.2);L=Math.hypot(dx,dz);}
    const push=(1.15-L)/2;a.x=clamp(a.x-dx/L*push,-HL+1,HL-1);a.z=clamp(a.z-dz/L*push,-HW+1,HW-1);b.x=clamp(b.x+dx/L*push,-HL+1,HL-1);b.z=clamp(b.z+dz/L*push,-HW+1,HW-1);
  }
  enforceRestartDistance();restart.placed=true;
}
function enforceRestartDistance() {
  if(!restart)return;
  const {taker,team,kind,spot,rules}=restart,d=dirOf(team);
  for(const q of players) {
    if(q===taker)continue;
    // Opponents stay outside the penalty area at goal kicks. Penalties keep everyone behind the ball and arc.
    if(kind==='gk'&&q.team!==team&&q.x*d < -HL+16.8&&Math.abs(q.z)<20.5)q.x=(-HL+17.2)*d;
    if(kind==='pen') {
      if(q.role==='GK'&&q.team!==team){q.x=d*(HL-0.8);q.z=clamp(q.z,-GOAL_W+0.5,GOAL_W-0.5);}
      else if(q.role!=='GK')q.x=Math.min(q.x*d,spot.x*d-9.4)*d;
      continue;
    }
    if(q.team===team)continue;
    let dx=q.x-spot.x,dz=q.z-spot.z,L=Math.hypot(dx,dz);
    if(L<rules.distance) {
      if(L<0.01){dx=-d;dz=kind==='throw'?-Math.sign(spot.z):0;L=Math.hypot(dx,dz);}
      q.x=clamp(spot.x+dx/L*rules.distance,-HL+0.35,HL-0.35);
      q.z=clamp(spot.z+dz/L*rules.distance,-HW+0.35,HW-0.35);
      // Clipping at a corner may reduce distance: use an in-field diagonal in that case.
      if(Math.hypot(q.x-spot.x,q.z-spot.z)<rules.distance-0.01) {
        const nx=spot.x>0?-1:1,nz=spot.z>0?-1:1;
        q.x=clamp(spot.x+nx*rules.distance*0.72,-HL+0.35,HL-0.35);
        q.z=clamp(spot.z+nz*rules.distance*0.72,-HW+0.35,HW-0.35);
      }
    }
  }
}
function cycleRestartReceiver() {
  if(!restart||restart.phase==='windup')return;
  const list=restart.supports.length?restart.supports:teams[restart.team].filter(p=>p!==restart.taker&&p.role!=='GK');
  if(!list.length)return;
  restart.selection=list[(list.indexOf(restart.selection)+1)%list.length];restart.manualSelection=true;
}
function restartInput(kind,on) {
  if(restart.team!==curSlot||!humanTeam(restart.team))return;
  if(kind==='skill'){cycleRestartReceiver();return;}
  if(kind==='passDown'){passHeld=true;passPow=0;return;}
  if(kind==='shootDown'){if(restart.kind==='throw'){passHeld=true;passPow=0;}else{shootHeld=true;shootPow=0;}return;}
  if(kind==='passUp'||(kind==='shootUp'&&restart.kind==='throw')) {
    if(passHeld)restart.request(passPow>0.42||kind==='shootUp'?'long':'pass',passPow);
    passHeld=false;passPow=0;return;
  }
  if(kind==='shootUp'){if(shootHeld)restart.request('shot',Math.max(0.25,shootPow));shootHeld=false;shootPow=0;return;}
  if(kind==='cross'&&on)restart.request('long',0.7);
  if(kind==='long'&&on)restart.request('through',0.5);
}
function updateRestart(dt) {
  const ctx=restart;
  freeze=Math.max(0,ctx.rules.setup-ctx.elapsed);
  if(passHeld)passPow=Math.min(1,passPow+dt*1.3);
  if(shootHeld)shootPow=Math.min(1,shootPow+dt*1.25);
  for(const q of players) {q.vx=q.vz=0;q.stun=Math.max(0,q.stun-dt);q.tackleT=0;}
  const aim=Math.hypot(input.x,input.z)>0.25;
  if(aim && ctx.team===curSlot && humanTeam(ctx.team) && ctx.phase!=='windup') {
    let direction={x:input.x,z:input.z};
    if(ctx.kind==='throw') direction=inwardAim(input.x,input.z,Math.sign(ctx.spot.z));
    ctx.taker.face=Math.atan2(direction.z,direction.x);
    const candidate=bestReceiver(ctx.taker,direction,ctx.kind!=='ko');
    if(candidate && (!ctx.manualSelection||aim))ctx.selection=candidate;
  }
  if(ctx.selection && (!aim||ctx.phase==='windup'))ctx.taker.face=Math.atan2(ctx.selection.z-ctx.taker.z,ctx.selection.x-ctx.taker.x);
  if(ctx.kind==='throw') {
    const inward=inwardAim(Math.cos(ctx.taker.face),Math.sin(ctx.taker.face),Math.sign(ctx.spot.z));
    ctx.taker.face=Math.atan2(inward.z,inward.x);
    ctx.taker.holdThrow=true;
  }
  enforceRestartDistance();
  const human=humanTeam(ctx.team);
  if(!ctx.pending && ((!human&&ctx.elapsed>ctx.rules.setup+0.45)||(human&&ctx.elapsed>12))) {
    const near=Math.hypot(dirOf(ctx.team)*HL-ctx.taker.x,ctx.taker.z)<28;
    ctx.request(ctx.kind==='pen'||(ctx.kind==='fk'&&near)?'shot':ctx.kind==='corner'?'long':'pass',0.65);
  }
  const release=ctx.tick(dt);
  if(!ctx.placed&&(ctx.phase==='formation'||ctx.phase==='setup'))positionRestartTeams();
  ctx.taker.restartWindup=ctx.phase==='windup'?1-ctx.windup/(ctx.rules.windup||1):0;
  ballPhysics(dt);
  if(release) releaseRestart(ctx,release);
}
function releaseRestart(ctx,command) {
  restart=null;state='play';freeze=0;passHeld=shootHeld=false;passPow=shootPow=0;
  const p=ctx.taker,t=ctx.selection,aim={x:Math.cos(p.face),z:Math.sin(p.face)};
  if(ctx.kind==='throw') {launchThrow(p,t,command.action!=='pass',aim);return;}
  if(ctx.kind==='gk'&&(command.action==='shot'||command.action==='long')) {gkLong(p,aim);return;}
  if(command.action==='shot')doShot(p,command.power,input.z);
  else if(command.action==='through')doThrough(p,aim);
  else if(t)passTo(p,t,command.action==='long'||ctx.kind==='corner');
  else doPass(p,aim,command.action==='long',command.power);
  if(ctx.indirect&&ball.restartOrigin)ball.restartOrigin.indirect=true;
}
// Saque de puerta largo: busca al compañero más adelantado en la dirección del stick; si no, balón largo a esa zona.
function gkLong(p,aim) {
  const d=dirOf(p.team);let best=null,bs=-1e9;
  for(const t of teams[p.team]) {
    if(t===p||t.role==='GK'||t.sentOff)continue;
    const dx=t.x-p.x,dz=t.z-p.z,L=Math.hypot(dx,dz);
    if(dx*d<30||L>62)continue;
    const s=(dx*aim.x+dz*aim.z)/L*20+dx*d*0.15-teams[1-p.team].filter(o=>Math.hypot(o.x-t.x,o.z-t.z)<4).length*6;
    if(s>bs){bs=s;best=t;}
  }
  logEvent('gk_long',{by:p.name,to:best?.name||null});
  if(best)passTo(p,best,true);else{const a=aim.x*d>0.2?aim:{x:d,z:aim.z||0},L=Math.hypot(a.x,a.z)||1;kick(p,a.x/L*26,10,a.z/L*26,0.7);}
}
function launchThrow(p,target,long=false,aim) {
  const side=Math.sign(p.z),direction=inwardAim(aim?.x??Math.cos(p.face),aim?.z??Math.sin(p.face),side);
  const from={x:p.x,y:2.05,z:side*(HW-0.08)};
  let to=target?{x:target.x,z:target.z}:{x:p.x+direction.x*(long?24:11),z:from.z+direction.z*(long?24:11)};
  to={x:clamp(to.x,-HL+1.5,HL-1.5),z:clamp(to.z,-HW+2,HW-2)};
  const flight=throwTrajectory(from,to,long);
  ball.x=from.x;ball.z=from.z;ball.y=from.y;
  p.face=Math.atan2(flight.vz,flight.vx);
  kick(p,flight.vx,flight.vy,flight.vz,0.3);
  ball.delivery='throw';ball.aerialIntent='pass';ball.offside=null;ball.target=target||null;
  passCount++;msOf(p).p++;
  if(target) {target.runTo={x:flight.x,z:flight.z,t:flight.time+0.8};prepareReceiver(target,flight.time);}
}
function touchRestart(p) {if(ball.restartOrigin && p!==ball.restartOrigin.taker)ball.restartOrigin=null;}
function secondTouch(p) {
  if(!ball.restartOrigin || p!==ball.restartOrigin.taker)return false;
  ball.restartOrigin=null;
  restartWith(nearestOf(1-p.team,p.x,p.z),p.x,p.z,'DOBLE TOQUE · LIBRE INDIRECTO',{kind:'fk'});
  // An indirect restart cannot score without another player's touch.
  restart.indirect=true;
  return true;
}

// Coloca a los jugadores en córners (rematadores y marcas) y faltas cerca del área (barrera)
function arrangeSetPiece(taker, x, z) {
  const att = taker.team, d = dirOf(att), gx = d * HL;
  if (setPiece === 'corner') {
    const spots = [[6, -4], [8, 2], [11, -1], [7, 5], [13, 4], [10, -7]];
    const atk = teams[att].filter(q => q !== taker && q.role !== 'GK').sort((a, b) => b.x * d - a.x * d).slice(0, 5);
    atk.forEach((q, i) => { q.x = gx - d * spots[i][0]; q.z = spots[i][1] + rnd(-0.5, 0.5); });
    const def = teams[1 - att].filter(q => q.role !== 'GK').sort((a, b) => b.x * d - a.x * d);
    def.slice(0, atk.length).forEach((q, i) => { q.x = atk[i].x + d * 0.9; q.z = atk[i].z + 0.6; });
    if (def[atk.length]) { def[atk.length].x = gx - d * 1; def[atk.length].z = Math.sign(z) * 3; }
    const gk = teams[1 - att].find(q => q.role === 'GK'); if (gk) { gk.x = gx - d * 0.8; gk.z = Math.sign(z) * 0.8; }
  } else if (setPiece === 'fk') {
    const dist = Math.hypot(gx - x, z);
    if (dist < 32) {
      const ux = (gx - x) / dist, uz = -z / dist, wall = teams[1 - att].filter(q => q.role !== 'GK').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, dist < 22 ? 4 : 3);
      wall.forEach((q, i) => { const o = (i - (wall.length - 1) / 2) * 0.7; q.x = x + ux * 9.15 - uz * o; q.z = z + uz * 9.15 + ux * o; q.vx = q.vz = 0; });
      const atk = teams[att].filter(q => q !== taker && q.role !== 'GK').sort((a, b) => b.x * d - a.x * d).slice(0, 3);
      atk.forEach((q, i) => { q.x = gx - d * (9 + i * 3); q.z = (i - 1) * 6; });
    }
  }
}
function freeKick(att, x, z, msg) {
  x = clamp(x, -HL + 1, HL - 1); z = clamp(z, -HW + 1, HW - 1);
  restartWith(nearestOf(att, x, z), x, z, msg, { kind: 'fk', dist: 9, freeze: 1.4, keepGK: true });
  if (!/AMARILLA|ROJA/.test(msg || '')) Sound.say('freekick', 1);
}
function penalty(att, msg, who = null) {
  const d = dirOf(att), taker = who || teams[att].find(q => q.role === 'FW') || nearestOf(att, d * HL, 0);
  restartWith(taker, d * (HL - 11), 0, (msg ? msg + ' · ' : '') + 'PENALTI', { kind: 'pen', freeze: 1e9, think: 1.6, dist: 0 });
  Sound.say('penalty', 3);
  let k = 0;
  for (const q of players) {
    if (q === taker) continue;
    if (q.role === 'GK' && q.team !== att) { q.x = d * (HL - 0.8); q.z = 0; continue; }
    q.x = d * (HL - 21.5) + rnd(-1.5, 1.5); q.z = (k++) * 2.7 - 28; q.vx = q.vz = 0;
  }
}
// Expulsión: el jugador sale y el equipo se reorganiza (si falta un defensa, baja el centrocampista de su banda
// y un delantero ocupa el hueco del medio; si falta un medio, baja un delantero).
function sendOff(p) {
  p.g.visible = false; p.shadow.visible = false;
  const i = players.indexOf(p); if (i >= 0) players.splice(i, 1);
  teams[p.team] = teams[p.team].filter(q => q !== p);
  if (ctrl === p) ctrl = null; for (const sl of slots) if (sl && sl.ctrl === p) sl.ctrl = null;
  if (ball.owner === p) ball.owner = null;
  if (ball.target === p) ball.target = null;
  if (restart && restart.selection === p) restart.selection = null;
  p.tackleT = p.slideT = 0;
  reshape(p.team, p);
  logEvent('sendoff', { who: p.name, team: p.team, role: p.role });
}
function reshape(team, gone) {
  const t = teams[team], FORM = forms[team], laneZ = q => FORM[q.idx][2];
  const fill = (role, from) => {
    const cands = t.filter(q => q.role === from);
    if (!cands.length) return null;
    const q = cands.sort((a, b) => Math.abs(laneZ(a) - FORM[gone.idx][2]) - Math.abs(laneZ(b) - FORM[gone.idx][2]))[0];
    const old = { idx: q.idx, role: q.role };
    q.idx = gone.idx; q.role = role; return old;
  };
  let hole = null;
  if (gone.role === 'DF') hole = fill('DF', 'MF');
  else if (gone.role === 'MF') hole = { idx: gone.idx, role: 'MF' };
  if (hole && hole.role === 'MF' && t.filter(q => q.role === 'FW').length > 1) {
    const fw = t.filter(q => q.role === 'FW').sort((a, b) => Math.abs(laneZ(a)) - Math.abs(laneZ(b)))[0];
    fw.idx = hole.idx; fw.role = 'MF';
  }
  for (const q of t) q.home = { x: forms[q.team][q.idx][1] * dirOf(q.team), z: forms[q.team][q.idx][2] * dirOf(q.team) };
}
// Falta por contacto real. La tarjeta depende del tipo de entrada, de si llega por detrás, de la velocidad y de
// si el rival iba solo hacia la portería (simplificación de "ocasión manifiesta"), sin azar.
function foul(offender, victim, info = {}) {
  const dv = dirOf(victim.team);
  const lastMan = ball.owner === victim && victim.x * dv > 0 && !teams[offender.team].some(q => q !== offender && q.role !== 'GK' && q.x * dv > victim.x * dv);
  offender.fouls = (offender.fouls || 0) + 1;
  let card = offender.role === 'GK' ? null : cardFor({ kind: info.kind || 'poke', behind: info.behind || 0, speed: info.speed || 0, lastMan, fouls: offender.fouls });
  logEvent('foul', { by: offender.name, team: offender.team, kind: info.kind, contact: 1, behind: +(info.behind || 0).toFixed(2), card, d: +Math.hypot(offender.x - victim.x, offender.z - victim.z).toFixed(2) });
  let txt = 'FALTA';
  if (card === 'yellow' && ++offender.yellow >= 2) card = 'red';
  if (card) txt = (card === 'red' ? '🟥 ROJA' : '🟨 AMARILLA') + ' · ' + offender.name + ' (' + shortOf(offender.team) + ')';
  if (card) { officials.card(card); buzz(card === 'red' ? [60, 40, 60] : 40); }
  const ox = victim.x, oz = victim.z, att = victim.team, d = dirOf(att);
  // Ley de la ventaja: si el equipo que recibe la falta sigue con el balón y la jugada es buena (en campo rival, con un
  // compañero cerca por delante o el balón ya en otro compañero), el árbitro deja seguir. La tarjeta se enseña igual.
  const holder = ball.owner, inArea = ox * d > HL - 16.5 && Math.abs(oz) < 20.16;
  const support = teams[att].some(q => q !== victim && q.role !== 'GK' && q.x * d > ox * d - 2 && Math.hypot(q.x - ox, q.z - oz) < 14);
  const adv = state === 'play' && card !== 'red' && !inArea && holder && holder.team === att && ox * d > 0 && (holder !== victim || support);
  if (adv) {
    logEvent('advantage', { by: offender.name, team: offender.team, card });
    flash('VENTAJA' + (card ? ' · ' + txt : ''), 1800); Sound.say(card ? 'yellow' : 'foul', 1);
    if (holder === victim) victim.stun = Math.max(victim.stun, 0.15);   // trastabilla pero sigue
    return;
  }
  Sound.whistle(1);
  Sound.say(card === 'red' ? 'red' : card ? 'yellow' : 'foul', 2);
  victim.stun = Math.max(victim.stun, 0.8);
  if (card === 'red') sendOff(offender);
  if (ox * d > HL - 16.5 && Math.abs(oz) < 20.16) penalty(att, txt);
  else freeKick(att, ox, oz, txt);
}
function nearestOf(team, x, z, noGK = true) {
  let b = null, bd = 1e9;
  for (const p of teams[team]) { if (noGK && p.role === 'GK') continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }
  return b;
}
// Cambio de jugador: con el stick, el compañero que está en esa dirección (desde el jugador actual);
// sin stick, el más cercano al balón. Tras un cambio manual no hay cambios automáticos durante un momento.
let switchLock = 0;
function switchPlayer() {
  const stick = Math.hypot(input.x, input.z) > 0.35 ? { x: input.x, z: input.z } : null;
  const from = ctrl || { x: ball.x, z: ball.z };
  let b = null, bs = -1e9;
  for (const p of teams[curSlot]) {
    if (p === ctrl || p.role === 'GK' || p.stun > 0.5) continue;
    const db = Math.hypot(p.x - ball.x, p.z - ball.z);
    // sin stick: el que antes llega al balón (suelto) o al poseedor, con ventaja para quien está entre el balón y la portería propia
    let s = -(ball.owner ? db : Math.min(db, chasePoint(p).t * 7.4)) + ((p.x - ball.x) * dirOf(curSlot) < 0 && db < 25 ? 3 : 0);
    if (stick) {
      const dx = p.x - from.x, dz = p.z - from.z, L = Math.hypot(dx, dz) || 1, dot = (dx * stick.x + dz * stick.z) / L;
      if (dot < 0.55) continue;
      s = dot * 25 - L * 0.35 - db * 0.2;
    }
    if (s > bs) { bs = s; b = p; }
  }
  if (!b && stick) { input.x = input.z = 0; return switchPlayer(); }
  if (b) { ctrl = b; switchLock = 1.2; logEvent('switch', { to: b.name, stick: stick ? 1 : 0 }); }
}

let bannerT = null;
function flash(text, ms) {
  hostEv({ k: 'f', t: String(text), ms });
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
// Movimiento con inercia: el jugador no cambia de dirección al instante. Gira menos cuanto más rápido va
// (y con balón), frena en los giros bruscos y acelera según su velocidad (pac) y agilidad (dri).
let ballTick = 0;
function accel(p, vx, vz, dt) {
  // con el balón suelto entre toques: guarda hacia dónde QUIERE ir (el próximo toque lo llevará ahí) y va a buscar el
  // balón; así para girar primero llega al balón y luego lo saca hacia el nuevo lado, en vez de dejarlo atrás.
  if (ball.owner === p && !(p.strikeT > 0) && !(p.shield > 0) && !p.holdBall && !p.holdThrow && state === 'play') {
    const t = Math.hypot(vx, vz);
    if (t > 0.5) { p.wantDir = Math.atan2(vz, vx); p._wantTick = ballTick; }
    const bx = ball.x + ball.vx * 0.15 - p.x, bz = ball.z + ball.vz * 0.15 - p.z, bd = Math.hypot(bx, bz);
    if (bd > 0.7 && p === ctrl) {
      // cambio de sentido: si el balón se aleja hacia donde ya no quiere ir, lo frena estirando la pierna (suela) en vez de
      // perseguirlo dos metros (antes un giro de 180º con balón tardaba 1,6 s)
      const bs = Math.hypot(ball.vx, ball.vz);
      const rev = t > 0.5 && bs > 0.8 && bd < 1.7 && (ball.vx * vx + ball.vz * vz) / (bs * t) < -0.3; p.fetching = t > 0.5 && (bx * vx + bz * vz) < -0.3 * bd * t;   // el balón ha quedado detrás de donde quiere ir: vuelve a por él sin frenarse
      if (rev && (p.touchT || 0) <= 0) { const k = Math.exp(-9 * dt); ball.vx *= k; ball.vz *= k; if (bs > 2.5) { p.tapT = 0.22; p.tapSide = 1; p.turnK = 1.2; } }
      const sp = t > 0.5 ? t : Math.min(2.2, bd * 1.5); vx = bx / bd * sp; vz = bz / bd * sp;   // sin joystick: se acerca andando
    } else p.fetching = false;
  }
  // con balón: si quiere ir hacia donde no está el balón (> 70º), primero frena y gira sobre él
  if (ball.owner === p && p.ballDir != null && p._bdTick === ballTick && !(p === ctrl && p.fetching)) {   // yendo a por el balón no se frena (ya va hacia él)
    const t = Math.hypot(vx, vz);
    if (t > 1) {
      const da = Math.abs(Math.atan2(Math.sin(Math.atan2(vz, vx) - p.ballDir), Math.cos(Math.atan2(vz, vx) - p.ballDir)));
      if (da > 1.2) { const cap = clamp(2.2 + st(p, 'dri') / 60 - (da - 1.2) * 0.8, 1.4, t) / t; vx *= cap; vz *= cap; }
    }
  }
  moveVelocity(p, vx, vz, p.balanceT > 0 ? dt * 0.4 : dt, ball.owner === p, p === ctrl && !autoplay ? 1.5 : 1);   // desequilibrado: reacciona con menos fuerza
}
// All facing, gait and action timers belong to simulation, including headless matches.
function stepPlayer(p, dt) {
  const sp = Math.hypot(p.vx, p.vz), o = ball.owner;
  const jockey = o && o.team !== p.team && p.role !== 'GK' && Math.hypot(o.x-p.x,o.z-p.z)<7 && sp<6.8;
  const watch = p.role === 'GK' && p.gkReady && o !== p;
  const receiving=!o&&ball.target===p&&!p.recvManual&&Math.hypot(p.x-ball.x,p.z-ball.z)<3.5;
  if (!(p.strikeT>0)&&!(p.strikeRecover>0)&&(sp > 0.3 || jockey || watch || receiving) && p.stun <= 0 && p.diveT <= 0 && !(p.getUpT > 0) && !(p.tackleT > 0)) {
    const a = (watch || receiving) ? Math.atan2(ball.z-p.z,ball.x-p.x) : jockey ? Math.atan2(o.z-p.z,o.x-p.x) : Math.atan2(p.vz,p.vx);
    const delta = Math.atan2(Math.sin(a-p.face), Math.cos(a-p.face));
    p.face += delta * (1-Math.exp(-dt*(watch || jockey || receiving ? 12 : o===p ? 11 : 13)));
  }
  // Phase follows distance travelled: planted feet no longer keep running while stationary.
  if (sp > 0.15) p.phase += dt * sp * stepRate(sp);
  tickTimers(p, dt);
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

// adónde correr para llegar al balón suelto antes (no detrás de él)
function chasePoint(p) { return ball.owner ? { x: ball.x, z: ball.z, t: 0 } : interceptPoint(ball, p, 7.4 * spd(p), G); }

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1;
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / L, 0, 1);
  return [Math.hypot(px - ax - vx * t, pz - az - vz * t), t];
}
// margen de la línea de pase: >0 = ningún rival llega a cortarla
function laneClear(team, ax, az, bx, bz, lofted) {
  // raso: margen en tiempo (support.passMargin, calibrado con el motor) pasado a metros a 6 m/s
  if (!lofted) return clamp(passMargin(ax, az, bx, bz, teams[1 - team]) * 6, -9, 9);
  const L = Math.hypot(bx - ax, bz - az); let m = 9;
  for (const o of teams[1 - team]) {
    const [dd, t] = segDist(o.x, o.z, ax, az, bx, bz);
    if (t < 0.03) continue;
    if (lofted && t < 0.85) continue;              // por alto sólo importa la llegada
    m = Math.min(m, dd - 0.8 - 0.28 * t * L);
  }
  return m;
}
function openness(t) { let m = 99; for (const o of teams[1 - t.team]) m = Math.min(m, Math.hypot(o.x - t.x, o.z - t.z)); return m; }
function goalAngle(p) {
  const d = dirOf(p.team), dx = Math.max(0.5, (d * HL - p.x) * d);
  return Math.abs(Math.atan2(GOAL_W - p.z * d, dx) - Math.atan2(-GOAL_W - p.z * d, dx));
}
function teamTactic(team) { return TACTICS[team === 0 ? tactic : 'balanced'] || TACTICS.balanced; }
function aiDecide(p) {
  const d = dirOf(p.team), gx = d * HL, x = p.x * d, ol = offLine(p.team), T = teamTactic(p.team);
  const [opp, od] = nearestOpp(p), press = clamp((4 - od) / 3, 0, 1);
  const cpu = p.team === 1, noise = () => rnd(0, cpu ? 1.6 - diff.cpuShot : 0.6);
  let best = { s: -1e9 };
  const dbg = window.__decLog ? [] : null;   // diagnóstico (tools/decisiones.cjs): candidatos y su puntuación
  const consider = (s, f, info) => { const nz = noise(); if (dbg) dbg.push({ ...info, s: +s.toFixed(2), nz: +nz.toFixed(2) }); s += nz; if (s > best.s) best = { s, f, info }; };
  // tiro
  const distGoal = Math.hypot(gx - p.x, p.z);
  if (x > HL - 32) {
    let block = 0;
    for (const o of teams[1 - p.team]) if (o.role !== 'GK') { const [dd, t] = segDist(o.x, o.z, p.x, p.z, gx, 0); if (dd < 1.4 && t > 0.05) block++; }
    const xg = goalAngle(p) * (0.6 + st(p, 'sho') / 160) - block * 0.12 - (distGoal > 22 ? 0.12 : 0);
    // tipo de tiro como lo elegiría un jugador: vaselina si el portero ha salido mucho, rosca desde la frontal o en
    // diagonal con buen disparo, raso de cerca; si no, normal
    const gk = teams[1 - p.team].find(q => q.role === 'GK'), gkOut = gk ? (HL - gk.x * d) : 0;
    const kind = gk && gkOut > 5 && distGoal > 11 && distGoal < 26 && Math.hypot(gk.x - p.x, gk.z - p.z) > 4 ? 'chip'
      : distGoal > 15 && distGoal < 25 && st(p, 'sho') >= 75 && Math.random() < 0.55 ? 'finesse'
      : distGoal < 12 && Math.random() < 0.4 ? 'low' : 'normal';
    consider(xg * 14 - 1.2 + (distGoal > 20 && distGoal < 31 && block === 0 ? 1.3 + (st(p, 'sho') - 75) * 0.03 : 0) + (distGoal < 11 ? 2 : 0) + (kind === 'chip' ? 0.6 : 0), () => doShot(p, clamp(distGoal / 26, 0.35, 0.9) + rnd(-0.1, 0.1), clamp(-p.z * d / 6, -1, 1) * 0.3 + rnd(-0.85, 0.85), kind), { k: 'tiro', dist: +distGoal.toFixed(1), block, kind });
  }
  // pases
  for (const t of teams[p.team]) {
    if (t === p || t.stun > 0) continue;
    const L = Math.hypot(t.x - p.x, t.z - p.z); if (L < 5 || L > 48) continue;
    if (t.x * d > ol + 0.3 && t.x * d > x) continue;             // estaría en fuera de juego
    const sw = Math.abs(t.z - p.z) > 24 && L > 22 && Math.sign(t.z) !== Math.sign(p.z) && t.x * d > x - 8;   // cambio de banda
    const lofted = L > 38 || sw || (Math.abs(p.z) > 15 && x > HL - 26 && Math.abs(t.z) < 14);
    // se evalúa el pase que de verdad saldría: desde el BALÓN (no desde el cuerpo: el que presiona está pegado al balón),
    // al punto que elegirá passTo (adelantado o al pie), con los rivales donde estarán y la presión al recibir
    const pt = passPoint(p, t, lofted), tx = pt.tx * d, prog = tx - x;
    const pl = lofted ? null : passLane(ball.x, ball.z, pt.tx, pt.tz, teams[1 - p.team]);
    const air = lofted ? airContest(pt.tx, pt.tz, pt.airT(Math.hypot(pt.tx - ball.x, pt.tz - ball.z)), teams[1 - p.team], t) : 0;
    const clr = lofted ? clamp(air * 6, -9, 9) : clamp(pl.lane * 6, -9, 9), op = openness(t);
    const recv = lofted ? air : pl.recv;
    // centro al área desde la banda: en el área siempre hay defensas, así que se admite una llegada disputada (el remate
    // se lo juegan en el salto); cuenta cuántos compañeros atacan el área frente a cuántos defensores hay
    const cross = lofted && Math.abs(p.z) > 15 && x > HL - 26 && tx > HL - 17 && Math.abs(pt.tz) < 11;
    if (clr < (cross ? -4.5 : -1.5)) continue;
    // (la presión empuja a soltarla sólo si la línea está abierta: antes sumaba +1,5 también a pases tapados)
    let sc = (prog > 0 ? prog * 0.17 * T.prog : prog * 0.3 * T.back) + Math.min(op, 7) * 0.2 * T.safe + clamp(clr, -1.5, 2.5) * 0.9 * T.safe - L * 0.025 * T.safe - (lofted ? 1.0 * T.safe : 0) + press * (clr > 0 ? 1.5 : 0.3) - 0.6
      + clamp(recv, -1, 0.6) * 1.6 * T.safe;                     // el receptor podrá controlar y seguir (o le entran al recibir)
    sc += Math.min(0, clr) * (T.safe - 1) * 4;                    // posesión: no arriesga una línea tapada
    const wall = t.runWhy === 'pared' && t.runT > 0 && t.x * d > x + 1;   // pared: el que acaba de pasar ya corre por delante
    if (t === p.lastFrom && !wall) sc -= 1.8;                     // evitar la devolución inmediata (salvo la pared)
    if (t.role === 'GK') sc -= 4;
    if (tx > HL - 18 && Math.abs(t.z) < 16) sc += 1.4;            // compañero en el área
    if (cross) {                                                  // centro: mejor cuantos más rematadores hay en el área
      let inBox = 0, defBox = 0;
      for (const q of teams[p.team]) if (q !== p && q.x * d > HL - 18 && Math.abs(q.z) < 12) inBox++;
      for (const q of teams[1 - p.team]) if (q.role !== 'GK' && q.x * d > HL - 18 && Math.abs(q.z) < 12) defBox++;
      sc += 0.8 + (inBox >= 2 ? 1.6 : inBox ? 0.4 : -1.5) + Math.min(inBox, 3) * 0.55 - Math.max(0, defBox - inBox) * 0.25 + (x > HL - 14 ? 0.5 : 0) - Math.min(0, clr) * 0.6 + ((st(t, 'phy') || 70) - 70) * 0.01;
    }
    if (p.role === 'GK' || p.role === 'DF') sc += prog > 0 ? 0.3 : 0;
    consider(sc, () => passTo(p, t, lofted), { k: sw ? 'cambio' : cross ? 'centro' : lofted ? 'alto' : prog < -4 ? 'atras' : 'pie', to: t.name, L: +L.toFixed(1), prog: +prog.toFixed(1), clr: +clr.toFixed(2), recv: +recv.toFixed(2), op: +op.toFixed(1), press: +press.toFixed(2) });
    // al espacio: el punto de encuentro que elegiría el pase al hueco (carrera del compañero contra el rival más rápido)
    if (t.role !== 'GK' && t.role !== 'DF' && t.x * d > x + 2 && t.x * d > ol - 7 && t.x * d < ol + (Math.random() < 0.12 ? 1.6 : 0.3) && L < 40) {
      const tp = throughPoint(p, t);
      if (tp.sc > -0.1) consider(1.2 + T.through + Math.min(tp.sc, 1) * 2.5 + (tp.tx * d - x) * 0.09 + (st(p, 'pas') - 70) * 0.03 - (t.runCd > 0 || t.runT > 0 ? 0 : 0.3) + (t.runWhy === 'pared' && t.runT > 0 ? 0.7 : 0),
        () => doThrough(p, null, t), { k: t.runWhy === 'pared' && t.runT > 0 ? 'pared' : 'hueco', to: t.name, sc: +tp.sc.toFixed(2) });
    }
  }
  // despeje: apretado cerca de su área, la revienta lejos (hacia arriba y a la banda); así hay balones divididos y bandas
  if (x < -HL + 28 && p.role !== 'GK' && od < 3.2) {
    const side = Math.sign(p.z || rnd(-1, 1)) || 1;
    consider(press * 2.6 + (x < -HL + 18 ? 0.8 : -0.4) - (p.role === 'FW' ? 1 : 0) - 0.6, () => strike(p, 'pass', () => { kick(p, d * rnd(16, 22), rnd(7, 10), side * rnd(5, 11), 0.9); logEvent('clear', { by: p.name, team: p.team }); }), { k: 'despeje' });
  }
  // conducir hacia el espacio
  let space = 30;
  for (const o of teams[1 - p.team]) {
    const ox = (o.x - p.x) * d, oz = o.z - p.z, dd = Math.hypot(ox, oz);
    if (ox > -1 && Math.abs(Math.atan2(oz, ox)) < 0.9) space = Math.min(space, dd);
  }
  // lo que se gana conduciendo: el espacio libre por delante, pero nunca más que lo que queda hasta ~9 m de la portería
  // (antes junto a la línea de fondo "espacio 30 m" valía como en campo abierto y conducía en vez de tirar o pasar)
  const adv = clamp(Math.min(space - 1.5, distGoal - 9), 0, 15);
  consider(adv * 0.22 + T.carry + (st(p, 'dri') - 70) * 0.04 - press * 2.2 + (x < HL - 16 ? 0.8 : -0.5) + (p.role === 'DF' && x > -10 ? -0.8 : 0), () => { p.carry = 0.9; }, { k: 'conducir', space: +space.toFixed(1) });
  // regate ante la presión
  // regate: el resultado del amago no es azar (startSkill): la IA sabe si con ese rival, a esa distancia, le sale
  if (opp && od < 2.6 && p.skillCd <= 0) {
    // se gana al rival más cercano, pero si otro cubre la salida (a < 4 m) el regate acaba en sus pies (robado_tras regate)
    const ahead = ((opp.x - p.x) * d) > -0.5, win = skillWins(p, opp, od);
    let cover = 0; for (const o of teams[1 - p.team]) if (o !== opp && o.role !== 'GK') { const dq = Math.hypot(o.x - p.x, o.z - p.z); if (dq < 4.5) cover += (4.5 - dq) / 4.5; }
    consider(win ? 1.4 + (st(p, 'dri') - 70) * 0.05 + (ahead ? 0.6 : 0) + (x > HL - 30 ? 0.5 : 0) : -2, () => startSkill(p), { k: 'regate', win, cover: +cover.toFixed(2) });
  }
  // proteger: de espaldas al rival, ganando tiempo hasta que aparezca una opción
  if (opp && od < 2.4) consider(0.15 + press * 1.1 + (st(p, 'dri') - 70) * 0.02 + (p.role === 'FW' ? 0.4 : 0) - (x > HL - 25 ? 0.6 : 0), () => { p.shield = 0.7; p.carry = 0; }, { k: 'proteger' });
  // esperar el desmarque: sin presión y con un compañero arrancando hacia el espacio, aguantar un momento
  if (od > 4.5) {
    const runner = teams[p.team].some(t => t !== p && t.role !== 'GK' && t.vx * d > 4 && t.x * d > x && t.x * d < ol + 0.3);
    consider(0.6 + (runner ? 1.0 : 0) - (x > HL - 22 ? 0.8 : 0), () => { p.wait = 0.5; p.carry = 0; }, { k: 'esperar', runner });
  }
  // despejar: en campo propio, encimado y sin nada mejor, balón largo hacia la banda (lejos de la portería propia)
  if (x < -HL + 30 && od < 2.6 && p.role !== 'FW') consider(-0.6 + press * 1.6 + (x < -HL + 18 ? 0.8 : 0), () => { const sz = Math.sign(p.z) || 1; p.face = Math.atan2(sz * 0.55, d); doPass(p, { x: d, z: sz * 0.55 }, true, 0.95); }, { k: 'despejar' });
  if (dbg) {   // foto de la decisión: posiciones, velocidades, orientación, candidatos y elegido
    const snap = q => ({ n: q.name, t: q.team, x: +q.x.toFixed(1), z: +q.z.toFixed(1), vx: +q.vx.toFixed(1), vz: +q.vz.toFixed(1) });
    window.__decLog.push({ t: +clock.toFixed(2), by: p.name, team: p.team, d, x: +p.x.toFixed(1), z: +p.z.toFixed(1), face: +p.face.toFixed(2), vx: +p.vx.toFixed(1), vz: +p.vz.toFixed(1),
      od: +od.toFixed(1), opp: opp && opp.name, cands: dbg, pick: best.info || null, players: players.map(snap) });
    if (window.__decLog.length > 4000) window.__decLog.shift();
  }
  if (best.f) {
    const k = best.info && best.info.k, shot = k === 'tiro' || k === 'despejar';
    if (['conducir', 'esperar', 'proteger', 'regate', 'tackle'].includes(k)) best.f();
    else {const receiver=teams[p.team].find(q=>q.name===best.info?.to);strike(p,shot?'shot':'pass',best.f,false,receiver?{x:receiver.x-p.x,z:receiver.z-p.z}:null);}
  }
}
function ownerAI(p, dt) {
  const d = dirOf(p.team), gx = d * HL;
  const sm = spd(p);
  p.think -= dt; p.carry = (p.carry || 0) - dt; p.shield = (p.shield || 0) - dt; p.wait = (p.wait || 0) - dt;
  if (state === 'freeze') {
    accel(p, 0, 0, dt);
    if (p.think <= 0) {
      p.think = 0.5;
      const distGoal = Math.hypot(gx - p.x, p.z);
      if (setPiece === 'pen') { doShot(p, rnd(0.55, 0.85), rnd(-0.95, 0.95)); return; }
      if (setPiece === 'fk' && distGoal < 28 && Math.random() < 0.7) { doShot(p, rnd(0.62, 0.85), rnd(-1, 1), Math.random() < 0.6 ? 'finesse' : 'normal'); return; }
      if (setPiece === 'corner') {
        const tg = teams[p.team].filter(q => q !== p && q.role !== 'GK' && Math.abs(q.x - gx) < 16).sort(() => Math.random() - 0.5)[0];
        if (tg) { passTo(p, tg, true); return; }
      }
      if (setPiece === 'ko') {
        const back = teams[p.team].filter(q => q !== p && q.role === 'MF').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        if (back) { passTo(p, back, false); return; }
      }
      aiDecide(p);
    }
    return;
  }
  if (p.think <= 0) { p.think = rnd(0.25, 0.45) * (p.carry > 0 ? 1.4 : 1) * teamTactic(p.team).tempo; aiDecide(p); if (ball.owner !== p) return; }
  if (p.shield > 0) {                     // proteger: de espaldas al rival más cercano, alejándose despacio
    const [o] = nearestOpp(p); if (o) { const ax = p.x - o.x, az = p.z - o.z, m = Math.hypot(ax, az) || 1; steer(p, p.x + ax / m * 3, clamp(p.z + az / m * 3, -HW + 2, HW - 2), 1.6, dt); p.face = Math.atan2(az, ax); return; }
  }
  if (p.wait > 0) { steer(p, p.x + d * 2, p.z, 2.2, dt); return; }   // esperar el desmarque: avanza al paso
  // conducción: hacia la portería, esquivando rivales que tiene delante
  let tx = gx, tz = p.z * 0.55;
  if (Math.abs(p.z) > 14 && p.x * d < HL - 22) tz = p.z;           // por la banda, hacia arriba
  for (const o of teams[1 - p.team]) {
    const ox = (o.x - p.x) * d, oz = o.z - p.z, dd = Math.hypot(ox, oz);
    if (dd < 7 && ox > -1) tz -= Math.sign(oz || 1) * (7 - dd) * 1.6;
  }
  steer(p, tx, clamp(tz, -HW + 2.5, HW - 2.5), (p.carry > 0 && Math.hypot(tx - p.x, tz - p.z) > 0 ? 6.0 : 5.4) * sm * (0.9 + st(p, 'dri') / 700), dt);
}

function keeperAI(p, dt) {
  const d = dirOf(p.team), gx = -d * HL, line = -d * (HL - 0.8), gkS = st(p, 'gk');
  p.saveCd -= dt;
  if (ball.owner === p) {
    p.gkReady = false; p.hold += dt; accel(p, 0, 0, dt); p.face = d > 0 ? 0 : Math.PI;
    // con el balón en los pies (cesión) no se duerme: si viene un rival, la quita ya; nunca se queda parado esperando la entrada
    let near = 99; for (const q of teams[1 - p.team]) near = Math.min(near, Math.hypot(q.x - p.x, q.z - p.z));
    const wait = p.holdBall ? 1.4 : near < 5 ? 0.12 : near < 10 ? 0.4 : 0.9;
    if (state === 'play' && p.hold > wait) {
      p.hold = 0;
      const short = bestReceiver(p, { x: d, z: 0 }, false);
      const shortFree = short && !teams[1 - p.team].some(q => Math.hypot(q.x - short.x, q.z - short.z) < 4);
      if (!p.holdBall && near >= 7 && shortFree && Math.hypot(short.x - p.x, short.z - p.z) < 30) doPass(p, { x: short.x - p.x, z: short.z - p.z }, false);
      else if (!p.holdBall) { let dz = p.z > 0 ? 0.55 : -0.55; for (const q of teams[1 - p.team]) { const qx = (q.x - p.x) * d, qz = q.z - p.z; if (qx > -1 && qx < 7 && Math.abs(qz - dz * qx) < 2.2) dz = qz > 0 ? -1.1 : 1.1; } strike(p, 'shot', () => doPass(p, { x: d, z: dz }, true, rnd(0.8, 1))); logEvent('gk_clear', { by: p.name, near: +near.toFixed(1) }); }
      else if (p.holdBall && short && Math.hypot(short.x - p.x, short.z - p.z) < 28 && Math.random() < 0.55) doPass(p, { x: short.x - p.x, z: short.z - p.z }, false);
      else {
        // despeje con las manos hacia donde no haya un rival tapando la salida
        let dz = rnd(-0.5, 0.5);
        for (const q of teams[1 - p.team]) { const qx = (q.x - p.x) * d, qz = q.z - p.z; if (qx > 0 && qx < 6 && Math.abs(qz - dz * qx) < 1.6) dz = qz > 0 ? -0.9 : 0.9; }
        const dzz = dz, pw = rnd(0.6, 1); strike(p, 'shot', () => doPass(p, { x: d, z: dzz }, true, pw), true);   // de volea: suelta el balón y lo golpea
      }
    }
    return;
  }
  p.hold = 0;
  // Colocación: sobre la línea balón-centro de la portería, sale más cuanto más lejos está el balón
  const bx = ball.x - gx, bz = ball.z, bd = Math.hypot(bx, bz) || 1;
  const off = clamp(bd * 0.08, 0.7, 5);
  let tx = gx + bx / bd * off, tz = clamp(bz / bd * off * 1.6, -GOAL_W + 0.5, GOAL_W - 0.5), sp = 5.5;
  p.gkReady = bd < 34 && p.diveT <= 0;
  const ab = keeperAbility(gkS);
  // Mano a mano: sale a tapar el ángulo si no hay defensas por delante y se lanza a los pies si llega
  const o = ball.owner;
  if (o && o.team !== p.team && Math.hypot(o.x - gx, o.z) < 17 && Math.abs(o.z) < 14) {
    const cover = teams[p.team].some(q => q !== p && q.x * d < o.x * d - 0.5 && Math.abs(q.z - o.z) < 4 && Math.hypot(q.x - o.x, q.z - o.z) < 9);
    if (!cover) {
      tx = o.x - d * 1.2; tz = o.z; sp = 6 + gkS / 40;
      const bd2 = Math.hypot(ball.x - p.x, ball.z - p.z);
      if (bd2 < 1.9 && Math.hypot(ball.x - o.x, ball.z - o.z) > 0.55 && p.tackleT <= 0 && p.recoverT <= 0) { startTackle(p, 'slide'); return; }
    }
  }
  // Estirada en curso: el cuerpo recorre la distancia prevista y luego cae; después se levanta
  if (p.dive && p.diveT > 0) {
    p.dive.el += dt;
    if (p.dive.moved < p.dive.travel) { const step = Math.min(Math.abs(p.dive.vz) * dt, p.dive.travel - p.dive.moved); p.dive.moved += step; p.vz = Math.sign(p.dive.vz) * step / dt; p.vx = 0; }
    else { p.vz *= 0.7; p.vx *= 0.7; }
    return;
  }
  if (p.dive && p.diveT <= 0) { p.dive = null; p.getUpT = 0.45; }
  if (p.getUpT > 0) { p.gkReady = false; accel(p, 0, 0, dt); return; }
  // ¿Tiro hacia su portería? Dónde y a qué altura cruza su línea
  const toward = -d * ball.vx;
  let cross = null;
  if (!o && toward > 5) {
    const atGoal = crossing(ball, gx);
    if (atGoal && Math.abs(atGoal.z) < GOAL_W + 1.2 && atGoal.y < GOAL_H + 1) cross = crossing(ball, p.x);
  }
  if (cross && cross.t < 1.8) {
    p.react = (p.react || 0) + dt;
    const rt = ab.reaction + (p.team === 1 ? diff.gkReact : 0) + (p.gkReady ? 0 : 0.06) + (Math.hypot(p.vx, p.vz) > 2 ? 0.08 : 0);   // en marcha (siguiendo un centro) tarda más en impulsarse
    if (p.react >= rt) {
      // Penalti: el portero tiene que adivinar un lado antes de ver el tiro
      let pc = cross;
      const ro = ball.restartOrigin;
      if (ro?.kind === 'pen' && ro.team !== p.team) {
        if (p.penFor !== ro) { p.penFor = ro; const r = Math.random(); p.penGuess = r < 0.1 ? 0 : r < 0.55 ? -1 : 1; }
        const side = Math.abs(cross.z - p.z) < 0.8 ? 0 : Math.sign(cross.z - p.z);
        if (side !== p.penGuess) pc = { ...cross, z: p.z + p.penGuess * 2.6 };
        logEvent('penGuess', { by: p.name, guess: p.penGuess, side });
      }
      const plan = planSave(p, pc, ab, cross.t);
      if (plan.kind === 'step') { tz = plan.z; tx = p.x; sp = 5.2; }
      else {
        p.dive = { ...plan, el: 0, moved: 0 }; p.diveT = 0.75; p.gkReady = false;
        p.diveHigh = plan.height === 'high'; p.diveLow = plan.height === 'low';
        p.diveDir = Math.sign(plan.dir * Math.cos(p.face)) || 1;
        logEvent('dive', { by: p.name, team: p.team, height: plan.height, travel: +plan.travel.toFixed(2) });
        return;
      }
    }
  } else p.react = 0;
  // Centros: sale a por el balón aéreo si va a caer en el área pequeña y es el que mejor llega
  if (!o && ball.y > 1.2 && toward > -2) {
    const L = ballLanding();
    if (Math.abs(L.x - gx) < 8 && Math.abs(L.z) < 9 && nearestOf(p.team, L.x, L.z, false) === p) { tx = L.x; tz = L.z; sp = 7.5; }
  }
  // Balón suelto en el área: sale a por él
  const inBox = Math.abs(ball.x - line) < 16 && Math.abs(ball.z) < 18;
  if (!o && inBox && nearestOf(p.team, ball.x, ball.z, false) === p && Math.hypot(ball.vx, ball.vz) < 13) { tx = ball.x; tz = ball.z; sp = 7; }
  steer(p, tx, tz, sp, dt);
}

// Todo toque pasa por aquí: doble toque del sacador, fuera de juego y registro del último toque.
// Devuelve false si el toque ha parado el juego.
function touchBall(p) {
  if (secondTouch(p)) return false;
  touchRestart(p);
  if (state === 'play' && ball.offsideSet && ball.offsideSet.includes(p)) {
    ball.offsideSet = null; ball.offside = null; logEvent('offside', { who: p.name, team: p.team });
    Sound.whistle(1); officials.flag(p.x); freeKick(1 - p.team, p.x, p.z, '🚩 FUERA DE JUEGO'); Sound.say('offside', 2); return false;
  }
  ball.offsideSet = null; ball.offside = null; ball.last = p.team; ball.lastTouch = p;
  return true;
}
// Posesión: sólo por un control real del balón (how: 'foot' | 'chest' | 'hands' | 'feet' para el portero con los pies)
function takeBall(p, how = 'foot') {
  const prevLast = ball.last, prevFrom = ball.flightFrom;
  const incoming = Math.hypot(ball.vx,ball.vz), ivx=ball.vx, ivz=ball.vz, aerial=ball.y>0.9;
  if (!touchBall(p)) return false;
  logEvent('control', { who: p.name, team: p.team, how, speed: +Math.hypot(incoming, ball.vy).toFixed(1), y: +ball.y.toFixed(2) });
  if (p.role === 'GK') p.holdBall = how === 'hands';
  // buen pase: llega al compañero en campo rival tras recorrer distancia
  if (prevLast === p.team && prevFrom && p.role !== 'GK' && Math.abs(p.x - prevFrom.x) > 18 && p.x * dirOf(p.team) > 10) Sound.say('goodpass', 1);
  else if (prevLast !== p.team && p.role !== 'GK' && state === 'play' && Math.random() < 0.5) Sound.say('steal', 1);
  if (prevLast !== p.team) { lastTurnover = clock; if (state === 'play' && p.role !== 'GK') msOf(p).t++; }
  else if (ball.lastP && ball.lastP !== p && ball.lastP.info) msOf(ball.lastP).pc++;
  ball.offside = null; ball.shot = false; ball.flightFrom = null;
  ball.owner = p; ball.target = null; ball.curl = 0; ball.last = p.team; ball.vx = ball.vy = ball.vz = 0;
  p.lastFrom = prevLast === p.team && ball.lastP !== p ? ball.lastP : null;
  p.strikeAim=null;p.strikeFacing=null;p.strikeRecover=0;p.strikeContact=null;
  p.gotAt = simT; p._bdTick = -9;      // dirección del balón: se recalcula al recibir
  p.controlT = p.role === 'GK' ? 0 : clamp(0.12 + incoming / 110 - st(p,'dri')/900,0.08,0.34);
  p.controlKind=aerial?'chest':'foot';
  if(aerial&&p.role!=='GK')p.controlT=Math.max(0.26,p.controlT);
  p.touchT = p.controlT;
  if (p.role !== 'GK') { const cushion=clamp(0.28-st(p,'dri')/500,0.08,0.2); ball.vx=ivx*cushion; ball.vz=ivz*cushion; }
  p.recvAssist=0;p.recvCancel=0;p.recvManual=false;p.recvStick=null;
  if(p===ctrl)input.press=false;
  p.think = rnd(0.4, 0.65); p.runTo = null;
  if (p.role !== 'GK') setCtrl(p);
  else { p.hold = 0; if (p.holdBall && state === 'play') setCtrl(p); }   // tu portero: lo manejas tú mientras tiene el balón en las manos
  return true;
}

// La IA mete el pie cuando el balón está a su alcance y por delante. Antes de decidir tarda su tiempo de reacción
// (defensa y dificultad). Sólo entra si el pie llega antes al balón que a la pierna; en Fácil se equivoca más.
// portero con el balón dentro de su área: nadie le hace entrada (antes la IA se la robaba y marcaba a puerta vacía)
const keeperSafe = o => o && o.role === 'GK' && o.x * dirOf(o.team) < -HL + 16.5 && Math.abs(o.z) < 20.16;
function aiTackle(p, o, dt) {
  if (keeperSafe(o)) { p.tackleRead = 0; return false; }
  if (p.tackleT > 0 || p.recoverT > 0 || o.immune > 0) { p.tackleRead = 0; return false; }
  const bd = Math.hypot(ball.x - p.x, ball.z - p.z);
  if (bd > 1.45 && bd < 3.2 && ball.y < 0.6) return aiSlide(p, o, dt, bd);
  if (bd > 1.45 || ball.y > 0.6) { p.tackleRead = 0; return false; }
  p.tackleRead = (p.tackleRead || 0) + dt;
  const need = 0.34 - st(p, 'def') / 450 + (p.team === 1 ? diff.react : 0.05);
  if (p.tackleRead < need) return false;
  p.tackleRead = 0;
  // lee la jugada donde estará en la ventana de contacto (~0.13 s), no donde está ahora
  const la = 0.13, fb = { x: ball.x + ball.vx * la, z: ball.z + ball.vz * la, y: ball.y };
  const fo = { x: o.x + o.vx * la, z: o.z + o.vz * la, face: o.face };
  const fp = { x: p.x + p.vx * la * 0.5, z: p.z + p.vz * la * 0.5 };
  const probe = { ...fp, face: Math.atan2(fb.z - fp.z, fb.x - fp.x) };
  const r = tackleContact({ kind: 'poke', foot: footPoint(probe, 'poke', 0.2), tackler: probe, ball: fb, victim: fo });
  const err = p.team === 1 ? diff.err : 0.08;
  if (r.hit === 'ball') return startTackle(p, 'poke');   // el pie llega al balón antes que al cuerpo
  // error de lectura: una vez por acercamiento (no una tirada cada pocos fotogramas) y sólo con el balón casi a su alcance
  const near = Math.hypot(fb.x - fp.x, fb.z - fp.z) < TACKLE.poke.reach + 0.25;
  if (r.hit === 'player' && near && Math.random() < err * 0.5) return startTackle(p, 'poke');
  p.tackleRead = -0.8;
  return false;
}
// Plancha de la IA: a 1,5-3,2 m, se tira al suelo sólo si, deslizando hacia donde estará el balón, el pie llega a él
// antes que al cuerpo del rival (de frente o de lado; por detrás sería falta). Sin tirada de azar en el acierto.
let simT = 0;                          // tiempo de simulación (avanza también en Entrenamiento, donde el reloj está parado)
function aiSlide(p, o, dt, bd) {
  if (simT - (o.gotAt ?? -99) < 0.6) return false;
  // no se lanza contra quien le encara conduciendo (le basta con soltarla o amagar): espera y entra de pie.
  // Sí de lado, por detrás del balón cuando se lo adelanta, o con el balón separado del pie
  const ux = p.x - o.x, uz = p.z - o.z, L = Math.hypot(ux, uz) || 1;
  if ((o.vx * ux + o.vz * uz) / L > 2 && Math.hypot(ball.x - o.x, ball.z - o.z) < 1.0) return false;            // no en el primer toque: se le encima, no se le barre al llegar
  p.slideRead = (p.slideRead || 0) + dt;
  if (p.slideRead < 0.45 - st(p, 'def') / 400 + (p.team === 1 ? diff.react : 0.05)) return false;
  p.slideRead = 0;
  // dos lecturas (0,25 y 0,4 s): sólo se tira si en ambas el pie llega antes al balón (margen ante un cambio de ritmo)
  let face = 0;
  for (const la of [0.25, 0.4]) {
    const fb = { x: ball.x + ball.vx * la, z: ball.z + ball.vz * la, y: ball.y }, fo = { x: o.x + o.vx * la, z: o.z + o.vz * la, face: o.face };
    const f = Math.atan2(fb.z - p.z, fb.x - p.x), go = Math.min(1.7, Math.max(0, Math.hypot(fb.x - p.x, fb.z - p.z) - 1.1));
    const probe = { x: p.x + Math.cos(f) * go, z: p.z + Math.sin(f) * go, face: f };
    const r = tackleContact({ kind: 'slide', foot: footPoint(probe, 'slide', 0.3), tackler: probe, ball: fb, victim: fo });
    if (r.hit !== 'ball' || r.dBody < 0.35) return false;
    if (la === 0.25) face = f;
  }
  // último hombre: si falla se queda en el suelo y el rival se va solo; sólo si el rival ya le iba a superar
  const d = dirOf(p.team), behind = teams[p.team].some(q => q !== p && q.role !== 'GK' && q.x * d < p.x * d - 2);
  if (!behind && Math.random() < 0.6) return false;
  p.face = face; return startTackle(p, 'slide');
}
function fieldAI(p, dt, ch) {
  const d = dirOf(p.team), o = ball.owner, poss = o ? o.team : -1;
  const sm = spd(p);
  if (ball.target === p && !o) { steerReceiver(p,dt); return; }
  if (o && o.holdBall && o.team !== p.team) {      // deja sacar al portero: se aparta a 6 m
    const ax = p.x - o.x, az = p.z - o.z, L = Math.hypot(ax, az) || 1;
    if (L < 6) { steer(p, o.x + ax / L * 7, o.z + az / L * 7, 5 * sm, dt); return; }
  }
  if (p.runTo && p.runTo.t > 0) { p.runTo.t -= dt; steer(p, p.runTo.x, p.runTo.z, 8 * sm, dt); return; }
  if (ch.press2 === p && !o) { const l = chasePoint(p); steer(p, l.x, l.z, 7.6 * sm, dt); return; }
  if (ch.press === p) {
    if (o && aiTackle(p, o, dt)) return;
    if (o) { // entra por delante (lado de su portería), sin lanzarse por detrás
      const k = clamp(Math.hypot(o.x - p.x, o.z - p.z) / 6, 0, 1);
      steer(p, o.x + o.vx * 0.3 - d * (0.9 + k), o.z + o.vz * 0.3, (k > 0.4 ? 7.6 : 6.2) * sm, dt);
    } else { const l = chasePoint(p); steer(p, l.x, l.z, 7.8 * sm, dt); }
    return;
  }
  if (ch.cover === p && o) { // cubre entre el balón y la portería
    const gx = -d * HL, vx = gx - o.x, vz = -o.z, L = Math.hypot(vx, vz) || 1;
    steer(p, o.x + vx / L * 9, o.z + vz / L * 9, 7 * sm, dt); return;
  }
  const bx = ball.x * d, ol = offLine(p.team), attacking = poss === p.team || (poss === -1 && !!ball.target && ball.target.team === p.team);
  const system = p.team === 0 ? tactic : 'balanced';
  const target = shapeTarget(p.role,p.idx,bx,ball.z*d,attacking,ol,system);
  let lx = target.x, lz = target.z*d, speed = attacking ? 5.7 : 6.3;
  const job = attacking && ch.plan && ch.plan.get(p);
  if (job) {
    // la línea se mueve: si se ha quedado por delante del penúltimo defensor, frena y vuelve (no espera el pase en fuera)
    let jx = job.x; const lineNow = offLine(p.team);
    if (p.x * d > lineNow - 0.6 && p.x * d > ball.x * d) jx = (lineNow - 2) * d;
    steer(p, jx, job.z, Math.min(job.v, 7.8) * sm * (Math.hypot(jx - p.x, job.z - p.z) < 1.2 ? 0.4 : 1), dt); p.job = job.why; return;
  }
  p.job = null;
  if (!supportOn && attacking && o && ch.support.includes(p)) {     // comportamiento anterior (sólo para comparar en pruebas)
    const side = Math.sign(forms[p.team][p.idx][2] * d - o.z || (p.idx%2 ? -1 : 1));
    lx = o.x*d + (p.role === 'DF' ? -9 : p.role === 'FW' ? 8 : -3);
    lz = o.z + side * TACTICS[system].support;
  }
  if (!attacking && o && p.role === 'DF') {
    const zoneX = lx*d, threats = teams[1-p.team].filter(a=>a!==o && a.role!=='GK' && Math.abs(a.z-lz)<8 && a.x*d < bx+12);
    const mark = threats.sort((a,b)=>Math.hypot(a.x-zoneX,a.z-lz)-Math.hypot(b.x-zoneX,b.z-lz))[0];
    if (mark && Math.hypot(mark.x-zoneX,mark.z-lz)<12) { lx=Math.min(lx,mark.x*d-1.6); lz=lz*0.4+mark.z*0.6; }
  }
  if (attacking) lx=Math.min(lx,Math.max(ol,bx,0)-1.2);
  // separación entre compañeros
  let tx = lx * d, tz = lz;
  for (const q of teams[p.team]) {
    if (q === p) continue; const dx = tx - q.x, dz = tz - q.z, dd = Math.hypot(dx, dz);
    if (dd < 6 && dd > 0.01) { tx += dx / dd * (6 - dd) * 0.5; tz += dz / dd * (6 - dd) * 0.5; }
  }
  const far = Math.hypot(tx - p.x, tz - p.z);
  steer(p, clamp(tx, -HL + 1.5, HL - 1.5), clamp(tz, -HW + 1.5, HW - 1.5), (far > 8 ? speed : speed * 0.7) * sm, dt);
}

// Movimiento sin balón del equipo que ataca. Se replanifica cada 0,4 s (no cada frame) para que nadie cambie de idea
// sin parar: unos conservan la posición, otros se acercan o se alejan y uno arranca al espacio cuando hay tiempo.
//  - apoyos por detrás, al lado y por delante del poseedor, repartidos sin repetir hueco (assignSlots);
//  - cada apoyo sale de la sombra del defensor buscando una línea de pase limpia (escapeShadow);
//  - un delantero ataca el espacio detrás de la línea si el poseedor tiene tiempo, sin pasarse de la línea
//    hasta que sale el pase (frena o cambia el desmarque para no quedar en fuera de juego);
//  - balón en banda en el último tercio: primer palo, segundo palo, penalti y frontal.
const supportPlan = [{ t: 0, map: new Map() }, { t: 0, map: new Map() }];
let supportOn = true;                 // lab.support(false) vuelve al apoyo anterior para comparar
function planSupport(team, dt) {
  // con el pase en el aire se planifica alrededor del receptor: los apoyos (y el pasador) no se paran mientras viaja
  const P = supportPlan[team], o = ball.owner || (ball.target && ball.target.team === team && !ball.offside ? ball.target : null);
  if (!supportOn || !o || o.team !== team || o.holdBall || kickoffLock >= 0) { P.map.clear(); P.t = 0; return P.map; }
  P.t -= dt; if (P.t > 0 && P.map.size) return P.map;
  P.t = 0.4; P.map.clear();
  const d = dirOf(team), opps = teams[1 - team], ol = offLine(team), ax = o.x * d, bz = o.z;
  const human = humanTeam(team), hc = ctrlOf(team);
  const free = teams[team].filter(p => p !== o && p.role !== 'GK' && p.stun <= 0 && !(human && p === hc) && !p.sentOff);
  const W = (x, z) => ({ x: x * d, z });                         // coordenadas de ataque -> mundo
  const cap = x => Math.min(x, Math.max(ol, ax) - 1.5);           // nunca en fuera de juego al planificar (con margen por la inercia)
  const pressed = nearestOpp(o)[1] < 3.5;
  // 1) área: balón en banda cerca del área rival
  if (ax > HL - 30 && Math.abs(bz) > 11) {
    const spots = boxSpots(Math.sign(bz)).map(sp => ({ ...sp, x: cap(sp.x) }));
    const att = free.filter(p => p.role !== 'DF');
    const got = assignSlots(att, spots, (p, sp) => Math.hypot(p.x * d - sp.x, p.z - sp.z) + (p.role === 'FW' && sp.k === 'frontal' ? 12 : 0));
    for (const [p, sp] of got) P.map.set(p, { ...W(sp.x, sp.z), v: 6.8, why: sp.k });
  }
  // 1b) amplitud: con el balón en una banda, el atacante más abierto del lado contrario se queda abierto (para el
  // cambio de orientación). Antes acudía también a apoyar y el envío largo caía en el centro, entre rivales.
  if (Math.abs(bz) > 10) {
    const far = -Math.sign(bz);
    const wide = free.filter(p => !P.map.has(p) && p.role !== 'DF' && p.z * far > 8).sort((a, b) => b.z * far - a.z * far)[0];
    if (wide) P.map.set(wide, { ...W(cap(clamp(wide.x * d, ax - 4, ax + 14)), far * (HW - 4)), v: 5.4, why: 'amplitud' });
  }
  // 2) apoyos alrededor del poseedor
  const rest = free.filter(p => !P.map.has(p));
  const slots = supportSlots({ ax, z: bz, ol }).map(sp => ({ ...sp, x: cap(sp.x) }));
  const cand = rest.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)).slice(0, slots.length + 1);
  // quien ya está por delante del balón no vuelve a apoyar al lado o detrás (mataría un contraataque)
  const got = assignSlots(cand, slots, (p, sp) => Math.hypot(p.x * d - sp.x, p.z - sp.z)
    + (p.role === 'FW' && sp.k === 'detras' ? 14 : 0) + (p.role === 'DF' && (sp.k === 'delante' || sp.k === 'lado2') ? 10 : 0)
    + ((p.x * d > ax + 6 || p.role === 'FW') && (sp.k === 'detras' || sp.k === 'lado' || sp.k === 'lado2') ? 25 : 0));
  for (const [p, sp] of got) {
    const e = escapeShadow(W(sp.x, sp.z), o, opps, 4);
    e.x = cap(e.x * d) * d;
    P.map.set(p, { x: e.x, z: e.z, v: Math.hypot(e.x - p.x, e.z - p.z) > 6 ? 6.8 : 5.4, why: sp.k });
  }
  // 3) desmarque al espacio: el delantero libre más adelantado, si el poseedor tiene tiempo y hay espacio detrás
  const runner = free.filter(p => !P.map.has(p) || P.map.get(p).why === 'delante').filter(p => p.role === 'FW' || p.role === 'MF')
    .sort((a, b) => b.x * d - a.x * d)[0];
  // carreras en marcha (desmarque o "pasa y muévete" tras un pase) siguen hasta acabar
  const going = free.filter(p => p.runT > 0);
  for (const g of going) P.map.set(g, { ...W(Math.min(g.runX ?? HL, ol - 1, HL - 8), g.runZ), v: 7.6, why: g.runWhy || 'desmarque' });
  if (going.length) { /* ya hay quien ataca el espacio */ }
  else if (runner && !pressed && ax > -12 && HL - ol > 9 && (runner.runCd || 0) <= 0) {
    const rz = clamp(runner.z + (Math.abs(runner.z) < 6 ? (runner.z >= 0 ? 4 : -4) : 0), -HW + 4, HW - 4);
    // llega a la línea lanzado: corre en diagonal y se queda medio metro antes de ella hasta que sale el pase
    P.map.set(runner, { ...W(Math.min(ol - 1, HL - 8), rz), v: 7.6, why: 'desmarque' });
    runner.runT = 2.4; runner.runZ = rz; runner.runX = HL; runner.runWhy = 'desmarque'; runner.runCd = 5.5;     // 2,4 s de carrera y luego vuelve a su sitio
  }
  return P.map;
}

// Quién presiona, quién cubre y quién ofrece apoyo
function pickChasers(team) {
  const res = { press: null, cover: null, support: [] };
  const o = ball.owner, poss = o ? o.team : -1;
  // con el balón suelto manda quien antes llega (tiempo de intercepción); si no, el más cercano
  const list = teams[team].filter(p => p.role !== 'GK' && p.stun <= 0)
    .map(p => [p, o ? Math.hypot(p.x - ball.x, p.z - ball.z) : chasePoint(p).t * 7.4]).sort((a, b) => a[1] - b[1]);
  if (!list.length) return res;
  if (poss === team) {
    res.support = list.filter(a => a[0] !== o && a[0] !== ctrlOf(team)).slice(0, 2).map(a => a[0]);
    return res;
  }
  if (kickoffLock >= 0) return res;
  if (o && o.holdBall) return res;                 // regla 12: no se presiona al portero con el balón en las manos
  const human = humanTeam(team), hc = ctrlOf(team), hin = team === curSlot ? input : (slots[team] ? slots[team].input : input);
  const cand = list.filter(a => !(human && a[0] === hc));
  if (poss === -1) {
    // balón suelto: va el que antes llega
    if (!human || hin.press || !hc || Math.hypot(hc.x - ball.x, hc.z - ball.z) > (cand[0]?.[1] ?? Infinity) + 2) res.press = cand[0] && cand[0][0];
    // balón disputado (pase al compañero o rechace; no el pase del rival, que se defiende con la colocación): si un rival llega casi a la vez, va también el segundo más cercano,
    // que se queda con el rechace o cierra al rival que lo controle. Con el balón lejos de todos, sólo uno.
    let oppT = Infinity; for (const q of teams[1 - team]) if (q.role !== 'GK' && q.stun <= 0) oppT = Math.min(oppT, chasePoint(q).t * 7.4);
    const second = cand.find(a => a[0] !== res.press && a[0] !== ball.target);
    if (!(ball.target && ball.target.team !== team) && second && second[1] < 15 && second[1] < oppT + 4 && (cand[0]?.[1] ?? 0) > oppT - 4) res.press2 = second[0];
    // rechace en el área rival (parada, poste, despeje corto): los atacantes cerca acuden también, como en un partido real
    else if (!ball.target && second && ball.x * dirOf(team) > HL - 20 && Math.abs(ball.z) < 16 && second[1] < 12) res.press2 = second[0];
    return res;
  }
  // contraataque: espera en su campo; sólo presiona cuando el rival entra en él
  const highBall = ball.x * dirOf(team) > 6;
  if ((!human || input.press) && !(teamTactic(team).press === 0 && highBall && !input.press)) res.press = cand[0] && cand[0][0];
  const coverC = cand.filter(a => a[0] !== res.press);
  const inOwnHalf = ball.x * dirOf(team) < 8;
  if (coverC[0] && (inOwnHalf || !human)) res.cover = coverC[0][0];
  return res;
}

// Situación reproducible (pruebas y Entrenamiento): deja sólo a los jugadores de la situación en el campo,
// los coloca y da el balón. Todo lo demás (IA, física, reglas) es el partido normal.
function setupSituation(sit) {
  resetRoster();
  const d = dirOf(0), used = new Set(), pick = (t, role) => {
    const p = teams[t].find(q => !used.has(q) && q.role === role) || teams[t].find(q => !used.has(q) && q.role !== 'GK');
    used.add(p); return p;
  };
  const att = sit.a.map(([r, x, z]) => { const p = pick(0, r); p.x = x * d; p.z = z; p.face = d > 0 ? 0 : Math.PI; return p; });
  const def = sit.d.map(([r, x, z]) => { const p = pick(1, r); p.x = x * d; p.z = z; p.face = d > 0 ? Math.PI : 0; return p; });
  if (sit.gk) { const g = teams[1].find(q => q.role === 'GK'); used.add(g); g.x = HL * d - d * 1.2; g.z = 0; g.face = d > 0 ? Math.PI : 0; def.push(g); }
  for (const p of roster) { const on = used.has(p); p.g.visible = p.shadow.visible = on; }
  players.length = 0; players.push(...roster.filter(p => used.has(p)));
  teams = [players.filter(p => p.team === 0), players.filter(p => p.team === 1)];
  for (const q of players) { q.vx = q.vz = 0; q.stun = q.tackleT = q.slideT = q.pokeT = q.recoverT = q.diveT = q.getUpT = q.skillT = q.strikeT = q.swingK = q.kickT = q.passT = q.headT = q.controlT = q.touchT = 0;
    q.strikeFn=null;q.strikeAim=null;q.strikeFacing=null;q.strikeContact=null;q.strikeRecover=0;q.dive = null; q.runT = q.runCd = 0; q.recvAssist = 0; q.holdBall = q.holdThrow = false; q.immune = 0; q.sta = 1; q.tackleRead = 0; q.runTo = null; }
  restart = null; state = "play"; setPiece = null; kickoffLock = -1; freeze = 0; half = 1; clock = 30;   // sin descanso ni final a mitad de ejercicio
  supportPlan[0].map.clear(); supportPlan[1].map.clear(); supportPlan[0].t = supportPlan[1].t = 0;
  const owner = sit.defOwns ? def[0] : att[0];
  Object.assign(ball, { owner: null, vx: 0, vy: 0, vz: 0, y: R, target: null, noPick: null, shot: false, offside: null, offsideSet: null, restartOrigin: null, flightFrom: null });
  ball.x = owner.x + Math.cos(owner.face) * 0.45; ball.z = owner.z; takeBall(owner);
  ctrl = sit.defOwns ? att[0] : owner;
  events.length = 0;
  return { att, def };
}

// ---------- Bucle de simulación ----------
// ---------- Tanda de penaltis (copa con empate): 5 por equipo alternos y después muerte súbita ----------
// Se juegan con el motor: cada lanzamiento es un penalti normal (lo tiras tú con TIRO; los del rival, la IA contra
// tu portero). Un gol, una parada, un tiro fuera o el balón muerto cierran el lanzamiento.
let shootout = null, lastPens = null;
function startShootout() {
  Sound.say('k_pens', 4);
  shootout = { k: [0, 0], n: [0, 0], turn: 0, t: 0, wait: 1.8, marks: [[], []] };
  // las estadísticas del partido no cuentan los lanzamientos de la tanda
  shootout.snap = { stats: JSON.parse(JSON.stringify(stats)), ms: squads.map(sq => sq.map(i => i.ms ? { ...i.ms } : i.ms)) };
  for (const t of [0, 1]) shootout.order = shootout.order || [], shootout.order[t] = teams[t].filter(q => q.role !== 'GK').sort((a, b) => st(b, 'sho') - st(a, 'sho'));
  state = 'freeze'; restart = null; flash('TANDA DE PENALTIS', 2200); Sound.whistle(2); drawShootout();
}
function shootoutDecided() {
  const { k, n } = shootout, left = t => Math.max(0, 5 - n[t]);
  if (n[0] <= 5 && n[1] <= 5 && (n[0] < 5 || n[1] < 5)) return k[0] + left(0) < k[1] ? 1 : k[1] + left(1) < k[0] ? 0 : -1;
  return n[0] === n[1] && k[0] !== k[1] ? (k[0] > k[1] ? 0 : 1) : -1;          // muerte súbita: tras igualar el número de tiros
}
function nextPen() {
  const w = shootoutDecided();
  if (w >= 0) { lastPens = shootout.k.slice(); const sn = shootout.snap; stats = sn.stats; squads.forEach((sq, t) => sq.forEach((i, k) => { i.ms = sn.ms[t][k]; })); flash((w === 0 ? '¡GANAS' : 'PIERDES') + ' LA TANDA ' + lastPens[0] + '-' + lastPens[1], 2600); shootout = null; drawShootout(); endMatch(); return; }
  const t = shootout.turn, list = shootout.order[t].filter(q => players.includes(q)), taker = list[shootout.n[t] % list.length];
  shootout.t = 0; shootout.live = true;
  penalty(t, 'TANDA ' + (shootout.n[0] + shootout.n[1] + 1), taker);
}
function penResult(scored) {
  const t = shootout.turn; shootout.live = false;
  shootout.n[t]++; if (scored) shootout.k[t]++; shootout.marks[t].push(scored);
  flash(scored ? '¡GOL!' : '¡FALLADO!', 1200); if (scored) { Sound.roar(); crowdJump = 1.5; buzz(t === 0 ? 60 : 30); } else Sound.crowd(0.6, 1.5);
  ball.owner = null; ball.vx *= 0.2; ball.vz *= 0.2; restart = null;
  shootout.turn = 1 - t; shootout.wait = 1.6; state = 'freeze'; drawShootout();
}
// marcador de la tanda (círculos verdes/rojos) en el banner de arriba
function drawShootout() {
  const el = $('pens'); if (!el) return;
  if (!shootout) { el.classList.add('hide'); return; }
  const row = t => { const m = shootout.marks[t]; let h = ''; for (let i = 0; i < Math.max(5, m.length); i++) h += `<i class="${m[i] === true ? 'g' : m[i] === false ? 'x' : ''}"></i>`; return h; };
  el.innerHTML = `<div><b>${esc(clubs[0].short)}</b>${row(0)}<em>${shootout.k[0]}</em></div><div><b>${esc(clubs[1].short)}</b>${row(1)}<em>${shootout.k[1]}</em></div>`;
  el.classList.remove('hide');
}
function shootoutTick(dt) {
  if (shootout.wait > 0) { shootout.wait -= dt; for (const p of players) stepPlayer(p, dt); ballPhysics(dt); if (shootout.wait <= 0) nextPen(); return true; }
  if (shootout.live && !setPiece && state === 'play') {      // ya ha chutado
    shootout.t += dt;
    const sp = Math.hypot(ball.vx, ball.vz);
    if (ball.owner || shootout.t > 4 || (shootout.t > 1.2 && sp < 0.4)) { penResult(false); return true; }
  }
  return false;
}
function afterGoal() {
  if (clock >= halfEnd()) (half === 1 ? startHalftime() : endMatch());
  else placeAll(restartAct);
}
function startHalftime() {
  state = 'half'; celebrate = 3; ball.owner = null; shootHeld = false;
  flash('DESCANSO', 2800); Sound.whistle(2); Sound.say('half', 2);
  celebrate = autoplay ? 3 : 5; if (!online) showHT();
}
function celebrateAI(dt) {
  for (const p of players) {
    if (celebrant && p === celebrant) steer(p, celebrant.x * 0.85, Math.sign(celebrant.z || 1) * (HW - 3), 6, dt);
    else if (celebrant && p.team === celebrant.team && Math.hypot(p.x - celebrant.x, p.z - celebrant.z) < 35) steer(p, celebrant.x, celebrant.z, 5.5, dt);
    else accel(p, 0, 0, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
  }
}
// movimiento del jugador que maneja una persona; true si ha empezado una entrada en cola (el bucle pasa al siguiente)
function humanMove(p, dt) {
  if (p.tackleQueued > 0) { p.tackleQueued -= dt; if (ball.owner && ball.owner.team === p.team) p.tackleQueued = 0; else if (p.stun <= 0 && p.recoverT <= 0 && state === 'play') { p.tackleQueued = 0; startTackle(p); return true; } }
  controlUser(p, dt); return false;
}
// lo que hace cada persona en cada paso: golpeo de primeras, carga de tiro/pase y armado de la pierna
function humanTick(dt) {
  if (firstTime) {
    const f = firstTime; f.t -= dt; if (f.kind === 'shot' && f.pow == null) f.held += dt;
    if (f.p === ctrl && Math.abs(input.z) > 0.2) f.aimZ = input.z;   // recuerda hacia dónde apuntabas mientras venía el balón
    // golpeo de primeras de verdad: cuando el balón llega al pie, sale disparado sin controlarlo (volea si viene alto)
    const bd = Math.hypot(ball.x - f.p.x, ball.z - f.p.z), sp = Math.hypot(ball.vx, ball.vz);
    if (!ball.owner && f.p === ctrl && state === 'play' && f.kind !== 'wall') {
      const tArr = sp > 0.5 ? Math.max(0, bd - 0.6) / sp : 9;
      if (tArr < 0.28 && ball.y < 1.3) f.p.anticipate = (f.kind === 'shot' ? 0.9 : 0.6) * (1 - tArr / 0.28);   // anticipación: arma la pierna antes de que llegue
      if (bd < 1.05 && ball.y < 1.25 && ball.noPick !== f.p && f.p.stun <= 0) { oneTouch(f); }
    }
    if (ball.owner === f.p && f.p === ctrl && state === 'play') { firstTime = null; logEvent('first_time', { by: f.p.name, kind: f.kind }); const fd = (readIn(), Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : f.dir || inputDir(f.p));   // stick al controlar o, si ya lo soltó, el apuntado al pulsar
      if (f.kind === 'wall') { doThrough(f.p, null, f.back.sentOff ? null : f.back); }
      else if (f.kind === 'through') doThrough(f.p, fd); else if (f.kind === 'shot') { readIn(); doShot(f.p, f.pow ?? Math.min(1, 0.3 + f.held * 1.25), input.z); } else doPass(f.p, fd, false); }
    else if (firstTime && (f.t <= 0 || f.p !== ctrl || ball.owner || (!f.loose && ball.target !== f.p))) firstTime = null;
  }
  if (shootHeld) { shootPow = Math.min(1, shootPow + dt * 1.25); }
  if (passHeld) { passPow = Math.min(1, passPow + dt * 1.3); }
  // armado visible de la pierna mientras la persona carga el tiro o el pase
  if (ctrl && ctrl.anticipate) { ctrl.windup = ctrl.anticipate; ctrl.anticipate = 0; }   // armando la pierna para el golpeo de primeras
  if (ctrl && ball.owner === ctrl) ctrl.windup = shootHeld ? Math.min(1, 0.35 + shootPow) : passHeld ? Math.min(0.8, 0.3 + passPow * 0.6) : 0;
}
function update(dt) {
  tutTick(dt);
  if (mode === 'train' && train && trainTick(dt)) return;
  if (state === 'intro') { introT -= dt; if (introT <= 0) endIntro(); return; }
  if (state === 'mvp') {   // el MVP mira a la cámara y saluda; los demás se quedan donde acabaron
    mvpT -= dt; const p = mvpP;
    for (const q of players) stepPlayer(q, dt);
    if (p) { p.waving = true; p.vx = p.vz = 0; const c = camera.position; p.face = Math.atan2(c.z - p.z, c.x - p.x); }
    if (mvpT <= 0) endMvp();
    return;
  }
  if (state === 'half') {
    for (const p of players) stepPlayer(p,dt);
    celebrate -= dt; ballPhysics(dt);
    for (const p of players) { accel(p, 0, 0, dt); p.x += p.vx * dt; p.z += p.vz * dt; }
    if (celebrate <= 0 && !htWait) {
      $('subm').classList.add('hide');
      for (const p of roster) p.sta = Math.min(1, p.sta + 0.2);       // recuperan en el descanso
      if (!online) aiSubs(1);
      $('htm').classList.add('hide'); addShown = false;
      half = 2; clock = MATCH_SECONDS/2; flip = -1; setHomes(); placeAll(1); flash('2ª PARTE', 1400); Sound.whistle(1); Sound.say('second', 2, weather === 'lluvia' && mode !== 'quick' ? ['k_rain', null] : null);
    }
    return;
  }
  if (state === 'goal') {
    for (const p of players) p.gkReady=false;
    for (const p of players) stepPlayer(p,dt);
    celebrate -= dt; celebrateAI(dt); ballPhysics(dt);
    if (celebrate <= 0) { if (!replayDone && recCount > 40) startReplay(); else afterGoal(); }
    return;
  }
  if (state === 'replay') { stepReplay(dt); return; }
  if (state !== 'play' && state !== 'freeze') return;
  if (shootout && shootoutTick(dt)) return;
  for (const p of players) stepPlayer(p, dt);
  readIn();
  if (state === 'freeze' && restart) { withSlot(slotOf({ team: restart.team }), () => updateRestart(dt)); return; }
  if (state === 'freeze') { freeze -= dt; if (freeze <= 0) state = 'play'; }
  else if (mode !== 'train' && !shootout && !tut) clock += dt;   // en el tutorial el reloj no corre
  simT += dt;
  if (state === 'play') {
    const nominal = half === 1 ? MATCH_SECONDS / 2 : MATCH_SECONDS;
    if (!addShown && clock >= nominal) { addShown = true; const m = Math.round(addT[half - 1] / MATCH_SECONDS * 90); flash('+' + m + " MIN · TIEMPO AÑADIDO", 1600); }
    if (clock >= halfEnd() && !shootout) { if (half === 1) startHalftime(); else endMatch(); return; }
  }

  for (const q of players) q.windup = 0;
  humanTick(dt); if (onlineHost()) withSlot(1, () => humanTick(dt));
  if (state === 'play') director(dt);
  if (ball.owner && state === 'play') stats.poss[ball.owner.team] += dt;

  if (autoplay) ctrl = null;
  switchLock -= dt;
  const ch0 = pickChasers(0), ch1 = pickChasers(1);
  ch0.plan = planSupport(0, dt); ch1.plan = planSupport(1, dt);
  for (const p of players) {
    p.stun -= dt; p.tackleT -= dt; p.recoverT = (p.recoverT || 0) - dt; p.immune -= dt; p.skillCd -= dt; p.runCd = (p.runCd || 0) - dt; p.runT = (p.runT || 0) - dt;
    if (p.tackleT > 0) p.tackleEl = (p.tackleEl || 0) + dt;
    // Resistencia: baja al correr/esprintar (menos con buen FIS) y se recupera al trotar
    if (state === 'play') {
      const v = Math.hypot(p.vx, p.vz), k = 1.3 - st(p, 'sta') / 150;
      const dr = v > 7 ? 0.016 * k : v > 4 ? 0.0055 * k : v > 1.5 ? 0.0015 * k : -0.004;
      p.sta = clamp(p.sta - dr * dt, 0.12, 1);
    }
    if (strikeTick(p, dt)) continue;
    if(p.strikeRecover>0){p.strikeRecover=Math.max(0,p.strikeRecover-dt);accel(p,0,0,dt);continue;}
    if (p.stun > 0) { accel(p, 0, 0, dt * 0.5); }
    else if (p.tackleT > 0) tackleMove(p, dt);
    else if (p.skillT > 0.12 && p.skillV && (ball.owner === p || ['knock', 'rainbow', 'nutmeg'].includes(p.skillType))) { const k = Math.min(1, dt * 14); p.vx += (p.skillV.x - p.vx) * k; p.vz += (p.skillV.z - p.vz) * k; }
    else if (onlineHost() && p.team === 1 && slots[1] && p === slots[1].ctrl) { if (withSlot(1, () => humanMove(p, dt))) continue; }
    else if (p === ctrl && !idleAI) { if (humanMove(p, dt)) continue; }
    else if (p.role === 'GK') keeperAI(p, dt);
    else if (ball.owner === p) ownerAI(p, dt);
    else if (state === 'freeze') accel(p, 0, 0, dt);
    else fieldAI(p, dt, p.team === 0 ? ch0 : ch1);
  }
  // movimiento + separación
  for (const p of players) {
    if (kickoffLock >= 0 && p !== ball.owner) {              // nadie cruza al campo rival; el rival fuera del círculo
      const dd = dirOf(p.team); if ((p.x + p.vx * dt) * dd > -0.4) { p.vx = Math.min(p.vx * dd, 0) * dd; p.x = Math.min(p.x * dd, -0.4) * dd; }
      if (p.team !== kickoffLock) { const r = Math.hypot(p.x, p.z); if (r < 9.3) { p.x *= 9.3 / (r || 1); p.z *= 9.3 / (r || 1); } }
    }
    p.x = clamp(p.x + p.vx * dt, -HL - 3, HL + 3); p.z = clamp(p.z + p.vz * dt, -HW - 2.5, HW - 0 + 2.5);
    if (p.holdBall && ball.owner === p) { const dd = dirOf(p.team); p.x = clamp(p.x * dd, -HL + 0.3, -HL + 16.2) * dd; p.z = clamp(p.z, -19.9, 19.9); }   // con las manos, dentro del área
  }
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d > 0 && d < 0.75) { const push = (0.75 - d) / 2; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; }
  }
  tackles(dt);
  const previousBall={x:ball.x,y:ball.y,z:ball.z};
  ballPhysics(dt);
  const exit=firstExit(previousBall,ball,HL,HW,R),contactLimit=exit?exit.t:1;
  if (state === 'play') { ballContacts(previousBall,contactLimit); keeperContacts(previousBall,contactLimit); }
  if (state === 'play') checkBounds(previousBall);
  autoSwitch(); if (onlineHost()) withSlot(1, autoSwitch);
}

// Director del comentarista: si no está hablando, elige qué decir según la jugada
function director(dt) {
  if (Sound.speaking) { talkT = Math.max(talkT, rnd(0.6, 1.6)); return; }
  talkT -= dt; if (talkT > 0) return;
  talkT = rnd(0.8, 2.4);
  const o = ball.owner, frac = clock / MATCH_SECONDS;
  let key = 'filler';
  if (o) {
    const x = o.x * dirOf(o.team);
    if (clock - lastTurnover < 4 && x > -5 && Math.hypot(o.vx, o.vz) > 6) key = 'counter';
    else key = x < -22 ? 'build' : x < 12 ? 'mid' : x < HL - 22 ? 'attack' : 'danger';
    if (key === lastZone && Math.random() < 0.45) key = 'filler';
  } else if (ball.flightFrom) key = Math.random() < 0.5 ? 'filler' : 'mid';
  if (frac > 0.85 && Math.random() < 0.35) key = 'late';
  else if (frac > 0.55 && score[0] === 0 && score[1] === 0 && Math.random() < 0.15) key = 'draw0';
  lastZone = key;
  Sound.say(key, 1);
}

// Recepción: seguir la trayectoria actual de un raso; reservar el punto de caída para un balón alto.
function recvPoint(p,dt) {
  if(p.runTo) {p.runTo.t-=dt;if(p.runTo.t<=0)p.runTo=null;}
  // Meet a driven cross at its landing spot, rather than charging into its chest-high flight at full speed.
  if(p.runTo && ball.y>.65 && ball.aerialIntent!=='through') {
    const r=p.runTo,passed=(r.x-ball.x)*ball.vx+(r.z-ball.z)*ball.vz<-.5;
    if(!passed)return r;
    p.runTo=null;
  }
  return receptionPoint(ball,p,7.8*spd(p),HL,HW);
}
// Held pressure approaches the ball and attempts a standing tackle only when its path is clear.
// Shielding, recovery and a goalkeeper holding the ball still prevent an automatic steal.
function pressureUser(p,o,dt) {
  if(o.holdBall||o.holdThrow) {
    const dx=p.x-o.x,dz=p.z-o.z,L=Math.hypot(dx,dz)||1;
    if(L<6)steer(p,o.x+dx/L*6.2,o.z+dz/L*6.2,4.5*spd(p),dt);else accel(p,0,0,dt);
    p.pressRead=0;return;
  }
  const target=pressurePoint(p,o,ball),bd=Math.hypot(ball.x-p.x,ball.z-p.z);
  const speed=(bd>2.2?7.4:bd>1.3?5:3.5)*spd(p);
  const angle=Math.atan2(ball.z-p.z,ball.x-p.x);
  const probe={x:p.x,z:p.z,face:angle};
  const contact=tackleContact({kind:'poke',foot:footPoint(probe,'poke',.2),tackler:probe,ball,victim:o});
  p.pressRead=contact.hit==='ball'&&(o.immune||0)<=0?(p.pressRead||0)+dt:0;
  if(p.pressRead>=.14 && p.recoverT<=0 && p.stun<=0 && (p.pressCooldown||0)<=0) {
    p.face=angle;
    if(startTackle(p,'poke')) {p.pressRead=0;p.pressCooldown=.6;return;}
  }
  const dx=target.x-p.x,dz=target.z-p.z,L=Math.hypot(dx,dz),v=speed*Math.min(1,L/.8);
  accel(p,L>.1?dx/L*v:0,L>.1?dz/L*v:0,dt);
}
function controlUser(p, dt) {
  if (p.role === 'GK' && ball.owner === p && p.holdBall && state === 'play' && (p.hold += dt) > 6) { p.hold = 1.5; keeperAI(p, dt); return; }   // 6 s: saca solo
  if (state === 'freeze' && ball.owner === p) { accel(p, 0, 0, dt); if (p.holdThrow) { if (Math.hypot(input.x, input.z) > 0.2) p.face = Math.atan2(input.z, input.x); return; } if (Math.hypot(input.x, input.z) > 0.2) p.face = Math.atan2(input.z, input.x); return; }
  const m=Math.hypot(input.x,input.z),o=ball.owner;
  if(input.press && o && o.team!==p.team) {pressureUser(p,o,dt);return;}
  p.pressRead=0;
  if(!o && ball.target===p) {
    const queued=(firstTime&&firstTime.p===p)||p.wantHeader>0;
    if(queued) {steerRun(p,dt);return;}
    if(!p.recvManual && p.recvAssist>0) {
      const change=receivingOverride(p.recvStick,{x:input.x,z:input.z},p.recvCancel||0,dt);
      p.recvCancel=change.time;
      if(!change.cancel) {steerRun(p,dt);return;}
      p.recvManual=true;p.recvAssist=0;p.runTo=null;
    }
  }
  if(m<.1) {
    if(!o && (ball.target===p || Math.hypot(ball.x-p.x,ball.z-p.z)<3))steerReceiver(p,dt);
    else accel(p,0,0,dt);
    return;
  }
  const has = o === p;
  if (has && p.holdBall) { p.face = Math.atan2(input.z, input.x); accel(p, input.x * 4.2, input.z * 4.2, dt); return; }
  const sp = ((has ? 5.9 : 6.5) + (input.sprint && p.sta > 0.18 ? (has ? 1.9 : 2.0) * (0.6 + 0.4 * p.sta) : 0)) * spd(p);
  const pace = !has && input.jockey ? Math.min(3.8,sp) : sp;
  accel(p, input.x * pace, input.z * pace, dt);
}

// Resolución de entradas por contacto: el pie llega primero al balón (robo o despeje), a la pierna del rival
// (falta) o a nada (fallo, y el que entra tarda en recuperarse).
function tackles(dt) {
  if (state !== 'play') return;
  for (const p of players) {
    if (!(p.tackleT > 0) || p.tackleDone) continue;
    const kind = p.tackleKind, T = TACKLE[kind];
    if (p.tackleEl < T.from) continue;
    if (p.tackleEl > T.to) { p.tackleDone = true; p.recoverT = kind === 'slide' ? 0.5 : 0.25; logEvent('tackle_miss', { by: p.name, team: p.team, kind }); continue; }
    const o = ball.owner && ball.owner.team !== p.team ? ball.owner : null;
    if (ball.owner && !o) continue;                                  // lo tiene un compañero
    if (o && (o.holdBall || o.holdThrow || keeperSafe(o))) continue;   // portero con el balón (manos o pies) en su área
    const foot = footPoint(p, kind, p.tackleEl);
    let victim = o;
    if (!victim) {                                                    // balón suelto: puede chocar con el rival que llega
      let bd = 1.6; for (const q of teams[1 - p.team]) { const dq = Math.hypot(q.x - foot.x, q.z - foot.z); if (q.role !== 'GK' && dq < bd) { bd = dq; victim = q; } }
    }
    const r = tackleContact({ kind, foot, tackler: p, ball, victim });
    if (r.hit === 'ball') {
      p.tackleDone = true;
      if (!touchBall(p)) return;
      if (o) { ball.owner = null; o.touchT = 0; o.stun = Math.max(o.stun, 0.22); }
      const v = kind === 'slide' ? 5 + st(p, 'def') * 0.01 : 2.4 + st(p, 'def') * 0.012;
      ball.x = foot.x; ball.z = foot.z; ball.y = R;
      // la plancha despeja hacia delante; el tackle de pie engancha el balón y lo trae hacia el propio defensor
      let dirx = Math.cos(p.face), dirz = Math.sin(p.face);
      if (kind === 'poke') { const bx = p.x - foot.x, bz = p.z - foot.z, L = Math.hypot(bx, bz) || 1; dirx = bx / L; dirz = bz / L; }
      ball.vx = dirx * v + (o ? o.vx * 0.2 : 0); ball.vz = dirz * v + (o ? o.vz * 0.2 : 0); ball.vy = 0.3;
      ball.noPick = o; ball.noPickT = kind === 'poke' ? 0.5 : 0.3; ball.target = null; ball.shot = false;
      // a quien le roban queda desequilibrado un momento: antes podía meter el pie al instante y recuperarla en el mismo
      // segundo (visto en la transición: robo, contrarrobo y robo sin que nadie pudiera salir)
      if (o) { o.recoverT = Math.max(o.recoverT || 0, 0.6); o.stun = Math.max(o.stun || 0, 0.35); }   // y trastabilla 0,35 s
      logEvent('steal', { by: p.name, team: p.team, kind, footD: +r.dBall.toFixed(2), contact: 'ball', ballD: +Math.hypot(p.x - ball.x, p.z - ball.z).toFixed(2) });
      Sound.kick(0.35); if (p === ctrl || Math.random() < 0.4) Sound.say('tackle', 1);
      if (p.role === 'GK' && Math.hypot(ball.x - p.x, ball.z - p.z) < 1.6) { ball.vx *= 0.2; ball.vz *= 0.2; }
    } else if (r.hit === 'player' && victim) {
      p.tackleDone = true;
      foul(p, victim, { kind, behind: r.behind, speed: p.tackleSpeed || Math.hypot(p.vx, p.vz) });
      return;
    }
  }
}

// Balón conducido recién tocado: patina y frena más que uno que rueda limpio (toque con efecto, césped).
const DRIB_DECEL = 5;
function ballPhysics(dt) {
  ball.noPickT -= dt;
  const o = ball.owner;
  if (o && (o.holdBall || o.holdThrow)) {
    const lead = o.holdThrow ? 0.12 : 0.32, y = o.holdThrow ? 2.15 : 1.12;
    ball.x = o.x + Math.cos(o.face) * lead; ball.z = o.z + Math.sin(o.face) * lead; ball.y = y; ball.vx = ball.vz = ball.vy = 0;
  } else if (o) {
    const speed = Math.hypot(o.vx,o.vz), control = st(o,'dri')/100;
    // dirección en la que lleva el balón: gira hacia donde corre a un ritmo limitado (no se teletransporta delante al
    // cambiar de sentido; en un giro brusco el balón queda detrás y hay que volver a por él). Más rápido con buen
    // regate y parado; esprintando cuesta más.
    ballTick++;
    if (o._bdTick !== ballTick - 1) o.ballDir = Math.hypot(ball.x - o.x, ball.z - o.z) > 0.2 ? Math.atan2(ball.z - o.z, ball.x - o.x) : o.face;
    o._bdTick = ballTick;
    {
      const want = o.wantDir != null && o._wantTick >= ballTick - 2 ? o.wantDir : speed > 0.5 ? Math.atan2(o.vz, o.vx) : o.face, da = Math.atan2(Math.sin(want - o.ballDir), Math.cos(want - o.ballDir));
      const rate = (3.2 + st(o, 'dri') / 22) * (speed > 7 ? 0.55 : speed > 4.5 ? 0.8 : 1) * (isCtrl(o) && (o.team !== 0 || !autoplay) ? 1.45 : 1);   // el tuyo gira el balón más rápido
      o.ballDir += clamp(da, -rate * dt, rate * dt);
      o.turnK = da; o.carryT = 0.12;                    // para la animación: giro con la suela / protección
    }
    const dx = ball.x-o.x, dz=ball.z-o.z, distance = Math.hypot(dx,dz);
    if (distance > (speed > 7 ? 3.4 : 3.0) && o.controlT <= 0 && state === 'play') {
      ball.owner = null; ball.noPick=o; ball.noPickT=0.15; ball.target=null;
    } else if (state === 'freeze') { ball.x=o.x+Math.cos(o.face)*0.45; ball.z=o.z+Math.sin(o.face)*0.45; ball.vx=ball.vz=ball.vy=0; }
    else if (o.strikeT > 0 || o.shield > 0 || (speed < 0.6 && distance < 1.0) || (o.skillT > 0 && !['knock', 'rainbow', 'nutmeg'].includes(o.skillType) && distance < 2.2)) {
      // golpeo, protección o parado con el balón a los pies: control corto (el balón se acomoda en el pie)
      if ((o.touchT || 0) <= 0 && ball.y<R+0.25 && state === 'play') {
        const lead = o.shield > 0 ? 0.55 : o.strikeT>0 ? .46 : 0.46, angle = o.shield > 0 ? o.face : o.ballDir;
        const tx=o.x+Math.cos(angle)*lead, tz=o.z+Math.sin(angle)*lead, gain = o.strikeT>0&&distance<1.2 ? 18 : o.skillT > 0 ? 9 : 7;
        ball.vx=o.vx+(tx-ball.x)*gain; ball.vz=o.vz+(tz-ball.z)*gain;
        o.touchT = o.strikeT>0 ? .045 : o.skillT > 0 ? .05 : .14;   // en el regate de control lo acompaña con toques seguidos ball.vy = 0;
        if (o.strikeT <= 0 && distance > 0.3) { o.tapT = 0.2; o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; }
      }
      ball.x+=ball.vx*dt; ball.z+=ball.vz*dt; const drag=Math.exp(-3*dt); ball.vx*=drag; ball.vz*=drag;
      ball.y=Math.max(R,ball.y+ball.vy*dt); ball.vy=ball.y>R ? ball.vy-G*dt : 0;
    } else {
      // Conducción con toques: entre toque y toque el balón rueda SUELTO con su física (rozamiento, botecitos) y el
      // jugador tiene que llegar a él. Lo toca cuando lo tiene al alcance del pie: corriendo lo adelanta más, esprintando
      // se lo pega largo (más fácil de robar), con buen regate lo lleva más cerca y lo toca más a menudo.
      const mv = speed > 0.3 ? { x: o.vx / speed, z: o.vz / speed } : { x: Math.cos(o.face), z: Math.sin(o.face) };
      const along = dx * mv.x + dz * mv.z, side = Math.abs(dz * mv.x - dx * mv.z);
      const reach = 0.62 + control * 0.15 + Math.min(0.2, speed * 0.025);
      const bsp = Math.hypot(ball.vx, ball.vz), fx = Math.cos(o.ballDir), fz = Math.sin(o.ballDir);
      let near = 99; for (const q of teams[1 - o.team]) { const dq = Math.hypot(q.x - o.x, q.z - o.z); if (dq < near) near = dq; }
      const caught = near < 3.5 || distance < 0.55 || (along < 0.45 && side < 0.45);   // con un rival encima, lo toca en cuanto lo alcanza   // ya ha alcanzado el balón (lo tiene en el pie)
      const off = bsp > 0.5 && (ball.vx * fx + ball.vz * fz) / bsp < Math.cos(0.55);   // el balón no va hacia donde quiere ir: toque para girar
      if ((o.touchT || 0) <= 0 && ball.y < R + 0.3 && distance < reach && (caught || off) && state === 'play') {
        const sprinting = speed > 7, wants = o._wantTick >= ballTick - 2;
        if (!wants) {   // sin dirección en el joystick: lo para con la suela y se queda con él
          ball.vx = o.vx * 0.25; ball.vz = o.vz * 0.25; ball.vy = 0; o.touchT = 0.3; o.tapT = 0.22; o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; o.tapLong = 0; o.turnK = 1.2; o.carryT = 0.3;
        } else {
        // ventaja que gana el balón al tocarlo (lo que se separa del pie): corto al trote, largo esprintando; el
        // buen regateador lo lleva más corto. Se frena con DRIB_DECEL y el jugador lo vuelve a alcanzar.
        let sep = (sprinting ? 1.5 : speed > 4.5 ? 0.6 : speed > 1.5 ? 0.42 : 0.3) * (1.25 - control * 0.5);
        // con un rival cerca, toques cortos (el balón no se separa del pie); sin nadie delante, puede soltarlo largo
        const tight = near < 9 ? 0.12 + 0.88 * (Math.max(0, near - 1.2) / 7.8) ** 2 : 1;
        sep *= tight;
        const du = Math.sqrt(2 * DRIB_DECEL * sep), u = Math.min(15, speed * Math.max(0, Math.cos(Math.atan2(mv.z, mv.x) - o.ballDir)) + du);
        // corrige lo que el balón ya va desviado respecto al pie (lateral) para que el siguiente toque vuelva a caer delante
        const lat = (dz * fx - dx * fz);
        ball.vx = fx * u + fz * lat * 2.2; ball.vz = fz * u - fx * lat * 2.2;
        ball.vy = sprinting ? 1.1 : 0.3 + Math.random() * 0.25;
        o.touchT = near < 4 ? 0.16 : 0.26; o.tapT = 0.22; o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; o.tapLong = sprinting ? 1 : 0; o.dribTouches = (o.dribTouches || 0) + 1;
        if (o === ctrl) Sound.kick(sprinting ? 0.07 : 0.035);
        }
      }
      const bs = Math.hypot(ball.vx, ball.vz), rolling = ball.y <= R + 0.02 && ball.vy <= 0;
      if (bs > 0) { ball.x += ball.vx * dt; ball.z += ball.vz * dt; }
      ball.vy -= G * dt; ball.y += ball.vy * dt;
      if (ball.y < R) { ball.y = R; ball.vy = ball.vy < -1.2 ? -ball.vy * 0.35 : 0; }
      const f = rolling ? Math.max(0, bs - DRIB_DECEL * dt) / (bs || 1) : Math.exp(-0.08 * dt);
      ball.vx *= f; ball.vz *= f;
    }
    if(o.strikeT>0){const dx=ball.x-o.x,dz=ball.z-o.z,sc=o.g.scale.x;o.strikeContact={x:(dx*Math.cos(o.face)+dz*Math.sin(o.face))/sc,z:(-dx*Math.sin(o.face)+dz*Math.cos(o.face))/sc,y:ball.y/sc};}
  } else {
    const px = ball.x;
    if (ball.curl) {                         // efecto (tiro con rosca): aceleración perpendicular a la marcha, se apaga sola
      const bs0 = Math.hypot(ball.vx, ball.vz);
      if (bs0 > 4) { const a = ball.curl * dt, nx = -ball.vz / bs0, nz = ball.vx / bs0; ball.vx += nx * a; ball.vz += nz * a; }
      ball.curl *= Math.exp(-0.5 * dt); if (Math.abs(ball.curl) < 0.2 || bs0 <= 4 || !ball.shot) ball.curl = 0;
    }
    ball.vy -= G * dt;
    const pz=ball.z, py=ball.y;
    const bs=Math.hypot(ball.vx,ball.vz), rolling=ball.y <= R+0.02 && ball.vy<=0;
    const travel=rolling ? groundTravel(bs,dt) : bs*dt;
    if(bs>0) { ball.x+=ball.vx/bs*travel; ball.z+=ball.vz/bs*travel; }
    ball.y += ball.vy*dt;
    if (ball.y < R) {
      ball.y = R;
      if (ball.vy < -2) { const wet = weather === 'lluvia'; ball.vy = -ball.vy * (wet ? 0.38 : 0.5); ball.vx *= wet ? 0.9 : 0.8; ball.vz *= wet ? 0.9 : 0.8; Sound.kick(0.05); }
      else ball.vy = 0;
    }
    const f = rolling ? Math.max(0,bs-ROLL_DECEL*dt)/(bs || 1) : Math.exp(-0.08*dt);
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
          flash(nearBar ? '¡LARGUERO!' : '¡AL PALO!', 700); Sound.ooh(); Sound.say('post', 2); Sound.kick(0.9);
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

function doHeader(p) {
  if(secondTouch(p)) return; touchRestart(p);
  const d = dirOf(p.team), gx = d * (HL + 0.5), dist = Math.hypot(gx - p.x, p.z);
  p.headT = 0.6; ball.delivery='head'; ball.noPick = p; ball.noPickT = 0.35;
  if (dist < 17 && Math.abs(p.z) < 12 && p.x * d > 0) {   // remate de cabeza
    const tz = clamp(rnd(-3.2, 3.2), -3.4, 3.4), dx = gx - ball.x, dz = tz - ball.z, m = Math.hypot(dx, dz) || 1;
    const v = 12 + st(p, 'sho') * 0.06, T = m / v, h = rnd(0.2, 2.2);
    p.face = Math.atan2(dz, dx);
    kick(p, dx / m * v, (h - ball.y + 0.5 * G * T * T) / T, dz / m * v, 0.55); p.kickT = 0; p.passT = 0; p.headT = 0.6; ball.delivery='head';
    ball.shot = true; stats.shots[p.team]++; msOf(p).s++; Sound.say('header', 2);
  } else {                                               // despeje o pase de cabeza
    const t = bestReceiver(p, { x: d, z: 0 }, true);
    let dx = d * 10, dz = rnd(-4, 4);
    if (t && Math.random() < 0.6) { dx = t.x - ball.x; dz = t.z - ball.z; }
    const m = Math.hypot(dx, dz) || 1, v = clamp(m * 0.7 + 5, 9, 16);
    kick(p, dx / m * v, 4.5, dz / m * v, 0.4); p.passT = 0; p.kickT = 0; p.headT = 0.6; ball.delivery='head';
    if (Math.random() < 0.4) Sound.say('header', 1);
  }
}
// Contactos del recorrido del balón en este paso con los jugadores de campo (barrido entre pasos: un balón
// rápido no atraviesa a nadie). El primero que toca decide: control, control largo, cabezazo o desvío.
function ballContacts(a,maxT=1) {
  if (state !== 'play') return;
  const o = ball.owner, b = { x: ball.x, y: ball.y, z: ball.z };
  // Conducción: entre toques el balón va suelto y un rival puede meter el pie en el recorrido
  if (o) {
    if (o.holdBall || o.holdThrow || keeperSafe(o) || Math.hypot(ball.x - o.x, ball.z - o.z) < 0.75) return;
  }
  const hs = Math.hypot(ball.vx, ball.vz), speed = Math.hypot(hs, ball.vy);
  let first = null;
  for (const p of players) {
    if (p === o || p.role === 'GK' || p.stun > 0 || p.tackleT > 0 || (p === ball.noPick && ball.noPickT > 0)) continue;
    if (o && p.team === o.team) continue;
    const prepared = p === ball.target && !o;
    const c = o ? (bodyContact(p, a, b, -0.15)) : bodyContact(p, a, b, prepared ? 0.25 : 0);
    // un compañero que no es el destino deja pasar un balón aéreo de su equipo con el cuerpo (se aparta); de cabeza
    // sí puede rematar un centro. Antes el delantero del primer palo desviaba el centro dirigido al del segundo.
    if (c && !o && c.zone !== 'head' && ball.y > 0.5 && ball.last === p.team && ball.target && ball.target !== p && ball.target.team === p.team) continue;
    if (c && c.t<=maxT && (!first || c.t < first.c.t)) first = { p, c };
  }
  if (!first) return;
  const { p, c } = first;
  const cx = a.x + (b.x - a.x) * c.t, cz = a.z + (b.z - a.z) * c.t, cy = Math.max(R, c.y);
  // cabezazo: sólo si lo pide el usuario, es un despeje en su área o un remate de un centro
  if (c.zone === 'head') {
    const defensive = ball.last !== p.team && p.x * dirOf(p.team) < -HL + 23;
    const finish = ball.last === p.team && ball.aerialIntent === 'cross' && p.x * dirOf(p.team) > HL - 20;
    if (p.wantHeader > 0 || defensive || finish || speed > 14) {
      ball.x = cx; ball.z = cz; ball.y = cy;
      if (touchBall(p)) { logEvent('header', { who: p.name, team: p.team }); doHeader(p); }
      return;
    }
  }
  // golpeo de primeras: con el botón ya pulsado no se controla, sale directo (también con balón suelto o rechace)
  if (withSlot(slotOf(p), () => { if (firstTime && firstTime.p === p && p === ctrl && firstTime.kind !== 'wall' && state === 'play' && cy < 1.3 && touchBall(p)) { ball.x = cx; ball.z = cz; ball.y = cy; oneTouch(firstTime); return true; } return false; })) return;
  const facing = hs > 0.5 ? -(Math.cos(p.face) * ball.vx + Math.sin(p.face) * ball.vz) / hs : 1;
  const pressure = clamp((3 - nearestOpp(p)[1]) / 2.5, 0, 1);
  const prepared = (p === ball.target || speed < 9) && !o;
  const cap = controlCapacity({ dri: st(p, 'dri'), zone: c.zone, facing, pressure, prepared, balance: 0.75 + 0.25 * p.sta });
  // un tiro sólo se controla si llega flojo; un rival que corta un pase lo hace con el mismo criterio que un receptor
  // la caída de un balón largo la amortigua un receptor preparado (pecho, muslo, empeine): la componente vertical
  // cuenta la mitad. Antes un cambio de orientación bien dado llegaba a ~21 m/s "sentidos" y siempre era mal control.
  const rel = Math.hypot(ball.vx - p.vx, ball.vz - p.vz, ball.vy * (prepared ? 0.5 : 1)), felt = Math.min(speed, rel);
  const out = touchOutcome(o ? felt + 4 : felt, cap);
  ball.x = cx; ball.z = cz; ball.y = cy;
  if (out.kind === 'control') { if (o) { o.touchT = 0; logEvent('intercept', { by: p.name, team: p.team }); } takeBall(p, c.zone === 'foot' ? 'foot' : 'chest'); return; }
  if (!touchBall(p)) return;
  const wasShot = ball.shot;
  if (o) ball.owner = null;
  if (out.kind === 'heavy') {
    // control largo: el balón queda delante pero se le escapa más cuanto peor ha sido el toque
    const fx = Math.cos(p.face), fz = Math.sin(p.face), bx = hs > 0.1 ? ball.vx / hs : fx, bz = hs > 0.1 ? ball.vz / hs : fz;
    let dx = fx * 0.55 + bx * 0.45, dz = fz * 0.55 + bz * 0.45; const L = Math.hypot(dx, dz) || 1;
    const v = 2.4 + out.excess * 0.45;
    ball.vx = dx / L * v; ball.vz = dz / L * v; ball.vy = c.zone === 'foot' ? 0.4 : 1.6;
    ball.noPick = p; ball.noPickT = 0.1;
    logEvent('heavy', { who: p.name, team: p.team, speed: +speed.toFixed(1) });
  } else {
    let nx = cx - p.x, nz = cz - p.z; if (Math.hypot(nx, nz) < 0.05) { nx = -ball.vx; nz = -ball.vz; }
    const v = deflectVelocity({ x: ball.vx, z: ball.vz }, nx, nz, 0.3, c.zone === 'foot' ? 0.45 : 0.32);
    if (wasShot && p.team !== ball.lastP?.team && Math.random() < 0.5) {   // rebote que se va hacia la línea de fondo: córner o balón suelto en el área
      const side = Math.sign(ball.z - p.z || rnd(-1, 1)) || 1;
      ball.vx *= rnd(0.4, 0.65); ball.vz = ball.vz * 0.5 + side * rnd(3, 7); ball.vy = rnd(1.5, 4.5);
    } else { ball.vx = v.x; ball.vz = v.z; ball.vy = c.zone === 'foot' ? Math.abs(ball.vy) * 0.3 + 0.8 : 1.6; }
    ball.noPick = p; ball.noPickT = 0.2;
    logEvent('deflect', { who: p.name, team: p.team, speed: +speed.toFixed(1), shot: wasShot ? 1 : 0, zone: c.zone });
    if (wasShot && p.team !== ball.lastP?.team) { flash('¡BLOQUEADO!', 700); Sound.ooh(); Sound.say('tackle', 1); }
  }
  ball.target = null; ball.shot = false; Sound.kick(0.25);
}
// Porteros: las manos o el cuerpo tienen que cruzarse con el recorrido del balón.
function keeperContacts(a,maxT=1) {
  if (ball.owner || state !== 'play') return;
  const b = { x: ball.x, y: ball.y, z: ball.z };
  for (const p of players) {
    if (p.role !== 'GK' || p.stun > 0 || p.getUpT > 0.25 || (p === ball.noPick && ball.noPickT > 0)) continue;
    const d = dirOf(p.team), ab = keeperAbility(st(p, 'gk'));
    const dive = p.diveT > 0 && p.dive ? p.dive : null;
    const c = keeperContact(p, a, b, ab, dive, dive ? dive.el : 0);
    if (!c || c.k>maxT) continue;
    const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
    const inBox = p.x * d < -HL + 16.5 && Math.abs(p.z) < 20.16;
    // cesión: un pase con el pie o una banda de un compañero no se puede coger con las manos
    const backPass = ball.last === p.team && ball.lastTouch !== p && (ball.delivery === 'foot' || ball.delivery === 'throw');
    const k = c.k;
    ball.x = a.x + (b.x - a.x) * k; ball.z = a.z + (b.z - a.z) * k; ball.y = Math.max(R, a.y + (b.y - a.y) * k);
    if (!inBox || backPass) {
      if (ball.y < 0.62) {
        const cap = controlCapacity({ dri: Math.max(45, st(p, 'gk') - 25), prepared: true });
        if (touchOutcome(speed, cap).kind === 'control') { takeBall(p, 'feet'); return; }
      }
      if (!touchBall(p)) return;
      const v = deflectVelocity({ x: ball.vx, z: ball.vz }, d, 0, 0.3, 0.4); ball.vx = v.x; ball.vz = v.z; ball.vy = 1.2;
      ball.noPick = p; ball.noPickT = 0.2; ball.shot = false; ball.target = null; logEvent('deflect', { who: p.name, team: p.team, gk: 1 }); return;
    }
    const wasShot = ball.shot, res = saveResult(speed, c, ab, !!dive);
    if (wasShot) { Sound.crowd(0.62, 2.2); crowdJump = Math.max(crowdJump, 1.2); if (p.team === 0 || ball.shooter === ctrl) buzz(35); saveCount++; msOf(p).sv++; logEvent('save', { by: p.name, team: p.team, part: c.part, res, dive: dive ? dive.height : 'stand', speed: +speed.toFixed(1) }); Sound.say('save', 2); }
    else logEvent('claim', { by: p.name, team: p.team, res });
    if (res === 'catch') { const by = ball.y; if (takeBall(p, 'hands')) { p.catchKind = dive ? 'chest' : by > 1.55 ? 'high' : by < 0.55 ? 'low' : 'chest'; p.catchT = 0.45; flash(wasShot ? '¡PARADA!' : 'BLOCA EL PORTERO', 700); if (!wasShot) Sound.say('catch', 1); } return; }
    if (!touchBall(p)) return;
    // desvío: hacia fuera de la portería, por el lado en que toca; por alto, puñetazo hacia arriba
    const side = Math.sign(ball.z - p.z) || Math.sign(ball.z) || 1, high = ball.y > 1.6;
    ball.vx = d * (Math.abs(ball.vx) * 0.22 + 2.5);
    ball.vz = side * (2.5 + speed * (c.part === 'hands' ? 0.2 : 0.1));
    ball.vy = high ? 3.5 + speed * 0.08 : 1.2 + speed * 0.05;
    ball.noPick = p; ball.noPickT = 0.35; ball.shot = false; ball.target = null;
    flash(high && !dive ? '¡DESPEJE DE PUÑOS!' : '¡QUÉ PARADA!', 800); if (high && !dive) p.punchT = 0.4; else { p.catchKind = 'parry'; p.catchT = 0.3; } Sound.kick(0.6);
    return;
  }
}
function checkBounds(previous={x:ball.x,y:ball.y,z:ball.z}) {
  const exit=firstExit(previous,ball,HL,HW,R);
  if(!exit) return;
  const s=exit.side;
  if (shootout) { if (shootout.live) penResult(exit.axis === 'x' && Math.abs(exit.z) + R < GOAL_W && exit.y + R < GOAL_H); else { ball.vx = ball.vz = 0; } return; }
  const invalidDirect=ball.restartOrigin?.kind==='throw'||ball.restartOrigin?.indirect;
  if(exit.axis==='x' && Math.abs(exit.z)+R<GOAL_W && exit.y+R<GOAL_H && !invalidDirect) {
      const scorer = dirOf(0) === s ? 0 : 1;
      FX.netHit(s, exit.z, exit.y, Math.hypot(ball.vx, ball.vy, ball.vz)); FX.sparkle(exit.x ?? s * HL, 1, exit.z, 14);
      score[scorer]++; updateScore(); if (score[0] < score[1]) wasBehind = true;
      state = 'goal'; celebrate = 3.0; restartAct = 1 - scorer; replayDone = false;
      celebrant = (ball.lastP && ball.lastP.team === scorer && players.includes(ball.lastP)) ? ball.lastP : nearestOf(scorer, ball.x, ball.z);
      ball.owner = null; ball.vx *= 0.3; ball.vz *= 0.3;
      flash('¡GOOOL!', 2400); Sound.roar(); shake = 0.4; buzz(scorer === 0 ? [80, 50, 80, 50, 160] : 120); crowdJump = 3;
      const diffG = score[scorer] - score[1 - scorer];
      let gk = 'goal';
      if (Math.random() < 0.65) gk = clock > MATCH_SECONDS * 0.86 ? 'goal_late' : diffG === 0 ? 'goal_tie' : diffG === 1 ? 'goal_lead' : diffG >= 2 ? 'goal_extend' : 'goal';
      const ti = clubs[scorer].mine ? 40 : CLUBS.indexOf(clubs[scorer]);
      Sound.say(gk, 3, clubs[scorer].renamed || clubs[scorer].real || (!clubs[scorer].mine && ti >= 40) ? undefined : ['team', ti]);
      addT[half - 1] += MATCH_SECONDS * 0.006;
      if (celebrant && celebrant.team === scorer) msOf(celebrant).g++;
      if (celebrant) celebrant.celeType = humanTeam(celebrant.team) && celePref >= 0 ? celePref : (Math.random() * 8) | 0;
      if (celebrant && humanTeam(celebrant.team) && !autoplay) setTimeout(() => { if (state === 'goal') flash('CELEBRA · PASE ✈ · TIRO rodillazo · CENTRO al cielo · HUECO puño', 1600); }, 900);
      const min = minuteStr();
      stats.goals.push({ team: scorer, name: celebrant ? celebrant.name : '', min, id: celebrant && celebrant.team === scorer ? celebrant.info.id : null });
      showGoalInfo(scorer, celebrant, min);
      return;
  }
  if(exit.axis==='z') {
    const team=1-ball.last, x=clamp(exit.x,-HL+0.5,HL-0.5), z=s*HW;
    restartWith(nearestOf(team,x,z),x,z,'SAQUE DE BANDA',{kind:'throw'});
    Sound.say('throwin',1);return;
  }
  const defender=dirOf(0)===s ? 1 : 0;
  if(ball.last!==defender) {
    restartWith(teams[defender].find(p=>p.role==='GK'),s*(HL-5.5),Math.sign(exit.z||1)*4,'SAQUE DE PUERTA',{kind:'gk'});
    Sound.say('goalkick',1);
  } else {
    const att=1-defender,z=Math.sign(exit.z||1)*(HW-0.35);
    restartWith(nearestOf(att,s*(HL-0.35),z),s*(HL-0.35),z,'CÓRNER',{kind:'corner'});
    Sound.say('corner',1);
  }
}

let autoplay = false;
// Juego automático si no tocas nada 3 s: la IA lleva a tu jugador (y saca las faltas) hasta que toques la pantalla,
// un botón o una tecla. No en el entrenamiento, el tutorial ni los penaltis. (En las pruebas automáticas, sólo con
// lab.idleAuto(true): ahí no hay persona y el modo cambiaría lo que miden.)
let idleAI = false, lastHumanT = performance.now(), idleTest = false;
function markHuman() { lastHumanT = performance.now(); if (idleAI) setIdleAI(false); }
for (const ev of ['pointerdown', 'pointermove', 'keydown']) addEventListener(ev, markHuman, { capture: true, passive: true });
function setIdleAI(on) { idleAI = on; const b = document.getElementById('autobadge'); if (b) b.classList.toggle('hide', !on); if (on) clearInput(); }
function idleTick(now) {
  const can = !online && (!navigator.webdriver || idleTest) && (state === 'play' || state === 'freeze') && mode !== 'train' && !tut && !autoplay && !shootout;
  const moving = Math.hypot(input.x || 0, input.z || 0) > 0.1;
  const want = can && !moving && now - lastHumanT > 3000;
  if (want !== idleAI) setIdleAI(want);
}
function autoSwitch() {
  const T = curSlot;
  if(restart) { ctrl=restart.team===T&&humanTeam(T) ? restart.taker : nearestOf(T,ball.x,ball.z);return; }
  if (T === 0 && autoplay) { ctrl = null; return; }
  if (!ctrl || !players.includes(ctrl)) { ctrl = null; switchPlayer(); return; }
  if (ctrl.role === 'GK' && ball.owner !== ctrl) { ctrl = ball.target && ball.target.team === T && ball.target.role !== 'GK' ? ball.target : nearestOf(T, ball.x, ball.z); return; }
  if (ball.owner && ball.owner.team === T) return;
  // pase propio en el aire: el controlado sigue siendo el receptor hasta que llegue (antes, en pases de más de 18 m con
  // el stick suelto, el control volvía al pasador a mitad de vuelo y el receptor quedaba sin asistencia)
  if (!ball.owner && ball.target && ball.target.team === T && ctrl === ball.target) return;
  if (switchLock > 0) return;
  const dc = Math.hypot(ctrl.x - ball.x, ctrl.z - ball.z);
  if (dc < 18 || Math.hypot(input.x, input.z) > 0.2) return;
  const n = nearestOf(T, ball.x, ball.z);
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
  for (const p of roster) { p.kickT = p.slideT = p.diveT = 0; p.stun = 0; }
  rp = { idx, t: 0, t0: recT[idx[0]], dur: recT[idx[idx.length - 1]] - recT[idx[0]], k: 0 };
  state = 'replay'; replayAngle = 0; flash('REPETICIÓN', 9000);
  // golazo para compartir: se graba la repetición de los goles de una persona (no en simulaciones ni del invitado online)
  const g = stats.goals[stats.goals.length - 1];
  if (g && humanTeam(g.team) && !autoplay && !onlineGuest() && !window.__noClip) clipStart(canvas, `${g.name || 'Gol'} ${g.min}' · ${clubs[0].short || ''} ${score[0]}-${score[1]} ${clubs[1].short || ''}`.trim());
}
function stepReplay(dt) {
  rp.t += dt * (replayAngle === 0 ? 0.75 : 0.5);
  if (rp.t >= rp.dur) {
    if (replayAngle === 0) { replayAngle = 1; rp.t = Math.max(0, rp.dur - 2.6); rp.k = 0; flash('REPETICIÓN · OTRO ÁNGULO', 9000); return; }   // segunda vista: los últimos 2,6 s a cámara lenta
    endReplay(); return;
  }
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
function endReplay() { $('banner').classList.remove('on'); state = 'goal'; celebrate = 0; clipStop().then(c => { if (c) showShareGoal(); }); }
// botón "Compartir golazo": aparece unos segundos al acabar la repetición y en el final del partido
let shareT = 0;
function showShareGoal() { const b = $('share-goal'); if (!b) return; b.hidden = false; clearTimeout(shareT); shareT = setTimeout(() => { b.hidden = true; }, 9000); }
async function shareGoal(ev) { ev?.stopPropagation(); const r = await clipShare(); if (r === 'download') flash('VÍDEO DESCARGADO', 1500); else if (r === 'error') flash('NO SE PUDO COMPARTIR', 1500); }
addEventListener('pointerdown', () => { if (state === 'replay') endReplay(); }, true);

// temporizadores de las animaciones (también se usan en las simulaciones sin dibujo)
function tickTimers(p, dt) {
  p.getUpT -= dt; p.kickT -= dt; p.diveT -= dt; p.passT -= dt; p.skillT -= dt; p.heelT = (p.heelT || 0) - dt; p.blockT = (p.blockT || 0) - dt; p.headT -= dt; p.throwT -= dt; p.gkThrowT -= dt; p.catchT -= dt; p.punchT = (p.punchT || 0) - dt;
  p.slideT -= dt; p.pokeT = (p.pokeT || 0) - dt; p.balanceT = (p.balanceT || 0) - dt;
  p.pressCooldown=Math.max(0,(p.pressCooldown||0)-dt);
  p.wantHeader=Math.max(0,(p.wantHeader||0)-dt);
  p.touchT = Math.max(0,(p.touchT || 0)-dt);
  p.controlT = Math.max(0,(p.controlT || 0)-dt);
  if (p.recvAssist > 0 && ball.target !== p) p.recvAssist = 0; else if (p.recvAssist > 0) p.recvAssist -= dt;
}
// ---------- Dibujo ----------
const camPos = new THREE.Vector3(0, 30, 40), camLook = new THREE.Vector3();
function render(dt) {
  const tNow = performance.now() / 1000;
  const showroom=state==='menu' && !$('home').classList.contains('hide');
  exhibit.visible=showroom;
  for(const p of exhibitPlayers) { setDetail(p,true); animate(p,tNow,dt); }
  for(const p of players) { p.g.visible=state!=='menu' || !showroom; p.shadow.visible=p.g.visible; }
  ballMesh.visible=ballShadow.visible=!showroom;
  for (const p of players) {
    const sp = Math.hypot(p.vx, p.vz);
    p.celebrating = state === 'goal' && p === celebrant;
    { const g = state === 'goal' && celebrant && p !== celebrant, sp = Math.hypot(p.vx, p.vz);
      p.celeMate = g && p.team === celebrant.team && Math.hypot(p.x - celebrant.x, p.z - celebrant.z) < 7;
      p.dejected = g && p.team !== celebrant.team && sp < 1.5; }
    // la cabeza sigue al balón
    const bdx = ball.x - p.x, bdz = ball.z - p.z, bd = Math.hypot(bdx, bdz);
    let la = Math.atan2(bdz, bdx) - p.face; while (la > Math.PI) la -= Math.PI * 2; while (la < -Math.PI) la += Math.PI * 2;
    const wantY = bd > 0.5 ? -la : 0, wantP = clamp(Math.atan2(ball.y - 1.6, bd + 0.5), -0.45, 0.6);
    p.lookYaw += (wantY - p.lookYaw) * Math.min(1, dt * 8); p.lookPitch += (wantP - p.lookPitch) * Math.min(1, dt * 8);
    // detalle (cara, dedos, rodillera) según la distancia real a la cámara: así se ve en repeticiones,
    // celebraciones y cámara cercana sin pagar el coste en la vista de transmisión
    setDetail(p, (p._camD = camera.position.distanceTo(p.g.position)) < 16);
    animate(p, tNow, dt);
    p.g.position.set(p.x, 0, p.z); p.g.rotation.y = -p.face;
    p.shadow.position.set(p.x + 0.25, 0.02, p.z + 0.2);
  }
  // El balón físico mide R=0.18 (legible desde la cámara de transmisión). De cerca se dibuja a tamaño real
  // (~0.11 m de radio) apoyado en el mismo punto del suelo, para que no parezca un balón medicinal junto al pie.
  const bd = camera.position.distanceTo(ballMesh.position), bSc = clamp(0.62 + (bd - 12) / 24 * 0.38, 0.62, 1);
  ballMesh.scale.setScalar(bSc);
  ballMesh.position.set(ball.x, ball.y - R * (1 - bSc), ball.z);
  const bs = Math.hypot(ball.vx, ball.vz);
  if (bs > 0.05) ballMesh.rotateOnWorldAxis(new THREE.Vector3(ball.vz / bs, 0, -ball.vx / bs), bs * dt / R);
  ballShadow.position.set(ball.x + ball.y * 0.25, 0.025, ball.z + ball.y * 0.2);
  const sc = 0.7 + ball.y * 0.12; ballShadow.scale.set(sc, 1, sc);

  $('tag').classList.toggle('hide', !ctrl || !(state === 'play' || state === 'freeze'));
  if (ctrl) {
    ring.visible = arrow.visible = state !== 'menu' && state !== 'replay';
    ring.position.x = ctrl.x; ring.position.z = ctrl.z;
    placeTag();
    arrow.position.set(ctrl.x, 2.35 + Math.sin(performance.now() / 160) * 0.08, ctrl.z);
  }
  { const o = ball.owner, live = !!o && (state === 'play' || state === 'freeze');
    ctrlFill.visible = live && o === ctrl; if (ctrlFill.visible) ctrlFill.position.set(o.x, 0.028, o.z);
    ownerRing.visible = live && o !== ctrl;
    if (ownerRing.visible) { ownerRing.position.set(o.x, 0.035, o.z); ownerRing.material.color.setHex(o.team === 0 ? 0x4fb4ff : 0xff4b3e); } }
  { const on = shootHeld && ctrl && ball.owner === ctrl && state === 'play' && setPiece !== 'throw';
    aimBand.visible = aimDot.visible = aimLine.visible = !!on;
    if (on) {
      const a = shotAim(ctrl, input.z), w = clamp(a.spread * 2, 0.4, GOAL_W * 2 + 2), h = shootPow > 0.95 ? GOAL_H + 1 : GOAL_H;
      const cz = clamp(a.z, -GOAL_W - 1, GOAL_W + 1), x = a.gx - Math.sign(a.gx) * 0.15;
      aimBand.scale.set(w, h, 1); aimBand.position.set(x, h / 2, cz); aimBand.rotation.y = Math.PI / 2;
      aimBand.material.color.setHex(shootPow > 0.95 ? 0xff4b4b : shootPow > 0.7 ? 0xffd23c : 0x7dff8a);
      aimDot.position.set(x - Math.sign(a.gx) * 0.02, 0.4 + shootPow * 1.6, cz); aimDot.rotation.y = Math.PI / 2;
      const pa = aimLine.geometry.attributes.position; pa.setXYZ(0, ball.x, 0.06, ball.z); pa.setXYZ(1, x, 0.06, cz); pa.needsUpdate = true; aimLine.computeLineDistances();
    } }
  updateTraj();
  if (!restart || state !== 'freeze') {   // a quién va el pase: aro verde bajo el receptor de tu equipo mientras el balón viaja
    const t = ball.target, on = state === 'play' && !ball.owner && t && t.team === 0 && Math.hypot(ball.vx, ball.vz) > 2;
    receiverRing.visible = !!on; if (on) receiverRing.position.set(t.x, 0.04, t.z);
  }
  // cámara: el encuadre lo calcula camera.js; aquí sólo se suaviza
  // zoom al encarar: con el balón en los pies dentro de los últimos 22 m, la cámara se acerca poco a poco
  { const o = ball.owner, on = state === 'play' && o && o === ctrl && o.x * dirOf(o.team) > HL - 22 && Math.abs(o.z) < 24;
    boxZoom += ((on ? 1 : 0) - boxZoom) * (1 - Math.exp(-dt * (on ? 1.6 : 3))); }
  for (const m of stands) m.material.map.offset.y = crowdJump > 0 ? Math.abs(Math.sin(tNow * 13 + m.position.x)) * 0.025 * Math.min(1, crowdJump) : 0;
  crowdJump = Math.max(0, crowdJump - dt);
  officials.setVisible(!showroom && state !== 'menu' && !train, !lowDetail);
  if (!showroom && state !== 'menu' && !train) {
    const lineOf = sgn => { const t = dirOf(0) === sgn ? 0 : 1; const ol = offLine(t); return ol < -1e8 ? sgn * 20 : sgn * ol; };
    officials.update(state === 'replay' ? 0 : dt, tNow, { ball, lineA: lineOf(1), lineB: lineOf(-1), live: state === 'play' || state === 'freeze', cam: camera });
  }
  if (shotCam && (shotCam.t -= dt) <= 0) shotCam = null;
  const camIn = ({ shooter: shotCam ? { x: shotCam.p.x, z: shotCam.p.z, k: Math.min(1, shotCam.t / 0.3) } : null, focus: state === 'goal' ? celebrant : state === 'mvp' ? mvpP : null, state, mode: cameraMode, portrait: camera.aspect < 1.2, ball, ctrl, restart, showroom, t: tNow, replayAngle, boxZoom, attackDir: ctrl ? dirOf(ctrl.team) : 1 });
  const fr = onlineGuest() ? guestFrame(camIn) : cameraFrame(camIn);
  let want = new THREE.Vector3(...fr.pos), look = new THREE.Vector3(...fr.look);
  if (labCam) { want = new THREE.Vector3(...labCam.pos); look = new THREE.Vector3(...labCam.look); camPos.copy(want); camLook.copy(look); }
  if(showroom) { camera.setViewOffset(innerWidth,innerHeight,-innerWidth*0.18,-innerHeight*0.08,innerWidth,innerHeight); }
  else if(camera.view?.enabled) camera.clearViewOffset();
  camPos.lerp(want, 1 - Math.exp(-dt * 3));
  camLook.lerp(look, 1 - Math.exp(-dt * 4));
  camera.position.copy(camPos);
  if (shake > 0) { shake -= dt; camera.position.x += rnd(-1, 1) * shake; camera.position.y += rnd(-1, 1) * shake; }
  camera.lookAt(camLook);
  // joystick relativo a la pantalla con la cámara Pro y en el invitado (campo girado)
  if (cameraMode === 'pro' || onlineGuest()) { let fx = camLook.x - camPos.x, fz = camLook.z - camPos.z; const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n; camRel = { rx: -fz, rz: fx, fx: -fx, fz: -fz }; }
  else camRel = null;
  rainTick(dt);
  { const gold = q => q.info && (q.info.super || (Admin.on && Admin.flags.aura && q.team === 0));
    let key = ''; for (const q of players) if (gold(q)) key += q.info.id + ':' + q.team + q.idx + ','; if (key !== auraKey) { auraKey = key; FX.setAuras(players.filter(gold)); } }
  if (state !== 'replay') FX.trail(ball, dt, Admin.on && Admin.flags.fire); FX.update(dt, { ball, visible: !showroom && state !== 'menu' && !lowDetail });
  renderer.render(scene, camera);
  clipFrame();
  drawHUD();
  drawRestart();
}

const radar = $('radar'), rg = radar.getContext('2d');
function drawHUD() {
  if (state === 'menu') return;
  const W = radar.width, H = radar.height, sx = W / 110, sz = H / 72;
  rg.fillStyle = '#145c26cc'; rg.fillRect(0, 0, W, H);
  rg.strokeStyle = '#ffffff88'; rg.lineWidth = 1.5; rg.strokeRect(2.5 * sx, 2 * sz, 105 * sx, 68 * sz);
  rg.beginPath(); rg.moveTo(W / 2, 2 * sz); rg.lineTo(W / 2, H - 2 * sz); rg.stroke();
  const mr = onlineGuest() ? -1 : 1, P = (x, z) => [(x * mr + 55) * sx, (z * mr + 36) * sz];   // invitado: radar girado como su cámara
  for (const p of players) {
    const [x, y] = P(p.x, p.z); rg.fillStyle = p === ctrl ? '#ffd23c' : p.team === (onlineGuest() ? 1 : 0) ? '#4d8dff' : '#ff4b4b';
    rg.beginPath(); rg.arc(x, y, p === ctrl ? 4.5 : 3.2, 0, 7); rg.fill();
  }
  const [bx, by] = P(ball.x, ball.z); rg.fillStyle = '#fff'; rg.beginPath(); rg.arc(bx, by, 2.6, 0, 7); rg.fill();
  $('clock').textContent = minuteStr() + "'";
  $('pw').style.height = (shootHeld ? shootPow * 100 : 0) + '%';
  $('sw').style.height = Math.round((ctrl ? ctrl.sta : 1) * 100) + '%';
  $('ppw').style.height = (passHeld ? passPow * 100 : 0) + '%';
  const att = ball.owner === ctrl, thr = att && setPiece === 'throw' && state === 'freeze';
  const guideBall=new THREE.Vector3(ball.x,ball.y,ball.z).project(camera);
  setControlGuideContext({attacking:att,incoming:!ball.owner&&ball.target===ctrl&&ball.last===ctrl?.team,restart:!!restart&&state==='freeze',throwing:thr,keeper:!!ctrl?.holdBall,passLong:passHeld&&passPow>=.42,passCharge:passHeld?passPow:null,shotCharge:shootHeld?shootPow:null,ball:guideBall.z<1?{x:(guideBall.x+1)*innerWidth/2,y:(1-guideBall.y)*innerHeight/2}:null});
  setTxt('b-pass', thr ? 'SACAR' : att ? (passHeld&&passPow>=.42?'PASE LARGO':'PASE') : 'CAMBIO');
  setTxt('b-shoot', thr ? 'LARGO' : att ? 'TIRO' : 'ENTRADA');
  setTxt('b-long', att ? 'AL HUECO' : 'PRESIÓN');
  setTxt('b-cross',att ? 'CENTRO' : 'CONTENER');
  setTxt('b-sprint', att ? 'SPRINT\nregate' : 'SPRINT');
}
const txtCache = {};
function setTxt(id, t) { if (txtCache[id] !== t) { txtCache[id] = t; $(id).querySelector('span').textContent=t; } }
const tagV = new THREE.Vector3();
function placeTag() {
  const el = $('tag'); if (el.classList.contains('hide')) return;
  tagV.set(ctrl.x, 2.65, ctrl.z).project(camera);
  el.style.left = ((tagV.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - tagV.y) / 2 * innerHeight) + 'px';
  if (el.dataset.p !== ctrl.name) { el.dataset.p = ctrl.name; el.querySelector('b').textContent = ctrl.name; el.querySelector('i').textContent = ctrl.ovr; }
  const lv = ctrl.sta > 0.6 ? 'hi' : ctrl.sta > 0.35 ? 'mid' : 'lo';
  if (el.dataset.s !== lv) { el.dataset.s = lv; el.className = 'st-' + lv; }
  // barra de potencia encima del jugador mientras se mantiene TIRO o PASE (la del botón queda bajo el pulgar).
  // Tiro: verde → amarillo → rojo (al máximo puede irse por encima). Pase: corto = raso, pasada la marca = por alto.
  const held = ball.owner === ctrl && (shootHeld || passHeld), v = shootHeld ? shootPow : passPow, pb = $('powbar');
  pb.classList.toggle('hide', !held);
  if (held) {
    const kind = shootHeld ? (setPiece === 'throw' ? 'pase' : 'tiro') : 'pase';
    pb.dataset.k = kind; $('powfill').style.width = Math.round(v * 100) + '%';
    pb.dataset.z = kind === 'tiro' ? (v > 0.95 ? 'r' : v > 0.7 ? 'y' : 'g') : (v < 0.2 ? 'g' : 'b');
    $('powlbl').textContent = '';   // sin texto: el tipo de pase o tiro lo dice la flecha en el campo (antes ponía «POR ALTO» desde 0,2 aunque el pase salía raso hasta 0,42)
  }
  // acción preparada (se ejecuta una vez al llegar el balón o al recuperarse; se borra con pérdida, falta o saque)
  const q = firstTime && firstTime.p === ctrl ? { k: firstTime.kind, txt: 'DE PRIMERAS: ' + ({ pass: 'PASE', through: 'HUECO', shot: 'TIRO' })[firstTime.kind] }
    : ctrl.tackleQueued > 0 ? { k: 'tackle', txt: 'ENTRADA…' } : null, ql = $('qlbl');
  ql.classList.toggle('hide', !q);
  if (q && ql.textContent !== q.txt) { ql.textContent = q.txt; ql.dataset.k = q.k; }
}
let giT = null;
function showGoalInfo(team, p, min) {
  const el = $('goalinfo');
  el.innerHTML = `<img src="${crestURL(clubs[team], 48)}" alt=""><span></span>`;
  el.querySelector('span').textContent = (p ? p.name + ' · ' : '') + min + "'";
  el.classList.add('on'); clearTimeout(giT); giT = setTimeout(() => el.classList.remove('on'), 3200);
}
function updateScore() {
  const el = $('sc'), txt = score[0] + ' - ' + score[1], changed = el.textContent !== txt && el.textContent !== '';
  el.textContent = txt;
  if (changed) { const sb = $('score'); sb.classList.remove('pop'); void sb.offsetWidth; sb.classList.add('pop'); }   // marcador: destello al cambiar
}

// ---------- Flujo de pantallas ----------
const SCREENS = ['achm', 'carm', 'sqvm', 'modesm', 'evm', 'compm', 'trainm', 'home', 'menu', 'rivalm', 'prem', 'setm', 'endm', 'pausem', 'subm', 'mym', 'squadm'];
function go(id) {
  if (id === 'mym') { openMyTab('club'); return; }
  for (const s of SCREENS) $(s).classList.toggle('hide', s !== id);
  if (id === 'home') renderHome();
  if (id === 'setm') syncOpts();
  if (id === 'modesm') renderModes();
  if (id === 'carm') renderCareer();
  if (id === 'evm') renderEvents();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
let introT = 0;
function startMatch() {
  clipReset(); if ($('end-share')) $('end-share').hidden = true;
  if (tut) tutEnd(false);
  Sound.init(); restart=null; clearInput(); autoplay=false; accumulator=0;
  score = [0, 0]; clock = 0; half = 1; flip = 1; replayDone = false; recCount = 0; shootHeld = false; passHeld = false; firstTime = null;
  shootout = null; lastPens = null; drawShootout();
  wasBehind = false; lastTurnover = -99; talkT = 3; lastZone = ''; addShown = false;
  addT = [MATCH_SECONDS * (0.006 + Math.random() * 0.01), MATCH_SECONDS * (0.012 + Math.random() * 0.016)];
  stats = { poss: [0, 0], shots: [0, 0], goals: [] };
  formName0 = FORMS[mode === 'my' ? My.form : userForm] ? (mode === 'my' ? My.form : userForm) : '4-4-2';
  forms[0] = FORMS[formName0].slots; forms[1] = FORMS['4-4-2'].slots;
  makeTeams(); setHomes(); updateScore(); setScoreboard(); applyStadium();
  for (const l of squads) for (const i of l) { i.ms = { g: 0, s: 0, p: 0, pc: 0, t: 0, sv: 0 }; i.played = false; }
  for (const p of roster) p.info.played = true;
  for (const s of SCREENS) $(s).classList.add('hide');
  document.body.classList.add('playing'); Music.setMatch(true);
  applyEventSetup();
  applyWeather(weatherPref);
  placeAll(0);
  // Presentación: cámara alrededor del estadio con los escudos
  $('in0').src = crestURL(clubs[0], 96); $('in1').src = crestURL(clubs[1], 96);
  $('inleague').textContent = clubs[0].mine ? 'MI EQUIPO' : (LEAGUES[clubs[1].league] || LEAGUES[0]).name.toUpperCase();
  $('invs').textContent = clubs[0].name + ' vs ' + clubs[1].name;
  $('intro').classList.remove('hide'); state = 'intro'; introT = 4.5; Sound.roar();
}
// Evento: marcador y minuto de salida, y uno menos si toca
let curEvent = null, wasBehind = false;
function applyEventSetup() {
  if (mode !== 'event' || !curEvent) return;
  const su = Events.get(curEvent).setup;
  score = su.score.slice(); updateScore();
  if (su.minute >= 45) { half = 2; flip = -1; setHomes(); }
  clock = su.minute / 90 * MATCH_SECONDS;
  if (su.sendOff) { const v = teams[0].filter(q => q.role === 'MF').pop() || teams[0].find(q => q.role !== 'GK'); if (v) sendOff(v); }
}
// frase de presentación del partido según la competición (y la lluvia)
function introKey() {
  if (isComp(mode)) {
    Comp.use(mode); const st = Comp.state, nx = Comp.next(); if (!st || !nx) return null;
    if (/FINAL/.test(nx.label)) return 'k_final';
    return mode === 'league' ? 'k_league' : mode === 'champ' ? 'k_champ' : 'k_cup';
  }
  if (mode === 'career') { const nx = Career.next(); if (nx) return /FINAL/.test(nx.label) ? 'k_final' : nx.cup ? 'k_cup' : 'k_league'; }
  return weather === 'lluvia' ? 'k_rain' : null;
}
function endIntro() {
  if (state !== 'intro' || onlineGuest()) return;
  $('intro').classList.add('hide'); $('hud').classList.remove('hide');
  placeAll(0); Sound.whistle(1);
  const ik = introKey();
  if (!ik || !Sound.say(ik, 2, ['kickoff', null])) Sound.say('kickoff', 2);
}
$('intro').addEventListener('pointerdown', endIntro);
const quickMatch = () => { mode = 'quick'; startMatch(); };
// ---------- Entrenamiento: ejercicios cortos con el motor del partido (situations.js → DRILLS, training.js juzga) ----------
let train = null;   // { i, ok, ko, S, t, out, wait, sc }
function startTraining(i) {
  applyWeather('noche');
  Sound.init(); restart = null; clearInput(); autoplay = false; accumulator = 0; mode = 'train';
  score = [0, 0]; clock = 30; half = 1; flip = 1; replayDone = false; recCount = 0; shootHeld = false; passHeld = false; firstTime = null;
  stats = { poss: [0, 0], shots: [0, 0], goals: [] }; addT = [0, 0]; addShown = true;
  formName0 = '4-4-2'; forms[0] = forms[1] = FORMS['4-4-2'].slots;   // los ejercicios están pensados para 4-4-2
  makeTeams(); setHomes(); updateScore(); setScoreboard();
  for (const l of squads) for (const q of l) q.ms = { g: 0, s: 0, p: 0, pc: 0, t: 0, sv: 0 };
  for (const s of SCREENS) $(s).classList.add('hide');
  document.body.classList.add('playing', 'training'); Music.setMatch(false);
  $('intro').classList.add('hide'); $('hud').classList.remove('hide'); $('trainbar').classList.remove('hide');
  train = { i, ok: 0, ko: 0 }; trainReset();
}
function trainReset() {
  const dr = DRILLS[train.i];
  clearInput(); firstTime = null; score = [0, 0]; updateScore(); celebrant = null; $('goalinfo').classList.remove('on'); $('banner').classList.remove('on');
  train.S = setupSituation(dr); train.t = 0; train.out = null; train.wait = 0; train.sc = 0; train.memo = {};
  $('tr-name').textContent = dr.name; $('tr-hint').textContent = dr.hint; delete $('tr-hint').dataset.r; trainScore('');
}
function trainScore(extra) { $('tr-score').textContent = '✓ ' + train.ok + '  ✗ ' + train.ko + (extra ? '  · ' + extra : ''); }
function trainTick(dt) {
  if (state === 'pause' || state === 'menu') return false;
  if (train.out) {                              // resultado mostrado: el juego sigue un momento y se repite solo
    train.wait -= dt; if (train.wait <= 0) { trainReset(); return true; }
    return false;
  }
  train.t += dt;
  const dr = DRILLS[train.i], goal = score[0] + score[1] > train.sc ? (score[0] > 0 ? 0 : 1) : null;
  const r = trainJudge(dr, { ball, att: train.S.att, def: train.S.def, events, d: dirOf(0), t: train.t, restart, goal, memo: train.memo });
  if (r && r.res) {
    train.out = r; train.wait = r.res === 'ok' ? 1.6 : r.res === 'rep' ? 0.9 : 1.3; if (r.res !== 'rep') train[r.res]++;
    logEvent('drill', { id: dr.id, res: r.res, why: r.why, tip: r.tip || '' });
    flash(r.res === 'ok' ? '✓ ' + r.why.toUpperCase() : r.why.toUpperCase(), 1200); trainScore('');
    if (r.tip) { $('tr-hint').textContent = (r.res === 'ok' ? '✓ ' : '✗ ') + r.tip; $('tr-hint').dataset.r = r.res; train.wait += 1.2; }   // por qué salió así (hasta el siguiente intento)
    if (r.res === 'ok') Sound.whistle(1);
  } else if (r && r.progress) trainScore(r.progress);
  return false;
}
function renderTrain() {
  $('trlist').innerHTML = DRILLS.map((dr, i) => `<button class="drill" data-dr="${i}"><b>${esc(dr.name)}</b><small>${esc(dr.hint)}</small></button>`).join('');
}
function myMatch() { mode = 'my'; startMatch(); }
// Valoraciones 0-10 como en las retransmisiones
function rating(info, t) {
  const m = info.ms || {}, gd = score[t] - score[1 - t];
  let r = 6.2 + (m.g || 0) * 1.1 + (m.s || 0) * 0.12 + (m.pc || 0) * 0.05 + (m.t || 0) * 0.22 + (m.sv || 0) * 0.45 + Math.sign(gd) * 0.35;
  if (info.pos === 'POR') r -= score[1 - t] * 0.35; else if (['DFC', 'LD', 'LI'].includes(info.pos)) r -= score[1 - t] * 0.15;
  return clamp(Math.round(r * 10) / 10, 3, 10);
}
function statRows() {
  const tp = stats.poss[0] + stats.poss[1] || 1, p0 = Math.round(stats.poss[0] / tp * 100);
  const sum = (t, k) => squads[t].reduce((a, i) => a + ((i.ms && i.ms[k]) || 0), 0);
  return [['Posesión', p0 + '%', (100 - p0) + '%'], ['Tiros', stats.shots[0], stats.shots[1]], ['Pases', sum(0, 'p'), sum(1, 'p')],
    ['Pases buenos', sum(0, 'pc'), sum(1, 'pc')], ['Robos', sum(0, 't'), sum(1, 't')], ['Paradas', sum(0, 'sv'), sum(1, 'sv')]];
}
const rowsHTML = rows => `<tr><th>${esc(clubs[0].short)}</th><th></th><th>${esc(clubs[1].short)}</th></tr>` + rows.map(([k, a, b]) => `<tr><td>${a}</td><th>${k}</th><td>${b}</td></tr>`).join('');
function showHT() {
  if (autoplay) return;
  $('htscore').textContent = clubs[0].short + ' ' + score[0] + ' - ' + score[1] + ' ' + clubs[1].short;
  $('htstats').innerHTML = rowsHTML(statRows().slice(0, 5));
  $('htm').classList.remove('hide'); htWait = true;   // no sigue solo: Continuar o Cambios
}
$('ht-go').onclick = () => { htWait = false; celebrate = Math.min(celebrate, 0.4); $('subm').classList.add('hide'); };
$('ht-subs').onclick = () => { subSel = null; renderSubs(); $('htm').classList.add('hide'); $('subm').classList.remove('hide'); };
const isComp = m => m === 'league' || m === 'cup' || m === 'champ';
function endMatch() {
  if (isComp(mode)) Comp.use(mode);
  if (isComp(mode) && Comp.isKO && !autoplay && !shootout && !lastPens && score[0] === score[1]) { startShootout(); return; }   // copa: empate → penaltis
  if (mode === 'career' && Career.isKO && !autoplay && !shootout && !lastPens && score[0] === score[1]) { startShootout(); return; }
  state = 'end'; setPiece = null; Sound.whistle(3); Sound.say('end', 3);
  $('end-share').hidden = !lastClip(); $('share-goal').hidden = true;
  if (onlineHost()) { online.net.send('end', { sc: score.slice() }); $('again').classList.add('hide'); showRematch(); }
  if (autoplay) return;
  Music.setMatch(false); document.body.classList.remove('playing');
  const r = score[0] > score[1] ? '¡Victoria!' : score[0] < score[1] ? 'Derrota' : 'Empate';
  $('final').innerHTML = `<img src="${crestURL(clubs[0], 56)}" alt=""> <span>${score[0]} - ${score[1]}</span> <img src="${crestURL(clubs[1], 56)}" alt="">`;
  $('result').textContent = lastPens ? (lastPens[0] > lastPens[1] ? '¡Victoria en los penaltis!' : 'Derrota en los penaltis') + ' (' + lastPens[0] + '-' + lastPens[1] + ')' : r;
  const achX = {};
  $('again').textContent = isComp(mode) || mode === 'event' || mode === 'career' ? 'Continuar' : $('again').dataset.txt || ($('again').dataset.txt = $('again').textContent);
  if (isComp(mode)) {
    const lines = Comp.result(score[0], score[1], lastPens) || [], st = Comp.state;
    let head = '';
    if (st && st.done) {
      head = st.kind === 'league' ? '<b>Fin de la liga: ' + st.pos + 'º</b>' : st.champion ? '<b>🏆 ¡CAMPEÓN DE ' + COMP_NAME[st.kind].toUpperCase() + '!</b>' : st.pos === 'grupos' ? '<b>Eliminado en la fase de grupos</b>' : '<b>Eliminado</b>';
      if (lines.prize) { My.addCoins(lines.prize); head += '<br>+' + lines.prize + ' monedas para Mi Equipo'; }
      head += '<br>';
    } else if (st && st.kind === 'champ' && st.round === 3) head = '<b>¡Pasas a cuartos! (' + st.groupPos + 'º de grupo)</b><br>';
    if (st && st.done) Sound.say(st.champion ? 'k_champion' : st.out ? 'k_out' : 'end', 4);
    if (st && st.done && st.champion) achX.title = st.kind;
    $('reward').innerHTML = head + (lines.length ? '<small>Otros resultados: ' + lines.map(esc).join(' · ') + '</small>' : '');
  } else if (mode === 'career' && Career.state) {
    const sc = stats.goals.filter(g => g.team === 0 && g.id != null).map(g => g.id), pl = squads[0].filter(i => i.played).map(i => i.id);
    const lines = Career.result(score[0], score[1], lastPens, sc, pl) || [], st = Career.state;
    let head = '<b>Confianza de la directiva: ' + st.conf + '%</b><br>';
    if (lines.fired) head = '<b>❌ La directiva te ha despedido</b><br>';
    const last = st.results[st.results.length - 1];
    if (last && last.cup && (st.cupWon || st.cupOut) && st.results.filter(r => r.cup).length === st.cround + 1) Sound.say(st.cupWon ? 'k_champion' : 'k_out', 4);
    else if (lines.summary && lines.summary.pos === 1) Sound.say('k_champion', 4);
    if (last && last.cup && st.cupWon && st.cround === 2 && st.results.filter(r => r.cup).length === 3) achX.title = 'cup';
    if (lines.summary) { achX.seasonDone = !lines.summary.fired; if (lines.summary.pos === 1) achX.title = 'league'; achX.double = lines.summary.pos === 1 && lines.summary.cupWon; }
    else if (lines.summary) head += '<b>Fin de la temporada ' + lines.summary.season + ': ' + lines.summary.pos + 'º en liga' + (lines.summary.cupWon ? ' · 🏆 campeón de copa' : '') + '</b><br>';
    $('reward').innerHTML = head + (lines.length ? '<small>Otros resultados: ' + lines.map(esc).join(' · ') + '</small>' : '');
  } else if (mode === 'event' && curEvent) {
    const ev = Events.get(curEvent), r = Events.finish(curEvent, score);
    if (r.coins) My.addCoins(r.coins);
    $('reward').innerHTML = (r.ok ? '<b>✅ Reto superado: ' + esc(ev.name) + '</b>' + (r.coins ? '<br>+' + r.coins + ' monedas para Mi Equipo' : '<br><small>Ya lo cobraste esta semana</small>') : '<b>❌ Reto no superado</b><br><small>' + esc(ev.desc) + '</small>');
  }
  { const sum = k => squads[0].reduce((a, i) => a + ((i.ms && i.ms[k]) || 0), 0);
    if (mode === 'my') $('reward').innerHTML = '+' + My.reward(score[0], score[1], { tackles: sum('t'), passes: sum('pc'), shots: stats.shots[0] }) + ' monedas · total ' + My.coins.toLocaleString('es-ES')
      + ' · '+walletMoney(My.lastGems,'gem')+ My.lastNotes.map(n => '<br><b>' + esc(n) + '</b>').join('') + '<br><small>Temporada: ' + My.season.pts + ' pts en ' + My.season.p + ' partidos · División ' + My.div + '</small>';
    else if (!isComp(mode) && mode !== 'event' && mode !== 'career') $('reward').innerHTML = ''; }
  if (!tut && !autoplay) setTimeout(() => Native.maybeAsk(), 2500);   // app: permiso de notificaciones tras el primer partido
  if (!tut) {   // logros: una vez cada uno, con monedas para Mi Equipo
    const by = {}; for (const g of stats.goals) if (g.team === 0 && g.name) by[g.name] = (by[g.name] || 0) + 1;
    const got = Ach.check({ match: true, gf: score[0], ga: score[1], win: score[0] > score[1] || !!(lastPens && lastPens[0] > lastPens[1]), wasBehind, maxScorer: Math.max(0, ...Object.values(by)),
      diff: DIFFS.indexOf(diff), weather, pens: lastPens, ...achX });
    const coins = got.reduce((a, x) => a + x.coins, 0); if (coins) My.addCoins(coins);
    if (got.length) $('reward').innerHTML += got.map(a => `<div class="achnew">${a.icon} Logro: <b>${esc(a.name)}</b>${a.coins ? ' · +' + a.coins + ' monedas' : ''}</div>`).join('');
  }
  const sc = t => stats.goals.filter(g => g.team === t).map(g => esc(g.name) + ' ' + g.min + "'").join('<br>') || '—';
  $('stats').innerHTML = rowsHTML(statRows()) + `<tr><td>${sc(0)}</td><th>Goles</th><td>${sc(1)}</td></tr>`;
  const all = [0, 1].flatMap(t => squads[t].filter(i => i.played).map(i => ({ i, t, r: rating(i, t) })));
  const best = all.slice().sort((a, b) => b.r - a.r || ((b.i.ms.g || 0) - (a.i.ms.g || 0)))[0];
  const mine = all.filter(a => a.t === 0).sort((a, b) => b.r - a.r);
  const col = r => (r >= 8 ? '#3ddc84' : r >= 6.5 ? '#ffd23c' : r >= 5.5 ? '#fff' : '#ff6b6b');
  $('mvp').innerHTML = (best ? `⭐ Jugador del partido: <b>${esc(best.i.name)}</b> (${esc(clubs[best.t].short)}) · ${best.r.toFixed(1)}` : '') +
    `<div class="ratings">${mine.map(a => `<span>${a.i.pos} ${esc(a.i.name)} <em style="color:${col(a.r)}">${a.r.toFixed(1)}</em></span>`).join('')}</div>`;
  $('hud').classList.add('hide');
  // jugador del partido: antes del resumen, la cámara va a él y saluda a la grada (toca para saltar)
  const mp = best && !tut && (!navigator.webdriver || mvpTest) ? players.find(q => q.info === best.i && q.g.visible) : null;
  if (mp) startMvp(mp, best); else $('endm').classList.remove('hide');
}
let mvpP = null, mvpT = 0, mvpTest = false;
function startMvp(p, best) {
  mvpP = p; mvpT = 4.2; state = 'mvp'; ball.owner = null; ball.vx = ball.vz = ball.vy = 0; ball.y = -5;
  for (const q of players) { q.vx = q.vz = 0; q.kickT = q.passT = q.strikeT = q.swingK = q.skillT = q.slideT = q.diveT = q.stun = 0; }
  const sz = Math.sign(p.z) || 1; p.z = clamp(p.z, -HW + 6, HW - 6);
  $('mvpshow').innerHTML = `<small>JUGADOR DEL PARTIDO</small><b>${esc(best.i.name)}</b><span><img src="${crestURL(clubs[best.t], 28)}" alt=""> ${esc(best.i.pos)} · <em>${best.r.toFixed(1)}</em></span>`;
  $('mvpshow').classList.remove('hide'); crowdJump = 3; Sound.roar && Sound.roar();
}
function endMvp() { if (state !== 'mvp') return; state = 'end'; if (mvpP) mvpP.waving = false; mvpP = null; $('mvpshow').classList.add('hide'); $('endm').classList.remove('hide'); }
addEventListener('pointerdown', () => { if (state === 'mvp' && mvpT < 3.6) endMvp(); }, true);
let prevState = 'play';
function clearInput() {
  if (curSlot === 0) resetControls(); else { input.x = input.z = 0; input.press = input.sprint = input.jockey = input.sprintBtn = false; }
  shootHeld=passHeld=false; shootPow=passPow=0;
  for (const sl of slots) if (sl && sl !== slots[curSlot]) { sl.shootHeld = sl.passHeld = false; sl.shootPow = sl.passPow = 0; sl.firstTime = null; }
  firstTime = null; for (const q of players) { q.tackleQueued = 0; q.recvAssist = 0; }   // ninguna acción en cola sobrevive a un saque, falta o pausa
}
addEventListener('blur',()=>{ clearInput(); pauseGame(); });
function pauseGame() { if (online && online.live) { $('pausem').classList.remove('hide'); return; } if (state !== 'play' && state !== 'freeze') return; clearInput(); prevState = state; state = 'pause'; $('pausem').classList.remove('hide'); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$('restart-next').onclick=cycleRestartReceiver;
$('pause').onclick = pauseGame;
$('resume').onclick = () => { if (online && online.live) { $('pausem').classList.add('hide'); return; } state = prevState; $('pausem').classList.add('hide'); $('subm').classList.add('hide'); };
const toMenu = () => {
  if (online) onlineReset();
  clearInput(); restart=null; autoplay=false; state = 'menu'; ['hud', 'htm', 'intro', 'trainbar'].forEach(id => $(id).classList.add('hide'));
  if (mode === 'train') { mode = 'quick'; train = null; }
  shootout = null; drawShootout();
  applyWeather('noche'); document.body.classList.remove('playing', 'training'); Music.setMatch(false); placeAll(0); state = 'menu'; go('home');
};
$('quit').onclick = toMenu; $('tomenu').onclick = toMenu;
$('share-goal').onclick = shareGoal; $('end-share').onclick = shareGoal;
$('again').onclick = () => (mode === 'my' ? myMatch() : mode === 'career' ? (toMenu(), openCareer()) : isComp(mode) ? (toMenu(), openComp(mode)) : mode === 'event' ? (toMenu(), go('evm')) : quickMatch());

// --- Inicio ---
function renderHome() {
  $('mycoinsm').textContent=My.coins.toLocaleString('es-ES');$('mygemsm').textContent=My.gems.toLocaleString('es-ES');
  // Mi Equipo
  const mc = My.club(), o = My.ovr(), se = My.season, dl = My.daily;
  $('home-mycrest').src = crestURL(mc, 96); $('home-myname').textContent = mc.name;
  $('home-mystars').textContent = '★'.repeat(starsOf(o)) + '☆'.repeat(5 - starsOf(o));
  $('t-my-sub').textContent = 'Media ' + o + ' · Química ' + My.chem;
  $('home-myinfo').innerHTML = `<li><span>División ${My.div}</span><b>${se.pts} pts</b></li><li><span>Temporada</span><b>Partido ${Math.min(7, se.p + 1)} de 7</b></li><li><span>Objetivos de hoy</span><b>${dl.list.filter(x => x.done).length}/${dl.list.length}</b></li>`;
  // partido rápido
  $('featured-home').src = crestURL(CLUBS[selHome], 96); $('featured-away').src = crestURL(CLUBS[selAway], 96);
  $('featured-names').textContent = CLUBS[selHome].short + ' contra ' + CLUBS[selAway].short;
  // modos: lo que tengas a medias
  const act = ['league', 'cup', 'champ'].map(k => [k, Comp.stateOf(k)]).filter(([, st]) => st && !st.done);
  $('home-modes-sub').textContent = act.length ? act.map(([k]) => COMP_NAME[k] + ': ' + ((Comp.use(k).next() || {}).label || '')).join(' · ') : 'Liga · Copa · Copa de Campeones';
  // eventos
  const ev = Events.list(), left = ev.filter(e => !e.done);
  $('home-ev-coins').textContent = left.reduce((a, e) => a + e.reward, 0).toLocaleString('es-ES');
  $('home-ev-sub').textContent = (ev.length - left.length) + ' de ' + ev.length + ' retos superados esta semana';
  // plantillas: una estrella distinta cada día
  const st = starOfDay(), img = $('home-star');
  img.dataset.face = faceKey(st); $('home-star-name').textContent = st.name; $('home-star-pos').textContent = st.pos + ' · ' + CLUBS[st.club].short + ' · ' + st.ovr;
  faces($('t-squads'));
  $('t-music').title=Music.error||('Rise to Glory · '+(Music.enabled?'Silenciar':'Activar música'));
  $('t-music').setAttribute('aria-label',$('t-music').title);$('t-music').setAttribute('aria-pressed',String(Music.enabled));$('t-music').dataset.muted=String(!Music.enabled);
}
let starPool = null;
function starOfDay() {
  if (!starPool) { starPool = []; for (let i = 0; i < CLUBS.length; i++) for (const p of squad(i)) if (p.ovr >= 84) starPool.push(p); starPool.sort((a, b) => b.ovr - a.ovr); if (!starPool.length) starPool = [squad(0)[0]]; }
  const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return starPool[k % starPool.length];
}
// ---------- Plantillas: cada club con su once en el campo (sólo para ver; 4-4-2, el orden de los datos) ----------
let sqLg = 0, sqClub = null;
function renderSquads() {
  const v = $('sqvview');
  if (sqClub == null) {
    $('sqvm').classList.remove('sqpitch'); $('sqv-title').textContent = 'Plantillas';
    const L = LEAGUES[sqLg], out = [];
    for (let i = L.from; i < L.to; i++) { const c = CLUBS[i], o = teamOvr(squad(i)); out.push(`<button class="clubbtn" data-sq="${i}"><img src="${crestURL(c, 48)}" alt=""><div><b>${esc(c.name)}</b><span>${'★'.repeat(starsOf(o))} ${o}</span></div></button>`); }
    v.innerHTML = `<div class="tabs" id="sqtabs">${LEAGUES.map((L, i) => `<button data-l="${i}" class="${i === sqLg ? 'on' : ''}">${esc(L.name)}</button>`).join('')}</div><div class="clubgrid">${out.join('')}</div>`;
    return;
  }
  const c = CLUBS[sqClub], list = squad(sqClub);
  $('sqvm').classList.add('sqpitch');
  $('sqv-title').textContent = c.name;
  v.innerHTML = `<div class="xiwrap sqv"><aside class="xiside"><img class="sqcrest" src="${crestURL(c, 96)}" alt=""><b>${esc(c.name)}</b><small>Media ${teamOvr(list)} · 4-4-2</small>
      <button class="cta" id="sqv-play">Jugar con ${esc(c.short)}</button></aside>
    ${pitchHTML(list.slice(0, 11), '4-4-2')}
    <aside class="subs"><h4>SUPLENTES <small>${list.length - 11}</small></h4><div class="subsgrid">${list.slice(11).map(p => miniCard(p)).join('')}</div></aside></div>`;
  faces(v);
}
$('t-squads').onclick = () => { sqClub = null; renderSquads(); go('sqvm'); };
$('h-events').onclick = () => go('evm');
$('sqv-back').onclick = () => { if (sqClub != null) { sqClub = null; renderSquads(); } else go('home'); };
$('sqvview').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.l != null) { sqLg = +t.dataset.l; renderSquads(); }
  else if (t.dataset.sq != null) { sqClub = +t.dataset.sq; renderSquads(); }
  else if (t.id === 'sqv-play') { selHome = sqClub; renderPick(); go('menu'); }
});
$('t-quick').onclick = () => { renderPick(); go('menu'); };
// ---------- Modos de juego: Liga, Copa, Copa de Campeones (js/competitions.js) y Eventos (js/events.js) ----------
let compKind = 'league';
$('t-modes').onclick = () => go('modesm');
function renderModes() {
  for (const k of ['league', 'cup', 'champ']) {
    const st = Comp.stateOf(k);
    $('hs-' + k).textContent = !st ? 'Empezar' : st.done ? (st.champion ? '🏆 Campeón' : 'Terminada') : (Comp.use(k).next() || {}).label || '';
  }
  $('hs-ach').textContent = Ach.count + ' de ' + ACH.length;
  { const c = Career.state, nx = Career.next(); $('hs-career').textContent = !c ? 'Empezar' : c.fired ? 'Despedido' : c.over ? 'Fin de temporada ' + c.season : 'T' + c.season + ' · ' + (nx ? nx.label : ''); }
  const ev = Events.list(); $('hs-events').textContent = ev.filter(e => e.done).length + ' de ' + ev.length + ' retos esta semana';
}
function openComp(kind) { compKind = kind; Comp.use(kind); renderComp(); go('compm'); }
const DESC = {
  league: '8 equipos de la liga de tu club, todos contra todos a una vuelta (7 jornadas). Gana quien más puntos sume. Premio: hasta 1.500 monedas.',
  cup: '8 equipos, eliminatorias a partido único: cuartos, semifinal y final. Si hay empate, tanda de penaltis. Premio: 1.200 monedas.',
  champ: 'Tu club y los 15 mejores de las 5 ligas. Fase de grupos (4 grupos de 4, 3 jornadas, pasan los 2 primeros) y después cuartos, semifinal y final (empate = penaltis). Premio: 3.000 monedas.',
};
function renderComp() {
  Comp.use(compKind);
  const st = Comp.state, v = $('compview');
  $('comp-title').textContent = COMP_NAME[compKind];
  const crest = (i, n = 28) => `<img src="${crestURL(CLUBS[i], n)}" alt="">`;
  if (!st) {
    v.innerHTML = `<p class="help">${DESC[compKind]}</p>
      <label class="compsel">Tu club <select id="comp-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
      <button class="cta" id="comp-start">Empezar ${COMP_NAME[compKind].toLowerCase()}</button>`;
    return;
  }
  const nx = Comp.next();
  const tbl = (rows, cls = '', q = 0) => `<table class="ltable ${cls}"><tr><th>#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr>${rows.map((r, i) =>
    `<tr class="${r.id === st.me ? 'me' : ''}${i < q ? ' q' : ''}"><td>${i + 1}</td><td class="l">${crest(r.id, 20)} ${esc(q ? CLUBS[r.id].short : CLUBS[r.id].name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table>`;
  const bracket = (rounds, names) => `<div class="bracket">${rounds.map((rd, i) => `<div class="rd"><small>${names[i]}</small>${rd.map(([a, b]) => `<div class="tie${a === st.me || b === st.me ? ' me' : ''}">${crest(a, 22)} ${esc(CLUBS[a].short)} <em>vs</em> ${crest(b, 22)} ${esc(CLUBS[b].short)}</div>`).join('')}</div>`).join('')}</div>`;
  let body = '';
  if (st.kind === 'league') body = `<div class="tblwrap">${tbl(Comp.table())}</div>`;
  else if (st.kind === 'cup') body = bracket(st.bracket, ['Cuartos', 'Semifinal', 'Final']);
  else body = (st.bracket.length ? bracket(st.bracket, ['Cuartos', 'Semifinal', 'Final']) : '')
    + `<div class="groups">${Comp.groupTables().map((t, i) => `<div><small>GRUPO ${GROUPS[i]}</small>${tbl(t, 'gt', 2)}</div>`).join('')}</div>`;
  const res = st.results.map(r => `<span>${esc(CLUBS[r.rival].short)} ${r.gf}-${r.ga}${r.pens ? ' (pen. ' + r.pens[0] + '-' + r.pens[1] + ')' : ''}</span>`).join('');
  const endTxt = st.kind === 'league' ? (st.pos === 1 ? '🏆 ¡Campeón de liga!' : 'Terminaste ' + st.pos + 'º') : st.champion ? '🏆 ¡Campeón de ' + COMP_NAME[st.kind].toLowerCase() + '!' : st.pos === 'grupos' ? 'Eliminado en la fase de grupos' : 'Eliminado';
  v.innerHTML = (st.done ? `<div class="compend">${endTxt}${st.prize ? `<small> · +${st.prize} monedas</small>` : ''}</div>`
      : `<div class="compnext">${crest(st.me, 40)}<div><small>${esc(nx.label)}</small><b>${esc(CLUBS[st.me].name)} vs ${esc(CLUBS[nx.rival].name)}</b></div>${crest(nx.rival, 40)}</div><button class="cta" id="comp-play">Jugar</button>`)
    + body + (res ? `<p class="help results">Tus partidos: ${res}</p>` : '') + `<button class="link" id="comp-quit">${st.done ? 'Nueva competición' : 'Abandonar'}</button>`;
}
// ---------- Modo carrera (js/career.js): temporadas, directiva, plantilla que evoluciona y fichajes ----------
let carTab = 'temp', carSel = null, carSign = null, carMsg = '';
function openCareer() { carTab = 'temp'; carSel = carSign = null; renderCareer(); go('carm'); }
function renderCareer() {
  const st = Career.state, v = $('carview');
  const crest = (i, n = 28) => `<img src="${crestURL(CLUBS[i], n)}" alt="">`;
  if (!st) {
    v.innerHTML = `<p class="help">Eres el entrenador. Cada temporada juegas una liga de 8 (7 jornadas) y una copa por eliminatorias. La directiva te pone un objetivo y su confianza sube o baja con tus resultados: si llega a 0, te despiden. Tus jugadores cumplen años: los jóvenes mejoran y los veteranos bajan. Con el presupuesto fichas en el mercado.</p>
      <label class="compsel">Tu club <select id="car-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
      <button class="cta" id="car-start">Empezar carrera</button>`;
    return;
  }
  const head = `<div class="carhead">${crest(st.club, 44)}<div><b>${esc(CLUBS[st.club].name)}</b><small>Temporada ${st.season} · Presupuesto ${money(st.budget)}</small>
    <div class="conf"><i style="width:${st.conf}%;background:${st.conf > 55 ? '#3ddc84' : st.conf > 30 ? '#ffd23c' : '#ff6b6b'}"></i></div><small>Confianza de la directiva: ${st.conf}% · Objetivo: ${esc(st.obj.text)}</small></div></div>`;
  if (st.fired) {
    v.innerHTML = head + `<div class="compend">❌ Despedido en la temporada ${st.season}</div><p class="help">La directiva ha perdido la confianza. Puedes empezar otra carrera con el club que quieras.</p>${histHTML(st)}<button class="cta" id="car-new">Nueva carrera</button>`;
    return;
  }
  if (st.over && st.summary) {
    const m = st.summary, up = m.changes.filter(c => c.dv > 0).sort((a, b) => b.dv - a.dv), dn = m.changes.filter(c => c.dv < 0).sort((a, b) => a.dv - b.dv);
    v.innerHTML = head + `<div class="compend">${m.pos === 1 ? '🏆 ¡Campeón de liga!' : 'Liga: ' + m.pos + 'º'}${m.cupWon ? ' · 🏆 Copa' : ''}</div>
      <p class="help"><b>${m.ok ? '✅ Objetivo cumplido' : '❌ Objetivo no cumplido'}</b> (${esc(m.obj)}) · Premios: +${money(m.prize)}${m.top && m.top.goals ? ' · Máximo goleador: ' + esc(m.top.name) + ' (' + m.top.goals + ')' : ''}</p>
      <div class="carprog"><div><small>MEJORAN</small>${up.map(c => `<span>${esc(c.name)} <em class="up">+${c.dv} → ${c.ovr}</em></span>`).join('') || '<span>—</span>'}</div>
      <div><small>BAJAN</small>${dn.map(c => `<span>${esc(c.name)} <em class="dn">${c.dv} → ${c.ovr}</em></span>`).join('') || '<span>—</span>'}</div>
      <div><small>SE RETIRAN · CANTERA</small>${m.retired.map((n, i) => `<span>${esc(n)} → ${esc(m.youth[i])}</span>`).join('') || '<span>—</span>'}</div></div>
      <button class="cta" id="car-next">Empezar temporada ${st.season + 1}</button>`;
    return;
  }
  const tabs = `<div class="cartabs">${[['temp', 'Temporada'], ['plant', 'Plantilla'], ['merc', 'Mercado'], ['hist', 'Historial']].map(([k, n]) => `<button data-ctab="${k}" class="${carTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (carTab === 'temp') {
    const nx = Career.next();
    const tbl = `<table class="ltable"><tr><th>#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr>${Career.table().map((r, i) =>
      `<tr class="${r.id === st.club ? 'me' : ''}${i < st.obj.pos ? ' q' : ''}"><td>${i + 1}</td><td class="l">${crest(r.id, 20)} ${esc(CLUBS[r.id].name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table>`;
    const cup = st.cupWon ? '🏆 Campeón de copa' : st.cupOut ? 'Eliminado de la copa' : ['Cuartos', 'Semifinal', 'Final'][st.cround] + ' de copa';
    const res = st.results.map(r => `<span>${r.cup ? '🏆 ' : ''}${esc(CLUBS[r.rival].short)} ${r.gf}-${r.ga}${r.pens ? ' (pen. ' + r.pens[0] + '-' + r.pens[1] + ')' : ''}</span>`).join('');
    body = (nx ? `<div class="compnext">${crest(st.club, 40)}<div><small>${esc(nx.label)}</small><b>${esc(CLUBS[st.club].name)} vs ${esc(CLUBS[nx.rival].name)}</b></div>${crest(nx.rival, 40)}</div><button class="cta" id="car-play">Jugar</button>` : '')
      + `<div class="tblwrap">${tbl}</div><p class="help">Copa: ${cup}${res ? '<br>Tus partidos: ' + res : ''}</p>`;
  } else if (carTab === 'plant') {
    const sq = st.squad, tag = p => `<small class="age">${p.age} años · ${p.apps} PJ · ${p.goals} G</small>`;
    body = `<p class="help">Toca dos jugadores para cambiarlos de sitio (titular ↔ suplente). Los porteros sólo se cambian entre ellos.</p>
      <div class="carplant">${pitchHTML(sq, '4-4-2', { per: (i, p) => ({ sel: carSel === p.id }) })}<div class="bench">${sq.slice(11).map(p => miniCard(p, { sel: carSel === p.id })).join('')}</div></div>
      <div class="carlist">${sq.map(p => `<span><b>${p.pos}</b> ${esc(p.name)} <em>${p.ovr}</em> ${tag(p)}</span>`).join('')}</div>`;
  } else if (carTab === 'merc') {
    const m = Career.market();
    if (carSign) {
      const inP = m.find(p => p.id === carSign);
      body = inP ? `<p class="help">¿A quién sustituye <b>${esc(inP.name)}</b> (${inP.pos}, ${inP.ovr}, ${money(inP.price)})? El que sale se vende por el 80 % de su valor.</p>
        <div class="bench">${st.squad.filter(p => (p.role === 'GK') === (inP.role === 'GK')).map(p => `<div class="mkt">${miniCard(p)}<small>venta ${money(+(valueOf(p) * 0.8).toFixed(1))}</small><button class="cta sm" data-out="${p.id}">Sale</button></div>`).join('')}</div>
        <button class="link" id="car-cancel">Cancelar</button>` : '';
    } else body = `<p class="help">Presupuesto: <b>${money(st.budget)}</b>. Las ofertas cambian cada temporada.</p>
      <div class="bench">${m.map(p => `<div class="mkt">${miniCard(p)}<small>${p.age} años · ${money(p.price)}</small><button class="cta sm" data-buy="${p.id}">Fichar</button></div>`).join('') || '<p class="help">No quedan ofertas esta temporada.</p>'}</div>`;
  } else body = histHTML(st);
  v.innerHTML = head + tabs + (carMsg ? `<p class="help carmsg">${esc(carMsg)}</p>` : '') + body + `<button class="link" id="car-quit">Abandonar carrera</button>`; carMsg = '';
  faces(v);
}
const histHTML = st => `<div class="carhist">${st.history.length ? st.history.map(h => `<span>Temporada ${h.season}: ${h.pos}º${h.cup ? ' · 🏆 Copa' : ''} ${h.ok ? '✅' : '❌'}</span>`).join('') : '<span>Aún no has terminado ninguna temporada.</span>'}</div>`;
$('t-career').onclick = openCareer;
$('t-ach').onclick = () => { const l = Ach.list();
  $('achview').innerHTML = `<p class="help">${l.filter(a => a.done).length} de ${l.length} logros · ${Ach.played} partidos jugados. Cada logro da sus monedas una sola vez.</p><div class="achlist">${l.map(a => `<div class="ach${a.done ? ' done' : ''}"><span>${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div><em>${a.done ? '✓' : a.coins ? '+' + a.coins : ''}</em></div>`).join('')}</div>`;
  go('achm'); };
$('carview').addEventListener('click', e => {
  const t = e.target.closest('button, .mc'); if (!t) return;
  if (t.id === 'car-start') { Career.start(+$('car-club').value); carTab = 'temp'; renderCareer(); }
  else if (t.id === 'car-new' || (t.id === 'car-quit' && confirm('¿Abandonar la carrera? Se borra todo su progreso.'))) { Career.quit(); renderCareer(); }
  else if (t.id === 'car-next') { Career.nextSeason(); carTab = 'temp'; renderCareer(); }
  else if (t.id === 'car-play') { const nx = Career.next(); if (!nx) return; mode = 'career'; selHome = nx.me; selAway = nx.rival; openPrem('carm'); }
  else if (t.dataset.ctab) { carTab = t.dataset.ctab; carSel = carSign = null; renderCareer(); }
  else if (t.dataset.buy) { carSign = +t.dataset.buy; renderCareer(); }
  else if (t.id === 'car-cancel') { carSign = null; renderCareer(); }
  else if (t.dataset.out) { const r = Career.sign(carSign, +t.dataset.out); carSign = null; carMsg = r.ok ? '✅ Fichado ' + r.in + ' (' + money(r.price) + ') · sale ' + r.out + ' (+' + money(r.sale) + ')' : '❌ ' + r.why; renderCareer(); }
  else if (t.classList.contains('mc') && carTab === 'plant') {
    const id = +t.dataset.id;
    if (carSel == null) carSel = id; else if (carSel === id) carSel = null; else { if (Career.swap(carSel, id) === false) carMsg = 'Los porteros sólo se cambian entre ellos'; carSel = null; }
    renderCareer();
  }
});
$('t-league').onclick = () => openComp('league');
$('t-cup').onclick = () => openComp('cup');
$('t-champ').onclick = () => openComp('champ');
$('t-events').onclick = () => go('evm');
$('compview').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  Comp.use(compKind);
  if (t.id === 'comp-start') { Comp.start(compKind, +$('comp-club').value); renderComp(); }
  else if (t.id === 'comp-quit') { if (Comp.state.done || confirm('¿Abandonar la competición?')) { Comp.quit(); renderComp(); } }
  else if (t.id === 'comp-play') { const nx = Comp.next(); if (!nx) return; mode = compKind; selHome = nx.me; selAway = nx.rival; openPrem('compm'); }
});
function renderEvents() {
  const list = Events.list();
  $('evview').innerHTML = `<p class="help">Retos de un partido. Cada uno da monedas de Mi Equipo la primera vez que lo superas cada semana (se renuevan el lunes).</p>
    <label class="compsel">Tu club <select id="ev-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
    <div class="evlist">${list.map(e => `<div class="evc${e.done ? ' done' : ''}"><b>${e.icon} ${esc(e.name)}</b><small>${esc(e.desc)}</small><em>${e.done ? '✓ Superado esta semana' : '+' + e.reward + ' monedas'}</em><button class="cta" data-ev="${e.id}">Jugar</button></div>`).join('')}</div>`;
}
$('evview').addEventListener('click', e => {
  const b = e.target.closest('[data-ev]'); if (!b) return;
  const ev = Events.get(b.dataset.ev); curEvent = ev.id; mode = 'event';
  selHome = +$('ev-club').value; selAway = Events.rival(ev, selHome); openPrem('evm');
});
$('h-set').onclick = () => go('setm');
$('t-music').onclick=()=>Music.toggle();
$('t-train').onclick = () => { renderTrain(); go('trainm'); };
$('trlist').addEventListener('click', e => { const b = e.target.closest('[data-dr]'); if (b) startTraining(+b.dataset.dr); });
$('tr-again').onclick = () => { if (train) trainReset(); };
$('tr-list').onclick = () => { toMenu(); renderTrain(); go('trainm'); };
addEventListener('keydown', e => { if (train && (e.key === 'r' || e.key === 'R') && (state === 'play' || state === 'freeze' || state === 'goal')) trainReset(); });
// Jugar de Mi Equipo = partido de liga contra un rival de tu división (directo a la previa)
const openMyTab = tab => { go(null); openMy(() => { mode = 'my'; selAway = My.rival(); openPrem('home'); }, () => { renderPick(); if ($('mym').classList.contains('hide')) go('home'); }, tab); };
$('mybtn').onclick = () => openMyTab('club');
$('t-packs').onclick = () => openMyTab('packs');
$('t-market').onclick = () => openMyTab('market');

// --- Rejilla de clubes (elegir rival y editar nombres) ---
const gridLg = { rv: 0 };
function renderClubGrid(k) {
  if (k === 'rv') gridLg.rv = gridLg.rv || 0;
  $(k + 'tabs').innerHTML = LEAGUES.map((L, i) => `<button data-l="${i}" class="${i === gridLg[k] ? 'on' : ''}">${esc(L.name)}</button>`).join('');
  const L = LEAGUES[gridLg[k]], out = [];
  for (let i = L.from; i < L.to; i++) {
    const c = CLUBS[i], o = teamOvr(squad(i));
    out.push(`<button class="clubbtn" data-ci="${i}"><img src="${crestURL(c, 48)}" alt=""><div><b>${esc(c.name)}</b><span>${'★'.repeat(starsOf(o))} ${o}</span></div></button>`);
  }
  $(k + 'grid').innerHTML = out.join('');
}
for (const k of ['rv']) {
  $(k + 'tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { gridLg[k] = +b.dataset.l; renderClubGrid(k); } });
  $(k + 'grid').addEventListener('click', e => {
    const b = e.target.closest('[data-ci]'); if (!b) return;
    mode = 'my'; selAway = +b.dataset.ci; openPrem('rivalm');
  });
}
$('rv-rand').onclick = () => { mode = 'my'; selAway = My.rival(); openPrem('rivalm'); };
const starsOf = o => clamp(Math.round((o - 62) / 5), 1, 5);

// --- Previa: alineaciones, dificultad y duración ---
let premBack = 'menu';
// previa: alineación en el campo con cartas y caras (las dos), con la media del once
function lineupPitchHTML(club, list, form) {
  return `<h4><img src="${crestURL(club, 48)}" alt="">${esc(club.name)}<em class="lovr">${teamOvr(list)}</em></h4><div class="prepitch">${pitchHTML(list, FORMS[form] ? form : '4-4-2', { small: true })}</div>`;
}
function lineupHTML(club, list) {
  return `<h4><img src="${crestURL(club, 48)}" alt="">${esc(club.name)}</h4>` +
    list.slice(0, 11).map(p => `<div><span>${p.pos}</span><span>${p.num} ${esc(p.name)}</span><b>${p.ovr}</b></div>`).join('') +
    `<div><span></span><span><small>Banquillo: ${list.length - 11}</small></span><b></b></div>`;
}
function openPrem(back) {
  premBack = back;
  const h = mode === 'my' ? { club: My.club(), list: My.lineup() } : mode === 'career' && Career.state ? { club: Career.club(), list: Career.squad() } : { club: CLUBS[selHome], list: squad(selHome) };
  const a = { club: CLUBS[selAway], list: squad(selAway) };
  $('lu0').innerHTML = lineupPitchHTML(h.club, h.list, mode === 'my' ? My.form : userForm); $('lu1').innerHTML = lineupPitchHTML(a.club, a.list, '4-4-2');
  faces($('lu0')); faces($('lu1'));
  $('pmvs').innerHTML = `<img src="${crestURL(h.club, 64)}" alt=""><span>VS</span><img src="${crestURL(a.club, 64)}" alt="">`;
  for (const x of $('dur').children) x.classList.toggle('on', +x.dataset.m * 60 === MATCH_SECONDS);
  go('prem');
}
$('pm-back').onclick = () => go(premBack);
$('play').onclick = () => { mode = 'quick'; openPrem('menu'); };
$('kickoff').onclick = () => startMatch();
$('tactic').value=tactic; $('camera-mode').value=cameraMode; $('clima').value=weatherPref;
$('clima').onchange=e=>{ weatherPref=e.target.value; try{localStorage.setItem('gl_clima',weatherPref);}catch(_){} };
$('form-sel').innerHTML = FORM_NAMES.map(n => `<option>${n}</option>`).join(''); $('form-sel').value = FORMS[userForm] ? userForm : '4-4-2';
$('form-sel').onchange = e => { userForm = e.target.value; try { localStorage.setItem('gl_form', userForm); } catch (_) {} if (!$('prem').classList.contains('hide') && mode !== 'my') openPrem(premBack); };
$('tactic').onchange=e=>{ tactic=e.target.value; try{localStorage.setItem('gl_tactic',tactic);}catch(_){} };
$('camera-mode').onchange=e=>{ cameraMode=e.target.value; try{localStorage.setItem('gl_camera',cameraMode);}catch(_){} camLabel(); };
// en pausa: cambiar de cámara sin salir del partido
const CAM_NAMES = { pro: 'Pro', broadcast: 'Retransmisión', tactical: 'Táctica', close: 'Cercana' };
function camLabel() { $('camname').textContent = CAM_NAMES[cameraMode] || cameraMode; }
$('camcycle').onclick = () => { const k = Object.keys(CAM_NAMES); cameraMode = k[(k.indexOf(cameraMode) + 1) % k.length]; $('camera-mode').value = cameraMode; try { localStorage.setItem('gl_camera', cameraMode); } catch (_) {} camLabel(); };
camLabel();
$('dur').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  MATCH_SECONDS = +b.dataset.m * 60; try { localStorage.setItem('gl_dur', b.dataset.m); } catch (er) {}
  for (const x of $('dur').children) x.classList.toggle('on', x === b);
});
// Cambios desde la pausa
let subSel = null;
// Cambios en el campo con cartas (como Mi Equipo): toca un titular y luego un suplente para cambiarlos;
// dos titulares intercambian su puesto. La barra bajo cada carta es la energía que le queda.
function renderSubs() {
  const t = 0, bySlot = []; for (const p of teams[t]) bySlot[p.idx] = p;
  const info = bySlot.map(p => p && { ...p.info, ovr: p.ovr, name: p.name });
  $('subinfo').textContent = `Quedan ${subsLeft[t]} cambios · ` + (subSel ? (subSel.team != null ? `Sale ${subSel.name}: toca quién entra o a quién le cambias el puesto` : `Entra ${subSel.name}: toca a quién sustituye`) : 'Toca un jugador');
  const per = (i, x) => ({ sel: subSel && bySlot[i] === subSel, sta: bySlot[i] ? bySlot[i].sta : null, warn: bySlot[i] && bySlot[i].sta < 0.35 });
  $('subview').innerHTML = `<div class="xiwrap subx"><div>${pitchHTML(info, formName0, { per })}</div>
    <aside class="subs"><h4>SUPLENTES <small>${benches[t].length}</small></h4><div class="subsgrid">${benches[t].map(b => miniCard(b, { sel: subSel === b, sta: 1 })).join('') || '<p class="help">Sin suplentes</p>'}</div></aside></div>`;
  faces($('subview'));
}
$('subs').onclick = () => { subSel = null; renderSubs(); $('subm').classList.remove('hide'); };
$('subclose').onclick = () => { $('subm').classList.add('hide'); if (state === 'half' && htWait) $('htm').classList.remove('hide'); };
$('subm').addEventListener('click', e => {
  const c = e.target.closest('.mc'); if (!c) return;
  const onPitch = c.dataset.slot != null, t = 0;
  const pick = onPitch ? teams[t].find(p => p.idx === +c.dataset.slot) : benches[t].find(b => String(b.id) === c.dataset.id);
  if (!pick) return;
  if (!subSel) subSel = pick;
  else if (subSel === pick) subSel = null;
  else {
    const field = [subSel, pick].find(x => x.team != null), bench = [subSel, pick].find(x => x.team == null);
    if (field && bench) { if (subsLeft[t] > 0) { if (field === ctrl) ctrl = null; if (replacePlayer(field, bench)) bench.played = true; } else flash('SIN CAMBIOS', 900); subSel = null; }
    else if (field && subSel.team != null && pick.team != null) {   // dos titulares: se cambian el puesto (el portero no)
      if (subSel.role !== 'GK' && pick.role !== 'GK') { const a = subSel, b = pick; [a.idx, b.idx] = [b.idx, a.idx]; [a.role, b.role] = [b.role, a.role]; setHomes(); }
      subSel = null;
    } else subSel = pick;
  }
  renderSubs();
});
$('diff').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  diff = DIFFS[+b.dataset.d];
  for (const x of $('diff').children) x.classList.toggle('on', x === b);
});

// --- Ajustes ---
const VOICES = { a: 'Clásico', b: 'Épico', off: 'No' };
// Celebraciones: la favorita (ajustes) o, justo tras marcar, la que elijas con los botones
const CELES = ['Brazos arriba', 'De rodillas', 'Brazos en cruz', 'Saludo', 'Rodillazo', 'Avión', 'Al cielo', 'Puño y salto'];
let celePref = -1; try { celePref = +(localStorage.getItem('gl_cele') ?? -1); } catch (_) {}
if (!(celePref >= -1 && celePref < CELES.length)) celePref = -1;
const CELE_BTN = { passDown: 5, shootDown: 4, cross: 6, long: 7, skill: 1 };
function syncOpts() {
  const T = (id, on, txt) => { $(id).textContent = txt; $(id).classList.toggle('on', on); };
  T('o-cele', celePref >= 0, celePref < 0 ? 'Aleatoria' : CELES[celePref]);
  T('o-snd', Sound.on, Sound.on ? 'Sí' : 'No');
  T('o-voice', Sound.voice !== 'off', VOICES[Sound.voice]);
  T('o-mus',Music.enabled,Music.enabled?'Sí':'No');
  $('o-musvol').value=Math.round(Music.opts.vol*100);$('o-mus-volume').textContent=Math.round(Music.opts.vol*100)+'%';
  T('o-musm', !!Music.opts.match, Music.opts.match ? 'Sí' : 'No');
  T('o-vib', vibOn, vibOn ? 'Sí' : 'No');
  if (NATIVE) T('o-notif', Native.on, Native.on ? 'Sí' : 'No');
  T('o-q', true, QNAME[quality]);
}
$('o-snd').onclick = () => { Sound.init(); Sound.setSound(!Sound.on); syncOpts(); };
$('o-voice').onclick = () => { Sound.init(); const order = ['a', 'b', 'off']; Sound.setVoice(order[(order.indexOf(Sound.voice) + 1) % 3]); syncOpts(); if (Sound.voice !== 'off') setTimeout(() => Sound.say('goal', 3), 900); };
function setLowDetail(on) { lowDetail = on; for (const m of stands) m.visible = !on; }
function setQuality(q) {
  quality = q; try { localStorage.setItem('gl_q', q); } catch (_) {}
  pr = prFor(q); renderer.setPixelRatio(pr); resize(); setLowDetail(q === 'baja');
}
setLowDetail(quality === 'baja');
$('o-cele').onclick = () => { celePref = celePref + 1 >= CELES.length ? -1 : celePref + 1; try { localStorage.setItem('gl_cele', celePref); } catch (_) {} syncOpts(); };
$('o-q').onclick = () => { setQuality(QUALS[(QUALS.indexOf(quality) + 1) % QUALS.length]); syncOpts(); };
$('o-lay').onclick = () => { $('setm').classList.add('hide'); openLayoutEditor(() => go('setm')); };
setupLayout();
$('o-notif').onclick = async () => { await Native.setEnabled(!Native.on); syncOpts(); };
$('o-vib').onclick = () => { vibOn = !vibOn; try { localStorage.setItem('gl_vib', vibOn ? '1' : '0'); } catch (_) {} buzz(30); syncOpts(); };
$('o-mus').onclick=()=>{Music.toggle();syncOpts();};
$('o-musvol').oninput=e=>{Music.start();Music.setOpt('vol',+e.target.value/100);syncOpts();};
$('o-musm').onclick = () => { Music.setOpt('match', !Music.opts.match); syncOpts(); };

// Banda sonora original fija; solo se ajustan volumen, silencio y música en partido.
Music.init(()=>{renderHome();if(!$('setm').classList.contains('hide'))syncOpts();}).catch(()=>{});
// iOS sólo deja sonar audio tras un toque
addEventListener('pointerdown', () => { if (state === 'menu') Music.start(); }, { once: false, passive: true });

// Selección de equipos (flechas dentro de la liga; botón para cambiar de liga)
function setScoreboard() {
  for (const t of [0, 1]) {
    const el = $('sb' + t), k = kits[t];
    el.textContent = shortOf(t); el.style.background = k.c1;
    const n = parseInt(k.c1.slice(1), 16); el.style.color = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) > 150 ? '#111' : '#fff';
  }
}
function renderPick() {
  for (const t of [0, 1]) {
    const ci = t === 0 ? selHome : selAway, c = CLUBS[ci], sq = squad(ci), lr = lineRatings(sq), el = $('pk' + t), o = teamOvr(sq);
    el.querySelector('img').src = crestURL(c, 96);
    el.querySelector('b').textContent = c.name;
    el.querySelector('.stars').textContent = '★'.repeat(starsOf(o)) + '☆'.repeat(5 - starsOf(o));
    el.querySelector('.ovr').textContent = o;
    el.querySelector('.lines').textContent = `ATQ ${lr.atq} · MED ${lr.med} · DEF ${lr.def}`;
    el.querySelector('.lg').textContent = LEAGUES[c.league].name + ' ⇄';
    const top = sq.slice(0, 11).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
    el.querySelector('.keys').innerHTML = '⭐ ' + top.map(p => `<em>${p.ovr}</em> ${esc(p.name)}`).join(' · ');
  }
  renderHome();
  try { localStorage.setItem('gl_home', selHome); localStorage.setItem('gl_away', selAway); } catch (e) {}
}
$('menu').addEventListener('click', e => {
  const lgb = e.target.closest('.lg');
  if (lgb) {
    const t = +lgb.dataset.t, cur = t === 0 ? selHome : selAway, L = LEAGUES[(CLUBS[cur].league + 1) % LEAGUES.length];
    let n = L.from; if (n === (t === 0 ? selAway : selHome)) n++;
    if (t === 0) selHome = n; else selAway = n;
    renderPick(); return;
  }
  const b = e.target.closest('.arr'); if (!b) return;
  const t = +b.dataset.t, d = +b.dataset.d, L = LEAGUES[CLUBS[t === 0 ? selHome : selAway].league], n = L.to - L.from;
  const step = v => L.from + ((v - L.from + d + n) % n);
  if (t === 0) { do selHome = step(selHome); while (selHome === selAway); }
  else { do selAway = step(selAway); while (selAway === selHome); }
  renderPick();
});
renderPick();
let sqTeam = 0;
function showSquad(t) {
  sqTeam = t;
  const ci = t === 0 ? selHome : selAway, sq = squad(ci);
  $('sqtitle').textContent = CLUBS[ci].name;
  $('sqtable').innerHTML = '<tr><th>Pos</th><th class="l">Jugador <small>(toca ✎ para renombrar)</small></th><th>Media</th><th>VEL</th><th>TIR</th><th>PAS</th><th>REG</th><th>DEF</th><th>FIS</th></tr>' +
    sq.map((p, i) => `<tr class="${i === 11 ? 'sub' : ''}"><td>${p.pos}</td><td class="l">${p.num} · <span class="nm">${esc(p.name)}</span></td><td><b>${p.ovr}</b></td><td>${p.pac}</td><td>${p.pos === 'POR' ? p.gk : p.sho}</td><td>${p.pas}</td><td>${p.dri}</td><td>${p.def}</td><td>${p.sta}</td></tr>`).join('');
  $('squadm').classList.remove('hide');
}
$('sq0').onclick = () => showSquad(0); $('sq1').onclick = () => showSquad(1);
$('sqclose').onclick = () => $('squadm').classList.add('hide');
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('contextmenu', e => e.preventDefault());

// Escena de fondo en el menú
placeAll(0); state = 'menu';
let last = performance.now(), fpsAcc = 0, fpsN = 0, accumulator = 0;
const FIXED_DT=1/60;
let labHold = false, labCam = null;   // labCam: { pos:[x,y,z], look:[x,y,z] } para fotos de modelos
function loop(now) {
  const dt = Math.min(0.15, (now - last) / 1000); last = now;
  idleTick(now);
  if (hitStop > 0) hitStop -= dt;
  accumulator=labHold ? 0 : Math.min(accumulator+dt*(hitStop > 0 ? 0.1 : 1)*(Admin.on&&Admin.flags.slow&&(state==='play'||state==='freeze')?0.45:1),0.15);   // admin: cámara lenta    // labHold: pruebas visuales, dibuja sin simular
  const netHold = onlineGuest() || (onlineHost() && online.wait);   // invitado: no simula; anfitrión: espera si el amigo se cae
  if (onlineGuest()) { accumulator = 0; guestTick(dt); }
  while(!netHold && accumulator>=FIXED_DT) {
    update(FIXED_DT);
    if (state === 'play' || (state === 'goal' && celebrate > 2.2)) record(FIXED_DT);
    accumulator-=FIXED_DT;
  }
  if (netHold && !onlineGuest()) accumulator = 0;
  if (onlineHost() && now - online.lastSt > 50) { online.lastSt = now; online.net.send('st', hostSnap()); }
  render(dt);
  if (state === 'play') {
    fpsAcc += (now - (loop.lastFrame || now)) / 1000; fpsN++;
    if (fpsAcc > 2.5) {
      if (quality === 'auto' && fpsAcc / fpsN > 1 / 38) {
        if (pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); resize(); }
        else if (!lowDetail) setLowDetail(true);     // ya a 1×: quitar gradas y jueces de línea
      }
      fpsAcc = 0; fpsN = 0;
    }
  }
  loop.lastFrame=now;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// App instalable: service worker (red primero; sin red usa la copia guardada) y aviso en iPhone para añadirla al inicio
if (!STORE && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
{ const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (ios && !standalone && !localStorage.getItem('gl_pwatip')) $('pwatip').hidden = false;
  $('pwatip-x').onclick = () => { $('pwatip').hidden = true; localStorage.setItem('gl_pwatip', '1'); }; }
$('tut-start').onclick = () => startTutorial();
$('tut-skip').onclick = () => tutEnd(false);
// ===================== ONLINE CONTRA UN AMIGO =====================
// El anfitrión (quien crea la sala) lleva el equipo 0 y simula el partido; el invitado lleva el equipo 1, ve el campo
// girado (su equipo ataca hacia delante en su pantalla) y sólo dibuja lo que llega del anfitrión, 20 veces por segundo.
const ANIM_N = ['passT', 'kickT', 'diveT', 'slideT', 'swingK', 'skillT', 'catchT', 'tapT', 'punchT', 'getUpT', 'windup', 'throwT', 'stun', 'pokeT', 'headT', 'gkThrowT', 'carryT', 'turnK', 'heelT', 'controlT', 'blockT', 'restartWindup', 'lookYaw', 'lookPitch', 'tapSide', 'strikeW0', 'skillDur', 'diveDir', 'shield', 'kickingFoot', 'celeType', 'sta', 'tackleT'];
const ANIM_B = ['holdBall', 'holdThrow', 'diveLow', 'diveHigh', 'gkReady', 'waving', 'dejected', 'celebrating', 'tapLong'];
const ANIM_S = ['strikeKind', 'kickStyle', 'skillType', 'controlKind', 'catchKind'];
const ONLINE_ACTIONS = new Set(['passDown', 'passUp', 'shootDown', 'shootUp', 'long', 'cross', 'skill', 'switch', 'tackle', 'press', 'jockey']);
const r2 = v => Math.round((+v || 0) * 100) / 100;
const ridx = p => p ? roster.indexOf(p) : -1;
function snapPlayer(p) {
  const a = {}; for (let i = 0; i < ANIM_N.length; i++) { const v = p[ANIM_N[i]]; if (v) a[i] = r2(v); }
  let bits = 0; for (let i = 0; i < ANIM_B.length; i++) if (p[ANIM_B[i]]) bits |= 1 << i;
  const s = {}; for (let i = 0; i < ANIM_S.length; i++) if (p[ANIM_S[i]]) s[i] = p[ANIM_S[i]];
  return [r2(p.x), r2(p.z), r2(p.face), r2(p.vx), r2(p.vz), p.g.visible ? 1 : 0, a, bits, s,
    p.skillDir ? [r2(p.skillDir.x), r2(p.skillDir.z)] : 0, p.strikeContact ? [r2(p.strikeContact.x), r2(p.strikeContact.y), r2(p.strikeContact.z)] : 0, p.celeMate ? ridx(p.celeMate) : -1];
}
function hostSnap() {
  return { s: state === 'pause' ? prevState : state, c: r2(clock), h: half, f: flip, sc: score.slice(), b: [ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz].map(r2),
    o: ridx(ball.owner), k: ridx(slots[1] && slots[1].ctrl), sp: setPiece || 0, rs: restart ? [restart.team, ridx(restart.taker), ridx(restart.selection)] : 0,
    fc: ridx(state === 'goal' ? celebrant : state === 'mvp' ? mvpP : null), ra: replayAngle || 0, p: roster.map(snapPlayer) };
}
function hostEv(m) { if (onlineHost()) online.net.send('ev', m); }
const SOUND_FWD = ['kick', 'whistle', 'roar', 'ooh', 'say', 'crowd'];
function wrapSounds(on) {
  for (const k of SOUND_FWD) {
    if (on && !Sound['_' + k]) { const o = Sound[k]; Sound['_' + k] = o; Sound[k] = function (...a) { hostEv({ k: 's', n: k, a }); return o.apply(this, a); }; }
    else if (!on && Sound['_' + k]) { Sound[k] = Sound['_' + k]; delete Sound['_' + k]; }
  }
}
// ---- invitado: lo que llega ----
let gSnaps = [], gFinal = null, gShown = false, gRestart = null, gFocus = null, lastSendIn = 0, lastIn = '';
function guestTick(dt) {
  if (!gSnaps.length) return;
  const now = performance.now() - 90;                      // se dibuja ~90 ms por detrás para poder interpolar
  let a = gSnaps[0], b = gSnaps[gSnaps.length - 1];
  for (let i = 0; i < gSnaps.length - 1; i++) if (gSnaps[i].t <= now && gSnaps[i + 1].t >= now) { a = gSnaps[i]; b = gSnaps[i + 1]; break; }
  const k = b.t > a.t ? clamp((now - a.t) / (b.t - a.t), 0, 1) : 1, A = a.d, D = b.d, L = (x, y) => x + (y - x) * k;
  // estado del partido
  if (D.s !== state) {
    if (state === 'intro' && D.s !== 'intro') { $('intro').classList.add('hide'); $('hud').classList.remove('hide'); }
    if (D.s === 'replay') $('banner').classList.remove('on');
    state = D.s === 'pause' ? 'play' : D.s;
  }
  clock = D.c; half = D.h; flip = D.f; setPiece = D.sp || null; replayAngle = D.ra;
  if (score[0] !== D.sc[0] || score[1] !== D.sc[1]) { score = D.sc.slice(); updateScore(); }
  ball.x = L(A.b[0], D.b[0]); ball.y = L(A.b[1], D.b[1]); ball.z = L(A.b[2], D.b[2]); ball.vx = D.b[3]; ball.vy = D.b[4]; ball.vz = D.b[5];
  ball.owner = roster[D.o] || null; ctrl = roster[D.k] || null;
  gRestart = D.rs ? { team: D.rs[0], taker: roster[D.rs[1]] || ball, selection: roster[D.rs[2]] || null } : null;
  gFocus = roster[D.fc] || null;
  for (let i = 0; i < roster.length; i++) {
    const p = roster[i], e = A.p[i], f = D.p[i]; if (!p || !f) continue;
    const ea = e || f;
    p.x = L(ea[0], f[0]); p.z = L(ea[1], f[1]); p.face = ea[2] + angleDelta(ea[2], f[2]) * k; p.vx = f[3]; p.vz = f[4];
    p.g.visible = p.shadow.visible = !!f[5];
    for (let j = 0; j < ANIM_N.length; j++) p[ANIM_N[j]] = f[6][j] || 0;
    for (let j = 0; j < ANIM_B.length; j++) p[ANIM_B[j]] = !!(f[7] & (1 << j));
    for (let j = 0; j < ANIM_S.length; j++) p[ANIM_S[j]] = f[8][j] || null;
    p.skillDir = f[9] ? { x: f[9][0], z: f[9][1] } : null; p.strikeContact = f[10] ? { x: f[10][0], y: f[10][1], z: f[10][2] } : null; p.celeMate = roster[f[11]] || null;
    const sp = Math.hypot(p.vx, p.vz); if (sp > 0.15) p.phase += dt * sp * stepRate(sp);
  }
  if (shootHeld) shootPow = Math.min(1, shootPow + dt * 1.25);
  if (passHeld) passPow = Math.min(1, passPow + dt * 1.3);
  if (D.s === 'end' && gFinal && !gShown) guestEnd();
  // joystick (relativo a la pantalla girada) al anfitrión: al cambiar o cada 150 ms
  readIn();
  const m = { x: r2(input.x), z: r2(input.z), s: input.sprint ? 1 : 0, p: input.press ? 1 : 0, j: input.jockey ? 1 : 0 }, key = JSON.stringify(m), t = performance.now();
  if ((key !== lastIn && t - lastSendIn > 33) || t - lastSendIn > 150) { online.net.send('in', m); lastIn = key; lastSendIn = t; }
}
// cámara del invitado: el mismo encuadre calculado en un campo girado 180º y devuelto al campo real
function guestFrame(s) {
  const mir = o => o && { ...o, x: -o.x, z: -o.z, vx: -(o.vx || 0), vz: -(o.vz || 0) };
  const m = cameraFrame({ ...s, ball: mir(ball), ctrl: mir(ctrl), focus: mir(gFocus), shooter: null,
    restart: gRestart && { taker: mir(gRestart.taker), selection: mir(gRestart.selection) }, attackDir: -dirOf(1) });
  return { pos: [-m.pos[0], m.pos[1], -m.pos[2]], look: [-m.look[0], m.look[1], -m.look[2]] };
}
function guestAction(kind, on, style) {
  if (!ONLINE_ACTIONS.has(kind)) return;
  let st = style;
  if (st && typeof st === 'object' && camRel && Number.isFinite(st.x)) { const x = st.x, z = st.z; st = { ...st, x: r2(x * camRel.rx + z * camRel.fx), z: r2(x * camRel.rz + z * camRel.fz) }; }
  online.net.send('ac', { k: kind, on: !!on, st: st == null ? null : st });
  if (kind === 'shootDown') { shootHeld = true; shootPow = 0; } else if (kind === 'shootUp') shootHeld = false;
  if (kind === 'passDown') { passHeld = true; passPow = 0; } else if (kind === 'passUp') passHeld = false;
}
function guestEnd() {
  gShown = true; state = 'end'; const sc = gFinal.sc;
  Music.setMatch(false); document.body.classList.remove('playing'); $('hud').classList.add('hide');
  $('final').innerHTML = `<img src="${crestURL(clubs[0], 56)}" alt=""> <span>${sc[0]} - ${sc[1]}</span> <img src="${crestURL(clubs[1], 56)}" alt="">`;
  $('result').textContent = sc[1] > sc[0] ? '¡Victoria!' : sc[1] < sc[0] ? 'Derrota' : 'Empate';
  $('reward').innerHTML = '<small>Partido online contra ' + esc(online.peerName || 'tu amigo') + '</small>';
  $('again').classList.add('hide'); $('endm').classList.remove('hide'); showRematch();
}
// ---- anfitrión: lo que llega del invitado ----
function hostIn(m) {
  if (!onlineHost() || !m || typeof m !== 'object') return;
  const si = slots[1] || (slots[1] = newSlot()), c = v => clamp(Number.isFinite(+v) ? +v : 0, -1, 1);
  let x = c(m.x), z = c(m.z); const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  Object.assign(si.input, { x, z, sprint: !!m.s, sprintBtn: !!m.s, press: !!m.p, jockey: !!m.j });
}
function hostAc(m) {
  if (!onlineHost() || !m || !ONLINE_ACTIONS.has(m.k)) return;
  let st = m.st;
  if (st && typeof st === 'object') st = { move: typeof st.move === 'string' ? st.move.slice(0, 12) : undefined, x: clamp(+st.x || 0, -1, 1), z: clamp(+st.z || 0, -1, 1) };
  else if (typeof st !== 'string') st = null;
  withSlot(1, () => action(m.k, !!m.on, st));
}
// ---- pantalla Online y conexión ----
let netPill = null;
function netMsg(t) { if (!netPill) { netPill = document.createElement('div'); netPill.id = 'netpill'; document.body.appendChild(netPill); } netPill.textContent = t; netPill.style.display = t ? '' : 'none'; }
function onStatus(t, err) { const e = $('on-status'); e.textContent = t || ''; e.classList.toggle('err', !!err); }
function openOnline() {
  const sel = $('on-team');
  if (!sel.options.length) sel.innerHTML = CLUBS.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('');
  sel.value = String(selHome);
  try { $('on-name').value = localStorage.getItem('er_on_name') || ''; } catch (_) {}
  $('on-pick').classList.remove('hide'); $('on-wait').classList.add('hide'); onStatus('');
  $('onlinem').classList.remove('hide');
}
function onlineReset() {
  if (online && online.net) online.net.leave();
  wrapSounds(false); online = null; slots[1] = null; curSlot = 0; gSnaps = []; gFinal = null; gShown = false; gRestart = null; gFocus = null; netMsg('');
  $('again').classList.remove('hide'); $('rematch').classList.add('hide');
}
// Revancha: los dos pulsan "Revancha" en la pantalla final y el anfitrión vuelve a empezar con los mismos equipos
function showRematch() { if (!online) return; online.rmMe = online.rmPeer = false; const b = $('rematch'); b.textContent = '🔁 Revancha'; b.disabled = false; b.classList.remove('hide'); }
function rematchClick() {
  if (!online || !online.live) return;
  online.rmMe = true; $('rematch').textContent = online.rmPeer ? 'Empezando…' : 'Esperando a tu amigo…'; $('rematch').disabled = true;
  if (online.role === 'guest') online.net.send('rdy', { team: online.team, rm: 1 });
  else { online.net.send('ev', { k: 'rm' }); if (online.rmPeer) hostRematch(); }
}
function hostRematch() {
  online.rmMe = online.rmPeer = false; $('rematch').classList.add('hide'); $('endm').classList.add('hide');
  slots[1] = newSlot(); startMatch();
  online.net.send('cfg', { h: selHome, a: selAway, w: weatherPref, r: 1, n: teams.map(l => l.slice(0, 11).map(p => p.name)) });
}
async function onlineStart(role) {
  const name = ($('on-name').value || '').trim().slice(0, 16) || 'Jugador'; try { localStorage.setItem('er_on_name', name); } catch (_) {}
  const team = +$('on-team').value || 0;
  const code = role === 'host' ? newCode() : cleanCode($('on-code').value);
  if (role === 'guest' && code.length < 4) { onStatus('Escribe el código de tu amigo (4 letras/números)', true); return; }
  onlineReset();
  onStatus('Conectando…');
  let net;
  try { net = await netConnect({ code, role, name }); } catch (e) { onStatus(e.message, true); return; }
  online = { role, net, code, team, live: false, peerName: '', wait: false, lastSt: 0 };
  net.on('role', m => { if (m.reconnected) { netMsg(''); } });
  net.on('start', m => { online.peerName = (m.names && m.names[role === 'host' ? 'guest' : 'host']) || 'tu amigo'; if (role === 'guest') { onStatus('Conectado con ' + online.peerName + '. Esperando a que empiece…'); net.send('rdy', { team }); } else onStatus(online.peerName + ' ha entrado…'); });
  net.on('peer', m => {
    if (!online) return;
    if (m.state === 'left') { online.wait = true; netMsg('Tu amigo se ha desconectado… esperando ' + (m.seconds || 20) + ' s'); }
    else if (m.state === 'back') { online.wait = false; netMsg(''); }
    else if (m.state === 'gone') { const live = online.live; onlineReset(); if (live) { flash('TU AMIGO SE HA IDO', 2500); setTimeout(() => { if (!online && state !== 'menu') toMenu(); }, 2500); } else onStatus('Tu amigo se ha ido', true); }
  });
  net.on('close', () => { if (!online) return; const live = online.live; onlineReset(); if (live) { flash('CONEXIÓN PERDIDA', 2500); setTimeout(() => { if (state !== 'menu') toMenu(); }, 2500); } else onStatus('Conexión perdida', true); });
  if (role === 'host') {
    $('on-pick').classList.add('hide'); $('on-wait').classList.remove('hide'); $('on-codebox').textContent = code;
    onStatus('Esperando a tu amigo…');
    net.on('rdy', m => {
      if (online.live) { if (m && m.rm && state === 'end') { online.rmPeer = true; if (online.rmMe) hostRematch(); else $('rematch').textContent = '🔁 Revancha (tu amigo está listo)'; } return; }
      const away = clamp(Math.floor(+m.team || 0), 0, CLUBS.length - 1);
      selHome = team; selAway = away; mode = 'quick'; 
      online.live = true; slots[1] = newSlot(); wrapSounds(true);
      $('onlinem').classList.add('hide'); startMatch();
      net.send('cfg', { h: selHome, a: selAway, w: weatherPref, n: teams.map(l => l.slice(0, 11).map(p => p.name)) });
    });
    net.on('in', hostIn); net.on('ac', hostAc);
  } else {
    onStatus('Conectado. Esperando a tu amigo…');
    net.on('cfg', m => {
      if (!online) return;
      if (online.live && m.r) { gFinal = null; gShown = false; gSnaps = []; gRestart = null; $('rematch').classList.add('hide'); $('endm').classList.add('hide'); startMatch(); }
      if (!online.live) {
        selHome = clamp(+m.h || 0, 0, CLUBS.length - 1); selAway = clamp(+m.a || 0, 0, CLUBS.length - 1); mode = 'quick';
        if (typeof m.w === 'string') weatherPref = m.w;
        online.live = true; $('onlinem').classList.add('hide'); startMatch();
      }
      if (Array.isArray(m.n)) m.n.forEach((l, t) => Array.isArray(l) && l.forEach((nm, i) => { const p = teams[t] && teams[t][i]; if (p && typeof nm === 'string') p.name = nm.slice(0, 24); }));
    });
    net.on('st', d => { if (online && online.live && d && Array.isArray(d.p)) { gSnaps.push({ t: performance.now(), d }); if (gSnaps.length > 5) gSnaps.shift(); } });
    net.on('ev', m => { if (!onlineGuest() || !m) return; if (m.k === 'rm') { if (online.rmMe) $('rematch').textContent = 'Empezando…'; else $('rematch').textContent = '🔁 Revancha (tu amigo está listo)'; return; } if (m.k === 'f' && typeof m.t === 'string') flash(m.t.slice(0, 60), clamp(+m.ms || 1000, 300, 4000)); else if (m.k === 's' && SOUND_FWD.includes(m.n) && Array.isArray(m.a)) { try { Sound[m.n](...m.a); } catch (_) {} } });
    net.on('end', m => { if (online && m && Array.isArray(m.sc)) gFinal = { sc: m.sc.map(v => clamp(Math.floor(+v || 0), 0, 99)) }; });
  }
}
$('t-online').onclick = openOnline;
$('on-close').onclick = () => { if (online && !online.live) onlineReset(); $('onlinem').classList.add('hide'); };
$('rematch').onclick = rematchClick;
$('on-create').onclick = () => onlineStart('host');
$('on-join').onclick = () => onlineStart('guest');
$('on-code').addEventListener('keydown', e => { if (e.key === 'Enter') onlineStart('guest'); });
$('on-share').onclick = () => { const c = online && online.code; if (!c) return; const txt = 'Juega conmigo a Eleven Reign 27: entra en ONLINE y pon el código ' + c + ' · ' + location.origin + location.pathname;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else navigator.clipboard?.writeText(txt).then(() => onStatus('Copiado'), () => {}); };

window.__game = { get net() { return { online, slots, curSlot, gSnaps: gSnaps.length }; }, weather: () => weather, applyWeather, step(seconds) { for(let i=0;i<Math.min(600,Math.ceil(seconds*60));i++){update(1/60);if(state==='play'||state==='goal')record(1/60);} }, get diagnostics(){ return { models:modelResources(), drawCalls:renderer.info.render.calls, triangles:renderer.info.render.triangles, textures:renderer.info.memory.textures, cameraMode, tactic }; }, sim(sec, di) { if (di != null) diff = DIFFS[di]; passCount = 0; saveCount = 0; autoplay = true; ctrl = null; let turn = 0, lastOT = -1, lastSP = null; const tm = {}, sp = {}; const zone = [0, 0, 0]; const n = sec * 60, ev = []; let lastB = { x: 0, z: 0 }, still = 0, lastState = state, stT = 0;
    for (let i = 0; i < n; i++) { update(1 / 60); if (state === 'goal' || state === 'replay') { if (state === 'replay') endReplay(); }
      const mv = Math.hypot(ball.x - lastB.x, ball.z - lastB.z); lastB = { x: ball.x, z: ball.z }; still = mv < 0.002 ? still + 1 / 60 : 0;
      if (still > 8) { ev.push({ t: clock.toFixed(1), stuck: state, owner: ball.owner && (ball.owner.team + ball.owner.role), set: setPiece, x: ball.x.toFixed(1), z: ball.z.toFixed(1), y: ball.y.toFixed(2) }); still = 0; }
      if (state !== lastState) { lastState = state; stT = 0; } else stT += 1 / 60; if (stT > 12 && state !== 'play' && state !== 'end') { ev.push({ t: clock.toFixed(1), longState: state, set: setPiece }); stT = 0; }
      const ot = ball.owner ? ball.owner.team : -1; if (ot >= 0 && ot !== lastOT) { turn++; lastOT = ot; }
      if (ball.owner) { const dx = ball.x * dirOf(ball.owner.team); zone[dx < -17 ? 0 : dx < 17 ? 1 : 2]++; }
      tm[state] = (tm[state] || 0) + 1 / 60; if (state === 'play') { const k = ball.owner ? (ball.owner.role === 'GK' ? 'gk' : 'own') : 'loose'; tm[k] = (tm[k] || 0) + 1 / 60; } if (setPiece && setPiece !== lastSP) { sp[setPiece] = (sp[setPiece] || 0) + 1; } lastSP = setPiece;
      if (state === 'end') break; }
    for (const k in tm) tm[k] = tm[k] | 0;
    return { ev, score, clock, state, stats, turn, zone, tm, sp, passes: passCount, saves: saveCount }; }, shotLab(n, gkv) { // pruebas: tiros aislados contra el portero rival
      const r = { goal: 0, save: 0, off: 0, onT: 0, catch: 0 }; autoplay = true; ctrl = null;
      for (let k = 0; k < n; k++) {
        state = 'play'; setPiece = null; clock = 30; half = 1; const d = dirOf(0), gk = teams[1].find(q => q.role === 'GK'), sh = teams[0].find(q => q.role === 'FW');
        if (gkv != null) gk.info.gk = gkv;
        for (const q of players) { q.x = -d * 45 + rnd(-3, 3); q.z = rnd(-20, 20); q.vx = q.vz = 0; q.diveT = q.getUpT = q.stun = 0; q.holdBall = false; }
        gk.x = d * (HL - 0.8); gk.z = 0; gk.face = d > 0 ? Math.PI : 0; gk.react = 0;
        sh.x = d * (HL - rnd(12, 26)); sh.z = rnd(-14, 14); sh.immune = 1;
        ball.owner = null; takeBall(sh); ball.x = sh.x; ball.z = sh.z; ball.y = R;
        for (let i = 0; i < 40; i++) { update(1 / 60); }
        ball.x = sh.x + d * 0.3; ball.z = sh.z; ball.y = R; ball.owner = sh;
        const sc0 = score[0], sv0 = saveCount; doShot(sh, rnd(0.3, 1), rnd(-1, 1));
        const tg = (d * HL - ball.x) / ball.vx, zg = ball.z + ball.vz * tg, yg = ball.y + ball.vy * tg - G * tg * tg / 2, onT = Math.abs(zg) < GOAL_W && yg < GOAL_H && yg > 0;
        if (onT) r.onT++;
        let res = 'off';
        for (let i = 0; i < 200; i++) { update(1 / 60); if (score[0] > sc0) { res = 'goal'; break; } if (saveCount > sv0) { res = 'save'; if (ball.owner === gk) r.catch++; break; } if (ball.owner || Math.abs(ball.x) > HL + 1) break; }
        r[res]++; score[0] = sc0;
      }
      state = 'play'; return r; },
    lab: { get teams() { return teams; }, get ball() { return ball; }, get ball() { return ball; }, get events() { return events; }, get diff() { return diff; }, setDiff(i) { diff = DIFFS[i]; },
      takeBall(p, how) { ball.owner = null; ball.x = p.x + Math.cos(p.face) * 0.45; ball.z = p.z + Math.sin(p.face) * 0.45; ball.y = R; ball.vx = ball.vy = ball.vz = 0; return takeBall(p, how); }, switchPlayer, sendOff, doShot, doPass, passTo, startTackle, spd, accel, keeperAI,
      play() { restart = null; state = 'play'; setPiece = null; kickoffLock = -1; freeze = 0; half = 1; clock = 30; },
      place(p, x, z, face = 0, v = [0, 0]) { p.x = x; p.z = z; p.face = face; p.vx = v[0]; p.vz = v[1]; p.stun = p.tackleT = p.slideT = p.diveT = p.getUpT = 0; },
      get quality() { return { quality, pr, lowDetail }; }, layoutState, get officials() { return officials; }, get shootout() { return shootout; }, get pens() { return lastPens; }, Comp, endMatch, clear() { events.length = 0; }, setAutoplay(v) { autoplay = v; }, mvpTest(v) { mvpTest = !!v; }, get mvp() { return mvpP && { name: mvpP.name, t: mvpT }; }, idleAuto(v, ago = 4000) { idleTest = !!v; lastHumanT = performance.now() - ago; }, get idleAI() { return idleAI; }, setCtrl(p) { ctrl = p; }, resetRoster, hold(v) { labHold = !!v; }, FX, Admin, adminTest, cam(c) { labCam = c; }, situation(sit) { return setupSituation(sit); }, get train() { return train; }, trainStart(i) { startTraining(i); }, trainReset() { trainReset(); }, support(v) { supportOn = !!v; }, renderTag() { $('tag').classList.remove('hide'); placeTag(); }, get marks() { return { aim: aimBand.visible, aimPos: aimBand.position.toArray().map(v => +v.toFixed(1)), aimScale: aimBand.scale.toArray(), fill: ctrlFill.visible, own: ownerRing.visible, traj: trajDots.visible, trajCol: trajDots.material.color.getHex() }; }, drawNow() { updateTraj(); }, get queued() { return { first: firstTime ? firstTime.kind : null, tackle: ctrl ? ctrl.tackleQueued > 0 : false }; }, stick: setStick, action,
      // opciones de pase del poseedor ahora mismo (diagnóstico de jugadas)
      options() { const o = ball.owner; if (!o) return null; const l = passOptions(o, teams[o.team], teams[1 - o.team], dirOf(o.team), ball);
        return { team: o.team, by: o.name, sum: summarize(l), list: l.map(({ p, ...r }) => ({ ...r, L: +r.L.toFixed(1), lane: +r.lane.toFixed(1), open: +r.open.toFixed(1), prog: +r.prog.toFixed(1) })) }; } },
    get camera() { return camera; }, get scene() { return scene; }, startTackle, startSkill, replacePlayer, My, get benches() { return benches; }, get mode() { return mode; }, Sound, t: { foul, freeKick, penalty, startHalftime, offLine, get half() { return half; }, get flip() { return flip; }, get clock() { return clock; }, set clock(v) { clock = v; }, get n() { return players.length; } },  get restart(){return restart;}, restartWith, checkBounds, takeBall, get state() { return state; }, ball, players, get score() { return score; }, get ctrl() { return ctrl; }, action, input, get tut() { return tut && { i: tut.i, done: tut.done }; }, startTutorial };

// app de Android: botón atrás y notificaciones (js/native.js)
if (NATIVE) {
  document.body.classList.add('native');
  Native.init({
    onBack: () => {
      if (state === 'intro') { endIntro(); return true; }
      if (state === 'play' || state === 'freeze') { pauseGame(); return true; }
      if (state === 'pause') { $('resume').click(); return true; }
      if (!$('endm').classList.contains('hide')) { $('tomenu').click(); return true; }
      if (!$('htm').classList.contains('hide')) { $('ht-go').click(); return true; }
      for (const id of ['subm', 'packm', 'account-dialog']) { const e = $(id); if (e && !e.classList.contains('hide') && e.offsetParent) { const b = e.querySelector('.back,[id$="close"]'); if (b) { b.click(); return true; } } }
      const scr = SCREENS.map($).find(e => e && !e.classList.contains('hide') && e.id !== 'home');
      if (scr) { const b = scr.querySelector('.back'); if (b) b.click(); else go('home'); return true; }
      return false;
    },
    ctx: () => { const st = Career.state, nx = st && Career.next(); return { career: nx ? { label: nx.label, home: CLUBS[nx.me].name, away: CLUBS[nx.rival].name } : null }; },
  });
}
if (STORE) document.body.classList.add('store'); else mountAccount({canSwitch:()=>state==='menu',prepare:()=>writeProgress('gl_my',My.data)});

for(const [id,kind] of [['b-shoot','shot'],['b-pass','pass'],['b-long','through'],['b-sprint','sprint'],['b-cross','cross']]){const e=document.getElementById(id);e.insertAdjacentHTML('afterbegin',actionIcon(kind));}
$('home-gems').onclick=()=>openMy(myMatch,renderHome,'wallet');

// ---------- Panel de administrador (sólo cuentas admin: ver admin.js) ----------
{
  const note = t => { $('admin-note').textContent = t; };
  const POW = { slow: '🐢', speed: '⚡', laser: '🎯', fire: '🔥', aura: '✨', wall: '🧊' };
  const live = () => { $('adminlive').textContent = Admin.on ? Object.keys(POW).filter(k => Admin.flags[k]).map(k => POW[k]).join(' ') : ''; if ($('adminlive').textContent) $('adminlive').textContent = '👑 ' + $('adminlive').textContent; };
  const paint = () => { for (const b of document.querySelectorAll('[data-power]')) b.setAttribute('aria-pressed', String(!!Admin.flags[b.dataset.power])); const inMatch = prevState === 'play' || prevState === 'freeze'; $('admin-goal').disabled = $('admin-win').disabled = !(state === 'pause' && inMatch); live(); };
  const open = () => { if (!Admin.on) return; note(''); paint(); $('adminm').classList.remove('hide'); };
  $('admin-open').onclick = open; $('admin-pause').onclick = open;
  $('admin-close').onclick = () => $('adminm').classList.add('hide');
  const GRANT = { coins: '+100.000 monedas', gems: '+10.000 gemas', stars: 'Súper cartas en tu plantilla', stadium: 'Estadio al máximo', train: 'Once entrenado al máximo', div1: '¡Ya estás en División 1!' };
  for (const b of document.querySelectorAll('[data-grant]')) b.onclick = () => {
    if (!Admin.on) return; const k = b.dataset.grant;
    if (My.adminGrant(k)) { note('👑 ' + GRANT[k]); b.classList.remove('done'); void b.offsetWidth; b.classList.add('done'); renderHome(); }
  };
  for (const b of document.querySelectorAll('[data-power]')) b.onclick = () => {
    if (!Admin.on) return; const k = b.dataset.power; Admin.flags[k] = !Admin.flags[k]; paint();
    note((Admin.flags[k] ? 'Activado: ' : 'Apagado: ') + b.querySelector('span').textContent);
  };
  $('admin-goal').onclick = () => {
    if (!Admin.on || state !== 'pause') return;
    score[0]++; updateScore(); crowdJump = 3; Sound.roar(); stats.goals.push({ team: 0, name: ctrl ? ctrl.name : '', min: Math.round(clock / MATCH_SECONDS * 90), id: ctrl ? ctrl.info.id : null, admin: true });
    note('⚽ ¡Gol! ' + score[0] + ' - ' + score[1]);
  };
  $('admin-win').onclick = () => {
    if (!Admin.on || state !== 'pause') return;
    if (score[0] <= score[1]) { score[0] = score[1] + 1; updateScore(); }
    $('adminm').classList.add('hide'); $('pausem').classList.add('hide'); state = prevState; endMatch();
  };
  addEventListener('gl-admin', () => { if (!Admin.on) $('adminm').classList.add('hide'); paint(); auraKey = ''; });
}
