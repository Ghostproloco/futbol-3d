import { LANG, setLang, tx as tr } from './i18n.js';   // v89: idiomas (primero, para traducir desde el principio)
import { createMatchUI, esc, SCREENS } from './ui.js';
import {actionIcon,money as walletMoney} from './ui-art.js';
import { createStadiumScene } from './scene.js';
import {strikeDuration,strikeMotion,angleDelta,receivingVelocity,SKILL_KF,skillKey} from './motion.js';
import {mountAccount} from './account-ui.js';
import { STORE } from './store-build.js';
import { Native, NATIVE } from './native.js';
import {writeProgress} from './progress-store.js';
// Eleven Reign 27 (ER27) · prototipo de fútbol arcade 3D (Three.js, sin build)
import * as THREE from '../lib/three.module.min.js';
import { CLUBS, LEAGUES, squad, kitsFor, crestURL, flagHTML } from './data.js';
import { My, openMy } from './myteam.js';
import { TUT_STEPS, TUT_REWARD } from './tutorial.js';
import { Music } from './music.js';
import { cameraFrame } from './camera.js';
import { passLane, passThreat, passOptions, passMargin, summarize, laneMargin } from './support.js';
import { input, readInput, setupControls, resetControls, setStick, joyOpts, setJoyOpts, touchState, handsOn } from './input.js';
import { MODES as JOY_MODES, SENS as JOY_SENS, DEAD as JOY_DEAD, SCHEMES as JOY_SCHEMES } from './stick.js';
import { ActionQueue, receiveTtl } from './actionqueue.js';
import { buildPlayer, animate, stepRate, stepRateDir, KICK_FOLLOW, PASS_FOLLOW, setDetail, releasePlayer, modelResources } from './models.js';
import { Sound } from './audio.js';
import { receptionPoint, receivingOverride, pressurePoint } from './assistance.js';
import { firstExit, offsideExempt, throwTrajectory } from './restarts.js';
import { createMatchRules } from './rules.js';
import { createPlayerAI, DIFFS } from './ai.js';
import { coachFor, coachBoost, hireable, STYLES } from './coaches.js';
import { bodyContact, controlCapacity, touchOutcome, deflectVelocity, footPoint, tackleContact, evadeChance, TACKLE } from './contact.js';
import { footProfile, weakFootPenalty, chooseFoot, touchSeverity, longTouchChance } from './technique.js';
import { massOf, bumpImpulse, bumpEffect, looseScore, looseOutcome, athOff } from './athletics.js';
import { clipFrame, lastClip, clipReset, clipVertical, setClipVertical, clipSupported } from './clip.js';
import { createReplay } from './replay.js';
import { keeperAbility, keeperContact, saveResult } from './keeper.js';
import { DRILLS } from './situations.js';
import { createOfficials } from './officials.js';
import { FORMS, FORM_NAMES, arrangeXI } from './formations.js';
import { identityFor } from './clubstyle.js';
import { Comp, COMP_NAME } from './competitions.js';
import { Events } from './events.js';
import { Career, money } from './career.js';
import { Ach } from './achievements.js';
import { applyLayout, setupLayout, openLayoutEditor, layoutState } from './layout.js';
import { judge as trainJudge } from './training.js';
import { createPerf, perfReport } from './perf.js';
import * as Blitz from './blitz.js';
import { Admin, adminTest } from './admin.js';
import { connect as netConnect, newCode, cleanCode } from './online.js';
import { createOnlineSync, roundOnline as r2 } from './online-sync.js';
import { moveVelocity, driveUser, bodyLoad, predictMove, runReach, DRIB, techniqueOf, carryLevel, contactAt, carryDrag, touchSpeed, touchTravel, touchTime, carryPeak, touchKindOf, TACTICS, groundPassSpeed, groundTravel, travelTime, segmentDistance, ROLL_DECEL, interceptPoint } from './engine.js';
import { skinReady, setSkinBall } from './skinned.js';
import { INTRO_T, presentStep, presentCam, introPhase, WATER_T, waterStep, waterCam } from './presentation.js';
import { buildTrophy, createShow, trophyStep, TROPHY_T, showDraw } from './europa.js';
import { mountBackup } from './backup.js';
// El futbolista con huesos (1 MB) se carga antes de crear a los jugadores; si tarda o falla, quedan los de siempre.
await Promise.race([skinReady, new Promise(r => setTimeout(r, 8000))]);
globalThis.__boot && globalThis.__boot.set(0.88, 'Preparando el estadio…');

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
// v94: táctica rápida durante el partido (como las tácticas dinámicas de FIFA): de muy defensiva a muy ofensiva
const MENTAL = ['park', 'counter', 'balanced', 'press', 'allout'];
const MENTAL_NAME = { park: 'MUY DEFENSIVA', counter: 'DEFENSIVA', balanced: 'EQUILIBRADA', press: 'OFENSIVA', allout: 'MUY OFENSIVA', possession: 'POSESIÓN', direct: 'DIRECTO' };
let mentalBase = null, momentum = 0; const momW = [-1, -1];
function showMental() { const b = $('mental'); if (!b) return; const show = !online && mode !== 'train' && !shootout;
  b.classList.toggle('hide', !show); b.dataset.m = tactic; b.textContent = MENTAL_NAME[tactic] || MENTAL_NAME.balanced; }
function cycleMental() {
  if (online || mode === 'train' || state === 'menu') return;
  if (!mentalBase) mentalBase = tactic;
  const i = MENTAL.indexOf(tactic); tactic = MENTAL[(i < 0 ? 2 : i + 1) % MENTAL.length];
  showMental(); flash('TÁCTICA: ' + MENTAL_NAME[tactic], 1200); logEvent('mentality', { team: 0, to: tactic });
}
let tacticBefore = null, tactic = 'balanced', cameraMode = navigator.webdriver ? 'broadcast' : 'pro', vibOn = true;   // cámara Pro por defecto (las pruebas siguen con la de retransmisión)
try { vibOn = localStorage.getItem('gl_vib') !== '0'; } catch (_) {}
// v115: se puede quitar en Ajustes (gl_cine = '0'); el plano bajo hacia la grada cortaba la jugada justo tras un regate
let cineOn = true; try { cineOn = localStorage.getItem('gl_cine') !== '0'; } catch (_) {}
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
// v52: entrenadores. Cada equipo lleva el suyo (js/coaches.js): su nota suma o resta a los atributos y su estilo
// marca cómo juega la IA. Desactivado en las pruebas automáticas (salvo __coachTest) para no cambiar sus semillas.
let coaches = [null, null], coachLive = !navigator.webdriver;
const st = (p, k) => (p && p.info ? p.info[k] + (coachLive && coaches[p.team] ? coaches[p.team].boost : 0) : 70);
// velocidad según el atributo VEL y la resistencia que le queda
const spd = p => (0.86 + (st(p, 'pac') - 60) * 0.0055) * (0.84 + 0.16 * (p.sta ?? 1)) * (p.hurt ? 0.6 : 1) * (p.team === 0 ? talkSpd : 1) * (Admin.on ? (p.team === 0 && Admin.flags.speed ? 1.3 : p.team === 1 && Admin.flags.wall ? 0.45 : 1) : 1);   // admin: velocidad rayo / rivales congelados
// 4-4-2: x relativo (negativo = campo propio), z
// formación de cada equipo (js/formations.js). La del rival es siempre 4-4-2; la tuya se elige (gl_form / Mi Equipo).
let userForm = 'auto';   // v56: 'auto' = la formación de tu entrenador
try { userForm = localStorage.getItem('gl_form') || userForm; } catch (_) {}
const forms = [FORMS['4-4-2'].slots, FORMS['4-4-2'].slots];
let formName0 = '4-4-2', formName1 = '4-4-2', htWait = false;   // htWait: en el descanso se espera a que la persona pulse Continuar

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let flip = 1;
const dirOf = t => (t === 0 ? flip : -flip);

// ---------- Render ----------
const canvas = $('c');
// Calidad: auto (baja sola si va lento), alta, media, baja (menos píxeles, sin gradas ni jueces de línea)
const QUALS = ['auto', 'alta', 'media', 'baja'], QNAME = { auto: 'Automática', alta: 'Alta', media: 'Media', baja: 'Baja' };
let quality = 'auto'; try { quality = localStorage.getItem('gl_q') || 'auto'; } catch (_) {}
if (!QUALS.includes(quality)) quality = 'auto';
let lowDetail = false;
let fpsOn = false; try { fpsOn = localStorage.getItem('gl_fps') === '1'; } catch (_) {}
// v116: panel de rendimiento (Ajustes → «Panel de rendimiento»): medidas del partido e informe para copiar o compartir
let perfOn = false; try { perfOn = localStorage.getItem('gl_perf') === '1'; } catch (_) {}
const perf = createPerf();
// v110: límite de fotogramas (Ajustes). «Máxima» = lo que dé la pantalla (90/120 Hz incluidos); 60 o 30 ahorran batería y calor.
const CAPS = ['max', '60', '30'], CAPNAME = { max: 'Máxima', 60: '60 FPS', 30: '30 · ahorro' };
let fpsCap = 'max'; try { const c = localStorage.getItem('gl_cap'); if (CAPS.includes(c)) fpsCap = c; } catch (_) {}
// móvil modesto (pocos núcleos o poca memoria): en automática, el menú y las cartas se animan menos desde el principio
const weakDevice = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
const prFor = q => q === 'baja' ? Math.min(devicePixelRatio, 0.85) : q === 'media' ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 2);
let pr = prFor(quality);
const matchScene = createStadiumScene({ canvas, pixelRatio: pr, HL, HW, GOAL_W, GOAL_H });
const { renderer, scene, camera, FX, resize, applyWeather, rainTick, animateCrowd, setStandsVisible } = matchScene;
// v54: Copa de Europa: fuegos, confeti, adornos de la final y el trofeo
const show = createShow(scene); let trophy = null, trophyE = 0, trophyCap = null, europaFinal = false;
const WEATHERS = ['noche', 'dia', 'lluvia', 'azar'];
let wxNow = 'noche';                     // v93: tiempo real del partido (resuelve «azar»), para mojar la ropa
let weatherPref = 'noche'; try { weatherPref = localStorage.getItem('gl_clima') || 'noche'; } catch (_) {}
if (!WEATHERS.includes(weatherPref)) weatherPref = 'noche';

let auraKey = '';
let crowdJump = 0, screenKey = '';

function applyStadium() {
  const away = clubs[1] && clubs[1].c1;   // v100: rincón de la afición visitante con el color de su club
  if (mode === 'my') matchScene.applyStadium(My.stadium, My.club().c1, undefined, away);
  else matchScene.applyStadium(null, null, clubs[0] && clubs[0].c1, away);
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
// v56: formación de cada equipo. La tuya: la que elijas o, con "Del entrenador", la de tu club. La de la IA: la de su
// entrenador. En línea, entrenamiento y pruebas automáticas (sin __coachTest) sigue el 4-4-2 de siempre.
function formFor(t) {
  if (t === 0 && mode === 'my') return FORMS[My.form] ? My.form : '4-4-2';
  if (t === 0 && FORMS[userForm]) return userForm;
  if (online || mode === 'train' || (navigator.webdriver && !globalThis.__coachTest)) return '4-4-2';
  const ci = CLUBS.indexOf(teamData(t).club);
  return ci >= 0 ? identityFor(ci).form : '4-4-2';
}
const shapeSlotOf = p => (p.team === 0 ? formName0 : formName1) !== '4-4-2' ? forms[p.team][p.idx] || null : null;
function teamData(t) {
  if (t === 0 && mode === 'my') return { club: My.club(), list: My.lineup() };
  if (t === 0 && mode === 'career' && Career.state) return { club: Career.club(), list: Career.squad() };
  const ci = t === 0 ? selHome : selAway;
  return { club: CLUBS[ci], list: squad(ci) };
}
const backName = n => { const w = String(n || '').trim().split(/\s+/); return w.length > 1 && /^(de|da|van|di|del|el)$/i.test(w[w.length - 2]) ? w.slice(-2).join(' ') : w[w.length - 1] || ''; };   // v91: apellido en la espalda
// v92: el capitán es el de más media del once (lleva brazalete)
const capOf = t => { const xi = (squads[t] || []).slice(0, 11); return xi.reduce((b, q) => (q.ovr || 0) > (b?.ovr || 0) ? q : b, xi[0]); };
const castAll = m => { m.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return m; };   // v96: sombras reales
const meshFor = (t, info, role) => castAll(buildPlayer({ kit: kits[t], num: info.num, name: backName(info.name), gk: role === 'GK', cap: info === capOf(t), skin: info.skin, hair: info.hair, hairCol: info.hairCol, beard: info.beard, height: info.height, build: info.build }));
function makeTeams() {
  for (const p of roster) { scene.remove(p.g); scene.remove(p.shadow); releasePlayer(p); }
  players.length = 0; roster.length = 0; teams = [[], []];
  const d0 = teamData(0), d1 = teamData(1);
  // v56: el once se coloca para la formación de cada equipo (Mi Equipo ya viene colocado)
  if (mode !== 'my') d0.list = arrangeXI(d0.list, formName0);
  d1.list = arrangeXI(d1.list, formName1);
  clubs = [d0.club, d1.club]; kits = kitsFor(d0.club, d1.club); squads = [d0.list, d1.list];
  coachLive = !navigator.webdriver || !!globalThis.__coachTest;
  coaches = clubs.map((c, t) => {
    const k = t === 0 && mode === 'my' ? hireable(My.data.coach) : coachFor(Math.max(0, CLUBS.indexOf(c)), c.rating || 72);
    return { ...k, boost: coachBoost(k.rating) };
  });
  benches = [d0.list.slice(11), d1.list.slice(11)]; subsLeft = [5, 5];
  for (let t = 0; t < 2; t++) {
    forms[t].forEach(([role, hx, hz], i) => {
      const info = squads[t][i], m = meshFor(t, info, role);
      scene.add(m.g);
      const p = {
        team: t, idx: i, role, idx0: i, role0: role, fouls: 0, info, name: info.name, ovr: info.ovr, num: info.num,
        home: { x: hx * dirOf(t), z: hz * dirOf(t) },
        x: 0, z: 0, vx: 0, vz: 0, face: t === 0 ? 0 : Math.PI, phase: Math.random() * 6,
        stun: 0, tackleT: 0, tackled: true, think: 0, hold: 0, saveCd: 0, yellow: 0, sta: info.fit != null ? Math.max(0.55, Math.min(1, info.fit / 100)) : 1, immune: 0, skillCd: 0,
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
  const capU = q => q.skin && q.skin.mesh && q.skin.mesh.material.userData.U && q.skin.mesh.material.userData.U.uCap;
  const hadCap = !!(capU(p) && capU(p).value > 0.5);
  scene.remove(p.g); releasePlayer(p);
  const m = meshFor(t, info, p.role); scene.add(m.g);
  Object.assign(p, m, { info, name: info.name, ovr: info.ovr, num: info.num, sta: info.fit != null ? Math.max(0.55, Math.min(1, info.fit / 100)) : 1, yellow: 0, stun: 0, hurt: false });
  if (hadCap) { const nx = teams[t].filter(q => players.includes(q) && q !== p).sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];   // v93: el brazalete pasa al de más media
    if (nx && capU(nx)) capU(nx).value = 1; }
  flash('CAMBIO · ' + info.name + ' (' + shortOf(t) + ')', 1500); Sound.say('sub', 2, Math.random() < 0.6 ? ['c_sub', null] : null);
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
// v55: lesiones en el partido. Una entrada fuerte (sobre todo en plancha o con tarjeta) puede lesionar al que la recibe:
// se levanta cojeando y, a los pocos segundos, entra un suplente de su línea (cambio obligado). Sin cambios: sigue cojo.
let injTest = false, talkSpd = 1, wallTest = null, replayTitle = 'REPETICIÓN'; const penHist = new Map();
const hurtQ = [];
function injure(p, info = {}, card = null) {
  if (online || mode === 'train' || p.role === 'GK' || p.hurt || !players.includes(p)) return;
  if ((autoplay || navigator.webdriver) && !injTest) return;   // las pruebas automáticas no se lesionan solas
  const ch = (info.kind === 'slide' ? 0.07 : 0.025) + (card === 'red' ? 0.12 : card ? 0.05 : 0) + Math.min(info.speed || 0, 9) * 0.004 + (1 - (p.sta ?? 1)) * 0.05;
  if (!(injTest || Math.random() < ch)) return;
  p.hurt = true; if (p.info) p.info.hurt = true;
  logEvent('injury', { name: p.name, team: p.team });
  setTimeout(() => flash('🚑 LESIÓN · ' + p.name + ' (' + shortOf(p.team) + ')', 2200), 1300);
  if (Sound.ooh) Sound.ooh(); buzz([40, 30, 40]);
  hurtQ.push({ p, t: 4.2 });
}
function hurtTick(dt) {
  for (let i = hurtQ.length - 1; i >= 0; i--) {
    const h = hurtQ[i]; if ((h.t -= dt) > 0) continue;
    hurtQ.splice(i, 1); const p = h.p;
    if (!players.includes(p) || subsLeft[p.team] <= 0) continue;   // sin cambios: aguanta cojeando
    const want = { DF: ['DFC', 'LD', 'LI'], MF: ['MC', 'MI', 'MD'], FW: ['DC'] }[p.role] || [];
    const inf = benches[p.team].find(x => want.includes(x.pos)) || benches[p.team].find(x => x.pos !== 'POR');
    if (inf && replacePlayer(p, inf)) flash('⇄ CAMBIO OBLIGADO · entra ' + inf.name + ' (' + shortOf(p.team) + ')', 2000);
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
// v94: indicador del siguiente jugador (a quién pasará CAMBIO), pequeño y blanco, sólo al defender
const nextRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
nextRing.position.y = 0.032; nextRing.visible = false; scene.add(nextRing);
let nextT = 0, nextP = null;
// v47: líneas del VAR (atacante en rojo, penúltimo defensor en azul) sobre el césped durante la revisión
const varLines = [0xff3b3b, 0x3ba0ff].map(c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 68), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.visible = false; scene.add(m); return m; });
let varCase = null, varT = 0;
// v48: pausa de hidratación (una por parte, con el balón parado entre el 25' y el 40' / 70' y 85')
let waterDone = [false, false], waterT = 0, waterSave = null;
const bottleM = [new THREE.MeshStandardMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0.75, roughness: 0.2 }), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 })];
const bottleGeo = [new THREE.CylinderGeometry(0.033, 0.036, 0.2, 10), new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8)];
const bottles = [], bottleRot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
function bottleFor(i) {
  if (!bottles[i]) { const g = new THREE.Group(), b = new THREE.Mesh(bottleGeo[0], bottleM[0]), c = new THREE.Mesh(bottleGeo[1], bottleM[1]); c.position.y = 0.12; g.add(b, c); g.visible = false; scene.add(g); bottles[i] = g; }
  return bottles[i];
}
const waterOn = () => !online && mode !== 'train' && !shootout && !tut && (!navigator.webdriver || globalThis.__waterTest);
function startWater() {
  waterDone[half - 1] = true; state = 'water'; waterT = WATER_T;
  waterSave = players.map(p => ({ p, x: p.x, z: p.z, face: p.face })); waterSave.ball = { x: ball.x, y: ball.y, z: ball.z };
  flash('💧 PAUSA DE HIDRATACIÓN', 2200); logEvent('water_break', { half });
}
function endWater() {
  for (const s of waterSave || []) { const p = s.p; p.x = s.x; p.z = s.z; p.face = s.face; p.vx = p.vz = 0; p.drink = false; p.drinking = 0; p.introAct = null; }
  if (waterSave) Object.assign(ball, waterSave.ball);
  for (const b of bottles) if (b) b.visible = false;
  waterSave = null; state = 'freeze'; introCut = '';
}
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23c }));
scene.add(arrow);
// Quién lleva el balón: aro bajo el poseedor (azul tu equipo, rojo el rival); si es el tuyo, el amarillo se rellena
const ownerRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x4fb4ff, transparent: true, opacity: 0.85, depthWrite: false }));
ownerRing.position.y = 0.035; ownerRing.visible = false; scene.add(ownerRing);
const ctrlFill = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.28, depthWrite: false }));
ctrlFill.position.y = 0.028; ctrlFill.visible = false; scene.add(ctrlFill);
// v58: aro blanco bajo el compañero que recibiría el pase raso si pulsas ahora (con el balón y el stick apuntado)
const passHint = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
passHint.position.y = 0.04; passHint.visible = false; scene.add(passHint);
let passHintT = null, passHintN = 0;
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
  // v77: el invitado (equipo 1) también ve la trayectoria y el aro del receptor de sus saques, con lo que manda el anfitrión
  const guest=onlineGuest(),R=guest?onlineSync.restart:restart,visible=!!R&&state==='freeze';
  drawRestartPanel(guest?null:restart, !guest&&visible, autoplay);   // el invitado no tiene el saque local (antes se quedaba el del saque de centro)
  restartPath.visible=receiverRing.visible=visible&&R.placed&&R.phase!=='formation'&&R.team===(guest?1:0)&&!autoplay;
  if(!visible)return;
  const ctx=R;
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
ballMesh.castShadow = true;
scene.add(ballMesh);
const ballShadow = blob(0.7);
// Estado del balón. owner = quien lo controla; lastTouch = último que lo tocó; lastP = último que lo golpeó;
// target = receptor previsto; shooter = autor del tiro; offsideSet = compañeros en fuera de juego al golpearlo;
// restartOrigin = reinicio del que viene (para doble toque y gol directo no válido).
const ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: 0, lastP: null, lastTouch: null, shooter: null, offside: null, offsideSet: null, target: null, noPick: null, noPickT: 0 };
setSkinBall(ball);   // v97: el pie del maniquí apunta al balón en cada toque

