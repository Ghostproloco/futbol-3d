// Cola de acciones (v117): lo que se pulsa un poco antes de tiempo no se pierde. Módulo puro: ni DOM ni partido.
// main.js mete aquí la acción cuando todavía no se puede hacer (durante un regate, un tropiezo, la recuperación de una
// entrada, el primer toque o el golpeo anterior) y pregunta en cada paso de simulación con take(). Sale en cuanto es legal,
// una sola vez; se tira si caduca, si cambia la situación (el balón ya es de otro) o si cambia el jugador controlado.
// Tiempos en segundos de SIMULACIÓN (con el juego parado no corren).
export const TTL = Object.freeze({ pass: 0.5, through: 0.5, cross: 0.5, shot: 0.5, skill: 0.6, tackle: 0.5 });
export const FOLLOW_TTL = 0.6;                  // pedida mientras sale el pase anterior: la hace el receptor
export const RECEIVE_MIN = 0.6, RECEIVE_MAX = 1.2;   // pedida con el balón en camino: vive hasta que llega (acotado)

// Con el balón en camino, la acción depende de una llegada concreta: aguanta hasta entonces y el control.
export const receiveTtl = eta => Math.max(RECEIVE_MIN, Math.min(RECEIVE_MAX, (Number.isFinite(eta) ? eta : 0) + 0.35));

// Grupo: las acciones con balón se excluyen entre sí (la última manda); la entrada va aparte.
const groupOf = kind => kind === 'tackle' ? 'def' : 'ball';

// Situaciones: 'attacking' (tienes el balón) · 'receiving' (te llega) · 'loose' (suelto) · 'defending' (lo tiene el rival) · 'mate' (lo tiene un compañero)
export function staleReason(item, env) {
  if (env.t - item.t > item.ttl + 1e-9) return 'expired';
  if (item.kind === 'tackle') { if (env.who !== item.who) return 'player'; return env.ctx === 'attacking' || env.ctx === 'receiving' || env.ctx === 'mate' ? 'context' : null; }
  if (env.ctx === 'defending' || env.ctx === 'mate') return 'context';
  if (env.who !== item.who) return item.follow && env.ctx === 'receiving' ? null : 'player';
  return null;
}

export class ActionQueue {
  constructor(onDrop = null) { this.items = []; this.onDrop = onDrop; this.n = 0; }
  get size() { return this.items.length; }
  get kind() { return this.items.length ? this.items[this.items.length - 1].kind : null; }
  // { kind, who, ctx, t, hold, ttl?, follow?, ... }: los campos de más viajan con la acción (gesto, dirección, función)
  push(item) {
    const it = { ctx: 'attacking', hold: 0, follow: false, ...item, id: ++this.n };
    if (!Number.isFinite(it.ttl)) it.ttl = it.follow ? FOLLOW_TTL : TTL[it.kind] ?? 0.4;
    const g = groupOf(it.kind), old = this.items.find(q => groupOf(q.kind) === g);
    if (old) this.#drop(old, 'replaced', it.t);   // pulsar dos veces no la hace dos veces
    this.items.push(it); return it;
  }
  find(kind) { return this.items.find(q => q.kind === kind) || null; }
  // Devuelve la acción que ya se puede hacer (sacada de la cola: no puede repetirse) o null.
  take(env, ready) {
    for (const it of [...this.items]) {
      const why = staleReason(it, env);
      if (why) { this.#drop(it, why, env.t); continue; }
      if (ready(it)) { this.#remove(it); return it; }
    }
    return null;
  }
  clear(group = null, why = 'cleared', t = null) { for (const it of [...this.items]) if (!group || groupOf(it.kind) === group) this.#drop(it, why, t ?? it.t); }
  #remove(it) { const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); }
  #drop(it, why, t) { this.#remove(it); this.onDrop && this.onDrop(it, why, t - it.t); }
}
