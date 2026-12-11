// Online contra un amigo: conexión con la sala 'futbol' del servidor (api.legendcourt.com, Colyseus).
// El anfitrión simula el partido (main.js) y manda el estado; el invitado manda joystick y botones.
// La librería del cliente (lib/colyseus.js, 380 KB) sólo se descarga al abrir el online.
const SERVER = (() => {
  try { const q = new URLSearchParams(location.search).get('srv'); if (q && /^wss?:\/\/[\w.:-]+$/.test(q)) return q; } catch (_) {}
  return 'wss://api.legendcourt.com';
})();
let lib = null;
const load = () => lib || (lib = window.Colyseus ? Promise.resolve(window.Colyseus) : new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = 'lib/colyseus.js';
  s.onload = () => window.Colyseus ? res(window.Colyseus) : rej(new Error('lib'));
  s.onerror = () => { lib = null; rej(new Error('No se pudo cargar el online (¿sin conexión?)')); };
  document.head.appendChild(s);
}));
// códigos sin letras que se confunden (0/O, 1/I/L)
export function newCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
export const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// Devuelve { role, room, send(type, msg), on(type, fn), leave() }. role: 'host' crea la sala, 'guest' entra en una que existe.
// v68: si la conexión se corta sin querer (cobertura, la app pasa a segundo plano en el móvil), reintenta volver a la
// misma sala durante el tiempo que la guarda el servidor (20 s). Avisa con 'reconnecting' y 'reconnected'; sólo si no
// lo consigue llega 'close'.
export async function connect({ code, role, name }) {
  const C = await load();
  const client = new C.Client(SERVER), opts = { code: cleanCode(code), name: String(name || 'Jugador').slice(0, 16), role };
  let room;
  try { room = role === 'host' ? await client.create('futbol', opts) : await client.join('futbol', opts); }
  catch (e) {
    const m = String(e && e.message || e);
    throw new Error(role === 'guest' && /no rooms|not found|locked|full/i.test(m) ? 'No hay ninguna sala con ese código (o ya está llena)' : 'No se pudo conectar con el servidor');
  }
  const handlers = {}, emit = (t, m) => (handlers[t] || []).forEach(f => f(m));
  const on = (type, fn) => { (handlers[type] = handlers[type] || []).push(fn); };
  let left = false, retrying = false;
  const bind = r => {
    for (const t of ['role', 'start', 'peer', 'cfg', 'st', 'ev', 'end', 'in', 'ac', 'rdy', 'pg']) r.onMessage(t, m => emit(t, m));
    r.onLeave(code => {
      if (left || code === 4000) { emit('close', code); return; }       // 4000: salida pedida
      reconnect(r.reconnectionToken, code);
    });
  };
  async function reconnect(token, code) {
    if (retrying) return; retrying = true; emit('reconnecting', code);
    const until = Date.now() + 18000;
    while (!left && Date.now() < until) {
      try { room = await client.reconnect(token); bind(room); retrying = false; emit('reconnected'); return; }
      catch (_) { await new Promise(r => setTimeout(r, 1500)); }
    }
    retrying = false; if (!left) emit('close', code);
  }
  bind(room);
  return {
    role, on,
    get room() { return room; },
    send(type, msg) { try { room.send(type, msg); } catch (_) {} },
    leave() { left = true; try { room.leave(true); } catch (_) {} },
  };
}
