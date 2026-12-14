import * as THREE from '../lib/three.module.min.js';
import { buildStadium } from './stadium3d.js';
import { createPitchTexture } from './pitch.js';

// v52: mini estadio 3D de Mi Equipo. Es el mismo estadio de los partidos (js/stadium3d.js) con las partes que has
// construido; gira despacio y se ve de noche con los focos. Un único renderizador que se reutiliza: el lienzo se
// vuelve a colocar cada vez que se pinta la pantalla del estadio y deja de animarse en cuanto sale de la pantalla.
let R = null;
function setup() {
  const canvas = document.createElement('canvas'); canvas.className = 'stadium3d';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  { const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#040916'); gr.addColorStop(0.6, '#13264a'); gr.addColorStop(1, '#2d4a72'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }
  const sky = new THREE.CanvasTexture(cv); sky.colorSpace = THREE.SRGBColorSpace; scene.background = sky;
  scene.fog = new THREE.Fog(0x1a2d50, 220, 420);
  scene.add(new THREE.HemisphereLight(0xe8f2ff, 0x2a5a2a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff6e8, 1.8); sun.position.set(-30, 60, 40); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x1d2a22 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
  const around = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshLambertMaterial({ color: 0x2f6a45 })); around.rotation.x = -Math.PI / 2; around.position.y = -0.02; scene.add(around);
  const pitchMat = new THREE.MeshLambertMaterial({ map: createPitchTexture(renderer), color: 0xb4b4b4 });   // v96: textura nueva más clara (las franjas van en el sombreador del partido)
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), pitchMat); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
  const arena = buildStadium(scene, { HL: 52.5, HW: 34 });
  arena.setScreen('TU ESTADIO', 'ELEVEN REIGN 27');
  const camera = new THREE.PerspectiveCamera(34, 2, 1, 900);
  return { canvas, renderer, scene, camera, arena, pitchMat, raf: 0, t0: performance.now() };
}
export function mountStadiumPreview(host, st, { seat = '#2b3342', home = null, fill = 0.8, name = '' } = {}) {
  if (!host) return false;
  if (!R) R = setup();
  if (!R) return false;
  host.appendChild(R.canvas);
  R.arena.setLevels(st); R.arena.setFill(fill, seat, home);
  if (name) R.arena.setScreen(name.toUpperCase(), 'TU ESTADIO');
  R.pitchMat.color.setRGB(0.86 + st.pitch * 0.028, 0.86 + st.pitch * 0.028, 0.8 + st.pitch * 0.04);
  cancelAnimationFrame(R.raf);
  const frame = now => {
    if (!R.canvas.isConnected) return;                     // ya no está en pantalla: se para
    const w = R.canvas.clientWidth | 0, h = R.canvas.clientHeight | 0;
    if (w && h && (R.canvas.width !== Math.round(w * R.renderer.getPixelRatio()) || R.canvas.height !== Math.round(h * R.renderer.getPixelRatio()))) {
      R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
    }
    const t = (now - R.t0) / 1000, a = 0.6 + t * 0.12, rad = R.camera.aspect < 1.3 ? 230 : 185;
    R.camera.position.set(Math.sin(a) * rad, 112 + Math.sin(t * 0.2) * 8, Math.cos(a) * rad * 0.82); R.camera.lookAt(0, -6, 0);
    R.arena.animate(t, 0);
    if (!document.hidden) R.renderer.render(R.scene, R.camera);
    R.raf = requestAnimationFrame(frame);
  };
  R.raf = requestAnimationFrame(frame);
  return true;
}
