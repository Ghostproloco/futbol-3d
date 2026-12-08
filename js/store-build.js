// Versión para tiendas (Google Play). La web pública deja STORE = false.
// tools/android/build.sh copia el juego a android-www/ y allí lo cambia a true. Con STORE:
//  · nombres de clubes y jugadores inventados (sin licencias de LaLiga, Premier, jugadores...)
//  · sin cartas de jugadores reales (Messi, Antony) ni los códigos que las dan
//  · sin cuenta de Google (el inicio de sesión por ventana emergente no funciona dentro de una app)
//  · sin service worker (los archivos ya van dentro de la app)
export const STORE = false;
