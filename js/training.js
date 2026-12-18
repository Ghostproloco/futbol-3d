// Entrenamiento: decide si un intento de ejercicio ha salido bien o mal. No mueve nada: el ejercicio se juega con el
// motor del partido (mismos jugadores, física, IA y reglas) y esto sólo lee lo que ha pasado.
// c = { ball, att, def, events, d, t, restart, goal, memo }  (goal: equipo que acaba de marcar, o null; memo: estado del intento)
// res: 'ok' (bien), 'ko' (mal) o 'rep' (no cuenta: p. ej. te hacen falta; se repite)
export const LIMIT = { llegar: 15, pases: 25, recibe_delante: 10, gol: 14, robo: 15, regate: 12 };

// El resultado lleva además 'tip': por qué salió así (lo que se vio en el intento) y qué probar la próxima vez.
export function judge(dr, c) {
  const r = decide(dr, c);
  if (r && r.res && r.res !== 'rep') r.tip = explain(dr, r, c);
  return r;
}
function decide(dr, c) {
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
      if (theirs) return ko(events.some(e => e.type === 'pass' && att.some(p => p.name === e.by)) ? 'Pase cortado' : 'Te la quitaron');
      const n = completedPasses(events, att);
      if (n >= dr.target) return ok(n + ' pases seguidos');
      if (t > LIMIT.pases) return ko('Se acabó el tiempo');
      return { progress: n + '/' + dr.target + ' pases' };
    }
    case 'recibe_delante':
      if (theirs) return ko(events.some(e => e.type === 'pass' && att.some(p => p.name === e.by)) ? 'Pase cortado' : 'Te la quitaron');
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
    case 'regate': {   // v115: superar al defensa con el balón (1,5 m por detrás de ti)
      if (theirs) return ko('Te la quitaron');
      const line = Math.max(...def.filter(p => p.role !== 'GK').map(p => p.x * d));
      if (ours && own.x * d > line + 1.5) return ok(events.some(e => e.type === 'skill' && e.ok && att.some(p => p.name === e.by)) ? '¡Le has regateado!' : 'Le superaste');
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

// Explicación a partir de los eventos del intento (no inventa: si no hay nada claro, no dice nada)
export function explain(dr, r, c) {
  const { events, att, def } = c, ours = n => att.some(p => p.name === n), theirs = n => def.some(p => p.name === n);
  const last = type => [...events].reverse().find(e => e.type === type);
  const pass = [...events].reverse().find(e => e.type === 'pass' && ours(e.by)), steal = last('steal'), foul = last('foul'), shot = [...events].reverse().find(e => e.type === 'shot' && ours(e.by));
  if (r.res === 'ok') {
    if (dr.goal === 'robo') return steal && steal.kind === 'slide' ? 'Plancha limpia: el pie llegó al balón antes que al rival.' : 'Entraste cuando el balón se separó de su pie.';
    if (dr.goal === 'recibe_delante') return 'El pase salió con el delantero ya arrancando, a la espalda de la defensa.';
    if (dr.goal === 'gol' && shot) return shot.dist > 16 ? 'Tiro lejano bien colocado.' : 'Llegaste cerca y tiraste lejos del portero.';
    if (dr.goal === 'pases') return 'Cada pase fue a un compañero con la línea libre.';
    if (dr.goal === 'llegar') return 'Conduciste por el espacio libre, lejos del alcance de los defensores.';
    if (dr.goal === 'regate') return r.why === '¡Le has regateado!' ? 'Regate a la distancia justa y salida hacia el lado libre.' : 'Le ganaste con cambio de ritmo y dirección.';
    return '';
  }
  if (foul && ours(foul.by)) return foul.kind === 'slide' ? 'Plancha al cuerpo: entra de frente o de lado, con el balón lejos de su pie.' : 'Llegaste al rival antes que al balón: espera a que se lo adelante.';
  if (r.why === 'Fuera de juego') return 'Tu compañero estaba más adelantado que el último defensor: pasa antes.';
  if (r.why === 'Pase cortado' && pass) {
    const cut = [...events].reverse().find(e => (e.type === 'intercept' || e.type === 'control' || e.type === 'steal') && theirs(e.who || e.by));
    if (pass.kind === 'raso' && cut && cut.type !== 'steal') return 'Un defensor tapaba la línea: otro compañero, conduce para abrirla o pase alto.';
    if (pass.kind === 'alto') return 'El pase alto tardó y el defensor llegó antes: raso si la línea está libre.';
    return 'Le entraron al recibir: pasa a quien tenga espacio, no a uno marcado.';
  }
  if (dr.goal === 'regate' && r.why === 'Te la quitaron') {
    const sk = [...events].reverse().find(e => e.type === 'skill' && ours(e.by));
    if (!sk) return 'Regatea antes de llegar a él: toque corto de SPRINT con el stick hacia el lado libre.';
    if (!sk.ok) return sk.od != null && sk.od > 2.8 ? 'Regate demasiado lejos: no se lo cree; espera a tenerlo a unos 2 m.' : sk.od != null && sk.od < 1.3 ? 'Regate demasiado cerca: no hay sitio; hazlo un poco antes.' : 'No se lo creyó: mejor cuando venga lanzado hacia ti, o con un jugador con más regate.';
    return 'Saliste bien pero el balón quedó a su alcance: tras el regate acelera hacia el lado libre.';
  }
  if (r.why === 'Te han robado' || r.why === 'Te la quitaron') {
    if (!steal) return 'El rival se quedó el balón: pásala o protégela antes de que llegue.';
    if (steal && steal.kind === 'slide') return 'Balón separado del pie y se tiró en plancha: toque más corto o suéltala antes.';
    return 'Lo dejaste a su alcance: cambia de dirección, protégelo o pasa antes.';
  }
  if (r.why === 'Parada del portero') return shot && shot.tz != null && Math.abs(shot.tz) < 1.5 ? 'Tiro al centro: apunta con el stick hacia un palo.' : 'Tiro a su alcance: acércate más o tira colocado (suelta TIRO antes).';
  if (r.why === 'Sin gol') return 'Se fue fuera: menos potencia (barra en amarillo) y apunta dentro.';
  if (r.why === 'Recibió delante de la defensa') return 'Pasaste antes de que arrancara el delantero: espera su carrera y usa HUECO.';
  if (r.why === 'Te superó' || r.why === 'Te superó y tiró') return 'Te lanzaste y te dejó atrás: CONTENER de cara y entra cuando se separe el balón.';
  if (r.why === 'Se acabó el tiempo') return dr.goal === 'pases' ? 'Se te fue el tiempo: pases más rápidos, de primeras si puedes.' : 'Demasiado tiempo con el balón: decide antes.';
  if (r.why === 'Balón fuera') return 'El balón salió del campo: menos fuerza o mira hacia dónde apuntas.';
  return r.res === 'ko' ? 'Prueba otra opción: otro compañero, otro momento o conducir al hueco.' : '';
}
