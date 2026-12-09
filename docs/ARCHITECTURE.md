# Arquitectura de Eleven Reign 27

[../index.html](../index.html) carga `js/main.js` como módulo ES. La versión web se sirve con `npm run serve`. `main.js` mantiene el estado del partido, ejecuta la simulación a 60 pasos por segundo y dibuja con Three.js. Crea los módulos de reglas, IA, interfaz y repetición, y les pasa el estado y las operaciones que necesitan.

Los nombres de la tabla son archivos de `js/` salvo donde se indica otra ruta.

| Área | Módulos y dependencias |
| --- | --- |
| Partido | `main.js` coordina entrada, actualización, física del balón, cámara, renderizado y ciclo del partido. `engine.js` aporta cálculos de movimiento, táctica e intercepción; `motion.js`, tiempos y poses de golpeo. `contact.js`, `keeper.js` y `assistance.js` resuelven cálculos de contacto, portería y recepción. |
| Reglas | `rules.js` decide fuera de juego, faltas, tarjetas, ventaja y reinicios con el estado de `main.js`. Usa `restarts.js` para fases y trayectorias, `contact.js` para sanciones, y `engine.js` y `audio.js` para colocación y avisos. |
| IA | `ai.js` decide presión, apoyos, desmarques y acciones con balón y portero. Usa `support.js`, `engine.js`, `keeper.js` y `contact.js`. `formations.js` define las posiciones de las alineaciones. |
| Interfaz y entrada | `ui.js` presenta pantallas, marcador, radar y avisos mediante el DOM y consulta datos y modos. `input.js` traduce teclado, tacto y mando para `main.js`; `gesture-guide.js` muestra los gestos y `layout.js` gestiona la disposición de los controles. `lineup.js` y `ui-art.js` componen elementos de interfaz. |
| Escena y sonido | `scene.js` crea el renderizador, la cámara y el estadio, y aplica la iluminación y la lluvia. Usa Three.js, `pitch.js` y `fx.js`. `camera.js` calcula el encuadre; `models.js` usa `motion.js` y `bodyparts.js` para animar jugadores. `officials.js` crea los árbitros. `audio.js` gestiona sonidos y narración, `music.js` la música. |
| Repeticiones | `replay.js` registra e interpola fotogramas del balón y los jugadores y gestiona los dos ángulos. Recibe el estado del partido desde `main.js` y usa `clip.js` para grabar y compartir el vídeo. |
| Datos y apariencias | `data.js` expone clubes y plantillas; `real.js` aporta los datos reales según `store-build.js`. `appearance.js` contiene las apariencias y `portrait.js` genera retratos. Busca por identificador o función antes de abrir un catálogo. |
| Modos | `competitions.js` mantiene torneos y clasificaciones; `career.js` reutiliza su simulación. `events.js` y `achievements.js` gestionan retos y logros. `situations.js` define ejercicios, `training.js` los evalúa y `tutorial.js` define los pasos del tutorial. |
| Mi Equipo | `myteam.js` conecta plantillas y cartas con `economy.js`, `stadium.js`, `special-cards.js` y `promo-codes.js`. Persiste el progreso mediante `progress-store.js`. |
| Cuenta y guardado | `account-ui.js` enlaza `firebase-config.js`, `firebase-backend.js` y `cloud-sync.js`. El adaptador y la sincronización usan `progress-store.js` para validar, guardar y restaurar partidas. `admin.js` gestiona el acceso al panel de administración. |
| Online y empaquetado | `online.js` conecta salas con Colyseus. `online-sync.js` empaqueta el estado del anfitrión y conserva e interpola las últimas instantáneas del invitado. `main.js` conserva la simulación del anfitrión, los controles y la revancha. `../sw.js` y `../manifest.webmanifest` dan soporte a la app web instalable; `../app/` empaqueta Android con Capacitor y `native.js` conecta funciones nativas. |

## Posibles extracciones de main.js

| Bloque a localizar | Límite propuesto |
| --- | --- |
| `hostIn`, `hostAc` y revancha | Separar la gestión de los controles y el ciclo de la sala. Preservar el protocolo, las ranuras de control y la autoridad del anfitrión. |
| `render` | Separar, si hace falta, el dibujo de jugadores y balón de la coordinación de cámara y HUD. Preservar el orden de dibujo y los tiempos de simulación. |
| `ballPhysics`, `ballContacts`, `keeperContacts`, `checkBounds` | Separar primero cálculos de trayectoria y colisión. La resolución muta la posesión y activa reglas, estadísticas y efectos. Conviene conservar el orden de contactos y salidas con pruebas de escenarios y reinicios. |