// ---------- Estado de partido ----------
let diff = DIFFS[1], state = 'menu', score = [0, 0], clock = 0, freeze = 0, ctrl = null, celebrate = 0;
let saveCount = 0, passCount = 0, kickoffLock = -1, half = 1, setPiece = null, celebrant = null, lastTurnover = -99, talkT = 2, lastZone = '';
let restartAct = null, restart = null;
let stats = newStats();   // función a ejecutar cuando termina la congelación
let shake = 0, hitStop = 0, shotCam = null;
let boxZoom = 0;   // zoom cercano al encarar en el área
// Registro de eventos del partido (contactos, robos, faltas, paradas): lo usan las estadísticas y las pruebas
const events = [];
// v74: más estadísticas (tiros a puerta, córners, faltas y tarjetas), contadas a partir de los eventos del partido
function newStats() { return { poss: [0, 0], shots: [0, 0], goals: [], onT: [0, 0], corners: [0, 0], fouls: [0, 0], yel: [0, 0], red: [0, 0] }; }
function tally(e) {
  const s = stats, t = e.team; if (!s || !s.onT || (t !== 0 && t !== 1)) return;
  if (e.type === 'save') s.onT[1 - t]++;
  else if (e.type === 'foul') { s.fouls[t]++; if (e.card === 'yellow') s.yel[t]++; }
  else if (e.type === 'sendoff') s.red[t]++;
  else if (e.type === 'restart' && e.kind === 'corner') s.corners[t]++;
}
function momEvent(e) { const s = e.team === 0 ? 1 : e.team === 1 ? -1 : 0; if (!s) return; if (e.type === 'shot') momentum += s * 0.14; else if (e.type === 'goal') momentum += s * 0.25; else if (e.type === 'corner') momentum += s * 0.06; momentum = clamp(momentum, -1, 1); }
function logEvent(type, data = {}) { const e = { type, t: +clock.toFixed(2), ...data }; events.push(e); momEvent(e); tally(e); if (events.length > 600) events.shift(); if (tut) tutEvent(e); eventSound(e); }
// v51: sonidos de cada acción, conectados en un único sitio (todas las acciones pasan por logEvent)
function eventSound(e) {
  try { if (state === 'menu') return; } catch (_) { return; }   // puede llamarse al cargar, antes de declarar state
  switch (e.type) {
    case 'foul': Sound.fx('thud', 1); if (Math.random() < 0.6) Sound.fx('boo', 1.6); break;
    case 'sendoff': Sound.fx('boo', 3); break;
    case 'tackle_start': if (e.kind === 'slide') Sound.fx('slide'); break;
    case 'steal': case 'duel': Sound.fx('thud', 0.55); break;
    case 'bump': if (e.ef === 'stagger') Sound.fx('thud', 0.35); break;   // v113
    case 'loose_duel': Sound.fx('thud', 0.45); break;
    case 'header': case 'head_shot': Sound.fx('head'); break;
    case 'save': Sound.fx('glove'); Sound.fx('applause', 2.2, 0.9); break;
    case 'claim': Sound.fx('glove'); break;
    case 'offside': Sound.fx('boo', 1.2); break;
  }
}
// ---------- Tutorial ----------
var tut = null;   // { i, moved, done } (var: logEvent puede llamarse antes de esta línea al cargar)
function tutShow() {
  const st = TUT_STEPS[tut.i];
  $('tut-n').textContent = `Paso ${tut.i + 1} de ${TUT_STEPS.length}`; $('tut-t').textContent = st.t; $('tut-d').textContent = joyOpts().scheme === 'clasico' && st.dc || st.d;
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
let shootHeld = false, shootPow = 0, passHeld = false, passPow = 0, firstTime = null, longHeld = false, passStyle = null, chargeP = null;   // chargeP: con quién se empezó a cargar
// v117: acciones pulsadas un poco antes de tiempo (js/actionqueue.js). Una cola por persona (ranura).
const newQueue = () => new ActionQueue((it, why, wait) => logEvent('queued_action', { kind: it.kind, res: 'dropped', why, wait: +wait.toFixed(2), ctx: it.ctx, by: it.who ? it.who.name : null, team: it.who ? it.who.team : 0 }));
let actQ = newQueue();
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
function newSlot() { return { ctrl: null, shootHeld: false, shootPow: 0, passHeld: false, passPow: 0, firstTime: null, longHeld: false, passStyle: null, chargeP: null, switchLock: 0, actQ: newQueue(), input: { x: 0, z: 0, sprint: false, press: false, jockey: false, sprintBtn: false, gesture: null } }; }
function saveSlot() {
  const o = slots[curSlot] || (slots[curSlot] = newSlot());
  Object.assign(o, { ctrl, shootHeld, shootPow, passHeld, passPow, firstTime, longHeld, passStyle, chargeP, switchLock, actQ });
  for (const k of IN_KEYS) o.input[k] = input[k];
}
function loadSlot(t) {
  const o = slots[t] || (slots[t] = newSlot());
  ({ ctrl, shootHeld, shootPow, passHeld, passPow, firstTime, longHeld, passStyle, chargeP, switchLock, actQ } = o);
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
setupControls({ action, cancel:cancelControl, pause: () => pauseGame(), active: () => state === 'play' || state === 'freeze', live: () => state === 'play', touch: () => Sound.init() });

function cancelControl(id){if(id==='b-pass'){passHeld=false;passPow=0;}if(id==='b-shoot'){shootHeld=false;shootPow=0;passHeld=false;passPow=0;}if(id==='b-long'){longHeld=false;input.press=false;}if(id==='b-cross')input.jockey=false;if(id==='b-sprint')input.sprintBtn=false;
  // v117: que el sistema corte un dedo sólo anula lo de ese botón (perder el de SPRINT ya no borraba el remate preparado con el otro)
  const k={'b-pass':'pass','b-shoot':'shot','b-long':'through','b-cross':'cross'}[id];if(k&&firstTime&&firstTime.kind===k)firstTime=null;
  if(k&&actQ.find(k)?.open)actQ.clear('ball','cancelled',simT);
  if(onlineGuest())online.net.send('ac',{k:'cancel',on:false,st:id});}   // sin avisar, al anfitrión se le quedaba el tiro cargando para siempre

// ---- Cola de acciones ----
// En qué situación está el jugador c respecto al balón
function ballCtx(c) {
  const o = ball.owner;
  if (o) return o === c ? 'attacking' : o.team === c.team ? 'mate' : 'defending';
  return ball.target === c && ball.last === c.team ? 'receiving' : 'loose';
}
const eta = c => Math.hypot(ball.x - c.x, ball.z - c.z) / Math.max(4, Math.hypot(ball.vx, ball.vz));
const queueAct = (kind, extra = {}) => { const c = ctrl; return actQ.push({ kind, who: c, ctx: ballCtx(c), t: simT, ...(ball.owner || kind === 'tackle' ? null : { ttl: receiveTtl(eta(c)) }), ...extra }); };
// ¿puede golpear ya? (aturdido, a mitad de una entrada o de otro golpeo, no: antes el pase o el tiro se perdía sin más)
const kickReady = c => ball.owner === c && !(c.stun > 0) && !(c.tackleT > 0) && !(c.strikeT > 0);
const skillReady = c => ball.owner === c && !(c.stun > 0) && !(c.tackleT > 0) && !(c.strikeT > 0) && !(c.skillT > 0) && !(c.skillCd > 0) && !c.holdBall && !c.holdThrow && ball.y <= 0.42 && Math.hypot(ball.x - c.x, ball.z - c.z) <= 1.25;
// golpea ahora o, si aún no puede, en cuanto pueda
function kickOrQueue(kind, hold, run) {
  const c = ctrl, dir = Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : null;
  if (state !== 'play' || setPiece || c.holdBall || c.holdThrow || window.__noStrike || kickReady(c)) run(dir); else queueAct(kind, { hold, dir, run });
}
// hacia dónde se golpea: el stick al contacto o, si ya se soltó, el que había al pulsar
const kickDir = (c, dir) => Math.hypot(input.x, input.z) > 0.25 || !dir ? inputDir(c) : dir;
// deja preparado el golpeo de primeras del jugador controlado
function prepFirst(kind, loose, held = 0) {
  readIn(); actQ.clear('ball', 'replaced', simT);
  firstTime = { p: ctrl, loose, kind, t: 1.6, dir: Math.hypot(input.x, input.z) > 0.25 ? { x: input.x, z: input.z } : null };
  if (kind === 'shot') { firstTime.held = held; if (ball.y > 1.65) ctrl.wantHeader = 0.7; }
}
// un paso de simulación: saca lo que ya se puede hacer (una vez) y tira lo que ya no toca
function queueTick() {
  if (!actQ.size || !ctrl || state !== 'play') return;
  const c = ctrl, ctx = ballCtx(c);
  const it = actQ.take({ t: simT, who: c, ctx }, q => q.kind === 'tackle' ? c.stun <= 0 && !(c.recoverT > 0) && !(c.tackleT > 0)
    : q.follow ? c !== q.who && ctx === 'receiving'
    : ctx === 'attacking' && (q.ctx !== 'receiving' || !(c.controlT > 0)) && (q.kind === 'skill' ? skillReady(c) : kickReady(c)));
  if (!it) return;
  if (it.follow && firstTime) { logEvent('queued_action', { kind: it.kind, res: 'dropped', why: 'replaced', wait: +(simT - it.t).toFixed(2), ctx: it.ctx, by: it.who.name, team: c.team }); return; }   // la pared ya ha preparado lo suyo
  logEvent('queued_action', { kind: it.kind, res: 'late', wait: +(simT - it.t).toFixed(2), ctx: it.ctx, by: c.name, team: c.team });
  if (it.kind === 'tackle') startTackle(c);
  else if (it.follow) {   // pedida mientras salía el pase: el receptor la hace de primeras (o al controlar, si es regate o centro)
    if (it.kind === 'skill' || it.kind === 'cross') actQ.push({ ...it, who: c, follow: false, ctx: 'receiving', t: simT, ttl: receiveTtl(eta(c)) });
    else { prepFirst(it.kind, false, simT - it.t); if (it.kind === 'shot' && !it.open) firstTime.pow = clamp(0.3 + it.hold * 1.25, 0.3, 1); }
  } else it.run(it.dir);
}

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
  // v117: control largo: el balón se le ha ido un poco pero sigue siendo suyo (él fue el último en tocarlo). Antes, PASE cambiaba de jugador y TIRO era una entrada
  const ownLoose = !ball.owner && ball.lastTouch === ctrl && state === 'play' && !(ctrl.kickT > 0) && !(ctrl.passT > 0) && ball.y < 1.5 && Math.hypot(ball.x - ctrl.x, ball.z - ctrl.z) < 3 && Math.hypot(ball.vx, ball.vz) < 9;
  const mine = ball.owner === ctrl || ownLoose;   // soltar el botón justo cuando el balón va suelto entre dos toques también vale (sale al recuperarlo)
  const passIn = !ball.owner && ball.target === ctrl && ball.last === ctrl.team, incoming = passIn || nearPath || ownLoose;
  // v117: con el pase saliendo de la bota, lo que se pulsa es para el que lo recibe (pase y tiro, pase y pase…)
  const striking = attacking && ctrl.strikeT > 0 && state === 'play' && { passDown: 'pass', shootDown: 'shot', long: on ? 'through' : null, cross: on ? 'cross' : null, skill: 'skill' }[kind];
  if (striking) {
    if (ctrl.strikeKind === 'pass') queueAct(striking, { follow: true, open: striking !== 'skill', run: striking === 'skill' ? () => skillNow(style) : crossNow });
    else logEvent('queued_action', { kind: striking, res: 'dropped', why: 'striking', wait: 0, ctx: 'attacking', by: ctrl.name, team: ctrl.team });
    return;
  }
  // se suelta un botón cuya acción ya está en la cola (open: aún con el dedo puesto)
  const rel = { passUp: 'pass', shootUp: 'shot', long: on ? null : 'through', cross: on ? null : 'cross' }[kind], open = rel && actQ.find(rel);
  if (open && open.open) { open.open = false; open.hold = simT - open.t; return; }
  if (incoming && (kind === 'passDown' || (kind === 'long' && on))) { prepFirst(kind === 'long' ? 'through' : 'pass', !passIn); return; }
  if (incoming && kind === 'shootDown') { prepFirst('shot', !passIn); return; }   // remate de primeras (antes: entrada a un balón de un compañero)
  if (kind === 'shootUp' && firstTime && firstTime.kind === 'shot') { firstTime.pow = Math.max(0.3, Math.min(1, 0.3 + firstTime.held * 1.25)); return; }
  if (kind === 'passUp' && firstTime) return;
  // v117: REGATE y CENTRO con el pase en camino: se hacen al controlar (antes se perdían)
  if ((passIn || ownLoose) && ((kind === 'skill' && on !== false) || (kind === 'cross' && on))) {
    firstTime = null; queueAct(kind, { ctx: 'receiving', ttl: receiveTtl(eta(ctrl)), run: kind === 'skill' ? () => skillNow(style) : crossNow }); return;
  }
  if (kind === 'passDown') {
    // toque = pase corto; mantener = pase largo (más lejos cuanto más tiempo)
    if (attacking) { passHeld = true; passPow = 0; }
    else if (!ball.owner || ball.owner.team === 1) switchPlayer();
  } else if (kind === 'passUp') {
    if (passHeld && mine && (state === 'play' || freeze < 0.6)) {
      const c = ctrl, pw = passPow;
      kickOrQueue('pass', pw / 1.3, dir => {
      const to = () => kickDir(c, dir);
      if (style === 'up') strike(c, 'pass', () => doPass(c, to(), true, Math.max(0.3, pw)));          // bombeado (corto o largo según la carga)
      else if (style === 'down') strike(c, 'pass', () => { passStyle = 'driven'; doPass(c, to(), false); passStyle = null; });   // raso y fuerte
      else if (style === 'side') strike(c, 'pass', () => doWall(c, to()));                                // pared: la devuelve de primeras
      else if (style === 'dup') strike(c, 'pass', () => doSwitch(c));                                               // cambio de juego al otro costado
      else if (style === 'ddown') doHeel(c);                                               // de tacón, al de atrás (sin armado: es un toque)
      else if (pw < 0.42) strike(c, 'pass', () => doPass(c, to(), false)); else strike(c, 'pass', () => doPass(c, to(), true, pw));
      });
    }
    passHeld = false; passPow = 0;
  } else if (kind === 'long') {
    // al hueco sale al SOLTAR (así el gesto decide si va raso o bombeado)
    if (on && attacking) longHeld = true;
    else if (!on && longHeld) { longHeld = false; if (mine && (state === 'play' || freeze < 0.6)) { const c = ctrl, sd = style === 'down', su = style === 'up'; kickOrQueue('through', 0, dir => strike(c, 'pass', () => { if (sd) passStyle = 'driven'; doThrough(c, kickDir(c, dir), null, su); passStyle = null; })); } }
    else { longHeld = false; input.press = !!on && !attacking; }
  } else if (kind === 'cross') {
    if (on && attacking && (state === 'play' || freeze < 0.6)) kickOrQueue('cross', 0, crossNow);
    else input.jockey = !!on && !attacking;
  } else if (kind === 'skill') {
    if (attacking && state === 'play') { if (skillReady(ctrl)) skillNow(style); else if (!ctrl.holdBall && !ctrl.holdThrow) queueAct('skill', { run: () => skillNow(style) }); }
  } else if (kind === 'shootDown') {
    if (attacking && setPiece === 'throw') { passHeld = true; passPow = 0; }
    else if (attacking) { shootHeld = true; shootPow = 0; }
    else if (state === 'play' && !startTackle(ctrl)) queueAct('tackle');   // pulsado durante un tropiezo o al levantarse: entra al recuperarse
  } else if (kind === 'shootUp') {
    if (shootHeld && ball.owner === ctrl && ctrl.holdBall) { const c = ctrl; strike(c, 'shot', () => gkLong(c, inputDir(c)), true); logEvent('gk_punt', { by: c.name, human: 1 }); }   // portero: despeje largo de volea
    else if (shootHeld && mine) { const c = ctrl, pw = Math.max(0.15, shootPow), az = input.z, ks = SHOT_STYLE[style] || 'normal'; kickOrQueue('shot', shootPow / 1.25, () => strike(c, 'shot', () => doShot(c, pw, az, ks))); }
    else if (passHeld && ball.owner === ctrl) action('passUp');
    shootHeld = false; shootPow = 0;
  }
}
// centro y regate del jugador controlado (al pulsar o al salir de la cola)
function crossNow(dir) { const c = ctrl; strike(c, 'pass', () => doPass(c, kickDir(c, dir), true, 0.65)); }
function skillNow(style) {
  if (style && style.move) startSkill(ctrl, Math.hypot(style.x, style.z) > 0.1 ? style : null, SPRINT_MOVE[style.move]);
  else startSkill(ctrl, style && typeof style === 'object' ? style : null);
}
// Entrada: 'poke' (de pie, corta) o 'slide' (plancha, comprometida: no puede cambiar de dirección).
// Se gira hacia el balón como mucho 70º antes de meter el pie; el resultado lo decide tackles() por contacto.
function startTackle(p, kind) {
  if (p.tackleT > 0 || p.recoverT > 0 || p.stun > 0) return false;
  const sp = Math.hypot(p.vx, p.vz);
  // a quien maneja la persona: plancha si va esprintando o si el balón está fuera del alcance del pie (1,5-3,4 m),
  // así ENTRADA a media distancia es tirarse al suelo a por el balón; pegado al rival, entrada de pie
  const db = Math.hypot(ball.x - p.x, ball.z - p.z);
  // v116: de pie hasta 1,8 m (con el paso hacia el balón llega); antes, a 1,5 m ya era plancha y, de lado, el que se tiraba
  // recorría casi 1,5 m en 0,2 s y se llevaba al rival por delante (falta casi siempre)
  // (por la espalda sigue desde 1,5 m: de pie no se llega a un balón que se aleja con el rival delante)
  const bo0 = ball.owner, back = bo0 && bo0.team !== p.team && (Math.cos(bo0.face) * (bo0.x - p.x) + Math.sin(bo0.face) * (bo0.z - p.z)) / (Math.hypot(bo0.x - p.x, bo0.z - p.z) || 1) > 0.5;
  kind = kind || ((sp > 5.5 && (p !== ctrl || input.sprint)) || (p === ctrl && db > (back ? 1.5 : 1.8) && db < 3.4) ? 'slide' : 'poke');
  const lead = kind === 'slide' ? clamp(db / 8, 0.12, 0.4) : 0.16;      // la plancha apunta adonde estará el balón
  // v116: si alguien lo conduce, el balón va con él: se anticipa con la velocidad del conductor (la del balón
  // pegado al pie no dice adónde va; el pie entraba donde estaba el balón y llegaba el cuerpo del rival: falta)
  const bo = ball.owner, bvx = bo ? bo.vx : ball.vx, bvz = bo ? bo.vz : ball.vz;
  const tx = ball.x + bvx * lead, tz = ball.z + bvz * lead;
  let face = p.face;
  if (Math.hypot(tx - p.x, tz - p.z) < 7) { const da = Math.atan2(Math.sin(Math.atan2(tz - p.z, tx - p.x) - face), Math.cos(Math.atan2(tz - p.z, tx - p.x) - face)); face += clamp(da, -1.2, 1.2); }
  else if (p === ctrl && Math.hypot(input.x, input.z) > 0.2) face = Math.atan2(input.z, input.x);
  p.face = face; p.tackleKind = kind; p.tackleBack = back; p.tackleEl = 0; p.tackleDone = false; p.tackleT = TACKLE[kind].dur; p.tackleSpeed = sp;
  // v116: la plancha corre lo que hace falta para que el pie llegue al balón (antes, siempre ≥ 7 m/s aunque estuviera cerca)
  if (kind === 'slide') { const away = back ? Math.max(0, bvx * Math.cos(face) + bvz * Math.sin(face)) : 0; p.slideV = Math.max(sp + 1, clamp((Math.hypot(tx - p.x, tz - p.z) - 1.1) / 0.21 + away, 5, 9)); p.slideT = 0.6; }   // (por la espalda, + lo que se aleja el rival)
  // v116: la entrada de pie lleva un paso hacia el balón (antes el defensor se clavaba y, de lado, el balón se le iba)
  else { const lunge = clamp((Math.hypot(tx - p.x, tz - p.z) - 0.85) * 7, 0, 3.4); p.pokeT = 0.3; p.vx = p.vx * 0.45 + Math.cos(face) * lunge; p.vz = p.vz * 0.45 + Math.sin(face) * lunge; }
  logEvent('tackle_start', { by: p.name, team: p.team, kind });
  return true;
}
// Movimiento durante la entrada: la plancha desliza en línea recta y frena; la de pie casi para al jugador
function tackleMove(p, dt) {
  if (p.tackleKind === 'slide') {
    const k = clamp(p.tackleEl / 0.6, 0, 1), v = p.slideV * Math.pow(1 - k, 0.7);
    p.vx = Math.cos(p.face) * v; p.vz = Math.sin(p.face) * v;
  } else {
    // v116: el paso hacia el balón dura lo que tarda en estirar la pierna; después frena (antes frenaba desde el primer instante)
    if (p.tackleEl > 0.12) { p.vx *= Math.exp(-dt * 8); p.vz *= Math.exp(-dt * 8); }
    // v116: mientras estira la pierna, el pie sigue adonde va el balón (giro limitado): antes la dirección quedaba fija
    // al empezar y, si el rival seguía corriendo, el pie llegaba tarde o a su pierna. Por la espalda no: ahí no hay balón a la vista.
    const bo = ball.owner;
    if (!p.tackleDone && !p.tackleBack && p.tackleEl < TACKLE.poke.to && (!bo || bo.team !== p.team) && ball.y < 0.7 && Math.hypot(ball.x - p.x, ball.z - p.z) < 2) {
      const ahead = Math.max(0, TACKLE.poke.to - p.tackleEl), bvx = bo ? bo.vx : ball.vx, bvz = bo ? bo.vz : ball.vz;
      const w = Math.atan2(ball.z + bvz * ahead - p.z, ball.x + bvx * ahead - p.x), da = Math.atan2(Math.sin(w - p.face), Math.cos(w - p.face));
      p.face += clamp(da, -6 * dt, 6 * dt);
    }
  }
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
  // v63: el momento justo (a 1,6-2,6 m) cuenta más; antes un regateador de 83 contra un defensa de 85 que esperaba
  // fallaba siempre (calidad -0,52). Ahora con buen momento supera a un defensa claramente peor (unos 4 puntos o más); de su nivel o mejor, no.
  // (sólo para la persona: con la IA regateando más, los partidos máquina contra máquina bajaban de 2,2 a 1,8 goles)
  const you = p === ctrl && humanTeam(p.team);
  // v115: para la persona, la distancia buena es más ancha (1,4-3,4 m) y un defensor parado ya no lo anula casi siempre:
  // antes, con la misma media, contra uno que esperaba a 3 m fallaba siempre (el regate no servía de nada); ahora a la
  // distancia justa le gana al de su nivel por poco, y al mejor sólo si viene lanzado o ya está desequilibrado
  const dist = od < 1.2 ? -0.4 : !you ? (od < 3.2 ? 0.25 : od < 4.5 ? 0 : -0.5) : od < 1.4 ? 0.2 : od < 2.8 ? 0.45 : od < 3.4 ? 0.3 : od < 4.5 ? 0.05 : -0.5;
  const patient = rush < 1.5 ? (you ? -0.06 : -0.25) : 0;               // defensor parado de cara (contener): más difícil
  return (st(p, 'dri') - oppDef) / 30 + dist + Math.min(rush, 6) * 0.08 + patient - (p.sta < 0.3 ? 0.3 : 0) + (o.balanceT > 0 ? 0.3 : 0) - (you ? 0.3 : 0.45);   // ya desequilibrado: fácil
}
function skillWins(p, o, od) { return skillQuality(p, o, od) > 0; }
function startSkill(p, gesture = null, forced = null) {
  if (p.skillT > 0 || p.skillCd > 0 || ball.owner !== p || p.holdBall || p.holdThrow) return;
  // v115: sólo con el balón en el suelo y a los pies (visto: ruleta, sombrero y elástica seguidos con el balón aún botando a 1,7 m)
  // (y la IA espera 1,9 s entre regates: ya no encadena tres en dos segundos)
  if (ball.y > 0.42 || Math.hypot(ball.x - p.x, ball.z - p.z) > 1.25) return;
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
  let m = Math.hypot(dx, dz), fwd = m > 0.3 ? (dx * fx + dz * fz) / m : 0, lat = m > 0.3 ? (dz * fx - dx * fz) / m : 0;
  // v53: REGATE SEGÚN EL RIVAL con el stick suelto: si viene lanzado, croqueta al lado contrario; si te encierra
  // contra la banda, arrastre hacia dentro; si espera delante y cerca, bicicleta. Lejos de todos, bicicleta.
  let auto = null;
  if (!forced && m < 0.3 && p === ctrl && o && od < 4.5) {
    const ox = o.x - p.x, oz = o.z - p.z, ol = (oz * fx - ox * fz) / (od || 1), rush = -((o.vx * ox + o.vz * oz) / (od || 1));
    if (Math.abs(p.z) > HW - 5 && (ox * fx + oz * fz) > 0) { auto = 'drag'; lat = -Math.sign(p.z * fx) || 1; }
    else if (rush > 2) { auto = 'croq'; lat = -Math.sign(ol) || 1; }
    else auto = 'step';
  }
  const type = forced || auto || (m < 0.3 ? 'step' : fwd > 0.6 ? 'knock' : fwd < -0.45 ? 'drag' : 'croq');
  // sin lado en el gesto: lejos del rival
  const oLat = o ? Math.sign(((o.z - p.z) * fx - (o.x - p.x) * fz)) : 0;
  const side = Math.sign(lat) || (oLat ? -oLat : (Math.random() < 0.5 ? -1 : 1));
  const oppDef = o && o.role !== 'GK' ? st(o, 'def') : 55;
  // sin azar: sale si el regateador supera al defensor en calidad, distancia e inercia (un rival que llega
  // lanzado hacia él se come el amago; uno parado y cerca, no)
  const fit = forced ? skillFit(type, p, o, od) + 0.1 : 0;   // regate especial elegido a propósito: algo más de margen
  const sq = skillQuality(p, o, od) + fit, ok = sq > 0 || (!o && !!forced);
  p.skillT = SKILL_DUR[type] || 0.5; p.skillDur = p.skillT; p.skillCd = p === ctrl && humanTeam(p.team) ? 0.8 : 1.9; p.shield = 0; p.skillDir = side; p.skillType = type; p.skillOk = ok; p.skillAt = simT;   // v116 shield = 0: proteger y regatear a la vez dejaba el balón parado mientras el jugador salía en autopase
  if (ok && p.info && p.info.super) FX.sparkle(p.x, 0.4, p.z, 10);
  if (p === ctrl) { Sound.kick(0.05); if (ok) buzz([12, 30, 12]); }   // v53: se nota cada regate
  logEvent('skill', { by: p.name, team: p.team, move: type, ok, q: +sq.toFixed(2), od: o ? +od.toFixed(1) : null, dri: st(p, 'dri'), def: o ? st(o, 'def') : null });
  const px = -fz * side, pz = fx * side, q = ok ? 1 : 0.55;              // perpendicular hacia el lado elegido
  if (type === 'step') p.skillV = { x: fx * 1.8 + px * 3.6 * q, z: fz * 1.8 + pz * 3.6 * q };   // v115: sale más de lado tras el amago (antes 2,5: aun saliendo bien, el defensor seguía delante del balón)
  else if (type === 'croq') p.skillV = { x: fx * 3 + px * 5.5 * q, z: fz * 3 + pz * 5.5 * q };   // v115: algo más hacia delante (antes se quedaba regateando de lado sin avanzar)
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
    // v53: ya no lo lanza a 9-11 m/s (se escapaba): se lo adelanta 1,5-2 m pegado a la carrera (conducción, carryBall)
    const v = (ok ? 3.3 : 4.3) - (dri - 70) * 0.015;
    p.skillV = { x: fx * 8.5, z: fz * 8.5 };
    p.ballDir = p.face; p.cw = v; p.knockT = 0.45; ball.vy = 0.45; ball.last = p.team; ball.lastP = p; ball.lastTouch = p;
    p.touchT = ok ? 0.4 : 0.55; ball.noPick = null; ball.noPickT = 0; footToBall(p);
    if (!ok) logEvent('heavy', { who: p.name, team: p.team, speed: +v.toFixed(1), knock: 1 });
    p.immune = 0; kickoffLock = -1;
  }
  if (ok) {
    p.immune = Math.max(p.immune, type === 'knock' || type === 'rainbow' || type === 'nutmeg' ? 0 : 0.25);
    if (type === 'fake' && o && od < 5 && o.role !== 'GK') { const L = Math.hypot(p.x - o.x, p.z - o.z) || 1; o.vx = (p.x - o.x) / L * 4; o.vz = (p.z - o.z) / L * 4; o.balanceT = Math.max(o.balanceT || 0, 0.45); o.blockT = 0.4; }
    if (o && od < 3.5 && o.role !== 'GK') {                             // el rival se come el amago: su inercia se va al lado contrario
      // nadie se cae (antes la IA quedaba "derribada" 0,3-0,6 s con cada amago): pierde el equilibrio un momento y
      // tiene que frenar y girar; cuanto mejor el regate frente a su defensa, más tarda en rehacerse
      // v115: 0,45-0,8 s (antes 0,3-0,55: el defensor se rehacía antes de que el regate sirviera para pasarle)
      const k = clamp(0.45 + skillQuality(p, o, od) * 0.35, 0.45, 0.8);   // (con el balón ya no pegado al pie, un amago bueno tiene que dar ventaja real)
      o.vx = -px * 3.5 + o.vx * 0.3; o.vz = -pz * 3.5 + o.vz * 0.3; o.balanceT = Math.max(o.balanceT || 0, k);
    }
    if (dri >= 80 || Math.random() < 0.45) Sound.say('skill', 1, Math.random() < 0.35 ? ['c_skill', null] : null);   // sin texto en pantalla: se ve en la animación
    if (Sound.ooh && dri >= 85 && Math.random() < 0.35) Sound.ooh();
  } else {
    // amago leído: el rival no pica. v115: sólo queda a contrapié si el rival estaba encima (< 1,6 m) o venía lanzado;
    // si no, sigue con el balón sin ventaja (antes siempre se quedaba clavado y el defensor se lo quitaba al instante)
    p.immune = 0;
    const close = o && od < 1.6, rushing = o && -((o.vx * (o.x - p.x) + o.vz * (o.z - p.z)) / (od || 1)) > 3;
    if (close || rushing) p.balanceT = Math.max(p.balanceT || 0, 0.25);
    if (!['knock', 'rainbow', 'nutmeg'].includes(type)) { const m = close || rushing ? 0.5 : 0.8; p.skillV.x *= m; p.skillV.z *= m; }
  }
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
  ball.passBy = ball.pendingPass || null; ball.pendingPass = null;   // v74: sólo un pase contado deja pasador
  const sourceKind=setPiece;
  if(!p.holdBall&&!p.holdThrow){const dx=ball.x-p.x,dz=ball.z-p.z,sc=p.g.scale.x;p.strikeContact={x:(dx*Math.cos(p.face)+dz*Math.sin(p.face))/sc,z:(-dx*Math.sin(p.face)+dz*Math.cos(p.face))/sc,y:ball.y/sc};}

  ball.restartOrigin=sourceKind ? {kind:sourceKind,taker:p,team:p.team} : null;
  // v55: la barrera salta cuando el tiro libre sale fuerte (por debajo puede colarse un tiro raso)
  ball.fkWall = null;
  if (sourceKind === 'fk') { const w = players.filter(q => q.wall); for (const q of w) { q.wall = false; if (Math.hypot(vx, vz) > 14 && (wallTest ?? Math.random() < 0.85)) q.wallJumpT = -Math.random() * 0.06; }
    // v56: para la repetición: ¿el tiro pasó por encima o por debajo de la barrera?
    if (w.length) ball.fkWall = { x: w.reduce((a, q) => a + q.x, 0) / w.length, z: w.reduce((a, q) => a + q.z, 0) / w.length, from: { x: p.x, z: p.z }, jumped: w.some(q => q.wallJumpT != null), how: null }; }
  ball.delivery='foot';ball.aerialIntent=null; restart=null;
  markOffsideAtKick(p, sourceKind);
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
// v112: qué pie golpea y si es el malo (doShot, passTo y doThrough leen p.weakKick y lo consumen)
const techOff = k => typeof window !== 'undefined' && window.__tech && window.__tech[k];   // pruebas A/B: apaga una parte de v112
function setFoot(p, lateral, rushed, strong = false, keep = null) {
  if (techOff('foot')) { p.kickingFoot = lateral < -0.04 ? 0 : 1; p.weakKick = 0; return; }
  const fp = footProfile(p.info), f = keep != null ? keep : strong ? (fp.foot === 'L' ? 0 : 1) : chooseFoot({ foot: fp.foot, wf: fp.wf, lateral, rushed });
  p.kickingFoot = f; p.weakKick = p.role !== 'GK' && f !== (fp.foot === 'L' ? 0 : 1) && fp.wf < 5 ? fp.wf : 0;
}
const weakPen = p => p.weakKick ? weakFootPenalty(p.weakKick) : null;
function strike(p, kind, fn, hands = false, aim = null) {
  if (ball.owner !== p || (p.holdBall && !hands) || p.holdThrow || setPiece || state !== 'play' || window.__noStrike) { setFoot(p, 0, false, true); fn(); return; }
  if (p.strikeT > 0) return;
  const dir=aim||(kind==='shot'?{x:dirOf(p.team)*HL-p.x,z:-p.z}:p===ctrl?inputDir(p):{x:Math.cos(p.face),z:Math.sin(p.face)});
  p.strikeAim={x:dir.x,z:dir.z};p.strikeFacing=Math.atan2(dir.z,dir.x);
  p.strikeT=p.strikeDur=strikeDuration(kind,Math.hypot(p.vx,p.vz),angleDelta(p.face,p.strikeFacing),p.windup||0);
  // con un rival encima se juega rápido: pase de un toque, armado corto (si no, le roban en mitad del gesto)
  { const od = nearestOpp(p)[1]; if (od < 1.7 && !hands) p.strikeT = p.strikeDur = p.strikeDur * (kind === 'shot' ? 0.85 : 0.7); }
  // v112: pie bueno. Con tiempo se acomoda el balón a su pie bueno; con un rival encima o lanzado, golpea con el pie del
  // lado en que lleva el balón (antes: siempre el del lado, aunque fuera por 4 cm; zurdos y diestros daban igual)
  setFoot(p, -Math.sin(p.face)*(ball.x-p.x)+Math.cos(p.face)*(ball.z-p.z), nearestOpp(p)[1] < 2.2 || Math.hypot(p.vx, p.vz) > 6.5, false, p.windup > 0 ? p.windFoot : null);   // v117: el pie que ya estaba armando
  p.strikeKind=kind;p.strikeFn=fn;p.strikeW0=p.windup||0;if(p===ctrl&&!idleAI&&!autoplay&&!hands){const v=Math.hypot(p.vx,p.vz);p.strikeKeep=v*(kind==='shot'?0.45:0.72);p.strikeT=p.strikeDur=p.strikeDur*(kind==='shot'?0.9:0.78);}else p.strikeKeep=0;   // v57: pase y tiro sin pararse en seco
  // v117: si el balón va adelantado (más de 0,8 m), no golpea al aire: sigue corriendo hasta él y entonces le da
  { const far=hands?0:Math.hypot(ball.x-p.x,ball.z-p.z)-0.8; p.strikeFar=far>0; if(far>0) p.strikeT=p.strikeDur=p.strikeDur+Math.min(0.18,far*0.4); }
  p.strikeRecover=0;p.touchT=0;p.kickT=p.passT=0;
  logEvent('strike_prepare',{by:p.name,team:p.team,kind,duration:+p.strikeDur.toFixed(3)});
}
function strikeTick(p, dt) {
  if (!(p.strikeT > 0)) return false;
  if (ball.owner !== p || state !== 'play' || p.stun > 0 || p.tackleT > 0) { p.strikeT = 0; p.strikeFn = null; p.swingK = 0;p.strikeAim=null;p.strikeFacing=null; return false; }
  p.strikeT -= dt; p.swingK = 1 - Math.max(0, p.strikeT) / p.strikeDur;
  if(p.strikeFar&&Math.hypot(ball.x-p.x,ball.z-p.z)<0.8)p.strikeFar=false;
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
function doPass(p, dir, lofted, pow = 0) {
  if(p.holdThrow) { launchThrow(p,restart?.selection || bestReceiver(p,dir,true),lofted,dir); return; }
  const throwIn = p.holdThrow;
  const t = bestReceiver(p, dir, lofted, pow);
  if (!t) {
    logEvent('pass', { by: p.name, team: p.team, to: null, kind: 'sin_receptor', lofted: !!lofted });
    const d = dir || { x: Math.cos(p.face), z: Math.sin(p.face) }, v = throwIn ? 11 : lofted ? 12 + pow * 14 : groundPassSpeed(16, 4);   // v48: al espacio, medido (se para a ~20 m; antes 16 m/s y rodaba 50 m)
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
// v114: el error del pase raso crece con la distancia y con un rival encima (antes era el mismo a 8 m que a 30 m y
// libre que presionado: un 60 y un 95 en pase apenas se distinguían). A 16 m y libre, igual que antes.
function passErrK(p, d) { const pr = clamp((3 - nearestOpp(p)[1]) / 2, 0, 1); return (0.6 + d / 40) * (1 + pr * 0.8); }
function passTo(p, t, lofted) {
  if(p.holdThrow) { launchThrow(p,t,lofted); return; }
  passCount++; msOf(p).p++; ball.pendingPass = p;   // v74: el pase bueno se cuenta al recibirlo un compañero (ball.passBy)
  passAndMove(p, t);
  logEvent('pass', { by: p.name, team: p.team, to: t.name, kind: lofted ? 'alto' : 'raso', d: +Math.hypot(t.x - p.x, t.z - p.z).toFixed(1) });
  const exempt = offsideExempt(setPiece), throwIn = p.holdThrow;
  const { tx, tz, isCross, airT } = passPoint(p, t, lofted, throwIn);
  if (window.__passLog) window.__passLog.push({ t: clock, by: p.name, team: p.team, to: t.name, ai: p !== ctrl || autoplay, lofted: !!lofted, d: +Math.hypot(tx - ball.x, tz - ball.z).toFixed(1),
    m: lofted ? null : +passMargin(ball.x, ball.z, tx, tz, teams[1 - p.team]).toFixed(2), feet: lofted ? null : +passMargin(ball.x, ball.z, t.x, t.z, teams[1 - p.team]).toFixed(2), pressed: +nearestOpp(p)[1].toFixed(1), ox: ball.x, oz: ball.z,
    tx: +tx.toFixed(1), tz: +tz.toFixed(1), rx: +t.x.toFixed(1), rz: +t.z.toFixed(1), rvx: +t.vx.toFixed(1), rvz: +t.vz.toFixed(1), face: +p.face.toFixed(2), thr: lofted ? null : passThreat(ball.x, ball.z, tx, tz, teams[1 - p.team]) });   // diagnóstico (tools/perdidas.cjs)
  let dx = tx - ball.x, dz = tz - ball.z; const d = Math.hypot(dx, dz) || 1;
  { const wk = weakPen(p); if (wk) logEvent('pass_weak', { by: p.name, wf: p.weakKick }); p.weakKick = 0;   // v112: pase con el pie malo
    const err = (Math.random() * 2 - 1) * Math.max(0, 100 - st(p, 'pas')) / 100 * (lofted ? 0.16 : 0.1 * passErrK(p, d)) * (wk ? wk.pass : 1), c = Math.cos(err), sn = Math.sin(err); [dx, dz] = [dx * c - dz * sn, dx * sn + dz * c];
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
    // centro a la cabeza: el balón baja a 1,75 m en el momento th, a una fracción f del camino. v117: se manda lo justo de largo para
    // que ese punto quede donde el rematador puede estar entonces corriendo de verdad (antes tenía que hacer 5,5 m en 0,9 s desde
    // parado: llegaba 0,35 s tarde y no había ni un remate de cabeza en 36 centros)
    let head = null, sc = 1;
    // a la cabeza sólo si remata a menos de 12 m: desde más lejos el cabezazo no lleva fuerza y es mejor ponérsela al pie
    if (isCross && Math.random() < 0.7 && Math.hypot(dirOf(p.team) * HL - tx, tz) < 12) for (let k = 0; k < 6; k++) {
      const vy0 = G * T / 2, disc = vy0 * vy0 - 2 * G * 1.75; if (disc <= 0) { T += 0.1; continue; }
      const th = (vy0 + Math.sqrt(disc)) / G, f = clamp(th / T, 0.6, 0.97), run = runReach(t, clamp(-(t.vx * dx + t.vz * dz) / d, -7, 7), 7.8 * spd(t), th - 0.08);
      sc = clamp((d - Math.max(0, run)) / (d * f), 1, 1 / f); head = { f: f * sc, th };
      if (d * sc / T <= 24) break; T += 0.08;   // a más de 24 m/s no es un centro: más alto y con más tiempo
    }
    const h = Math.max(d * sc * 0.08 / (1 - Math.exp(-0.08 * T)), 7);
    kick(p, dx / d * h, G * T / 2, dz / d * h, 0.7);
    // el receptor ataca el punto de caída (como en las jugadas a balón parado), no la trayectoria por arriba
    t.runTo = { x: tx, z: tz, t: T + 0.3 };
    // centro: el rematador ataca el balón en el aire, donde baja a la altura de la cabeza (antes esperaba a que cayera y
    // la controlaba con el pie o el pecho, y casi no había remates de cabeza)
    if (head) { t.runTo = { x: ball.x + (tx - ball.x) * head.f, z: ball.z + (tz - ball.z) * head.f, t: head.th + 0.2 }; t.wantHeader = head.th + 0.3; }
    const dd = dirOf(p.team);
    if (Math.abs(p.z) > 18 && t.x * dd > HL - 20 && Math.abs(t.z) < 16) Sound.say('cross', 1);
    else if (d > 32) Sound.say('longball', 1);
  } else if (throwIn) {
    const v = clamp(d * 0.75 + 4, 8, 16);
    kick(p, dx / d * v, 2.2, dz / d * v, 0.3);
  } else {
    // v114: el buen pasador la mete más tensa (llega antes y la cortan menos). Con 70, igual que antes (13,5 m/s);
    // con 60, 13; con 95, 14,75 (antes 13,4 → 13,9: casi no se notaba)
    const arr = 13.5 + (st(p, 'pas') - 70) * 0.05;
    let v = groundPassSpeed(d, arr);   // (v48 probó llegada más suave: el rival interceptaba en la transición)
    // peso del pase: si el receptor necesita más tiempo para llegar al punto que el balón, se pasa más suave (hasta
    // llegar a ~5 m/s). Antes salía siempre fuerte y, si el compañero aún estaba lejos del punto, el balón pasaba antes
    // que él y se iba por la banda (visto en el ejercicio de pases)
    if (passStyle === 'driven') v = Math.max(v, groundPassSpeed(d, Math.max(16, arr + 2.5)));   // raso fuerte (v114: siempre 2,5 m/s más que el normal): llega antes y vivo (más difícil de controlar)
    else { const tR = Math.hypot(tx - t.x, tz - t.z) / (6.8 * spd(t)), T0 = travelTime(d, v);
      if (tR > T0 + 0.1) { const vT = (d + 0.5 * ROLL_DECEL * tR * tR) / tR; v = Math.max(groundPassSpeed(d, 5), Math.min(v, vT)); } }
    if (passStyle === 'driven') logEvent('pass_style', { by: p.name, style: 'driven', v: +v.toFixed(1) });
    kick(p, dx / d * v, 0, dz / d * v, 0.4);
    // pase adelantado: el receptor va al punto donde se calculó que se encontraría con el balón (antes, controlado por
    // la persona con el stick suelto, dejaba su carrera para ir hacia el balón y éste le pasaba por delante a 3–4 m)
    if (Math.hypot(tx - t.x, tz - t.z) > 2 || Math.hypot(t.vx, t.vz) > 1.5) t.runTo = { x: tx, z: tz, t: travelTime(d, v) + 0.3 };   // (al pie de uno que corre: frena y viene)
  }
  ball.aerialIntent=lofted&&Math.abs(p.z)>16&&p.x*dirOf(p.team)>HL-25?'cross':'pass';
  if(ball.aerialIntent==='cross')logEvent('cross',{by:p.name,team:p.team,to:t.name,ax:+(p.x*dirOf(p.team)).toFixed(1),z:+p.z.toFixed(1),tx:+(tx*dirOf(p.team)).toFixed(1),tz:+tz.toFixed(1),rx:+(t.x*dirOf(p.team)).toFixed(1)});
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
  setFoot(p, -Math.sin(p.face) * (ball.x - p.x) + Math.cos(p.face) * (ball.z - p.z), true);   // v112: de primeras, con el pie al que llega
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
function throughPoint(p, best, aim = null) {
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
    let sc = Math.min(passMargin(ball.x, ball.z, cx, cz, opps, arr), race) - Math.abs(lat ?? 0.2) * 0.15;
    // v57: con el stick apuntado (tuyo) el hueco va hacia donde apuntas, no al que el motor crea mejor
    if (aim) { const am = Math.hypot(aim.x, aim.z), bx = cx - ball.x, bz = cz - ball.z, bm = Math.hypot(bx, bz) || 1; if (am > 0.3) sc -= Math.acos(clamp((aim.x * bx + aim.z * bz) / (am * bm), -1, 1)) * 1.2; }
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
  msOf(p).p++; ball.pendingPass = p;   // v74: el pase al hueco también cuenta como pase (antes sólo si salía bueno)
  logEvent('pass', { by: p.name, team: p.team, to: best.name, kind: 'hueco', d: +Math.hypot(best.x - p.x, best.z - p.z).toFixed(1) });
  // Punto de encuentro: el pasador elige el hueco. Se prueban varias direcciones de carrera del delantero (recto, en
  // diagonal a un lado u otro); para cada una se calcula dónde se encuentran balón (llega a 8,5 m/s) y delantero, y se
  // puntúa con (1) la holgura de la línea de pase frente a cada rival y (2) cuánto antes llega el delantero que el rival
  // más rápido a ese punto. Gana el mejor hueco; si ninguno es bueno el pase sigue saliendo (y el rival puede cortarlo).
  // Antes: un solo punto 20 m por delante del delantero con el balón lento → lo cortaba el central o lo cogía el portero.
  const { tx, tz, ARR } = throughPoint(p, best, dir && humanTeam(p.team) ? dir : null);
  let dx = tx - ball.x, dz = tz - ball.z; const dist = Math.hypot(dx, dz) || 1;
  { const wk = weakPen(p); p.weakKick = 0; const err = (Math.random() * 2 - 1) * Math.max(0, 100 - st(p, 'pas')) / 100 * 0.12 * (lob ? 1 : passErrK(p, Math.hypot(dx, dz))) * (wk ? wk.pass : 1), c = Math.cos(err), sn = Math.sin(err); [dx, dz] = [dx * c - dz * sn, dx * sn + dz * c]; }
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
// v114: precisión del golpeo. Antes el disparo apenas cambiaba con el atributo (equipo 0: 0,62 + sho/260; CPU:
// cpuShot × (0,75 + sho/400), casi plano: un 60 y un 95 de la CPU tiraban igual). Ahora la misma pendiente para todos,
// más marcada, y la dificultad sólo desplaza la CPU. Con sho 75 sale exactamente lo de antes.
function shotAcc(p) {
  const k = (st(p, 'sho') - 75) / 180;
  return Math.min(1.12, (humanTeam(p.team) || p.team === 0 ? 0.9085 : diff.cpuShot * 0.9375) + k);
}
function shotAim(p, aimZ, kind = 'normal') {
  const d = dirOf(p.team), gx = d * (HL + 0.5), dist = Math.hypot(gx - p.x, p.z);
  const acc = shotAcc(p);
  const toGoal = Math.atan2(-p.z, gx - p.x), balance = Math.abs(Math.atan2(Math.sin(toGoal - p.face), Math.cos(toGoal - p.face)));
  const pressure = clamp((3 - nearestOpp(p)[1]) / 3, 0, 1);
  let spread = (0.35 + dist / 22) * (1.3 - acc) * 2 + balance * 0.32 + pressure * 0.45 + (1 - p.sta) * 0.45, z = aimZ * 3.2;   // v57: apuntando a tope va cerca del palo (antes 3,0: a las manos)
  if (Math.abs(aimZ) < 0.2 && kind === 'finesse') z = (p.z * dirOf(p.team) > 0 ? -1 : 1) * dirOf(p.team) * 2.6;   // rosca sin dirección: al palo largo
  else if (Math.abs(aimZ) < 0.2) {
    const gk = teams[1 - p.team].find(q => q.role === 'GK');
    if (dist < 16 && gk) z = (gk.z > p.z * 0.3 ? -1 : 1) * 2.3;
    else if (gk) { z = (gk.z > 0 ? -1 : 1) * 2.1; spread += 0.7; }   // v57: de lejos sin apuntar, al lado libre (antes al centro: a las manos)
    else spread += 2;
  }
  if (!humanTeam(p.team) || autoplay) spread *= dist < 16 ? 1 : 1.35;   // IA: ~40–50% a puerta como en un partido real (antes casi todo entre palos)
  return { z: clamp(z, -6, 6), spread, gx };
}
// kind: 'normal' | 'finesse' (con rosca: más colocado, menos fuerte, curva hacia dentro) | 'low' (raso) | 'chip' (vaselina)
const PERFECT = [0.55, 0.72];
function doShot(p, power, aimZ, kind = 'normal') {
  const d = dirOf(p.team), gx = d * (HL + 0.5);
  const dist = Math.hypot(gx - p.x, p.z);
  const acc = shotAcc(p);
  power = clamp(power,0.12,1);
  const toGoal = Math.atan2(-p.z,gx-p.x), balance = Math.abs(Math.atan2(Math.sin(toGoal-p.face),Math.cos(toGoal-p.face)));
  const aim = shotAim(p, aimZ, kind);
  let spread = aim.spread * (kind === 'finesse' ? 0.75 + (90 - clamp(st(p, 'sho'), 60, 90)) / 60 : kind === 'trivela' ? 0.9 + (90 - clamp(st(p, 'sho'), 60, 90)) / 50 : kind === 'chip' ? 0.8 : kind === 'low' ? 0.9 : kind === 'power' ? 1.35 : 1);
  // v94: golpeo perfecto (como el disparo con tiempo de FIFA): soltar TIRO dentro de la franja verde de la barra
  // (potencia 0,55-0,72) afina la dirección y la altura. Sólo para la persona; la IA no lo usa.
  const perfect = p === ctrl && !autoplay && humanTeam(p.team) && kind !== 'chip' && power >= PERFECT[0] && power <= PERFECT[1];
  if (perfect) { spread *= 0.5; p.perfectShot = (p.perfectShot || 0) + 1; logEvent('perfect_shot', { by: p.name, team: p.team }); buzz([20, 30, 20]); }
  const wk = weakPen(p), weak = p.weakKick || 0; p.weakKick = 0; if (wk) spread *= wk.spread;   // v112: con el pie malo, menos preciso y flojo
  const laser = Admin.on && Admin.flags.laser && p.team === 0;   // admin: tiro láser, sin error, dentro de los palos y más fuerte
  const tz = laser ? clamp(aim.z, -2.9, 2.9) : clamp(aim.z + rnd(-spread, spread), -7, 7);
  let dx = gx - ball.x, dz = tz - ball.z; const m = Math.hypot(dx, dz) || 1;
  let v = (17 + power * 17 + (st(p, 'sho') - 70) * 0.14) * (laser ? 1.3 : 1);   // v114: 0,08 → 0,14 m/s por punto (95: +3,5 m/s; 60: −1,4)
  if (perfect) v = Math.max(v, 17 + 0.88 * 17 + (st(p, 'sho') - 70) * 0.14);   // v94: golpeo perfecto = bien conectado: sale como uno fuerte
  if (wk) v *= wk.power;
  if (kind === 'finesse') v *= 0.8; else if (kind === 'trivela') v *= 0.9; else if (kind === 'power') v *= 1.14; else if (kind === 'low') v *= 0.94; else if (kind === 'chip') v = 9 + power * 5 + dist * 0.12;
  const T = m / (v * 0.96);
  let h = 0.4 + power * 1.3 + (power > 0.97 ? rnd(0, 0.6) : 0) + rnd(-0.2, 0.25) * (p.team === 0 || humanTeam(p.team) ? (perfect ? 0.4 : 1) : 2 - acc);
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
  ball.shot = true; ball.shooter = p; logEvent('shot', { by: p.name, team: p.team, dist: +dist.toFixed(1), power: +power.toFixed(2), tz: +tz.toFixed(1), kind, weak }); stats.shots[p.team]++; msOf(p).s++; Sound.say(dist > 25 ? 'shot' : Math.random() < 0.5 ? 'shot' : 'danger', 1);
  followShot(p);
  shake = 0.15 * power;
  // impacto: parón de ~0,1 s al golpear (cámara lenta casi total) y la cámara se queda con el que chuta un instante
  if (p.team === 0 && p === ctrl && !autoplay) { hitStop = 0.06 + power * 0.06; shotCam = { p, t: 0.65 }; shake = 0.12 + 0.18 * power; }
}

const matchUI = createMatchUI({
  $, camera, players, ball, hostEv, onlineGuest, minuteStr, shortOf, clamp, QNAME,
  openMyTab: tab => openMyTab(tab),
  get state() { return state; },
  get ctrl() { return ctrl; },
  get shootHeld() { return shootHeld; },
  get shootPow() { return shootPow; },
  get passHeld() { return passHeld; },
  get passPow() { return passPow; },
  get setPiece() { return setPiece; },
  get restart() { return restart; },
  get joyOpts() { return joyOpts(); }, get firstTime() { return firstTime; }, get queuedKind() { return actQ.kind; },
  get clubs() { return clubs; },
  get score() { return score; },
  get shootout() { return shootout; },
  get selHome() { return selHome; },
  get selAway() { return selAway; },
  get sqLg() { return sqLg; },
  get sqClub() { return sqClub; },
  get compKind() { return compKind; },
  // v100: marcador de retransmisión (competición, parte, avance de la parte, goleadores, estadísticas)
  get mode() { return mode; }, get half() { return half; }, get isOnline() { return !!online; },
  get halfFrac() { const h = MATCH_SECONDS / 2; return clamp((half === 1 ? clock : clock - h) / h, 0, 1); },
  get minute() { return Math.floor(clock / MATCH_SECONDS * 90); }, get goals() { return stats.goals; }, statRows: () => statRows(),
  get carTab() { return carTab; },
  get carSel() { return carSel; },
  get carSign() { return carSign; },
  get carMsg() { return carMsg; },
  get gridLg() { return gridLg; },
  get mode() { return mode; },
  get userForm() { return userForm; },
  get MATCH_SECONDS() { return MATCH_SECONDS; },
  get teams() { return teams; },
  get subsLeft() { return subsLeft; },
  get subSel() { return subSel; },
  get formName0() { return formName0; }, get formName1() { return formName1; }, formFor, arrangeXI,
  get benches() { return benches; },
  get vibOn() { return vibOn; }, get cineOn() { return cineOn; },
  get quality() { return quality; }, get fpsOn() { return fpsOn; }, get perfOn() { return perfOn; }, get fpsCapName() { return CAPNAME[fpsCap]; }, get fpsCapOn() { return fpsCap !== 'max'; },
  get kits() { return kits; },
  set carMsg(value) { carMsg = value; },
  set premBack(value) { premBack = value; },
});
const {
  flash, showShareGoal, drawHUD, placeTag, showGoalInfo, updateScore, drawShootout, rowsHTML,
  go, renderHome, renderSquads, renderModes, renderComp, renderCareer, showAchievements,
  renderEvents, renderTrain, renderClubGrid, openPrem, renderSubs, bindCelebrations, syncOpts,
  setScoreboard, renderPick, showSquad, netMsg, onStatus, drawRestartPanel
} = matchUI;

// ---------- Reinicios ----------
// Las reglas comparten el estado actual del partido y de la ranura de control activa.
const {
  offLine, offsideMark, markOffsideAtKick, touchBall,
  restartWith, beginRestart, cycleRestartReceiver, restartInput, updateRestart,
  launchThrow, gkLong, touchRestart, cycleWall, secondTouch, foul, sendOff, freeKick, penalty,
  awardRestart, isLegalGoal
} = createMatchRules({
  HL, HW, GOAL_W, GOAL_H, R, ball, players, forms, slots, input, officials,
  dirOf, clamp, rnd, msOf, shortOf, buzz, logEvent, flash, clearInput, setCtrl,
  humanTeam, nearestOf, bestReceiver, kick, ballPhysics, doShot, doThrough, injure,
  foulCine: (...a) => foulCine(...a), appealOff: (...a) => appealOff(...a), protest: (...a) => restartProtest(...a),   // v102
  shapeSlot: shapeSlotOf,
  passTo, doPass, prepareReceiver,
  get noVar() { return !!online || mode === 'train' || !!shootout; },
  get teams() { return teams; },
  get supportPlan() { return supportPlan; },
  get tactic() { return tactic; },
  get curSlot() { return curSlot; },
  get restart() { return restart; },
  set restart(value) { restart = value; },
  get state() { return state; },
  set state(value) { state = value; },
  get freeze() { return freeze; },
  set freeze(value) { freeze = value; },
  get recCount() { return replay.frameCount; },
  set recCount(value) { replay.frameCount = value; },
  get kickoffLock() { return kickoffLock; },
  set kickoffLock(value) { kickoffLock = value; },
  get setPiece() { return setPiece; },
  set setPiece(value) { setPiece = value; },
  get passHeld() { return passHeld; },
  set passHeld(value) { passHeld = value; },
  get passPow() { return passPow; },
  set passPow(value) { passPow = value; },
  get shootHeld() { return shootHeld; },
  set shootHeld(value) { shootHeld = value; },
  get shootPow() { return shootPow; },
  set shootPow(value) { shootPow = value; },
  get passCount() { return passCount; },
  set passCount(value) { passCount = value; },
  get ctrl() { return ctrl; },
  set ctrl(value) { ctrl = value; },
});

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
  ball.owner = k1; ball.target = null; ball.offside = null; ball.varFlag = null; replay.frameCount = 0; setPiece = 'ko'; kickoffLock = kickTeam;
  for (const t of [0, 1]) { const u = teams[t].find(q => q.role === 'FW') || teams[t].find(q => q.role !== 'GK'); if (t === 0) ctrl = kickTeam === 0 ? k1 : u; else if (onlineHost()) setCtrl(kickTeam === 1 ? k1 : u); }
  k1.think = 1.1; k2.face = k1.face = Math.atan2(0, -d) + Math.PI;
  beginRestart('ko',kickTeam,k1,{x:k1.x,z:k1.z});
  if (kickTeam === 0 && !autoplay) flash('SAQUE: toca PASE', 1300);
}
function nearestOf(team, x, z, noGK = true) {
  let b = null, bd = 1e9;
  for (const p of teams[team]) { if (noGK && p.role === 'GK') continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }
  return b;
}
// Cambio de jugador: con el stick, el compañero que está en esa dirección (desde el jugador actual);
// sin stick, el más cercano al balón. Tras un cambio manual no hay cambios automáticos durante un momento.
let switchLock = 0;
// v58: a quién cambiar cuando el rival lleva el balón. Se mira dónde estará el balón dentro de medio segundo; vale más el
// que está entre el balón y tu portería (puede cerrarle) y mucho menos el que ha quedado por detrás (lo persigue sin
// llegar). Antes ganaba casi siempre el más cercano aunque estuviera a la espalda del rival.
function switchScore(p) {
  const o = ball.owner, d = dirOf(p.team), bx = o.x + o.vx * 0.5, bz = o.z + o.vz * 0.5;
  const db = Math.hypot(p.x - bx, p.z - bz), ahead = (p.x - bx) * d;          // <0: entre el balón y tu portería
  return -db + (ahead < -0.5 && db < 25 ? 5 : 0) - (ahead > 2.5 ? 4 + Math.min(4, (ahead - 2.5) * 0.5) : 0);
}
function switchPlayer() {
  const b = switchCandidate(true);
  if (b) { ctrl = b; switchLock = 1.2; logEvent('switch', { to: b.name, stick: Math.hypot(input.x, input.z) > 0.35 ? 1 : 0 }); }
}
// a quién iría CAMBIO ahora mismo (también para el indicador del siguiente jugador, como en FIFA)
function switchCandidate(useStick = true) {
  const stick = useStick && Math.hypot(input.x, input.z) > 0.35 ? { x: input.x, z: input.z } : null;
  const from = ctrl || { x: ball.x, z: ball.z };
  let b = null, bs = -1e9;
  for (const p of teams[curSlot]) {
    if (p === ctrl || p.role === 'GK' || p.stun > 0.5) continue;
    const db = Math.hypot(p.x - ball.x, p.z - ball.z);
    // sin stick: el que antes llega al balón (suelto) o al poseedor, con ventaja para quien está entre el balón y la portería propia
    let s = ball.owner ? switchScore(p) : -Math.min(db, chasePoint(p).t * 7.4) + ((p.x - ball.x) * dirOf(curSlot) < 0 && db < 25 ? 3 : 0);
    if (stick) {
      const dx = p.x - from.x, dz = p.z - from.z, L = Math.hypot(dx, dz) || 1, dot = (dx * stick.x + dz * stick.z) / L;
      if (dot < 0.55) continue;
      s = dot * 25 - L * 0.35 - db * 0.2;
    }
    if (s > bs) { bs = s; b = p; }
  }
  if (!b && stick) return switchCandidate(false);
  return b;
}

// ---------- IA ----------
function steer(p, tx, tz, speed, dt) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  let vx = 0, vz = 0;
  if (d > 0.3) { const s = speed * Math.min(1, d / 2.5); vx = dx / d * s; vz = dz / d * s; }
  accel(p, vx, vz, dt);
}
// v117: movimiento con peso (engine.js, MOVE): la misma física para todos. accel() es la de la IA y las asistencias;
// userAccel() la de quien lleva el stick (sólo añade el filtro del pulgar).
let ballTick = 0;
function accel(p, vx, vz, dt) {
  if (carrying(p)) [vx, vz] = carrySteps(p, vx, vz);
  moveVelocity(p, vx, vz, p.balanceT > 0 ? dt * 0.4 : dt, ball.owner === p);   // desequilibrado: reacciona con menos fuerza
}
function userAccel(p, vx, vz, dt) {
  if (carrying(p)) [vx, vz] = carrySteps(p, vx, vz);
  driveUser(p, vx, vz, p.balanceT > 0 ? dt * 0.5 : dt, ball.owner === p);
}
// hasta dónde le llega el pie ahora mismo, y si el balón está a su alcance (proteger, y que sea suyo y no un balón suelto)
const footReach = p => DRIB.stretch[0] + DRIB.stretch[1] * Math.hypot(p.vx, p.vz);
const inReach = p => Math.hypot(ball.x - p.x, ball.z - p.z) < footReach(p) + 0.04;
const carrying = p => ball.owner === p && state === 'play' && !(p.strikeT > 0) && !(p.shield > 0) && !p.holdBall && !p.holdThrow;
// v117: con el balón, el jugador ajusta los pasos para llegar a él (nunca al revés: el balón no viene solo). Si va más o
// menos hacia donde quiere ir, sólo corrige un poco la carrera; si quiere girar y el balón está fuera del alcance del
// pie, primero va a por él y luego gira. Guarda lo que quiere (_wv, wantDir) para que el próximo toque lo lleve ahí.
function carrySteps(p, vx, vz) {
  const t = Math.hypot(vx, vz); p._wvx = vx; p._wvz = vz;
  if (t > 0.5) { p.wantDir = Math.atan2(vz, vx); p._wantTick = ballTick; }
  const was = p.fetching; p.fetching = false;
  const bx = ball.x - p.x, bz = ball.z - p.z, d = Math.hypot(bx, bz), s = Math.hypot(p.vx, p.vz), bs = Math.hypot(ball.vx, ball.vz);
  if (d < 0.2 || p.skillT > 0.12) return [vx, vz];
  const reach = DRIB.stretch[0] + DRIB.stretch[1] * s, c = p._ct || 0.4;
  const ux = bs > 0.05 ? ball.vx / bs : 0, uz = bs > 0.05 ? ball.vz / bs : 0;
  if (d > reach && (t < 0.5 || (bx * vx + bz * vz) / (d * t) < 0.8)) {   // lejos y no va hacia él: a por el balón
    p.fetching = true; if (!was) p._fv = s;
    const k = clamp((d - c) / 5, 0.08, 0.5), m = touchTravel(bs, k), gx = bx + ux * m, gz = bz + uz * m, g = Math.hypot(gx, gz) || 1, qx = gx / g, qz = gz / g;
    // el cuerpo responde ya aunque el pie aún no llegue: se abre hacia el lado de la salida (pasa a 0,35 m del balón y lo
    // corta con el pie de fuera) o, si quiere parar o volverse, empieza a frenar. Antes no se notaba nada hasta 0,35 s después
    const al = t > 0.5 ? (vx * qx + vz * qz) / t : -1, sx = t > 0.5 ? vx / t - qx * al : 0, sz = t > 0.5 ? vz / t - qz * al : 0, hx = gx + sx * DRIB.open, hz = gz + sz * DRIB.open, h = Math.hypot(hx, hz) || 1;
    // ya va aflojando para girar, pero siempre más rápido que el balón (si se igualan, los dos se paran y no llega nunca)
    const v = clamp(bs + DRIB.fetch + (d - reach) * 2, 2.5, Math.max(4.5, al < -0.5 ? p._fv * DRIB.ease : Math.max(t, s))); return [hx / h * v, hz / h * v];
  }
  if (t < 0.5) return [vx, vz];
  const T = clamp(p.nextTouch ?? 0.3, 0.12, 0.7), q = predictMove(p, vx, vz, T, true), qs = Math.hypot(q.vx, q.vz), m = touchTravel(bs, T);
  const hx = qs > 0.6 ? q.vx / qs : vx / t, hz = qs > 0.6 ? q.vz / qs : vz / t;
  let ex = (ball.x + ux * m - q.x - hx * c) / T, ez = (ball.z + uz * m - q.z - hz * c) / T;
  // de lado corrige los pasos lo que haga falta; hacia delante casi nada (si no, corría detrás del balón cada vez más
  // deprisa de lo que pide el stick): del ritmo ya se encarga la fuerza del toque
  const lim = Math.min(DRIB.follow, 0.4 * t + 0.5), ax = vx / t, az = vz / t;
  const al = clamp(ex * ax + ez * az, -DRIB.pace[0] * t, DRIB.pace[1] * t), la = clamp(ez * ax - ex * az, -lim, lim);
  return [vx + ax * al - az * la, vz + az * al + ax * la];
}
// All facing, gait and action timers belong to simulation, including headless matches.
// v93: la ropa se ensucia con entradas, estiradas y caídas, y se moja con lluvia (sólo dibujo)
function kitWear(p, dt, sp) {
  const U = p.skin && p.skin.mesh && p.skin.mesh.material && p.skin.mesh.material.userData.U;
  if (!U || !U.uDirt) return;
  const ev = (k, add) => { const on = p[k] > 0; if (on && !p['_w' + k]) p.dirt = Math.min(1, (p.dirt || 0) + add); p['_w' + k] = on; };
  ev('slideT', 0.3); ev('diveT', 0.22); ev('getUpT', 0.12);
  const rain = wxNow === 'lluvia';
  if (rain && sp > 5) p.dirt = Math.min(1, (p.dirt || 0) + dt * 0.004);
  p.wet = rain ? Math.min(0.85, Math.max(p.wet || 0, 0.3) + dt * 0.004) : 0;
  U.uDirt.value.set(p.dirt || 0, p.wet);
}
function stepPlayer(p, dt) {
  const sp = Math.hypot(p.vx, p.vz), o = ball.owner;
  bodyLoad(p, dt, p.strikeT > 0 || p.tackleT > 0 || p.stun > 0 || p.diveT > 0 || p.getUpT > 0 || (p.skillT > 0 && p.skillType !== 'knock'));   // v117: accelK, latK, brake y p.cut (engine.js)
  if (o !== p) p.nextTouch = null;
  kitWear(p, dt, sp);
  const jockey = o && o.team !== p.team && p.role !== 'GK' && Math.hypot(o.x-p.x,o.z-p.z)<7 && sp<6.8;
  p.jockeyD = jockey ? Math.hypot(o.x-p.x,o.z-p.z) : 0;   // v82: para la postura de defensa capturada (sólo dibujo)
  const watch = p.role === 'GK' && p.gkReady && o !== p;
  const receiving=!o&&ball.target===p&&!p.recvManual&&Math.hypot(p.x-ball.x,p.z-ball.z)<3.5;
  if (!(p.strikeT>0)&&!(p.strikeRecover>0)&&(sp > 0.3 || jockey || watch || receiving) && p.stun <= 0 && p.diveT <= 0 && !(p.getUpT > 0) && !(p.tackleT > 0)
      && !(p.skillT > 0 && SKILL_KF[p.skillType] && SKILL_KF[p.skillType].ball && p.skillT > (p.skillDur || 0.5) * 0.18)) {   // v53: durante el regate no gira el cuerpo (sale de lado)
    p.aim = watch || receiving ? Math.atan2(ball.z-p.z,ball.x-p.x) : jockey ? Math.atan2(o.z-p.z,o.x-p.x) : null;   // v117: hacia dónde va a mirar (js/mm.js)
    const a = (watch || receiving) ? Math.atan2(ball.z-p.z,ball.x-p.x) : jockey ? Math.atan2(o.z-p.z,o.x-p.x) : Math.atan2(p.vz,p.vx);
    // v117: en un recorte la cadera ya va girando hacia la salida mientras el pie de fuera frena (no espera a la inercia)
    const c = !watch && !jockey && !receiving && p.cut;
    const delta = Math.atan2(Math.sin((c ? c.dir : a)-p.face), Math.cos((c ? c.dir : a)-p.face));
    if (c) p.face += clamp(delta, -dt * Math.max(5, Math.abs(c.ang) / c.dur * 1.15), dt * Math.max(5, Math.abs(c.ang) / c.dur * 1.15));
    else p.face += delta * (1-Math.exp(-dt*(watch || jockey || receiving ? 12 : o===p ? 11 : 13)));
  }
  p.wantX = p.tvx ?? p.vx; p.wantZ = p.tvz ?? p.vz; p.tvx = p.tvz = null;   // v117: velocidad pedida en este paso (la animación prevé con ella el arranque, la frenada y el giro)
  // Phase follows distance travelled: planted feet no longer keep running while stationary.
  if (sp > 0.15) p.phase += dt * sp * stepRateDir(p, sp);   // v49: según la dirección (de frente, atrás, de lado)
  if (p.phaseNudge) { const k = Math.min(1, dt / 0.1), n = p.phaseNudge * k; p.phase += n; p.phaseNudge -= n; if (Math.abs(p.phaseNudge) < 0.01) p.phaseNudge = 0; }   // v48: zancada al toque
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
// Posesión: sólo por un control real del balón (how: 'foot' | 'chest' | 'hands' | 'feet' para el portero con los pies)
function takeBall(p, how = 'foot') {
  const prevLast = ball.last, prevFrom = ball.flightFrom;
  const incoming = Math.hypot(ball.vx,ball.vz), ivx=ball.vx, ivz=ball.vz, aerial=ball.y>0.9;
  if (!touchBall(p)) return false;
  logEvent('control', { who: p.name, team: p.team, how, speed: +Math.hypot(incoming, ball.vy).toFixed(1), y: +ball.y.toFixed(2) });
  if (p.role === 'GK') p.holdBall = how === 'hands';
  // v116: al blocar, el balón llega a las manos en 0,15 s desde donde lo tocó (antes saltaba de golpe hasta 0,8 m)
  if (p.holdBall) p.handOff = { x: ball.x - (p.x + Math.cos(p.face) * 0.32), y: ball.y - 1.12, z: ball.z - (p.z + Math.sin(p.face) * 0.32), t: 0.15 };
  // buen pase: llega al compañero en campo rival tras recorrer distancia
  if (prevLast === p.team && prevFrom && p.role !== 'GK' && Math.abs(p.x - prevFrom.x) > 18 && p.x * dirOf(p.team) > 10) Sound.say('goodpass', 1);
  else if (prevLast !== p.team && p.role !== 'GK' && state === 'play' && Math.random() < 0.5) Sound.say('steal', 1);
  if (prevLast !== p.team) { lastTurnover = clock; if (state === 'play' && p.role !== 'GK') msOf(p).t++; }
  else if (ball.passBy && ball.passBy !== p && ball.passBy.team === p.team && ball.passBy.info) msOf(ball.passBy).pc++;   // v74: antes contaba cualquier balón de un compañero (despejes, rechaces, saques del portero) y salían más pases buenos que pases
  ball.passBy = null;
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
  // v53: CONTROL ORIENTADO. Si al recibir empujas el stick, el primer toque ya lleva el balón hacia ahí (y sales
  // conduciendo); con buen regate el toque es más preciso y corto. Sin stick, control normal (se para el balón).
  // v112: sev = lo justo que ha ido el control (0 limpio .. 1 casi se le escapa; ver ballContacts y technique.js)
  const sev = p.role === 'GK' || techOff('touch') ? 0 : p._touchSev || 0; let oriented = false; p.weakKick = 0;
  if (p.role !== 'GK' && !aerial && state === 'play' && prevLast === p.team && p.team === (ctrl ? ctrl.team : 0) && !autoplay && !p.holdBall) {   // sólo pases de un compañero (no rechaces del rival)
    readIn(); const m = Math.hypot(input.x, input.z);
    if (m > 0.5) { const a = Math.atan2(input.z, input.x) + (sev > 0.2 ? rnd(-1, 1) * sev * 0.45 : 0), dri = st(p, 'dri'); oriented = true;   // v112: un control muy justo sale algo desviado y largo
      p.ballDir = a; p._bdTick = ballTick; p._crTick = ballTick; p.cr = 0.5; p.cw = (1.6 + Math.min(1.6, incoming * 0.08) * (1.2 - dri / 100)) * (1 + (sev > 0.2 ? sev * 0.6 : 0)); p.knockT = 0.25; p.orientT = 0.3;
      p.controlT = Math.min(p.controlT, 0.08); p.touchT = 0.12; p.tapT = 0.22; p.tapSide = Math.sin(a - p.face) > 0 ? -1 : 1; p.tapLong = 0; footToBall(p);
      ball.vx = ball.vz = 0; logEvent('first_touch', { who: p.name, team: p.team, turn: +Math.abs(angleDelta(p.face, a)).toFixed(2) }); }
  }
  if (sev > 0.2 && !oriented) p.controlT = Math.min(0.42, p.controlT + sev * 0.25);   // v112: control justo: tarda algo más en arrancar
  p.recvAssist=0;p.recvCancel=0;p.recvManual=false;p.recvStick=null;
  if(p===ctrl)input.press=false;
  p.think = rnd(0.4, 0.65); p.runTo = null;
  if (p.role !== 'GK') setCtrl(p);
  else { p.hold = 0; if (p.holdBall && state === 'play') setCtrl(p); }   // tu portero: lo manejas tú mientras tiene el balón en las manos
  return true;
}

let simT = 0;                          // tiempo de simulación (avanza también en Entrenamiento, donde el reloj está parado)
// portero con el balón dentro de su área: nadie le hace entrada (antes la IA se la robaba y marcaba a puerta vacía)
const keeperSafe = o => o && o.role === 'GK' && o.x * dirOf(o.team) < -HL + 16.5 && Math.abs(o.z) < 20.16;
const supportPlan = [{ t: 0, map: new Map() }, { t: 0, map: new Map() }];
let supportOn = true;                 // lab.support(false) vuelve al apoyo anterior para comparar

const { ownerAI, keeperAI, fieldAI, planSupport, pickChasers, aiAim } = createPlayerAI({
  HL, HW, GOAL_W, GOAL_H, ball, players, forms, input, slots, supportPlan,
  clamp, rnd, st, spd, dirOf, offLine, segDist, nearestOpp, nearestOf,
  ballLanding, chasePoint, passPoint, throughPoint, bestReceiver, skillWins,
  doShot, doPass, doThrough, passTo, kick, strike, startSkill, startTackle,
  steer, accel, steerReceiver, keeperSafe, logEvent, humanTeam, ctrlOf, flash, penHist,
  get teams() { return teams; },
  get diff() { return diff; },
  get clock() { return clock; },
  get state() { return state; },
  get setPiece() { return setPiece; },
  get tactic() { return tactic; },
  get coachStyles() { if (globalThis.__styleTest) return globalThis.__styleTest; return coachLive ? coaches.map(c => c && (c.tkey || c.style)) : [null, null]; },   // __styleTest: pruebas (estilos forzados)
  shapeSlot: shapeSlotOf,
  get score() { return score; },
  get matchSeconds() { return MATCH_SECONDS; },
  get half() { return half; },
  get simT() { return simT; },
  get supportOn() { return supportOn; },
  get kickoffLock() { return kickoffLock; },
  get curSlot() { return curSlot; },
});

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
    q.strikeFn=null;q.strikeAim=null;q.strikeFacing=null;q.strikeContact=null;q.strikeRecover=0;q.dive = null;q.hJump=null;q.jumpY=0; q.runT = q.runCd = 0; q.recvAssist = 0; q.holdBall = q.holdThrow = false; q.immune = 0; q.sta = 1; q.tackleRead = 0; q.runTo = null; q.cut = q._plan = q.nextTouch = null; }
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
function shootoutTick(dt) {
  if (shootout.wait > 0) { shootout.wait -= dt; for (const p of players) stepPlayer(p, dt); ballPhysics(dt); if (shootout.wait <= 0) nextPen(); return true; }
  if (shootout.live && !setPiece && state === 'play') {      // ya ha chutado
    shootout.t += dt;
    const sp = Math.hypot(ball.vx, ball.vz);
    if (ball.owner || shootout.t > 4 || (shootout.t > 1.2 && sp < 0.4)) { penResult(false); return true; }
  }
  return false;
}
function startVar() {
  state = 'var'; const c = varCase; varT = c.check && !c.asked ? 1.8 : 3.6; hideAppeal();
  flash(c.check && !c.asked ? '📺 VAR · COMPROBANDO EL GOL' : '📺 VAR · REVISANDO POSIBLE FUERA DE JUEGO', varT * 1000 - 200);
  if (!c.check) { varLines[0].position.x = c.ax; varLines[1].position.x = c.dx; for (const m of varLines) m.visible = true; }
  else if (c.line) { varLines[0].position.x = c.line.ax; varLines[1].position.x = c.line.dx; for (const m of varLines) m.visible = true; }   // v102: se ve que estaba en posición correcta
  logEvent('var_check', { team: c.scorer, offside: !c.check });
}
function endVar() {
  const c = varCase; varCase = null; for (const m of varLines) m.visible = false;
  if (!c || c.check) { flash(c && c.asked ? '✓ GOL VÁLIDO · NO HAY FUERA DE JUEGO' : '✓ GOL VÁLIDO', 1500); if (c && c.asked) Sound.say('var_no', 3); if (replay.canStart()) startReplay(); else afterGoal(); return; }
  Sound.say('var_yes', 3);
  score[c.scorer] = Math.max(0, score[c.scorer] - 1); updateScore();
  const g = stats.goals.pop(); if (celebrant && g && g.id != null && celebrant.team === c.scorer) msOf(celebrant).g = Math.max(0, msOf(celebrant).g - 1);
  for (const p of players) p.celebrating = p.celeMate = p.dejected = false;
  logEvent('var_offside', { who: c.who, team: c.scorer, margin: +c.margin.toFixed(2) });
  Sound.whistle(1); state = 'play'; $('goalinfo').classList.remove('on');
  freeKick(1 - c.scorer, c.ax, c.az ?? 0, 'GOL ANULADO · VAR');
}
// ---------- v102: cinemática de falta y protestas ----------
// A veces, tras una falta (siempre con roja; a menudo con amarilla o entrada dura): el que la recibe se queda en el
// suelo, un compañero suyo va a encararse con el infractor, uno del otro equipo se mete a separar, llega el árbitro
// corriendo, habla con ellos y enseña la tarjeta; con roja, el expulsado se va andando cabizbajo. El saque (falta o
// penalti) se prepara al acabar. Tocando la pantalla se salta. No en online, entrenamiento, tutorial ni tanda.
let cine = null, cineN = [0, 0];
const cineOK = () => cineOn && !online && mode !== 'train' && !tut && !shootout && (!navigator.webdriver || globalThis.__cineTest);
function gest(p, g, dur) { if (!p) return; if (p.gesture !== g) p.gestureT = 0; p.gesture = g; p.gestureLeft = dur; }
function foulCine(off, vic, card, info, done, txt, pen) {
  if (!cineOK() || state !== 'play' || !off || !vic) return false;
  const hard = info.kind === 'slide' || (info.speed || 0) > 6 || (info.behind || 0) > 0.5;
  // v115: sólo con tarjeta (antes también en faltas normales y duras: tras cada regate cortado salía la escena)
  const ch = globalThis.__cineTest ? 1 : card === 'red' ? 1 : card ? 0.4 : 0;
  if (card !== 'red' && cineN[half - 1] >= 1) return false;
  if (Math.random() >= ch) return false;
  cineN[half - 1]++;
  const near = (team, not, x, z) => { let b = null, bd = 22; for (const q of teams[team]) { if (q === not || q.role === 'GK' || !q.g.visible) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } return b; };
  const mate = near(vic.team, vic, off.x, off.z), sep = near(off.team, off, off.x, off.z);
  ball.owner = null; ball.vx *= 0.2; ball.vz *= 0.2; ball.vy = 0;
  vic.stun = Math.max(vic.stun, card === 'red' ? 2.6 : 2.2);
  for (const q of players) { q.tackleT = q.slideT = q.pokeT = 0; q.windup = 0; q.strikeT = q.swingK = 0; q.strikeFn = null; }
  cine = { t: 0, T: card === 'red' ? 5.6 : card ? 4.6 : 3.6, off, vic, mate, sep, card, done, txt, cardAt: 2.5, x: (off.x + vic.x) / 2, z: (off.z + vic.z) / 2, shown: false };
  state = 'cine'; shootHeld = false; $('hud').classList.add('cinemode');
  Sound.crowd(0.7, 2.5); if (card || hard) Sound.fx('boo', 2);
  Sound.say('brawl', 2, [card === 'red' ? 'c_red' : card ? 'c_card' : 'c_brawl', null]);
  logEvent('foul_cine', { by: off.name, team: off.team, card: card || null });
  return true;
}
function cineStep(dt) {
  const c = cine; c.t += dt; const { off, vic, mate, sep } = c, t = c.t;
  const reF = (p, q) => { if (p && q) p.face = Math.atan2(q.z - p.z, q.x - p.x); };
  const ref = officials.ref;
  for (const q of players) {
    if (q === mate && t > 0.3) {                       // va a por el infractor
      const dx = off.x - q.x, dz = off.z - q.z, d = Math.hypot(dx, dz) || 1;
      if (d > 0.9) steer(q, off.x - dx / d * 0.8, off.z - dz / d * 0.8, 6.8, dt); else accel(q, 0, 0, dt);
    } else if (q === sep && t > 0.8 && mate) {           // se mete en medio
      const mx = (off.x + mate.x) / 2, mz = (off.z + mate.z) / 2, nx = -(mate.z - off.z), nz = mate.x - off.x, L = Math.hypot(nx, nz) || 1;
      steer(q, mx + nx / L * 0.7, mz + nz / L * 0.7, 5.5, dt);
    } else if (q === off && c.card === 'red' && t > c.cardAt + 1.1) {   // expulsado: se va hacia la banda
      steer(q, q.x * 0.9, (Math.sign(q.z) || 1) * (HW + 3), 1.7, dt);
    } else if (q !== vic && Math.hypot(q.x - c.x, q.z - c.z) < 14 && t > 0.6) {   // los de alrededor se acercan andando
      const dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz) || 1;
      if (d > 4.5) steer(q, c.x - dx / d * 4.2, c.z - dz / d * 4.2, 1.8, dt); else accel(q, 0, 0, dt);
    } else accel(q, 0, 0, dt);
    stepPlayer(q, dt); q.x += q.vx * dt; q.z += q.vz * dt;
  }
  // caras y gestos
  if (mate) {
    const dm = Math.hypot(off.x - mate.x, off.z - mate.z);
    reF(mate, off); if (dm < 1.8) { reF(off, mate); gest(mate, t > 1.5 && t < 1.85 ? 'push' : 'argue', 0.4); }
    if (t > 1.6 && t < 1.7 && !c.pushed && dm < 1.4) { c.pushed = true; off.stun = Math.max(off.stun, 0.24); Sound.fx('thud', 0.6); }
  }
  if (sep && t > 0.8) { if (mate) reF(sep, mate); gest(sep, 'calm', 0.4); }
  if (!(c.card === 'red' && t > c.cardAt + 1.1)) { if (!mate || Math.hypot(off.x - mate.x, off.z - mate.z) >= 1.8) reF(off, ref); gest(off, t > c.cardAt - 0.2 ? 'appeal' : 'no', 0.4); }
  else gest(off, 'sad', 0.4);
  // el árbitro llega corriendo, habla y enseña la tarjeta
  if (ref) {
    const ox = off.x - c.x, oz = off.z - c.z, L = Math.hypot(ox, oz) || 1;
    officials.goTo({ x: off.x + ox / L * 1.3 + (oz / L) * 0.6, z: off.z + oz / L * 1.3 - (ox / L) * 0.6, lx: off.x, lz: off.z });
    const dr = Math.hypot(ref.x - off.x, ref.z - off.z);
    if (dr < 2.4 && !(officials.cardUp)) gest(ref, 'talk', 0.4);
    if (c.card && !c.shown && t >= c.cardAt && (dr < 3 || t > c.cardAt + 0.8)) {
      c.shown = true; officials.card(c.card); flash(c.txt, 1500); Sound.whistle(1);
      if (c.card === 'red') { Sound.fx('boo', 2.5); Sound.crowd(0.75, 2.5); }
    }
  }
  ballPhysics(dt);
  if (t >= c.T) endCine();
}
function endCine() {
  const c = cine; if (!c) return; cine = null; officials.goTo(null);
  for (const q of [c.off, c.mate, c.sep, officials.ref]) if (q) { q.gesture = null; q.gestureLeft = null; }
  if (c.card && !c.shown) officials.card(c.card);
  $('hud').classList.remove('cinemode');
  state = 'play'; c.done(true);
}
// Defensas que levantan el brazo pidiendo fuera de juego cuando un rival sale justo en la línea (sólo gesto)
function appealOff(team) {
  if (online || state !== 'play') return;
  const dfs = teams[team].filter(q => q.role === 'DF' && q !== ctrl && q.g.visible).sort((a, b) => Math.hypot(a.x - ball.x, a.z - ball.z) - Math.hypot(b.x - ball.x, b.z - ball.z));
  for (const q of dfs.slice(0, Math.random() < 0.5 ? 1 : 2)) gest(q, 'offside', 1.1);
}
// Saque de banda o córner: a veces uno del otro equipo protesta (brazos abiertos) o señala que es suya
function restartProtest(team, x, z) {
  if (online || Math.random() > 0.35) return;
  const q = nearestOf(team, x, z); if (q && q !== ctrl && Math.hypot(q.x - x, q.z - z) < 14) gest(q, Math.random() < 0.6 ? 'appeal' : 'point', 1.4);
}

// ---------- v102: botones para pedir (VAR tras un gol rival, falta o penalti tras una entrada dudosa) ----------
let appeal = null, varFoul = null;
const appealOK = () => !online && !autoplay && !idleAI && mode !== 'train' && !tut && !shootout && (!navigator.webdriver || globalThis.__cineTest);
function showAppeal(label, dur, fn, data) {
  appeal = { t: dur, fn, data }; const b = $('appealb'); b.textContent = tr(label); b.classList.remove('hide'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
}
function hideAppeal() { appeal = null; $('appealb').classList.add('hide'); }
function appealTick(dt) { if (appeal && ((appeal.t -= dt) <= 0 || (appeal.fn === askVar ? state !== 'goal' : state !== 'play'))) hideAppeal(); }
// v102: con el balón parado, los cansados apoyan las manos en las rodillas y respiran
function tiredTick(dt) {
  if (online) return;
  for (const p of players) if (!p.gesture && p.role !== 'GK' && p !== ctrl && (!restart || p !== restart.taker) && (p.sta ?? 1) < 0.62 && Math.hypot(p.vx, p.vz) < 0.4 && Math.random() < dt * 0.25) gest(p, 'tired', 2.4);
}
function pressAppeal() { if (!appeal) return; const a = appeal; hideAppeal(); Sound.ui('click'); a.fn(a.data); }
// gol del rival: PEDIR VAR. Si el asistente se comió un fuera de juego (ball.varFlag), el VAR lo anula; si no, lo
// revisa y lo da por bueno enseñando las dos líneas (el goleador y el penúltimo defensor en el último pase)
function askVar(d) {
  if (state !== 'goal') return;
  for (const q of teams[1 - d.scorer]) if (q.role !== 'GK' && Math.hypot(q.x - ball.x, q.z - ball.z) < 25 && Math.random() < 0.6) gest(q, Math.random() < 0.5 ? 'var' : 'offside', 2.4);
  if (ctrl) gest(ctrl, 'var', 2.4);
  Sound.say('var', 3, ['c_var', null]);
  logEvent('var_asked', { team: 1 - d.scorer, flag: !!d.flag });
  if (d.flag) varCase = { ...d.flag, scorer: d.scorer, asked: true };
  else { const sn = d.snap && d.snap.team === d.scorer && d.who && d.snap.pos.get(d.who); varCase = { check: true, asked: true, scorer: d.scorer, line: sn ? { ax: sn[0], dx: d.snap.dx } : null }; }
}
// entrada que se lleva balón y jugador al que manejas: PEDIR FALTA (fuera del área el árbitro hace un gesto de que
// siga) o PEDIR PENALTI (en el área: revisión del VAR; es penalti si la entrada fue por detrás o en plancha a mucha
// velocidad, la misma regla que usa el árbitro para las tarjetas)
function contactAppeal(tackler, victim, kind, r, speed) {
  if (!appealOK() || state !== 'play' || !humanTeam(victim.team) || humanTeam(tackler.team)) {
    if (!online && !humanTeam(victim.team) && Math.random() < 0.4) gest(victim, 'appeal', 1.3);   // la IA también protesta
    return;
  }
  const d = dirOf(victim.team), inArea = victim.x * d > HL - 16.5 && Math.abs(victim.z) < 20.16;
  const foulish = r.behind > 0.5 || (kind === 'slide' && speed > 7);
  const snap = { players: players.map(p => [p, p.x, p.z, p.face]), ball: { x: ball.x, y: ball.y, z: ball.z } };
  showAppeal(inArea ? '✋ PEDIR PENALTI' : '✋ PEDIR FALTA', 2.6, askFoul, { tackler, victim, kind, behind: r.behind, speed, inArea, foulish, snap });
}
function askFoul(a) {
  if (state !== 'play') return;
  gest(a.victim, 'appeal', 1.8); if (ctrl && ctrl !== a.victim) gest(ctrl, 'appeal', 1.8);
  logEvent('foul_asked', { area: a.inArea, foulish: a.foulish });
  if (!a.inArea) { gest(officials.ref, 'point', 1.4); flash('EL ÁRBITRO DICE QUE SIGA', 1300); Sound.say('appeal', 2, ['c_appeal', null]); return; }
  varFoul = { ...a, t: 0 }; state = 'varfoul'; varT = 3.2; shootHeld = false; $('hud').classList.add('cinemode');
  flash('📺 VAR · REVISANDO POSIBLE PENALTI', 3000); Sound.say('var', 3, ['c_var', null]);
  gest(officials.ref, 'talk', 3.2);
}
function varFoulStep(dt) {
  for (const p of players) { accel(p, 0, 0, dt); stepPlayer(p, dt); }
  varT -= dt; if (varT > 0) return;
  const a = varFoul; varFoul = null; $('hud').classList.remove('cinemode');
  if (a.foulish && players.includes(a.tackler) && players.includes(a.victim)) {
    for (const [p, x, z, f] of a.snap.players) if (players.includes(p)) { p.x = x; p.z = z; p.face = f; p.vx = p.vz = 0; }
    ball.x = a.snap.ball.x; ball.z = a.snap.ball.z; ball.y = a.snap.ball.y; ball.vx = ball.vy = ball.vz = 0; ball.owner = null;
    state = 'play'; Sound.say('var_yes', 3);
    foul(a.tackler, a.victim, { kind: a.kind, behind: a.behind, speed: a.speed });
  } else {
    state = 'play'; flash('✗ NO ES PENALTI · SIGUE EL JUEGO', 1500); Sound.say('var_no', 3); Sound.whistle(1);
  }
}

function afterGoal() {
  if (clock >= halfEnd()) (half === 1 ? startHalftime() : endMatch());
  else placeAll(restartAct);
}
function startHalftime() {
  Sound.fx('applause', 3, 1);
  state = 'half'; celebrate = 3; ball.owner = null; shootHeld = false;
  flash('DESCANSO', 2800); Sound.whistle(2); Sound.say('half', 2, ['c_half', null]);
  celebrate = autoplay ? 3 : 5;
  // v101: primero se ve a los jugadores caminar hacia el túnel (plano general) y luego sale el menú del descanso
  htWalk = !online && !autoplay; if (htWalk) { htDelay = 2.8; htWait = true; celebrate = 6; $('hud').classList.add('hide'); } else if (!online) showHT();
}
let htWalk = false, htDelay = 0;
function celebrateAI(dt) {
  for (const p of players) {
    // v82: las celebraciones capturadas (rodillazo, brazos al cielo, salto) se hacen tras una carrera corta, no en el banderín
    if (celebrant && p === celebrant && [1, 4, 6].includes(p.celeType | 0) && celebrate < 2.3) accel(p, 0, 0, dt);
    else if (celebrant && p === celebrant) steer(p, celebrant.x * 0.85, Math.sign(celebrant.z || 1) * (HW - 3), 6, dt);
    else if (celebrant && p.team === celebrant.team && Math.hypot(p.x - celebrant.x, p.z - celebrant.z) < 35) steer(p, celebrant.x, celebrant.z, 5.5, dt);
    else accel(p, 0, 0, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
  }
}
// lo que hace cada persona en cada paso: golpeo de primeras, carga de tiro/pase y armado de la pierna
function humanTick(dt) {
  queueTick();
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
  // v117: una carga es de quien la empezó: si le quitan el balón o cambia el jugador, se acaba (antes seguía cargando con el
  // rival en posesión y, al recuperar el balón, el botón soltaba un tiro a tope que nadie había pedido)
  if (!shootHeld && !passHeld && !longHeld) chargeP = null;
  else if (!chargeP) chargeP = ctrl;
  else if (state === 'play' && (ctrl !== chargeP || (ball.owner && ball.owner !== ctrl))) { shootHeld = passHeld = longHeld = false; shootPow = passPow = 0; chargeP = null; }
  if (shootHeld) { shootPow = Math.min(1, shootPow + dt * 1.25); }
  if (passHeld) { passPow = Math.min(1, passPow + dt * 1.3); }
  // armado visible de la pierna mientras la persona carga el tiro o el pase
  if (ctrl && ctrl.anticipate) { ctrl.windup = ctrl.anticipate; ctrl.anticipate = 0; }   // armando la pierna para el golpeo de primeras
  if (ctrl && ball.owner === ctrl) ctrl.windup = shootHeld ? Math.min(1, 0.35 + shootPow) : passHeld ? Math.min(0.8, 0.3 + passPow * 0.6) : 0;
  // v99: con qué se está armando (el modelo con captura va avanzando el golpeo real mientras se carga, en vez de una pose fija)
  if (ctrl) { const own = ball.owner === ctrl && !ctrl.holdBall && !ctrl.holdThrow; ctrl.windKind = own && shootHeld ? 'shot' : own && passHeld ? 'pass' : null; ctrl.windC = shootHeld ? shootPow : passHeld ? passPow : 0;
    // v117: el pie se elige al empezar a cargar y ya no cambia (antes se armaba una pierna y al soltar podía golpear con la otra)
    if (!ctrl.windKind) ctrl.windFoot = null; else if (ctrl.windFoot == null) { setFoot(ctrl, -Math.sin(ctrl.face) * (ball.x - ctrl.x) + Math.cos(ctrl.face) * (ball.z - ctrl.z), nearestOpp(ctrl)[1] < 2.2 || Math.hypot(ctrl.vx, ctrl.vz) > 6.5); ctrl.windFoot = ctrl.kickingFoot; } }
}
function update(dt) {
  tutTick(dt); appealTick(dt);
  if (mode === 'train' && train && trainTick(dt)) return;
  if (state === 'intro') {
    introT -= dt; const e = INTRO_T - introT;
    if (!onlineGuest()) presentStep(teams, e, dt, introSpot, stepRate);
    // v104: chispas a los dos lados de la boca del túnel cuando salen los equipos (y otra tanda al formar)
    if (!onlineGuest() && mode !== 'train') for (const k of [0.4, 2.2, 4.6]) if (e >= k && e - dt < k) { show.fountain(-3.5, -36.4, 1.5); show.fountain(3.5, -36.4, 1.5); }
    const ph = $('inphase'); if (ph) { const n = introPhase(e); if (ph.dataset.src !== n) { ph.dataset.src = n; ph.textContent = n; } }
    { const on = e > 6.4 && e < 10.4; for (const t of [0, 1]) { const el = $('inlu' + t); if (el && el.classList.contains('on') !== on) el.classList.toggle('on', on); } }   // v101: alineaciones   // v89: compara con el original (el inglés lo cambia en pantalla)
    if (introT <= 0) endIntro(); return;
  }
  if (state === 'trophy') {   // v54: el capitán levanta la Copa de Europa
    trophyE += dt; for (const q of players) stepPlayer(q, dt);
    if (trophyE > 3.2 && trophyE - dt <= 3.2) { show.confetti(0, 0, 11); Sound.roar(); crowdJump = 4; for (let i = 0; i < 8; i++) setTimeout(() => show.rocket((i - 3.5) * 12, (i % 2 ? 1 : -1) * 46), i * 220); }
    if (trophyE > 6.5 && trophyE - dt <= 6.5) for (let i = 0; i < 6; i++) setTimeout(() => show.rocket((i - 2.5) * 15, (i % 2 ? -1 : 1) * 46), i * 300);
    if (trophyE >= TROPHY_T) endTrophy();
    return;
  }
  if (state === 'final') {   // v101: reacciones al pitido final
    ftT += dt;
    for (const q of players) {
      if (ftWin < 0 && q.g.visible) { const tx0 = clamp(q.x * 0.35, -12, 12), tz0 = clamp(q.z * 0.35, -9, 9), d = Math.hypot(tx0 - q.x, tz0 - q.z); if (d > 1.5 && q !== ftFocus) steer(q, tx0, tz0, 1.6, dt); else accel(q, 0, 0, dt); }   // empate: se juntan andando para darse la mano
      else accel(q, 0, 0, dt);
      stepPlayer(q, dt); q.x += q.vx * dt; q.z += q.vz * dt;
    }
    if (ftFocus) { ftFocus.vx = ftFocus.vz = 0; const c = camera.position; ftFocus.face = Math.atan2(c.z - ftFocus.z, c.x - ftFocus.x); }
    // v104: fiesta del que gana: confeti encima de los suyos y fuegos artificiales desde las gradas en dos tandas
    if (ftWin >= 0 && !onlineGuest()) {
      if (ftT >= 0.5 && ftT - dt < 0.5) { const f = ftFocus || { x: 0, z: 0 }; show.confetti(f.x, f.z, 9, 2.5); show.fountain(f.x - 4, f.z + 2, 1.8); show.fountain(f.x + 4, f.z + 2, 1.8); Sound.roar(); for (let i = 0; i < 8; i++) setTimeout(() => { if (state === 'final') show.rocket((i - 3.5) * 13, (i % 2 ? 1 : -1) * 46); }, i * 230); }
      if (ftT >= 2.4 && ftT - dt < 2.4) for (let i = 0; i < 6; i++) setTimeout(() => { if (state === 'final') show.rocket((i - 2.5) * 17, (i % 2 ? -1 : 1) * 46); }, i * 280);
    }
    ballPhysics(dt);
    if (ftT >= FT_T) endFinal();
    return;
  }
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
    if (htWalk && htDelay > 0) { htDelay -= dt; if (htDelay <= 0) showHT(); }
    for (const p of players) {
      if (htWalk && p.g.visible) steer(p, clamp(p.x * 0.55, -9, 9) + (p.team ? 1.2 : -1.2), -HW - 1.5, 2.1 + ((p.num || 0) % 4) * 0.12, dt);   // v101: andando hacia el túnel, cada uno a su ritmo
      else accel(p, 0, 0, dt);
      p.x += p.vx * dt; p.z += p.vz * dt;
    }
    if (celebrate <= 0 && !htWait) {
      if (htWalk) $('hud').classList.remove('hide'); htWalk = false;
      $('subm').classList.add('hide');
      for (const p of roster) p.sta = Math.min(1, p.sta + 0.2);       // recuperan en el descanso
      if (!online) aiSubs(1);
      $('htm').classList.add('hide'); addShown = false;
      half = 2; clock = MATCH_SECONDS/2; flip = -1; setHomes(); placeAll(1); flash('2ª PARTE', 1400); Sound.whistle(1); Sound.say('second', 2, matchScene.weather === 'lluvia' && mode !== 'quick' ? ['k_rain', null] : null);
    }
    return;
  }
  if (state === 'goal') {
    for (const p of players) p.gkReady=false;
    for (const p of players) stepPlayer(p,dt);
    celebrate -= dt; celebrateAI(dt); ballPhysics(dt);
    if (celebrate <= 0 && appeal && appeal.fn === askVar) celebrate = 0.05;   // v102: espera a que decidas si pides el VAR
    if (celebrate <= 0) { if (varCase) startVar(); else if (replay.canStart()) startReplay(); else afterGoal(); }
    return;
  }
  if (state === 'water') { waterT -= dt; waterStep(teams, WATER_T - waterT); if (waterT <= 0) endWater(); return; }
  if (state === 'cine') { cineStep(dt); return; }
  if (state === 'varfoul') { varFoulStep(dt); return; }
  if (state === 'var') {
    for (const p of players) { p.gkReady = false; stepPlayer(p, dt); }
    celebrateAI(dt); ballPhysics(dt); varT -= dt;
    if (varCase && !varCase.check && !varCase.told && varT < 1.3) { varCase.told = true; flash('🚩 FUERA DE JUEGO · ' + Math.max(1, Math.round(varCase.margin * 100)) + ' cm', 1200); }
    if (varT <= 0) endVar();
    return;
  }
  if (state === 'replay') { stepReplay(dt); return; }
  if (state !== 'play' && state !== 'freeze') return;
  if (shootout && shootoutTick(dt)) return;
  if (hurtQ.length) hurtTick(dt);   // v55: cambio obligado del lesionado (también con el juego parado)
  if (ball.fkWall && !ball.fkWall.how) {   // v56: el balón llega a la altura de la barrera
    const W = ball.fkWall, dw = Math.hypot(W.x - W.from.x, W.z - W.from.z), db = Math.hypot(ball.x - W.from.x, ball.z - W.from.z);
    if (db >= dw) W.how = ball.y < 0.9 && W.jumped ? 'under' : ball.y > 1.9 ? 'over' : 'around';
  }
  for (const p of players) stepPlayer(p, dt);
  readIn();
  if (state === 'freeze' && restart && !waterDone[half - 1] && waterOn()) {
    const f = (clock - (half === 1 ? 0 : MATCH_SECONDS / 2)) / (MATCH_SECONDS / 2);
    if (f > 0.55 && f < 0.9) { startWater(); return; }
  }
  if (state === 'freeze' && restart) { tiredTick(dt); withSlot(slotOf({ team: restart.team }), () => updateRestart(dt)); return; }
  if (state === 'freeze') { freeze -= dt; if (freeze <= 0) state = 'play'; }
  else if (mode !== 'train' && !shootout && !tut) clock += dt;   // en el tutorial el reloj no corre
  if (state === 'play') {   // v94: dominio: quién tiene el balón y lo cerca que está de la portería rival (media de ~15 s)
    const o = ball.owner, s = o ? (o.team === 0 ? 1 : -1) : 0, w = o ? 0.25 + 0.75 * clamp((ball.x * dirOf(o.team) + 12) / 52, 0, 1) : 0;
    momentum += (s * w - momentum) * Math.min(1, dt / 15);
  }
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
  pickHelper(dt);
  switchLock -= dt;
  const ch0 = pickChasers(0), ch1 = pickChasers(1);
  ch0.plan = planSupport(0, dt); ch1.plan = planSupport(1, dt);
  for (const p of players) {
    // v64: salto al cabecear. Si un balón alto va a pasarle por encima de la cabeza en ~0,3 s, se impulsa antes de que
    // llegue (pico del salto justo al contacto); el contacto ya sube con el salto (jumpY). Antes cabeceaba con los pies en el suelo.
    p.headCd = (p.headCd || 0) - dt;
    if (!p.hJump && p.wallJumpT == null && p.role !== 'GK' && state === 'play' && !ball.owner && ball.y > 1.6 && p.stun <= 0 && !(p.tackleT > 0) && !(p.slideT > 0) && !(p.headCd > 0)) {
      const t = 0.28, bx = ball.x + ball.vx * t, bz = ball.z + ball.vz * t, by = ball.y + ball.vy * t - 4.9 * t * t;
      if (by > 1.7 && by < 2.85 && Math.hypot(bx - p.x - p.vx * t, bz - p.z - p.vz * t) < 1.3) { p.hJump = { t: 0, peak: clamp(by - 1.6, 0.1, 0.62) }; p.headCd = 1.2; }
    }
    if (p.hJump) { p.hJump.t += dt; const u = p.hJump.t / 0.62; p.jumpY = u < 1 ? p.hJump.peak * Math.sin(Math.PI * u) : 0; if (u >= 1) p.hJump = null; }
    if (p.wallJumpT != null) { p.wallJumpT += dt; const u = p.wallJumpT / 0.62; p.jumpY = u > 0 && u < 1 ? 0.48 * Math.sin(Math.PI * u) : 0; if (u >= 1) p.wallJumpT = null; }
    p.stun -= dt; p.tackleT -= dt; p.recoverT = (p.recoverT || 0) - dt; p.immune -= dt; p.skillCd -= dt; p.runCd = (p.runCd || 0) - dt; p.runT = (p.runT || 0) - dt;
    if (p.tackleT > 0) p.tackleEl = (p.tackleEl || 0) + dt;
    // Resistencia: baja al correr/esprintar (menos con buen FIS) y se recupera al trotar
    if (state === 'play') {
      const v = Math.hypot(p.vx, p.vz), k = 1.3 - st(p, 'sta') / 150;
      const dr = v > 7 ? 0.016 * k : v > 4 ? 0.0055 * k : v > 1.5 ? 0.0015 * k : -0.004;
      p.sta = clamp(p.sta - dr * dt, 0.12, 1);
    }
    if (strikeTick(p, dt)) continue;
    if(p.strikeRecover>0){p.strikeRecover=Math.max(0,p.strikeRecover-dt);if(p!==ctrl||idleAI){accel(p,0,0,dt);continue;}}   // v57: el tuyo sigue corriendo tras el pase
    if (p.stun > 0) { accel(p, 0, 0, dt * 0.5); }
    else if (p.tackleT > 0) tackleMove(p, dt);
    else if (p.skillT > 0.12 && p.skillV && (ball.owner === p || ['knock', 'rainbow', 'nutmeg'].includes(p.skillType))) { const k = Math.min(1, dt * 14), KF = SKILL_KF[p.skillType], m = KF ? skillKey(KF.prof, 1 - p.skillT / (p.skillDur || 0.5))[0] : 1; p.vx += (p.skillV.x * m - p.vx) * k; p.vz += (p.skillV.z * m - p.vz) * k; }   // v53: perfil del regate (amago quieto, salida rápida)
    else if (onlineHost() && p.team === 1 && slots[1] && p === slots[1].ctrl) withSlot(1, () => controlUser(p, dt));
    else if (p === ctrl && !idleAI) controlUser(p, dt);
    else if (p.role === 'GK') keeperAI(p, dt);
    else if (ball.owner === p) ownerAI(p, dt);
    else if (state === 'freeze') accel(p, 0, 0, dt);
    else if (p === helpP) helpPress(p, ball.owner, dt);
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
    if (d > 0 && d < 0.75) {
      if (athOff('bump')) { const push = (0.75 - d) / 2; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; continue; }
      bodyBump(a, b, dx / d, dz / d, d);
    }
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
  // v102: de vez en cuando, en una fase tranquila, el narrador le pregunta al analista y este da su opinión del partido
  askT -= talkT;
  if (askT <= 0 && (key === 'filler' || key === 'build' || key === 'mid' || key === 'draw0')) {
    askT = rnd(28, 45); const dg = Math.abs(score[0] - score[1]);
    const op = frac > 0.8 ? 'c_late' : dg >= 1 ? 'c_view_lead' : score[0] + score[1] === 0 && frac > 0.3 ? 'c_view_00' : Math.random() < 0.5 ? 'c_view_even' : 'c_tactic';
    if (Sound.say('ask', 1, [op, null])) return;
  }
  const then = key === 'counter' && Math.random() < 0.3 ? ['c_counter', null] : key === 'late' && Math.random() < 0.3 ? ['c_late', null] : null;
  Sound.say(key, 1, then);
}
let askT = 20;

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
  // v58: cerca del balón no se queda atrás: iguala la carrera del rival (+0,8 m/s). Antes, a menos de 1,3 m iba a
  // 3,5 m/s y el rival conducía 25 m con tu jugador pegado a la espalda sin poder meter el pie.
  const ov=Math.hypot(o.vx,o.vz),speed=Math.min(7.4,Math.max(bd>2.2?7.4:bd>1.3?5:3.5,ov+.8))*spd(p);
  const angle=Math.atan2(ball.z-p.z,ball.x-p.x);
  const probe={x:p.x,z:p.z,face:angle};
  const contact=tackleContact({kind:'poke',foot:footPoint(probe,'poke',.2),tackler:probe,ball,victim:o,strict:true});
  p.pressRead=contact.hit==='ball'&&(o.immune||0)<=0?(p.pressRead||0)+dt:0;
  if(p.pressRead>=.19 && p.recoverT<=0 && p.stun<=0 && (p.pressCooldown||0)<=0) {
    p.face=angle;
    if(startTackle(p,'poke')) {p.pressRead=0;p.pressCooldown=.6;return;}
  }
  const dx=target.x-p.x,dz=target.z-p.z,L=Math.hypot(dx,dz),v=speed*Math.min(1,L/.8);
  userAccel(p,L>.1?dx/L*v:0,L>.1?dz/L*v:0,dt);   // v58: el que manejas presiona con el mismo manejo rápido que con balón
}
// v102: defensa a dos (como la presión del compañero de FIFA): con PRESIÓN o CONTENER mantenidos más de 0,3 s, el
// compañero más cercano al rival con balón sale a cerrarle por el otro lado (el que tú no tapas) y mete el pie cuando lo
// tiene a tiro con el camino limpio, con las mismas reglas de contacto que el resto. Se suelta al dejar el botón.
let helpP = null, helpHold = 0;
function pickHelper(dt) {
  const o = ball.owner, on = state === 'play' && !autoplay && !idleAI && !onlineGuest() && ctrl && o && o.team !== ctrl.team && !o.holdBall && (input.press || input.jockey);
  helpHold = on ? helpHold + dt : 0;
  if (!on || helpHold < 0.3) { helpP = null; return; }
  if (helpP && (helpP.team !== ctrl.team || helpP === ctrl || Math.hypot(helpP.x - o.x, helpP.z - o.z) > 24)) helpP = null;
  if (!helpP) {
    let bd = 20; for (const q of teams[ctrl.team]) { if (q === ctrl || q.role === 'GK' || !q.g.visible || q.stun > 0) continue; const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; helpP = q; } }
    if (helpP && Math.random() < 0.5) Sound.say('double', 1, Math.random() < 0.5 ? ['c_double', null] : null);
  }
}
function helpPress(p, o, dt) {
  if (!o || o.team === p.team) { fieldAI(p, dt, p.team === 0 ? pickChasers(0) : pickChasers(1)); return; }
  // cierra el lado libre: el opuesto a tu jugador respecto al rival, algo hacia la portería que defiende
  const d = dirOf(p.team), cx = ctrl ? ctrl.x - o.x : -d, cz = ctrl ? ctrl.z - o.z : 0, L = Math.hypot(cx, cz) || 1;
  let tx = o.x - cx / L * 1.4 - d * 0.6, tz = o.z - cz / L * 1.4;
  const dd = Math.hypot(tx - p.x, tz - p.z), ov = Math.hypot(o.vx, o.vz);
  steer(p, tx + o.vx * 0.25, tz + o.vz * 0.25, Math.min(7.6, Math.max(dd > 3 ? 7.6 : 4.5, ov + 0.6)) * spd(p), dt);
  p.jockeyD = Math.hypot(o.x - p.x, o.z - p.z);
  if (p.jockeyD < 1.6 && p.recoverT <= 0 && p.stun <= 0 && (p.pressCooldown || 0) <= 0 && (o.immune || 0) <= 0) {
    const angle = Math.atan2(ball.z - p.z, ball.x - p.x), probe = { x: p.x, z: p.z, face: angle };
    const c = tackleContact({ kind: 'poke', foot: footPoint(probe, 'poke', 0.2), tackler: probe, ball, victim: o, strict: true });
    p.helpRead = c.hit === 'ball' ? (p.helpRead || 0) + dt : 0;
    if (p.helpRead > 0.28) { p.face = angle; if (startTackle(p, 'poke')) { p.helpRead = 0; p.pressCooldown = 0.9; } }
  }
}
// v75: CONTENER con el stick suelto: tu jugador se coloca solo entre el rival y tu portería, a unos 2 m, y le acompaña
// a su ritmo mirándole (sin entrar: para robar, ENTRADA). Antes CONTENER sólo frenaba y, sin stick, se quedaba quieto.
function containUser(p, o, dt) {
  if (o.holdBall || o.holdThrow) { pressureUser(p, o, dt); return; }   // portero con el balón en las manos: se aparta igual que con PRESIÓN
  const d = dirOf(p.team), lx = o.x + o.vx * 0.2, lz = o.z + o.vz * 0.2;
  let ux = -d * HL - lx, uz = -lz; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
  const gap = clamp(ul * 0.06, 1.3, 2.2);                         // más pegado cuanto más cerca de tu portería
  const tx = lx + ux * gap, tz = lz + uz * gap, dx = tx - p.x, dz = tz - p.z, L = Math.hypot(dx, dz);
  const ov = Math.hypot(o.vx, o.vz), v = Math.min(6.6, Math.max(L > 3 ? 6.6 : 3.8, ov + 0.4)) * spd(p) * Math.min(1, L / 0.6);
  userAccel(p, L > 0.1 ? dx / L * v : 0, L > 0.1 ? dz / L * v : 0, dt);
}
function controlUser(p, dt) {
  if (p.role === 'GK' && ball.owner === p && p.holdBall && state === 'play' && (p.hold += dt) > 6) { p.hold = 1.5; keeperAI(p, dt); return; }   // 6 s: saca solo
  if (state === 'freeze' && ball.owner === p) { accel(p, 0, 0, dt); if (p.holdThrow) { if (Math.hypot(input.x, input.z) > 0.2) p.face = Math.atan2(input.z, input.x); return; } if (Math.hypot(input.x, input.z) > 0.2) p.face = Math.atan2(input.z, input.x); return; }
  const m=Math.hypot(input.x,input.z),o=ball.owner;
  if(input.press && o && o.team!==p.team) {pressureUser(p,o,dt);return;}
  if(input.jockey && m<.1 && o && o.team!==p.team) {containUser(p,o,dt);return;}   // v75: CONTENER sin stick: se coloca solo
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
    else userAccel(p,0,0,dt);
    return;
  }
  const has = o === p;
  // v94: proteger el balón (como L2 en FIFA): con el balón, el stick suelto y un rival encima, tu jugador se pone de
  // espaldas a él y tapa el balón con el cuerpo (el balón queda en el pie de fuera). Moviendo el stick sale.
  if (has && !p.holdBall && !p.holdThrow && Math.hypot(input.x, input.z) < 0.15 && !(p.strikeT > 0) && !(p.skillT > 0) && state === 'play' && inReach(p)) {
    const [no, nd] = nearestOpp(p);
    if (no && nd < 2.0) { p.shield = 0.12; const want = Math.atan2(p.z - no.z, p.x - no.x), dl = Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face));
      p.face += dl * (1 - Math.exp(-dt * 9)); userAccel(p, 0, 0, dt); return; }
  }
  if (has && p.holdBall) { p.face += clamp(angleDelta(p.face, Math.atan2(input.z, input.x)), -12 * dt, 12 * dt); accel(p, input.x * 4.2, input.z * 4.2, dt); return; }   // v117: se gira con el balón en las manos (antes el balón saltaba hasta 0,6 m de un lado a otro)
  const sp = ((has ? 5.9 : 6.5) + (input.sprint && p.sta > 0.18 ? (has ? 1.9 : 2.0) * (0.6 + 0.4 * p.sta) : 0)) * spd(p);
  let pace = !has && input.jockey ? Math.min(3.8,sp) : sp;
  // v99: al cargar el tiro frena para apoyar el pie (como en FIFA): sin esto la carrera seguía a 6 m/s y el gesto patinaba
  if (has && p.windKind === 'shot') pace = Math.min(pace, sp + (3.4 - sp) * Math.min(1, (p.windC || 0) * 1.6));
  else if (has && p.windKind === 'pass') pace = Math.min(pace, sp + (4.6 - sp) * Math.min(1, (p.windC || 0) * 1.6));
  userAccel(p, input.x * pace, input.z * pace, dt);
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
    // v114: el buen regateador con el balón pegado lo aparta cuando el pie del rival llega (antes daba igual su regate)
    if (r.hit === 'ball' && o && !(o.stun > 0) && !techOff('evade') && Math.random() < evadeChance({ dri: st(o, 'dri'), def: st(p, 'def'), speed: Math.hypot(o.vx, o.vz), gap: (o.cr ?? CARRY_MIN) - CARRY_MIN - 0.2, kind })) {
      p.tackleDone = true; p.recoverT = kind === 'slide' ? 0.5 : 0.3;
      o.cr = CARRY_MIN; o.cw = 0; o.immune = Math.max(o.immune || 0, 0.25); o.soleT = 0.3; o.tapT = 0.22; o.carryT = 0.3;
      o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; o.vx *= 0.8; o.vz *= 0.8;
      logEvent('tackle_evade', { by: o.name, team: o.team, vs: p.name, kind, dri: st(o, 'dri'), def: st(p, 'def') });
      continue;
    }
    if (r.hit === 'ball') {
      p.tackleDone = true;
      if (!touchBall(p)) return;
      if (o) { ball.owner = null; o.touchT = 0; o.stun = Math.max(o.stun, 0.22); o.skillT = 0; o.skillV = null; }   // v115: le quitan el balón: se corta el regate (antes seguía el gesto mezclado con el tropiezo y parecía caerse)
      const v = kind === 'slide' ? 5 + st(p, 'def') * 0.01 : 2.4 + st(p, 'def') * 0.012;
      // v115: el balón sale desde donde está (antes saltaba de golpe al pie del defensor: hasta 30 cm en un fotograma)
      ball.x += (foot.x - ball.x) * 0.25; ball.z += (foot.z - ball.z) * 0.25; ball.y = R;
      // la plancha despeja hacia delante; el tackle de pie engancha el balón y lo trae hacia el propio defensor
      let dirx = Math.cos(p.face), dirz = Math.sin(p.face);
      if (kind === 'poke') { const bx = p.x - foot.x, bz = p.z - foot.z, L = Math.hypot(bx, bz) || 1; dirx = bx / L; dirz = bz / L; }
      ball.vx = dirx * v + (o ? o.vx * 0.2 : 0); ball.vz = dirz * v + (o ? o.vz * 0.2 : 0); ball.vy = 0.3;
      ball.noPick = o; ball.noPickT = kind === 'poke' ? 0.5 : 0.3; ball.target = null; ball.shot = false;
      // a quien le roban queda desequilibrado un momento: antes podía meter el pie al instante y recuperarla en el mismo
      // segundo (visto en la transición: robo, contrarrobo y robo sin que nadie pudiera salir)
      // v115: sin stun > 0,25 (eso pone la animación de golpe en el pecho y parecía caerse sentado por un toque al balón)
      if (o) { o.recoverT = Math.max(o.recoverT || 0, 0.6); o.balanceT = Math.max(o.balanceT || 0, 0.4); }
      logEvent('steal', { by: p.name, team: p.team, kind, victim: o ? o.name : null, footD: +r.dBall.toFixed(2), contact: 'ball', ballD: +Math.hypot(p.x - ball.x, p.z - ball.z).toFixed(2) });
      Sound.kick(0.35); if (p === ctrl || Math.random() < 0.4) Sound.say('tackle', 1);
      if (p.role === 'GK' && Math.hypot(ball.x - p.x, ball.z - p.z) < 1.6) { ball.vx *= 0.2; ball.vz *= 0.2; }
      if (o && r.body) contactAppeal(p, o, kind, r, p.tackleSpeed || Math.hypot(p.vx, p.vz));   // v102: se llevó balón y jugador
    } else if (r.hit === 'player' && victim) {
      p.tackleDone = true;
      foul(p, victim, { kind, behind: r.behind, speed: p.tackleSpeed || Math.hypot(p.vx, p.vz) });
      return;
    }
  }
}

