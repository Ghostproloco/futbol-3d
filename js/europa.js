// v54: la Copa de Europa con ceremonia: sorteo animado de grupos, final con estadio propio (fuegos, confeti, anillo
// dorado y pancarta) y el capitán levantando el trofeo. El himno está sintetizado en audio.js (Sound.anthem).
// Trofeo y adornos de diseño propio: copa de plata con banda dorada, asas finas y una estrella arriba.
import * as THREE from '../lib/three.module.min.js';
import { tx } from './i18n.js';

// ---------- trofeo ----------
export function buildTrophy() {
  const g = new THREE.Group();
  // Phong con brillo fuerte: sin mapa de entorno el metal "estándar" sale negro
  const silver = new THREE.MeshPhongMaterial({ color: 0xc9d1da, specular: 0xffffff, shininess: 90, emissive: 0x2a3038 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xe0a92a, specular: 0xfff1c0, shininess: 70, emissive: 0x4a3000 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x1a1d24, specular: 0x444444, shininess: 30 });
  // perfil de la copa (radio, altura) en metros: pie, tallo, nudo, copa abierta
  const prof = [[0, 0.1], [0.085, 0.1], [0.085, 0.115], [0.05, 0.14], [0.03, 0.2], [0.042, 0.23], [0.03, 0.26], [0.035, 0.3], [0.07, 0.36], [0.12, 0.45], [0.15, 0.55], [0.155, 0.6], [0.145, 0.6], [0.14, 0.55], [0.11, 0.46], [0, 0.4]];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40), silver);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 32), dark); plinth.position.y = 0.05;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 10, 40), gold); band.rotation.x = Math.PI / 2; band.position.y = 0.5;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.008, 8, 40), gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.6;
  g.add(cup, plinth, band, rim);
  for (const s of [-1, 1]) {   // asas finas en forma de lazo
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 24, Math.PI * 1.25), silver);
    h.position.set(s * 0.16, 0.47, 0); h.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 0.35 + Math.PI; g.add(h);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), gold); star.position.y = 0.66; star.scale.set(1, 1.25, 0.45); g.add(star);
  g.userData.star = star;
  return g;
}

