// Estudio Eleven Reign · widget para Scriptable (iPhone)
// Lee el estado del estudio que actualiza Claude y lo muestra en la pantalla de inicio.
const URL_ESTADO = "https://raw.githubusercontent.com/Ghostproloco/futbol-3d/claude/estudio-estado/estudio.json";
const URL_PANEL = "https://claude.ai/artifact/1z4iE8BQfRaSqzMiRu4XdL";
const C = { fondo1: "#1b1840", fondo2: "#2c2668", texto: "#f3f1ff", suave: "#b3aedb", ambar: "#ffb547", verde: "#6be38f", cian: "#5ee6ff" };

const fm = FileManager.local();
const cache = fm.joinPath(fm.documentsDirectory(), "estudio-eleven.json");

async function leerEstado() {
  try {
    const r = new Request(URL_ESTADO + "?t=" + Date.now());
    r.timeoutInterval = 10;
    const j = await r.loadJSON();
    fm.writeString(cache, JSON.stringify(j));
    return { j, sinRed: false };
  } catch (e) {
    if (fm.fileExists(cache)) return { j: JSON.parse(fm.readString(cache)), sinRed: true };
    return { j: null, sinRed: true };
  }
}

function barra(pc, ancho, alto) {
  const dc = new DrawContext();
  dc.size = new Size(ancho, alto); dc.opaque = false; dc.respectScreenScale = true;
  const fondo = new Path(); fondo.addRoundedRect(new Rect(0, 0, ancho, alto), alto / 2, alto / 2);
  dc.addPath(fondo); dc.setFillColor(new Color("#ffffff", 0.15)); dc.fillPath();
  const w = Math.max(alto, ancho * Math.min(100, Math.max(0, pc)) / 100);
  const lleno = new Path(); lleno.addRoundedRect(new Rect(0, 0, w, alto), alto / 2, alto / 2);
  dc.addPath(lleno); dc.setFillColor(new Color(C.verde)); dc.fillPath();
  return dc.getImage();
}

function texto(dest, t, tam, color, negrita, lineas) {
  const x = dest.addText(t);
  x.font = negrita ? Font.boldRoundedSystemFont(tam) : Font.regularRoundedSystemFont(tam);
  x.textColor = new Color(color);
  x.lineLimit = lineas || 1;
  return x;
}

function fila(w, p, color, tam) {
  const s = w.addStack(); s.layoutHorizontally(); s.centerAlignContent();
  const punto = s.addText("● "); punto.font = Font.systemFont(tam - 2); punto.textColor = new Color(color);
  texto(s, p.n + " · ", tam, C.texto, true);
  texto(s, p.t || p.r, tam, C.suave, false);
}

async function crear() {
  const { j, sinRed } = await leerEstado();
  const fam = config.widgetFamily || "large";
  const w = new ListWidget();
  const g = new LinearGradient(); g.colors = [new Color(C.fondo1), new Color(C.fondo2)]; g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(14, 14, 12, 14);
  w.url = URL_PANEL;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  if (!j) { texto(w, "Estudio Eleven Reign", 15, C.texto, true); w.addSpacer(6); texto(w, "Sin conexión todavía", 13, C.suave); return w; }

  const trab = j.trabajando || [], sig = j.siguiente || [];
  const cab = w.addStack(); cab.layoutHorizontally(); cab.centerAlignContent();
  texto(cab, fam === "small" ? "Estudio" : "Estudio Eleven Reign", fam === "small" ? 14 : 15, C.texto, true);
  cab.addSpacer();
  texto(cab, j.version || "", 14, C.ambar, true);
  w.addSpacer(4);
  texto(w, (j.fase || "") + " · " + (j.progreso ?? 0) + " %", fam === "small" ? 12 : 13, C.cian, true);
  w.addSpacer(5);
  const img = w.addImage(barra(j.progreso ?? 0, fam === "small" ? 130 : 300, 8));
  img.imageSize = new Size(fam === "small" ? 130 : 300, 8);
  w.addSpacer(8);

  if (fam === "small") {
    texto(w, trab.length + " trabajando", 22, C.ambar, true);
    texto(w, sig.length + " en el siguiente turno", 11, C.suave);
  } else {
    texto(w, "Trabajando ahora", 12, C.ambar, true);
    w.addSpacer(3);
    for (const p of trab.slice(0, fam === "large" ? 6 : 3)) { fila(w, p, C.ambar, 12); w.addSpacer(2); }
    if (fam === "large") {
      w.addSpacer(8);
      texto(w, "Siguiente turno", 12, C.cian, true);
      w.addSpacer(3);
      for (const p of sig.slice(0, 4)) { fila(w, p, C.cian, 12); w.addSpacer(2); }
      if (j.ultimo) { w.addSpacer(8); texto(w, "Último: " + j.ultimo, 12, C.texto, false, 2); }
    }
  }
  w.addSpacer();
  let cuando = "";
  if (j.actualizado) { const f = new RelativeDateTimeFormatter(); f.locale = "es_ES"; cuando = "Actualizado " + f.string(new Date(j.actualizado), new Date()); }
  texto(w, cuando + (sinRed ? " · sin conexión" : ""), 10, C.suave);
  return w;
}

const widget = await crear();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
