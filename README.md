# Eleven Reign 27 (ER27) — Rule The Game

Juego de fútbol 3D para navegador, con 96 clubes, cinco ligas y un modo Mi Equipo.
Se ejecuta con archivos estáticos y Three.js incluido en el repositorio; no requiere compilación ni CDN.

![Menú ilustrado](docs/capturas/menu-guia/menu-movil.jpg)

## Apariencias

Los 1.728 jugadores de las 96 plantillas usan fichas visuales individuales: piel, peinado, color del pelo, barba, altura y complexión. Las cartas y el partido comparten esos datos. Los editores de nombres, clubes y aspecto se han retirado, incluida la personalización de identidad/equipación de Mi Equipo; se mantienen formación, cambios, mejoras de cartas y mercado.

Son representaciones estilizadas con los modelos del juego, no escaneos faciales. Hay retratos de referencia revisados para 1.678 perfiles; 50 figuran como aproximaciones pendientes de foto en [el registro de fuentes](docs/player-appearance-sources.json). Los colores y proporciones son aproximados. No se incluyen las fotos de referencia en el juego.

Para cambiar nombres más adelante, edita `js/real.js` conservando el orden de cada plantilla. La apariencia está vinculada al ID numérico del jugador (`club × 100 + puesto`), no al texto del nombre. Si reordenas una plantilla, mueve también las fichas correspondientes en `js/appearance.js` y conserva los IDs de las partidas guardadas.

## Ejecutar

```sh
python3 -m http.server 8765
```

Abre `http://localhost:8765`. En móvil, juega en horizontal. El audio requiere un primer toque.

## Partido

- Simulación a 60 pasos por segundo; orientación, pasos y tiempos de las acciones independientes del renderizado.
- Aceleración, frenada y conducción por toques. La recepción amortigua la velocidad entrante del balón.
- Pases rasos con desaceleración de rodadura, pases al espacio y centros por alto.
- Bloqueos contra el recorrido real del balón, en lugar de bloquear un tiro a distancia cuando se dispara.
- Dos líneas defensivas, amplitud, apoyos y ocupación del área. Planes Equilibrado, Posesión y Contraataque.
- Cámaras Retransmisión, Táctica y Cercana desde la previa.
- Descanso, cambios, tarjetas, faltas, penaltis, fuera de juego, tiempo añadido y repeticiones.
- Contacto geométrico (`js/contact.js`): la posesión sólo cambia por un control real del balón (pie, pecho o manos),
  según velocidad relativa, altura, orientación, presión y regate. Un balón rápido se desvía o queda largo.
- Entradas de pie y en plancha con ventana de contacto: si el pie llega antes al balón es robo; si llega antes al
  cuerpo es falta. Tarjetas sin azar (tipo de entrada, por detrás, velocidad, último hombre, reincidencia).
- Porteros (`js/keeper.js`): reacción, desplazamiento, estirada y alcance según POR; bloca o despeja según la velocidad
  y la parte del cuerpo; cesión: sólo con el pie. Mismo tiro, mismo resultado. Nadie le tapa el saque con las manos.
- Regates sin azar (REG contra DEF, distancia e inercia del rival). Los perseguidores van al punto de intercepción.
- La dificultad cambia reacción, decisiones y errores de la CPU, no la velocidad de sus jugadores.
- Cambio de jugador hacia donde apunta el stick. Con una expulsión el equipo recompone la defensa.
- Tácticas con efecto medible (6 partidos por táctica, equipo local): Posesión ≈ 48 pases, 53 % de posesión, 6,6 m
  ganados por pase; Equilibrado ≈ 31 pases, 48 %, 12 m; Contraataque defiende ~7 m más atrás y deja un delantero arriba.

| Tecla | Con balón | En defensa |
| --- | --- | --- |
| Flechas / WASD | Mover; sin sprint se puede dosificar la velocidad con el stick táctil | Mover |
| J | Pase corto; mantener para pase elevado | Cambiar de jugador |
| K | Mantener y soltar para disparar | Entrada |
| L | Pase al hueco | Presión |
| I | Centro | Mantener para contener con menor velocidad |
| Shift | Mantener para sprint; toque para regate | Sprint |
| Escape / P | Pausa | Pausa |

El receptor se acerca al punto alcanzable del pase y orienta el cuerpo hacia el balón. Un cambio claro y sostenido del stick cancela la ayuda; una desviación breve del pulgar no. PASE se mantiene raso con un toque de hasta unos 320 ms; al mantener más aparece PASE LARGO.

PRESIÓN acompaña al rival por el lado del balón e intenta una entrada de pie cuando hay contacto limpio posible. No garantiza el robo ni sustituye ENTRADA. Al salir el balón, se detiene el juego y el reloj: ambos equipos se recolocan antes de preparar el saque.

Los cinco botones táctiles ofrecen las mismas acciones. Pausar o salir de la pestaña cancela las entradas mantenidas.

## Códigos de regalo

