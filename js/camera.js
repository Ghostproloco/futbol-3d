// Encuadre de la cámara (sin Three.js): devuelve la posición deseada y el punto al que mirar como [x, y, z].
// render() en main.js sólo suaviza hacia estos valores. Así el encuadre se prueba en node (tests/camera.test.js).
const HL = 52.5, HW = 34;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// s: { state, mode, portrait, ball:{x,z,vx}, ctrl:{x,z}|null, restart:{taker,selection}|null, showroom, t }
export function cameraFrame(s) {
  // plano de tiro: tras un disparo del jugador la cámara se queda un instante con el que chuta (se ve el golpeo y la
  // salida del balón) y luego vuelve a seguir al balón
  if (s.shooter && s.state === 'play') { const k = clamp(s.shooter.k, 0, 1), b = s.ball;
    s = { ...s, ball: { ...b, x: b.x + (s.shooter.x - b.x) * k * 0.6, z: b.z + (s.shooter.z - b.z) * k * 0.6, vx: b.vx * (1 - k) }, boxZoom: Math.max(s.boxZoom || 0, k * 0.7) }; }
  const { ball, ctrl } = s;
  const spread = (s.mode === 'tactical' ? 1.25 : s.mode === 'close' ? 0.85 : 1) * (1 - 0.28 * (s.boxZoom || 0));   // más cerca al encarar en el área
  if (s.restart && s.state === 'freeze') {          // balón parado: entre el lanzador y su objetivo
    // (córner con el área en la banda cercana: antes el área quedaba bajo los botones; se pesa más el receptor
    // y se mira un poco por delante para subir la jugada en pantalla)
    const p = s.restart.taker, t = s.restart.selection || p;
    const cx = clamp(p.x * 0.4 + t.x * 0.6, -HL + 10, HL - 10), cz = p.z * 0.4 + t.z * 0.6;
    return { pos: [cx - 2, 25 * spread, Math.min(46, cz * 0.5 + 33 * spread)], look: [cx, 0, cz * 0.75 + 3] };
  }
  // v101: descanso: la cámara sigue por detrás a tu jugador camino del túnel
  if (s.htWalk) { const f = s.ctrl || { x: 0, z: 0 }; return { pos: [f.x + 3.5, 3.6, f.z + 10.5], look: [f.x * 0.8, 1.1, f.z - 9] }; }   // por detrás y arriba: se ve el túnel al fondo
  // v101: pitido final: travelling lento que se acerca girando al mejor del equipo que gana (de 11 a 5,5 m)
  if (s.focus && s.state === 'final') {
    const f = s.focus, k = Math.min(1, (s.ftT || 0) / 4.4), e = k * k * (3 - 2 * k), sz = Math.sign(f.z) || 1;
    const a = Math.atan2(-sz, -(Math.sign(f.x) || 1) * 0.6) + (e - 0.5) * 0.7, d = 11 - e * 5.5;
    return { pos: [f.x + Math.cos(a) * d, 2.3 - e * 0.8, f.z + Math.sin(a) * d], look: [f.x, 0.55 + e * 0.25, f.z] };   // mirando algo bajo: los jugadores quedan por encima del rótulo
  }
  // v102: cinemática de falta / revisión de penalti: plano a la altura de los jugadores que gira despacio alrededor
  if (s.cine) {
    // v115: desde el lado de la banda más cercana, más alto y mirando hacia dentro del campo: de fondo se ve césped (antes
    // el plano era bajo y en horizontal y media pantalla era grada y público)
    const c = s.cine, k = Math.min(1, c.t / 1.2), e = k * k * (3 - 2 * k), a = -0.45 + c.t * 0.12, d = 9.5 - e * 2.6, sz = c.z < 0 ? -1 : 1;
    const pz = clamp(c.z + sz * Math.cos(a) * d, -HW - 3, HW + 3);
    return { pos: [c.x + Math.sin(a) * d, 4.6 - e * 1.2, pz], look: [c.x, 0.95, c.z] };
  }
  // gol y jugador del partido: plano cercano desde dentro del campo hacia la grada (se ve la celebración)
  if (s.focus && (s.state === 'goal' || s.state === 'mvp')) {
    const f = s.focus, sz = Math.sign(f.z) || 1, sx = Math.sign(f.x) || 1, near = s.state === 'mvp' ? 4.2 : 6.5;
    return { pos: [f.x - sx * near * 0.55, s.state === 'mvp' ? 1.7 : 2.6, f.z - sz * near], look: [f.x, s.state === 'mvp' ? 1.15 : 0.9, f.z] };
  }
  if (s.showroom) return { pos: [4.4, 2.1, 4.7], look: [0, 1.05, 0] };
  if (s.state === 'intro') { const a = s.t * 0.22; return { pos: [Math.sin(a) * 48, 16 + Math.sin(a * 0.7) * 4, Math.cos(a) * 40], look: [0, 0, 0] }; }
  if (s.state === 'replay') {
    const sg = Math.sign(ball.x) || 1;
    // segundo ángulo: detrás de la portería, a media altura, mirando a la jugada
    if (s.replayAngle === 1) return { pos: [sg * (HL + 9), 4.2, clamp(ball.z * 0.4, -8, 8)], look: [ball.x, 1, ball.z] };
    return { pos: [ball.x - sg * 13, 6.5, ball.z + 12], look: [ball.x, 1, ball.z] };
  }
  // Pro: baja y detrás de la jugada, en diagonal desde la banda cercana, mirando hacia la portería que se ataca
  if (s.mode === 'pro') {
    const d = s.attackDir || 1, z = s.boxZoom || 0, tx = clamp(ball.x + ball.vx * 0.35, -HL + 4, HL - 4);
    // más cerca que antes (14/10,5/17): los jugadores se ven el doble de grandes y se lee el gesto del golpeo
    const back = (s.portrait ? 12 : 9) * (1 - 0.2 * z), h = (s.portrait ? 9.5 : 6.8) * (1 - 0.15 * z);
    return { pos: [tx - d * back, h, ball.z * 0.6 + (s.portrait ? 15 : 11.5) * (1 - 0.15 * z)], look: [tx + d * 3.5, 0.6, ball.z * 0.95 + 1.8] };
  }
  // Transmisión: sigue al balón también en profundidad (antes se quedaba atrás en la banda cercana y el balón
  // caía bajo el HUD) y mezcla un poco al jugador controlado si está cerca, para que no se salga de plano.
  const tx = clamp(ball.x + ball.vx * 0.28, -HL + 12, HL - 12);
  const near = ctrl && Math.hypot(ctrl.x - ball.x, ctrl.z - ball.z) < 22 ? 0.22 : 0;
  const fx = tx * (1 - near) + clamp(ctrl ? ctrl.x : tx, -HL + 12, HL - 12) * near;
  const fz = ball.z * (1 - near) + (ctrl ? ctrl.z : ball.z) * near;
  return {
    pos: [fx - 2, (s.portrait ? 27 : 22) * spread, fz * 0.5 + (s.portrait ? 36 : 32) * spread],
    // banda cercana: el balón queda algo por encima del centro (lejos de joystick y botones); banda lejana:
    // casi centrado para que el pase hacia dentro del campo siga en plano
    look: [fx + 1.5, 0, fz * (fz > 0 ? 0.88 : 0.97) + 2.5],
  };
}
