// Funciones sólo de la app de Android (Capacitor). En la web no hace nada.
//  · Notificaciones locales (no salen del móvil, no usan servidor ni recogen datos):
//      - recordatorio al día siguiente con algo concreto (próximo partido de la carrera, objetivos diarios...)
//      - otro a los 3 días si no vuelves
//      - los lunes, retos nuevos de Eventos
//    Se reprograman cada vez que sales de la app. El permiso (Android 13+) se pide después del primer
//    partido terminado, no al abrir. Se pueden apagar en Ajustes (gl_notif = 'off').
//  · Botón "atrás" de Android: pausa el partido, vuelve a la pantalla anterior o sale desde el inicio.
const Cap = typeof window !== 'undefined' ? window.Capacitor : null;
export const NATIVE = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = NATIVE ? Cap.Plugins : {};
const KEY = 'gl_notif';
const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };

// textos (se elige uno al azar en cada programación)
const pick = a => a[(Math.random() * a.length) | 0];
const T = {
  career: n => [
    ['👔 El vestuario te espera, míster', `${n.label}: ${n.home} vs ${n.away}. La directiva está mirando.`],
    ['⚽ Hay partido', `${n.home} vs ${n.away} (${n.label}). ¿Sales con el mismo once?`],
    ['📋 Rueda de prensa cancelada', `Mejor hablar en el campo: ${n.home} vs ${n.away}.`],
  ],
  daily: [
    ['🎯 Objetivos de hoy', 'Tienes objetivos diarios con monedas esperando en Mi Equipo.'],
    ['⭐ Tu once te necesita', 'Completa los objetivos de hoy y abre un sobre nuevo.'],
    ['💰 Monedas sobre el césped', 'Juega un partido de Mi Equipo y cobra los objetivos del día.'],
  ],
  back: [
    ['👑 Rule The Game', 'Han pasado unos días. Tu equipo sigue entrenando sin ti…'],
    ['⚽ ¿Echamos un partido?', 'Cuatro minutos, un gol en el descuento y a dormir tranquilo.'],
    ['🏟 El estadio está lleno', 'La afición pregunta por su entrenador. Vuelve a Eleven Reign 27.'],
  ],
  events: [
    ['⚑ Retos nuevos esta semana', 'Los Eventos se han renovado: nuevas misiones con monedas.'],
    ['🏆 Lunes de retos', 'Nuevos eventos en Modos de juego. ¿Los superas todos?'],
  ],
};
const at = (days, hour, min = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, min, 0, 0); return d; };
const nextMonday = () => { const d = new Date(), k = (8 - d.getDay()) % 7 || 7; return at(k, 10, 30); };

export const Native = {
  get on() { return NATIVE && get() !== 'off'; },
  get asked() { return get() != null; },
  // ctx() => { career: {label, home, away} | null }
  init({ onBack, ctx }) {
    if (!NATIVE) return;
    this.ctx = ctx;
    const App = P.App;
    if (App) {
      App.addListener('backButton', () => { if (!onBack()) App.exitApp(); });
      App.addListener('pause', () => this.schedule());
      App.addListener('resume', () => this.clear());
    }
    this.clear();
  },
  async clear() {
    const LN = P.LocalNotifications; if (!LN) return;
    try { const p = await LN.getPending(); if (p.notifications.length) await LN.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) }); } catch (e) {}
  },
  // tras el primer partido terminado: pedir permiso una sola vez
  async maybeAsk() {
    if (!NATIVE || this.asked) return;
    const LN = P.LocalNotifications; if (!LN) return;
    try { const r = await LN.requestPermissions(); set(r.display === 'granted' ? 'on' : 'off'); } catch (e) { set('off'); }
  },
  async setEnabled(v) {
    if (!NATIVE) return false;
    if (v) { set('on'); const LN = P.LocalNotifications; try { const r = await LN.requestPermissions(); if (r.display !== 'granted') { set('off'); return false; } } catch (e) { set('off'); return false; } }
    else { set('off'); this.clear(); }
    return v;
  },
  async schedule() {
    const LN = P.LocalNotifications; if (!LN || !this.on) return;
    try {
      const perm = await LN.checkPermissions(); if (perm.display !== 'granted') return;
      await this.clear();
      const c = (this.ctx && this.ctx()) || {};
      const first = c.career ? pick(T.career(c.career)) : pick(T.daily), back = pick(T.back), ev = pick(T.events);
      const mk = (id, [title, body], when) => ({ id, title, body, schedule: { at: when, allowWhileIdle: true }, smallIcon: 'ic_stat_er', iconColor: '#D5FF5F' });
      await LN.schedule({ notifications: [mk(2701, first, at(1, 19)), mk(2702, back, at(3, 18, 30)), mk(2703, ev, nextMonday())] });
    } catch (e) {}
  },
};
