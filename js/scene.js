import * as THREE from '../lib/three.module.min.js';
import { createPitchTexture, createGrassDetail } from './pitch.js';
import { createFX } from './fx.js';
import { buildStadium } from './stadium3d.js';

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
  // v96: sombras reales de jugadores y balón (mapa de sombras que sigue a la cámara); en calidad baja no
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 200 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
  scene.add(sun.target);
  const sunDir = new THREE.Vector3(-30, 60, 40).normalize();
  let shadowsOn = true;
  function setShadows(on, size = 2048) {
    if (on === shadowsOn && sun.shadow.mapSize.x === size) return;
    shadowsOn = on; sun.castShadow = on;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    renderer.shadowMap.enabled = on; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
  }
  function shadowFollow(look) {
    // el mapa se mueve en pasos de un texel para que las sombras no tiemblen al moverse la cámara
    const step = 80 / sun.shadow.mapSize.x, x = Math.round(look.x / step) * step, z = Math.round(look.z / step) * step;
    sun.target.position.set(x, 0, z); sun.position.set(x + sunDir.x * 90, sunDir.y * 90, z + sunDir.z * 90);
  }
  // v96: luz de entorno (reflejos suaves en camisetas, piel y botas) generada una vez: cielo oscuro,
  // césped verde abajo y cuatro bandas de focos alrededor, como un estadio de noche.
  {
    const env = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.MeshBasicMaterial({ color: 0x1a2740, side: THREE.BackSide })); env.add(sky);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: 0x2f5a22 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -6; env.add(grass);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, lamp = new THREE.Mesh(new THREE.PlaneGeometry(26, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      lamp.material.color.setScalar(6); lamp.position.set(Math.cos(a) * 40, 22, Math.sin(a) * 40); lamp.lookAt(0, 0, 0); env.add(lamp);
    }
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x2a3140, side: THREE.BackSide })); stand.position.y = 4; env.add(stand);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
    scene.environmentIntensity = 0.45;
  }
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
    noche: { fog: 0x1a2d50, near: 140, far: 260, hs: 0xe8f2ff, hg: 0x2a5a2a, hi: 1.15, sc: 0xfff6e8, si: 2.3, exp: 1.15, glow: true, dir: [-22, 62, 28], pk: 0.62 },
    dia: { fog: 0xc8def0, near: 150, far: 300, hs: 0xffffff, hg: 0x3d6b35, hi: 1.3, sc: 0xffeccc, si: 2.9, exp: 1.05, glow: false, dir: [-30, 60, 40], pk: 0.6 },
    lluvia: { fog: 0x56606a, near: 70, far: 210, hs: 0xc9d3dd, hg: 0x2b4630, hi: 1.25, sc: 0xdfe6ee, si: 0.9, exp: 1.1, glow: true, dir: [-10, 70, 14], pk: 0.95 },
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
    sunDir.set(...c.dir).normalize(); grassU.uPitchK.value = c.pk; sun.shadow.intensity = weather === 'dia' ? 0.85 : 0.6;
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

  // v96: césped con detalle real (textura de briznas renderizada en Blender, assets/grass.jpg, repetida cada 1,6 m)
  // y franjas de corte que cambian de brillo según desde dónde se miran, como en la tele.
  const pitchMat = new THREE.MeshLambertMaterial({ map: createPitchTexture(renderer), bumpMap: createGrassDetail(), bumpScale: 0.35 });
  // v96: el césped estaba sobreexpuesto (el verde se quemaba y no se veían sombras ni detalle)
  const grassU = { uGrass: { value: null }, uGrassOn: { value: 0 }, uPitchK: { value: 0.62 } };
  new THREE.TextureLoader().load('assets/grass.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); grassU.uGrass.value = t; grassU.uGrassOn.value = 1; });
  pitchMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, grassU);
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform sampler2D uGrass; uniform float uGrassOn; uniform float uPitchK; varying vec3 vWp;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        // detalle de briznas (media lineal del render: GM) que se suaviza con la distancia
        const vec3 GM = vec3(0.0179, 0.0515, 0.0108);
        vec3 g1 = texture2D(uGrass, vWp.xz / 1.6).rgb, g2 = texture2D(uGrass, vWp.zx / 5.3 + 0.37).rgb;
        vec3 gd = mix(vec3(dot(g1, vec3(0.3, 0.6, 0.1)) / 0.0371), g1 / GM, 0.35);
        vec3 gd2 = mix(vec3(dot(g2, vec3(0.3, 0.6, 0.1)) / 0.0371), g2 / GM, 0.35);
        float far = smoothstep(18.0, 70.0, distance(cameraPosition, vWp));
        vec3 det = mix(gd, mix(gd, gd2, 0.5), far);
        diffuseColor.rgb *= mix(vec3(1.0), clamp(det, 0.45, 1.7), uGrassOn * (0.85 - 0.45 * far));
        // franjas del cortacésped: la hierba tumbada hacia un lado se ve clara de un lado y oscura del otro
        float st = mod(floor((vWp.x + 52.5) / 7.5), 2.0) * 2.0 - 1.0;
        vec3 vd = normalize(cameraPosition - vWp);
        float sheen = st * (0.09 + 0.12 * vd.x);
        diffuseColor.rgb *= (1.0 + sheen) * uPitchK;
      }`);
  };
  {
    const around = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshLambertMaterial({ color: 0x2f6a45 }));
    around.rotation.x = -Math.PI / 2; around.position.y = -0.02; scene.add(around);
    // pista perimetral (tartán oscuro) entre las vallas y las gradas
    const track = new THREE.MeshLambertMaterial({ color: 0x3a2f2c });
    for (const [w, d, x, z] of [[134, 6, 0, -42], [134, 6, 0, 42], [6, 78, -61, 0], [6, 78, 61, 0]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), track); t.rotation.x = -Math.PI / 2; t.position.set(x, -0.015, z); scene.add(t); }
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), pitchMat);
    pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
    around.receiveShadow = true;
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
  function applyStadium(stadium, seat, home, away) {
    tunnelM.color.set(home || seat || '#1d2635').multiplyScalar(0.85);   // v101: túnel con el color del local
    arena && arena.setLevels(stadium || null);   // v52: en Mi Equipo se ve lo que has construido
    if (stadium) {
      const fill = Math.min(1, 0.3 + stadium.stands * 0.12 + stadium.lights * 0.04);
      setCrowd(fill, seat || '#2b3342', home || seat, away);
      pitchMat.color.setRGB(0.86 + stadium.pitch * 0.028, 0.86 + stadium.pitch * 0.028, 0.8 + stadium.pitch * 0.04);
    } else {
      setCrowd(0.94, '#2b3342', home, away);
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

  // v51: estadio 3D (js/stadium3d.js): gradas de dos anillos, público en 3D, techo y focos
  let arena = null;
  const tunnelM = new THREE.MeshLambertMaterial({ color: 0x1d2635, side: THREE.DoubleSide });
  function setCrowd(fill, seat, home, away) { arena && arena.setFill(fill, seat, home, away); }
  {
    // v47: túnel de vestuarios entre los banquillos (de aquí salen los equipos en la presentación); hueco en las vallas
    // v101: túnel de los de verdad: arco con el color del local y costillas metálicas, tira de luz en la boca, pasillo
    // iluminado al fondo y alfombra hasta el césped
    {
      const g = new THREE.Group(); g.position.set(0, 0, -40.6);
      const L = 5.6, R = 2.9, SY = 1.18;
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 22, 1, true, -Math.PI / 2, Math.PI), tunnelM);
      arch.rotation.x = -Math.PI / 2; arch.scale.set(1, 1, SY); g.add(arch);
      const ribM = new THREE.MeshLambertMaterial({ color: 0xc9d1dc }), ledM = new THREE.MeshBasicMaterial({ color: 0x8ff5c0 });
      for (const z of [-L / 2 + 0.25, -0.9, 0.9]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R + 0.04, 0.07, 6, 22, Math.PI), ribM); r.scale.y = SY; r.position.z = z; g.add(r); }
      const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.13, 6, 24, Math.PI), ribM); lip.scale.y = SY; lip.position.z = L / 2; g.add(lip);
      const led = new THREE.Mesh(new THREE.TorusGeometry(R - 0.1, 0.045, 4, 24, Math.PI), ledM); led.scale.y = SY; led.position.z = L / 2 - 0.05; g.add(led);
      // fondo: pasillo con luz cálida (textura dibujada; sin luces de verdad, no cuesta nada)
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const c = cv.getContext('2d');
      c.fillStyle = '#05070b'; c.fillRect(0, 0, 256, 160);
      const gr = c.createRadialGradient(128, 92, 6, 128, 92, 120); gr.addColorStop(0, '#fff3d6'); gr.addColorStop(0.18, '#e6c88f'); gr.addColorStop(0.55, '#3a3226'); gr.addColorStop(1, '#05070b');
      c.fillStyle = gr; c.fillRect(0, 0, 256, 160);
      c.strokeStyle = 'rgba(255,240,210,.35)'; c.lineWidth = 2; for (const [x0, x1] of [[0, 104], [256, 152]]) { c.beginPath(); c.moveTo(x0, 160); c.lineTo(x1, 112); c.moveTo(x0, 10); c.lineTo(x1, 66); c.stroke(); }
      c.fillStyle = 'rgba(255,250,235,.9)'; c.fillRect(104, 66, 48, 46);   // la puerta del vestuario, al fondo
      const backT = new THREE.CanvasTexture(cv); backT.colorSpace = THREE.SRGBColorSpace;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, R * SY), new THREE.MeshBasicMaterial({ map: backT })); back.position.set(0, R * SY / 2, -L / 2 + 0.3); g.add(back);
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(4.2, L + 3.2), new THREE.MeshLambertMaterial({ color: 0x272c35 })); mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.015, 1.4); g.add(mat);
      for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(0.16, L + 3.2), tunnelM); st.rotation.x = -Math.PI / 2; st.position.set(sx * 2.0, 0.02, 1.4); g.add(st); }
      scene.add(g);
    }
    // vallas publicitarias
    const adCv = document.createElement('canvas'); adCv.width = 1024; adCv.height = 64;
    const ag = adCv.getContext('2d'), ads = [['ELEVEN REIGN 27', '#0f2d6b', '#ffd23c'], ['SUPERBOTAS', '#111', '#3ddc84'], ['NARANJAS DEL SUR', '#f08a24', '#fff'], ['RADIO GOL', '#d6262b', '#fff']];
    ads.forEach(([t, b, f], i) => { ag.fillStyle = b; ag.fillRect(i * 256, 0, 256, 64); ag.fillStyle = f; ag.font = '900 italic 30px system-ui,sans-serif'; ag.textAlign = 'center'; ag.textBaseline = 'middle'; ag.fillText(t, i * 256 + 128, 34, 232); });   // v69: ancho máximo: los textos largos se pisaban con la valla de al lado
    const adTex = new THREE.CanvasTexture(adCv); adTex.wrapS = THREE.RepeatWrapping; adTex.colorSpace = THREE.SRGBColorSpace;
    for (const [w, x, z, ry] of [[51, -29.5, -37, 0], [51, 29.5, -37, 0], [110, 0, 37, Math.PI], [70, -56, 0, Math.PI / 2], [70, 56, 0, -Math.PI / 2]]) {
      const t = adTex.clone(); t.needsUpdate = true; t.repeat.set(w / 40, 1);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshBasicMaterial({ map: t })); b.position.set(x, 0.5, z); b.rotation.y = ry; scene.add(b);
    }
    arena = buildStadium(scene, { HL, HW, adTex });
    glows.push(...arena.glows);
    const poleM = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
    // banderines de córner
    const flagM = new THREE.MeshBasicMaterial({ color: 0xffd23c, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleM); pole.position.set(sx * HL, 0.75, sz * HW); scene.add(pole);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.32), flagM); f.position.set(sx * HL + 0.22, 1.35, sz * HW); scene.add(f);
    }
  }

  function animateCrowd(tNow, crowdJump) { arena.animate(tNow, crowdJump); }
  // calidad baja: el público 3D se queda (son 2 llamadas de dibujo), pero con la mitad de gente
  function setStandsVisible(visible) { arena.setDetail(visible ? 1 : 0.5); }
  function setScreen(a, b, c) { arena.setScreen(a, b, c); }

  return {
    renderer, scene, camera, FX, resize, applyWeather, setShadows, shadowFollow, rainTick, applyStadium, animateCrowd, setStandsVisible, setScreen,
    get weather() { return weather; },
  };
}
