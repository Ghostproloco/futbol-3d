import { clipStart, clipStop, clipShare, clipCaption } from './clip.js';

const REC_N = 480, REC_F = 22 * 6 + 3;

export function createReplay(match) {
  const { roster, ball, canvas, clamp, $, flash, afterGoal, humanTeam, onlineGuest,
    showShareGoal, setState, endCelebration } = match;

  const rec = Array.from({ length: REC_N }, () => new Float32Array(REC_F)), recT = new Float64Array(REC_N);
  let recI = 0, recCount = 0, recClock = 0, rp = null;
  let replayDone = false, replayAngle = 0;
  function record(dt) {
    recClock += dt; const f = rec[recI]; let k = 0;
    for (const p of roster) { f[k++] = p.x; f[k++] = p.z; f[k++] = p.face; f[k++] = p.phase; f[k++] = p.vx; f[k++] = p.vz; }
    f[k++] = ball.x; f[k++] = ball.y; f[k++] = ball.z;
    recT[recI] = recClock; recI = (recI + 1) % REC_N; recCount = Math.min(REC_N, recCount + 1);
  }
  function startReplay() {
    replayDone = true;
    const idx = [], newest = (recI - 1 + REC_N) % REC_N;
    for (let n = 0; n < recCount; n++) { const i = (newest - n + REC_N) % REC_N; if (recClock - recT[i] > 4) break; idx.push(i); }
    idx.reverse();
    if (idx.length < 20) { afterGoal(); return; }
    for (const p of roster) { p.kickT = p.slideT = p.diveT = 0; p.stun = 0; }
    rp = { idx, t: 0, t0: recT[idx[0]], dur: recT[idx[idx.length - 1]] - recT[idx[0]], k: 0 };
    setState('replay'); replayAngle = 0; flash(match.replayTitle || 'REPETICIÓN', 9000);
    // golazo para compartir: se graba la repetición de los goles de una persona (no en simulaciones ni del invitado online)
    const g = match.goals[match.goals.length - 1];
    if (g && humanTeam(g.team) && !match.autoplay && !onlineGuest() && !window.__noClip) {
      const { clubs, score } = match;
      clipStart(canvas, `${g.name || 'Gol'} ${g.min}' · ${clubs[0].short || ''} ${score[0]}-${score[1]} ${clubs[1].short || ''}`.trim());
    }
  }
  function stepReplay(dt) {
    rp.t += dt * (replayAngle === 0 ? 0.75 : 0.5);
    if (rp.t >= rp.dur) {
      if (replayAngle === 0) { replayAngle = 1; rp.t = Math.max(0, rp.dur - 2.6); rp.k = 0; flash('REPETICIÓN · OTRO ÁNGULO', 9000); clipCaption('CÁMARA LENTA'); return; }   // segunda vista: los últimos 2,6 s a cámara lenta
      endReplay(); return;
    }
    const T = rp.t0 + rp.t, n = rp.idx.length;
    while (rp.k < n - 2 && recT[rp.idx[rp.k + 1]] <= T) rp.k++;
    const a = rec[rp.idx[rp.k]], b = rec[rp.idx[rp.k + 1]], ta = recT[rp.idx[rp.k]], tb = recT[rp.idx[rp.k + 1]];
    const w = clamp((T - ta) / Math.max(1e-4, tb - ta), 0, 1); let k = 0;
    for (const p of roster) {
      p.x = a[k] + (b[k] - a[k]) * w; p.z = a[k + 1] + (b[k + 1] - a[k + 1]) * w; p.face = a[k + 2];
      p.phase = a[k + 3] + (b[k + 3] - a[k + 3]) * w; p.vx = a[k + 4]; p.vz = a[k + 5]; k += 6;
    }
    ball.x = a[k] + (b[k] - a[k]) * w; ball.y = a[k + 1] + (b[k + 1] - a[k + 1]) * w; ball.z = a[k + 2] + (b[k + 2] - a[k + 2]) * w;
    const df = Math.max(1e-4, tb - ta); ball.vx = (b[k] - a[k]) / df; ball.vz = (b[k + 2] - a[k + 2]) / df;
  }
  function endReplay() {
    $('banner').classList.remove('on');
    setState('goal');
    endCelebration();
    clipStop().then(c => { if (c) showShareGoal(); });
  }
  async function shareGoal(ev) { ev?.stopPropagation(); const r = await clipShare(); if (r === 'download') flash('VÍDEO DESCARGADO', 1500); else if (r === 'error') flash('NO SE PUDO COMPARTIR', 1500); }

  return {
    record, startReplay, stepReplay, endReplay, shareGoal,
    canStart() { return !replayDone && recCount > 40; },
    resetGoal() { replayDone = false; },
    get frameCount() { return recCount; },
    set frameCount(value) { recCount = value; },
    get angle() { return replayAngle; },
    set angle(value) { replayAngle = value; },
  };
}