// Balón conducido recién tocado: patina y frena más que uno que rueda limpio (toque con efecto, césped).
const DRIB_DECEL = 5;
// v48: el toque de conducción se ve con el pie: lleva la zancada al pie que está pasando (0,9 rad antes de π/2 izquierdo / 3π/2
// derecho; ver phaseOff en skinned.js) en 0,1 s. Sólo la animación: el momento físico del toque no cambia.
function footToBall(p, ahead = 0) {
  const T = Math.PI * 2, ph = (((p.phase || 0) + ahead) % T + T) % T;
  let best = 0, bd = 9; for (const tgt0 of [Math.PI / 2, Math.PI * 1.5]) { const tgt = tgt0 - 0.9; let d = tgt - ph; d -= Math.round(d / T) * T; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = tgt0; } }
  p.phaseNudge = bd; p.kickingFoot = p.touchFoot = best < Math.PI ? 0 : 1;
}
// v113: CHOQUE DE CUERPOS. Antes dos jugadores que se pisaban sólo se separaban a partes iguales (atravesándose sin
// perder velocidad). Ahora el más pesado (complexión y altura) se mueve menos, los dos pierden la velocidad con que se
// acercaban (casi sin rebote) y, entre rivales, el que recibe un golpe fuerte se desequilibra o se tambalea.
function bodyBump(a, b, nx, nz, d) {
  const ma = massOf(a.info), mb = massOf(b.info), push = 0.75 - d;
  a.x -= nx * push * mb / (ma + mb); a.z -= nz * push * mb / (ma + mb); b.x += nx * push * ma / (ma + mb); b.z += nz * push * ma / (ma + mb);
  const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;       // > 0: se acercan
  if (vn <= 0.3) return;
  const { da, db } = bumpImpulse(ma, mb, vn);
  a.vx -= nx * da; a.vz -= nz * da; b.vx += nx * db; b.vz += nz * db;
  if (a.team === b.team || state !== 'play') return;
  for (const [q, dv, by] of [[a, da, b], [b, db, a]]) {
    const ef = bumpEffect(dv);
    if (ef === 'none' || q.role === 'GK' || q.stun > 0 || q.slideT > 0 || q.diveT > 0 || q.staggerT > 0) continue;
    if (ef === 'stagger' && ball.owner !== q) { q.staggerT = 0.4; q.balanceT = Math.max(q.balanceT || 0, 0.6); q.vx *= 0.6; q.vz *= 0.6; }   // se tambalea (Hit_Chest en skinned.js)
    else q.balanceT = Math.max(q.balanceT || 0, ef === 'stagger' ? 0.5 : 0.3);
    logEvent('bump', { who: q.name, team: q.team, by: by.name, dv: +dv.toFixed(1), ef, owner: ball.owner === q ? 1 : 0 });
    if (q === ctrl) buzz(ef === 'stagger' ? 30 : 15);
  }
}
// v53: fuerza en el choque: complexión y altura (aspecto) más defensa y resistencia
const strengthOf = p => { const I = p.info || {}; return (I.build || 1) * 55 * (I.height || 1) + st(p, 'def') * 0.25 + st(p, 'sta') * 0.15; };
function loseTo(o, q, speed, kind) {
  const L = Math.hypot(ball.x - o.x, ball.z - o.z) || 1, ux = (q.x - o.x), uz = (q.z - o.z), M = Math.hypot(ux, uz) || 1;
  ball.owner = null; ball.noPick = o; ball.noPickT = 0.35; ball.target = null; ball.last = q.team; ball.lastTouch = q;
  ball.vx = ux / M * 1.2 + q.vx * 0.6 + (ball.x - o.x) / L * 0.5; ball.vz = uz / M * 1.2 + q.vz * 0.6 + (ball.z - o.z) / L * 0.5; ball.vy = 0.25;
  o.cw = 0; o.duelT = 0; o.recoverT = Math.max(o.recoverT || 0, 0.6); o.skillT = 0; o.skillV = null;
  logEvent('steal', { by: q.name, team: q.team, kind, victim: o.name, contact: kind === 'block' ? 'legs' : 'shoulder' });
  if (o === ctrl) buzz(35); Sound.fx('thud', 0.4);
}
const CARRY_MIN = 0.36;   // balón pegado al pie (evadeChance mide el hueco desde aquí)
// v97: toque animado con el pie de verdad (IK en js/skinned.js): dura TAP_DUR y el contacto cae TAP_LEAD después de empezar
const TAP_DUR = 0.22, TAP_LEAD = 0.11;   // el pico de la pierna (sin(π·t)) cae justo a la mitad: en el contacto
// v117: CONDUCCIÓN POR TOQUES (constantes y cuentas en engine.js, DRIB). Para la animación, mientras conduce:
//  p.nextTouch = segundos hasta el próximo contacto previsto (null si no se sabe: va a por el balón o está parado)
//  p.touchFoot = pie del próximo toque (0 izquierdo, 1 derecho) · p.touchKind = 'inside' | 'outside' | 'laces' | 'sole'
//  p.touchN = cuántos toques lleva (cambia justo en el contacto) · p.carryLevel = 'fino' | 'normal' | 'carrera' | 'esprint'
function touchBallTo(o, o2) {   // un toque: manda el balón a donde estará el pie dentro de o2.T segundos
  const { contact, wx, wz, dir = null, err = 0, stop = false, peak = 0 } = o2;
  const w = Math.hypot(wx, wz), side = (o.touchFoot === 0 ? -1 : 1) * 0.08;   // un poco hacia el lado del pie que lo lleva
  let T = o2.T, v = 0;
  for (let i = 0; i < 6; i++) {
    let q;
    if (o.skillT > 0.12 && o.skillV) { const V = o.skillV; q = { x: o.x + V.x * T - (V.x - o.vx) / 14, z: o.z + V.z * T - (V.z - o.vz) / 14, vx: V.x, vz: V.z }; }
    else q = predictMove(o, wx, wz, T, true);
    const qs = Math.hypot(q.vx, q.vz), hd = dir != null ? dir : qs > 0.8 && w > 0.5 && !stop ? Math.atan2(q.vz, q.vx) : w > 0.5 ? Math.atan2(wz, wx) : o.face;
    const dx = q.x + Math.cos(hd) * contact - Math.sin(hd) * side - ball.x, dz = q.z + Math.sin(hd) * contact + Math.cos(hd) * side - ball.z;
    const L = Math.hypot(dx, dz) || 1e-6, a = Math.atan2(dz, dx) + err;
    // al parar: que llegue y se quede (sin plazo); si no, que llegue justo a tiempo
    v = stop ? Math.sqrt(2 * carryDrag(1) * L) : Math.min(touchSpeed(L, T) * (1 + err * 0.5), 14);
    ball.vx = Math.cos(a) * v; ball.vz = Math.sin(a) * v;
    // con un rival cerca, un toque que arranca o gira no se va más lejos que los demás: se da más corto y se repite antes
    if (!peak || stop || T <= DRIB.close[1] || o.skillT > 0.12 || carryPeak(o, ball, wx, wz, T) <= peak) break;
    T = Math.max(DRIB.close[1], T * 0.8);
  }
  o._plan = { t: T, dir: w > 0.5 ? Math.atan2(wz, wx) : null, w }; o._ct = contact; o._since = 0; o._reach = 0;
  o.nextTouch = stop ? null : T; o.touchN = (o.touchN || 0) + 1; o.dribTouches = (o.dribTouches || 0) + 1; o.touchT = DRIB.minGap;
  return v;
}
function tapStart(o, lead, turn, stop, long) {   // el pie sale hacia el balón: el contacto llega dentro de `lead` s
  const sp = Math.hypot(o.vx, o.vz); footToBall(o, sp > 0.15 ? sp * stepRateDir(o, sp) * lead : 0);
  const lat = -Math.sin(o.face) * (ball.x - o.x) + Math.cos(o.face) * (ball.z - o.z);
  if (Math.abs(lat) > 0.22 && Math.abs(turn) < 2.2) { const f = lat < 0 ? 0 : 1; if (f !== o.touchFoot) { o.touchFoot = o.kickingFoot = f; o.phaseNudge = 0; } }   // muy a un lado: con el pie de ese lado
  o.touchKind = touchKindOf(turn, o.touchFoot, stop);
  o.tapT = TAP_DUR - (TAP_LEAD - lead); o.tapSide = o.touchFoot === 0 ? -1 : 1; o.tapLong = long ? 1 : 0; o.tapN = (o.tapN || 0) + 1;
}
function carryBall(o, dt, speed, dx, dz, distance) {
  let near = 99; for (const q of teams[1 - o.team]) { const dq = Math.hypot(q.x - o.x, q.z - o.z); if (dq < near) near = dq; }
  const CM = CARRY_MIN, wants = o._wantTick >= ballTick - 2, wx = wants ? o._wvx || 0 : 0, wz = wants ? o._wvz || 0 : 0, w = Math.hypot(wx, wz);
  const tech = techniqueOf(st(o, 'dri')), pressure = clamp((3.5 - near) / 2.5, 0, 1);
  if (o._crTick !== ballTick - 1) { o._plan = null; o._reach = 0; o._since = 9; o.touchKind = null; }   // empieza a conducir
  o._crTick = ballTick; o._since = (o._since || 0) + dt;
  if (o.knockT > 0) o.knockT -= dt; if (o.orientT > 0) o.orientT -= dt;
  const level = o.carryLevel = carryLevel(speed, w, near), contact = contactAt(level, speed), reach = DRIB.stretch[0] + DRIB.stretch[1] * speed;
  const head = speed > 0.8 ? Math.atan2(o.vz, o.vx) : o.face, wantA = w > 0.5 ? Math.atan2(wz, wx) : head, turn = angleDelta(head, wantA);
  const stepT = speed > 0.4 ? clamp(Math.PI / (speed * stepRateDir(o, speed)), 0.16, 0.6) : 0.5, long = level === 'esprint';
  const peak = near < 4 && !(o.knockT > 0.2) ? DRIB.levels[level].peak * (DRIB.skillPeak[0] - DRIB.skillPeak[1] * tech) * DRIB.close[0] : 0;
  const errOf = () => (1 - tech) * (DRIB.error[0] + DRIB.error[1] * Math.min(1, speed / 8) + DRIB.error[2] * Math.abs(turn) / Math.PI + DRIB.error[3] * pressure) * (1.3 - 0.3 * (o.sta ?? 1)) * (Math.random() + Math.random() + Math.random() - 1.5) * 2;
  const foot = () => { if (!(o.tapT > 0)) tapStart(o, 0, turn, false, long); };
  if (o.cw > 0) {                                                // autopase (startSkill) o control orientado (takeBall): toque ya decidido
    const T = clamp(2 * o.cw / 9, 0.3, 0.85); foot(); o.touchKind = 'laces';
    touchBallTo(o, { T, contact: 0.45, wx, wz, dir: o.ballDir, err: 0 }); o.cw = 0;
  } else if (o.soleT > 0.28 && !o._sole) {                       // lo aparta con la suela cuando le meten el pie (tackles → evade)
    o._sole = true; o.touchKind = 'sole'; touchBallTo(o, { T: 0.24, contact: CM, wx, wz });
  } else if (!o._plan && (o.controlT > 0 || distance < reach)) {   // primer toque: el propio control ya lo deja en su carrera
    foot(); const turnT = Math.abs(turn) * 0.16; o.touchKind = touchKindOf(turn, o.touchFoot);
    touchBallTo(o, { T: Math.max(touchTime(level, speed, stepT, tech), (o.controlT || 0) + 0.12, 0.2 + turnT), contact, wx, wz, peak, err: errOf() * 0.6 });
  } else if (state === 'play') {
    const P = o._plan, ux = dx / (distance || 1), uz = dz / (distance || 1), sepV = (ball.vx - o.vx) * ux + (ball.vz - o.vz) * uz;   // > 0: se aleja
    const stop = w < 0.5, off = P && P.dir != null && !stop ? Math.abs(angleDelta(P.dir, wantA)) : 0;
    const change = !(o.knockT > 0.2) && (!P || off > DRIB.turnNeed || (stop && P.w > 0.5) || (!stop && P.w <= 0.5) || (P.w > 0.5 && w > P.w * 1.35 && distance < 0.7));
    if (o._reach > 0) {                                          // el pie ya va hacia el balón
      o._reach -= dt; o.nextTouch = Math.max(0, o._reach);
      if (distance > reach + 0.12) o._reach = 0;                 // se le ha ido: no llega
      // (para salir hacia él cuenta dónde estará el balón cuando llegue el pie)
    } else if (change && o._since > DRIB.minGap && distance < reach + 0.12 && Math.hypot(dx + (ball.vx - o.vx) * DRIB.footTime, dz + (ball.vz - o.vz) * DRIB.footTime) < reach) { o._reach = DRIB.footTime; o._hit = true; o.nextTouch = o._reach; tapStart(o, DRIB.footTime, turn, stop, false); }
    else {
      const D = carryDrag(Math.hypot(ball.vx, ball.vz)), g = distance - contact, disc = sepV * sepV + 2 * D * g;
      o.nextTouch = stop && !(P && P.w > 0.5) ? null : g <= 0 && sepV <= 0.2 ? 0 : disc > 0 ? Math.max(0, (sepV + Math.sqrt(disc)) / D) : 0;
      if (P && !stop && !o.fetching && o._since < P.t * 0.6) o.nextTouch = Math.max(o.nextTouch, P.t - o._since);   // recién tocado: lo planeado (girando, el cálculo de arriba aún no vale)
      if (o.fetching && o.nextTouch > 1) o.nextTouch = null;
      // el pie sale hacia el balón un poco ANTES del toque, para que el contacto se vea en el momento justo
      if (o.nextTouch != null && o.nextTouch < TAP_LEAD && !(o.tapT > 0) && o._since > DRIB.minGap) tapStart(o, o.nextTouch, turn, stop, long);
    }
    const arrived = o._hit ? o._reach <= 0 && distance < reach + 0.04 : distance <= contact + 0.02 && sepV <= 0.2 || (P && o._since > P.t + 0.06 && distance < reach);
    if (o._hit && o._reach <= 0 && !arrived) o._hit = false;
    if (arrived && o._since > DRIB.minGap && ball.y < 0.5 && !(stop && P && P.w <= 0.5)) {
      const planned = !o._hit; o._hit = false; o._reach = 0;
      if (!(o.tapT > 0)) tapStart(o, 0, turn, stop, long);
      o.touchKind = touchKindOf(turn, o.touchFoot, stop);
      if (stop) { o.soleT = 0.27; o._sole = true; o.turnK = 1.2; o.carryT = 0.3; touchBallTo(o, { T: 0.4, contact: 0.42, wx: 0, wz: 0, stop: true }); }
      // v112: TOQUE LARGO. Esprintando, girando fuerte a velocidad, cansado o con un rival encima, a veces el toque sale
      // largo (mucho menos con buen regate): el balón queda SUELTO 2-3,5 m/s más rápido que él y lo gana quien llegue antes.
      else if (planned && !(o.immune > 0) && !(o.skillT > 0) && !techOff('long') && Math.random() < longTouchChance({ dri: st(o, 'dri'), speed, pressure, sta: o.sta ?? 1, turn })) {
        const a = head + rnd(-0.18, 0.18), rel = 2 + Math.random() * 1.5;
        ball.owner = null; ball.vx = o.vx + Math.cos(a) * rel; ball.vz = o.vz + Math.sin(a) * rel; ball.vy = 0.45;
        ball.noPick = o; ball.noPickT = 0.2; ball.target = null; ball.last = o.team; ball.lastTouch = o; ball.lastP = o;
        o.touchT = 0.2; o.tapLong = 1; o.nextTouch = null;
        logEvent('long_touch', { who: o.name, team: o.team, speed: +speed.toFixed(1), near: +near.toFixed(1) }); Sound.kick(0.12);
        return;
      } else {
        // girando, el balón espera un poco más: el jugador tiene que frenar y salir hacia el otro lado
        const T0 = touchTime(level, Math.max(speed, Math.min(w, speed + 2)), stepT, tech), sharp = Math.abs(turn) > 0.5;
        const T = sharp ? Math.max(Math.min(T0, 0.5), 0.16 + Math.abs(turn) * (0.1 + speed * 0.018)) : T0;   // el toque que gira es corto
        touchBallTo(o, { T, contact, wx, wz, peak, err: errOf() });
        ball.vy = long ? 0.5 : 0.15 + Math.random() * 0.1;
      }
      if (o === ctrl) Sound.kick(long ? 0.06 : 0.03);
    }
  }
  if (o.soleT > 0) o.soleT -= dt; else o._sole = false;
  o.cr = distance;
  // v53: DUELO 1 contra 1. (a) Balón contra las piernas de un defensor PLANTADO delante (el que llega lanzado
  // tiene que meter el pie: ver tackles): gana el regate del que conduce frente a la defensa del rival; si pierde,
  // rebota y es del defensor; si gana, lo protege pero frena. (b) Forcejeo hombro con hombro corriendo a la par: al
  // rato gana el más fuerte (complexión, altura, defensa/regate); el que pierde se queda sin balón o desequilibrado.
  let duel = false;
  if (state === 'play') for (const q of teams[1 - o.team]) {
    // v61: el que acaba de perderlo no puede robarlo de vuelta al instante (antes: robos de ida y vuelta cada 0,1 s)
    if (q.role === 'GK' || q.balanceT > 0 || q.stun > 0 || q.slideT > 0 || q.getUpT > 0 || q.tackleT > 0 || q.recoverT > 0) continue;
    const rx = q.x - o.x, rz = q.z - o.z, dq = Math.hypot(rx, rz); if (dq > 1.4) continue;
    const mx = Math.cos(o.face), mz = Math.sin(o.face), along = rx * mx + rz * mz, latS = rz * mx - rx * mz, qs = Math.hypot(q.vx, q.vz);
    const qx = q.x + Math.cos(q.face) * 0.25, qz = q.z + Math.sin(q.face) * 0.25, bd = Math.hypot(ball.x - qx, ball.z - qz);
    if (!(o.immune > 0) && bd < 0.42 && qs < 3.5 && along > 0.3 && Math.abs(latS) < 0.55 && speed > 1.2) {   // de frente contra su cuerpo, no al pasarle al lado
      const win = (st(o, 'dri') - st(q, 'def')) / 30 + (strengthOf(o) - strengthOf(q)) / 60 - speed * 0.03 - 0.12;
      if (win <= 0) { loseTo(o, q, speed, 'block'); return; }
      o.vx *= 0.55; o.vz *= 0.55; o.cr = CM; o.cw = 0; o._plan = null; q.balanceT = Math.max(q.balanceT || 0, 0.3);
      logEvent('duel', { by: o.name, team: o.team, vs: q.name, kind: 'block', win: true }); break;
    }
    if (Math.abs(latS) > 0.4 && Math.abs(latS) < 1.15 && along > -0.7 && along < 0.9 && speed > 2.5 && qs > 2.5 && (o.vx * q.vx + o.vz * q.vz) / (speed * qs) > 0.6) {   // corriendo a la par (misma dirección)
      duel = true; o.duelT = (o.duelT || 0) + dt; o.duelSide = Math.sign(latS); q.duelSide = -Math.sign(latS); q.duelK = o.duelK = 0.25;
      const d = (strengthOf(o) - strengthOf(q)) / 40, sl = Math.sign(latS), ux = -mz * sl, uz = mx * sl;   // de lado respecto a la carrera
      // empujón: el más débil se desplaza; los dos pierden algo de velocidad. v117: el hombro empuja de LADO. Antes empujaba en la
      // línea entre los dos cuerpos: con el rival medio metro por delante frenaba 2,7 m/s² y, con la aceleración real, los dos
      // acababan andando (de 5,4 a 3,3 m/s en medio segundo con el stick y el esprint a tope)
      q.vx += ux * (0.6 + d) * 3 * dt; q.vz += uz * (0.6 + d) * 3 * dt; o.vx -= ux * (0.6 - d) * 3 * dt; o.vz -= uz * (0.6 - d) * 3 * dt;
      o.vx *= 1 - 0.12 * dt; o.vz *= 1 - 0.12 * dt;
      if (o.duelT > 0.7) {
        // v114: con probabilidad (antes era un umbral fijo: con 60 de regate contra 75 de defensa lo perdía SIEMPRE y con 75
        // NUNCA). Con poca desventaja no pasa nada (como antes: el ejercicio Conducción, extremo de 84 contra lateral de 85
        // algo más fuerte, k −0,08); con desventaja clara lo pierde a veces (regate 60 contra 75: 13 % cada 0,7 s; 75 contra
        // 95: 26 %; máximo 45 %) y con ventaja desequilibra al rival a veces (k × 3).
        o.duelT = 0; const k = d + (st(o, 'dri') - st(q, 'def')) / 120, rr = Math.random();
        if (rr < clamp(-(k + 0.08) * 3, 0, 0.45) && !(o.immune > 0)) { loseTo(o, q, speed, 'shoulder'); return; }
        if (1 - rr < clamp(k * 3, 0, 0.45)) { q.balanceT = Math.max(q.balanceT || 0, 0.5); q.vx -= ux * 2; q.vz -= uz * 2; logEvent('duel', { by: o.name, team: o.team, vs: q.name, kind: 'shoulder', win: true }); if (o === ctrl) buzz(20); }
      }
      break;
    }
  }
  if (!duel) o.duelT = 0;
  // entre toques rueda solo: nadie lo empuja ni lo atrae
  const bs = Math.hypot(ball.vx, ball.vz), f = bs > 0 ? Math.max(0, bs - carryDrag(bs) * dt) / bs : 0;
  ball.vx *= f; ball.vz *= f; ball.x += ball.vx * dt; ball.z += ball.vz * dt;
  ball.vy -= G * dt; ball.y += ball.vy * dt;
  if (ball.y < R) { ball.y = R; ball.vy = ball.vy < -1.2 ? -ball.vy * 0.3 : 0; }
}
function looseCarry(o, dt, speed, dx, dz) {
  const bs = Math.hypot(ball.vx, ball.vz), rolling = ball.y <= R + 0.02 && ball.vy <= 0;
  if (bs > 0) { ball.x += ball.vx * dt; ball.z += ball.vz * dt; }
  ball.vy -= G * dt; ball.y += ball.vy * dt;
  if (ball.y < R) { ball.y = R; ball.vy = ball.vy < -1.2 ? -ball.vy * 0.35 : 0; }
  const f = rolling ? Math.max(0, bs - DRIB_DECEL * dt) / (bs || 1) : Math.exp(-0.08 * dt);
  ball.vx *= f; ball.vz *= f;
}
function ballPhysics(dt) {
  ball.noPickT -= dt;
  const o = ball.owner;
  if (o && (o.holdBall || o.holdThrow)) {
    const lead = o.holdThrow ? 0.12 : 0.32, y = o.holdThrow ? 2.15 : 1.12;
    ball.x = o.x + Math.cos(o.face) * lead; ball.z = o.z + Math.sin(o.face) * lead; ball.y = y; ball.vx = ball.vz = ball.vy = 0;
    const h = o.handOff; if (h && h.t > 0 && o.holdBall) { h.t -= dt; const k = Math.max(0, h.t / 0.15), e = k * k * (3 - 2 * k); ball.x += h.x * e; ball.y = Math.max(R, ball.y + h.y * e); ball.z += h.z * e; }
  } else if (o) {
    const speed = Math.hypot(o.vx,o.vz);
    // v117: dirección en la que ESTÁ el balón (antes giraba con el stick y arrastraba el balón alrededor del jugador)
    ballTick++; o.nextTouch = null;   // sólo carryBall sabe cuándo es el próximo toque
    if (o.cw > 0) { /* autopase o control orientado: startSkill y takeBall ya han puesto la dirección del toque */ }
    else if (Math.hypot(ball.x - o.x, ball.z - o.z) > 0.2) o.ballDir = Math.atan2(ball.z - o.z, ball.x - o.x); else if (o._bdTick !== ballTick - 1) o.ballDir = o.face;
    o._bdTick = ballTick;
    { const want = o.wantDir != null && o._wantTick >= ballTick - 2 ? o.wantDir : speed > 0.5 ? Math.atan2(o.vz, o.vx) : o.face;
      o.turnK = angleDelta(speed > 0.8 ? Math.atan2(o.vz, o.vx) : o.face, want); o.carryT = 0.12; }   // para la animación: giro con el balón
    const dx = ball.x-o.x, dz=ball.z-o.z, distance = Math.hypot(dx,dz);
    if (o.shield > 0 && !inReach(o)) o.shield = 0;   // v117: no se protege un balón que está lejos (volvía solo, atraído, mientras el jugador se alejaba): primero hay que llegar
    if (distance > (speed > 7 ? 3.4 : 3.0) && o.controlT <= 0 && state === 'play') {
      ball.owner = null; ball.noPick=o; ball.noPickT=0.15; ball.target=null;
    } else if (state === 'freeze') { ball.x=o.x+Math.cos(o.face)*0.45; ball.z=o.z+Math.sin(o.face)*0.45; ball.vx=ball.vz=ball.vy=0; }
    else if (o.skillT > 0 && SKILL_KF[o.skillType] && SKILL_KF[o.skillType].ball && distance < 2.2 && state === 'play') {
      // v53: durante el regate el balón va donde lo lleva el pie (fotogramas de SKILL_KF, iguales que la animación)
      const KF = SKILL_KF[o.skillType], k = clamp(1 - o.skillT / (o.skillDur || 0.5), 0, 1), [f, l] = skillKey(KF.ball, k), sd = o.skillDir || 1;
      const fx = Math.cos(o.face), fz = Math.sin(o.face), tx = o.x + fx * f - fz * l * sd, tz = o.z + fz * f + fx * l * sd, g = 1 - Math.exp(-dt * 28);
      const nx = ball.x + (tx - ball.x) * g, nz = ball.z + (tz - ball.z) * g;
      ball.vx = (nx - ball.x) / dt; ball.vz = (nz - ball.z) / dt; ball.x = nx; ball.z = nz; o.touchT = Math.max(o.touchT || 0, 0.05);
      ball.vy -= G * dt; ball.y += ball.vy * dt; if (ball.y < R) { ball.y = R; ball.vy = 0; }
      o.ballDir = Math.atan2(ball.z - o.z, ball.x - o.x); o._crTick = -9;   // al acabar, la conducción sigue desde aquí
    }
    else if (o.strikeT > 0 || (o.shield > 0 && !(o.skillT > 0)) || (speed < 0.6 && distance < 1.0 && !(o.orientT > 0) && !(o.cw > 0) && !(o._wantTick >= ballTick - 2 && Math.hypot(o._wvx, o._wvz) > 0.5)) || (o.skillT > 0 && !['knock', 'rainbow', 'nutmeg'].includes(o.skillType) && distance < 2.2)) {
      // golpeo, protección o parado con el balón a los pies: control corto (el balón se acomoda en el pie)
      const still = !(o.strikeT > 0) && !(o.shield > 0) && !(o.skillT > 0);
      if ((o.touchT || 0) <= 0 && ball.y<R+0.25 && state === 'play') {
        if (still) {   // v117: parado, el balón está quieto; sólo lo acomoda con la suela, despacio, si ha quedado lejos o detrás
          const off = angleDelta(o.face, o.ballDir), angle = o.face + (Math.abs(off) > 1 ? Math.sign(off) * Math.max(1, Math.abs(off) - 0.6) : off);
          const ex = o.x + Math.cos(angle) * 0.42 - ball.x, ez = o.z + Math.sin(angle) * 0.42 - ball.z, e = Math.hypot(ex, ez);
          if (e > 0.14) { const v = Math.min(1.5, e * 4); ball.vx = o.vx + ex / e * v; ball.vz = o.vz + ez / e * v; o.touchT = 0.16; if (e > 0.3) { o.tapT = 0.2; o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; o.touchKind = 'sole'; } }
        } else {
          const lead = o.shield > 0 ? 0.55 : 0.46, angle = o.shield > 0 ? o.face : o.ballDir;
          const tx=o.x+Math.cos(angle)*lead, tz=o.z+Math.sin(angle)*lead, gain = o.strikeT>0&&distance<1.2 ? 18 : o.skillT > 0 ? 9 : 7;
          let ex = (tx-ball.x)*gain, ez = (tz-ball.z)*gain; const e = Math.hypot(ex, ez), mx = distance > footReach(o) + 0.04 ? 2.5 : 6; if (e > mx) { ex *= mx / e; ez *= mx / e; }   // más allá de donde llega el pie sólo se le va acercando al frenar (antes volvía a 6 m/s sin que lo tocara nadie)
          ball.vx=o.vx+ex; ball.vz=o.vz+ez;
          o.touchT = o.strikeT>0 ? .045 : o.skillT > 0 ? .05 : .14;   // en el regate de control lo acompaña con toques seguidos
          if (!(o.strikeT > 0) && distance > 0.3) { o.tapT = 0.2; o.tapSide = Math.sin(o.ballDir - o.face) > 0 ? -1 : 1; }
        }
      }
      ball.x+=ball.vx*dt; ball.z+=ball.vz*dt; const drag=Math.exp(-3*dt); ball.vx*=drag; ball.vz*=drag;
      ball.y=Math.max(R,ball.y+ball.vy*dt); ball.vy=ball.y>R ? ball.vy-G*dt : 0;
    } else if (o.skillT > 0 && (o.skillType === 'rainbow' || o.skillType === 'nutmeg')) {
      // sombrero y caño: el balón va suelto por encima o entre las piernas del rival; rueda con su física
      looseCarry(o, dt, speed, dx, dz);
    } else {
      // v53: CONDUCCIÓN PEGADA AL PIE. El balón no rueda suelto entre toques: se mueve respecto al jugador (cr = cuánto
      // va por delante, cw = a qué velocidad se separa). Cada toque lo adelanta un poco (más corriendo, mucho más
      // esprintando con espacio) y frena hasta que el pie lo vuelve a alcanzar; el toque se sincroniza con la zancada.
      // Sin dirección en el stick lo para con la suela. Así no se escapa al regatear ni al girar.
      carryBall(o, dt, speed, dx, dz, distance);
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
      if (ball.vy < -2) { const wet = matchScene.weather === 'lluvia'; ball.vy = -ball.vy * (wet ? 0.38 : 0.5); ball.vx *= wet ? 0.9 : 0.8; ball.vz *= wet ? 0.9 : 0.8; Sound.fx('bounce', Math.min(1, -ball.vy / 8)); }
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
          flash(nearBar ? '¡LARGUERO!' : '¡AL PALO!', 700); Sound.ooh(); Sound.say('post', 2, Math.random() < 0.6 ? ['c_post', null] : null); Sound.fx('post', Math.min(1, 0.4 + Math.hypot(ball.vx, ball.vy, ball.vz) / 30));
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

// Seguir el tiro: dos atacantes van al rechace delante de la portería y dos defensores los acompañan
function followShot(p) {
  const d = dirOf(p.team), gz = clamp(ball.z * 0.3, -4, 4);
  const pickNear = (team, roles) => teams[team].filter(q => q !== p && q.role !== 'GK' && !q.sentOff && q.stun <= 0 && q !== ball.target && roles.includes(q.role) && !(humanTeam(team) && q === ctrlOf(team)))
    .map(q => [q, Math.hypot(q.x - d * (HL - 6), q.z - gz)]).filter(a => a[1] < 26).sort((a, b) => a[1] - b[1]).slice(0, 2).map(a => a[0]);
  pickNear(p.team, ['FW', 'MF']).forEach((q, i) => { q.runTo = { x: d * (HL - 5 - i * 3), z: gz + (i ? -1 : 1) * rnd(1, 3.5), t: 1.6 }; });
  pickNear(1 - p.team, ['DF']).forEach((q, i) => { q.runTo = { x: d * (HL - 4 - i * 2.5), z: gz + (i ? 1 : -1) * rnd(0.5, 2.5), t: 1.3 }; });
}
// v113: balón dividido a ras de suelo (ver ballContacts). Devuelve quién se lo queda, o null si salió rebotado.
function looseDuel(p, cx, cz) {
  if (simT - (ball._duelAt ?? -9) < 0.45) return p;          // el mismo balón no se disputa en cada paso
  const dp = Math.hypot(p.x - cx, p.z - cz);
  let q = null, dq = 9;
  for (const r of teams[1 - p.team]) {
    if (r.role === 'GK' || r.sentOff || r.stun > 0 || r.tackleT > 0 || r.slideT > 0 || r.getUpT > 0 || (r === ball.noPick && ball.noPickT > 0)) continue;
    const d = Math.hypot(r.x - cx, r.z - cz); if (d < dq) { dq = d; q = r; }
  }
  if (!q || dq > 1.0 || dq - dp > 0.55) return p;            // nadie llega a la vez
  ball._duelAt = simT;
  const approach = r => { const L = Math.hypot(cx - r.x, cz - r.z) || 1; return (r.vx * (cx - r.x) + r.vz * (cz - r.z)) / L; };
  const score = (r, d) => looseScore({ mass: massOf(r.info), approach: approach(r), skill: (st(r, 'def') + st(r, 'dri')) / 2 * (r.balanceT > 0 ? 0.8 : 1),
    dist: d, target: r === ball.target, r: Math.random() });
  const sp = score(p, dp), sq = score(q, dq), out = looseOutcome(sp, sq, Math.random());
  if (out === 'block') {
    const ux = (p.vx + q.vx) * 0.5, uz = (p.vz + q.vz) * 0.5, a0 = Math.hypot(ux, uz) > 0.5 ? Math.atan2(uz, ux) + (Math.random() < 0.5 ? 1 : -1) * rnd(0.9, 1.8) : rnd(-Math.PI, Math.PI), v = rnd(2.5, 5);
    ball.x = cx; ball.z = cz; ball.vx = Math.cos(a0) * v; ball.vz = Math.sin(a0) * v; ball.vy = rnd(0.4, 1.4);
    ball.target = null; ball.shot = false; ball.curl = 0; ball.noPick = null; ball.lastTouch = p;
    for (const r of [p, q]) { r.balanceT = Math.max(r.balanceT || 0, 0.25); r.vx *= 0.6; r.vz *= 0.6; }
    logEvent('loose_duel', { a: p.name, b: q.name, win: 'none' }); Sound.kick(0.3);
    return null;
  }
  const w = out === 'a' ? p : q, l = w === p ? q : p;
  l.balanceT = Math.max(l.balanceT || 0, 0.35); l.vx *= 0.5; l.vz *= 0.5;
  logEvent('loose_duel', { a: p.name, b: q.name, win: w.name, team: w.team, first: w === p ? 1 : 0 });
  if (l === ctrl) buzz(20);
  return w;
}
// Puntuación para ganar un balón dividido por arriba: altura, físico, salto (defensa o remate) y quién lo esperaba
function aerialScore(q) {
  const atk = ball.last === q.team, base = (q.info && q.info.height) || 1;
  // v66: el defensa en su área ataca el balón de cara y con el portero detrás: ventaja (antes los duelos de córner iban 50/50)
  const ownBox = !atk && q.x * dirOf(q.team) < -HL + 16.5 && Math.abs(q.z) < 20;
  return base * 38 + st(q, 'sta') * 0.25 + st(q, atk ? 'sho' : 'def') * 0.3 + (q === ball.target ? 4 : 0) + (q.runTo ? 2 : 0) + (ownBox ? 5 : 0) + rnd(0, 24);
}
// Duelo aéreo: si un rival llega a la vez al balón alto, salta también. Gana uno; a veces chocan y el balón queda suelto.
function aerialDuel(p, cx, cz) {
  const rival = players.filter(q => q.team !== p.team && q.role !== 'GK' && !q.sentOff && q.stun <= 0 && q.tackleT <= 0 && Math.hypot(q.x - cx, q.z - cz) < 1.45)
    .sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
  if (!rival) return p;
  const a = aerialScore(p), b = aerialScore(rival);
  p.headT = rival.headT = 0.6;
  if (Math.abs(a - b) < 4 && Math.random() < 0.55) {   // choque: nadie la toca limpia
    for (const q of [p, rival]) q.stun = Math.max(q.stun, 0.3);
    ball.vx = ball.vx * 0.25 + rnd(-3, 3); ball.vz = ball.vz * 0.25 + rnd(-3, 3); ball.vy = rnd(1.5, 3.5);
    ball.target = null; ball.shot = false; ball.aerialIntent = null; ball.noPick = null;
    logEvent('duel', { a: p.name, b: rival.name, win: 'none' }); Sound.kick(0.3); if (Math.random() < 0.5) Sound.ooh();
    return null;
  }
  const w = a >= b ? p : rival, l = w === p ? rival : p;
  l.stun = Math.max(l.stun, 0.22);
  logEvent('duel', { a: p.name, b: rival.name, win: w.name, team: w.team });
  return w;
}
function doHeader(p) {
  if(secondTouch(p)) return; touchRestart(p);
  const d = dirOf(p.team), gx = d * (HL + 0.5), dist = Math.hypot(gx - p.x, p.z);
  const inSpeed = Math.hypot(ball.vx, ball.vy, ball.vz);
  p.headT = 0.6; ball.delivery='head'; ball.noPick = p; ball.noPickT = 0.35;
  const ownBox = p.x * d < -HL + 18 && Math.abs(p.z) < 22;
  if (dist < 17 && Math.abs(p.z) < 12 && p.x * d > 0) {   // remate de cabeza: hacia abajo y al lado contrario del portero
    const gk = teams[1 - p.team].find(q => q.role === 'GK' && !q.sentOff);
    const q = clamp((st(p, 'sho') - 50) / 45, 0.15, 1) * clamp(1.25 - dist / 22, 0.45, 1);
    let side = gk ? (gk.z > 0.3 ? -1 : gk.z < -0.3 ? 1 : (Math.random() < 0.5 ? -1 : 1)) : (Math.random() < 0.5 ? -1 : 1);
    const human = humanTeam(p.team) && p === ctrlOf(p.team) && !autoplay;
    if (human) { const iz = withSlot(slotOf(p), () => input.z); if (Math.abs(iz) > 0.3) side = Math.sign(iz); }
    const tz = clamp(side * rnd(0.9, 3.3) + rnd(-1, 1) * (1.6 - q * 1.3), -4.2, 4.2), dx = gx - ball.x, dz = tz - ball.z, m = Math.hypot(dx, dz) || 1;
    const v = 11 + st(p, 'sho') * 0.05 + Math.min(5, inSpeed * 0.2), T = m / v;
    const h = Math.random() < 0.12 * (1.2 - q) ? rnd(2.5, 3.4) : rnd(0.15, 1.1 + (1 - q) * 0.9);   // a veces se va por encima
    p.face = Math.atan2(dz, dx);
    kick(p, dx / m * v, (h - ball.y + 0.5 * G * T * T) / T, dz / m * v, 0.55); p.kickT = 0; p.passT = 0; p.headT = 0.6; ball.delivery='head';
    ball.shot = true; ball.shooter = p; stats.shots[p.team]++; msOf(p).s++; Sound.say('header', 2);
    logEvent('head_shot', { who: p.name, team: p.team, dist: +dist.toFixed(1), tz: +tz.toFixed(1), h: +h.toFixed(2) });
    followShot(p);
  } else if (ownBox && ball.last !== p.team) {             // despeje de cabeza en su área: lejos y hacia fuera
    const side = Math.sign(p.z || rnd(-1, 1)) || 1, v = rnd(14, 19);
    const ang = Math.atan2(side * rnd(0.4, 1.1), d);
    kick(p, Math.cos(ang) * v, rnd(5, 7.5), Math.sin(ang) * v, 0.45); p.passT = 0; p.kickT = 0; p.headT = 0.6; ball.delivery='head';
    logEvent('clear', { who: p.name, team: p.team, head: 1 }); if (Math.random() < 0.5) Sound.say('header', 1);
  } else {                                               // pase de cabeza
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
    if (o.holdBall || o.holdThrow || keeperSafe(o) || inReach(o)) return;   // donde aún llega su pie es suyo: hay que meterle el pie
  }
  const hs = Math.hypot(ball.vx, ball.vz), speed = Math.hypot(hs, ball.vy);
  let first = null;
  for (const p of players) {
    if (p === o || p.role === 'GK' || p.stun > 0 || p.tackleT > 0 || (p === ball.noPick && ball.noPickT > 0)) continue;
    if (o && p.team === o.team) continue;
    const prepared = p === ball.target && !o;
    const jy = p.jumpY || 0, ja = jy ? { x: a.x, y: a.y - jy, z: a.z } : a, jb = jy ? { x: b.x, y: b.y - jy, z: b.z } : b;   // en el aire: sus zonas suben
    const c = o ? (bodyContact(p, ja, jb, -0.15)) : bodyContact(p, ja, jb, prepared ? 0.25 : 0);
    if (c && jy) c.y += jy;
    // un compañero que no es el destino deja pasar un balón aéreo de su equipo con el cuerpo (se aparta); de cabeza
    // sí puede rematar un centro. Antes el delantero del primer palo desviaba el centro dirigido al del segundo.
    if (c && !o && c.zone !== 'head' && ball.y > 0.5 && ball.last === p.team && ball.target && ball.target !== p && ball.target.team === p.team) continue;
    if (c && c.t<=maxT && (!first || c.t < first.c.t)) first = { p, c };
  }
  if (!first) return;
  let { p, c } = first;
  const cx = a.x + (b.x - a.x) * c.t, cz = a.z + (b.z - a.z) * c.t, cy = Math.max(R, c.y);
  // v113: BALÓN DIVIDIDO. Un balón suelto a ras de suelo al que llega a la vez un rival ya no es del primero que lo roza:
  // cuentan el cuerpo, lo lanzado que llega cada uno, la defensa/regate y la distancia. A veces chocan y sale rebotado.
  if (!o && cy < 0.9 && c.zone !== 'head' && hs < 9 && !ball.shot && !athOff('duel')) {
    const r = looseDuel(p, cx, cz);
    if (r === null) return;
    if (r !== p) { const c2 = bodyContact(r, a, b, 0.35); p = r; c = c2 && c2.t <= maxT ? c2 : { zone: 'foot', y: R, t: c.t }; }
  }
  // cabezazo: sólo si lo pide el usuario, es un despeje en su área o un remate de un centro
  // (también con el pecho si el balón llega alto: salta y la cabecea en vez de bajarla, en un centro o en su área)
  const highBall = c.zone === 'head' || (c.zone !== 'foot' && cy > 1.2 && ball.vy < 1 && hs > 6);
  if (highBall) {
    const defensive = ball.last !== p.team && p.x * dirOf(p.team) < -HL + 23;
    const finish = ball.last === p.team && ball.aerialIntent === 'cross' && p.x * dirOf(p.team) > HL - 20;
    if ((c.zone === 'head' && (p.wantHeader > 0 || speed > 14)) || defensive || finish || (c.zone !== 'foot' && p.wantHeader > 0)) {
      ball.x = cx; ball.z = cz; ball.y = cy;
      const w = (defensive || finish) ? aerialDuel(p, cx, cz) : p;
      if (!w) return;
      if (touchBall(w)) { logEvent('header', { who: w.name, team: w.team }); doHeader(w); }
      return;
    }
  }
  // despeje de volea: un defensa (de la IA) que llega a un centro rival en su área no la baja, la quita de ahí
  // v67: también a ras de suelo y sin centro: balón rival que llega a un defensa en su área con un rival encima
  if (!o && ball.last !== p.team && (ball.aerialIntent === 'cross' ? cy > 0.3 : p.x * dirOf(p.team) < -HL + 16 && nearestOpp(p)[1] < 2.2 && !ball.shot) && p.x * dirOf(p.team) < -HL + 18 && Math.abs(p.z) < 20
      && !(humanTeam(p.team) && p === ctrlOf(p.team) && !autoplay) && nearestOpp(p)[1] < 3) {
    ball.x = cx; ball.z = cz; ball.y = cy;
    if (touchBall(p)) {
      const d = dirOf(p.team), side = Math.sign(p.z || rnd(-1, 1)) || 1, bad = Math.random() < 0.3 + Math.max(0, 70 - st(p, 'def')) * 0.01;
      const v = bad ? rnd(8, 12) : rnd(15, 21), ang = bad ? Math.atan2(rnd(-0.5, 0.5), d) : Math.atan2(side * rnd(0.3, 1), d);   // mal despeje: queda en la frontal
      kick(p, Math.cos(ang) * v, bad ? rnd(2.5, 4.5) : rnd(4, 8), Math.sin(ang) * v, 0.5); p.kickT = 0; p.passT = 0;
      logEvent('clear', { who: p.name, team: p.team, volley: 1, bad: bad ? 1 : 0 }); Sound.kick(0.5);
    }
    return;
  }
  // golpeo de primeras: con el botón ya pulsado no se controla, sale directo (también con balón suelto o rechace)
  if (withSlot(slotOf(p), () => { if (firstTime && firstTime.p === p && p === ctrl && firstTime.kind !== 'wall' && state === 'play' && cy < 1.3 && touchBall(p)) { ball.x = cx; ball.z = cz; ball.y = cy; oneTouch(firstTime); return true; } return false; })) return;
  const facing = hs > 0.5 ? -(Math.cos(p.face) * ball.vx + Math.sin(p.face) * ball.vz) / hs : 1;
  const pressure = clamp((3 - nearestOpp(p)[1]) / 2.5, 0, 1);
  const prepared = (p === ball.target || speed < 9) && !o;
  // v112: el toque depende también del pie con el que llega (pie malo), de si llega botando a media altura y de lo
  // rápido que corre el receptor
  const cx0 = a.x + (b.x - a.x) * c.t, cz0 = a.z + (b.z - a.z) * c.t, lat = -Math.sin(p.face) * (cx0 - p.x) + Math.cos(p.face) * (cz0 - p.z), fp = footProfile(p.info);
  const weakSide = c.zone === 'foot' && Math.abs(lat) > 0.15 && (lat < 0 ? 0 : 1) !== (fp.foot === 'L' ? 0 : 1) ? fp.wf : 5;
  const cap = controlCapacity({ dri: st(p, 'dri'), zone: c.zone, facing, pressure, prepared, balance: 0.75 + 0.25 * p.sta,
    ...(techOff('touch') ? {} : { weak: weakFootPenalty(weakSide).control, bounce: !prepared && c.zone === 'foot' && c.y > 0.3 && Math.abs(ball.vy) > 1, run: Math.hypot(p.vx, p.vz) }) });   // botando: sólo si no iba para él (rechace, balón cortado); la caída de un pase largo ya la amortigua el receptor preparado
  // un tiro sólo se controla si llega flojo; un rival que corta un pase lo hace con el mismo criterio que un receptor
  // la caída de un balón largo la amortigua un receptor preparado (pecho, muslo, empeine): la componente vertical
  // cuenta la mitad. Antes un cambio de orientación bien dado llegaba a ~21 m/s "sentidos" y siempre era mal control.
  const rel = Math.hypot(ball.vx - p.vx, ball.vz - p.vz, ball.vy * (prepared ? 0.5 : 1)), felt = Math.min(speed, rel);
  const out = touchOutcome(o ? felt + 4 : felt, cap);
  ball.x = cx; ball.z = cz; ball.y = cy;
  if (out.kind === 'control') {
    if (o) { o.touchT = 0; logEvent('intercept', { by: p.name, team: p.team }); takeBall(p, c.zone === 'foot' ? 'foot' : 'chest'); return; }
    // v112: PRIMER TOQUE IMPERFECTO. Un control muy justo (pase fuerte, pie malo, botando, de espaldas, esprintando, con
    // un rival encima, poca técnica) no deja el balón muerto: se le va suelto 1-3 m y tiene que ir a por él; un rival
    // cerca puede llegar antes. (Primera versión: el balón salía hacia delante con el receptor en carrera y era un
    // regate gratis que dejaba atrás al que presionaba: los robos bajaron de 16 a 10 por partido.)
    const sev = p.role === 'GK' || techOff('touch') ? 0 : touchSeverity(1 - felt / cap);
    if (sev > 0.5) {   // (0,35 en la primera prueba: el cambio de orientación largo y bien dado salía mal 9 de cada 10 veces)
      if (!touchBall(p)) return;
      let ux = Math.cos(p.face) * 0.5, uz = Math.sin(p.face) * 0.5; if (hs > 0.5) { ux += ball.vx / hs * 0.5; uz += ball.vz / hs * 0.5; }
      const ang = Math.atan2(uz, ux) + rnd(-1, 1) * (0.35 + sev * 0.5), v = 1.2 + sev * 2.2;
      ball.vx = Math.cos(ang) * v; ball.vz = Math.sin(ang) * v; ball.vy = c.zone === 'foot' ? 0.3 : 1.2;
      ball.noPick = p; ball.noPickT = 0.12 + sev * 0.15; ball.target = null; ball.shot = false; ball.curl = 0;
      p.vx *= 0.7; p.vz *= 0.7; p.weakKick = 0;
      logEvent('rough_touch', { who: p.name, team: p.team, sev: +sev.toFixed(2), speed: +felt.toFixed(1), zone: c.zone }); Sound.kick(0.2);
      return;
    }
    p._touchSev = sev; takeBall(p, c.zone === 'foot' ? 'foot' : 'chest'); p._touchSev = 0; return;
  }
  if (!touchBall(p)) return;
  const wasShot = ball.shot;
  if (o) ball.owner = null;
  // v67: un tiro rival que da en un defensa sale rebotado (antes un "control largo" lo dejaba muerto delante del
  // delantero, que volvía a tirar: era el origen más común de los goles tras córner)
  if (out.kind === 'heavy' && !(wasShot && p.team !== ball.lastP?.team)) {
    // control largo: el balón queda delante pero se le escapa más cuanto peor ha sido el toque
    const fx = Math.cos(p.face), fz = Math.sin(p.face), bx = hs > 0.1 ? ball.vx / hs : fx, bz = hs > 0.1 ? ball.vz / hs : fz;
    let dx = fx * 0.55 + bx * 0.45, dz = fz * 0.55 + bz * 0.45; const L = Math.hypot(dx, dz) || 1;
    const v = 2.4 + out.excess * 0.45;
    ball.vx = dx / L * v; ball.vz = dz / L * v; ball.vy = c.zone === 'foot' ? 0.4 : 1.6;
    ball.noPick = p; ball.noPickT = 0.1;
    logEvent('heavy', { who: p.name, team: p.team, speed: +speed.toFixed(1), zone: c.zone, y: +cy.toFixed(2), ax: +(p.x * dirOf(p.team)).toFixed(1), ai: ball.aerialIntent, own: ball.last === p.team ? 1 : 0, vy: +ball.vy.toFixed(1) });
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
    if (wasShot) { Sound.crowd(0.62, 2.2); crowdJump = Math.max(crowdJump, 1.2); if (p.team === 0 || ball.shooter === ctrl) buzz(35); saveCount++; msOf(p).sv++; logEvent('save', { by: p.name, team: p.team, part: c.part, res, dive: dive ? dive.height : 'stand', speed: +speed.toFixed(1) }); Sound.say('save', 2, Math.random() < 0.5 ? ['c_save', null] : null); }
    else logEvent('claim', { by: p.name, team: p.team, res });
    if (res === 'catch') { const by = ball.y; if (takeBall(p, 'hands')) { p.catchKind = dive ? 'chest' : by > 1.55 ? 'high' : by < 0.55 ? 'low' : 'chest'; p.catchT = 0.45; flash(wasShot ? '¡PARADA!' : 'BLOCA EL PORTERO', 700); if (!wasShot) Sound.say('catch', 1); } return; }
    if (!touchBall(p)) return;
    // desvío: hacia fuera de la portería, por el lado en que toca; por alto, puñetazo hacia arriba
    const side = Math.sign(ball.z - p.z) || Math.sign(ball.z) || 1, high = ball.y > 1.6;
    // rechace: un tiro fuerte o mal blocado a veces cae delante, en zona de remate (segunda jugada)
    const front = wasShot && (!high || dive) && Math.random() < clamp(0.18 + (speed - 16) * 0.025 + (1 - c.quality) * 0.25, 0.1, 0.5) * (high ? 0.6 : 1);
    if (front) {
      ball.vx = d * rnd(3.5, 6.5); ball.vz = side * rnd(0.3, 2.6) - p.z * 0.05; ball.vy = rnd(0.8, 2.6);
      logEvent('rebound', { by: p.name, team: p.team, speed: +speed.toFixed(1) });
    } else {
      ball.vx = d * (Math.abs(ball.vx) * 0.22 + 2.5);
      ball.vz = side * (2.5 + speed * (c.part === 'hands' ? 0.2 : 0.1));
      ball.vy = high ? 3.5 + speed * 0.08 : 1.2 + speed * 0.05;
      // v65: a veces la manda a córner, por fuera del palo o por encima del larguero (antes siempre rechazaba hacia el
      // campo: ~1 córner por partido). Sólo si de verdad sale fuera: nunca hacia su propia portería.
      if (wasShot && Math.random() < 0.45) {
        const vb = rnd(1.6, 3), vz = side * (4 + speed * 0.12), vy = high ? rnd(4.2, 5.5) : rnd(1.2, 2.2);
        const t = Math.abs(-d * HL - ball.x) / vb, zl = ball.z + vz * t, yl = ball.y + vy * t - 4.9 * t * t;
        if (Math.abs(zl) > GOAL_W + 0.6 || (high && yl > GOAL_H + 0.4)) { ball.vx = -d * vb; ball.vz = vz; ball.vy = vy; logEvent('tip', { by: p.name, team: p.team, over: Math.abs(zl) > GOAL_W + 0.6 ? 0 : 1 }); }
      }
    }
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
  if (isLegalGoal(exit)) {
      const scorer = dirOf(0) === s ? 0 : 1;
      FX.netHit(s, exit.z, exit.y, Math.hypot(ball.vx, ball.vy, ball.vz)); FX.sparkle(exit.x ?? s * HL, 1, exit.z, 14);
      score[scorer]++; updateScore(); momentum = clamp(momentum + (scorer === 0 ? 0.25 : -0.25), -1, 1); if (score[0] < score[1]) wasBehind = true;
      state = 'goal'; celebrate = 3.0; restartAct = 1 - scorer; replay.resetGoal();
      { const ro = ball.restartOrigin, direct = ro && ball.lastTouch === ro.taker;   // v56: título de la repetición
        replayTitle = direct && ro.kind === 'fk' ? (ball.fkWall?.how === 'under' ? 'REPETICIÓN · ¡POR DEBAJO DE LA BARRERA!' : ball.fkWall?.how === 'over' ? 'REPETICIÓN · FALTA POR ENCIMA DE LA BARRERA' : 'REPETICIÓN · GOL DE FALTA DIRECTA') : direct && ro.kind === 'pen' ? 'REPETICIÓN · PENALTI' : direct && ro.kind === 'corner' ? 'REPETICIÓN · ¡GOL OLÍMPICO!' : 'REPETICIÓN'; }
      // v47 VAR: fuera de juego justo que el asistente no pitó → revisión; a veces, comprobación rápida de un gol limpio
      varCase = ball.varFlag && ball.varFlag.team === scorer ? { ...ball.varFlag, scorer } : (!autoplay && !online && !shootout && mode !== 'train' && Math.random() < 0.2 ? { check: true, scorer } : null);
      celebrant = (ball.lastP && ball.lastP.team === scorer && players.includes(ball.lastP)) ? ball.lastP : nearestOf(scorer, ball.x, ball.z);
      // v102: gol del rival: decides tú si pedir el VAR (el fuera de juego que se comió el asistente sólo se revisa si lo pides)
      if (appealOK() && !humanTeam(scorer) && humanTeam(1 - scorer)) {
        const fl = ball.varFlag && ball.varFlag.team === scorer ? ball.varFlag : null; varCase = null;
        setTimeout(() => { if (state === 'goal') showAppeal('📺 PEDIR VAR', 3.4, askVar, { scorer, flag: fl, snap: ball.kickSnap, who: celebrant }); }, 500);
      }
      ball.varFlag = null;
      ball.owner = null; ball.vx *= 0.3; ball.vz *= 0.3;
      flash('¡GOOOL!', 2400); Sound.roar(); Sound.fx('net'); shake = 0.4; buzz(scorer === 0 ? [80, 50, 80, 50, 160] : 120); crowdJump = 3;
      const diffG = score[scorer] - score[1 - scorer];
      let gk = 'goal';
      if (Math.random() < 0.65) gk = clock > MATCH_SECONDS * 0.86 ? 'goal_late' : diffG === 0 ? 'goal_tie' : diffG === 1 ? 'goal_lead' : diffG >= 2 ? 'goal_extend' : 'goal';
      const ti = clubs[scorer].mine ? 40 : CLUBS.indexOf(clubs[scorer]);
      Sound.say(gk, 3, clubs[scorer].renamed || clubs[scorer].real || (!clubs[scorer].mine && ti >= 40) ? [['c_goal', null]] : [['team', ti], ['c_goal', null]]);   // v102: y el analista lo comenta
      addT[half - 1] += MATCH_SECONDS * 0.006;
      if (celebrant && celebrant.team === scorer) msOf(celebrant).g++;
      if (celebrant) celebrant.celeType = humanTeam(celebrant.team) && matchUI.celePref >= 0 ? matchUI.celePref : (Math.random() * 8) | 0;
      if (celebrant && humanTeam(celebrant.team) && !autoplay) setTimeout(() => { if (state === 'goal') flash('CELEBRA · PASE ✈ · TIRO rodillazo · CENTRO al cielo · HUECO puño', 1600); }, 900);
      const min = minuteStr();
      if (ball.shooter && ball.shooter.team === scorer) stats.onT[scorer]++;   // gol de un tiro: también es tiro a puerta
      logEvent('goal_scored', { team: scorer, who: celebrant ? celebrant.name : '', shot: ball.shooter ? ball.shooter.name : '' });   // v112: para medir de dónde salen los goles
      stats.goals.push({ team: scorer, name: celebrant ? celebrant.name : '', min, id: celebrant && celebrant.team === scorer ? celebrant.info.id : null, head: ball.delivery === 'head' && ball.lastP === celebrant ? 1 : 0 });
      if (ball.delivery === 'head' && ball.lastP === celebrant) logEvent('head_goal', { who: celebrant ? celebrant.name : '', team: scorer });
      showGoalInfo(scorer, celebrant, min);
      return;
  }
  awardRestart(exit);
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
  if (moving || handsOn()) lastHumanT = now;   // mantener CONTENER, SPRINT o el pulgar quieto también es jugar (a los 3 s le quitaba el control)
  const want = can && !moving && now - lastHumanT > 3000;
  if (want !== idleAI) setIdleAI(want);
}
const recvSeen = [null, null];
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
  // v71: el rival recibe (pase, rechace o robo) lejos de tu jugador: cambia una vez al mejor colocado aunque estés moviendo el stick
  // (antes, con el stick movido, nunca cambiaba solo y te quedabas con el defensa superado a 20 m de la jugada)
  const o = ball.owner;
  if (o && o.team !== T && o !== recvSeen[T]) {
    recvSeen[T] = o;
    if (simT - (o.gotAt ?? -99) < 0.3 && Math.hypot(ctrl.x - o.x, ctrl.z - o.z) > 9 && !(ctrl.tackleT > 0) && !(ctrl.slideT > 0)) {
      let b = null, bs = -1e9; for (const p of teams[T]) { if (p.role === 'GK' || p.stun > 0.5 || p.sentOff) continue; const s = switchScore(p); if (s > bs) { bs = s; b = p; } }
      if (b && b !== ctrl && bs > switchScore(ctrl) + 5) { ctrl = b; switchLock = 0.8; logEvent('auto_switch', { to: b.name, why: 'recibe' }); return; }
    }
  }
  if (!o || o.team === T) recvSeen[T] = null;
  if (switchLock > 0) return;
  const dc = Math.hypot(ctrl.x - ball.x, ctrl.z - ball.z);
  if (dc < 18 || Math.hypot(input.x, input.z) > 0.2) return;
  // v58: con el rival en posesión, el mejor colocado para defender (ver switchScore), no solo el más cercano
  if (ball.owner && ball.owner.team !== T) {
    let b = null, bs = -1e9; for (const p of teams[T]) { if (p.role === 'GK' || p.stun > 0.5) continue; const s = switchScore(p); if (s > bs) { bs = s; b = p; } }
    if (b && b !== ctrl && bs > switchScore(ctrl) + 6) ctrl = b;
    return;
  }
  const n = nearestOf(T, ball.x, ball.z);
  if (n && Math.hypot(n.x - ball.x, n.z - ball.z) < dc - 8) ctrl = n;
}

const replay = createReplay({
  roster, ball, canvas, clamp, $, flash, afterGoal, humanTeam, onlineGuest, showShareGoal,
  setState(value) { state = value; },
  endCelebration() { celebrate = 0; },
  get goals() { return stats.goals; },
  get replayTitle() { return replayTitle; },
  get clubs() { return clubs; },
  get score() { return score; },
  get autoplay() { return autoplay; },
});
const { record, startReplay, stepReplay, endReplay, shareGoal } = replay;
addEventListener('pointerdown', () => { if (state === 'replay') endReplay(); }, true);

// temporizadores de las animaciones (también se usan en las simulaciones sin dibujo)
function tickTimers(p, dt) {
  p.getUpT -= dt; p.kickT -= dt; p.diveT -= dt; p.passT -= dt; p.skillT -= dt; p.heelT = (p.heelT || 0) - dt; p.blockT = (p.blockT || 0) - dt; p.headT -= dt; p.throwT -= dt; p.gkThrowT -= dt; p.catchT -= dt; p.punchT = (p.punchT || 0) - dt;
  p.slideT -= dt; p.pokeT = (p.pokeT || 0) - dt; p.balanceT = (p.balanceT || 0) - dt; if (p.staggerT > 0) p.staggerT -= dt;
  p.pressCooldown=Math.max(0,(p.pressCooldown||0)-dt);
  p.wantHeader=Math.max(0,(p.wantHeader||0)-dt);
  p.touchT = Math.max(0,(p.touchT || 0)-dt);
  p.controlT = Math.max(0,(p.controlT || 0)-dt);
  if (p.recvAssist > 0 && ball.target !== p) p.recvAssist = 0; else if (p.recvAssist > 0) p.recvAssist -= dt;
}
// ---------- Dibujo ----------
const camPos = new THREE.Vector3(0, 30, 40), camLook = new THREE.Vector3();
const camFrustum = new THREE.Frustum(), _vpm = new THREE.Matrix4(), _vsph = new THREE.Sphere(new THREE.Vector3(), 2.6);
// v110: dibujo interpolado. La física avanza en pasos fijos de 1/60 s y la pantalla puede ir a 30, 45, 90 o 120 FPS:
// sin esto los jugadores y el balón avanzan a saltitos (un fotograma 2 pasos, el siguiente 0). Se guarda la posición de
// antes de cada paso y se dibuja el punto intermedio según lo que sobra del acumulador (como mucho 1/60 s de retraso).
// Si algo movió a un jugador fuera del bucle (saque, pruebas, online) o saltó más de 1,5 m, se dibuja donde está.
function snapPrev() {
  for (const p of players) { p._ox = p.x; p._oz = p.z; p._of = p.face; p._oj = p.jumpY || 0; }
  ball._ox = ball.x; ball._oy = ball.y; ball._oz = ball.z;
}
function markCur() {
  for (const p of players) { p._cx = p.x; p._cz = p.z; p._cf = p.face; }
  ball._cx = ball.x; ball._cy = ball.y; ball._cz = ball.z;
}
let interpOn = true;
function interpPlace(a) {
  for (const p of players) {
    const ok = interpOn && p._cx === p.x && p._cz === p.z && p._cf === p.face && p._ox !== undefined && Math.abs(p.x - p._ox) + Math.abs(p.z - p._oz) < 1.5;
    if (!ok) { p._rx = p.x; p._rz = p.z; p._rf = p.face; p._rj = p.jumpY || 0; continue; }
    let df = p.face - p._of; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
    p._rx = p._ox + (p.x - p._ox) * a; p._rz = p._oz + (p.z - p._oz) * a; p._rf = p._of + df * a;
    p._rj = p.jumpY > 0 ? p._oj + (p.jumpY - p._oj) * a : 0;
  }
  const okB = interpOn && ball._cx === ball.x && ball._cy === ball.y && ball._cz === ball.z && ball._ox !== undefined && Math.abs(ball.x - ball._ox) + Math.abs(ball.z - ball._oz) + Math.abs(ball.y - ball._oy) < 3;
  ball._rx = okB ? ball._ox + (ball.x - ball._ox) * a : ball.x; ball._ry = okB ? ball._oy + (ball.y - ball._oy) * a : ball.y; ball._rz = okB ? ball._oz + (ball.z - ball._oz) * a : ball.z;
}
function render(dt) {
  const tNow = performance.now() / 1000;
  interpPlace(labHold ? 1 : clamp(accumulator / FIXED_DT, 0, 1));
  const showroom=state==='menu' && !$('home').classList.contains('hide');
  exhibit.visible=showroom;
  for(const p of exhibitPlayers) { setDetail(p,true); animate(p,tNow,dt); }
  for(const p of players) { p.g.visible=state!=='menu' || !showroom; p.shadow.visible=p.g.visible; }
  ballMesh.visible=ballShadow.visible=!showroom;
  camera.updateMatrixWorld(); camFrustum.setFromProjectionMatrix(_vpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const p of players) {
    const sp = Math.hypot(p.vx, p.vz);
    p.celebrating = state === 'goal' && p === celebrant || state === 'trophy' && !!p.trophyCele || state === 'final' && !!p.ftCele;
    { const g = state === 'goal' && celebrant && p !== celebrant, sp = Math.hypot(p.vx, p.vz);
      p.celeMate = g && p.team === celebrant.team && Math.hypot(p.x - celebrant.x, p.z - celebrant.z) < 7;
      p.dejected = g && p.team !== celebrant.team && sp < 1.5 || state === 'trophy' && p.team === 1 || state === 'final' && !!p.ftSad && sp < 1.5; }
    // la cabeza sigue al balón
    const bdx = ball.x - p.x, bdz = ball.z - p.z, bd = Math.hypot(bdx, bdz);
    let la = Math.atan2(bdz, bdx) - p.face; while (la > Math.PI) la -= Math.PI * 2; while (la < -Math.PI) la += Math.PI * 2;
    const wantY = bd > 0.5 ? -la : 0, wantP = clamp(Math.atan2(ball.y - 1.6, bd + 0.5), -0.45, 0.6);
    p.lookYaw += (wantY - p.lookYaw) * Math.min(1, dt * 8); p.lookPitch += (wantP - p.lookPitch) * Math.min(1, dt * 8);
    // detalle (cara, dedos, rodillera) según la distancia real a la cámara: así se ve en repeticiones,
    // celebraciones y cámara cercana sin pagar el coste en la vista de transmisión
    setDetail(p, (p._camD = camera.position.distanceTo(p.g.position)) < 16);
    _vsph.center.set(p.x, 1, p.z); p._vis = camFrustum.intersectsSphere(_vsph);   // v81: ¿sale en pantalla? (anima menos si no)
    p.g.position.set(p._rx, 0, p._rz); p.g.rotation.y = -p._rf;   // v117: antes que la pose: los pies se clavan al suelo del sitio donde se dibuja
    animate(p, tNow, dt);
    if (p._rj > 0) p.g.position.y = p._rj;
    if (p.hurt) { const mv = Math.hypot(p.vx, p.vz) > 0.3 && p.stun <= 0, c = Math.sin(tNow * 7.5); p.g.position.y = mv ? -0.06 * Math.max(0, c) : 0; p.g.rotation.z = mv ? 0.1 * c : 0; }   // v55: cojea
    p.shadow.position.set(p._rx + 0.25, 0.02, p._rz + 0.2);
  }
  // El balón físico mide R=0.18 (legible desde la cámara de transmisión). De cerca se dibuja a tamaño real
  // (~0.11 m de radio) apoyado en el mismo punto del suelo, para que no parezca un balón medicinal junto al pie.
  const bd = camera.position.distanceTo(ballMesh.position), bSc = clamp(0.62 + (bd - 12) / 24 * 0.38, 0.62, 1);
  ballMesh.scale.setScalar(bSc);
  ballMesh.position.set(ball._rx, ball._ry - R * (1 - bSc), ball._rz);
  if (state === 'water') players.forEach((p, i) => {   // botellas en la mano derecha
    const b = bottleFor(i), H = p.skin && p.skin.bones && p.skin.bones.hand_r; b.visible = !!(p.drink && H);
    if (b.visible) { H.updateWorldMatrix(true, false); const e = H.matrixWorld.elements; b.position.set(e[12], e[13], e[14]);
      // v49: la botella sigue el giro de la mano del clip de beber (eje de la botella = eje X del hueso de la mano)
      H.getWorldQuaternion(b.quaternion); b.quaternion.multiply(bottleRot); b.translateY(0.06); }
  });
  // v48: el portero lo tiene de verdad en las manos: el balón se dibuja entre las dos manos del modelo (blocaje, abrazo
  // y saque con la mano). Sólo el dibujo: la física sigue con su punto fijo delante del cuerpo.
  { const o = ball.owner, B = o && o.skin && o.skin.bones;
    if (B && B.hand_l && B.hand_r && (o.holdBall || o.holdThrow || o.catchT > 0 || o.gkThrowT > 0)) {
      B.hand_l.updateWorldMatrix(true, false); B.hand_r.updateWorldMatrix(true, false);
      const a = B.hand_l.matrixWorld.elements, b = B.hand_r.matrixWorld.elements;
      const hx = (a[12] + b[12]) / 2, hy = (a[13] + b[13]) / 2, hz = (a[14] + b[14]) / 2;
      const fx = Math.cos(o.face), fz = Math.sin(o.face), sp = Math.hypot(a[12] - b[12], a[14] - b[14]);
      // con las manos juntas, el balón queda un poco por delante de las palmas
      const k = o.catchT > 0 ? Math.min(1, (0.45 - o.catchT) / 0.15) : 1, push = sp < 0.25 ? 0.1 : 0.04;
      const tx = hx + fx * push, ty = Math.max(0.11, hy - 0.02), tz = hz + fz * push;
      ballMesh.position.set(ballMesh.position.x + (tx - ballMesh.position.x) * k, ballMesh.position.y + (ty - ballMesh.position.y) * k, ballMesh.position.z + (tz - ballMesh.position.z) * k);
    } }
  const bs = Math.hypot(ball.vx, ball.vz);
  if (bs > 0.05) ballMesh.rotateOnWorldAxis(new THREE.Vector3(ball.vz / bs, 0, -ball.vx / bs), bs * dt / R);
  ballShadow.position.set(ball._rx + ball._ry * 0.25, 0.025, ball._rz + ball._ry * 0.2);
  const sc = 0.7 + ball._ry * 0.12; ballShadow.scale.set(sc, 1, sc);

  $('tag').classList.toggle('hide', !ctrl || !(state === 'play' || state === 'freeze'));
  if (!ctrl) nextRing.visible = false;
  if (ctrl) {
    ring.visible = arrow.visible = state !== 'menu' && state !== 'replay' && state !== 'intro' && state !== 'trophy' && state !== 'mvp' && state !== 'final' && state !== 'cine' && state !== 'varfoul' && !(state === 'half' && htWalk);
    ring.position.x = ctrl._rx ?? ctrl.x; ring.position.z = ctrl._rz ?? ctrl.z;
    { const defending = state === 'play' && !autoplay && !onlineGuest() && ctrl && ball.owner !== ctrl && !(ball.owner && ball.owner.team === ctrl.team) && ring.visible;
      nextT -= 1 / 60; if (defending && nextT <= 0) { nextT = 0.2; nextP = switchCandidate(true); }
      nextRing.visible = !!(defending && nextP && nextP !== ctrl);
      if (nextRing.visible) { nextRing.position.x = nextP._rx ?? nextP.x; nextRing.position.z = nextP._rz ?? nextP.z; } }
    placeTag();
    arrow.position.set(ctrl._rx ?? ctrl.x, 2.35 + Math.sin(performance.now() / 160) * 0.08, ctrl._rz ?? ctrl.z);
  }
  { const o = ball.owner, live = !!o && (state === 'play' || state === 'freeze');
    ctrlFill.visible = live && o === ctrl; if (ctrlFill.visible) ctrlFill.position.set(o._rx ?? o.x, 0.028, o._rz ?? o.z);
    ownerRing.visible = live && o !== ctrl;
    if (ownerRing.visible) { ownerRing.position.set(o._rx ?? o.x, 0.035, o._rz ?? o.z); ownerRing.material.color.setHex(o.team === 0 ? 0x4fb4ff : 0xff4b3e); } }
  { const on = ctrl && ball.owner === ctrl && state === 'play' && humanTeam(ctrl.team) && !shootHeld && Math.hypot(input.x, input.z) > 0.35;
    if (!on) passHintT = null; else if (passHintN++ % 6 === 0) passHintT = bestReceiver(ctrl, { x: input.x, z: input.z }, false);
    passHint.visible = !!(on && passHintT);
    if (passHint.visible) passHint.position.set(passHintT.x, 0.04, passHintT.z); }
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
  animateCrowd(tNow, crowdJump);
  crowdJump = Math.max(0, crowdJump - dt);
  // v51: el público sube de tono cuando el balón se acerca al área con un atacante (ocasión), baja en el medio campo
  if (state === 'play') { const o = ball.owner, ax = Math.abs(ball.x), att = o ? Math.sign(ball.x) === dirOf(o.team) : true;
    Sound.tension(att ? clamp((ax - 25) / 22, 0, 1) * (Math.abs(ball.z) < 22 ? 1 : 0.5) : 0); }
  // v51: videomarcador del estadio (sólo se redibuja cuando cambia el texto)
  { const goal = state === 'goal' && celebrant, min = Math.min(120, Math.floor(clock / MATCH_SECONDS * 90));
    const a = goal ? '¡GOOOL!' : `${clubs[0].short}  ${score[0]} - ${score[1]}  ${clubs[1].short}`, b = goal ? celebrant.name : state === 'menu' ? '' : min + "'";
    const k = a + '|' + b; if (k !== screenKey) { screenKey = k; matchScene.setScreen(a, b, goal ? '#ffd23c' : '#3ddc84'); } }
  officials.setVisible(!showroom && state !== 'menu' && !train, !lowDetail);
  if (!showroom && state !== 'menu' && !train) {
    const lineOf = sgn => { const t = dirOf(0) === sgn ? 0 : 1; const ol = offLine(t); return ol < -1e8 ? sgn * 20 : sgn * ol; };
    officials.update(state === 'replay' ? 0 : dt, tNow, { ball, lineA: lineOf(1), lineB: lineOf(-1), live: state === 'play' || state === 'freeze', cam: camera });
  }
  if (shotCam && (shotCam.t -= dt) <= 0) shotCam = null;
  const camIn = ({ shooter: shotCam ? { x: shotCam.p.x, z: shotCam.p.z, k: Math.min(1, shotCam.t / 0.3) } : null, focus: state === 'goal' ? celebrant : state === 'mvp' ? mvpP : state === 'final' ? ftFocus : null, ftT, htWalk: state === 'half' && htWalk, cine: state === 'cine' && cine ? { x: cine.x, z: cine.z, t: cine.t } : state === 'varfoul' && varFoul ? { x: varFoul.victim.x, z: varFoul.victim.z, t: 3.2 - varT } : null, state, mode: cameraMode, portrait: camera.aspect < 1.2, ball, ctrl, restart, showroom, t: tNow, replayAngle: replay.angle, boxZoom, attackDir: ctrl ? dirOf(ctrl.team) : 1 });
  const fr = onlineGuest() ? guestFrame(camIn) : cameraFrame(camIn);
  let want = new THREE.Vector3(...fr.pos), look = new THREE.Vector3(...fr.look);
  if (state === 'water') {   // v48: planos de la pausa de hidratación
    const pc = waterCam(WATER_T - waterT); want.set(...pc.pos); look.set(...pc.look);
    if (pc.cut !== introCut) { introCut = pc.cut; camPos.copy(want); camLook.copy(look); }
  }
  if (state === 'intro' && !onlineGuest()) {   // v47: planos de la salida del túnel y la fila; corte seco al cambiar de plano
    const pc = presentCam(INTRO_T - introT, teams[0].find(q => q.introAct && q.role !== 'GK')), cut = pc ? pc.cut : 'orbit';
    if (pc) { want.set(...pc.pos); look.set(...pc.look); }
    if (cut !== introCut) { introCut = cut; camPos.copy(want); camLook.copy(look); }
  }
  if (state === 'trophy' && trophyCap) { const pc = trophyStep(teams[0], trophyCap, trophy, trophyE, dt); want.set(...pc.pos); look.set(...pc.look); if (introCut !== 'trophy') { introCut = 'trophy'; camPos.copy(want); camLook.copy(look); } }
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
  rainTick(dt, camLook, lowDetail);
  { const gold = q => q.info && (q.info.super || (Admin.on && Admin.flags.aura && q.team === 0));
    let key = ''; for (const q of players) if (gold(q)) key += q.info.id + ':' + q.team + q.idx + ','; if (key !== auraKey) { auraKey = key; FX.setAuras(players.filter(gold)); } }
  show.update(dt);
  if (state !== 'replay') FX.trail(ball, dt, Admin.on && Admin.flags.fire); FX.update(dt, { ball, visible: !showroom && state !== 'menu' && !lowDetail });
  matchScene.shadowFollow(camLook);
  renderer.render(scene, camera);
  clipFrame();
  drawHUD();
  { const w0 = Math.round(Math.max(0, momentum) * 50), w1 = Math.round(Math.max(0, -momentum) * 50);   // v94: barra de dominio
    if (w0 !== momW[0]) { momW[0] = w0; $('mom0').style.width = w0 + '%'; } if (w1 !== momW[1]) { momW[1] = w1; $('mom1').style.width = w1 + '%'; } }
  drawRestart();
}

// ---------- Flujo de pantallas ----------
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
// v51: clic suave en todos los botones del menú (el partido tiene sus propios sonidos)
window.__Sound = Sound;
document.addEventListener('pointerdown', e => { if (state === 'play') return; const b = e.target.closest('button, .tile, [data-go], .card, .tab'); if (b) { Sound.init(); Sound.ui('click'); } }, { passive: true });
let introT = 0, introCut = '';
// sitio de calentamiento de cada jugador: el mismo que le da placeAll() para el saque inicial
const introSpot = p => ({ x: Math.abs(p.home.x) < 10 ? -dirOf(p.team) * 10 : p.home.x, z: p.home.z, face: dirOf(p.team) > 0 ? 0 : Math.PI });
function startMatch() {
  if (mentalBase) { tactic = mentalBase; mentalBase = null; }   // v94: la táctica rápida vale sólo para ese partido
  momentum = 0;
  if (tactic === 'allout' || tactic === 'park') tactic = TACTICS[$('tactic').value] ? $('tactic').value : 'balanced';
  if (tacticBefore) { tactic = tacticBefore; tacticBefore = null; }
  if (mode === 'career') { const tt = Career.takeTactic(); if (tt && TACTICS[tt]) { tacticBefore = tactic; tactic = tt; } }   // v54: plan elegido en las noticias del mánager
  showMental();
  { const m = $('momentum'), c0 = kits[0] && kits[0].c1, k1 = kits[1] || {}; let c1 = k1.c1;
    if (c0 && c1) { const a = new THREE.Color(c0), b = new THREE.Color(c1); if (Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.4) c1 = k1.c2; }   // colores parecidos: el segundo del visitante
    if (m) { m.style.setProperty('--m0', c0 || '#3ddc84'); m.style.setProperty('--m1', c1 || '#ff5a3c'); } }
  clipReset(); if ($('end-share')) $('end-share').hidden = true;
  if (tut) tutEnd(false);
  Sound.init(); restart=null; clearInput(); autoplay=false; accumulator=0;
  score = [0, 0]; clock = 0; half = 1; flip = 1; waterDone = globalThis.__waterTest ? [false, false] : !waterOn() ? [true, true] : [Math.random() < 0.5, Math.random() < 0.5];   // sin gastar azar si no hay pausa (las pruebas usan semilla) replay.resetGoal(); replay.frameCount = 0; shootHeld = false; passHeld = false; firstTime = null;
  shootout = null; lastPens = null; drawShootout();
  hurtQ.length = 0; talkSpd = 1;   // v55
  wasBehind = false; lastTurnover = -99; talkT = 3; lastZone = ''; addShown = false;
  addT = [MATCH_SECONDS * (0.006 + Math.random() * 0.01), MATCH_SECONDS * (0.012 + Math.random() * 0.016)];
  stats = newStats();
  formName0 = formFor(0); formName1 = formFor(1);
  forms[0] = FORMS[formName0].slots; forms[1] = FORMS[formName1].slots;
  makeTeams(); setHomes(); updateScore(); setScoreboard(); applyStadium();
  for (const l of squads) for (const i of l) { i.ms = { g: 0, s: 0, p: 0, pc: 0, t: 0, sv: 0 }; i.played = false; }
  for (const p of roster) p.info.played = true;
  for (const s of SCREENS) $(s).classList.add('hide');
  document.body.classList.add('playing'); Music.setMatch(true);
  applyEventSetup();
  { const nx = mode === 'champ' ? (Comp.use('champ'), Comp.next()) : null; europaFinal = !!(nx && /FINAL/.test(nx.label)); }
  wxNow = applyWeather(europaFinal ? 'noche' : weatherPref);   // v54: la final de la Copa de Europa, siempre de noche y con su estadio
  show.clear(); show.finalDress(europaFinal);
  if (mode === 'champ') { Sound.anthem(europaFinal ? 1 : 0.75); if (europaFinal) for (let i = 0; i < 8; i++) setTimeout(() => { if (state === 'intro') show.fountain((i % 4 - 1.5) * 14, (i < 4 ? -1 : 1) * 35, 1.6); }, 6600 + i * 180); }
  placeAll(0);
  // Presentación: cámara alrededor del estadio con los escudos
  $('in0').src = crestURL(clubs[0], 96); $('in1').src = crestURL(clubs[1], 96);
  $('inleague').textContent = mode === 'champ' ? (europaFinal ? '★ FINAL · COPA DE EUROPA ★' : 'COPA DE EUROPA') : clubs[0].mine ? 'MI EQUIPO' : (LEAGUES[clubs[1].league] || LEAGUES[0]).name.toUpperCase();
  document.body.classList.toggle('eu-final', europaFinal);
  $('invs').textContent = clubs[0].name + ' vs ' + clubs[1].name;
  // v101: alineaciones (como en la tele): portero primero y luego por dorsal, con el escudo y el color de cada club
  for (const t of [0, 1]) {
    const el = $('inlu' + t); if (!el) continue;
    const xi = teams[t].filter(q => q.g.visible).sort((a, b) => (b.role === 'GK') - (a.role === 'GK') || ((a.info && a.info.num) || 0) - ((b.info && b.info.num) || 0));
    el.style.setProperty('--tc', clubs[t].c1); el.classList.remove('on');
    el.innerHTML = `<header><img src="${crestURL(clubs[t], 40)}" alt=""><b>${esc(clubs[t].short)}</b></header>` + xi.map(q => `<p><em>${(q.info && q.info.num) || ''}</em>${esc(q.name)}</p>`).join('');
  }
  $('intro').classList.remove('hide'); state = 'intro'; introT = INTRO_T; introCut = ''; Sound.roar();
  if ($('inphase')) { $('inphase').textContent = $('inphase').dataset.src = introPhase(0); }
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
  return matchScene.weather === 'lluvia' ? 'k_rain' : null;
}
function endIntro() {
  if (state !== 'intro' || onlineGuest()) return;
  $('intro').classList.add('hide'); $('hud').classList.remove('hide');
  for (const p of players) { p.introAct = null; p.introActT = null; }
  placeAll(0); Sound.whistle(1); Sound.stopAnthem();
  if (europaFinal) for (let i = 0; i < 6; i++) setTimeout(() => show.rocket((i - 2.5) * 16, (i % 2 ? 1 : -1) * 46), i * 260);
  const ik = introKey();
  if (!ik || !Sound.say(ik, 2, ['kickoff', null])) Sound.say('kickoff', 2);
}
$('intro').addEventListener('pointerdown', endIntro);
const quickMatch = () => { mode = 'quick'; startMatch(); };
// ---------- Entrenamiento: ejercicios cortos con el motor del partido (situations.js → DRILLS, training.js juzga) ----------
let train = null;   // { i, ok, ko, S, t, out, wait, sc }
function startTraining(i) { trainBegin({ i, ok: 0, ko: 0 }); }
// v111: Reto Relámpago: 5 jugadas de ataque del día con puntos, racha y récord (blitz.js)
function startBlitz() { trainBegin({ blitz: true, list: Blitz.dayRounds(), round: 0, total: 0, streak: 0, goals: 0, ok: 0, ko: 0, log: [] }); }
const drillOf = () => train.blitz ? train.list[train.round] : DRILLS[train.i];
function trainBegin(tr) {
  applyWeather('noche');
  Sound.init(); restart = null; clearInput(); autoplay = false; accumulator = 0; mode = 'train';
  score = [0, 0]; clock = 30; half = 1; flip = 1; replay.resetGoal(); replay.frameCount = 0; shootHeld = false; passHeld = false; firstTime = null;
  stats = newStats(); addT = [0, 0]; addShown = true;
  formName0 = formName1 = '4-4-2'; forms[0] = forms[1] = FORMS['4-4-2'].slots;   // los ejercicios están pensados para 4-4-2
  makeTeams(); setHomes(); updateScore(); setScoreboard();
  for (const l of squads) for (const q of l) q.ms = { g: 0, s: 0, p: 0, pc: 0, t: 0, sv: 0 };
  for (const s of SCREENS) $(s).classList.add('hide');
  document.body.classList.add('playing', 'training'); Music.setMatch(false);
  $('intro').classList.add('hide'); $('hud').classList.remove('hide'); $('trainbar').classList.remove('hide');
  document.body.classList.toggle('blitz', !!tr.blitz); $('blitzend').classList.add('hide'); $('tr-list').textContent = tr.blitz ? 'Salir' : 'Ejercicios';
  train = tr; trainReset();
}
function trainReset() {
  const dr = drillOf();
  clearInput(); firstTime = null; score = [0, 0]; updateScore(); celebrant = null; $('goalinfo').classList.remove('on'); $('banner').classList.remove('on');
  train.S = setupSituation(dr); train.t = 0; train.out = null; train.wait = 0; train.sc = 0; train.memo = {};
  $('tr-name').textContent = train.blitz ? `⚡ ${train.round + 1}/${Blitz.ROUNDS} · ${dr.name}` : dr.name; $('tr-hint').textContent = dr.hint; delete $('tr-hint').dataset.r; train.left = -1; trainScore('');
}
function trainScore(extra) {
  if (train.blitz) { $('tr-score').textContent = train.total.toLocaleString('es-ES') + ' pts' + (train.streak > 0 ? `  · racha ×${Math.min(2, 1 + 0.25 * train.streak).toFixed(2).replace(/0$/, '')}` : '') + (extra ? '  · ' + extra : ''); return; }
  $('tr-score').textContent = '✓ ' + train.ok + '  ✗ ' + train.ko + (extra ? '  · ' + extra : '');
}
// puntos del gol del reto: lo que pasó en la jugada (pases buenos, regate, tiro, cabezazo) según los eventos
function blitzGoal() {
  const att = new Set(train.S.att.map(p => p.name)), ev = events;
  const passes = ev.filter(e => e.type === 'pass' && att.has(e.by) && e.to && att.has(e.to)).length;
  const shot = [...ev].reverse().find(e => e.type === 'shot' && att.has(e.by));
  const header = ev.some(e => e.type === 'header' && att.has(e.who)), skill = ev.some(e => e.type === 'skill' && e.ok && att.has(e.by));
  const perfect = !!shot && shot.kind !== 'chip' && shot.power >= PERFECT[0] && shot.power <= PERFECT[1];
  return Blitz.goalPoints({ t: train.t, passes, dist: shot ? shot.dist : 0, kind: shot && shot.kind, header, skill, perfect, streak: train.streak });
}
function blitzNext() {
  train.round++;
  if (train.round < Blitz.ROUNDS) { trainReset(); return; }
  // fin del reto: récords, estrellas y monedas de Mi Equipo (la primera partida de cada día)
  const total = train.total, st = Blitz.stars(total), rec = Blitz.record(total), coins = Blitz.coinsFor(st, rec.firstToday);
  if (coins) My.addCoins(coins);
  train.done = true; clearInput();
  $('bz-total').textContent = total.toLocaleString('es-ES');
  $('bz-stars').innerHTML = [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}">★</i>`).join('');
  $('bz-goals').textContent = train.goals + ' de ' + Blitz.ROUNDS + ' goles';
  $('bz-rec').textContent = rec.newBest ? '¡Nuevo récord!' : rec.newDay ? '¡Récord de hoy!' : 'Récord de hoy: ' + rec.dayBest.toLocaleString('es-ES') + ' · total: ' + rec.best.toLocaleString('es-ES');
  $('bz-rec').classList.toggle('new', rec.newBest || rec.newDay);
  $('bz-coins').textContent = coins ? '+' + coins + ' monedas para Mi Equipo' : rec.firstToday ? '' : 'Las monedas se ganan con la primera partida del día';
  $('bz-log').innerHTML = train.log.map((l, i) => `<li class="${l.pts ? 'ok' : 'ko'}"><span><i>${i + 1}</i><em>${esc(l.name)}</em></span><b>${l.pts ? '+' + l.pts.toLocaleString('es-ES') : esc(l.why)}</b></li>`).join('');
  $('bz-streak').textContent = rec.streakDays > 1 ? '🔥 ' + rec.streakDays + ' días seguidos' : '';
  $('blitzend').classList.remove('hide');
  if (st >= 2) Sound.roar && Sound.roar(0.8);
}
function trainTick(dt) {
  if (state === 'pause' || state === 'menu') return false;
  if (train.done) return true;                   // reto terminado: el campo se queda quieto bajo el resumen
  if (train.out) {                              // resultado mostrado: el juego sigue un momento y se repite solo
    train.wait -= dt; if (train.wait <= 0) { if (train.blitz && train.out.res !== 'rep') blitzNext(); else trainReset(); return true; }
    return false;
  }
  train.t += dt;
  if (train.blitz) { const left = Math.max(0, Math.ceil(Blitz.ROUND_T - train.t)); if (left !== train.left) { train.left = left; trainScore('⏱ ' + left + ' s'); } }
  const dr = drillOf(), goal = score[0] + score[1] > train.sc ? (score[0] > 0 ? 0 : 1) : null;
  const r = trainJudge(dr, { ball, att: train.S.att, def: train.S.def, events, d: dirOf(0), t: train.t, restart, goal, memo: train.memo });
  if (r && r.res) {
    train.out = r; train.wait = r.res === 'ok' ? 1.6 : r.res === 'rep' ? 0.9 : 1.3; if (r.res !== 'rep') train[r.res]++;
    logEvent('drill', { id: dr.id, res: r.res, why: r.why, tip: r.tip || '' });
    if (train.blitz) {
      if (r.res === 'ok') { const g = blitzGoal(); train.total += g.pts; train.streak++; train.goals++; train.log.push({ name: dr.name, pts: g.pts });
        flash('+' + g.pts.toLocaleString('es-ES') + (g.mult > 1 ? ' ×' + g.mult : '') + (g.tags.length ? ' · ' + g.tags.map(t => t[0]).join(' · ') : ''), 1500); crowdJump = 1.2; buzz(40);
        logEvent('blitz', { id: dr.id, pts: g.pts, tags: g.tags.map(t => t[0]), mult: g.mult }); }
      else if (r.res === 'ko') { train.streak = 0; train.log.push({ name: dr.name, pts: 0, why: r.why }); flash(r.why.toUpperCase(), 1200); }
      else flash(r.why.toUpperCase(), 1000);
      train.wait = r.res === 'ok' ? 1.9 : r.res === 'rep' ? 0.9 : 1.4; trainScore('');
      if (r.res === 'ok') Sound.whistle(1);
      return false;
    }
    flash(r.res === 'ok' ? '✓ ' + r.why.toUpperCase() : r.why.toUpperCase(), 1200); trainScore('');
    if (r.tip) { $('tr-hint').textContent = (r.res === 'ok' ? '✓ ' : '✗ ') + r.tip; $('tr-hint').dataset.r = r.res; train.wait += 1.2; }   // por qué salió así (hasta el siguiente intento)
    if (r.res === 'ok') Sound.whistle(1);
  } else if (r && r.progress) trainScore(r.progress);
  return false;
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
  const cards = t => (stats.yel[t] ? '🟨' + stats.yel[t] : '') + (stats.red[t] ? ' 🟥' + stats.red[t] : '') || '0';
  return [['Posesión', p0 + '%', (100 - p0) + '%'], ['Tiros', stats.shots[0], stats.shots[1]], ['A puerta', stats.onT[0], stats.onT[1]], ['Pases', sum(0, 'p'), sum(1, 'p')],
    ['Pases buenos', sum(0, 'pc'), sum(1, 'pc')], ['Robos', sum(0, 't'), sum(1, 't')], ['Paradas', sum(0, 'sv'), sum(1, 'sv')],
    ['Córners', stats.corners[0], stats.corners[1]], ['Faltas', stats.fouls[0], stats.fouls[1]], ['Tarjetas', cards(0), cards(1)]];
}
// v109: resumen final como en la tele: goleadores bajo cada escudo y una barra por estadística con el color de cada club
function endStatsHTML(nRows = 99, goals = true) {
  const num = v => typeof v === 'number' ? v : (parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0);
  const col = t => { const c = clubs[t].c1 || (t ? '#ffffff' : '#d5ff5f'); return c; };
  let c0 = col(0), c1 = col(1); if (String(c0).toLowerCase() === String(c1).toLowerCase()) c1 = clubs[1].c2 || '#ffffff';
  // v113: los goles de un mismo jugador van en una línea («Cucho 11', 23'»): con muchos goles la lista empujaba fuera de la
  // pantalla los botones del descanso (lo cazó tests/scenarios.cjs)
  const sc = t => { const by = new Map(); for (const g of stats.goals) if (g.team === t) { const k = g.name || '—'; by.set(k, [...(by.get(k) || []), g.min + "'"]); }
    return [...by].map(([n, m]) => `<li><span>${esc(n)}</span><em>${m.join(', ')}</em></li>`).join('') || '<li class="none">Sin goles</li>'; };
  const team = t => `<div class="sx-t${t ? ' r' : ''}"><div class="sx-th"><img src="${crestURL(clubs[t], 40)}" alt=""><b>${esc(clubs[t].short)}</b></div><ul>${sc(t)}</ul></div>`;
  const rows = statRows().slice(0, nRows).map(([k, a, b]) => {
    const x = num(a), y = num(b), tot = x + y, bar = k !== 'Tarjetas' && tot > 0;
    return `<div class="sx-row"><b class="${x > y ? 'hi' : ''}">${a}</b><span>${k}</span><b class="${y > x ? 'hi' : ''}">${b}</b>${bar ? `<i class="sx-bar"><i style="width:${(x / tot * 100).toFixed(1)}%"></i></i>` : ''}</div>`;
  }).join('');
  return `${goals ? `<div class="sx-goals" style="--c0:${c0};--c1:${c1}">${team(0)}<div class="sx-mid">GOLES</div>${team(1)}</div>` : ''}<div class="sx-rows" style="--c0:${c0};--c1:${c1}">${rows}</div>`;
}
function showHT() {
  if (autoplay) return;
  $('htscore').textContent = clubs[0].short + ' ' + score[0] + ' - ' + score[1] + ' ' + clubs[1].short;
  $('htstats').innerHTML = endStatsHTML(5, score[0] + score[1] > 0);   // v109: mismas barras que el resumen final
  $('htm').classList.remove('hide'); htWait = true;   // no sigue solo: Continuar o Cambios
  for (const b of document.querySelectorAll('#httalk button')) { b.disabled = false; b.classList.remove('on'); }
  $('httalkres').textContent = 'Elige qué les dices en el vestuario';
}
// v55: charla del descanso. Según el marcador, cada tono sienta bien o mal: cambia la velocidad del 2º tiempo,
// la energía y, en la carrera, la moral del vestuario.
const TALKS = {
  exige: d => d < 0 ? [1.045, 0.06, 3, '🔥 ¡Reacción! Salen a morder.'] : d > 0 ? [0.98, 0, -2, '😒 No les ha gustado: se sienten injustamente criticados.'] : [1.02, 0.03, 1, '🔥 Salen con más intensidad.'],
  anima: d => d < -1 ? [1, 0.03, 0, '🙂 Lo agradecen, pero la cosa pinta mal.'] : [1.025, 0.05, 2, '🙌 Confianza a tope.'],
  calma: d => d > 0 ? [1.035, 0.08, 2, '😌 Cabeza fría: a mantener el resultado.'] : d < 0 ? [0.975, 0.05, -2, '😐 Les ves demasiado tranquilos…'] : [1.01, 0.08, 0, '😌 Descansan bien la cabeza.'],
};
function halftimeTalk(k) {
  const [v, e, mor, txt] = TALKS[k](score[0] - score[1]);
  talkSpd = v; for (const p of teams[0]) p.sta = Math.min(1, p.sta + e);
  if (mode === 'career' && Career.state && mor) Career.addMorale(mor);
  for (const b of document.querySelectorAll('#httalk button')) { b.disabled = true; b.classList.toggle('on', b.dataset.talk === k); }
  $('httalkres').textContent = txt + (v > 1 ? ' (+' + Math.round((v - 1) * 100) + '% ritmo)' : v < 1 ? ' (' + Math.round((v - 1) * 100) + '% ritmo)' : '');
  logEvent('talk', { k, v });
}
for (const b of document.querySelectorAll('#httalk button')) b.onclick = () => halftimeTalk(b.dataset.talk);
$('ht-go').onclick = () => { htWait = false; celebrate = Math.min(celebrate, 0.4); $('subm').classList.add('hide'); };
$('ht-subs').onclick = () => { subSel = null; renderSubs(); $('htm').classList.add('hide'); $('subm').classList.remove('hide'); };
const isComp = m => m === 'league' || m === 'cup' || m === 'champ';
function endMatch() {
  Sound.fx('applause', 4, 1.1);
  if (isComp(mode)) Comp.use(mode);
  if (isComp(mode) && Comp.isKO && !autoplay && !shootout && !lastPens && score[0] === score[1]) { startShootout(); return; }   // copa: empate → penaltis
  if (mode === 'career' && Career.isKO && !autoplay && !shootout && !lastPens && score[0] === score[1]) { startShootout(); return; }
  state = 'end'; setPiece = null; Sound.whistle(3); Sound.say('end', 3, ['c_end', null]);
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
    const hu = squads[0].filter(i => i.hurt).map(i => i.id); for (const i of squads[0]) delete i.hurt;
    const lines = Career.result(score[0], score[1], lastPens, sc, pl, hu) || [], st = Career.state;
    let head = '<b>Confianza de la directiva: ' + st.conf + '%</b>' + (lines.news ? ' · 📰 ' + lines.news + (lines.news === 1 ? ' noticia nueva' : ' noticias nuevas') : '') + '<br>';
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
    if (mode === 'my') $('reward').innerHTML = '+' + My.reward(score[0], score[1], { opp: selAway, tackles: sum('t'), passes: sum('pc'), shots: stats.shots[0], headers: stats.goals.filter(g => g.team === 0 && g.head).length, wasBehind, maxScorer: (() => { const by = {}; for (const g of stats.goals) if (g.team === 0 && g.name) by[g.name] = (by[g.name] || 0) + 1; return Math.max(0, ...Object.values(by)); })() }) + ' monedas · total ' + My.coins.toLocaleString('es-ES')
      + ' · '+walletMoney(My.lastGems,'gem')+ My.lastNotes.map(n => '<br><b>' + esc(n) + '</b>').join('') + '<br><small>Temporada: ' + My.season.pts + ' pts en ' + My.season.p + ' partidos · ' + (My.season.p ? My.pos + 'º de 8 · ' : '') + 'División ' + My.div + '</small>';
    else if (!isComp(mode) && mode !== 'event' && mode !== 'career') $('reward').innerHTML = ''; }
  if (!tut && !autoplay) setTimeout(() => Native.maybeAsk(), 2500);   // app: permiso de notificaciones tras el primer partido
  if (!tut) {   // logros: una vez cada uno, con monedas para Mi Equipo
    const by = {}; for (const g of stats.goals) if (g.team === 0 && g.name) by[g.name] = (by[g.name] || 0) + 1;
    const got = Ach.check({ match: true, gf: score[0], ga: score[1], win: score[0] > score[1] || !!(lastPens && lastPens[0] > lastPens[1]), wasBehind, maxScorer: Math.max(0, ...Object.values(by)),
      diff: DIFFS.indexOf(diff), weather: matchScene.weather, pens: lastPens, ...achX });
    const coins = got.reduce((a, x) => a + x.coins, 0); if (coins) My.addCoins(coins);
    if (got.length) $('reward').innerHTML += got.map(a => `<div class="achnew">${a.icon} Logro: <b>${esc(a.name)}</b>${a.coins ? ' · +' + a.coins + ' monedas' : ''}</div>`).join('');
  }
  $('stats').innerHTML = endStatsHTML();
  const all = [0, 1].flatMap(t => squads[t].filter(i => i.played).map(i => ({ i, t, r: rating(i, t) })));
  const best = all.slice().sort((a, b) => b.r - a.r || ((b.i.ms.g || 0) - (a.i.ms.g || 0)))[0];
  const mine = all.filter(a => a.t === 0).sort((a, b) => b.r - a.r);
  const col = r => (r >= 8 ? '#3ddc84' : r >= 6.5 ? '#ffd23c' : r >= 5.5 ? '#fff' : '#ff6b6b');
  $('mvp').innerHTML = (best ? `⭐ Jugador del partido: <b>${flagHTML(best.i)} ${esc(best.i.name)}</b> (${esc(clubs[best.t].short)}) · ${best.r.toFixed(1)}` : '') +
    `<div class="ratings">${mine.map(a => `<span>${a.i.pos} ${esc(a.i.name)} <em style="color:${col(a.r)}">${a.r.toFixed(1)}</em></span>`).join('')}</div>`;
  $('hud').classList.add('hide');
  // jugador del partido: antes del resumen, la cámara va a él y saluda a la grada (toca para saltar)
  const mp = best && !tut && (!navigator.webdriver || mvpTest) ? players.find(q => q.info === best.i && q.g.visible) : null;
  const stc = mode === 'champ' && Comp.use('champ').state;
  const next = () => {
    if (stc && stc.done && stc.champion && !tut && (!navigator.webdriver || mvpTest)) startTrophy();   // v54: campeón de Europa: ceremonia del trofeo
    else if (mp) startMvp(mp, best); else $('endm').classList.remove('hide');
  };
  if (!tut && !online && (!navigator.webdriver || mvpTest)) startFinal(next, best); else next();   // v101: pitido final con reacciones
}
// v101: PITIDO FINAL (como en la tele): el que gana lo celebra (brazos al cielo, saltos, baile), el que pierde se queda
// cabizbajo; con empate se dan la mano camino del centro. La cámara se acerca despacio al mejor del equipo que gana
// con el rótulo FINAL (resultado y goleadores). ~4 s; tocar salta. Después, el jugador del partido y el resumen.
let ftT = 0, ftNext = null, ftFocus = null, ftWin = -1;
const FT_T = 4.4;
function startFinal(next, best) {
  ftNext = next; ftT = 0; state = 'final'; introCut = ''; ball.owner = null; ball.vx = ball.vz = ball.vy = 0;
  ftWin = score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : lastPens ? (lastPens[0] > lastPens[1] ? 0 : 1) : -1;
  const vis = players.filter(q => q.g.visible && !q.sentOff);
  for (const q of vis) { q.kickT = q.passT = q.strikeT = q.swingK = q.skillT = q.slideT = q.diveT = q.stun = q.tackleT = 0; q.holdBall = q.holdThrow = false; }
  const CT = [6, 1, 0, 3, 7, 6, 0];
  vis.forEach((q, i) => { q.ftCele = ftWin >= 0 && q.team === ftWin; q.ftSad = ftWin >= 0 && q.team !== ftWin; if (q.ftCele) q.celeType = CT[i % CT.length]; });
  const pool = vis.filter(q => q.role !== 'GK' && (ftWin < 0 || q.team === ftWin));
  ftFocus = (best && pool.find(q => q.info === best.i)) || pool.sort((a, b) => ((b.info && b.info.ms && b.info.ms.g) || 0) - ((a.info && a.info.ms && a.info.ms.g) || 0))[0] || vis[0] || null;
  if (ftFocus) { ftFocus.z = clamp(ftFocus.z, -HW + 7, HW - 7); ftFocus.x = clamp(ftFocus.x, -HL + 8, HL - 8); }
  const sc = t => stats.goals.filter(g => g.team === t).map(g => esc(g.name) + ' ' + g.min + "'").join(', ');
  const g0 = sc(0), g1 = sc(1);
  $('mvpshow').innerHTML = `<small>${tr('FINAL DEL PARTIDO')}</small><b class="ftsc"><img src="${crestURL(clubs[0], 28)}" alt=""> ${esc(clubs[0].short)} ${score[0]} - ${score[1]} ${esc(clubs[1].short)} <img src="${crestURL(clubs[1], 28)}" alt=""></b>`
    + (lastPens ? `<span>${tr('Penaltis')} ${lastPens[0]}-${lastPens[1]}</span>` : '') + (g0 || g1 ? `<span class="ftg"><i>${g0 || '—'}</i><i>${g1 || '—'}</i></span>` : '');
  $('mvpshow').classList.remove('hide'); $('mvpshow').classList.add('ft');
  if (ftWin === 0 || (ftWin < 0 && score[0] > 0)) crowdJump = 3.5;
}
function endFinal() {
  if (state !== 'final') return; state = 'end';
  for (const q of players) { q.ftCele = q.ftSad = false; q.celebrating = q.dejected = false; }
  $('mvpshow').classList.add('hide'); $('mvpshow').classList.remove('ft');
  const n = ftNext; ftNext = null; ftFocus = null; if (n) n();
}
addEventListener('pointerdown', () => { if (state === 'final' && ftT > 0.8) endFinal(); if (state === 'cine' && cine && cine.t > 0.8) endCine(); }, true);
$('appealb').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pressAppeal(); });
addEventListener('keydown', e => { if ((e.key === 'v' || e.key === 'V') && appeal) pressAppeal(); });
function startTrophy() {
  const team = teams[0].filter(q => q.g.visible);
  trophyCap = team.filter(q => q.role !== 'GK').sort((a, b) => (b.info?.ovr || b.ovr || 0) - (a.info?.ovr || a.ovr || 0))[0] || team[0];
  if (!trophy) { trophy = buildTrophy(); trophy.scale.setScalar(1.15); scene.add(trophy); }
  trophyE = 0; state = 'trophy'; introCut = ''; ball.owner = null; ball.vx = ball.vz = ball.vy = 0; ball.y = -5;
  for (const q of players) { q.vx = q.vz = 0; q.kickT = q.passT = q.strikeT = q.swingK = q.skillT = q.slideT = q.diveT = q.stun = 0; q.waving = false; }
  for (const q of teams[1]) { q.x = clamp(q.x, -40, 40); q.z = clamp(q.z, -30, 30); if (Math.hypot(q.x, q.z) < 9) { const a = Math.atan2(q.z, q.x); q.x = Math.cos(a) * 10; q.z = Math.sin(a) * 10; } }
  $('mvpshow').innerHTML = `<small>COPA DE EUROPA</small><b>🏆 ¡CAMPEONES DE EUROPA!</b><span><img src="${crestURL(clubs[0], 28)}" alt=""> ${esc(clubs[0].name)}</span>`;
  $('mvpshow').classList.remove('hide'); $('mvpshow').classList.add('top'); Sound.anthem(1); show.fountain(-6, 4, 2.5); show.fountain(6, 4, 2.5);
}
function endTrophy() {
  if (state !== 'trophy') return; state = 'end'; Sound.stopAnthem();
  if (trophy) trophy.visible = false; for (const q of players) { q.lifting = 0; q.trophyCele = false; }
  trophyCap = null; $('mvpshow').classList.add('hide'); $('mvpshow').classList.remove('top'); $('endm').classList.remove('hide');
}
addEventListener('pointerdown', () => { if (state === 'trophy' && trophyE > 4) endTrophy(); }, true);
let mvpP = null, mvpT = 0, mvpTest = false;
function startMvp(p, best) {
  mvpP = p; mvpT = 4.2; state = 'mvp'; ball.owner = null; ball.vx = ball.vz = ball.vy = 0; ball.y = -5;
  for (const q of players) { q.vx = q.vz = 0; q.kickT = q.passT = q.strikeT = q.swingK = q.skillT = q.slideT = q.diveT = q.stun = 0; }
  const sz = Math.sign(p.z) || 1; p.z = clamp(p.z, -HW + 6, HW - 6);
  $('mvpshow').innerHTML = `<small>JUGADOR DEL PARTIDO</small><b>${flagHTML(best.i)} ${esc(best.i.name)}</b><span><img src="${crestURL(clubs[best.t], 28)}" alt=""> ${esc(best.i.pos)} · <em>${best.r.toFixed(1)}</em></span>`;
  $('mvpshow').classList.remove('hide'); crowdJump = 3; Sound.roar && Sound.roar();
}
function endMvp() { if (state !== 'mvp') return; state = 'end'; if (mvpP) mvpP.waving = false; mvpP = null; $('mvpshow').classList.add('hide'); $('endm').classList.remove('hide'); }
addEventListener('pointerdown', () => { if (state === 'mvp' && mvpT < 3.6) endMvp(); }, true);
let prevState = 'play';
// hard: además olvida los dedos puestos (pausa, llamada, otra app); si no, el pulgar del joystick sigue valiendo al reanudarse
function clearInput(hard = false) {
  if (curSlot === 0) resetControls(!hard); else { input.x = input.z = 0; input.press = input.sprint = input.jockey = input.sprintBtn = false; }
  shootHeld=passHeld=false; shootPow=passPow=0;
  // hard es algo de este móvil (pausa, aviso): lo que esté haciendo el otro jugador online no se toca
  if (!hard) for (const sl of slots) if (sl && sl !== slots[curSlot]) { sl.longHeld = false; sl.shootHeld = sl.passHeld = false; sl.shootPow = sl.passPow = 0; sl.firstTime = null; sl.actQ.clear(); }
  firstTime = null; longHeld = false; actQ.clear(null, 'cleared', simT); for (const q of players) if (!hard || q.team === curSlot) q.recvAssist = 0;   // ninguna acción en cola sobrevive a un saque, falta o pausa
}
addEventListener('blur',()=>{ clearInput(true); pauseGame(); });
function pauseGame() { if (online && online.live) { clearInput(true); $('pausem').classList.remove('hide'); return; } if (state !== 'play' && state !== 'freeze') return; clearInput(true); prevState = state; state = 'pause'; $('pausem').classList.remove('hide'); }
$('restart-next').onclick=cycleRestartReceiver;
$('restart-wall').onclick=()=>{ if (cycleWall()) buzz(15); };   // v79: barrera de 2 a 5
$('pause').onclick = pauseGame;
$('resume').onclick = () => { if (online && online.live) { $('pausem').classList.add('hide'); return; } state = prevState; $('pausem').classList.add('hide'); $('subm').classList.add('hide'); };
const toMenu = () => {
  if (online) onlineReset();
  if (tacticBefore) { tactic = tacticBefore; tacticBefore = null; }
  if (state === 'trophy') endTrophy(); Sound.stopAnthem(); show.clear(); show.finalDress(false); europaFinal = false;
  clearInput(); restart=null; autoplay=false; state = 'menu'; ['hud', 'htm', 'intro', 'trainbar'].forEach(id => $(id).classList.add('hide'));
  if (mode === 'train') { mode = 'quick'; train = null; }
  document.body.classList.remove('blitz'); $('blitzend').classList.add('hide');
  shootout = null; drawShootout();
  applyWeather('noche'); document.body.classList.remove('playing', 'training'); Music.setMatch(false); placeAll(0); state = 'menu'; go('home');
};
$('quit').onclick = toMenu; $('tomenu').onclick = toMenu;
$('share-goal').onclick = shareGoal; $('end-share').onclick = shareGoal;
$('again').onclick = () => (mode === 'my' ? myMatch() : mode === 'career' ? (toMenu(), openCareer()) : isComp(mode) ? (toMenu(), openComp(mode)) : mode === 'event' ? (toMenu(), go('evm')) : quickMatch());

