import * as THREE from '../lib/three.module.min.js';
import { tx } from './i18n.js';
import { FAN2 as FAN } from './crowd-fan2.js';

// v51: estadio de verdad en 3D (antes: cuatro planos inclinados con una foto de público).
// Dos anillos de grada con escalones, ~20.000 espectadores en 3D (InstancedMesh, v96: 1 llamada por parte) que se
// mueven en el sombreador (de pie, balanceo, saltos en el gol), techo con cerchas y focos en el borde, cinta LED
// entre anillos, videomarcadores en los fondos y esquinas cerradas. Todo generado aquí, sin recursos externos.

const SEAT = 0.72;               // separación entre asientos (m)
export function buildStadium(scene, { HL, HW, adTex }) {
  const root = new THREE.Group(); root.name = 'stadium'; scene.add(root);
  // v52: partes que se ven según las mejoras del estadio de Mi Equipo (setLevels); fuera de Mi Equipo, todo
  const P = {}; for (const k of ['low', 'upS', 'upE', 'shell', 'roof', 'lamps', 'poles', 'screen', 'vip']) { P[k] = new THREE.Group(); P[k].name = k; root.add(P[k]); }
  const glows = [];
  const U = { uT: { value: 0 }, uJump: { value: 0 }, uHype: { value: 0.3 } };
  const concrete = new THREE.MeshLambertMaterial({ color: 0x5b6270 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1f29 });
  const seatM = new THREE.MeshLambertMaterial({ color: 0x23406e });
  const steel = new THREE.MeshLambertMaterial({ color: 0xc9ced6 });
  const roofM = new THREE.MeshLambertMaterial({ color: 0x2a303b, side: THREE.DoubleSide });

  // ---- público: torso (caja con hombros) y cabeza, color por persona; se anima en el sombreador ----
  // v96: un aficionado modelado en Blender (js/crowd-fan.js) en vez de caja + cabeza: una sola malla por parte de grada.
  const fanG = new THREE.BufferGeometry();
  fanG.setAttribute('position', new THREE.Float32BufferAttribute(FAN.p, 3));
  fanG.setAttribute('normal', new THREE.Float32BufferAttribute(FAN.n, 3));
  fanG.setAttribute('aMask', new THREE.Float32BufferAttribute(FAN.m, 1));
  fanG.setAttribute('aArm', new THREE.Float32BufferAttribute(FAN.a, 1));
  fanG.rotateY(Math.PI); fanG.scale(1.05, 1.05, 1.05); fanG.translate(0, 0.12, 0);   // el instanciado espera el frente en +z
  // v101: hombros con las mismas transformaciones que la malla (giro de 180º, escala y subida): los brazos giran ahí
  const shR = new THREE.Vector3(FAN.sh[0], FAN.sh[1], FAN.sh[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiplyScalar(1.05).add(new THREE.Vector3(0, 0.12, 0));
  U.uSh = { value: new THREE.Vector3(Math.abs(shR.x), shR.y, shR.z) };
  const people = [];            // {x,y,z,ry} en coordenadas del mundo
  const crowdMat = (base) => {
    const m = new THREE.MeshLambertMaterial({ color: base });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      // v96: piel, pelo y pantalón por persona; la parte baja queda en la sombra de la fila de delante
      sh.fragmentShader = 'varying float vMask; varying vec3 vSkin; varying float vY; varying float vPh; varying float vBack;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 shirt = diffuseColor.rgb;
          vec3 hair = mix(vec3(0.035, 0.025, 0.02), vec3(0.32, 0.22, 0.12), step(0.82, fract(vPh * 13.0)));
          // v101: 0 piel, 1 camiseta, 2 pantalón, 4 manga, 5 mano (entre manga y mano se mezcla: manga remangada)
          float skinW = 1.0 - smoothstep(0.0, 1.0, vMask) + smoothstep(4.0, 5.0, vMask);
          vec3 trou = vec3(0.07, 0.075, 0.09) + 0.08 * fract(vPh * 5.0);
          vec3 c = mix(mix(shirt, trou, step(1.5, vMask) * step(vMask, 2.5)), vSkin, clamp(skinW, 0.0, 1.0));
          if (vMask < 0.5 && vY > 1.0 && (vY > 1.11 || vBack > 0.0)) c = hair;
          // v104: uno de cada tres lleva bufanda a rayas del color de su camiseta
          if (fract(vPh * 7.3) < 0.33 && vMask < 3.5 && vY > 0.86 && vY < 0.975) c = mix(shirt, vec3(0.93), step(0.5, fract(vY * 40.0)));
          float ao = 0.5 + 0.5 * smoothstep(0.2, 0.95, vY);
          diffuseColor.rgb = c * ao * (0.78 + 0.3 * fract(vPh * 3.7));
        }`);
      // v101: brazos que se levantan al celebrar (casi todos los dos; algunos uno o con el puño), aplausos con tensión y
      // de pie en los goles; giran alrededor del hombro y las normales con ellos
      const ARM = `
        float armAx = 0.0, armAz = 0.0; vec3 armS = vec3(0.0);
        if (abs(aArm) > 0.5) {
          float ph0 = aPh * 6.2831, style = fract(aPh * 11.0), side = aArm;
          float g = uJump * (style < 0.55 ? 1.0 : style < 0.8 ? (side > 0.0 ? 1.0 : 0.2) : 0.55);
          float pump = g * 0.45 * sin(uT * 9.0 + ph0 + side);
          float clap = (1.0 - uJump) * uHype * 0.55 * max(0.0, sin(uT * 8.0 + ph0)) * step(0.62, fract(aPh * 17.0));
          armS = vec3(sign(position.x) * uSh.x, uSh.y, uSh.z);
          armAx = -(g * 2.55 + pump + clap);
          armAz = -sign(position.x) * g * 0.4;
        }`;
      const rot = v => `{ float c = cos(armAx), s = sin(armAx); ${v} = vec3(${v}.x, c * ${v}.y - s * ${v}.z, s * ${v}.y + c * ${v}.z);
          c = cos(armAz); s = sin(armAz); ${v} = vec3(c * ${v}.x - s * ${v}.y, s * ${v}.x + c * ${v}.y, ${v}.z); }`;
      sh.vertexShader = 'uniform float uT; uniform float uJump; uniform float uHype; uniform vec3 uSh; attribute float aPh; attribute float aMask; attribute float aArm; attribute vec3 aSkin;\nvarying float vMask; varying vec3 vSkin; varying float vY; varying float vPh; varying float vBack;\n'
        + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + ARM + '\n if (abs(aArm) > 0.5) ' + rot('objectNormal'))
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (abs(aArm) > 0.5) { vec3 q = transformed - armS; ${rot('q')} transformed = armS + q; }
        vMask = aMask; vSkin = aSkin; vY = position.y; vPh = aPh; vBack = -position.z - 0.03;
        float ph = aPh * 6.2831;
        float stand = clamp(uJump * 1.6 - fract(aPh * 3.1) * 0.5, 0.0, 1.0);          // en el gol casi todos se levantan
        float hop = max(0.0, sin(uT * 10.0 + ph)) * (0.16 + 0.16 * fract(aPh * 7.0));
        transformed.y += stand * 0.3 + uJump * hop + uHype * 0.04 * sin(uT * 2.3 + ph * 3.0);
        transformed.z += stand * 0.06;
        transformed.x += 0.05 * sin(uT * 1.3 + ph * 5.0) * (0.4 + uHype);`);
    };
    return m;
  };

  // ---- una grada: escalones extruidos a lo largo de un lado ----
  // Marco local: x a lo largo, z hacia fuera del campo, y arriba. place(obj) la gira y la mueve a su lado.
  function tier(len, rows, depth, rise, y0, z0, place, crowd, yb = 0, part = 'low') {
    const s = new THREE.Shape(); s.moveTo(0, yb); s.lineTo(0, y0);
    for (let r = 0; r < rows; r++) { s.lineTo(r * depth, y0 + (r + 1) * rise); s.lineTo((r + 1) * depth, y0 + (r + 1) * rise); }
    s.lineTo(rows * depth, yb); s.lineTo(0, yb);
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
    // el perfil está en (x=fuera, y=arriba) y se extruye en z: lo pasamos a (z=fuera, x=a lo largo)
    g.rotateY(-Math.PI / 2); g.translate(len / 2, 0, 0);
    const m = new THREE.Mesh(g, [dark, seatM]); m.position.z = z0; place(m); P[part].add(m);
    if (crowd) for (let r = 0; r < rows; r++) for (let x = -len / 2 + 1.2; x < len / 2 - 1.2; x += SEAT) {
      const v = new THREE.Vector3(x + (Math.random() - 0.5) * 0.12, y0 + (r + 1) * rise, z0 + r * depth + depth * 0.45);
      const o = new THREE.Object3D(); place(o); v.applyEuler(o.rotation).add(o.position);
      people.push({ x: v.x, y: v.y, z: v.z, ry: o.rotation.y, part });
    }
    // frente de la grada (antepecho) en hormigón
    const lip = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.25), concrete); lip.position.set(0, y0 + 0.55, z0 - 0.1);
    const go = new THREE.Group(); go.add(lip); place(go); P[part].add(go);
    return { top: y0 + rows * rise, back: z0 + rows * depth };
  }
  // cuatro lados: banda (+z / -z) y fondos (+x / -x). En el marco local la grada mira hacia -z (al campo).
  const sideAt = (zSign) => o => { o.rotation.y = zSign > 0 ? 0 : Math.PI; if (zSign < 0) o.position.z = -o.position.z; };
  const endAt = (xSign) => o => { const z = o.position.z; o.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2; o.position.set(xSign * z, o.position.y, 0); };
  const S0 = HW + 10.5, E0 = HL + 10;                      // 44,5 y 62,5: detrás de la pista perimetral
  const lowRows = 17, lowD = 0.85, lowR = 0.44, upRows = 15, upD = 0.9, upR = 0.6;
  const sideLen = 2 * (E0 + lowRows * lowD) + 2, endLen = 2 * S0 - 1;
  let L1 = null, L2 = null;
  for (const sg of [1, -1]) {
    L1 = tier(sideLen, lowRows, lowD, lowR, 1.25, S0, sideAt(sg), true);
    tier(endLen, lowRows, lowD, lowR, 1.25, E0, endAt(sg), true);
  }
  // segundo anillo: empieza encima del fondo del primero, con 3 m de vuelo, tras una franja de palcos
  const upY = L1.top + 3.2, upZs = L1.back - 3, upZe = E0 + lowRows * lowD - 3;
  for (const sg of [1, -1]) {
    const upEndX = upZe + upRows * upD;
    L2 = tier(2 * upEndX, upRows, upD, upR, upY, upZs, sideAt(sg), true, upY - 1.2, 'upS');
    tier(2 * upZs - 1, upRows, upD, upR, upY, upZe, endAt(sg), true, upY - 1.2, 'upE');
  }
  // palcos (franja oscura con cristal iluminado) y cinta LED con publicidad entre anillos
  const boxM = new THREE.MeshBasicMaterial({ color: 0x9fc6ff, transparent: true, opacity: 0.35 });
  const led = adTex ? adTex.clone() : null; if (led) { led.needsUpdate = true; led.repeat.set(sideLen / 40, 1); }
  const ledM = led ? new THREE.MeshBasicMaterial({ map: led }) : new THREE.MeshBasicMaterial({ color: 0x0f2d6b });
  // palcos al fondo del primer anillo (bajo el vuelo) y cinta LED en el frente del segundo
  const ring = (len, lowBack, upFront, place, part) => {
    const g = new THREE.Group(), gv = new THREE.Group(), h = upY - 1.2 - L1.top;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.4), dark); wall.position.set(0, L1.top + h / 2, lowBack + 0.2); g.add(wall);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(len - 2, h * 0.5), boxM); glass.position.set(0, L1.top + h * 0.55, lowBack - 0.02); gv.add(glass);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), ledM); band.position.set(0, upY - 0.6, upFront - 0.03); g.add(band);
    place(g); place(gv); P[part].add(g); if (part === 'upS') P.vip.add(gv); else P[part].add(gv);
  };
  for (const sg of [1, -1]) { ring(sideLen, L1.back, upZs, sideAt(sg), 'upS'); ring(endLen, E0 + lowRows * lowD, upZe, endAt(sg), 'upE'); }
  // muro trasero hasta el techo (cierra el cielo detrás de la grada) y esquinas
  const roofY = L2.top + 4.5, roofMain = 40, backZ = L2.back, backX = upZe + upRows * upD;
  const roofAt = z => z > 0 ? roofMain : roofY;   // tribuna principal (+z): techo alto, la cámara de televisión va debajo
  for (const sg of [1, -1]) {
    const hw = roofAt(sg); const w1 = new THREE.Mesh(new THREE.BoxGeometry(2 * backX + 2, hw, 0.6), dark); w1.position.set(0, hw / 2, sg * (backZ + 0.3)); P.shell.add(w1);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, roofY, 2 * backZ + 2), dark); w2.position.set(sg * (backX + 0.3), roofY / 2, 0); P.upE.add(w2);
  }
  // esquinas: bloque de grada en diagonal para que no se vea el cielo entre banda y fondo
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(14, L2.top, 14), dark);
    c.position.set(sx * (E0 + lowRows * lowD + 4), L2.top / 2, sz * (S0 + lowRows * lowD + 4)); P.upE.add(c);
  }

  // ---- techo: anillo continuo con vuelo hacia el campo, cerchas blancas y focos en el borde ----
  const roofIn = { z: S0 + 2, x: E0 + 2 }, roofOut = { z: backZ + 1, x: backX + 1 };
  const roofSlab = (w, d, x, z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), roofM); r.position.set(x, roofAt(z), z); P.roof.add(r); };
  for (const sg of [1, -1]) {
    roofSlab(2 * roofOut.x, roofOut.z - roofIn.z, 0, sg * (roofIn.z + roofOut.z) / 2);
    roofSlab(roofOut.x - roofIn.x, 2 * roofIn.z, sg * (roofIn.x + roofOut.x) / 2, 0);  // z=0: altura normal
  }
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 64;
  { const g = glowCv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.2, 'rgba(255,250,225,.55)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const glowM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const lampG = new THREE.BoxGeometry(1.6, 0.9, 0.5);
  const lamps = [];
  const edge = (x, z, ry, y) => { lamps.push([x, z, ry, y]); };
  for (let x = -roofIn.x; x <= roofIn.x; x += 5) for (const sg of [1, -1]) edge(x, sg * roofIn.z, sg > 0 ? 0 : Math.PI, roofAt(sg));
  for (let z = -roofIn.z + 4; z <= roofIn.z - 4; z += 5) for (const sg of [1, -1]) edge(sg * roofIn.x, z, sg > 0 ? -Math.PI / 2 : Math.PI / 2, roofY);
  const lampI = new THREE.InstancedMesh(lampG, lampM, lamps.length); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  lamps.forEach(([x, z, ry, y], i) => {
    e.set(-0.5, ry, 0, 'YXZ'); q.setFromEuler(e); mtx.compose(new THREE.Vector3(x, y - 0.6, z), q, new THREE.Vector3(1, 1, 1)); lampI.setMatrixAt(i, mtx);
    if (i % 2 === 0) { const s = new THREE.Sprite(glowM); s.position.set(x * 0.985, y - 0.7, z * 0.985); s.scale.set(9, 9, 1); P.lamps.add(s); glows.push(s); }
  });
  P.lamps.add(lampI);
  // torres de focos clásicas en las esquinas (estadio sin techo o con pocos focos)
  { const poleM = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 30, 8), poleM); pole.position.set(sx * (E0 + lowRows * lowD + 5), 15, sz * (S0 + lowRows * lowD + 5)); P.poles.add(pole);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.6), lampM); panel.position.set(sx * (E0 + lowRows * lowD + 4), 31, sz * (S0 + lowRows * lowD + 4)); panel.lookAt(0, 0, 0); P.poles.add(panel);
      const glow = new THREE.Sprite(glowM); glow.position.copy(panel.position); glow.scale.set(26, 26, 1); P.poles.add(glow); glows.push(glow);
    } }
  // cerchas: vigas blancas del muro al borde del techo, cada 10 m
  const trussG = new THREE.BoxGeometry(0.35, 0.35, 1);
  const truss = [];
  for (let x = -roofOut.x + 5; x <= roofOut.x - 5; x += 10) for (const sg of [1, -1]) truss.push([x, sg * roofIn.z, x, sg * roofOut.z, roofAt(sg)]);
  for (let z = -roofIn.z + 5; z <= roofIn.z - 5; z += 10) for (const sg of [1, -1]) truss.push([sg * roofIn.x, z, sg * roofOut.x, z, roofY]);
  const trI = new THREE.InstancedMesh(trussG, steel, truss.length);
  truss.forEach(([x1, z1, x2, z2, y], i) => {
    const a = new THREE.Vector3(x1, y + 0.45, z1), b = new THREE.Vector3(x2, y + 1.8, z2), L = a.distanceTo(b);
    const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)); q.setFromRotationMatrix(m);
    mtx.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, L)); trI.setMatrixAt(i, mtx);
  });
  P.roof.add(trI);

  // ---- videomarcadores en los dos fondos, colgados bajo el techo ----
  const scrCv = document.createElement('canvas'); scrCv.width = 512; scrCv.height = 160;
  const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
  const scrM = new THREE.MeshBasicMaterial({ map: scrTex, fog: false });
  for (const sg of [1, -1]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.4, 18.4), dark); fr.position.set(sg * (roofIn.x + 6), roofY - 4.4, 0); P.screen.add(fr);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), scrM); sc.position.set(sg * (roofIn.x + 5.68), roofY - 4.4, 0); sc.rotation.y = sg > 0 ? -Math.PI / 2 : Math.PI / 2; P.screen.add(sc);
    for (const z of [-7, 7]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, roofY - 7.6, 0.5), steel); leg.position.set(sg * (roofIn.x + 6.2), (roofY - 7.6) / 2, z); P.screen.add(leg); }
  }
  function setScreen(a = 'ELEVEN REIGN 27', b = '', c = '#ffd23c') {
    a = tx(a); b = tx(b);   // v89: idioma
    const g = scrCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 160);
    gr.addColorStop(0, '#0b1730'); gr.addColorStop(1, '#050a16'); g.fillStyle = gr; g.fillRect(0, 0, 512, 160);
    g.fillStyle = c; g.fillRect(0, 0, 512, 6); g.fillRect(0, 154, 512, 6);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.font = '900 54px system-ui,sans-serif'; g.fillText(a, 256, b ? 60 : 80, 490);
    if (b) { g.fillStyle = c; g.font = '800 34px system-ui,sans-serif'; g.fillText(b, 256, 120, 490); }
    scrTex.needsUpdate = true;
  }
  setScreen();

  // ---- instancias del público: un juego por parte de la grada (primer anillo, segundo en bandas, segundo en fondos) ----
  const shirts = [0x263446, 0x3f5068, 0x6b5650, 0x7d8285, 0x8f8272, 0x343b47, 0x1f2a37, 0x7a3030, 0xb9b3a4, 0x2f5577, 0xa88f40, 0x1c1c1c, 0xcfcfcf, 0x4a5a3a];
  const skins = [0xf1c9a5, 0xe0ac82, 0xc98f62, 0xa8714a, 0x7a4b30, 0x4a2a19];
  const col = new THREE.Color(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const crowds = ['low', 'upS', 'upE'].map(part => {
    const list = people.filter(p => p.part === part);
    // orden aleatorio fijo: al bajar el aforo se vacían asientos repartidos, no filas enteras
    for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
    const n = list.length, tg = fanG.clone();
    const ph = new Float32Array(n); for (let i = 0; i < n; i++) ph[i] = Math.random();
    const skin = new Float32Array(n * 3);
    tg.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1)); tg.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
    const torso = new THREE.InstancedMesh(tg, crowdMat(0xffffff), n), head = torso;
    list.forEach((p, i) => {
      q.setFromEuler(e.set(0, p.ry + Math.PI + (Math.random() - 0.5) * 0.4, 0));
      sc.set(0.9 + Math.random() * 0.25, 0.92 + Math.random() * 0.16, 1);
      mtx.compose(pos.set(p.x, p.y, p.z), q, sc); torso.setMatrixAt(i, mtx); head.setMatrixAt(i, mtx);
      torso.setColorAt(i, col.setHex(shirts[(Math.random() * shirts.length) | 0]));
      col.setHex(skins[(Math.random() * skins.length) | 0]); skin[i * 3] = col.r; skin[i * 3 + 1] = col.g; skin[i * 3 + 2] = col.b;
    });
    torso.frustumCulled = false; P[part].add(torso);
    // un tercio con la camiseta del local: se recolorean en setFill
    // v100: rincón de la afición visitante (medio fondo izquierdo): casi todos con la camiseta del rival
    const homeIdx = [], awayIdx = [];
    for (let i = 0; i < n; i++) { const p = list[i]; if (p.x < -HL - 1 && p.z > -2) { if (Math.random() < 0.78) awayIdx.push(i); } else if (Math.random() < 0.4) homeIdx.push(i); }
    return { torso, head, n, homeIdx, awayIdx };
  });
  const N = crowds.reduce((a, c) => a + c.n, 0);

  // v104: banderas que ondean en las primeras filas (más fuerte y más rápido en los goles), con los colores de los dos
  // equipos (el visitante en su rincón); un solo dibujo para todas: plano con mástil, la onda va en el sombreador
  const front = people.filter(p => p.part === 'low' && p.y < 4.2);
  const flagN = Math.min(46, front.length), flagPick = [];
  for (let i = 0; i < flagN; i++) flagPick.push(front[(Math.random() * front.length) | 0]);
  const flagG = new THREE.PlaneGeometry(1.5, 0.95, 10, 2); flagG.translate(0.75, 2.05, 0);
  const flagM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  flagM.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uT; uniform float uJump; varying float vFx; varying float vFy;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float k = position.x / 1.5, ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61;
      float sp = 3.0 + 4.0 * uJump, amp = (0.12 + 0.22 * uJump) * k;
      transformed.z += amp * sin(uT * sp + ph - position.x * 3.2);
      transformed.y += -0.12 * k * k * (1.0 - uJump) + uJump * 0.35 * sin(uT * 6.0 + ph);
      vFx = k; vFy = position.y;`);
    sh.fragmentShader = 'varying float vFx; varying float vFy;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), step(0.34, fract(vFx * 1.5 + 0.17)) * step(fract(vFx * 1.5 + 0.17), 0.66));`);
  };
  const flagI = new THREE.InstancedMesh(flagG, flagM, flagN), poleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 5).translate(0, 1.3, 0), steel, flagN);
  const flagAway = [];
  flagPick.forEach((p, i) => {
    q.setFromEuler(e.set(0, p.ry + Math.PI + (Math.random() - 0.5) * 0.6, 0)); mtx.compose(pos.set(p.x, p.y + 0.4, p.z), q, sc.set(1, 1, 1));
    flagI.setMatrixAt(i, mtx); poleI.setMatrixAt(i, mtx); flagI.setColorAt(i, col.setHex(0xffffff));
    flagAway.push(p.x < -HL - 1 && p.z > -2);
  });
  flagI.frustumCulled = poleI.frustumCulled = false; P.low.add(flagI, poleI);

  let lastKey = '', fill = 1, detail = 1;
  const applyCount = () => { for (const c of crowds) c.torso.count = c.head.count = Math.round(c.n * fill * detail);
    flagI.count = poleI.count = Math.round(flagN * (detail < 1 ? 0.5 : 1)); };   // v104: con detalle bajo, la mitad de banderas
  function setDetail(k) { detail = k; applyCount(); }
  function setFill(f = 0.94, seat = '#2b3342', home = null, away = null) {
    const key = f.toFixed(2) + seat + home + away; if (key === lastKey) return; lastKey = key;
    fill = Math.max(0, Math.min(1, f)); applyCount();
    seatM.color.set(seat).multiplyScalar(0.8);
    const c = new THREE.Color();
    for (let i = 0; i < flagN; i++) flagI.setColorAt(i, c.set((flagAway[i] ? away : home) || (i % 2 ? '#d6262b' : '#1d4fa3')));
    if (flagI.instanceColor) flagI.instanceColor.needsUpdate = true;
    for (const cr of crowds) { cr.homeIdx.forEach((i, k) => cr.torso.setColorAt(i, home ? c.set(home) : c.setHex(shirts[k % shirts.length]))); cr.awayIdx.forEach((i, k) => cr.torso.setColorAt(i, away ? c.set(away) : c.setHex(shirts[k % shirts.length]))); cr.torso.instanceColor.needsUpdate = true; }
  }
  // Mi Equipo: gradas 0-1 sólo el primer anillo, 2-3 segundo anillo en las bandas, 4-5 en todo el estadio.
  // Techo (necesita gradas 2), focos en el borde del techo o torres clásicas, videomarcador y palcos VIP.
  function setLevels(lv) {
    const full = !lv, L = k => full ? 5 : (lv[k] | 0);
    const upS = L('stands') >= 2, upE = L('stands') >= 4, roof = L('roof') >= 1 && upS, lamps = roof && L('lights') >= 1;
    P.upS.visible = upS; P.upE.visible = upE; P.shell.visible = upS; P.roof.visible = roof;
    P.lamps.visible = lamps; P.poles.visible = !lamps; P.screen.visible = L('screen') >= 1; P.vip.visible = upS && L('vip') >= 1;
  }
  function animate(t, jump) { U.uT.value = t; U.uJump.value = Math.min(1, Math.max(0, jump)); U.uHype.value = 0.3 + 0.7 * U.uJump.value; }
  function setVisible(v) { for (const c of crowds) c.torso.visible = c.head.visible = v; }
  return { root, glows, setFill, setDetail, setLevels, animate, setVisible, setScreen, count: N, roofY };
}
