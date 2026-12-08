// Retratos de las cartas: el mismo modelo 3D del jugador (piel, pelo, barba, altura y la equipación de su club),
// dibujado de cintura para arriba en un lienzo aparte y guardado como imagen. Uno por fotograma para no frenar el menú.
// No son fotos ni imitan a nadie: es el aspecto del jugador en este juego (editable en Plantillas → 👤 o en la carta).
import * as THREE from '../lib/three.module.min.js';
import { buildPlayer, releasePlayer, setDetail } from './models.js';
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
  cam = new THREE.PerspectiveCamera(21, W / H, 0.1, 30);
}
export const faceKey = p => `${p.id}:${p.skin}:${p.hair}:${p.hairCol}:${p.beard}:${p.pos === 'POR' ? 1 : 0}`;

function draw(p) {
  if (!R) setup();
  const c = CLUBS[p.club] || CLUBS[0];
  const m = buildPlayer({ kit: c, num: p.num || 10, gk: p.pos === 'POR', skin: p.skin, hair: p.hair, hairCol: p.hairCol, beard: p.beard, height: 1, build: p.build });
  // de pie, brazos caídos y algo girado hacia la cámara
  for (const a of m.arms || []) a.rotation.z = 0;
  m.g.rotation.y = -0.35; setDetail(m, true);
  scene.add(m.g);
  cam.position.set(2.15, 1.66, 0.75); cam.lookAt(0, 1.47, 0);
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
    if (queue.length === 1) requestAnimationFrame(pump);
  }
}
export function portraitsDone() { return { hechos: done.size, pendientes: queue.length }; }