// ---------- fuegos artificiales y confeti (un único grupo de puntos, sin crear objetos por fotograma) ----------
const dotTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv);
})();
const COLS = [0xffd23c, 0xffffff, 0x4fa3ff, 0xff4f6d, 0x7dffb0, 0xc98bff];
export function createShow(scene) {
  const N = 900, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), P = [];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false; sparks.visible = false; scene.add(sparks);
  // confeti: cuadraditos de papel que caen dando vueltas
  const CN = 420, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN);
  conf.frustumCulled = false; conf.visible = false; scene.add(conf); const C = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), tmpC = new THREE.Color();
  for (let i = 0; i < N; i++) P.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, t: 9, life: 1, r: 1, g: 1, b: 1, rocket: false, burst: 0 });
  for (let i = 0; i < CN; i++) { C.push({ x: 0, y: -99, z: 0, vx: 0, vz: 0, a: 0, s: Math.random() * 6, on: false }); conf.setColorAt(i, tmpC.setHex(COLS[i % COLS.length])); }
  let next = 0, active = false, gold = null, low = false;   // low: móvil lento → menos chispas y confeti
  const spawn = (x, y, z, vx, vy, vz, life, c, rocket = false, burst = 0) => {
    const p = P[next]; next = (next + 1) % N; tmpC.setHex(c);
    Object.assign(p, { x, y, z, vx, vy, vz, t: 0, life, r: tmpC.r, g: tmpC.g, b: tmpC.b, rocket, burst });
  };
  // cohete desde la grada que estalla arriba en una esfera de chispas
  function rocket(x, z, c = COLS[(Math.random() * COLS.length) | 0]) { active = true; sparks.visible = true; spawn(x, 1, z, (Math.random() - 0.5) * 2, 24 + Math.random() * 6, (Math.random() - 0.5) * 2, 1.1 + Math.random() * 0.3, c, true, c); }
  function burst(x, y, z, c) {
    for (let i = 0, n = low ? 28 : 70; i < n; i++) { v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(9 + Math.random() * 4); spawn(x, y, z, v.x, v.y, v.z, 1.3 + Math.random() * 0.6, i % 5 ? c : 0xffffff); }
  }
  // fuentes de chispas a ras de césped (pirotecnia de la final)
  function fountain(x, z, dur = 2.5) { active = true; sparks.visible = true; for (let i = 0, n = low ? 24 : 60; i < n; i++) setTimeout(() => spawn(x, 0.2, z, (Math.random() - 0.5) * 2.5, 9 + Math.random() * 5, (Math.random() - 0.5) * 2.5, 0.9 + Math.random() * 0.4, Math.random() < 0.7 ? 0xffd23c : 0xffffff), Math.random() * dur * 1000); }
  function confetti(cx, cz, r = 12, y0 = 9) {   // v104: y0 más bajo para que se vea caer enseguida (pitido final)
    active = true; conf.visible = true; conf.count = low ? CN >> 1 : CN;
    for (const c of C) Object.assign(c, { x: cx + (Math.random() - 0.5) * r * 2, y: y0 + Math.random() * 9, z: cz + (Math.random() - 0.5) * r * 2, vx: (Math.random() - 0.5) * 0.8, vz: (Math.random() - 0.5) * 0.8, a: Math.random() * 6, s: 2 + Math.random() * 6, on: true });
  }
  function update(dt) {
    if (!active) return;
    let any = false;
    for (let i = 0; i < N; i++) {
      const p = P[i];
      if (p.t < p.life) {
        p.t += dt; any = true;
        if (p.rocket) { p.vy -= 9 * dt; if (p.t >= p.life || p.vy < 3) { p.t = p.life; burst(p.x, p.y, p.z, p.burst); } }
        else { p.vy -= 4 * dt; const k = Math.exp(-dt * 1.4); p.vx *= k; p.vy *= k; p.vz *= k; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      const a = p.t < p.life ? (p.rocket ? 1 : 1 - p.t / p.life) : 0;
      pos[i * 3] = p.x; pos[i * 3 + 1] = a > 0 ? p.y : -99; pos[i * 3 + 2] = p.z;
      col[i * 3] = p.r * a; col[i * 3 + 1] = p.g * a; col[i * 3 + 2] = p.b * a;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    let cf = false;
    for (let i = 0; i < CN; i++) {
      const c = C[i];
      if (c.on) { c.y -= dt * (0.9 + 0.3 * Math.sin(c.a * 2)); c.a += dt * c.s; c.x += (c.vx + Math.sin(c.a) * 0.4) * dt; c.z += c.vz * dt; if (c.y < 0.02) { c.y = 0.02; c.on = false; } cf = true; }
      e.set(c.a, c.a * 0.7, 0); q.setFromEuler(e); m4.compose(v.set(c.x, c.y, c.z), q, one); conf.setMatrixAt(i, m4);
    }
    conf.instanceMatrix.needsUpdate = true;
    if (!any) sparks.visible = false;
    if (!any && !cf) active = false;
  }
  function clear() { for (const p of P) p.t = p.life = 1; for (const c of C) { c.on = false; c.y = -99; } sparks.visible = conf.visible = false; active = false; update(0); active = false; }
  // adornos de la final: anillo dorado en el círculo central y pancarta luminosa detrás de cada portería
  function finalDress(on) {
    if (on && !gold) {
      gold = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(9.0, 9.35, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.55, depthWrite: false }));
      ring.position.y = 0.025; gold.add(ring);
      const star = new THREE.Mesh(starGeo(2.2, 0.95, 8), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.35, depthWrite: false }));
      star.rotation.x = -Math.PI / 2; star.position.y = 0.026; gold.add(star);
      const tex = bannerTex('FINAL · COPA DE EUROPA');
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        b.position.set(s * 58.5, 4.2, 0); b.rotation.y = -s * Math.PI / 2; gold.add(b);
      }
      scene.add(gold);
    }
    if (gold) gold.visible = !!on;
  }
  return { rocket, fountain, confetti, update, clear, finalDress, get active() { return active; }, set low(v) { low = !!v; } };
}
function starGeo(R, r, n) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, k = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
  return new THREE.ShapeGeometry(s);
}
function bannerTex(txt) {
  txt = tx(txt);   // v89: idioma
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 104; const c = cv.getContext('2d');
  const gr = c.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0b1a4a'); gr.addColorStop(0.5, '#1d3c9e'); gr.addColorStop(1, '#0b1a4a');
  c.fillStyle = gr; c.fillRect(0, 0, 1024, 104); c.strokeStyle = '#ffd23c'; c.lineWidth = 6; c.strokeRect(3, 3, 1018, 98);
  c.fillStyle = '#ffd23c'; c.font = '900 58px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★ ' + txt + ' ★', 512, 54);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- ceremonia: el campeón levanta el trofeo ----------
