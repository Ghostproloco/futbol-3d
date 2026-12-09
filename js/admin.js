// Modo administrador. Se activa sólo al entrar con Google en una cuenta de la lista (verificada por Google).
// En el repositorio (público) no se guarda el correo, sólo su huella SHA-256.
// Es un juego de un jugador: los poderes cambian tu partida y tu club, nunca los de otras personas.
const ADMIN_SHA256 = new Set(['ec59c66c68856a53be9bbc82927a1405b0220bdb5ca041b889e324f5f75e2821']);
export const Admin = {
  on: false,
  // poderes del partido (se apagan al cerrar sesión)
  flags: { slow: false, speed: false, laser: false, fire: false, aura: false, wall: false },
  reset() { for (const k in this.flags) this.flags[k] = false; },
};
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function set(on) {
  Admin.on = on; if (!on) Admin.reset();
  document.body.classList.toggle('is-admin', on);
  dispatchEvent(new Event('gl-admin'));
}
export async function checkAdmin(user) {
  let on = false;
  try { if (user && user.email && user.emailVerified !== false && crypto.subtle) on = ADMIN_SHA256.has(await sha256(user.email.trim().toLowerCase())); } catch (_) {}
  set(on); return on;
}
addEventListener('gl-user', e => { checkAdmin(e.detail); });
// pruebas automáticas: comprobar el panel sin una cuenta real
export function adminTest(on) { if (navigator.webdriver) set(!!on); }
// pruebas automáticas: añadir la huella de un correo de prueba (así el correo real no aparece en las pruebas)
export function adminTestHash(hex) { if (navigator.webdriver) ADMIN_SHA256.add(hex); }
export const adminHash = sha256;
