// Tutorial guiado: un partido normal con un panel arriba que explica cada control y señala su botón.
// dc: el texto con el esquema de botones clásico (sin deslizar), si cambia.
// Cada paso se da por hecho con los mismos eventos que registra el partido (pase raso, bombeado, al hueco, tiro,
// regate, entrada). Mientras dura, el reloj no corre. La primera vez que se completa da 500 monedas.
export const TUT_STEPS = [
  { el: 'jbase', t: 'Mueve al jugador', d: 'Arrastra el joystick. Tu jugador es el del aro amarillo.', move: true },
  { el: 'b-pass', t: 'Pase raso', d: 'Apunta con el joystick a un compañero y toca PASE. La flecha blanca enseña adónde va.', ok: e => e.type === 'pass' && e.team === 0 && e.kind === 'raso' },
  { el: 'b-pass', t: 'Pase bombeado', d: 'Mantén PASE hasta que la flecha se vuelva azul y en arco, y suelta.', ok: e => e.type === 'pass' && e.team === 0 && (e.kind === 'alto' || e.lofted) },
  { el: 'b-long', t: 'Pase al hueco', d: 'Toca AL HUECO: el balón va por delante del delantero, a la espalda de la defensa (flecha verde).', ok: e => e.type === 'pass' && e.team === 0 && e.kind === 'hueco' },
  { el: 'b-shoot', t: 'Tiro', d: 'Mantén TIRO para cargar y suelta. Si sueltas con la barra en la franja verde, golpeo perfecto (más preciso y fuerte). Al soltar, desliza: ↑ vaselina · ↓ raso · ↔ rosca.', dc: 'Mantén TIRO para cargar y suelta. Si sueltas con la barra en la franja verde, golpeo perfecto (más preciso y fuerte).', ok: e => e.type === 'shot' && e.team === 0 },
  { el: 'b-sprint', t: 'Regate', d: 'Con el balón, desliza el dedo desde SPRINT: ↔ ruleta · ↑ sombrero · ↓ amago · en diagonal, elástica o caño.', dc: 'Con el balón, toca SPRINT un momento: tu jugador regatea hacia donde apunta el joystick.', ok: e => e.type === 'skill' && e.team === 0 },
  { el: 'b-shoot', t: 'Defender', d: 'Cuando el rival tenga el balón, ENTRADA (el mismo botón que TIRO) le roba. PASE cambia al jugador más cercano.', ok: e => (e.type === 'tackle_start' || e.type === 'steal') && e.team === 0 },
];
export const TUT_REWARD = 500;
