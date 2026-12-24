// v117: carga de la base de motion matching (assets/players/mm.bin) sin congelar la pantalla. Prepararla son cientos de
// milisegundos de cálculo: se hace en un trabajador (js/mm-worker.js) mientras la página sigue con el modelo, y los
// arrays vuelven sin copiarse. Sin trabajadores de módulo (Safari anterior a 15) o si el trabajador falla o no contesta,
// se prepara aquí mismo a trozos de 8 ms.
import { readMM } from './mm.js';
const WORKER_WAIT = 12000;
async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }
function inWorker(buf) {
  return new Promise((ok, ko) => {
    const w = new Worker(new URL('./mm-worker.js', import.meta.url), { type: 'module' }), end = (f, v) => { clearTimeout(t); w.terminate(); f(v); };
    const t = setTimeout(() => end(ko, new Error('mm-worker: sin respuesta')), WORKER_WAIT);
    w.onmessage = e => e.data.db ? end(ok, e.data.db) : end(ko, new Error(e.data.error)); w.onerror = e => { e.preventDefault?.(); end(ko, new Error('mm-worker: ' + (e.message || 'no arranca'))); };
    w.postMessage(buf);
  });
}
export async function loadMM(url) {
  const buf = await get(url);
  if (typeof Worker === 'function') try { return await inWorker(buf); } catch (e) { console.warn(e.message); }
  return readMM(buf, 8);
}