// --- Inicio ---
// ---------- Plantillas: cada club con su once en el campo (sólo para ver; 4-4-2, el orden de los datos) ----------
let sqLg = 0, sqClub = null;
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
function openComp(kind) { compKind = kind; Comp.use(kind); renderComp(); go('compm'); }
// ---------- Modo carrera (js/career.js): temporadas, directiva, plantilla que evoluciona y fichajes ----------
let carTab = 'temp', carSel = null, carSign = null, carMsg = '';
function openCareer() { carTab = 'temp'; carSel = carSign = null; renderCareer(); go('carm'); }
$('t-career').onclick = openCareer;
$('t-ach').onclick = showAchievements;
$('carview').addEventListener('click', e => {
  const t = e.target.closest('button, .mc'); if (!t) return;
  if (t.id === 'car-start') { Career.start(+$('car-club').value); carTab = 'temp'; renderCareer(); }
  else if (t.id === 'car-new' || (t.id === 'car-quit' && confirm('¿Abandonar la carrera? Se borra todo su progreso.'))) { Career.quit(); renderCareer(); }
  else if (t.id === 'car-next') { Career.nextSeason(); carTab = 'temp'; renderCareer(); }
  else if (t.id === 'car-play') { const nx = Career.next(); if (!nx) return; mode = 'career'; selHome = nx.me; selAway = nx.rival; openPrem('carm'); }
  else if (t.dataset.dec) { const r = Career.decide(t.dataset.dec); if (r) carMsg = r; renderCareer(); }
  else if (t.dataset.train) { Career.setTrain(t.dataset.train); carMsg = { fis: 'Semana de físico: cansan menos y recuperan antes.', tac: 'Semana táctica: +1 a todo el equipo en el próximo partido.', tec: 'Semana de técnica: los jóvenes pueden progresar.' }[t.dataset.train]; renderCareer(); }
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
// v54: brillo que cruza las fichas del menú de inicio, escalonado
document.querySelectorAll('#home .tile').forEach((t, i) => { const sh = document.createElement('span'); sh.className = 'tile-sheen'; sh.setAttribute('aria-hidden', 'true'); sh.style.setProperty('--sd', (i * 0.85) + 's'); t.appendChild(sh); });
$('t-events').onclick = () => go('evm');
$('compview').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  Comp.use(compKind);
  if (t.id === 'comp-start') { Comp.start(compKind, +$('comp-club').value); renderComp();
    if (compKind === 'champ' && !navigator.webdriver) { Sound.init(); Sound.anthem(0.7); showDraw(Comp.state, CLUBS, crestURL, () => Sound.stopAnthem()); } }   // v54: sorteo animado con el himno
  else if (t.id === 'comp-quit') { if (Comp.state.done || confirm('¿Abandonar la competición?')) { Comp.quit(); renderComp(); } }
  else if (t.id === 'comp-play') { const nx = Comp.next(); if (!nx) return; mode = compKind; selHome = nx.me; selAway = nx.rival; openPrem('compm'); }
});
$('evview').addEventListener('click', e => {
  const b = e.target.closest('[data-ev]'); if (!b) return;
  const ev = Events.get(b.dataset.ev); curEvent = ev.id; mode = 'event';
  selHome = +$('ev-club').value; selAway = Events.rival(ev, selHome); openPrem('evm');
});
$('h-set').onclick = () => go('setm');
$('t-music').onclick=()=>Music.toggle();
$('t-train').onclick = () => { renderTrain(); go('trainm'); };
$('trlist').addEventListener('click', e => { const b = e.target.closest('[data-dr]'); if (b) startTraining(+b.dataset.dr); });
$('tr-again').onclick = () => { if (train && !train.blitz) trainReset(); };
$('t-blitz').onclick = () => startBlitz();
$('bz-again').onclick = () => startBlitz();
$('bz-exit').onclick = () => toMenu();
$('tr-list').onclick = () => { const bz = train && train.blitz; toMenu(); if (!bz) { renderTrain(); go('trainm'); } };
addEventListener('keydown', e => { if (train && !train.blitz && (e.key === 'r' || e.key === 'R') && (state === 'play' || state === 'freeze' || state === 'goal')) trainReset(); });
// Jugar de Mi Equipo = partido de liga contra un rival de tu división (directo a la previa)
const openMyTab = tab => { go(null); openMy(() => { mode = 'my'; selAway = My.rival(); openPrem('home'); }, () => { renderPick(); if ($('mym').classList.contains('hide')) go('home'); }, tab); };
$('mybtn').onclick = () => openMyTab('club');
$('t-packs').onclick = () => openMyTab('packs');
$('t-market').onclick = () => openMyTab('market');