// Coloca a los jugadores del equipo campeón en semicírculo alrededor del capitán, en el centro del campo, mirando
// a la cámara principal. e: segundos desde el comienzo. Devuelve el plano de cámara.
export const TROPHY_T = 11;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function trophyStep(team, cap, trophy, e, dt) {
  const others = team.filter(p => p !== cap && p.g.visible);
  others.forEach((p, i) => {
    const n = others.length, a = Math.PI * (0.15 + 0.7 * (i + 0.5) / n), r = 2.6 + (i % 2) * 0.9;
    p.x = Math.cos(a) * r; p.z = -Math.sin(a) * r * 0.75 - 0.3; p.vx = p.vz = 0; p.face = Math.PI / 2;
    p.trophyCele = e > 3.4; p.celeType = (i % 3 === 0) ? 3 : 0; p.celeMate = false; p.ballDir = null;
  });
  cap.x = 0; cap.z = 0.6; cap.vx = cap.vz = 0; cap.face = Math.PI / 2; cap.trophyCele = false;
  // 0-2 s: sostiene la copa a la altura del pecho; 2-3,4 s: la sube; luego arriba, con pequeños empujones
  const up = e < 2 ? 0 : Math.min(1, (e - 2) / 1.4), pump = e > 3.4 ? Math.abs(Math.sin((e - 3.4) * 2.2)) * 0.12 : 0;
  cap.lifting = Math.max(0.05, up);
  // copa en las manos: a la altura del pecho y, al subirla, entre las dos manos (huesos del modelo) con el fondo apoyado
  const cx = cap.x + Math.cos(cap.face) * 0.32, cz = cap.z + Math.sin(cap.face) * 0.32;
  trophy.position.set(cx, 1.1, cz);
  const B = cap.skin && cap.skin.bones;
  if (B && B.hand_l && B.hand_r && up > 0) {
    B.hand_l.getWorldPosition(_a); B.hand_r.getWorldPosition(_b); _a.add(_b).multiplyScalar(0.5); _a.y += 0.04 + pump * 0.3;
    trophy.position.lerp(_a, Math.min(1, up * 1.2));
  } else trophy.position.y = 1.1 + up * (0.95 + pump);
  trophy.rotation.y = -cap.face + Math.PI / 2 + Math.sin(e * 0.7) * 0.1; trophy.visible = true;
  if (trophy.userData.star) trophy.userData.star.rotation.y += dt * 2;
  // cámara: plano bajo frente al capitán que se abre y sube en espiral
  // (de frente y algo bajo, para ver la copa contra la grada; luego se abre y sube en espiral)
  const k = Math.min(1, e / TROPHY_T), a = -0.55 + k * 1.1, d = 3.6 + k * k * 7, y = 1.25 + k * k * 3.2;
  return { pos: [Math.sin(a) * d, y, cap.z + Math.cos(a) * d], look: [0, 1.55 + up * 0.45 - k * k * 0.6, cap.z - 0.8 * k] };
}

// ---------- sorteo animado de la fase de grupos (DOM) ----------
// st: estado de la competición (groups, teams, me). crest(i) → URL del escudo. Toca para saltarlo.
export function showDraw(st, CLUBS, crestURL, onDone) {
  const host = document.createElement('div'); host.className = 'drawshow';
  const pots = [[], [], [], []]; st.teams.forEach((t, i) => pots[Math.floor(i / 4)].push(t));
  const G = ['A', 'B', 'C', 'D'];
  host.innerHTML = `<div class="dr-head"><small>COPA DE EUROPA</small><b>SORTEO DE LA FASE DE GRUPOS</b></div>
    <div class="dr-pots">${pots.map((p, i) => `<div class="dr-pot"><small>BOMBO ${i + 1}</small>${p.map(t => `<span class="dr-ball" data-t="${t}"><img src="${crestURL(CLUBS[t], 40)}" alt=""></span>`).join('')}</div>`).join('')}</div>
    <div class="dr-groups">${G.map((g, gi) => `<div class="dr-g"><small>GRUPO ${g}</small>${[0, 1, 2, 3].map(k => `<div class="dr-slot" id="drs-${gi}-${k}"></div>`).join('')}</div>`).join('')}</div>
    <div class="dr-skip">Toca para saltar</div>`;
  document.body.appendChild(host);
  requestAnimationFrame(() => host.classList.add('on'));
  // orden del sorteo: bombo a bombo, cada equipo a su grupo (el resultado ya está decidido en Comp.start)
  const steps = [];
  for (let k = 0; k < 4; k++) for (let gi = 0; gi < 4; gi++) steps.push([st.groups[gi][k], gi, k]);
  let i = 0, done = false, timer = null;
  const place = ([t, gi, k], instant) => {
    const ball = host.querySelector(`.dr-ball[data-t="${t}"]`), slot = host.querySelector(`#drs-${gi}-${k}`);
    if (ball) ball.classList.add('out');
    slot.innerHTML = `<img src="${crestURL(CLUBS[t], 40)}" alt=""><span>${esc(CLUBS[t].short || CLUBS[t].name)}</span>`;
    slot.classList.add('in'); if (t === st.me) slot.classList.add('me');
    if (!instant) { slot.classList.add('pop'); setTimeout(() => slot.classList.remove('pop'), 500); }
  };
  const finish = () => {
    if (done) return; done = true; clearTimeout(timer);
    while (i < steps.length) place(steps[i++], true);
    host.querySelector('.dr-skip').textContent = 'Toca para continuar';
    host.onclick = () => { host.classList.remove('on'); setTimeout(() => host.remove(), 350); onDone && onDone(); };
  };
  const tick = () => { if (done) return; if (i >= steps.length) { finish(); return; } place(steps[i++]); timer = setTimeout(tick, i % 4 === 0 ? 900 : 520); };
  timer = setTimeout(tick, 1100);
  host.onclick = finish;
  return { finish, el: host };
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
