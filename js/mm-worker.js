// Trabajador que prepara la base de motion matching fuera del hilo del juego (lo crea js/mm-load.js).
import { readMM } from './mm.js';
onmessage = async e => {
  try {
    const db = await readMM(e.data), move = new Set(), add = o => { for (const k in o) if (ArrayBuffer.isView(o[k])) move.add(o[k].buffer); };
    add(db); for (const t in db.byTag) add(db.byTag[t]);
    postMessage({ db }, [...move]);
  } catch (err) { postMessage({ error: String(err && err.message || err) }); }
};
