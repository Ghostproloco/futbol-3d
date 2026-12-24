import { angleDelta } from './motion.js';
import { stepRateDir } from './models.js';

const ANIM_N = ['passT', 'kickT', 'diveT', 'slideT', 'swingK', 'skillT', 'catchT', 'tapT', 'punchT', 'getUpT', 'windup', 'throwT', 'stun', 'pokeT', 'headT', 'gkThrowT', 'carryT', 'turnK', 'heelT', 'controlT', 'blockT', 'restartWindup', 'lookYaw', 'lookPitch', 'tapSide', 'strikeW0', 'skillDur', 'diveDir', 'shield', 'kickingFoot', 'celeType', 'sta', 'tackleT', 'touchFoot', 'jockeyD'];
const ANIM_B = ['holdBall', 'holdThrow', 'diveLow', 'diveHigh', 'gkReady', 'waving', 'dejected', 'celebrating', 'tapLong'];
const ANIM_S = ['strikeKind', 'kickStyle', 'skillType', 'controlKind', 'catchKind'];

export const roundOnline = value => Math.round((+value || 0) * 100) / 100;

export function createOnlineSync({ roster, ball, clamp }) {
  const r2 = roundOnline;
  const frames = [];
  let restart = null, focus = null;

  const ridx = p => p ? roster.indexOf(p) : -1;
  function snapPlayer(p) {
    const a = {}; for (let i = 0; i < ANIM_N.length; i++) { const v = p[ANIM_N[i]]; if (v) a[i] = r2(v); }
    let bits = 0; for (let i = 0; i < ANIM_B.length; i++) if (p[ANIM_B[i]]) bits |= 1 << i;
    const s = {}; for (let i = 0; i < ANIM_S.length; i++) if (p[ANIM_S[i]]) s[i] = p[ANIM_S[i]];
    return [r2(p.x), r2(p.z), r2(p.face), r2(p.vx), r2(p.vz), p.g.visible ? 1 : 0, a, bits, s,
      p.skillDir ? [r2(p.skillDir.x), r2(p.skillDir.z)] : 0, p.strikeContact ? [r2(p.strikeContact.x), r2(p.strikeContact.y), r2(p.strikeContact.z)] : 0, p.celeMate ? ridx(p.celeMate) : -1,
      p.nextTouch != null && p.nextTouch < 0.7 ? r2(p.nextTouch) : null];   // v117: próximo toque al conducir
  }

  function snapshot({ state, clock, half, flip, score, ctrl, setPiece, restart, focus, replayAngle }) {
    return { s: state, c: r2(clock), h: half, f: flip, sc: score.slice(), b: [ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz].map(r2),
      o: ridx(ball.owner), k: ridx(ctrl), sp: setPiece || 0, rs: restart ? [restart.team, ridx(restart.taker), ridx(restart.selection), restart.placed ? 1 : 0, restart.phase || '', restart.kind || '', r2(restart.spot ? restart.spot.z : 0), restart.pending && restart.pending.action === 'long' ? 1 : 0] : 0,
      fc: ridx(focus), ra: replayAngle || 0, p: roster.map(snapPlayer) };
  }

  function interpolate(dt, applyState) {
    if (!frames.length) return;
    const now = performance.now() - 90;                      // se dibuja ~90 ms por detrás para poder interpolar
    let a = frames[0], b = frames[frames.length - 1];
    for (let i = 0; i < frames.length - 1; i++) if (frames[i].t <= now && frames[i + 1].t >= now) { a = frames[i]; b = frames[i + 1]; break; }
    const k = b.t > a.t ? clamp((now - a.t) / (b.t - a.t), 0, 1) : 1, A = a.d, D = b.d, L = (x, y) => x + (y - x) * k;
    applyState(D);
    ball.x = L(A.b[0], D.b[0]); ball.y = L(A.b[1], D.b[1]); ball.z = L(A.b[2], D.b[2]); ball.vx = D.b[3]; ball.vy = D.b[4]; ball.vz = D.b[5];
    ball.owner = roster[D.o] || null;
    // v77: también si está colocado, la fase, el tipo y el punto: el invitado dibuja la trayectoria de su saque
    restart = D.rs ? { team: D.rs[0], taker: roster[D.rs[1]] || ball, selection: roster[D.rs[2]] || null, placed: !!D.rs[3], phase: D.rs[4] || '',
      kind: D.rs[5] || '', spot: { z: D.rs[6] || 0 }, pending: D.rs[7] ? { action: 'long' } : null } : null;
    focus = roster[D.fc] || null;
    for (let i = 0; i < roster.length; i++) {
      const p = roster[i], e = A.p[i], f = D.p[i]; if (!p || !f) continue;
      const ea = e || f;
      p.x = L(ea[0], f[0]); p.z = L(ea[1], f[1]); p.face = ea[2] + angleDelta(ea[2], f[2]) * k; p.vx = f[3]; p.vz = f[4];
      p.g.visible = p.shadow.visible = !!f[5];
      for (let j = 0; j < ANIM_N.length; j++) p[ANIM_N[j]] = f[6][j] || 0;
      for (let j = 0; j < ANIM_B.length; j++) p[ANIM_B[j]] = !!(f[7] & (1 << j));
      for (let j = 0; j < ANIM_S.length; j++) p[ANIM_S[j]] = f[8][j] || null;
      p.skillDir = f[9] ? { x: f[9][0], z: f[9][1] } : null; p.strikeContact = f[10] ? { x: f[10][0], y: f[10][1], z: f[10][2] } : null; p.celeMate = roster[f[11]] || null;
      // v117: la animación prevé con lo que PIDE el jugador; aquí no se sabe (y lo último que simuló este móvil ya no vale)
      p.nextTouch = f[12] ?? null; p.wantX = p.wantZ = p.aim = p.cut = null;
      const sp = Math.hypot(p.vx, p.vz); if (sp > 0.15) p.phase += dt * sp * stepRateDir(p, sp);
    }
    return D;
  }

  function receive(data) {
    if (!data || !Array.isArray(data.p)) return;
    frames.push({ t: performance.now(), d: data });
    if (frames.length > 5) frames.shift();
  }

  function reset(clearFocus = true) {
    frames.length = 0;
    restart = null;
    if (clearFocus) focus = null;
  }

  return {
    snapshot, receive, interpolate, reset,
    get frameCount() { return frames.length; },
    get restart() { return restart; },
    get focus() { return focus; },
  };
}