En **Mi Equipo → Códigos** se canjean regalos una vez por partida guardada:

| Código | Recompensa |
| --- | --- |
| `MESSI2012` | Messi, edición Barcelona 2012, **105 OVR** y **2.000 gemas** |
| `ANTONY2019` | Antony, edición Ajax 2020, **92 OVR** |

`ANTONY2020` y `ANTONYAJAX` son alias del mismo regalo; no permiten cobrarlo otra vez. El alias de 2019 conserva el nombre solicitado, pero Antony se incorporó al Ajax en julio de 2020 ([fuente oficial](https://spanish.ajax.nl/archivo/ajax-firma-antony-matheus-dos-santos)).

Las cartas llegan a la plantilla sin cambiar el once. Sus retratos y modelos de partido comparten piel, pelo, barba y proporciones; Messi lleva un peinado nuevo de media melena castaña, sin barba. Son representaciones estilizadas. Los retratos visten los colores de su club histórico; en el partido usan la equipación de Mi Equipo. El 105 de Messi es una media especial; los atributos jugables mantienen el límite de 99 y esa carta ya está al máximo de entrenamiento.

Canjes e historial forman parte de `gl_my`, incluido el guardado existente con Google. Si falla la escritura no se entrega ni consume el regalo. Códigos futuros y límites de este sistema en [docs/CODIGOS.md](docs/CODIGOS.md). `npm run test:codes` prueba el canje, repetición, alias, recarga, saldo exacto, escritura fallida, canjes simultáneos y un partido con los dos jugadores.

## Menú, gestos y banda sonora

Las tarjetas del menú llevan cuatro ilustraciones originales en WebP: túnel, partido, trofeo y entrenamiento. Al mantener un botón táctil aparece una guía junto al control, con flechas y el nombre de cada gesto. La opción elegida se ilumina al deslizar; soltar ejecuta la acción. PASE distingue toque raso y carga larga. La guía cambia en defensa, recepciones y saques para mostrar las acciones disponibles. Pausar o cancelar el contacto elimina tanto la guía como la acción pendiente.

PASE y TIRO muestran un aro de carga y un porcentaje en la guía. Una marca al 42 % distingue el pase raso del largo; refleja el tiempo simulado de la acción. Los gestos de pase con fuerza fija ocultan ese indicador.

La banda sonora fija es **Rise to Glory**, aportada por el creador (3:12,84). Sustituye la pantalla de subir canciones. Empieza tras el primer toque, se repite en bucle y se pausa al ocultar la pestaña. El icono musical permite silenciar; Ajustes guarda el volumen y la opción de escucharla también durante el partido (desactivada por defecto). El MP3 se conserva sin recodificar. No requiere acceso a archivos del dispositivo.

`npm run test:menu-guide` comprueba imágenes cargadas, reproducción real del MP3, silencio y volumen, gestos de pase/tiro/regate, cancelación, pausa, defensa y encuadre en tres tamaños. Pruebas en Chromium; pendiente iPhone físico y Safari.

## Comprobar

`npm run test:controls` reproduce recepción, cancelación manual, toque corto, presión mediante el botón y detención/recolocación de los 22 jugadores.

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
npm run test:restarts
npm run test:scenarios   # situaciones forzadas con el motor real (REPORT_ONLY=1 sólo informa)
npm run test:touch       # joystick y botones en un iPhone emulado
npm run test:camera      # balón, jugador y opción de pase visibles y no tapados por el HUD (bandas, esquinas, áreas)
npm run test:attack      # 13 situaciones de ataque jugadas bien y mal con los controles de una persona
npm run test:reception   # recepción: stick, receptor apuntado, sin cambios en vuelo, envíos largos, primeras
npm run test:training    # modo entrenamiento: menú, ejercicios con el motor del partido, repetición
node tools/jugadas.cjs 4 240 salida.json   # diagnóstico de posesiones IA contra IA (no sustituye a una persona)
node tools/perdidas.cjs 4 240              # por qué se pierden los pases (línea elegida vs ejecución)
node tools/playtest.cjs teclado 300 carpeta   # juega un partido EN TIEMPO REAL con teclado (o 'tactil') e informa
node tools/modelshots.cjs carpeta             # fotos de cerca de los futbolistas en cada pose
```

`tools/playtest.cjs` no es un test que pase o falle: es un jugador automático que usa los mismos controles que una
persona (teclas o toques CDP sobre el joystick y los botones), mira lo que se ve en pantalla y guarda capturas e
`informe.json` (pases y a quién llegan, recepciones perdidas, saques y su espera, balón tapado por el HUD...).

`tests/engine.test.js` comprueba la distancia de pase, colisiones entre pasos, aceleración y colocación táctica.
`tests/browser.cjs` comprueba navegación móvil, sobres, recepción, pausa, descanso y final, simulaciones completas y
liberación de texturas al reconstruir equipos. Genera capturas en una carpeta temporal; `ARTIFACT_DIR` permite elegirla.
`CHROMIUM_PATH` permite utilizar un navegador ya instalado.
`tests/contact.test.js` comprueba control, desvío, geometría de entradas y paradas sin azar.
`tests/scenarios.cjs` monta jugadas concretas (balón muy rápido, defensor de frente, plancha por detrás, mismo tiro
repetido, dificultad, cambio con el stick, expulsión, portero con el balón en las manos, amago al humano) usando
`__game.lab`, una API de pruebas que no cambia el juego normal.
`tests/camera.test.js` comprueba el encuadre (`js/camera.js`) sin navegador; `tests/camera.cjs` lo comprueba en pantalla.

Entrenamiento: menú → Entrenamiento. Seis ejercicios (`DRILLS` en `js/situations.js`) que usan el mismo motor que el
partido; `js/training.js` sólo decide si el intento salió bien. ↻ o R repiten.

Módulos: `main.js` (partido, IA, reglas, render), `engine.js` (tácticas, pases, intercepción), `contact.js` (toques y
entradas), `keeper.js` (portero), `restarts.js` (balón parado), `camera.js` (encuadre), `input.js` (teclado, joystick
y botones), `models.js` (modelo y animaciones).

Medir la IA (no son pruebas de aprobado/suspenso): `node tools/fases.cjs 1,2,3 240 salida.json` sigue cada posesión
por fases (salida, medio, último tercio, área, tiro), pérdidas por zona y causa, entradas y faltas; `node
tools/decisiones.cjs` clasifica cada pase de la IA (predicción, puntuación, ejecución, recepción). Semillas reproducibles.
`SEED=2 npm run test:attack` repite las situaciones de ataque con otra semilla.

## Alcance actual

Los jugadores son modelos procedurales estilizados, con animaciones por articulaciones; no son modelos escaneados ni
animaciones de captura de movimiento. Alternativa con licencia compatible estudiada: Quaternius *Universal Base
Characters* + *Universal Animation Library* (CC0, glTF), pero no incluyen golpeos, entradas ni estiradas de portero;
Mixamo no conviene en un repositorio público (redistribuir sus ficheros no está claramente permitido). Ver NOTAS.md. Las pruebas automáticas de Chromium no sustituyen probar el tacto y rendimiento
en Safari de un iPhone real. La dificultad y las nuevas tácticas necesitan pruebas de juego con personas.

Mi Equipo y sus monedas se guardan en el navegador; la música personal se guarda en IndexedDB. No hay cuentas ni economía
validada por servidor. Este cambio no añade multijugador ni convierte la progresión local en un sistema competitivo seguro.

## Reinicios y siguiente fase

`js/restarts.js` controla preparación, orden pendiente, armado y liberación. Los saques de banda ofrecen receptor y
trayectoria, apoyos cercanos y lanzamiento por encima de la cabeza. No se convierte la pausa de preparación en
posesión activa al expirar un temporizador. Las salidas diagonales se clasifican por la primera línea cruzada.

El plan detallado para continuar la evolución completa del motor está en
[CLAUDE_MATCH_ENGINE_BRIEF.md](docs/CLAUDE_MATCH_ENGINE_BRIEF.md).

### Cuenta y progreso en la nube

Al empezar puedes elegir **Google** o **Invitado**. Google permite recuperar Mi Equipo, monedas, divisiones, competiciones, carrera, logros, eventos y tutorial en otro dispositivo. Comprueba el estado **Guardado en tu cuenta de Google** antes de cambiar de dispositivo. Si hay dos partidas distintas, elige cuál conservar. Música, controles y ajustes de pantalla se guardan por dispositivo. No se sincronizan partidos en curso.

Proyecto dedicado de Firebase: `golazo-futbol-3d`; reglas privadas por usuario. Detalles, límites y pruebas en [docs/FIREBASE.md](docs/FIREBASE.md).

### Recepción y golpeo

El compañero va automáticamente al encuentro del pase y frena para controlarlo; puedes cancelar la asistencia cambiando claramente la dirección del stick. El tiro prepara el apoyo, frena y orienta al jugador antes de soltar el balón, con la pierna dirigida al punto de contacto. Comparación reproducible, capturas y límites en [docs/REALISMO.md](docs/REALISMO.md).

### Centro de rendimiento y gemas

En **Mi Equipo → Entrenar** puedes subir el overall de un jugador gastando **gemas**, con vista previa y hasta +5 (máximo 99). Las monedas siguen sirviendo para fichajes y sobres. Recibes 60 gemas iniciales; ganas más en la liga de Mi Equipo o canjeando monedas desde **Gemas**. Los saldos se guardan junto al progreso de tu cuenta. Se conservan las mejoras y plantillas antiguas.

Nuevo diseño de controles, botones, cartera, centro de entrenamiento y sobres, con imágenes propias de monedas, gemas y sobres. Reglas y pruebas en [docs/GEMAS_Y_ENTRENAMIENTO.md](docs/GEMAS_Y_ENTRENAMIENTO.md).
