// Entrenamiento: decide si un intento de ejercicio ha salido bien o mal. No mueve nada: el ejercicio se juega con el
// motor del partido (mismos jugadores, física, IA y reglas) y esto sólo lee lo que ha pasado.
// c = { ball, att, def, events, d, t, restart, goal, memo }  (goal: equipo que acaba de marcar, o null; memo: estado del intento)
// res: 'ok' (bien), 'ko' (mal) o 'rep' (no cuenta: p. ej. te hacen falta; se repite)
export const LIMIT = { llegar: 15, pases: 25, recibe_delante: 10, gol: 14, robo: 15 };

export function judge(dr, c) {
  const { ball, att, def, events, d, t } = c;
  const own = ball.owner, ours = own && att.includes(own), theirs = own && def.includes(own);
  if (c.goal != null) return c.goal === 0 && dr.goal === 'gol' ? ok('¡Gol!') : ko(c.goal === 0 ? 'Gol, pero el ejercicio era otro' : 'Gol del rival');
  if (c.restart) {
    const f = [...events].reverse().find(e => e.type === 'foul');
    if (f && def.some(p => p.name === f.by)) return { res: 'rep', why: 'Falta a favor: otra vez' };
    if (f) return ko('Falta tuya');
    return ko(events.some(e => e.type === 'offside') ? 'Fuera de juego' : 'Balón fuera');
  }
  switch (dr.goal) {
    case 'llegar':
      if (theirs) return ko('Te han robado');
      if (ours && own.x * d >= dr.target) return ok('¡Llegaste!');
      break;
    case 'pases': {
      if (theirs) return ko('Pase cortado');
      const n = completedPasses(events, att);
      if (n >= dr.target) return ok(n + ' pases seguidos');
      if (t > LIMIT.pases) return ko('Se acabó el tiempo');
      return { progress: n + '/' + dr.target + ' pases' };
    }
    case 'recibe_delante':
      if (theirs) return ko('Pase cortado');
      if (ours && own !== att[0]) {
        const line = Math.max(...def.filter(p => p.role !== 'GK').map(p => p.x * d));
        return own.x * d >= line - 0.5 ? ok('Recibió a la espalda') : ko('Recibió delante de la defensa');
      }
      break;
    case 'gol': {
      if (theirs) return ko(own.role === 'GK' ? 'Parada del portero' : 'Te la quitaron');
      // tras una parada o un tiro desviado queda el rechace un momento; luego cuenta como fallo
      const m = c.memo || {}, hit = events.some(e => e.type === 'save' || e.type === 'claim' || (e.type === 'deflect' && def.some(p => p.name === e.who)));
      if (hit && m.saveT == null) m.saveT = t;
      if (m.saveT != null && t - m.saveT > 2.5 && !ours) return ko('Parada del portero');
      // tiro que no entra ni lo para nadie (fuera por poco no sale de banda si rebota): a los 4 s sin balón, fallo
      if (m.shotT == null && events.some(e => e.type === 'shot')) m.shotT = t;
      if (m.shotT != null && t - m.shotT > 4 && !ours) return ko('Sin gol');
      break;
    }
    case 'robo':
      if (ours) return ok('¡Robo!');
      if (events.some(e => e.type === 'shot' && def.some(p => p.name === e.by))) return ko('Te superó y tiró');
      if (theirs && own.x * d < -38) return ko('Te superó');
      break;
  }
  if (t > (LIMIT[dr.goal] || 15)) return ko('Se acabó el tiempo');
  return null;
}
const ok = why => ({ res: 'ok', why }), ko = why => ({ res: 'ko', why });

// pases completados: cada 'pass' de los nuestros que controla el compañero al que iba
export function completedPasses(events, att) {
  const names = new Set(att.map(p => p.name));
  let n = 0, last = null;
  for (const e of events) {
    if (e.type === 'pass' && names.has(e.by)) last = e.to;
    else if (e.type === 'control' && last && e.who === last) { n++; last = null; }
  }
  return n;
}
