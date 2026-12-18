// v116: PANEL DE RENDIMIENTO (para probar en móviles reales). Guarda el último minuto de fotogramas del partido y
// calcula FPS medios, percentiles del tiempo de fotograma, tirones, tiempo de simulación y de dibujo, una estimación de
// la latencia de entrada y, en online, cada cuánto llegan los mensajes. Todo lo mide el propio navegador: no sabe la
// temperatura, la memoria real ni el uso de la GPU, y el informe dice qué es medida y qué es estimación.
export const PERF_CAP = 3600;      // 1 min a 60 FPS
export const JANK_MS = 50;         // un fotograma de más de 50 ms se nota como tirón

export function pct(sorted, p) {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[i];
}
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const r1 = x => Math.round(x * 10) / 10;

export function createPerf(cap = PERF_CAP) {
  const ft = new Float32Array(cap), sim = new Float32Array(cap), ren = new Float32Array(cap);
  let n = 0, head = 0, jank = 0, frames = 0, pending = null, lastNet = 0;
  const lat = [], net = [];
  return {
    reset() { n = head = jank = frames = 0; pending = null; lastNet = 0; lat.length = 0; net.length = 0; },
    // un fotograma dibujado: frameMs = tiempo desde el anterior; simMs y renderMs = tiempo de JS en simular y en dibujar
    frame(frameMs, simMs, renderMs) {
      if (!(frameMs > 0) || frameMs > 1000) return;       // pestaña en segundo plano o pausa larga: no es un fotograma
      ft[head] = frameMs; sim[head] = simMs; ren[head] = renderMs; head = (head + 1) % cap; n = Math.min(cap, n + 1); frames++;
      if (frameMs > JANK_MS) jank++;
    },
    input(t) { if (pending == null) pending = t; },
    presented(t) { if (pending != null) { lat.push(t - pending); if (lat.length > 600) lat.shift(); pending = null; } },
    netMsg(t) { if (lastNet) { net.push(t - lastNet); if (net.length > 600) net.shift(); } lastNet = t; },
    stats() {
      const a = Array.from(ft.subarray(0, n)).sort((x, y) => x - y), s = Array.from(sim.subarray(0, n)).sort((x, y) => x - y), r = Array.from(ren.subarray(0, n)).sort((x, y) => x - y);
      const l = lat.slice().sort((x, y) => x - y), g = net.slice().sort((x, y) => x - y), m = mean(a);
      return {
        frames: n, totalFrames: frames, jank,
        fps: m ? r1(1000 / m) : 0, low1: a.length ? r1(1000 / pct(a, 99)) : 0,
        p50: r1(pct(a, 50)), p95: r1(pct(a, 95)), p99: r1(pct(a, 99)), max: r1(a[a.length - 1] || 0),
        simAvg: r1(mean(s)), simP95: r1(pct(s, 95)), renAvg: r1(mean(r)), renP95: r1(pct(r, 95)),
        latN: l.length, latAvg: r1(mean(l)), latP95: r1(pct(l, 95)),
        netN: g.length, netAvg: r1(mean(g)), netP95: r1(pct(g, 95)), netMax: r1(g[g.length - 1] || 0),
      };
    },
  };
}

// Texto del informe (para copiar o compartir). info: datos del dispositivo y del dibujo en el momento de pedirlo.
export function perfReport(st, info = {}) {
  const L = [];
  L.push('ER27 · informe de rendimiento' + (info.version ? ' · ' + info.version : ''));
  if (info.date) L.push(info.date);
  L.push('');
  L.push('MEDIDO (últimos ' + st.frames + ' fotogramas de partido):');
  L.push('· FPS medios: ' + st.fps + ' · 1 % más lentos: ' + st.low1 + ' FPS');
  L.push('· Tiempo de fotograma: mediana ' + st.p50 + ' ms · p95 ' + st.p95 + ' ms · p99 ' + st.p99 + ' ms · máx ' + st.max + ' ms');
  L.push('· Tirones (> 50 ms): ' + st.jank + ' de ' + st.totalFrames + ' fotogramas');
  L.push('· Simulación (JS): media ' + st.simAvg + ' ms · p95 ' + st.simP95 + ' ms');
  L.push('· Dibujo (JS que prepara y envía a la GPU; no es el tiempo de la GPU): media ' + st.renAvg + ' ms · p95 ' + st.renP95 + ' ms');
  if (info.calls != null) L.push('· Último fotograma: ' + info.calls + ' llamadas de dibujo · ' + info.tris + ' triángulos · ' + info.textures + ' texturas');
  if (info.res) L.push('· Resolución interna: ' + info.res + ' (escala ' + info.pr + '×) · calidad ' + info.quality + (info.lowDetail ? ' · modo ahorro activo' : '') + ' · límite ' + info.cap);
  if (info.players != null) L.push('· Jugadores en el campo: ' + info.players);
  L.push('');
  L.push('ESTIMADO:');
  L.push(st.latN ? '· Latencia de entrada: media ' + st.latAvg + ' ms · p95 ' + st.latP95 + ' ms (desde el toque hasta el siguiente fotograma; no incluye la pantalla)' : '· Latencia de entrada: sin toques registrados');
  L.push(st.netN ? '· Online: mensajes cada ' + st.netAvg + ' ms de media · p95 ' + st.netP95 + ' ms · peor ' + st.netMax + ' ms' : '· Online: sin partido online');
  L.push('');
  L.push('DISPOSITIVO (lo que dice el navegador):');
  if (info.ua) L.push('· ' + info.ua);
  if (info.screen) L.push('· Pantalla ' + info.screen + ' · densidad ' + info.dpr + ' · núcleos ' + (info.cores || '?') + (info.mem ? ' · memoria aprox. ' + info.mem + ' GB' : ''));
  if (info.gpu) L.push('· GPU: ' + info.gpu);
  L.push('No disponible en el navegador: temperatura, memoria exacta y uso de la GPU.');
  return L.join('\n');
}
