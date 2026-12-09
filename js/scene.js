import * as THREE from '../lib/three.module.min.js';
import { createPitchTexture, createGrassDetail } from './pitch.js';
import { createFX } from './fx.js';

export function createStadiumScene({ canvas, pixelRatio, HL, HW, GOAL_W, GOAL_H }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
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
  function rainTick(dt, camLook, lowDetail) {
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
  function applyStadium(stadium, seat) {
    if (stadium) {
      const fill = Math.min(1, 0.3 + stadium.stands * 0.12 + stadium.lights * 0.04);
      setCrowd(fill, seat || '#2b3342');
      pitchMat.color.setRGB(0.86 + stadium.pitch * 0.028, 0.86 + stadium.pitch * 0.028, 0.8 + stadium.pitch * 0.04);
    } else {
      setCrowd(0.94, '#2b3342');
      pitchMat.color.setRGB(1, 1, 1);
    }
  }

  const FX = createFX(scene);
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
  const stands = [];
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

  function animateCrowd(tNow, crowdJump) {
    for (const m of stands) m.material.map.offset.y = crowdJump > 0 ? Math.abs(Math.sin(tNow * 13 + m.position.x)) * 0.025 * Math.min(1, crowdJump) : 0;
  }

  function setStandsVisible(visible) {
    for (const m of stands) m.visible = visible;
  }

  return {
    renderer, scene, camera, FX, resize, applyWeather, rainTick, applyStadium, animateCrowd, setStandsVisible,
    get weather() { return weather; },
  };
}
