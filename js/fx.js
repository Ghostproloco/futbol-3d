// Efectos del partido: estela del balón en tiros fuertes, césped que salta al golpear, red que se hunde con el gol
// y aura dorada bajo las súper cartas. Todo con un grupo fijo de sprites (sin crear objetos en cada fotograma).
import * as THREE from '../lib/three.module.min.js';
const dot = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv);
})();
export function createFX(scene) {
  const N = 160, parts = [];
  for (let i = 0; i < N; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false }));
    s.visible = false; scene.add(s); parts.push({ s, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, size: 0.2, grav: 9, add: false });
  }
  let next = 0;
  function spawn(x, y, z, vx, vy, vz, life, size, color, grav = 9, add = false) {
    const p = parts[next]; next = (next + 1) % N;
    Object.assign(p, { x, y, z, vx, vy, vz, t: 0, life, size, grav, add });
    p.s.material.color.set(color); p.s.material.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; p.s.visible = true;
  }
  // golpeo: briznas de césped y algo de tierra hacia delante
  function kickBurst(x, z, dirx, dirz, power) {
    const n = 4 + Math.round(power * 8);
    for (let i = 0; i < n; i++) {
      const sp = 1.5 + Math.random() * 3 * (0.5 + power), a = (Math.random() - 0.5) * 1.4, c = Math.cos(a), s = Math.sin(a);
      spawn(x, 0.05, z, (dirx * c - dirz * s) * sp, 1.5 + Math.random() * 2.5 * (0.4 + power), (dirx * s + dirz * c) * sp, 0.45 + Math.random() * 0.3, 0.09 + Math.random() * 0.08, Math.random() < 0.7 ? '#4f8f3a' : '#7a5a32');
    }
  }
  // chispas doradas (regates de las súper cartas, gol)
  function sparkle(x, y, z, n = 6, color = '#ffd23c') {
    for (let i = 0; i < n; i++) spawn(x + (Math.random() - 0.5) * 0.6, y + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.5, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 0.4, 0.14, color, 1.5, true);
  }
  // estela: puntos detrás del balón cuando va muy rápido
  let last = null;
  function trail(ball, dt, fire = false) {
    const v = Math.hypot(ball.vx, ball.vy || 0, ball.vz), y = ball.y + 0.11;
    if (v < (fire ? 3 : 17) || (ball.owner && !fire)) { last = null; return; }
    const k = fire ? 1 : Math.min(1, (v - 17) / 12), col = fire ? (Math.random() < 0.5 ? '#ff6a00' : '#ffd23c') : k > 0.6 ? '#ffe9a8' : '#ffffff';
    if (last) {   // puntos seguidos entre la posición anterior y la actual: una estela continua aunque vaya a pocos fps
      const dx = ball.x - last.x, dy = y - last.y, dz = ball.z - last.z, n = Math.min(10, Math.ceil(Math.hypot(dx, dy, dz) / 0.3));
      for (let i = 1; i <= n; i++) spawn(last.x + dx * i / n, last.y + dy * i / n, last.z + dz * i / n, 0, 0, 0, 0.28 + 0.2 * k, 0.22 + 0.14 * k, col, 0, true);
    }
    last = { x: ball.x, y, z: ball.z };
  }
  // red: se hunde donde entra el balón y vibra unos instantes
  const nets = [];
  function addNet(lines, d, depth) { const a = lines.geometry.attributes.position; nets.push({ lines, d, depth, base: Float32Array.from(a.array), t: 9, hz: 0, hy: 0, amp: 0 }); }
  function netHit(side, z, y, speed) { const n = nets.find(q => q.d === side); if (n) { n.t = 0; n.hz = side < 0 ? -z : z; n.hy = y; n.amp = Math.min(0.9, 0.25 + speed * 0.03); } }
  // aura de súper carta
  const auraM = new THREE.MeshBasicMaterial({ color: 0xffc83c, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const auraGeo = new THREE.RingGeometry(0.62, 0.95, 32).rotateX(-Math.PI / 2), auras = new Map();
  function setAuras(list) {
    for (const m of auras.values()) scene.remove(m); auras.clear();
    for (const p of list) { const m = new THREE.Mesh(auraGeo, auraM); scene.add(m); auras.set(p, m); }
  }
  let t = 0;
  function update(dt, opts = {}) {
    t += dt;
    for (const p of parts) {
      if (!p.s.visible) continue;
      p.t += dt; if (p.t >= p.life) { p.s.visible = false; continue; }
      p.vy -= p.grav * dt; p.x += p.vx * dt; p.y = Math.max(0.02, p.y + p.vy * dt); p.z += p.vz * dt;
      const f = 1 - p.t / p.life; p.s.position.set(p.x, p.y, p.z); p.s.scale.setScalar(p.size * (p.add ? 0.6 + f * 0.6 : 1)); p.s.material.opacity = p.add ? f : Math.min(1, f * 1.6);
    }
    for (const n of nets) {
      if (n.t > 2) continue; n.t += dt;
      const a = n.lines.geometry.attributes.position, arr = a.array, b = n.base, e = n.t > 2 ? 0 : n.amp * Math.exp(-n.t * 1.8) * Math.cos(n.t * 9);
      for (let i = 0; i < arr.length; i += 3) {
        const dz = b[i + 2] - n.hz, dy = b[i + 1] - n.hy, w = Math.exp(-(dz * dz + dy * dy) / 2.2) * (b[i] / n.depth);
        arr[i] = b[i] + e * w * 1.2;
      }
      a.needsUpdate = true;
    }
    for (const [p, m] of auras) {
      m.visible = p.g.visible && opts.visible !== false; if (!m.visible) continue;
      m.position.set(p.x, 0.035, p.z); const k = 1 + Math.sin(t * 5) * 0.08; m.scale.set(k, 1, k);
      if (opts.ball && opts.ball.owner === p && Math.hypot(p.vx, p.vz) > 3 && Math.random() < dt * 9) sparkle(p.x, 0.2, p.z, 1);
    }
    auraM.opacity = 0.45 + Math.sin(t * 5) * 0.15;
  }
  return { nets, kickBurst, sparkle, trail, addNet, netHit, setAuras, update };
}
