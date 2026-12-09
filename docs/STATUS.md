# Estado de Eleven Reign 27

Verificado sobre `main` en `2db7cd4` (9 de diciembre de 2026).

- La versión web carga el partido 3D con controles táctiles, teclado y mando. Incluye partido rápido, Mi Equipo, competiciones, carrera, eventos, tutorial y entrenamiento.
- La cuenta de Google sincroniza el progreso mediante Firebase. El modo online por código usa Colyseus y ofrece revancha. El juego incluye repeticiones, opción de compartir vídeos de goles y empaquetado para Android.
- Las reglas, la IA y la interfaz están extraídas a `rules.js`, `ai.js` y `ui.js`. En el cambio de interfaz pasaron 81 pruebas unitarias y las suites de Chromium de menús, modos, carrera, controles y reinicios. [PR #43](https://github.com/Ghostproloco/futbol-3d/pull/43)
- `replay.js` concentra las repeticiones. Pasaron las 81 pruebas de `npm test` y `npm run test:clip` en Chromium.

## Fallos conocidos y verificación pendiente

- El escenario `cambio` de `npm run test:attack` alcanza 10/10 en la opción buena y falla porque la defensa no interviene en ningún intento. Se reprodujo en `main` y en la rama de extracción de IA. [PR #42](https://github.com/Ghostproloco/futbol-3d/pull/42)
- Sigue pendiente la validación en iPhone físico con Safari del tacto y el rendimiento, el mando Bluetooth y la grabación y el menú de compartir vídeo. También queda por verificar la revancha entre dos móviles. Las pruebas de cuenta documentadas usan emuladores. [Historial de v43](../NOTAS.md#v43-investigación-de-fallos--mando-compartir-golazo-revancha-celebraciones-partidos-más-vivos) · [Pruebas de Firebase](FIREBASE.md#límites-de-la-comprobación)

## Trabajo pendiente

- Investigar el escenario de cambio de banda y verificar los flujos pendientes en dispositivos reales.
- Ideas registradas en el historial de v43: torneos con amigos por código, clasificación online, modo calle 3 contra 3 y pase de temporada.
- Las posibles extracciones adicionales de `main.js` están en el [mapa de arquitectura](ARCHITECTURE.md#posibles-extracciones-de-mainjs).
