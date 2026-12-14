// Árbitro y jueces de línea: sólo se dibujan (no cuentan para la IA ni para el contacto con el balón).
// El árbitro sigue la jugada en diagonal a unos 14 m del balón y enseña la tarjeta tras una falta;
// cada juez de línea va por su banda a la altura del penúltimo defensor y levanta el banderín en un fuera de juego.
import * as THREE from '../lib/three.module.min.js';
import { buildPlayer, animate, setDetail } from './models.js';

const HL = 52.5, HW = 34;
const _hv = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KIT = { plain: true, name: 'Árbitro', short: 'ARB', c1: '#161616', c2: '#e8c816', shorts: '#111111', socks: '#111111', pattern: 'plain', gk: '#161616' };

function official(scene, num) {
  const p = buildPlayer({ kit: KIT, num: '', gk: false, skin: num % 4, hair: num % 3, hairCol: 1, beard: num === 0 ? 1 : 0, height: 1, build: 1 });
  Object.assign(p, { x: 0, z: 0, vx: 0, vz: 0, face: 0, phase: num, sta: 1, stun: 0, lookYaw: 0, lookPitch: 0, celeType: 0, celebrating: false });
  scene.add(p.g); return p;
}

export function createOfficials(scene) {
  const ref = official(scene, 0), lines = [official(scene, 1), official(scene, 2)];
  ref.z = 8; lines[0].z = -HW - 1.6; lines[1].z = HW + 1.6; lines[0].x = 15; lines[1].x = -15;
  // tarjeta (en la mano levantada del árbitro) y banderines
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0xffd400, side: THREE.DoubleSide }));
  card.visible = false; scene.add(card);
  const flags = lines.map((l, i) => {
    const f = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.28), new THREE.MeshBasicMaterial({ color: i ? 0xff3b30 : 0xffd400, side: THREE.DoubleSide }));
    stick.position.y = 0.27; cloth.position.set(0.15, 0.44, 0); f.add(stick, cloth); scene.add(f); return f;
  });
  let cardT = 0, flagT = 0, flagSide = 0, refGo = null;   // v102: refGo = {x, z, lx, lz}: el árbitro va a ese punto (cinemática de falta)
  const move = (o, tx, tz, vmax, dt) => {
    const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
    const v = d > 0.4 ? Math.min(vmax, d * 1.6) : 0, k = 1 - Math.exp(-dt * 4);
    o.vx += ((d > 0 ? dx / d * v : 0) - o.vx) * k; o.vz += ((d > 0 ? dz / d * v : 0) - o.vz) * k;
    o.x += o.vx * dt; o.z += o.vz * dt;
  };
  const face = (o, tx, tz, dt) => { const want = Math.atan2(tz - o.z, tx - o.x); let da = want - o.face; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; o.face += da * Math.min(1, dt * 6); };
  return {
    all: [ref, ...lines],
    // ctx: { ball, lineA, lineB (x del penúltimo defensor en cada mitad, en coordenadas del mundo), live, cam }
    update(dt, t, ctx) {
      const b = ctx.ball;
      if (ctx.live) {
        // árbitro: en diagonal (lado contrario al de la banda del balón), por detrás de la jugada
        const tx = clamp(b.x - Math.sign(b.x || 1) * 9, -HL + 8, HL - 8), tz = clamp(b.z * 0.4 + (b.z > 0 ? -10 : 10), -HW + 4, HW - 4);
        move(ref, tx, tz, 7, dt);
        move(lines[0], clamp(ctx.lineA, 0, HL), -HW - 1.6, 7.5, dt); lines[0].z = -HW - 1.6;
        move(lines[1], clamp(ctx.lineB, -HL, 0), HW + 1.6, 7.5, dt); lines[1].z = HW + 1.6;
      } else { for (const o of [ref, ...lines]) { o.vx *= 0.9; o.vz *= 0.9; } }
      if (refGo) move(ref, refGo.x, refGo.z, 6.8, dt);
      ref.cardShow = cardT > 0 ? Math.min(2.8, (2.6 - cardT) * 1.08) : null;   // v82: gesto capturado de enseñar la tarjeta
      for (const o of [ref, ...lines]) {
        if (o === ref && refGo) face(o, refGo.lx, refGo.lz, dt); else face(o, b.x, b.z, dt); const sp = Math.hypot(o.vx, o.vz);
        o.phase += dt * (sp > 0.3 ? 3 + sp * 0.9 : 0);
        if (ctx.cam) setDetail(o, ctx.cam.position.distanceTo(o.g.position) < 16);
        animate(o, t, dt);
        o.g.position.set(o.x, 0, o.z); o.g.rotation.y = -o.face;
      }
      // tarjeta: brazo derecho arriba y la tarjeta sobre la mano
      cardT -= dt; card.visible = cardT > 0;
      if (cardT > 0) {
        ref.arms[1].rotation.z = 2.9; ref.elbows[1].rotation.z = 0.1;
        ref.g.updateMatrixWorld(true);
        const B = ref.skin && ref.skin.bones, hb = B && B.hand_l && B.hand_r ? (B.hand_l.getWorldPosition(card.position).y > B.hand_r.getWorldPosition(_hv).y ? B.hand_l : B.hand_r) : null;
        if (hb) { hb.getWorldPosition(card.position); card.position.y += 0.12; } else { ref.wrists[1].getWorldPosition(card.position); card.position.y += 0.16; }   // en la mano (la que está arriba)
        card.lookAt(ctx.cam ? ctx.cam.position : new THREE.Vector3(0, 20, 40));
      }
      flagT -= dt;
      lines.forEach((l, i) => {
        const up = flagT > 0 && flagSide === i, fx = Math.cos(l.face), fz = Math.sin(l.face);
        if (up) { l.arms[1].rotation.z = 2.95; l.elbows[1].rotation.z = 0; }
        const f = flags[i];
        l.g.updateMatrixWorld(true); l.wrists[1].getWorldPosition(f.position); if (!up) f.position.y -= 0.05;   // en la mano
        f.rotation.set(0, -l.face, up ? 0 : Math.PI * 0.92);
        f.children[1].rotation.y = up ? Math.sin(t * 14) * 0.35 : 0;
      });
    },
    card(color) { card.material.color.setHex(color === 'red' ? 0xe8202a : 0xffd400); cardT = 2.6; },
    flag(x) { flagSide = x >= 0 ? 0 : 1; flagT = 2.4; },
    goTo(g) { refGo = g; },   // v102: null = vuelve a seguir el juego
    get ref() { return ref; },
    get cardUp() { return cardT > 0; }, get flagUp() { return flagT > 0; },
    setVisible(v, withLines = true) { ref.g.visible = v; for (const o of lines) o.g.visible = v && withLines; for (const f of flags) f.visible = v && withLines; if (!v) card.visible = false; },
  };
}