// --- Rejilla de clubes (elegir rival y editar nombres) ---
const gridLg = { rv: 0 };
for (const k of ['rv']) {
  $(k + 'tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { gridLg[k] = +b.dataset.l; renderClubGrid(k); } });
  $(k + 'grid').addEventListener('click', e => {
    const b = e.target.closest('[data-ci]'); if (!b) return;
    mode = 'my'; selAway = +b.dataset.ci; openPrem('rivalm');
  });
}
$('rv-rand').onclick = () => { mode = 'my'; selAway = My.rival(true); openPrem('rivalm'); };
// --- Previa: alineaciones, dificultad y duración ---
let premBack = 'menu';
// previa: alineación en el campo con cartas y caras (las dos), con la media del once
function lineupHTML(club, list) {
  return `<h4><img src="${crestURL(club, 48)}" alt="">${esc(club.name)}</h4>` +
    list.slice(0, 11).map(p => `<div><span>${p.pos}</span><span>${p.num} ${flagHTML(p)} ${esc(p.name)}</span><b>${p.ovr}</b></div>`).join('') +
    `<div><span></span><span><small>Banquillo: ${list.length - 11}</small></span><b></b></div>`;
}
$('pm-back').onclick = () => go(premBack);
$('play').onclick = () => { mode = 'quick'; openPrem('menu'); };
$('kickoff').onclick = () => startMatch();
$('tactic').value=tactic; $('camera-mode').value=cameraMode; $('clima').value=weatherPref;
$('mental').onclick=cycleMental;
$('clima').onchange=e=>{ weatherPref=e.target.value; try{localStorage.setItem('gl_clima',weatherPref);}catch(_){} };
$('form-sel').innerHTML = '<option value="auto">Del entrenador</option>' + FORM_NAMES.map(n => `<option>${n}</option>`).join(''); $('form-sel').value = FORMS[userForm] ? userForm : 'auto';
$('form-sel').onchange = e => { userForm = e.target.value; try { localStorage.setItem('gl_form', userForm); } catch (_) {} if (!$('prem').classList.contains('hide') && mode !== 'my') openPrem(premBack); };
$('tactic').onchange=e=>{ tactic=e.target.value; try{localStorage.setItem('gl_tactic',tactic);}catch(_){} };
// plan de juego durante el partido (pausa): también "al ataque" y "encerrarse", sólo para este partido
const TAC_CYCLE=['balanced','possession','counter','allout','park'];
const showTac=()=>{const n=document.getElementById('tacname');if(n)n.textContent=TACTICS[tactic].name;};
showTac();document.getElementById('pause').addEventListener('click',showTac);
$('taccycle').onclick=()=>{tactic=TAC_CYCLE[(TAC_CYCLE.indexOf(tactic)+1)%TAC_CYCLE.length];showTac();if(TAC_CYCLE.indexOf(tactic)<3){$('tactic').value=tactic;try{localStorage.setItem('gl_tactic',tactic);}catch(_){}}flash('PLAN: '+TACTICS[tactic].name.toUpperCase(),900);};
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
bindCelebrations();
const CELE_BTN = { passDown: 5, shootDown: 4, cross: 6, long: 7, skill: 1 };
$('o-snd').onclick = () => { Sound.init(); Sound.setSound(!Sound.on); syncOpts(); };
$('o-voice').onclick = () => { Sound.init(); Sound.setVoice(Sound.voice === 'off' ? 'duo' : 'off'); syncOpts(); if (Sound.voice !== 'off') setTimeout(() => Sound.say('goal', 3, ['c_goal', null]), 900); };
function setLowDetail(on) { lowDetail = on; { const sh = !on && !(weakDevice && quality === 'auto'); matchScene.setShadows(sh, quality === 'media' ? 1024 : 2048); shadowMat.opacity = sh ? 0.6 : 1; } setStandsVisible(!on); show.low = on; document.body.classList.toggle('lowfx', on || weakDevice && quality === 'auto'); }
// Medidor de FPS (Ajustes): media de 0,5 s arriba a la izquierda; en rojo si baja de 30
const fpsEl = document.createElement('div'); fpsEl.id = 'fpsm'; fpsEl.className = 'hide'; document.body.appendChild(fpsEl);
const fpsM = { t: 0, n: 0 };
function fpsTick(dt) {
  if (!fpsOn && !perfOn) return; fpsM.t += dt; fpsM.n++;
  if (fpsM.t >= 0.5) {
    const f = Math.round(fpsM.n / fpsM.t); let txt = f + ' FPS' + (lowDetail ? ' · ahorro' : '');
    if (perfOn) { const q = perf.stats(), ri = renderer.info.render;   // v116: panel de rendimiento
      txt += ' · p95 ' + q.p95 + ' ms · tirones ' + q.jank + '\nsim ' + q.simAvg + ' ms · dibujo ' + q.renAvg + ' ms\n' + ri.calls + ' llamadas · ' + Math.round(ri.triangles / 1000) + 'k tri · ' + pr + '×' + (q.latN ? '\nentrada ≈ ' + q.latAvg + ' ms' : '') + (q.netN ? ' · red ' + q.netAvg + ' ms' : ''); }
    fpsEl.textContent = txt; fpsEl.classList.toggle('bad', f < 30); fpsEl.classList.toggle('perf', perfOn); fpsM.t = fpsM.n = 0; }
}
function setFps(on) { fpsOn = on; try { localStorage.setItem('gl_fps', on ? '1' : '0'); } catch (_) {} fpsEl.classList.toggle('hide', !on && !perfOn); }
function setPerf(on) { perfOn = on; try { localStorage.setItem('gl_perf', on ? '1' : '0'); } catch (_) {} fpsEl.classList.toggle('hide', !on && !fpsOn); $('perf-report').classList.toggle('hide', !on); if (on) perf.reset(); }
setFps(fpsOn); setPerf(perfOn);
$('o-fps').onclick = () => { setFps(!fpsOn); syncOpts(); };
$('o-perf').onclick = () => { setPerf(!perfOn); syncOpts(); };
// tiempo desde el toque hasta el siguiente fotograma dibujado (estimación: no incluye lo que tarda la pantalla)
for (const ev of ['pointerdown', 'touchstart', 'keydown']) window.addEventListener(ev, () => { if (perfOn) perf.input(performance.now()); }, { capture: true, passive: true });
function perfInfo() {
  const ri = renderer.info, c = renderer.domElement; let gpu = '';
  try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch (_) {}
  let version = ''; try { version = 'v' + (new URL(import.meta.url).searchParams.get('v') || '?'); } catch (_) {}
  return { version, date: new Date().toLocaleString(), calls: ri.render.calls, tris: ri.render.triangles, textures: ri.memory.textures, res: c.width + '×' + c.height, pr, quality, lowDetail, cap: CAPNAME[fpsCap],
    players: players.filter(q => q.g && q.g.visible !== false).length, ua: navigator.userAgent, screen: screen.width + '×' + screen.height, dpr: devicePixelRatio, cores: navigator.hardwareConcurrency, mem: navigator.deviceMemory, gpu };
}
$('perf-report').onclick = () => { $('perf-text').textContent = perfReport(perf.stats(), perfInfo()); $('perf-copy').textContent = 'Copiar'; $('perfm').classList.remove('hide'); };
$('perf-close').onclick = () => $('perfm').classList.add('hide');
$('perf-copy').onclick = async () => { const t = $('perf-text').textContent; try { await navigator.clipboard.writeText(t); $('perf-copy').textContent = '¡Copiado!'; } catch (_) { const r = document.createRange(); r.selectNodeContents($('perf-text')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); $('perf-copy').textContent = 'Seleccionado: copia con el menú'; } };
$('perf-share').onclick = async () => { const t = $('perf-text').textContent; if (navigator.share) { try { await navigator.share({ title: 'ER27 · rendimiento', text: t }); } catch (_) {} } else $('perf-copy').onclick(); };
$('perf-share').classList.toggle('hide', !navigator.share);
$('o-cap').onclick = () => { fpsCap = CAPS[(CAPS.indexOf(fpsCap) + 1) % CAPS.length]; try { localStorage.setItem('gl_cap', fpsCap); } catch (_) {} syncOpts(); };
function setQuality(q) {
  quality = q; try { localStorage.setItem('gl_q', q); } catch (_) {}
  pr = prFor(q); renderer.setPixelRatio(pr); resize(); setLowDetail(q === 'baja');
}
setLowDetail(quality === 'baja');
$('o-q').onclick = () => { setQuality(QUALS[(QUALS.indexOf(quality) + 1) % QUALS.length]); syncOpts(); };
// v117: joystick (se guarda en 'gl_joy'; al cambiar de tipo, el editor recoloca el círculo)
const cycleJoy = (k, list) => () => { setJoyOpts({ [k]: list[(list.indexOf(joyOpts()[k]) + 1) % list.length] }); applyLayout(); syncOpts(); };
$('o-joy').onclick = cycleJoy('mode', JOY_MODES); $('o-sens').onclick = cycleJoy('sens', JOY_SENS); $('o-dead').onclick = cycleJoy('dead', JOY_DEAD); $('o-scheme').onclick = cycleJoy('scheme', JOY_SCHEMES); $('o-rim').onclick = cycleJoy('rim', [false, true]);
$('o-lay').onclick = () => { $('setm').classList.add('hide'); openLayoutEditor(() => go('setm')); };
setupLayout();
$('o-notif').onclick = async () => { await Native.setEnabled(!Native.on); syncOpts(); };
$('o-cine').onclick = () => { cineOn = !cineOn; try { localStorage.setItem('gl_cine', cineOn ? '1' : '0'); } catch (_) {} syncOpts(); };
$('o-vib').onclick = () => { vibOn = !vibOn; try { localStorage.setItem('gl_vib', vibOn ? '1' : '0'); } catch (_) {} buzz(30); syncOpts(); };
$('o-mus').onclick=()=>{Music.toggle();syncOpts();};
$('o-musvol').oninput=e=>{Music.start();Music.setOpt('vol',+e.target.value/100);syncOpts();};
$('o-musm').onclick = () => { Music.setOpt('match', !Music.opts.match); syncOpts(); };

// Banda sonora original fija; solo se ajustan volumen, silencio y música en partido.
Music.init(()=>{renderHome();if(!$('setm').classList.contains('hide'))syncOpts();}).catch(()=>{});
// iOS sólo deja sonar audio tras un toque
addEventListener('pointerdown', () => { if (state === 'menu') Music.start(); }, { once: false, passive: true });

// Selección de equipos (flechas dentro de la liga; botón para cambiar de liga)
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
$('sq0').onclick = () => showSquad(0); $('sq1').onclick = () => showSquad(1);
$('sqclose').onclick = () => $('squadm').classList.add('hide');
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(true); pauseGame(); } });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('contextmenu', e => e.preventDefault());

