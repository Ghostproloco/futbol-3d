// Retratos de las cartas: el mismo modelo 3D del jugador (piel, pelo, barba, altura y la equipación de su club),
// dibujado de cintura para arriba en un lienzo aparte y guardado como imagen. Uno por fotograma para no frenar el menú.
// Usa la misma ficha visual individual que el partido, sin depender del nombre mostrado.
import * as THREE from '../lib/three.module.min.js';
import { buildPlayer, releasePlayer, setDetail, animate } from './models.js';
import { skinReady, skinLoaded } from './skinned.js';
import { CLUBS } from './data.js';

const W = 150, H = 190;
let R = null, scene, cam;
const done = new Map(), queue = [], want = new Map();

function setup() {
  const cv = document.createElement('canvas');
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(2); R.setSize(W, H, false);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.4); rim.position.set(-3, 3, -4); scene.add(rim);
  cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 30);
}
export const faceKey = p => `${p.id}:${p.skin}:${p.hair}:${p.hairCol}:${p.beard}:${p.pos === 'POR' ? 1 : 0}`;

function draw(p) {
  if (!R) setup();
  const c = p.portraitKit || CLUBS[p.club] || CLUBS[0];
  // v47: el mismo cuerpo con huesos del partido (si ya ha cargado), en pose de reposo, de medio muslo para arriba
  const sk = skinLoaded();
  const m = buildPlayer({ kit: c, num: p.num || 10, gk: p.pos === 'POR', skin: p.skin, hair: p.hair, hairCol: p.hairCol, beard: p.beard, height: 1, build: p.build, legacy: !sk });
  if (sk) {
    const q = Object.assign(m, { face: 0, vx: 0, vz: 0, phase: 0, lookYaw: 0, lookPitch: 0, num: p.num || 10, _camD: 0 });
    for (let i = 0; i < 4; i++) animate(q, 0.4 + i / 30, 1 / 30);
  } else for (const a of m.arms || []) a.rotation.z = 0;
  m.g.rotation.y = -0.35; setDetail(m, true);
  scene.add(m.g);
  if (sk) { cam.position.set(2.55, 1.6, 0.88); cam.lookAt(0, 1.4, 0); }
  else { cam.position.set(2, 1.77, 0.7); cam.lookAt(0, 1.61, 0); }
  R.render(scene, cam);
  const url = R.domElement.toDataURL('image/webp', 0.85);
  scene.remove(m.g); releasePlayer(m);
  return url;
}
function pump() {
  const job = queue.shift(); if (!job) return;
  let url = '';
  try { url = draw(job); } catch (e) { url = ''; }
  done.set(job.key, url); want.delete(job.key);
  for (const img of document.querySelectorAll(`img[data-face="${job.key}"]`)) if (url) img.src = url;
  if (queue.length) requestAnimationFrame(pump);
}
// Pone el retrato en cada <img data-face> de root (al momento si ya está hecho; si no, en cola)
export function fillFaces(root, lookup) {
  for (const img of root.querySelectorAll('img[data-face]')) {
    const k = img.dataset.face;
    if (done.has(k)) { const u = done.get(k); if (u) img.src = u; continue; }
    if (want.has(k)) continue;
    const p = lookup(k); if (!p) continue;
    want.set(k, true); queue.push({ ...p, key: k });
    if (queue.length === 1) skinReady.catch(() => {}).then(() => requestAnimationFrame(pump));
  }
}
export function portraitsDone() { return { hechos: done.size, pendientes: queue.length }; }
