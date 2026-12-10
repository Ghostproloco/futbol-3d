# Estado de Eleven Reign 27

Actualizado el 9 de diciembre de 2026.

- La versión web carga el partido 3D con controles táctiles, teclado y mando. Incluye partido rápido, Mi Equipo, competiciones, carrera, eventos, tutorial y entrenamiento.
- La cuenta de Google sincroniza el progreso mediante Firebase. El modo online por código usa Colyseus y ofrece revancha. El juego incluye repeticiones, opción de compartir vídeos de goles y empaquetado para Android.
- Las reglas, la IA y la interfaz están extraídas a `rules.js`, `ai.js` y `ui.js`. En el cambio de interfaz pasaron 81 pruebas unitarias y las suites de Chromium de menús, modos, carrera, controles y reinicios. [PR #43](https://github.com/Ghostproloco/futbol-3d/pull/43)
- `replay.js` concentra las repeticiones. Pasaron las 81 pruebas de `npm test` y `npm run test:clip` en Chromium.
- La prueba de cambio de banda distingue el control libre del extremo de la recepción bajo presión del delantero. Registra el cierre defensivo cuando un rival se acerca por el lado de la portería, aunque no toque el balón.
- `scene.js` concentra la inicialización de la escena y el estadio, el tamaño del renderizador, la iluminación y la lluvia.
- `npm run test:camera` aísla Firebase y comprueba 30 encuadres en dos tamaños de pantalla. `online-sync.js` concentra el envío y la interpolación del estado del partido.

- v44: juego aéreo (cabezazos, duelos, despejes), rechaces del portero, IA que cambia de actitud según el marcador, plan de juego en la pausa y Equipo de la Semana en Mi Equipo (`js/totw-data.js`, que se cambia cada semana a mano). [Historial de v44](../NOTAS.md#v44-juego-aéreo-rechaces-ia-según-el-marcador-y-equipo-de-la-semana)

## Verificación pendiente

- Sigue pendiente la validación en iPhone físico con Safari del tacto y el rendimiento, el mando Bluetooth y la grabación y el menú de compartir vídeo. También queda por verificar la revancha entre dos móviles. Las pruebas de cuenta documentadas usan emuladores. [Historial de v43](../NOTAS.md#v43-investigación-de-fallos--mando-compartir-golazo-revancha-celebraciones-partidos-más-vivos) · [Pruebas de Firebase](FIREBASE.md#límites-de-la-comprobación)

## Trabajo pendiente

- Verificar los flujos pendientes en dispositivos reales.
- Ideas registradas en el historial de v43: torneos con amigos por código, clasificación online, modo calle 3 contra 3 y pase de temporada.
- Las posibles extracciones adicionales de `main.js` están en el [mapa de arquitectura](ARCHITECTURE.md#posibles-extracciones-de-mainjs).