// Escena de fondo en el menú
placeAll(0); state = 'menu';
let last = performance.now(), fpsAcc = 0, fpsN = 0, accumulator = 0; loop.good = 0; loop.warm = 0; const menuFps = { t: 0, n: 0 };
const FIXED_DT=1/60;
let labHold = false, labCam = null;   // labCam: { pos:[x,y,z], look:[x,y,z] } para fotos de modelos
function loop(now) {
  // v110: con límite de FPS, se salta el fotograma si no ha pasado su tiempo (la física recupera el tiempo después)
  if (fpsCap !== 'max' && now - (loop.lastDraw || 0) < 1000 / +fpsCap - 1.5) { requestAnimationFrame(loop); return; }
  loop.lastDraw = now;
  const dt = Math.min(0.15, (now - last) / 1000); last = now;
  idleTick(now);
  if (hitStop > 0) hitStop -= dt;
  accumulator=labHold ? 0 : Math.min(accumulator+dt*(hitStop > 0 ? 0.1 : 1)*(Admin.on&&Admin.flags.slow&&(state==='play'||state==='freeze')?0.45:1),0.15);   // admin: cámara lenta    // labHold: pruebas visuales, dibuja sin simular
  const netHold = onlineGuest() || (onlineHost() && (online.wait || online.selfWait));   // invitado: no simula; anfitrión: espera si el amigo se cae
  if (onlineGuest()) { accumulator = 0; guestTick(dt); }
  let stepped = false; const tSim0 = perfOn ? performance.now() : 0;
  while(!netHold && accumulator>=FIXED_DT) {
    snapPrev(); stepped = true;
    update(FIXED_DT);
    if (state === 'play' || (state === 'goal' && celebrate > 2.2)) record(FIXED_DT);
    accumulator-=FIXED_DT;
  }
  if (netHold && !onlineGuest()) accumulator = 0;
  if (stepped) markCur();
  if (onlineHost() && now - online.lastSt > 50) { online.lastSt = now; online.net.send('st', hostSnap()); }
  const tRen0 = perfOn ? performance.now() : 0;
  render(dt); fpsTick((now - (loop.lastFrame || now)) / 1000);
  if (perfOn) { const t1 = performance.now(); perf.presented(t1); if ((state === 'play' || state === 'freeze' || state === 'goal') && loop.lastFrame) perf.frame(now - loop.lastFrame, tRen0 - tSim0, t1 - tRen0); }
  // en el menú también: si las animaciones CSS lo atascan (<28 FPS sostenidos), se quitan
  if (state !== 'play' && quality === 'auto' && !document.body.classList.contains('lowfx') && !document.hidden) {
    menuFps.t += (now - (loop.lastFrame || now)) / 1000; menuFps.n++;
    if (menuFps.t > 4) { if (menuFps.n / menuFps.t < 28 && menuFps.t < 6) document.body.classList.add('lowfx'); menuFps.t = menuFps.n = 0; }
  }
  // Calidad automática. v110: no cuenta los 2 s tras volver al juego (se compilan sombreadores y cargan texturas) ni los
  // tirones sueltos de más de 0,1 s (no son falta de potencia): antes un solo tirón al empezar bajaba la resolución
  // para todo el partido. Y si va sobrado 15 s seguidos, recupera un escalón (nunca el que ya fue lento).
  if (state === 'play') {
    if (loop.prevPlay !== true) { fpsAcc = 0; fpsN = 0; loop.warm = now + 2000; }
    const fd = (now - (loop.lastFrame || now)) / 1000;
    if (now > loop.warm && fd < 0.1) { fpsAcc += fd; fpsN++; }
    if (fpsAcc > 2.5) {
      const avg = fpsAcc / fpsN, slow = fpsCap === '30' ? 1 / 26 : 1 / 38;
      if (quality === 'auto' && avg > slow) {
        loop.good = 0;
        if (pr > 1) { loop.badPr = Math.min(loop.badPr ?? Infinity, pr); pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); resize(); }
        else if (!lowDetail) setLowDetail(true);     // ya a 1×: quitar gradas y jueces de línea
      } else if (quality === 'auto' && fpsCap !== '30' && avg < 1 / 56) {
        if (++loop.good >= 6 && pr + 0.25 < Math.min(prFor(quality) + 0.01, loop.badPr ?? Infinity)) { pr += 0.25; renderer.setPixelRatio(pr); resize(); loop.good = 0; }
      } else loop.good = 0;
      fpsAcc = 0; fpsN = 0;
    }
  }
  loop.prevPlay = state === 'play';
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
const ONLINE_ACTIONS = new Set(['passDown', 'passUp', 'shootDown', 'shootUp', 'long', 'cross', 'skill', 'switch', 'tackle', 'press', 'jockey', 'cancel']);
const onlineSync = createOnlineSync({ roster, ball, clamp });
function hostSnap() {
  return onlineSync.snapshot({
    state: state === 'pause' ? prevState : state, clock, half, flip, score, ctrl: slots[1] && slots[1].ctrl,
    setPiece, restart, focus: state === 'goal' ? celebrant : state === 'mvp' ? mvpP : null, replayAngle: replay.angle,
  });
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
let gFinal = null, gShown = false, lastSendIn = 0, lastIn = '';
function applyGuestState(D) {
  // estado del partido
  if (D.s !== state) {
    if (state === 'intro' && D.s !== 'intro') { $('intro').classList.add('hide'); $('hud').classList.remove('hide'); }
    if (D.s === 'replay') $('banner').classList.remove('on');
    state = D.s === 'pause' ? 'play' : D.s;
  }
  clock = D.c; half = D.h; flip = D.f; setPiece = D.sp || null; replay.angle = D.ra;
  if (score[0] !== D.sc[0] || score[1] !== D.sc[1]) { score = D.sc.slice(); updateScore(); }
}
function guestTick(dt) {
  const D = onlineSync.interpolate(dt, applyGuestState);
  if (!D) return;
  ctrl = roster[D.k] || null;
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
  const { focus, restart } = onlineSync;
  const m = cameraFrame({ ...s, ball: mir(ball), ctrl: mir(ctrl), focus: mir(focus), shooter: null,
    restart: restart && { taker: mir(restart.taker), selection: mir(restart.selection) }, attackDir: -dirOf(1) });
  return { pos: [-m.pos[0], m.pos[1], -m.pos[2]], look: [-m.look[0], m.look[1], -m.look[2]] };
}
function guestAction(kind, on, style) {
  if (!ONLINE_ACTIONS.has(kind)) return;
  let st = style;
  if (st && typeof st === 'object' && camRel && Number.isFinite(st.x)) { const x = st.x, z = st.z; st = { ...st, x: r2(x * camRel.rx + z * camRel.fx), z: r2(x * camRel.rz + z * camRel.fz) }; }
  online.net.send('ac', { k: kind, on: !!on, st: st == null ? null : st });
  // PRESIÓN y CONTENER viajan con el joystick (cada 'in'): sin guardarlos aquí, el siguiente 'in' los apagaba en el anfitrión
  const own = ball.owner && ball.owner === ctrl;
  if (kind === 'long') input.press = !!on && !own; if (kind === 'cross') input.jockey = !!on && !own;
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
  if (m.k === 'cancel') { if (typeof m.st === 'string') withSlot(1, () => cancelControl(m.st)); return; }
  let st = m.st;
  if (st && typeof st === 'object') st = { move: typeof st.move === 'string' ? st.move.slice(0, 12) : undefined, x: clamp(+st.x || 0, -1, 1), z: clamp(+st.z || 0, -1, 1) };
  else if (typeof st !== 'string') st = null;
  withSlot(1, () => action(m.k, !!m.on, st));
}
// ---- pantalla Online y conexión ----
function openOnline() {
  if (STORE) return;   // la app de tienda no se conecta a ningún servidor
  const sel = $('on-team');
  if (!sel.options.length) sel.innerHTML = CLUBS.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('');
  sel.value = String(selHome);
  try { $('on-name').value = localStorage.getItem('er_on_name') || ''; } catch (_) {}
  $('on-pick').classList.remove('hide'); $('on-wait').classList.add('hide'); onStatus('');
  $('onlinem').classList.remove('hide');
}
function onlineReset() {
  if (online && online.net) online.net.leave();
  wrapSounds(false); online = null; slots[1] = null; curSlot = 0; onlineSync.reset(); gFinal = null; gShown = false; netMsg('');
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
  // v68: la conexión se corta (cobertura, app en segundo plano): el anfitrión para el partido y los dos esperan a que
  // vuelva sola (online.js reintenta 18 s); sólo si no vuelve llega 'close'
  net.on('reconnecting', () => { if (!online) return; online.selfWait = true; netMsg('Conexión perdida… reconectando'); });
  net.on('reconnected', () => { if (!online) return; online.selfWait = false; netMsg(''); });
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
    net.on('in', m => { if (perfOn) perf.netMsg(performance.now()); hostIn(m); }); net.on('ac', hostAc);
  } else {
    onStatus('Conectado. Esperando a tu amigo…');
    net.on('cfg', m => {
      if (!online) return;
      if (online.live && m.r) { gFinal = null; gShown = false; onlineSync.reset(false); $('rematch').classList.add('hide'); $('endm').classList.add('hide'); startMatch(); }
      if (!online.live) {
        selHome = clamp(+m.h || 0, 0, CLUBS.length - 1); selAway = clamp(+m.a || 0, 0, CLUBS.length - 1); mode = 'quick';
        if (typeof m.w === 'string') weatherPref = m.w;
        online.live = true; $('onlinem').classList.add('hide'); startMatch();
      }
      if (Array.isArray(m.n)) m.n.forEach((l, t) => Array.isArray(l) && l.forEach((nm, i) => { const p = teams[t] && teams[t][i]; if (p && typeof nm === 'string') p.name = nm.slice(0, 24); }));
    });
    net.on('st', d => { if (online && online.live) { onlineSync.receive(d); if (perfOn) perf.netMsg(performance.now()); } });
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

window.__game = { get simClock() { return clock; }, get net() { return { online, slots, curSlot, gSnaps: onlineSync.frameCount }; }, weather: () => matchScene.weather, applyWeather, step(seconds) { for(let i=0;i<Math.min(600,Math.ceil(seconds*60));i++){update(1/60);if(state==='play'||state==='goal')record(1/60);} }, get diagnostics(){ return { models:modelResources(), drawCalls:renderer.info.render.calls, triangles:renderer.info.render.triangles, textures:renderer.info.memory.textures, cameraMode, tactic }; }, sim(sec, di) { if (di != null) diff = DIFFS[di]; passCount = 0; saveCount = 0; autoplay = true; ctrl = null; let turn = 0, lastOT = -1, lastSP = null; const tm = {}, sp = {}; const zone = [0, 0, 0]; const n = sec * 60, ev = []; let lastB = { x: 0, z: 0 }, still = 0, lastState = state, stT = 0;
    for (let i = 0; i < n; i++) { update(1 / 60); if (state === 'goal' || state === 'replay') { if (state === 'replay') endReplay(); }
      const mv = Math.hypot(ball.x - lastB.x, ball.z - lastB.z); lastB = { x: ball.x, z: ball.z }; still = mv < 0.002 ? still + 1 / 60 : 0;
      if (still > 8) { ev.push({ t: clock.toFixed(1), stuck: state, owner: ball.owner && (ball.owner.team + ball.owner.role), set: setPiece, x: ball.x.toFixed(1), z: ball.z.toFixed(1), y: ball.y.toFixed(2) }); still = 0; }
      if (state !== lastState) { lastState = state; stT = 0; } else stT += 1 / 60; if (stT > 12 && state !== 'play' && state !== 'end') { ev.push({ t: clock.toFixed(1), longState: state, set: setPiece }); stT = 0; }
      const ot = ball.owner ? ball.owner.team : -1; if (ot >= 0 && ot !== lastOT) { turn++; lastOT = ot; }
      if (ball.owner) { const dx = ball.x * dirOf(ball.owner.team); zone[dx < -17 ? 0 : dx < 17 ? 1 : 2]++; }
      tm[state] = (tm[state] || 0) + 1 / 60; if (state === 'play') { const k = ball.owner ? (ball.owner.role === 'GK' ? 'gk' : 'own') : 'loose'; tm[k] = (tm[k] || 0) + 1 / 60; } if (setPiece && setPiece !== lastSP) { sp[setPiece] = (sp[setPiece] || 0) + 1; } lastSP = setPiece;
      if (state === 'end') break; }
    for (const k in tm) tm[k] = tm[k] | 0;
    return { ev, score, clock, state, stats, turn, zone, tm, sp, passes: passCount, saves: saveCount }; }, shotLab(n, gkv, o = {}) { // pruebas: tiros aislados contra el portero rival (o: min/max distancia, human: tiro de jugador humano, pow; v114: ai = apunta y golpea como la IA en partido, cpu = tira el equipo rival)
      const r = { goal: 0, save: 0, off: 0, onT: 0, catch: 0, parry: 0 }; autoplay = !o.human; ctrl = null;
      for (let k = 0; k < n; k++) {
        state = 'play'; setPiece = null; clock = 30; half = 1; const T = o.cpu ? 1 : 0, d = dirOf(T), gk = teams[1 - T].find(q => q.role === 'GK'), sh = teams[T].find(q => q.role === 'FW');
        if (gkv != null) gk.info.gk = gkv;
        for (const q of players) { q.x = -d * 45 + rnd(-3, 3); q.z = rnd(-20, 20); q.vx = q.vz = 0; q.diveT = q.getUpT = q.stun = 0; q.holdBall = false; }
        gk.x = d * (HL - 0.8); gk.z = 0; gk.face = d > 0 ? Math.PI : 0; gk.react = 0;
        sh.x = d * (HL - rnd(o.min ?? 12, o.max ?? 26)); sh.z = rnd(-14, 14) * (o.max > 26 ? 0.8 : 1); sh.immune = 1;
        ball.owner = null; takeBall(sh); ball.x = sh.x; ball.z = sh.z; ball.y = R;
        for (let i = 0; i < 40; i++) { update(1 / 60); }
        ball.x = sh.x + d * 0.3; ball.z = sh.z; ball.y = R; ball.owner = sh;
        const sc0 = score[T], sv0 = saveCount, dg = Math.hypot(d * HL - sh.x, sh.z);
        if (o.ai) doShot(sh, o.pow ?? clamp(dg / 26, 0.35, 0.9) + rnd(-0.1, 0.1), aiAim(sh, gk, dg)); else doShot(sh, o.pow ?? rnd(0.3, 1), o.human ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.6, 1) : rnd(-1, 1));
        const tg = (d * HL - ball.x) / ball.vx, zg = ball.z + ball.vz * tg, yg = ball.y + ball.vy * tg - G * tg * tg / 2, onT = Math.abs(zg) < GOAL_W && yg < GOAL_H && yg > 0;
        if (onT) r.onT++;
        let res = 'off';
        for (let i = 0; i < 200; i++) { update(1 / 60); if (score[T] > sc0) { res = 'goal'; break; } if (saveCount > sv0) { res = 'save'; if (ball.owner === gk) r.catch++; break; } if (ball.owner || Math.abs(ball.x) > HL + 1) break; }
        r[res]++; score[T] = sc0;
      }
      state = 'play'; return r; },
    passLab(n, pasv, o = {}) { // pruebas (v114): pases aislados de un centrocampista a un delantero a distancia D (o: d, lofted, def = rival cerca de la línea, press = rival encima del pasador)
      const r = { ok: 0, cut: 0, miss: 0, err: 0 }; autoplay = true; ctrl = null;
      for (let k = 0; k < n; k++) {
        state = 'play'; setPiece = null; clock = 30; half = 1; const d = dirOf(0), p = teams[0].find(q => q.role === 'MF'), t = teams[0].find(q => q.role === 'FW'), opp = teams[1].find(q => q.role === 'DF');
        if (pasv != null) p.info.pas = pasv;
        for (const q of players) { q.x = rnd(-40, 40); q.z = q.team ? 31 : -31; q.vx = q.vz = 0; q.diveT = q.getUpT = q.stun = q.slideT = q.tackleT = 0; q.holdBall = false; }
        const D = o.d ?? 25, a = (d > 0 ? 0 : Math.PI) + rnd(-0.6, 0.6);
        p.x = -d * 10; p.z = rnd(-8, 8); p.face = a; t.x = p.x + Math.cos(a) * D; t.z = p.z + Math.sin(a) * D; t.face = a + Math.PI;
        if (o.def) { const f = rnd(0.4, 0.65), off = (Math.random() < 0.5 ? -1 : 1) * rnd(1.8, 3.2); opp.x = p.x + Math.cos(a) * D * f - Math.sin(a) * off; opp.z = p.z + Math.sin(a) * D * f + Math.cos(a) * off; opp.face = a + Math.PI; }
        if (o.press) { const q = teams[1].find(q => q.role === 'MF'), b = a + Math.PI + rnd(-1.2, 1.2); q.x = p.x + Math.cos(b) * 1.4; q.z = p.z + Math.sin(b) * 1.4; q.face = b + Math.PI; }   // rival encima del pasador
        ball.owner = null; takeBall(p); ball.x = p.x + Math.cos(a) * 0.3; ball.z = p.z + Math.sin(a) * 0.3; ball.y = R; ball.owner = p;
        passTo(p, t, !!o.lofted);
        const vx = ball.vx, vz = ball.vz, sp = Math.hypot(vx, vz) || 1;   // desvío de la salida respecto al receptor (m a su distancia)
        r.err += Math.abs(((t.x - ball.x) * vz - (t.z - ball.z) * vx) / sp) / n;
        let res = 'miss';
        for (let i = 0; i < 300; i++) { update(1 / 60); const ow = ball.owner; if (ow && ow !== p) { res = ow.team === p.team ? 'ok' : 'cut'; break; } if (Math.abs(ball.x) > HL || Math.abs(ball.z) > HW || state !== 'play') break; }
        r[res]++;
      }
      r.err = +r.err.toFixed(2); state = 'play'; return r; },
    lab: { get teams() { return teams; }, get ball() { return ball; }, get ball() { return ball; }, get events() { return events; }, get diff() { return diff; }, setDiff(i) { diff = DIFFS[i]; },
      takeBall(p, how) { ball.owner = null; ball.x = p.x + Math.cos(p.face) * 0.45; ball.z = p.z + Math.sin(p.face) * 0.45; ball.y = R; ball.vx = ball.vy = ball.vz = 0; return takeBall(p, how); }, switchPlayer, sendOff, foul, get cine() { return cine && { t: cine.t, card: cine.card }; }, get appeal() { return appeal && { fn: appeal.fn.name, t: appeal.t }; }, pressAppeal, contactAppeal, askVar, doShot, doPass, passTo, startTackle, spd, accel, keeperAI,
      play() { restart = null; state = 'play'; setPiece = null; kickoffLock = -1; freeze = 0; half = 1; clock = 30; },
      place(p, x, z, face = 0, v = [0, 0]) { p.x = x; p.z = z; p.face = face; p.vx = v[0]; p.vz = v[1]; p.stun = p.tackleT = p.slideT = p.diveT = p.getUpT = 0; },
      get quality() { return { quality, pr, lowDetail }; }, back: () => nativeBack(), layoutState, get officials() { return officials; }, get shootout() { return shootout; }, get pens() { return lastPens; }, Comp, endMatch, clear() { events.length = 0; }, setAutoplay(v) { autoplay = v; }, mvpTest(v) { mvpTest = !!v; }, injTest(v) { injTest = !!v; }, wallTest(v) { wallTest = v; }, injure, talk: halftimeTalk, get talkSpd() { return talkSpd; }, penHist, get show() { return show; }, get mvp() { return mvpP && { name: mvpP.name, t: mvpT }; }, idleAuto(v, ago = 4000) { idleTest = !!v; lastHumanT = performance.now() - ago; }, get idleAI() { return idleAI; }, setCtrl(p) { ctrl = p; }, get helpP() { return helpP; }, resetRoster, hold(v) { labHold = !!v; }, FX, Admin, adminTest, cam(c) { labCam = c; }, cine(card = 'yellow') { globalThis.__cineTest = true; const a = teams[0].find(q => q.role === 'FW') || teams[0][9], b = teams[1].find(q => q.role === 'DF') || teams[1][2]; const r = foulCine(b, a, card, { kind: 'slide', speed: 7 }, () => {}, 'TARJETA', false); globalThis.__cineTest = false; return r; }, get ms() { return matchScene; }, situation(sit) { return setupSituation(sit); }, get train() { return train; }, trainStart(i) { startTraining(i); }, trainReset() { trainReset(); }, support(v) { supportOn = !!v; }, renderTag() { $('tag').classList.remove('hide'); placeTag(); }, get marks() { return { aim: aimBand.visible, aimPos: aimBand.position.toArray().map(v => +v.toFixed(1)), aimScale: aimBand.scale.toArray(), fill: ctrlFill.visible, own: ownerRing.visible, hint: passHint.visible ? (passHintT && passHintT.name) : null, traj: trajDots.visible, trajCol: trajDots.material.color.getHex() }; }, drawNow() { updateTraj(); }, get queued() { return { first: firstTime ? firstTime.kind : null, tackle: !!actQ.find('tackle'), act: actQ.kind }; }, get touch() { return touchState(); }, joyOpts, setJoyOpts, stick: setStick, action,
      // opciones de pase del poseedor ahora mismo (diagnóstico de jugadas)
      options() { const o = ball.owner; if (!o) return null; const l = passOptions(o, teams[o.team], teams[1 - o.team], dirOf(o.team), ball);
        return { team: o.team, by: o.name, sum: summarize(l), list: l.map(({ p, ...r }) => ({ ...r, L: +r.L.toFixed(1), lane: +r.lane.toFixed(1), open: +r.open.toFixed(1), prog: +r.prog.toFixed(1) })) }; } },
    get camera() { return camera; }, get scene() { return scene; }, startTackle, startSkill, replacePlayer, My, get benches() { return benches; }, get mode() { return mode; }, Sound, t: { foul, freeKick, penalty, startHalftime, offLine, get half() { return half; }, get flip() { return flip; }, get clock() { return clock; }, set clock(v) { clock = v; }, get n() { return players.length; } },  get restart(){return restart;}, restartWith, checkBounds, takeBall, get state() { return state; }, ball, players, get score() { return score; }, get ctrl() { return ctrl; }, action, input, get tut() { return tut && { i: tut.i, done: tut.done }; }, startTutorial };

// app de Android: botón atrás y notificaciones (js/native.js)
if (NATIVE) {
  document.body.classList.add('native');
  Native.init({
    onBack: nativeBack,
    ctx: () => { const st = Career.state, nx = st && Career.next(); return { career: nx ? { label: nx.label, home: CLUBS[nx.me].name, away: CLUBS[nx.rival].name } : null }; },
  });
}
// Botón «atrás» de Android (app de tienda). Devuelve false sólo en el inicio (entonces se cierra la app).
function nativeBack() {
      if (state === 'intro') { endIntro(); return true; }
      if (state === 'final') { endFinal(); return true; }
      if (state === 'cine') { endCine(); return true; }   // v102   // v101: el atrás salta el pitido final
      if (state === 'play' || state === 'freeze') { pauseGame(); return true; }
      if (state === 'pause') { $('resume').click(); return true; }
      if (!$('endm').classList.contains('hide')) { $('tomenu').click(); return true; }
      if (!$('htm').classList.contains('hide')) { $('ht-go').click(); return true; }
      if (!$('bkm').classList.contains('hide')) { $('bk-close').click(); return true; }
      for (const id of ['subm', 'packm', 'account-dialog']) { const e = $(id); if (e && !e.classList.contains('hide') && e.offsetParent) { const b = e.querySelector('.back,[id$="close"]'); if (b) { b.click(); return true; } } }
      const scr = SCREENS.map($).find(e => e && !e.classList.contains('hide') && e.id !== 'home');
      if (scr) { const b = scr.querySelector('.back'); if (b) b.click(); else go('home'); return true; }
      // Lanzamiento: en un gol, repetición, VAR, pausa de hidratación… (no se puede pausar) antes cerraba la app de golpe
      if (state !== 'menu') return true;
      return false;
}
mountBackup({ native: NATIVE });
{ // v89: idioma (al cambiarlo se recarga el juego; la partida guardada no se toca)
  const b = $('o-lang'); b.textContent = LANG === 'en' ? 'English' : 'Español';
  b.onclick = () => { setLang(LANG === 'en' ? 'es' : 'en'); location.reload(); };
}
{ // v89: formato de los clips de gol (vertical por defecto)
  const b = $('o-clipfmt'), paint = () => { const v = clipVertical(); b.textContent = v ? 'Vertical' : 'Horizontal'; b.classList.toggle('on', v); };
  b.onclick = () => { setClipVertical(!clipVertical()); paint(); }; paint();
  if (!clipSupported()) b.closest('.setrow').hidden = true;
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
// v48: quita la pantalla de carga cuando ya se ha dibujado el menú
setTimeout(() => globalThis.__boot && globalThis.__boot.done(), 60);
