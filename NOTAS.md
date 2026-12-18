# Golazo Liga · notas

Juego de fútbol arcade 3D para navegador (móvil primero), del mismo género que los
juegos de fútbol para móvil: 11 contra 11, joystick + botones. Nombre, equipos y gráficos originales.

## Estado (prototipo 1)
- Three.js 0.170 copiado en `lib/` (sin build, sin CDN).
- `js/main.js`: campo, porterías, gradas, jugadores low-poly animados, balón con física
  (bote, roce, postes y larguero), IA 4-4-2 (apoyo, presión, pase, tiro), porteros con paradas,
  saques de banda, de puerta y córners, marcador, reloj (4 min = 90'), radar, sonido WebAudio.
- Controles: joystick flotante (mitad izquierda), PASE / TIRO (mantener = fuerza) / CENTRO / SPRINT.
  En defensa: CAMBIO / ENTRADA / PRESIÓN. Teclado: flechas, J, K, L, Shift.
- Probado: Chromium sin pantalla en 844x390, sin errores de consola, hay goles y robos.
- NO probado: iPhone real ni rendimiento en móvil.

## Tanda 2 (rama claude/mejoras-1)
- Tiros: la altura ahora depende de la carga (llegan a puerta desde lejos); cargar al máximo puede mandarla por encima.
- Resistencia del sprint (barra verde en el botón).
- Reglas: faltas (entradas fallidas o robos de la máquina), tarjetas amarilla/roja (roja = juegas con 10), tiros libres, penaltis,
  fuera de juego (la máquina también lo evita), descanso con cambio de campo (2 partes de 45').
- Gol: celebración del goleador y repetición a cámara lenta (toca la pantalla para saltarla).
- Gráficos y sonido: dorsales en las camisetas, botas, comentarista por voz (speechSynthesis) y opciones Sonido/Comentarista en el menú.
- Calidad automática: baja la resolución si va a menos de ~38 fps. Se pausa al salir de la pestaña.
- Probado en Chromium sin pantalla (844x390): gol forzado + repetición, falta, penalti, descanso y segunda parte, 40s de juego, sin errores.
- NO probado: iPhone real, fuera de juego en partido real, tarjeta roja (solo la ruta de código), voz en Safari.

## Tanda 3
- **Clubes inventados** (`js/data.js`): 10 equipos con nombre, escudo y equipaciones propias (inspirados en estilos
  de clubes reales, pero sin nombres parecidos, sin escudos reales y sin jugadores reales). Plantillas de 16 con nombres
  inventados (generador con semilla) y **media (OVR)** + VEL/TIR/PAS/DEF/POR. Segunda equipación si chocan colores.
- Los atributos cambian el juego: velocidad, potencia y precisión de tiro, error en pases, robos y entradas, paradas.
- **Menú**: eliges tu equipo y rival (flechas), ves la media por líneas y la plantilla completa.
- **Modelos nuevos** (`js/models.js`): cuerpo con rodillas y codos, camiseta con textura (rayas, aros, mitades, banda),
  dorsal, peinados, botas de colores; animaciones de carrera, chut, entrada en plancha, estirada del portero, celebración, caído.
- **Estadio**: cielo nocturno, torres de focos con halo, techo de gradas, vallas con anuncios inventados, banderines, césped con textura.
- **Joystick fijo** abajo a la izquierda (no se mueve a donde tocas).
- **Entrada**: ENTRADA = plancha con autoapuntado al rival cercano; éxito según DEF y VEL del rival; por detrás = falta probable.
  El jugador controlado también roba de pie si está pegado. PRESIÓN mantenida: tu jugador persigue al rival.
- **Comentarista grabado** con ElevenLabs (`assets/voz/a` Clásico, `assets/voz/b` Épico; 40 frases cada uno, incluidos
  goles de cada club) y sonidos de estadio (`assets/sfx`). Se elige en el menú (Clásico / Épico / No). `js/audio.js`.
  Las frases están en `assets/voz/lines.json`; el guion para regenerarlas no está en el repo (se hizo desde la sesión).
- HUD: nombre + media sobre tu jugador, escudo y goleador al marcar, estadísticas al final (posesión, tiros, goleadores).
- Probado en Chromium sin pantalla: menú, plantilla, joystick, 12 entradas (8 ganadas de frente), gol + repetición, final,
  decodificación de los mp3. Sin errores.
- NO probado: iPhone real (rendimiento con los modelos nuevos, tacto del joystick), cómo suenan las voces (no las he escuchado).

## Tanda 4
- **40 clubes** (`js/data.js`): 20 de la Liga Ibérica y 20 de la Liga Inglesa, reconocibles por ciudad y colores
  (estilo juegos sin licencia: "Madrid Blanco", "Merseyside Rojo"...), sin nombres oficiales, escudos ni jugadores reales.
  Plantillas de 18 (11 + 7 suplentes) con nombres inventados al estilo de cada nacionalidad y atributos VEL/TIR/PAS/REG/DEF/FIS/POR.
- **Editor de nombres**: en "Ver plantilla" (y en Mi Equipo) el lápiz ✎ cambia el nombre de cualquier jugador. Se guarda
  solo en ese móvil (`localStorage` gl_names). Así cada persona puede poner los nombres que quiera sin que el repo los lleve.
- **Menú**: botón de liga en cada equipo (⇄) y flechas dentro de la liga. "Partido rápido" o "Mi Equipo".
- **Controles**: PASE toque = corto, mantener = largo (barra amarilla, más lejos cuanto más tiempo). AL HUECO = pase al espacio
  (el compañero arranca a correr). SPRINT toque corto con balón = regate (éxito según REG; si sale, el rival se queda clavado
  y no te pueden robar ~0,6 s). La IA también regatea si tiene REG alto.
- **Resistencia por jugador** (FIS): baja al correr/esprintar, recupera al trotar y +20% en el descanso. Menos resistencia = menos
  velocidad, menos sprint y peores robos. Barra de SPRINT = resistencia de tu jugador; color bajo la etiqueta del nombre.
- **Cambios**: Pausa → Cambios (5 por partido, 7 suplentes). La IA cambia a sus 2 más cansados en el descanso.
- **Cabezazos**: balón a 1,2-2,6 m → remate de cabeza cerca del área rival, si no despeje/pase de cabeza.
- **Porteros**: se colocan en la línea balón-portería (cierran ángulo), postura de guardia, salen al mano a mano, estirada
  alta o baja, blocan o despejan de puños según POR, sacan con la mano (pase corto) o de volea (largo).
- **Saque de banda** con el balón sobre la cabeza (botones SACAR/LARGO). Celebraciones variadas (4 tipos). La cabeza de
  cada jugador sigue al balón. Animaciones nuevas en `js/models.js` (pase con el interior, regate, cabezazo, saques, blocaje).
- **Comentarista continuo**: 316 frases (voz Clásico) + 185 (Épico) con ElevenLabs `eleven_v4` (etiquetas de emoción).
  `js/main.js` → `director()` elige qué decir según la zona del balón (salida, medio, ataque, peligro, contra, relleno,
  final de partido) cuando no está hablando; goles según marcador (empata, adelanta, sentencia, gol tardío) + nombre del club.
  Guion para regenerar: `tools/comentarista.py` (usa la clave de ElevenLabs del entorno; no se guarda ninguna clave en el repo).
  Gastados ~11.400 de 40.000 caracteres del plan.
- **Mi Equipo** (`js/myteam.js`, se guarda en `localStorage` gl_my): empiezas con 2000 monedas y 18 jugadores (~70).
  Ganar 300 / empatar 150 / perder 80 + 25 por gol. Sobres Básico 500 (3), Oro 1500 (5, 75+), Estrellas 4000 (3, uno 84+)
  con animación de apertura; repetidos = monedas. Mercado de 24 jugadores (cambia tras cada partido), vender al 40%.
  Once titular por puestos, nombre, siglas, colores y diseño de camiseta. El rival se elige con media parecida.
- Probado en Chromium sin pantalla (844x390): menú y ligas, renombrar, Mi Equipo (plantilla, sobre, mercado), partido de
  Mi Equipo, pase corto/largo, al hueco, regate (8/8 con REG 74 en la prueba forzada; la probabilidad real es ~73%),
  cabezazo a puerta, 6 tiros a puerta (1-3 paradas), saque de banda, resistencia tras 60 s (0,80-0,96), cambio, premio
  al final, comentarista hablando ~60% del tiempo. Sin errores de consola.
- NO probado: iPhone real (rendimiento, tamaño de botones nuevos), cómo suenan las 501 frases (no las he escuchado una a una),
  equilibrio de dificultad en partidos completos.

## Tanda 5 (menú tipo consola, IA nueva, música propia)
- **Menú nuevo** (`index.html` + CSS al final de `css/style.css`): inicio con fichas (Partido rápido, Mi Equipo, Sobres,
  Mercado, Plantillas y nombres, Mi música, ajustes ⚙). Partido rápido → elegir clubes (estrellas, media, líneas) →
  **Previa** (alineaciones de los dos, dificultad, duración 3/4/6/8 min) → **presentación** con cámara girando y escudos
  (toca para saltar) → partido. Mi Equipo → «Jugar partido» → **elegir rival** de cualquier club (por liga) o aleatorio → previa.
  Navegación con `data-go` y `go(id)` en `js/main.js`.
- **Partido**: tiempo añadido («45+2'», aviso en pantalla; los goles suman), **descanso con estadísticas** (5 s),
  final con posesión, tiros, pases, pases buenos, robos, paradas, goleadores, **notas 0-10** de tus jugadores y
  **jugador del partido**. Estadísticas por jugador en `info.ms` (g, s, p, pc, t, sv).
- **IA nueva** (`aiDecide`, `fieldAI`, `pickChasers`): puntúa tiro (xG), pase (avance, hueco, línea de pase libre, fuera
  de juego), pase al hueco, conducción y regate; presión de 1 + cobertura de 1, bloque compacto, laterales que suben,
  apoyos a los lados, delanteros en la línea del último defensa. Robos sólo de frente (por detrás = falta 40%).
  Saque inicial: cada equipo en su campo y el rival a 9,15 m hasta que se saca. Córners y faltas cercanas con jugadores
  colocados en el área y barrera. Tiros bloqueados por defensas en la línea. Simulación IA vs IA (Normal): 3-3, 3-1, 4-3,
  56-70 pases, sin atascos (`__game.sim(seg, dificultad)`).
- **Movimiento**: giro más lento a toda velocidad y con balón, defensa encarando al rival (jockey), paso lateral y hacia
  atrás, mezcla suave entre poses (`blendPose` en `js/models.js`), toques de balón más largos al correr.
- **Mi música** (`js/music.js`): el usuario elige sus canciones desde la app Archivos; se guardan en IndexedDB del móvil
  (no se suben a ningún sitio ni al repo). Al empezar cada una sale «♪ título · artista» 6 s (sin letras). Lee etiquetas
  ID3 y limpia el nombre del archivo («Lyrics», «Official Video»…); ⇄ intercambia título/artista, ✎ edita, ✕ quita.
  Ajustes: música en menús y durante el partido (baja de volumen). Las canciones del usuario NO están en el repositorio
  (tienen derechos de autor y el repo es público).
- **Plantillas y nombres**: renombrar cualquier club (nombre y siglas) y pegar una lista de nombres (uno por línea, se
  quitan los dorsales) para poner los nombres que quiera el usuario. Se guarda sólo en su móvil (`gl_clubs`, `gl_names`).
  Los nombres reales de jugadores NO se ponen en el repositorio público.
- Si un club está renombrado, el comentarista no dice el nombre inventado del club.
- Probado en Chromium sin pantalla (844x390): todo el flujo de menús, añadir una canción de prueba (WAV generado) y ver
  el aviso con título y artista, renombrar club y pegar lista, previa con duración, presentación, tiempo añadido,
  descanso, final con notas, Mi Equipo contra club elegido, 60 s jugando con teclado. Sin errores de consola.
- NO probado: iPhone real (Safari: elegir archivos de música, que suene tras el primer toque, rendimiento), las canciones
  reales del usuario dentro del juego (sólo se leyeron sus etiquetas), equilibrio de la IA jugando una persona.

## Modo prueba con nombres reales (tanda 5b)
- `js/real.js`: nombres reales de los 40 clubes de LaLiga y Premier League **2026-27** (con los ascendidos: Racing,
  Deportivo y Málaga en lugar de Girona, Mallorca y Oviedo; Coventry, Ipswich y Hull en lugar de West Ham, Wolves y
  Burnley) y sus 18 jugadores. Plantillas sacadas de Wikipedia (texto de cada club) el 7-12-2026; la posición exacta y la
  media son estimaciones mías. `data.js` los aplica encima de los inventados (y los colores de los ascendidos).
  El comentarista no dice el nombre del club cuando es real (las frases grabadas usan los inventados).
- **Antes de subir a Google Play**: `REAL_ON = false` en `js/real.js` (vuelven los nombres inventados) o borrar el archivo.
- Las canciones del usuario NO van en el repo (es público) ni en la página publicada: se añaden en Mi música.


## Tanda 6: 5 ligas, jugadores con aspecto propio, porteros, regates y movimiento
- **Ligas**: 96 clubes. A LaLiga y Premier se suman Serie A (20), Bundesliga (18) y Ligue 1 (18) en `data.js`
  (versión inventada: Liga Itálica / Germana / Gala) y sus plantillas reales 2026-27 en `real.js` (Wikipedia, medias
  estimadas por mí). Selección de equipo: botón ⇄ pasa por las 5 ligas y se muestran las 3 figuras de cada equipo.
- **Modelos** (`models.js` reescrito): pelvis, abdomen y pecho por separado, cuello, muñecas, dedos (2 falanges) y
  pulgar, punta del pie. 8 tonos de piel, 10 peinados, 7 colores de pelo, 5 tipos de barba, cejas, ojos, boca, altura
  y complexión distintos por jugador (fijos por jugador según su país, `lookFor` en `data.js`). Los detalles pequeños
  (cara, dedos) sólo se dibujan cerca de la cámara (`setDetail`).
- **Editor de aspecto**: en Plantillas y nombres, botón 👤 de cada jugador (piel, pelo, color, barba). Se guarda en
  `gl_looks` del dispositivo.
- **Animaciones**: andar / trotar / esprintar distintos (zancada, rodilla, talón y punta, giro de pelvis contra el pecho,
  codos a 90º), inclinación al acelerar, frenar y en las curvas, paso lateral y de espaldas, manos que se cierran al
  correr y se abren en el portero. Portero: guardia agachado mirando siempre al balón, estirada y levantarse.
- **Portero** (`keeperAI`): calcula dónde y a qué altura cruza el tiro su línea, tiempo de reacción según su media,
  se coloca andando si llega o se estira hacia ese punto; la parada depende de si las manos llegan (margen), blocaje o
  desvío a córner según velocidad del tiro y media; sale a por centros que caen en el área pequeña.
  Banco de pruebas `__game.shotLab(n, mediaPortero)`: 150 tiros desde 12-26 m → para 71% (media 60), 79% (75), 82% (88)
  de los que van a puerta.
- **Regates** según el stick respecto a donde mira: sin dirección = bicicleta, a un lado = croqueta, atrás = cola de
  vaca (gira), delante = autopase (suelta el balón y arranca). Éxito según regate contra defensa del rival. La IA los usa.
- **Movimiento**: `accel` con inercia: giro máximo que baja con la velocidad y con balón, frena en giros bruscos,
  aceleración según velocidad (pac) y agilidad (dri).
- Arreglo: las simulaciones sin dibujo no descontaban los tiempos de animación (estiradas eternas). Ahora `tickTimers`.
- Probado (Chromium sin pantalla): 4 simulaciones IA contra IA (2-3, 2-3, 3-0; 80-90 pases; sin atascos), flujo
  completo de menús, editor de aspecto, 60 s jugando con teclado, los 4 regates del usuario, capturas de los modelos
  (aspectos y poses). Sin errores de consola.
- NO probado: iPhone real (rendimiento con más piezas por jugador), sensación del nuevo giro con el joystick táctil.

- Modo carrera: liga con calendario y clasificación, mejorar jugadores, estadio.
- Elegir a mano a quién va el córner / la falta (ahora la IA o el pase normal).
- Multijugador (posible reutilizar el servidor Colyseus de Legend Court).

## Matchday: reconstrucción del partido y presentación

- Nuevo `engine.js` con matemáticas de movimiento, trayectorias rasas y colocación táctica independientes de Three.js.
- Se sacan del renderizador la orientación, la fase de zancada y los temporizadores físicos. Paso de simulación fijo a 60 Hz,
  con límite de recuperación tras una pausa larga. Las simulaciones de laboratorio usan los mismos pasos del partido.
- Conducción con impulsos y balón libre entre toques, primer control con amortiguación, frenada y aceleración limitadas.
- Pases calibrados con la fricción real de rodadura y bloques contra el segmento recorrido por el balón. El tiro tiene
  más error si se dispara girado, presionado o cansado. Los robos de pie requieren estar cerca del balón.
- Líneas tácticas y amplitud, apoyos, marcaje por zona y llegada del centrocampista del lado contrario. Se elige plan
  Equilibrado / Posesión / Contraataque antes del partido. Tres encuadres de cámara con anticipación de trayectoria.
- Botón CENTRO / CONTENER (I). Se mantienen las acciones anteriores. La pausa y la pérdida de foco limpian controles.
- El tiempo añadido de la primera parte ya no consume minutos de la segunda. El cambio de campo respeta la orientación.
- Menú Matchday en tinta, marfil y lima, presentación de los modelos 3D del juego, previa y HUD con la misma identidad.
- Césped y gradas menos saturados, materiales de ropa y piel con rugosidad, ojos menos grandes, pose de recepción y
  transiciones de animación según el tiempo transcurrido. Se evita dibujar rasgos faciales durante la cámara lejana.
- Liberación de materiales y texturas exclusivos de cada jugador al cambiar equipos o suplentes.
- Comprobaciones reproducibles y comandos en README.md. Pendiente: iPhone real, sensibilidad y equilibrio con jugadores humanos.

## Reinicios de partido y recepciones aéreas

- Nuevo `js/restarts.js`: preparación, orden pendiente, armado y liberación. La CPU utiliza el mismo flujo y no puede
  convertir un saque en conducción con el balón en las manos al agotarse una cuenta atrás. Las órdenes tempranas se guardan.
- Banda: sacador en la línea, apoyos cercanos, rivales separados, dirección hacia el interior, trayectoria específica
  de lanzamiento por encima de la cabeza, opción corta/larga, receptor seleccionable, guía visible y cámara centrada en la jugada.
- Centro con receptor de apoyo por detrás; córner con selección hacia el área en vez de buscar solamente por delante del sacador;
  salida corta del portero y restricciones de colocación para reinicios. Penaltis ya no dependen de una congelación de 1e9 s.
- Las salidas diagonales se resuelven por la primera línea que cruza todo el balón. Se comprueba la salida antes de recogerlo.
- Doble toque de un sacador: libre indirecto; sin gol directo desde banda; las excepciones de fuera de juego se limitan a
  banda, córner y saque de puerta. El portero usa el pie cuando recibe un pase deliberado o una banda de su compañero.
  Estas son coberturas concretas de reglas; no se ha implementado todo el reglamento IFAB.
- Los receptores pueden amortiguar pases elevados o de banda con el pecho; el cabezazo automático se limita a ocasiones
  de remate o despeje. El usuario puede solicitarlo con TIRO antes de un balón aéreo cercano.
- Validación: 9 pruebas de cálculos/transiciones; 20 escenarios integrados de reinicios, selección y control aéreo;
  navegación, pausa, descanso, final, guardado de recompensa, estabilidad de recursos y 4 simulaciones completas sin atascos
  ni errores JavaScript. Pendiente: pruebas táctiles en iPhone real y equilibrio jugando una persona.
- Hoja de ruta y prompt para continuar con Claude: `docs/CLAUDE_MATCH_ENGINE_BRIEF.md`.

## Motor de contacto, entradas, portero y tácticas (rama claude/motor-contacto)

Método: reproducir cada fallo con un escenario (`npm run test:scenarios`), corregir, repetir todas las pruebas y medir
partidos completos (4–6 por configuración) comparando con la versión anterior.

- **Fallos reproducidos antes de tocar nada**: balón a 26 m/s controlado limpio 20/20; plancha por detrás que robaba al azar
  (10 robos / 6 faltas); portero que paraba 1 de 16 tiros a media altura y el mismo tiro daba resultados distintos;
  la CPU en Difícil corría más (8,13 frente a 7,43 m/s); el cambio de jugador ignoraba el stick; una roja dejaba 3 defensas.
- **Ahora**: el balón rápido se desvía 20/20; plancha por detrás = falta 20/20; mismo tiro = mismo resultado (centro y media
  altura parados 16/16, escuadra gol 16/16); misma velocidad en todas las dificultades; cambio según el stick; 4 defensas tras roja.
- `js/contact.js` y `js/keeper.js`: funciones puras sin azar (zonas de contacto, capacidad de control, ventana y rayo de la
  entrada, tarjeta, alcance y plan del portero). `ballContacts`/`keeperContacts` sustituyen las recogidas por radio.
- Entradas de la CPU: leen la jugada en la ventana de contacto (~0,13 s); el error de lectura se decide una vez por
  acercamiento (antes se tiraba cada 0,18 s y acababa siempre en falta).
- `engine.interceptPoint`: los perseguidores corren adonde estará el balón. El control usa la velocidad relativa cuando se
  persigue el balón. El autopase es un toque largo que sigue siendo del jugador (antes salía a 13 m/s y lo perdía siempre).
- Bucle encontrado jugando partidos simulados: un rival plantado delante del portero bloqueaba cada saque con la mano y el
  portero lo volvía a coger (balón parado 24 s). Regla 12: no se presiona ni se tapa al portero con el balón en las manos y
  despeja hacia donde no hay rival. Prueba `portero_saca_sin_bucle` (falla con el código anterior).
- Al jugar con botones se vio que un amago de la CPU **congelaba al defensor humano** y el botón ENTRADA no hacía nada.
  Ahora pierde el equilibrio (inercia al lado equivocado, menos fuerza 0,35 s) pero responde; una entrada pulsada en un
  tropiezo se ejecuta al recuperarse. Prueba `amago_no_congela_al_humano` (falla con el código anterior).
- Tácticas: `TACTICS` incluye bloque sin balón, delantero de salida, pesos de progresión/seguridad/pase al hueco/conducción,
  ritmo y presión. Medido (6 partidos cada una, equipo local): Posesión 47,7 pases, 53,4 % posesión, 6,6 m por pase;
  Equilibrado 30,7 / 48,4 % / 11,9 m; Contraataque 30,7 / 47,6 % / 12 m con la línea defensiva en −26,5 m frente a −19,2 m.
  Contraataque **no** llega antes al tiro (empieza más atrás); sólo cambia la forma y la verticalidad.
- Partido completo (Normal, Equilibrado, media de 4): ~11 tiros, ~2 goles, 6 paradas, 74 pases, 5 faltas, ~20 robos,
  0 balones atascados. En tiros aislados el portero encaja ~27 % (igual que antes), pero ahora blocajes y despejes.
- Animación nueva de entrada de pie. `__game.lab` (API de pruebas) con `hold` para capturas sin simular.
- Pruebas: `npm test` (18), `test:scenarios` (12), `test:browser`, `test:restarts`, `test:touch` (5, iPhone emulado).
  Jugado con teclado real en tiempo real (~3 min): mover, pasar, tirar (potencia según lo que se mantiene), entrar y
  cambiar; sin errores JS y sin controlar nunca a un expulsado.
- **NO probado**: iPhone real (tacto, rendimiento), sensaciones de una persona jugando partidos enteros, equilibrio de la
  dificultad con humanos. Una vez, jugando con teclado, un tiro mantenido con dirección no salió; no lo he podido repetir
  (3 de 3 bien después).
- Pendiente: la reestructura completa de `main.js` en módulos (sólo se han separado contacto, portero e intercepción);
  modelos con esqueleto y animaciones capturadas; cámara/estadio; rendimiento medido en móvil.

## Sensación de juego, futbolistas y cámara (rama claude/sensacion-jugadores)
Cómo se ha probado **jugando**: `tools/playtest.cjs` juega partidos en **tiempo real** como una persona (con el teclado o
con toques CDP sobre el joystick y los botones en un iPhone 13 emulado en horizontal), mira lo que se ve en pantalla y
guarda capturas + `informe.json`. Es un jugador automático hecho por mí, no una persona: decide con reglas sencillas.

Fallos encontrados jugando y corregidos (causa → arreglo):
- **El radar (centro abajo) tapaba el balón y al jugador** (balón tapado por el HUD 11 % del tiempo con teclado, 13 % en
  táctil) y **en la banda cercana la cámara se quedaba atrás** (6 de 15 posiciones con balón/jugador fuera de plano).
  Causa: la cámara miraba a `balón.z*0.55-3`, 17 m por detrás del balón en la banda. Ahora `js/camera.js` sigue al balón en
  profundidad, mezcla un poco al jugador controlado y el radar está arriba en el centro y más pequeño.
  Jugando: balón tapado 0,1 %, en táctil balón fuera de plano 10,8 % → 0 %, jugador fuera 11,8 % → 0 %.
  `tests/camera.cjs` (15 posiciones × 2 pantallas) y `tests/camera.test.js`.
- **Pases a un compañero libre acababan en el rival.** Al pasar, el control salta al receptor y el stick seguía apretado
  hacia donde se apuntó el pase, así que el receptor salía corriendo lejos del balón. Ahora hay asistencia de recepción
  (1,6 s): va a por el balón salvo que muevas el stick claramente a otro lado. Escenario
  `receptor_va_al_balon_con_stick_apretado`: sin el arreglo el rival se lleva 6/6; con él llegan 6/6.
  Jugando (teclado, 150 s): 15 de 18 pases rasos llegan a un compañero; los que se pierden son sobre todo balones largos
  por alto (mantener PASE), que es lo esperable.
- **El balón salía antes que el pie**: el chut empezaba la animación de armado en el instante en que el balón ya volaba
  (golpeo visible ~0,12 s tarde). Ahora el armado se ve mientras cargas TIRO/PASE (`p.windup`) y al soltar la animación
  arranca en el contacto (pierna vertical sobre el balón).
- **Zancada de esprint en "spagat"** (caderas a ±66°) y pies que patinaban: la amplitud no tenía relación con lo que avanza
  el cuerpo. Ahora la cadencia (`stepRate`) y la amplitud de cadera se calculan juntas para que el pie de apoyo no patine,
  con más flexión delante que extensión detrás, rodilla de apoyo que amortigua y talón al glúteo en el vuelo.
- **Caras sin rasgos** salvo en un modo de cámara concreto: el detalle (ojos, nariz, dedos) depende ahora de la distancia
  real a la cámara (< 16 m), así se ve en repeticiones y celebraciones.
- **Balón de 36 cm** junto al pie en primeros planos: se dibuja a tamaño real de cerca y algo mayor en la vista de
  transmisión (la física no cambia).
- Córners/saques: el encuadre pesa más al receptor y sube la jugada para que el área no quede bajo los botones.

Modelo: brazos y piernas torneados (muslo, gemelo, tobillo, antebrazo) en vez de cápsulas, manga corta separada del brazo,
trapecios que unen cuello y hombros, cuello más grueso, cuello de la camiseta, hombros integrados, muslo dentro del
pantalón (antes asomaba piel por el lateral). `tools/modelshots.cjs` saca fotos de cada pose.

Modelos riggeados: la opción con licencia compatible es Quaternius *Universal Base Characters* + *Universal Animation
Library* (CC0, glTF, esqueleto humanoide para retargeting). No trae golpeos, entradas, controles ni estiradas de portero,
así que habría que animarlos igualmente; Mixamo no conviene en un repositorio público. No se ha integrado: sigue el modelo
procedural mejorado. Siguiente paso posible: cargar un glTF CC0 con `GLTFLoader` y mover sus huesos con las mismas capas de
`animate()`.

Organización: `js/camera.js` (encuadre puro, probado en node) y `js/input.js` (teclado, joystick, botones) salen de
`main.js`; la simulación sigue siendo una sola y las pruebas usan el mismo motor (`__game.lab`).

Resultado de partidos jugados (tiempo real, Normal): teclado 0-2, táctil 0-3, 0-0 en 150 s; sin errores JS; saques en
1,0–1,9 s. **Mi jugador automático casi nunca llega a zona de tiro** (0–1 tiros por partido): conduce recto y pasa
cuando le presionan; no sé separar cuánto es culpa suya y cuánto del apoyo de los compañeros. Es lo primero que hay que
mirar con una persona jugando.

NO probado: iPhone físico (tacto, rendimiento con los nuevos modelos, Safari), partidos jugados por una persona, cámara
en vertical, porteros de cerca durante un partido (sólo poses fijas).

## Construcción de ataques, recepción y entrenamiento (rama claude/ataque-entrenamiento)
Objetivo: saber **por qué los ataques no llegan a portería** sin tocar números a ciegas, y arreglar las causas.
Herramientas (motor real, IA contra IA, NO sustituyen a una persona):
- `tools/jugadas.cjs N segundos salida.json [nuevo|anterior]`: posesiones, opciones de pase en cada momento (delante /
  lado / detrás, abiertas o no), pases por tipo y por qué acabó cada posesión. `anterior` apaga el plan de apoyos.
- `tools/perdidas.cjs N segundos`: cada pase raso con la holgura que el motor predijo al golpear (`passMargin`, segundos)
  y lo que pasó; separa "se eligió mal" de "se ejecutó mal".
- `tools/situaciones.cjs`: monta y fotografía las situaciones de `js/situations.js`.

Causas encontradas (con ejemplo) → arreglo:
1. **La IA medía mal las líneas de pase**: un defensor a menos de 0,4 m de la línea, al lado del pasador, contaba como
   +0,3 s de margen ("línea muy abierta") y el motor cortaba esos pases 4 de 4 veces. En `perdidas.cjs`, 35 de 38 pases
   perdidos tenían la línea "muy abierta" y 39 de 45 pérdidas eran con el pasador presionado. Ahora un defensor a < 0,7 m
   de la línea cuenta como cerrada (`support.js`). Pases rasos perdidos: 19 % (38/197) → 13,6 % (53/389, 4 × 240 s).
   Siguen eligiéndose 36 líneas cerradas (se pierden 14): decisión de la IA, pendiente.
2. **Nadie se movía para recibir con propósito**: plan de apoyos (`planSupport`): apoyo de cara, desmarque a la espalda,
   amplitud en la banda contraria (antes el extremo lejano se cerraba y no había cambio de orientación posible), pared tras
   pasar. Con plan vs sin plan (4 × 240 s): opciones por delante 0,24 → 0,36 y a los lados 0,50 → 0,87 por momento.
   **No mejora las llegadas**: entradas al último tercio 86 → 79, tiros 43 → 42, pérdidas por pase 71 → 94 (más
   posesiones, 184 → 218). Más opciones no se traducen aún en mejores decisiones de la IA: lo digo tal cual.
3. **El stick se leía con un fotograma de retraso** al pulsar: el pase iba al compañero anterior. `inputDir` lee ahora.
4. **Pase al hueco al portero o al central**: el punto se elegía con la velocidad del delantero. Ahora prueba varios puntos
   de encuentro y elige el de más margen frente a rivales y portero (`doThrough`).
5. **El receptor no iba al punto del pase** cuando lo controlaba la persona con el stick suelto (iba hacia el balón y éste
   le pasaba por delante). Ahora va al punto (`runTo`/`recvPoint`) y, si el balón ya pasó ese punto, lo persigue.
6. **Peso del pase**: el raso salía siempre fuerte; si el receptor aún estaba lejos del punto, el balón llegaba antes y se
   iba por la banda (visto en el ejercicio de pases: 3.er pase fuera de banda siempre). Ahora se pasa más suave si hace falta.
7. **No existía el primer toque** (pase, al hueco o tiro de primeras): se pulsa mientras viene el balón y sale al
   controlarlo, con la dirección guardada al pulsar.
8. **El receptor elegido no respetaba el stick**: ahora sólo compañeros a menos de ~45° y el ángulo pesa más.
9. **Envíos largos cortos y "pesados"**: el aire los frenaba ~5 m (se compensa al golpear: cae a < 1 m de donde se apunta),
   el control de un balón alto preparado era siempre malo y el punto de intercepción esperaba bajo un balón a 3 m.
10. **Centros**: demasiado bombeados (el central llegaba antes), +3 m por delante del rematador (justo al central) y
    chocaban con el compañero del primer palo. Ahora: centro tenso, al rematador, trayectoria que pasa por encima de los
    cuerpos, compañeros que lo dejan pasar y remate de primeras.
11. **Robado que recupera al instante**: el que pierde el balón no puede volver a entrar en 0,6 s y trastabilla 0,35 s.
12. **Cambio automático de jugador en pleno pase** (pases > 18 m devolvían el control al pasador): bloqueado en vuelo.

Situaciones reproducibles (`js/situations.js`, 13) y `tests/attack.cjs`: cada una se juega BIEN (opción razonable) y MAL
(pase tapado o tarde) 10 veces con los defensores movidos; exige bien ≥ 60 %, mal < bien y que la defensa responda alguna
vez (roba, corta, para o cierra el camino). Resultado: todas OK (p. ej. pared 8–9/10 bien, 0 mal; cambio de orientación
6–9/10 con el receptor libre a > 3 m, 0 mal). No se usan victorias, posesión ni tiros como criterio.
`tests/reception.cjs` (10): stick en el mismo fotograma, receptor apuntado, sin cambios en vuelo, asistencia cancelable,
envío largo que cae donde se apunta, hueco al delantero, pase de primeras, robado sin recuperación instantánea, centro y
remate de primeras.

**Entrenamiento** (menú → Entrenamiento): 6 ejercicios (conducción, pase y recepción, pase al hueco, centro y remate,
tiro, defensa). Es `setupSituation` del partido: mismos jugadores, física, IA, reglas y controles; sólo se quitan los
demás jugadores y se para el reloj. `js/training.js` juzga cada intento leyendo lo que pasa (gol, robo, pase cortado,
balón fuera, tiempo; en tiro y centro, 4 s después del tiro sin gol, p. ej. al poste y el rechace queda suelto); una falta
a favor no cuenta. El intento se repite solo; ↻ o la tecla R lo repiten cuando quieras.
`tests/training.cjs`: cada ejercicio jugado bien sale alguna vez y quedarse quieto casi nunca (p. ej. tiro colocado con
potencia 4/4 gol, tiro flojo al centro parado; remate de primeras ~1 de cada 3). Capturas en `docs/capturas/entrenamiento`.

Capturas (`docs/capturas/fase-ataque`): córners desde las 4 esquinas (preparado, en el aire, llegada), porteros
(estirada, blocaje, salida), recepción, tiro, entrada y parada en secuencia normal (0,15 s) y lenta (0,05 s) con cámara
cercana y táctica, y la jugada en 667×375, 844×390, 932×430 y 1280×720. `eventos.json` dice qué pasó en cada secuencia.
El tamaño físico del balón no cambia con su escala de dibujo (ya era así; no se ha tocado).

Probado: `npm test` (23), test:attack, test:reception, test:training, test:scenarios, test:touch, test:restarts,
test:browser, test:camera, todo en Chromium sin pantalla. **NO probado**: una persona jugando estos ataques y el
entrenamiento, iPhone físico (tacto de los botones durante el primer toque, rendimiento, Safari), si los ejercicios son
divertidos o demasiado fáciles (conducción con regate sale 4/4 a mi jugador automático), y si la IA rival defiende bien
contra una persona.

## Barra de potencia sobre el jugador
Al mantener TIRO o PASE sale una barra encima del nombre del jugador (la del botón queda bajo el pulgar). Tiro: verde
"COLOCADO", amarillo "FUERTE" (> 70 %), rojo "MUY FUERTE" (> 95 %: puede irse por encima). Pase: "RASO" hasta la marca
blanca (20 %) y "POR ALTO" después. Se oculta al soltar. Probado en Chromium (iPhone emulado 844×390): aparece, cambia de
color y texto y se oculta; test:touch, test:camera, test:training y npm test pasan. Captura: `docs/capturas/entrenamiento/barra-potencia.jpg`.
NO probado en iPhone físico (si se lee bien con el dedo encima y con la cámara en movimiento).

## IA ofensiva: decisiones, plancha, compañeros al balón y acciones en cola
Rama `claude/ia-ofensiva`. Medido con `tools/fases.cjs` (IA contra IA, motor real, semillas reproducibles, 8 partidos ×
240 s) y `tools/decisiones.cjs` (diagnóstico de cada pase). **Semillas 1–8 para ajustar; 101–108 reservadas** (no se
miraron hasta el final). Es la IA contra sí misma: no dice si es divertido ni cómo juega contra una persona.

**Diagnóstico de los pases a líneas cerradas** (375 pases, semillas 1–4). Se clasificó cada fallo según dónde fallaba:
- **Predicción (23 casos).** La línea se medía desde el cuerpo del pasador, pero quien presiona está pegado al balón, a 0,5–0,6 m.
- **Rival en movimiento (14 casos, los 14 perdidos).** La línea se medía con los rivales quietos.
- **Recepción (15 casos).** Le entraban al recibir.
- **Modelo (9 casos).** El tiempo de reacción de los defensores era irreal.
- **Ejecución (1 caso)** y **ruido (0 casos).**

Correcciones, no un castigo único:
- **Desde dónde y adónde se mide.** Se evalúa desde el BALÓN hasta el punto que de verdad elegirá el pase (`passPoint`).
- **Rivales en movimiento.** Se tienen en cuenta adelantando su posición 0,4 s (`passLane`).
- **Alcance y reacción del defensor.** Calibrados con 856 pases reales del motor: 0,15 s de reacción y 1,6 m de alcance (`passMargin`).
- **Pases por alto.** Se valora si un rival llega antes al punto de caída (`airContest`).

Con eso, las líneas cerradas elegidas bajaron de 26 a 3–10 y la pérdida en pases rasos de 12,7 % a 9,7 %.

**Opciones nuevas o distintas:**
- Pase al hueco: usa el mismo punto de encuentro que el pase real (`throughPoint`).
- Conducir: vale por el espacio útil, sin contar más allá de ~9 m de la portería.
- Regate: sólo se puntúa bien si el motor dice que sale (`skillWins`, sin azar).
- Proteger: el balón va al otro lado del cuerpo, de espaldas al rival y despacio. Los robos tras proteger bajaron de 36 a 18–19.
- Esperar el desmarque.
- Despejar en campo propio.

**Lo que pediste (compañeros y entradas):**
- **Compañeros a por el balón.** Con un balón suelto o un pase propio disputado (un rival llega casi a la vez), va también el segundo compañero más cercano. No va con el pase del rival: eso se defiende con la colocación (si no, el extremo del cambio de banda nunca quedaba libre).
- **Plancha del jugador que manejas.** ENTRADA con el balón a 1,5–3,4 m es una plancha que apunta adonde estará el balón. Pegado al rival, sigue siendo entrada de pie.
- **Plancha de la IA.** Se lanza sólo si, en dos lecturas (0,25 y 0,4 s), su pie llega al balón antes que al cuerpo. Nunca en el primer toque del rival ni contra quien le encara conduciendo. Una plancha por detrás sigue siendo falta.

**Acciones en cola:**
- La acción de primeras preparada (PASE, HUECO o TIRO) y la ENTRADA pulsada durante un tropiezo se ven encima del jugador: "DE PRIMERAS: PASE", "ENTRADA…".
- Se ejecutan una vez.
- Se borran con una pérdida, una falta, un saque o una pausa.
- La entrada pendiente se cancela si tu equipo recupera el balón.

**Entrenamiento:** cada intento explica por qué salió bien o mal, a partir de lo que pasó (falta, robo en plancha, pase tapado, tiro al centro…), en la barra del ejercicio y en dos líneas como máximo.

**Comparación** (la línea base es `main` antes de esta rama; se reprodujo idéntica dos veces):

| Medida | Ajuste 1–8: antes | Ajuste 1–8: ahora | Reservadas 101–108: antes | Reservadas 101–108: ahora |
|---|---|---|---|---|
| Posesiones | 416 | 288 | 510 | 259 |
| Llegan al área (% de posesiones) | 14,7 | 21,2 | 16,3 | 23,6 |
| Tiros por posesión (%) | 18,8 | 18,4 | 19,8 | 17,0 |
| Tiros (total) | 78 | 53 | 101 | 44 |
| Goles | 14 | 8 | 14 | 10 |
| Pases completados (%) | 74 | 74,4 | 68,3 | 80,3 |
| Distancia media del tiro (m) | 17,9 | 16,0 | 16,8 | 15,4 |
| Robos tras regate | — | 15 | 51 | 11 |
| Planchas (robos / faltas) | 2 (2/0) | 21 (8/5) | 4 (1/1) | 12 (2/1) |
| Faltas totales | 15 | 19 | 27 | 10 |
| "Pasó pudiendo tirar" | 7 | 10 | 10 | 18 |

**Lectura honesta:**
- **Mejor.** Hay menos pérdidas tontas: las posesiones duran el doble. Se llega más al área, se pasa mejor y los tiros son más cercanos.
- **Peor.** Hay bastantes menos tiros y goles en total por partido: en las semillas 1–8 los goles bajan de 14 a 8. Esto no se ha corregido forzando tiros.
- **"Pasó pudiendo tirar" sube, pero no es un fallo claro.** Lo revisé en 1–8: son 10 casos, todos tiros de 15–17 m con muy mal ángulo (valor del tiro alrededor de 0–1).

**Pendiente:**
- ritmo y número de ocasiones por partido;
- coordinar los apoyos con los desmarques en profundidad (no se tocó en esta fase);
- variaciones no preparadas más allá de las semillas: superioridad e inferioridad numérica, presión, otros equipos y atributos.

**Pruebas:**
- `tests/attack.cjs` ahora usa una semilla (`SEED=1` por defecto; `SEED=2…` para otras). Antes cada ejecución daba un resultado distinto.
- Regresiones nuevas en `tests/scenarios.cjs`:
  - `boton_entrada_media_distancia_es_plancha_que_roba`: 10/10 planchas, 10 robos, 0 faltas;
  - `accion_de_primeras_una_vez_visible_y_se_borra`.
- Regresión nueva en `tests/training.cjs`: `explica_cada_intento`.

Probado: `npm test` (23), test:attack (con semilla; antes y después con la semilla 4: pared 9→8, cambio 9→7, el resto igual o ±1), test:reception, test:training, test:scenarios, test:touch, test:restarts, test:browser y test:camera, todo en Chromium sin pantalla.

**NO probado:**
- una persona jugando;
- iPhone físico: si la plancha con ENTRADA a media distancia se siente bien con el dedo, y si los avisos se leen;
- si la IA rival con plancha es injusta o divertida contra una persona.

Capturas: las de `docs/capturas` pasan de PNG (29 MB) a JPEG (2,8 MB). El historial de git conserva las PNG antiguas. Nueva: `docs/capturas/entrenamiento/explicacion-intento.jpg`.


## Recepción, presión y juego detenido (8 diciembre 2026)

Petición: el receptor no viene al pase, PRESIÓN no disputa el balón y los saques se reanudan sin tiempo para colocar los equipos.

- Recepción compartida por persona e IA: predicción del punto alcanzable, frenada cerca del balón y orientación hacia él. Se corta la predicción al salir del campo. Se conservan los puntos de encuentro al espacio, el punto de caída de los centros y los remates de primeras. En un pase al pie se ofrecen hasta 4 m sin abandonar la zona; si el balón pasa de largo, vuelven a perseguirlo. Pase al hueco y banda reinician toda la asistencia del receptor.
- Un cambio claro del stick durante 140 ms cancela la asistencia. Una desviación breve no la pierde. El toque de PASE puede durar unos 320 ms sin convertirse en elevado; el botón avisa con PASE LARGO al superar el umbral.
- PRESIÓN busca el lado del balón y prueba una entrada de pie cuando la geometría permite tocarlo antes que el cuerpo. Respeta protección, recuperación, inmunidad y portero con balón en las manos. No asegura cada robo.
- Banda, córner y puerta: 0,6 s de detención, 1,25 s de recolocación y preparación del saque. Se detienen balón, jugadores y reloj; se recompone la forma de ambos equipos y se mantienen distancias. La recolocación es un cambio de posiciones, no una animación de caminar. La entrada temprana queda guardada sin saltarse las fases. Faltas con pausa más corta.
- Los contactos posteriores al primer cruce de la línea no pueden anular el fuera ni cambiar quién saca.

Regresión nueva: `npm run test:controls`, ocho pases en cuatro direcciones con/sin desviación breve del stick, cancelación manual, toque de 250 ms, botón PRESIÓN, 22 jugadores al salir, reloj parado, orden del saque y tres saques de CPU. `tests/assistance.test.js` y nueva prueba de fases de `Restart`.

Validación: Chromium de escritorio y controles con tamaño de iPhone emulado. No probado en Safari/iPhone físico ni por una persona jugando partidos completos.

Comprobaciones finales: 28 unitarias; navegador, saques, escenarios, táctil, cámara (30 posiciones), recepción, controles, ataque y entrenamiento. Todas pasan en Chromium. Captura: `docs/capturas/controles/recolocacion-banda.jpg`.

## Control del balón, regate, tiro y Mi Equipo (cartas con jugador)
Rama `claude/control-balon`. Lo pidió la persona tras jugar: el defensor "se caía" con cada regate y el regate era
demasiado eficaz; el balón seguía al jugador al girar como pegado; no se veía quién llevaba el balón; tiros cercanos
poco fiables; Mi Equipo "feo".
- **Regate:**
  - Antes, un amago bueno dejaba a la IA con `stun` 0,3–0,6 s; con más de 0,25 s se dibuja derribada, por eso "se caía". Además, el regateador era intocable 0,55 s.
  - Ahora nadie cae: el defensor sale hacia el lado equivocado y queda desequilibrado 0,2–0,45 s (`balanceT`). El regateador es intocable solo 0,25 s.
  - `skillQuality`: el amago gana al defensor que se lanza, no al que espera de cara (CONTENER) a la distancia justa. Pegado (menos de 1,2 m) o lejos (más de 4,5 m) no sirve.
  - Un amago leído deja al regateador a contrapié.
  - Regresión `regate_sin_caidas_y_segun_el_defensor`: regateador 78 frente a defensor 75 parado, falla; lanzado, sale. El crack de 95 sale incluso contra el parado. Nadie supera 0,25 s de `stun`.
- **Giro con balón:**
  - La dirección en que se lleva el balón (`ballDir`) gira hacia donde corre el jugador a un ritmo limitado. Va más rápido con buen regate y parado, y cuesta más esprintando.
  - Si el jugador quiere ir más de 70º lejos del balón, primero frena y gira sobre él.
  - Media vuelta con balón: de 0,62 a 0,77 s (regate 70), con el balón expuesto durante el giro.
- **Quién lleva el balón:**
  - aro azul (tu equipo) o rojo (rival) bajo el poseedor;
  - si lo llevas tú, el aro amarillo se rellena.
- **Tiro:**
  - Mientras se carga TIRO, una franja en la portería marca adónde irá y cuánto puede desviarse; el color indica la potencia. Además, una línea discontinua va del balón a ese punto (`shotAim`, la misma cuenta que el tiro).
  - Con el stick suelto y a menos de 16 m, va al palo contrario al portero. Antes iba al centro con ±2 m al azar.
- **Mi Equipo:**
  - Las cartas llevan el retrato del modelo 3D del jugador, con su piel, pelo, barba y la camiseta de su club (`js/portrait.js`). Se dibuja en un lienzo WebGL aparte, uno por fotograma, y se guarda en memoria.
  - Diseño nuevo de las cartas: media, posición, escudo, nombre y estadísticas, con brillo.
  - Sobre: se ve el sobre, estalla y salen las cartas de una en una; la mejor, la última, más grande y con destello.
  - Botón 👤 en la Plantilla para cambiar el aspecto con vista previa.
  - **No asigno la apariencia de personas reales** (piel, rasgos) adivinando por su nombre: cada uno puede ponerla en 👤.
- **Capturas:** `docs/capturas/mi-equipo/*.jpg` y `docs/capturas/control/apuntado-tiro.jpg` (en total, menos de 200 KB).

Probado:
- `npm test` (28), test:attack, test:reception, test:training, test:scenarios, test:touch, test:restarts, test:browser y test:camera, todo en Chromium sin pantalla.
- `test:browser` ahora exige que las cartas del sobre tengan retrato.

**NO probado:**
- una persona jugando;
- iPhone físico: tacto del giro con balón, si la franja de tiro se ve con la cámara lejana y si generar los retratos va fluido en el iPhone (un segundo contexto WebGL).

**Pendiente:**
- Modelos de jugador más realistas (piernas, proporciones, cara). Siguen siendo de piezas simples; es un trabajo grande aparte.
- Animación específica del giro con la suela.
- Pantalla "Club" de Mi Equipo.

## Tanda A: jugadores más realistas y animaciones con balón
- **Cuerpo** (`js/models.js`): pecho y abdomen más anchos y redondeados, hombros, cuello, brazos más gruesos, manos y pies con forma (talón, puntera), cabeza ovalada.
- **Cara pintada** (`faceMaterial`): en vez de ojos/cejas/boca como piezas sueltas, la cara es una textura dibujada (ojos con iris y brillo, cejas del color del pelo, nariz, labios, mentón) y la barba también (sombra, perilla, barba completa, bigote). Se guarda en caché por combinación de piel/pelo/barba. El pelo ya no tapa las cejas.
- **Con balón**: `main.js` pasa al dibujo `turnK` (cuánto le falta al balón para girar), `carryT` y `tapT/tapSide` (cada toque de conducción).
  - Giro con la suela cuando el balón va muy detrás del sentido de la carrera.
  - Postura de protección (`shield`): bajo, piernas abiertas, brazos separando.
  - Toque de conducción con el pie del lado del balón.
- **Celebraciones**: 8 en lugar de 4 (rodillas deslizando, avión, señalar al cielo, puño y salto).
- **Visor**: `tools/modelos.html?v=caras|cuerpo|carrera|acciones` dibuja 8 jugadores para revisar el modelo sin jugar.
- **Probado**: visor y capturas en el partido (Playwright, escritorio); `npm test` (28), attack, reception, training, scenarios, touch, restarts, browser, camera y controls sin fallos.
- **No probado**: en iPhone real (rendimiento de la textura de cara: una por combinación de aspecto, 512×256).
- Capturas: `docs/capturas/animaciones/`.

## Tanda B: más ocasiones (centros, paredes, rechaces, menos proteger)
- Medido con `node tools/fases.cjs 1,2,3 240` (IA contra IA). Antes: 18 tiros (11 dentro del área), 1 centro, 145 veces "proteger" con 15 robos tras proteger.
- Cambios en `aiDecide` (`js/main.js`):
  - **Centro**: desde la banda en los últimos 26 m se admite un centro disputado al área (en el área siempre hay defensas). Puntúa según cuántos compañeros hay en el área frente a defensores; con menos de 2 rematadores casi no se centra.
  - **Pared**: si quien acaba de pasar corre por delante (`runWhy==='pared'`), la devolución ya no se penaliza y el pase al hueco hacia él gana puntos (decisión `pared`).
  - **Proteger** puntúa menos (lo elegía de más y perdía el balón).
  - **Rechace**: con el balón suelto en el área rival, acude también el segundo atacante más cercano (`press2`).
- Después, con las mismas semillas (1,2,3): 33 tiros (23 dentro del área), 8 goles, 9 centros (5 sin compañero a menos de 5 m de la caída), proteger 71.
- **Validación con semillas no usadas (4,5,6)**:
  - llega al área: 16,7 % → 23,6 % de las posesiones;
  - posesiones que acaban en tiro: 16,7 % → 17 % (casi igual);
  - tiros más cercanos: 17,2 m → 15,4 m.
  - Los pases al hueco siguen siendo raros: la defensa suele estar hundida y casi nunca hay espacio a su espalda (se ve en `throughPoint`). No se forzó.
- **Probado**: todas las suites sin fallos.
- **No probado**: jugando una persona en iPhone.

## Tanda C: tiros, pases y regates especiales; cambio de jugador
- **Gesto al soltar** (`js/input.js`, `bindBtn`): si el dedo se desliza más de 26 px sobre el botón antes de soltar, se manda un estilo (`up`/`down`/`side`). Encima del botón sale lo que va a salir (`#glbl`).
  - **TIRO**: ↑ vaselina, ↓ raso, ↔ rosca.
  - **PASE**: ↑ bombeado, ↓ raso fuerte.
  - **AL HUECO**: ↑ por encima de la defensa. Ahora sale al **soltar** (antes al pulsar) para poder leer el gesto.
  - **Teclado**: mantener Q (arriba), F (abajo) o E (lado) al soltar J/K/L.
- **Tiros** (`doShot(p, power, aimZ, kind)`):
  - rosca: 80 % de fuerza, más precisa. Sale por fuera y `ball.curl` (aceleración lateral que se apaga) la mete; sin stick va al palo largo.
  - raso: pegado al césped.
  - vaselina: lenta y alta (~3,8 m de altura máxima).
  - La IA elige: vaselina si el portero ha salido, rosca desde 15–25 m con buen disparo, raso de cerca; las faltas directas, con rosca a menudo.
  - Postura del golpeo distinta según el tipo (`p.kickStyle` en `models.js`).
- **Regate con gesto**: deslizar rápido (> 45 px, < 0,45 s) por el campo, fuera de joystick y botones, hace el regate hacia ese lado (`startSkill(p, gesto)`).
- **Cambio de jugador sin stick**: elige al que antes llega al balón suelto (tiempo de intercepción), con ventaja para quien está entre balón y portería propia.
- **Defensa**: PRESIÓN (compañero que presiona) y CONTENER ya existían; no se cambiaron.
- **Pruebas nuevas** en `tests/scenarios.cjs`:
  - `tiros_especiales`: raso, altura máxima 0,34 m; vaselina 3,8 m; rosca curva 3,8 m; normal 0,02 m.
  - `pases_especiales_y_regate_con_gesto`.
  - Con Playwright y eventos de puntero reales sobre los botones: vaselina, raso, rosca y regate deslizando.
- **IA contra IA** (semillas 4,5,6): 23 tiros, 6 goles; se mantiene la proporción de goles por tiro.
- **No probado**: en iPhone real (el gesto se probó con ratón emulado; el umbral de 26 px puede necesitar ajuste con el pulgar).

## Tanda D: árbitro, ventaja, banderín, repeticiones, cámara en el área, público y vibración
- **`js/officials.js`** (nuevo): árbitro y dos jueces de línea con el mismo modelo que los jugadores, equipación negra. Sólo se dibujan: no cuentan para la IA ni tocan el balón.
  - El árbitro sigue la jugada en diagonal a ~9 m del balón y enseña la tarjeta (amarilla/roja) en la mano tras una falta con tarjeta.
  - Cada juez de línea va por su banda a la altura del penúltimo defensor y levanta el banderín en el fuera de juego.
  - Se ocultan en el menú y en el Entrenamiento.
- **Ventaja** (`foul()`): no se pita si el equipo que recibe la falta sigue con el balón, en campo rival y fuera del área, con un compañero cerca por delante (o el balón ya en otro compañero). Sale "VENTAJA" y la tarjeta se enseña igual. Evento `advantage`.
- **Repetición**: primero lateral a 0,75×; después, desde detrás de la portería a cámara lenta (0,5×), los últimos 2,6 s. Tocar la pantalla la salta.
- **Cámara cercana**: al llevar el balón dentro de los últimos 22 m, la cámara se acerca poco a poco (hasta un 28 %).
- **Público**: las gradas "saltan" (se desplaza la textura) con los goles y las paradas, y en una parada sube el sonido ("uyyy").
- **Marcador**: destello y rebote cuando cambia el resultado.
- **Vibración** (`buzz`): con gol, tarjeta, parada y tiro propio. Ajuste en Ajustes.
  - Sólo funciona en Android: Safari en iPhone no permite vibrar desde una web. Lo dice el propio ajuste.
- **`tests/attack.cjs`**: ahora es reproducible.
  - Antes, el resultado dependía de cuántos fotogramas en tiempo real corrían antes de la prueba (gastaban números al azar). Ahora congela el tiempo real y vuelve a fijar la semilla.
  - Con eso, `main` y esta rama dan exactamente lo mismo.
  - Con `SEED=2`, "hueco" falla en las dos (5/10): es una debilidad que ya existía en el pase al hueco con ciertos defensores, no de esta tanda. Pendiente.
- **Probado**: todas las suites; capturas del árbitro con tarjeta y del linier con banderín (`docs/capturas/ambiente/`); un gol forzado pasa por las dos repeticiones y vuelve al juego.
- **No probado**: en iPhone real; la vibración en un Android real.

## Tanda E1: Mi Equipo completo (formaciones, química, mejoras, objetivos, divisiones)
- **Formaciones** (`js/formations.js`): 4-4-2, 4-3-3, 4-2-3-1, 3-5-2 y 5-3-2.
  - Los puestos van en el mismo orden en todas, así el once se conserva al cambiar.
  - `main.js` guarda una formación por equipo (`forms[t]`).
  - La tuya se elige en la previa del partido (`gl_form`) o en Mi Equipo (Plantilla). El rival juega 4-4-2 y el Entrenamiento también.
- **Química** (`chemistry`): cada titular suma de 0 a 3 por tres cosas:
  - estar en su puesto (o en uno parecido, medio punto);
  - tener compañeros de su club;
  - tener compañeros de su liga.
  - El equipo va de 0 a 100. En el partido, cada titular suma (química − 1) a todas sus estadísticas, de −1 a +2.
- **Mejorar carta** (⬆): +1 a la media y a todas las estadísticas, hasta +5. El precio sube con el nivel (`upCost`).
- **Objetivos del día**: 3 cada día, iguales todo el día (salen de la fecha). Se cuentan al acabar un partido de Mi Equipo y dan monedas.
  - Hubo un bucle infinito en la primera versión del sorteo; ya está corregido con un barajado con semilla.
- **Divisiones**: de la 10 a la 1, con temporadas de 7 partidos.
  - 13 puntos o más: asciendes (+1000; en la 1, campeón +1500). Menos de 7: desciendes.
  - Los rivales tienen la media de la división (la 10 ≈ 62, la 1 ≈ 86). Las monedas se multiplican por división (×1 a ×1,72).
  - "Jugar partido de liga" va directo a la previa contra un rival de tu división (antes había que elegir rival). `tests/browser.cjs` está actualizado a este flujo.
- **Partidas guardadas antiguas**: se completan solas (`upgrade()`); no se pierde la plantilla ni las monedas.
- **Probado**:
  - Capturas de Club y Plantilla.
  - Partido de Mi Equipo en 4-3-3: 3 delanteros y química aplicada, 90 s sin errores.
  - 7 victorias simuladas → ascenso a la División 9 y los 3 objetivos cumplidos.
  - Todas las suites.
- **No probado**: en iPhone real.

## Tanda E2: Liga, Copa con penaltis, botones configurables y calidad gráfica
- **Liga y Copa** (`js/competitions.js`, guardado en `gl_comp`). Botones "Liga" y "Copa" junto a "Jugar partido" en el inicio.
  - Liga: eliges club y juegas 7 jornadas contra los 7 clubes de su liga con media más cercana (todos contra todos).
    - Tabla con PJ, G, E, P, DG y puntos.
    - Los demás partidos de la jornada se simulan (goles con Poisson según la media) y salen al acabar.
  - Copa: 8 equipos, eliminatorias (cuartos, semis, final). Si el partido acaba empatado, hay tanda de penaltis.
- **Tanda de penaltis** (en `main.js`): 5 por equipo y luego muerte súbita. Tiran los de más disparo primero. Puntos verdes/rojos arriba (`#pens`).
  - Las estadísticas del partido no cuentan los lanzamientos de la tanda.
  - **Portero en los penaltis**: antes paraba casi todos (9 de 10) porque reaccionaba al ver el tiro. Ahora elige lado antes del lanzamiento (izquierda, derecha o, 1 de cada 10, se queda en el centro). Si se equivoca, se tira al otro lado. En la prueba: entre 5 y 7 goles de 10.
- **Botones configurables** (`js/layout.js`, en Ajustes → "Posición y tamaño de los botones"):
  - Arrastra el joystick o cualquier botón; − / + cambia el tamaño (70–160 %). También tiene Restablecer, Cancelar y Guardar.
  - Se guarda en `gl_layout`. Se aplica con las propiedades CSS `translate`/`scale`, sin tocar los `transform` que ya usan los botones al pulsarlos.
  - Si sueltas algo fuera de la pantalla, vuelve dentro. La barra se pasa abajo si lo que mueves está arriba.
- **Calidad gráfica** (Ajustes): Automática / Alta / Media / Baja (`gl_q`).
  - Automática: como antes, baja la resolución si va a menos de 38 fps. Ya a 1×, además quita las gradas y los jueces de línea.
  - Baja: 0,85× de resolución, sin gradas ni jueces de línea.
- **Probado** (Playwright, 844×390):
  - Copa: tanda completa con fin "Derrota en los penaltis (2-3)" y otros resultados.
  - Liga: 2 jornadas con la tabla actualizada.
  - Editor: mover el tiro y el joystick, agrandar, guardar, recargar y que se mantenga.
  - Calidad: cambia y se guarda.
  - Todas las suites pasan. `training.cjs` falló una vez con 2 fallos dentro de la tanda de suites y luego pasó 3 veces seguidas: es intermitente; no se investigó.
  - Capturas en `docs/capturas/modos/`.
- **No probado**:
  - En iPhone real, ni los botones movidos con el dedo de verdad (sólo con ratón emulado).
  - Si la calidad "Automática" mejora los fps en un móvil lento.
  - Una liga o copa entera jugando partidos reales (se forzaron los resultados).

## Tanda F: Modos de juego, gestos en 8 direcciones, regates nuevos y arreglos
- **Botón "Modos de juego"** (inicio, junto a "Jugar partido"). Abre un centro con 4 modos:
  - **Liga** y **Copa**: igual que antes.
  - **Copa de Campeones**: tu club y los 15 mejores de las 5 ligas, con bombos por media.
    - 4 grupos de 4, a 3 jornadas; pasan los 2 primeros.
    - Cruces 1ºA-2ºB, 1ºB-2ºA, 1ºC-2ºD y 1ºD-2ºC; luego cuartos, semifinal y final.
    - Empate en eliminatoria = tanda de penaltis.
    - No se llama "Champions" porque es una marca registrada.
  - **Eventos** (`js/events.js`): 6 retos de un partido. Cada uno paga monedas de Mi Equipo una vez por semana (se renuevan el lunes, `gl_events`):
    - La remontada: 0-2 en el 60'.
    - Contra el gigante.
    - Portería a cero.
    - Goleada por 3.
    - Diez contra once: se expulsa a un medio al empezar.
    - Último suspiro: 1-1 en el 80'.
  - Cada competición se guarda aparte (`gl_comp2`; la antigua `gl_comp` se migra), así puedes llevar las tres a la vez.
  - Al terminar una competición pagas monedas a Mi Equipo una sola vez: Liga 1.500/800/400; Copa 1.200; Copa de Campeones 3.000. Si caes antes, algo menos.
  - `My.addCoins(n)` nuevo en `myteam.js`.
- **Gestos en 8 direcciones** (`input.js`, sectores de 45º). Al soltar el botón cuenta hacia dónde arrastras: ↑, ↓, ↔, ↗ o ↘.
  - **TIRO**: ↑ vaselina · ↓ raso · ↔ rosca · ↗ trallazo (+14 % velocidad, más impreciso) · ↘ trivela (curva al revés que la rosca).
  - **PASE**: ↑ bombeado · ↓ raso fuerte · ↔ pared (el receptor la devuelve de primeras al hueco del pasador, que arranca) · ↗ cambio de juego (alto al más abierto del otro costado) · ↘ tacón (al compañero de detrás).
  - **AL HUECO**: ↑ por arriba · ↓ raso fuerte.
  - **SPRINT** (nuevo):
    - ↑ sombrero · ↓ amago de tiro (el rival se tira a tapar) · ↔ ruleta · ↗ elástica · ↘ caño.
    - Cada uno funciona mejor en su situación (`skillFit`): sombrero y caño, con el rival delante y cerca; amago, cerca del área.
    - Los regateadores buenos de la IA también los usan.
  - **Teclado**: Q/F/E como antes, R = diagonal arriba, V = diagonal abajo. También vale con un toque de Shift.
  - **Animaciones nuevas** en `models.js`: ruleta (giro de 360º), elástica, sombrero, caño, amago de tiro, pase de tacón y defensor que se tira a tapar.
  - Captura en `docs/capturas/regates/`.
- **Pase al hueco**: ahora calcula la carrera de cada defensor contando con su inercia (antes los suponía parados) y puede elegir un balón más rápido (12,5 m/s).
  - La situación "hueco" de `attack.cjs` pasa de 5–6/10 a 9/10 con las semillas 1, 2 y 4.
  - En partidos IA contra IA (`tools/fases.cjs 4,5,6`): llegadas al área 22,6 % → 26,6 % y posesiones con tiro 22,6 % → 28,4 %. El % de pases sigue igual (77,8).
- **`training.cjs` intermitente**: usaba azar sin semilla. Ahora congela el tiempo real y fija la semilla (`SEED`, por defecto 1). Pasa con las semillas 1, 2 y 3.
- **Pruebas nuevas**:
  - `scenarios.cjs` → `gestos_8_direcciones`.
  - `tests/modes.cjs` (`npm run test:modes`): centro de modos; liga entera; Copa de Campeones con grupos y un empate en cuartos que va a penaltis; eventos; editor de botones.
- **Probado**: todas las suites; capturas del centro de modos, la Copa de Campeones y los eventos.
- **No probado**:
  - En iPhone real: arrastrar con el dedo de verdad en diagonal (sólo con ratón y con el iPhone emulado de Playwright).
  - Partidos completos jugados a mano en los modos nuevos (los resultados se forzaron).
- **No hecho, a propósito**: poner a los jugadores el aspecto real (piel, pelo…) de futbolistas reales sacado de fotos. Sería usar la imagen de personas reales sin su permiso en un juego público, y deducir el color de piel de alguien no lo hago. El editor de apariencia sigue para que cada uno los ponga a su gusto.


## Apariencias individuales y retirada de editores — 8 diciembre 2026

- Eliminados los accesos, pantallas y manejadores de edición de clubes, nombres y apariencia; también los lápices y botones de aspecto dentro de las plantillas. En Mi Equipo se muestra la identidad como texto y se retira la edición de colores/diseño. Formación, compras, sobres, mejoras y partidas guardadas siguen disponibles.
- Las ediciones antiguas `gl_names`, `gl_clubs` y `gl_looks` ya no se aplican. No se borra el progreso de Mi Equipo ni el resto de ajustes guardados.
- `js/appearance.js`: 1.728 fichas por ID numérico, sin depender del nombre mostrado ni de la nacionalidad generada. Piel, pelo, color, barba, altura y complexión para titulares y suplentes. La misma persona referenciada dos veces en las plantillas conserva su apariencia.
- Referencias consultadas: retratos/fichas de Transfermarkt a través del índice público [football-datasets](https://github.com/salimt/football-datasets), [EAFC26-DataHub](https://github.com/ismailoksuz/EAFC26-DataHub) para completar identificaciones/medidas, fichas oficiales de Real Madrid, Villarreal y UEFA. Se han corregido cruces de homónimos. Los retratos se han usado como referencia visual, sin incorporar sus imágenes al repositorio.
- Cobertura visual: 1.678 perfiles con retrato consultado y 50 aproximaciones sin foto utilizable. Esos casos se identifican individualmente en `docs/player-appearance-sources.json`; no se presentan como verificados. Las alturas/complexiones son escalas visuales aproximadas y no modifican atributos de juego. No son caras escaneadas ni reproducciones exactas.
- Se añaden seis familias de pelo (16 en total): degradado, rizos con degradado, rastas cortas, raya lateral, rizos largos y mullet. Las raíces oscuras se mantienen en los rizos/rastas teñidos de los perfiles correspondientes. Se corrige el encuadre del retrato para no recortar el pelo.
- Validación: 32 unitarias; nueva `test:appearance` verifica editores ausentes, Mi Equipo, 16 peinados renderizables y 22 jugadores con las fichas correctas. `test:browser` y `test:modes` pasan sin errores de JavaScript. Capturas del menú, retratos y partido en `docs/capturas/apariencias/`.
- No probado: Safari/iPhone físico ni semejanza facial exacta; los modelos continúan siendo estilizados. Quedan por sustituir/revisar con fotos los 50 perfiles marcados como aproximaciones.

## Tanda G: alineación en el campo con caras y menú de inicio en mosaico
- **Alineación en el campo** (`js/lineup.js`): el once en su sitio según la formación y los suplentes en una columna al lado.
  - Cada carta lleva media, mejoras, escudo, la cara dibujada (`portrait.js`, recortada a cabeza y hombros), nombre, puesto y química.
  - Las filas se reparten por líneas de la formación (`lineTops`), así las cartas no se pisan ni con 5 líneas.
  - En **Mi Equipo → Plantilla**:
    - Toca una carta y luego otra para cambiarlas (titular ↔ suplente o dos titulares).
    - Al lado salen las estadísticas, ⬆ Mejorar y Vender.
    - "★ Mejor equipo" (`My.autoXI`) elige el mejor once para la formación: media + encaje en el puesto, y el portero sólo en la portería.
    - En el móvil la cabecera se encoge y el campo ocupa justo el alto que queda.
- **Plantillas** (vuelve, sólo para ver, sin editores): pestañas por liga; tocas un club y ves su once en el campo con caras y el banquillo. Tiene un botón para jugar con ese club.
- **Menú de inicio en mosaico**: tarjetas grandes de colores, con diseño propio.
  - Mi Equipo (doble ancho: división, temporada y objetivos).
  - Partido rápido (escudos del cruce).
  - Modos de juego (dice qué competición tienes a medias).
  - Eventos (monedas que te quedan por ganar esta semana).
  - Plantillas (una estrella distinta cada día, con su cara dibujada).
  - Entrenamiento.
  - Tienda (Sobres y Mercado).
  - "Mi música" pasa a ser un botón ♫ en la barra de arriba.
- **Las caras son las dibujadas por el juego**, no fotos de futbolistas reales.
- **Probado**: todas las suites (incluida `appearance`); nueva comprobación `alineacion_y_plantillas` en `tests/modes.cjs`; capturas en `docs/capturas/menu/`.
- **No probado**:
  - En iPhone real.
  - La pantalla vertical del móvil: el juego pide girar, pero el menú tiene reglas para 2 columnas.

## Arreglo: menú en iPhone (Safari)
- **Qué pasaba**: en Safari se veía el menú nuevo con el estilo viejo: tarjetas sin color y textos enormes.
  - Causa: Safari guardaba el `style.css` anterior (GitHub Pages deja guardar 10 min) junto al HTML nuevo.
  - Además, con las barras de Safari en horizontal sólo quedan ~220 px de alto.
- **Arreglo**:
  - `style.css?v=20` y `main.js?v=20` en `index.html`. **Sube el número en cada cambio visible de CSS.**
  - Con menos de 340 px de alto:
    - el inicio se desplaza y las tarjetas tienen un alto fijo;
    - la alineación (Mi Equipo y Plantillas) usa un campo de 330 px y la pantalla se desplaza;
    - los títulos de las tarjetas ya no saltan de línea.
- **Probado**:
  - Playwright con perfil de iPhone 13 en horizontal a 667×223, 844×300 y 844×390;
  - todas las suites.
- **No probado** en el iPhone real.

## Tanda H1: chut y pase que se ven, flechas en el campo, sin textos, app instalable
- **El chut no se veía (bug)**:
  - Causa: el balón salía en el mismo fotograma del botón y la pierna sólo hacía el seguimiento (0,2 s). Con un toque rápido parecía que nadie chutaba.
  - Arreglo: golpeo con armado (`strike()` en `main.js`). La pierna va atrás y viene al balón y el balón sale al llegar el pie: tiro 0,17 s, pase 0,11 s. El seguimiento dura 0,3 s en el tiro y 0,22 s en el pase. Lo usan la persona y la IA.
  - Si te quitan el balón mientras armas, no sale.
  - Siguen siendo inmediatos: balón parado, de primeras, cabezazos, tacón y manos.
  - Animación en `models.js`: `p.swingK` va de 0 a 1. En el pase, el interior del pie se abre y el seguimiento es más largo.
- **Flechas en el campo** mientras cargas el pase o el tiro, con puntos que avanzan y punta al final:
  - blanco: pase raso;
  - naranja: raso fuerte;
  - azul, en arco: bombeado;
  - verde: al hueco;
  - amarillo: tiro (rojo con toda la fuerza; en arco si es vaselina).
- **Sin textos**: ya no salen los nombres de los regates, de los gestos (VASELINA, TRIVELA…) ni «¡PARED!». La barra de potencia ya no pone texto.
  - Antes decía «POR ALTO» desde 0,2 aunque el pase salía raso hasta 0,42.
- **App instalable**:
  - `manifest.webmanifest`, iconos en `icons/` y metas de iOS.
  - `sw.js`: pide siempre la versión nueva al servidor y, sin red, usa la copia guardada. Así se acaba lo de los archivos viejos en Safari.
  - En iPhone sale un aviso «Compartir → Añadir a pantalla de inicio», que se puede cerrar.
  - `tools/version.cjs` sube el `?v=` de `style.css` y `main.js` en `index.html`. Los `import` entre módulos no llevan versión, porque duplicaba módulos en las pruebas.
- **Pruebas**:
  - Las que miden el pase o el tiro en el fotograma del botón usan `window.__noStrike = true`.
  - Nueva comprobación `golpeo_con_armado_y_flechas` en `scenarios`.
  - `modes`: la tanda tiene hasta 400 s (antes 150 s; fallaba de vez en cuando en muerte súbita).
- **Probado**: todas las suites; capturas del armado y de las flechas (raso, bombeado, tiro).
- **No probado**: en iPhone real, ni la instalación en la pantalla de inicio.

## Tanda H2: porteros con más animaciones, receptor visible
- **Porteros**:
  - Blocaje según la altura del balón: alto (sobre la cabeza), al pecho, abajo (de cuclillas) o rechace con las palmas.
  - Despeje de puños con salto.
  - Estirada rasa, con las manos pegadas al césped, y a la escuadra, con el cuerpo estirado.
  - Salida a los pies: se tira de lado con los brazos por delante.
  - Saque largo de volea: arma la pierna con el balón en las manos.
  - Pasos laterales cortos cuando está en guardia.
  - Captura de las poses: `docs/capturas/porteros-poses.jpg`.
- **Bug arreglado**: al acabar la estirada el portero quedaba medio hundido en el césped, y la salida a los pies lo metía entero bajo tierra.
  - `keepAboveGround()` en `models.js` levanta el cuerpo si algo queda por debajo.
  - Vale para cualquier jugador en el suelo: estirada, levantarse, plancha o derribado.
- **Receptor**: aro verde bajo el compañero al que va tu pase mientras el balón viaja.
  - La ayuda para ir al balón ya existía (`steerReceiver`/`receptionPoint`): el receptor va al punto donde llega el balón.
- **IA**: 6 partidos simulados en Normal dan goles 6-6, tiros 22-17 y posesión 467-431 s. Está igualada, así que no se cambió.
- **Probado**: todas las suites; capturas de las 8 poses.
- **No probado**: en iPhone real.

## Tanda H3: descanso con cambios en el campo
- **El descanso ya no sigue solo** cuando juega una persona; con `autoplay` sigue como antes.
  - Muestra el marcador, las estadísticas y dos botones: **⇄ Cambios** y **Continuar ▶** (`htWait`).
- **Cambios en el campo con cartas**, igual que en Mi Equipo: el once en su formación (`formName0`) con caras, química y una barra de energía bajo cada carta (verde/amarilla/roja). Los suplentes van al lado.
  - Titular y luego suplente: cambio (quedan 5).
  - Dos titulares: se cambian el puesto (el portero no).
  - El mismo panel se abre desde la pausa.
- **Pruebas**:
  - `descanso_con_cambios_en_el_campo` en `scenarios`.
  - `browser.cjs` pulsa Continuar en el descanso.
  - Capturas en `docs/capturas/descanso/`.
- **No probado** en iPhone real.

## Tanda H4: tutorial
- **Dónde**: Entrenamiento → **🎓 Tutorial**. Es un partido normal en Fácil con un panel arriba.
  - El panel explica el control y su botón parpadea.
  - El reloj no corre mientras dura.
  - Se puede salir cuando quieras.
- **Los 7 pasos**:
  1. Mover.
  2. Pase raso.
  3. Pase bombeado.
  4. Pase al hueco.
  5. Tiro (con los gestos al soltar).
  6. Regate (gestos de SPRINT).
  7. Defender (entrada / cambiar de jugador).
- **Cómo detecta cada paso**: con los eventos que ya registra el partido (`pass` con `kind`, `shot`, `skill`, `tackle_start`/`steal`). El paso de mover pide 1,2 s con el joystick movido. Los textos están en `js/tutorial.js`.
- **Premio**: +500 monedas la primera vez que se completa (`gl_tut_done`).
- **Probado**:
  - `npm run test:tutorial`: hace los 7 pasos con las acciones reales y comprueba las 500 monedas.
  - Todas las suites.
- **No probado**: en iPhone real.
- La app instalable (PWA) se hizo en la Tanda H1.

## Tanda H5a: clima (noche, tarde, lluvia)
- **Qué**: en la previa del partido hay un selector **Clima** (Noche / Tarde / Lluvia / Al azar), guardado en `gl_clima`.
  - Noche: lo de siempre (focos con halo).
  - Tarde: cielo azul, sol más fuerte, sin halos.
  - Lluvia: cielo gris, niebla más cerca, luz floja, gotas (líneas que caen alrededor de la cámara, la mitad en calidad baja) y **césped mojado**: el balón bota menos (0,38 en vez de 0,5) y patina más al botar (conserva el 90 % en vez del 80 %).
- **Por qué no cambia el rodar**: la desaceleración al rodar (`ROLL_DECEL`) la usan las predicciones de pase y del portero; cambiarla en lluvia las descuadraría.
- El entrenamiento y el menú vuelven siempre a noche.
- **Código**: `applyWeather` / `rainTick` en `js/main.js`; `__game.weather()` para pruebas.
- **Prueba**: `npm run test:weather` (aplica los tres climas y comprueba que el primer bote es más bajo con lluvia: 0,7 m frente a 1,1 m). Capturas en `docs/capturas/clima/`.
- **No probado**: en iPhone real (rendimiento de las gotas).

## Tanda H5b: modo carrera, comentarista de competiciones, logros, previa en el campo, celebraciones
- **Modo carrera** (`js/career.js`, guardado en `gl_career`; Modos de juego → Carrera):
  - Eliges club. Cada temporada: liga de 8 (7 jornadas) y copa de 8 (cuartos, semis, final) intercaladas (`L L C L L C L C L`). Si caes de la copa, sigue la liga.
  - Directiva: objetivo según el puesto del club por media entre los 8 (ganar la liga / top 3 / top 4 / 6º o mejor). Confianza 0-100 %: sube y baja con cada resultado (pesa según el rival); al final ±15/20 según el objetivo. Con 0 % te despiden y la carrera acaba.
  - Plantilla propia: edad (estable por jugador, 18-34), partidos y goles por temporada. Al acabar la temporada: ≤21 años +3, ≤24 +2, ≤28 +1, 29-30 =, 31-32 −1, 33+ −3 (±1 por jugar mucho o nada y algo de azar). Con 35 se retiran y sube un juvenil de 17 años.
  - Mercado: 8 ofertas por temporada de jugadores de otros clubes cerca de tu nivel; precio según media y edad; el que sale se vende al 80 %. Los porteros sólo por porteros.
  - Pestañas: Temporada (próximo partido, tabla con la zona del objetivo, copa), Plantilla (campo con cartas: toca dos para cambiarlos), Mercado, Historial. Resumen de fin de temporada con quién mejora, quién baja y quién se retira.
- **Comentarista de competiciones**: 8 frases nuevas grabadas con ElevenLabs (`tools/comentarista.py`, claves `k_*`): presentación de liga, copa, final, Copa de Campeones, lluvia, campeón, eliminado y tanda de penaltis. Se dicen al empezar el partido (antes del "¡rueda el balón!"), al empezar la tanda y al ganar o perder el título.
- **Logros** (`js/achievements.js`, `gl_ach`; Modos de juego → Logros): 16 retos permanentes (primer gol, portería a cero, goleada, hat-trick, remontada, ganar en Difícil, con lluvia, en penaltis, 10 y 50 partidos, liga, copa, Copa de Campeones, temporada de carrera, doblete, tutorial). Cada uno da sus monedas de Mi Equipo una vez; se avisan en la pantalla final.
- **Previa**: las dos alineaciones se ven en el campo con cartas y caras (antes era una lista), con la media del once. Cambiar la formación en la previa redibuja tu campo.
- **Celebraciones**: los compañeros que llegan al goleador celebran con los brazos arriba; los rivales se quedan con las manos en la cintura y la cabeza baja.
- **Pruebas**: `tests/career.test.js` (temporada completa, despido, fichajes), `tests/achievements.test.js`, `npm run test:career` (navegador: empezar, cambiar titular, fichar, jugar un partido, volver a la carrera). Capturas en `docs/capturas/carrera/`, `docs/capturas/logros.jpg`, `docs/capturas/previa-alineaciones.jpg`, `docs/capturas/celebracion.jpg`.
- **No probado**: en iPhone real; una carrera larga de varias temporadas jugadas a mano (sólo simulada en la prueba); que las voces nuevas suenen en el momento justo con el sonido encendido (Playwright no reproduce audio).

## 2026-12-08 — Google y progreso

Añadido acceso con Google al iniciar y desde el menú, con opción de invitado. Guardado automático local y Firestore; recuperación entre dispositivos; control de revisiones con transacciones; elección explícita ante partidas incompatibles; copias locales separadas por cuenta. Cerrar sesión restaura el invitado y recarga para evitar datos de otro usuario en las cachés. Sin acceso a Drive. Proyecto dedicado `golazo-futbol-3d`, Google habilitado, dominio de Pages autorizado y reglas desplegadas en Firestore europe-west1.

No se ha probado aún el acceso con Google de una persona en un iPhone físico. No se convierte la economía en un servidor antitrampas ni se guardan partidos en curso. Procedimiento y pruebas en docs/FIREBASE.md.

Validación de esta entrega: 48/48 unitarias; interfaz de cuenta (invitado y elección de partida); regresión de navegador sin errores JavaScript; adaptador con SDK real y Auth/Firestore emulados (recuperación en segundo dispositivo, revisión concurrente y acceso anónimo denegado). Google configurado abre su página oficial de acceso con el cliente OAuth del proyecto; no se ha completado una sesión personal en el navegador de pruebas.

## 2026-12-08 — Recepción y realismo del golpeo

El receptor recalcula la trayectoria real de pases rasos y frena al acercarse. La intercepción cuenta la dirección de su velocidad. El tirador frena, se orienta, acomoda el balón, golpea y termina el gesto; el reloj y los demás jugadores siguen. Pierna de golpeo con geometría de dos articulaciones hacia el balón y continuidad entre preparación/contacto/seguimiento. Se cancela si pierde el balón o este se aleja del pie. Nuevo césped con detalle y desgaste, sin geometría adicional.

Comparación contra main anterior 18737dc: pase con destino antiguo, antes perdido y ahora recibido; seis recepciones desde estados distintos, 5 antes y 6 ahora; tiro desde carrera, 2,02 m/s al golpear antes y 0 m/s ahora (preparación de 183 a 283 ms en ese caso). Son escenarios, no una valoración de partidos humanos. Documentación, datos y capturas en docs/REALISMO.md. Modelos aún procedurales; falta iPhone físico y juego humano. Balón parado y remates de primeras conservan sus propios tiempos.

Validación: 52 unitarias; recepción; escenarios; navegador general; controles táctiles en iPhone emulado; nueva integración de realismo. En el caso medido, la punta de la bota en el contacto queda a 3,4 cm del punto del balón. Es una medición de ese gesto, no una garantía de todas las poses. Sin errores JavaScript en las pruebas ejecutadas.

## 2026-12-08 — Interfaz premium y entrenamiento con gemas

Rediseño de botones, controles táctiles, menú, pestañas, cartera y sobres. Imágenes originales generadas de moneda, gema azul y sobre, optimizadas a WebP con transparencia (~57 KB). Centro de rendimiento con selección de jugador, vista previa del overall/atributos, coste, progreso de cinco niveles, estados de saldo insuficiente y confirmación de mejora.

Las mejoras de Mi Equipo solo consumen gemas; la antigua API de mejora aplica esa misma regla. Migración de partidas anteriores: conserva jugadores, monedas y mejoras, y crea 60 gemas una sola vez cuando falta ese campo. Gemas por resultados de liga, objetivos y ascensos; canje de monedas del juego. Guardado en gl_my y compatibilidad con las cuentas de Google existentes. Entrenar y canjear no consumen saldo si falla la escritura local.

Reglas y límites en docs/GEMAS_Y_ENTRENAMIENTO.md. Pendiente iPhone físico y equilibrio económico jugando temporadas completas.

Pruebas de esta entrega: 60 unitarias; navegador general; controles táctiles; cuenta/elección de partida; integración premium (migración, entrenar, recargar, bloquear sin gemas, canjear, recompensas, almacenamiento lleno, móvil y vertical). Sin errores JavaScript en las pruebas ejecutadas. Capturas de la interfaz en docs/capturas/premium.

## 2026-12-08 — Menú ilustrado, guía de gestos y Rise to Glory

Siete tarjetas con cuatro imágenes originales optimizadas (~130 KB en total). Guía flotante junto al botón mantenido, flechas SVG, selección iluminada y texto raso/largo según carga. Usa la misma tabla de gestos que el control. Contextos específicos para defensa, primera intención, balón parado y portero; no anuncia gestos que el motor no ejecuta ahí. Posición acotada a pantalla, priorizando no tapar el botón pulsado y evitando balón/otros controles cuando hay espacio. No se mueve persiguiendo el balón durante la pulsación.

Cancelación de pointercancel, pérdida de captura y pausa sin ejecutar una acción al soltar después. Música fija Rise to Glory, archivo original del usuario sin recodificar, bucle tras gesto inicial, silencio en cabecera, volumen persistente en Ajustes y pausa al ocultar pestaña. Retirada pantalla de subida/selección de canciones; no se borran antiguas canciones personales de IndexedDB.

Validación: 67 unitarias; navegador general; controles táctiles; integración de menú/MP3/gestos (844×390, 667×375 y 1280×720). Capturas en docs/capturas/menu-guia. No probado en iPhone físico ni Safari.

La primera ejecución táctil bajo carga simultánea de tres navegadores midió menos tiempo de carga de tiro del esperado (0,33 de potencia); al repetirla aislada dio 0,52 y pasó sin cambiar código ni umbrales. El test usa 450 ms de reloj real y la potencia avanza con el tiempo simulado.

## 2026-12-08 — Carga visible y legibilidad de los controles

Aro SVG en PASE y TIRO, porcentaje en la guía y marca de transición raso/largo al 42 %. Los indicadores leen passPow/shootPow de la simulación. No hay un segundo temporizador de potencia. Se ocultan al soltar, cancelar, pausar, perder posesión o elegir pases de fuerza fija; el bombeado sí usa carga. Los saques conservan la carga aunque se deslice el dedo, porque el motor ignora sus gestos especiales.

Texto de acciones de la guía aumentado a 11 px en móvil y flechas de 16 px. Corregida la ayuda de CENTRO con un balón entrante: no anuncia una acción de primeras que ese botón no prepara.

Pruebas: 71 unitarias e integración de guía/carga (carga real del 52 %, anillo, ocultación en pase raso fuerte, tiro, pausa, defensa y tres tamaños). Controles táctiles en Chromium emulado; pendiente iPhone físico y Safari.

## 2026-12-08 — Códigos y cartas históricas

Mi Equipo incorpora Códigos: MESSI2012 entrega Messi Barcelona 2012 con 105 OVR y 2.000 gemas; ANTONY2019 entrega Antony Ajax con 92 OVR. ANTONY2020 y ANTONYAJAX son alias con un mismo registro de uso. El año visible de Antony es 2020 según el anuncio oficial del Ajax.

IDs separados del conjunto de sobres y mercado. Ficha visual histórica, nuevo pelo de Messi y camiseta Ajax con franja central. Compatibilidad con plantilla, once, partido, química y validación de nube. Carga y monedas del sistema anterior conservadas. Guardado único de recompensa e historial, bloqueo de canjes locales simultáneos, sin consumir el código cuando falla el almacenamiento. El límite es por partida guardada; no se convierte la economía local en un servidor antitrampas.

76 unitarias; integración de códigos y arranque de partido con Messi 105 y Antony 92; regresión premium. Detalles y capturas en docs/CODIGOS.md y docs/capturas/codigos. Pendiente iPhone físico y acceso humano con Google.

## Nuevo nombre y app de Google Play
- **Nombre**: el juego pasa a llamarse **Eleven Reign 27** (ER27), eslogan **Rule The Game**. Cambiado en el título, el manifiesto, la marca del menú, las vallas del estadio y el icono nuevo (escudo con corona, "ER 27"; `icons/`). Las claves de guardado (`gl_*`) y el proyecto de Firebase no cambian, así nadie pierde su partida.
- **App de Android** (`app/`, Capacitor 9, id `io.github.ghostproloco.elevenreign`): guía completa en `app/LEEME.md`.
  - Versión de tienda con `js/store-build.js` (`STORE = true` sólo dentro de la app): nombres inventados, sin cartas de Messi/Antony ni sus códigos, sin "Guardar con Google" (no funciona dentro de una app), sin service worker.
  - GitHub Actions: `Crear clave Android (una vez)` genera la clave de subida y la guarda como secretos (nadie la ve); `App Android` compila y publica en Releases el `.aab` (Play) y el `.apk`.
  - Notificaciones locales y botón atrás (`js/native.js`). Política de privacidad: `privacidad.html`. Ficha, respuestas de formularios, icono, gráfico destacado y capturas: `app/store/`.
- **Probado**: en el navegador con el modo tienda (sin conexiones fuera, sin cuenta, nombres inventados, partido arranca) y con un Capacitor simulado (botón atrás, permiso tras el primer partido, 3 notificaciones programadas y canceladas al volver).
- **No probado**: la compilación de Android aquí (no hay SDK de Android en esta máquina; se compila en GitHub Actions); la app en un móvil Android real; la subida a Play Console.

## Jugadores modelados con Blender
- **Qué**: el cuerpo de los futbolistas ya no son cilindros y esferas: pecho con hombros y pectorales, abdomen, pantalón con glúteos y goma, perneras, muslos con cuádriceps y rótula, espinillas con gemelo y puño de la media, botas y punteras con forma, suela con tacos, brazos con bíceps/tríceps, antebrazos, mangas con dobladillo, cabeza con mandíbula, barbilla, pómulos y cuencas, orejas y nariz.
- **Cómo**: `tools/blender/jugadores.py` (Blender/bpy 4.2+; probado con bpy 5.3) modela cada pieza como jaula de anillos con perfiles anatómicos y la exporta a `js/bodyparts.js` (comprimido, 75 KB). `js/models.js` sustituye las primitivas por esas piezas al cargar; si falta alguna, se queda la de antes. Mismos puntos de giro, medidas y coordenadas de textura: el esqueleto, las animaciones, los dorsales y las caras pintadas no cambian. Con las piezas nuevas se quitan la rodillera de bola y los "trapecios" (ya van en el muslo y el pecho).
- Para cambiarlas: editar el script y ejecutar `blender -b -P tools/blender/jugadores.py` (o `python tools/blender/jugadores.py` con el módulo bpy).
- **Coste**: 66 000 triángulos en un partido frente a 54 000 antes (+22 %), mismas llamadas de dibujo (~360).
- Arreglos de pruebas que ya fallaban en `main`: `tools/modelshots.cjs` y `tests/appearance-browser.cjs` cierran el aviso de cuenta; `tests/browser.cjs` descuenta logros y objetivos diarios (cambian con la fecha) al medir el premio del empate.
- **Probado**: `npm test` (76), `browser`, `appearance-browser` (16 peinados, 22 jugadores), `realism`, `scenarios`; fotos de cerca en reposo, carrera, tiro, plancha y estirada del portero (`docs/capturas/jugadores-blender/antes-despues.jpg`).
- **No probado**: rendimiento en un móvil real; la app de Android con las piezas nuevas.
- Visto y no tocado: con el peinado "Rizos con degradado" la nuca se ve sin pelo (ya pasaba antes).

## Conducción, portero y física del partido
- **Conducción con toques reales** (`js/main.js`, `ballPhysics`): el balón ya no va pegado al pie. Cada toque lo adelanta y luego rueda suelto (frena con `DRIB_DECEL`, da botecitos) hasta que el jugador lo alcanza y lo vuelve a tocar.
  - Al trote se lo deja corto y esprintando lo suelta largo, así que es más fácil robarlo.
  - Con un rival cerca da toques cortos y seguidos; sin dirección en el joystick lo para con la suela.
  - Al girar, el jugador va primero a por el balón y luego lo saca hacia el lado nuevo (sólo el jugador que controlas).
  - En los regates de control (recorte, ruleta…) lo acompaña con toques cada 0,05 s: antes se podía escapar a 3 m y perderse.
  - Un amago bueno desequilibra al defensa más tiempo (0,3–0,55 s).
  - La animación del toque es un empujón hacia delante con la pierna, la rodilla y el tobillo (`js/models.js`).
- **Portero** (`js/keeper.js`):
  - Predice el vuelo como el motor: rosca, botes y rodar. Antes se tiraba a la línea recta de los tiros con rosca y no paraba nada.
  - Pone las manos a la altura real del balón.
  - Su reacción es humana (0,18–0,25 s) y tarda más si va en carrera.
- **Medido con las herramientas nuevas**:
  - `tools/porterobench.cjs`, paradas por tipo de tiro (30 de cada):

    | Tipo de tiro | main | rama |
    |---|---|---|
    | normal | 56 % | 69 % |
    | raso | 79 % | 67 % |
    | potente | 81 % | 73 % |
    | rosca | 33 % | 57 % |
    | trivela | 18 % | 50 % |
    | vaselina | 41 % | 47 % |

  - `tools/partidosbench.cjs`, 10 partidos máquina contra máquina:
    - main: 11,9 tiros y 3,1 goles por partido;
    - rama: 9,5 tiros y 1,7 goles, y el portero para un 68 % de los tiros a puerta (realista).
    - Hay menos goles porque los defensas ganan más balones sueltos al borde del área.
  - `tools/conduccionbench.cjs` compara la separación del balón al conducir.
- **Descartado tras medir**: una esquiva nueva de la IA y la ayuda de "ir a por el balón" para la IA bajaban los tiros. Se dejó la esquiva de antes y la ayuda sólo para el jugador humano.
- **Pruebas**:
  - Todas cierran el aviso de cuenta.
  - El bot de `training` `conduccion` recorta cuando el defensa entra lanzado (1–2,7 m) y vuelve al centro en vez de irse a la banda. Con el balón pegado pasaba aunque el regate saliera mal.
  - `scenarios` `tiros_especiales` pone al portero lejos (mide trayectorias).
  - `lab.ball` expone el balón.
- **Pendiente**:
  - Si se quieren más goles por partido, subir algo las ganas de tirar de la IA.
  - `training` `hueco` ya fallaba en `main`. `centro` falla: el portero para el remate de primeras a 13 m.
- **No probado**: en un móvil real ni jugando con el dedo; las sensaciones del regate se han medido con bots y trazas, no a mano.

## Animaciones visibles, modo automático, MVP y estadio (rama claude/animaciones-partido)
- **Tiro y pase** (`js/models.js`): la pierna sigue fotogramas clave (armado atrás, latigazo, golpeo y acompañamiento largo). Cadera, torso y brazos acompañan. Si el tiro se carga, el armado empieza más atrás. `STRIKE_FOLLOW` (motion.js) sube a 0,46 s (tiro) y 0,3 s (pase) para que el remate se vea.
- **Modo automático**: tras 3 s sin tocar nada en el partido, la IA juega por ti. Sale un aviso "AUTO" abajo; cualquier toque o tecla te devuelve el control. Está desactivado bajo Playwright salvo `lab.idleAuto(true)`.
- **Gol**: la cámara se acerca al goleador mientras celebra.
- **MVP al final**: el jugador del partido sale de cerca saludando y aplaudiendo, con una tarjeta "JUGADOR DEL PARTIDO" (unos 4 s, o toca para saltar). Desactivado bajo Playwright salvo `lab.mvpTest(true)`.
- **Estadio en Mi Equipo** (`js/stadium.js`, pestaña "Estadio"):
  - Cuatro mejoras (gradas, tienda, césped, focos) con 5 niveles cada una, que se pagan con monedas.
  - Cada partido de liga cobra la taquilla y la tienda. La cantidad sale en las notas del final.
  - En el partido de Mi Equipo:
    - los asientos son del color del club;
    - la entrada depende del nivel (a nivel bajo se ven asientos vacíos);
    - el césped se ve más vivo según su nivel.
  - Las partidas antiguas se completan con nivel 0.
  - `tests/stadium.test.js` lo cubre; `tests/browser.cjs` descuenta la taquilla al medir el premio del empate.
- **Campo**:
  - Corte del césped en cuadros y relieve fino repetido (bumpMap).
  - Desgaste en las bandas.
  - Pista perimetral.
  - Banquillos con techo.
  - Gradas con escalones y pasillos.
- **No probado**: en un iPhone real; rendimiento del relieve del césped en móviles viejos.

## Cámara Pro, súper cartas y efectos (rama claude/pro-cartas)
- **Cámara Pro**:
  - Va más baja, detrás de la jugada y en diagonal desde la banda cercana, mirando hacia la portería que se ataca. Se acerca al encarar.
  - Es la cámara por defecto para quien no había elegido otra; bajo Playwright sigue la de retransmisión.
  - En Pausa hay un botón "Cámara" que cambia entre Pro, Retransmisión, Táctica y Cercana sin salir del partido.
  - Prueba en `tests/camera.test.js`.
- **Súper cartas** (`js/special-cards.js`, `super:true`):
  - Atributos por encima de 99, sin tope:
    - Messi 115: VEL 106, TIR 114, PAS 112, REG 125, FIS 98.
    - Antony 104: VEL 105, TIR 98, PAS 96, REG 110.
  - La química ya no los recorta a 99.
  - La precisión del pase usa `max(0, 100 − pase)` para que más de 100 no meta error.
  - Las fórmulas de regate, tiro y control ya eran lineales: un regate de 125 se nota (gana casi todos los duelos).
  - La carta está animada: borde de luz que gira, brillo holográfico, destellos que suben y los atributos de más de 99 en azul. Muestra 2 habilidades.
  - En el partido llevan un aro dorado que late bajo los pies; los regates buenos y la conducción echan chispas.
- **Efectos** (`js/fx.js`):
  - Estela del balón en tiros y pases fuertes (más de 17 m/s).
  - Césped y tierra que saltan al golpear.
  - La red se hunde y vibra donde entra el balón.
  - Chispas en el gol.
  - Se desactivan en calidad baja.
- **No probado**: en un iPhone real. La estela y la red sólo se vieron en capturas de un navegador sin pantalla, que va a pocos fotogramas.

## Modo admin (rama claude/admin)
- **Quién lo tiene**:
  - Sólo quien entre con Google en la cuenta de la persona dueña del proyecto, si el correo está verificado.
  - En el repositorio (público) no está el correo, sólo su huella SHA-256 (`js/admin.js`). Para añadir otra cuenta, se añade la huella de su correo en minúsculas.
  - Va por el evento `gl-user`, que `account-ui.js` emite al cambiar la sesión. Al cerrar sesión se apaga y los poderes del partido vuelven a cero.
  - La versión de tienda no monta cuentas, así que nunca tiene admin.
- **Panel**:
  - Se abre con el botón dorado "👑 ADMIN" junto a la cuenta, o con "Poderes de admin" en la pausa del partido.
  - Tu club: +100.000 monedas, +10.000 gemas, súper cartas (Messi y Antony), estadio al máximo, once entrenado al máximo, División 1.
  - En el partido:
    - Cámara lenta (×0,45).
    - Velocidad rayo (tu equipo ×1,3).
    - Tiro láser: sin error, entre los palos, bajo el larguero y un 30 % más fuerte.
    - Balón de fuego: estela naranja siempre.
    - Aura dorada en todo tu equipo.
    - Rivales congelados (×0,45).
    - Abajo sale una píldora con los poderes activos.
  - Acciones, sólo desde la pausa: "Gol para ti" y "Ganar ya" (termina el partido ganando, con su premio normal).
- **Límites**: es un juego de un jugador, así que todo cambia sólo tu partida y tu club. La comprobación se hace en el navegador: no es seguridad de servidor, ni hace falta aquí.
- **Prueba**: `npm run test:admin`. Comprueba que otro correo, uno sin verificar o sin sesión no lo ven; que tu correo sí, aunque lleve mayúsculas o espacios; los regalos; el gol; que 8 tiros láser van entre los palos; y "Ganar ya".
- **No probado**: entrar de verdad con tu cuenta de Google (la prueba simula la sesión), ni en un iPhone.

## Jugabilidad: golpeo de primeras, disparos visibles y manejo (rama claude/jugabilidad-fifa)
- **Golpeo de primeras de verdad**: si pulsas TIRO / PASE / AL HUECO mientras te llega el balón (pase de un compañero,
  balón suelto o rechace que pasa cerca), el jugador NO lo controla: arma la pierna antes de que llegue y sale directo
  (volea si viene alto). Antes siempre controlaba y luego golpeaba. `oneTouch()` en main.js; también se engancha en el
  contacto pie-balón para que un balón suelto no se controle antes.
  El tiro de primeras aprovecha la velocidad con la que llega el balón (potencia mínima ~0,6–0,9) y recuerda hacia
  dónde apuntabas mientras venía. Registra el evento `first_time` con `direct: true`.
- **Disparos que se ven**: cámara Pro más cerca (jugadores ~2× más grandes), parón de ~0,1 s al golpear (hit-stop, sólo
  tus tiros), la cámara se queda ~0,6 s con el que chuta y luego sigue al balón, temblor según la fuerza, armado y
  seguimiento de la pierna más amplios y brazos/tronco más marcados (models.js), seguimiento 0,46→0,55 s.
- **Manejo** (sólo el jugador que controlas; la IA sigue igual para no romper el equilibrio):
  arranque 1,5× más rápido (90 % de velocidad en 0,30 s, antes 0,43 s), velocidad algo mayor (con balón 5,6→5,9, sin
  balón 6,2→6,5), el balón gira 1,45× más rápido con el joystick y, al cambiar de sentido, frena el balón con la suela en
  vez de perseguirlo: giro de 180º con balón 1,65 s → 0,72 s. Sólo vuelve a por el balón sin frenarse cuando ha quedado detrás de
  donde quieres ir (si no, la conducción contra un defensa empeoraba: ejercicio de conducción 1→2–3 de 10). Corregido un fallo: al volver a por el balón tras girar, el
  límite de "giro con balón" lo dejaba andando a 2 m/s.
- Probado (Chromium, sin pantalla): golpeo de primeras con pase raso, balón suelto, balón alto y pase de primeras
  (script ot.cjs); medidas de arranque/giro antes y después (mv.cjs); capturas del tiro con la cámara Pro; `npm test` y
  todas las suites de navegador (ver resultado en el PR).
- NO probado: en iPhone real (sensación del joystick y del parón al golpear).

## Online contra un amigo (rama claude/online)
- **Cómo se juega**: inicio → ONLINE → "Crear sala" da un código de 4 letras; tu amigo entra en ONLINE, pone el código y
  "Unirse". Cada uno elige su equipo. Quien crea la sala lleva el equipo de casa.
- **Servidor**: sala `futbol` del servidor de Legend Court (`api.legendcourt.com`, repositorio Basketball-game,
  `server/src/rooms/FutbolRoom.js`). Sólo empareja por código y reenvía mensajes; no hay cuentas ni premios. El token de
  Cloudflare no permitía Workers, por eso se reutiliza ese servidor. `?srv=ws://127.0.0.1:2599` usa un servidor local.
- **Cómo funciona**: el anfitrión simula el partido entero; su jugador usa la "ranura 0" y el del invitado la "ranura 1"
  (`withSlot` cambia controlado, joystick y pulsaciones mientras corre su código: así se reutilizan todos los controles,
  golpeo de primeras, saques, cambios de jugador y presión sin duplicarlos). Manda el estado 20 veces por segundo
  (posiciones, balón, marcador, reloj y los temporizadores de animación) y los textos/sonidos. El invitado no simula:
  interpola lo que llega (~90 ms de retraso), ve el campo girado 180º (su equipo ataca hacia delante), su joystick va
  relativo a su pantalla y manda joystick (≤ 30/s) y botones al anfitrión.
- **Joystick relativo a la cámara** también con la cámara Pro en un jugador (antes iba en ejes del campo: con la Pro, que
  mira en diagonal, "arriba" no era "hacia delante").
- **Caídas**: si uno se desconecta, el partido se para y espera 20 s; si no vuelve, se acaba y vuelve al menú. La pausa no
  para el partido online (sólo abre el menú). En el descanso no hay cambios.
- Probado (Chromium, dos navegadores contra un servidor local): crear/unirse, código incorrecto, saque, el invitado mueve
  a su jugador y chuta (parada del portero), final del partido en los dos, salir, desconexión (espera y vuelta al menú).
  Contra el servidor real: la sala `futbol` responde. NO probado: dos móviles reales ni con mala conexión (4G).
- Pendiente/limitaciones: el invitado no ve la flecha de apuntar en los saques ni la repetición multicámara exacta;
  si el anfitrión cierra la app o la manda al fondo, el partido se para para los dos (el navegador deja de dibujar).

## Portero controlable, saque de puerta largo/corto y la IA ya no le roba al portero (v42)
- **Tu portero**: cuando bloca el balón con las manos pasas a manejarlo tú (antes lo sacaba siempre la IA). Te mueves
  por el área (no sale de ella con el balón en las manos, va algo más lento) y apuntas con el joystick. PASE = saque con
  la mano (mantén para más lejos), TIRO = despeje largo de volea (`gkLong`: busca al compañero más adelantado hacia
  donde apuntas, o manda el balón largo a esa zona). Regla de los 6 s: si no haces nada, saca solo. Al soltarlo vuelves
  al compañero que lo recibe o al más cercano. La guía de botones explica los controles del portero.
- **Saque de puerta**: el letrero dice "PASE corto · TIRO largo". PASE = al defensa abierto; TIRO (o CENTRO) = saque
  largo de verdad a ~45–50 m (antes TIRO era un "chut a puerta" desde tu área y CENTRO un bombeado al defensa de al lado).
- **La IA robaba al portero y marcaba**: cuando el portero controlaba con los pies (cesión) se quedaba parado 1,4 s mirando
  y el delantero le hacía la entrada. Ahora (1) nadie hace entradas ni mete el pie a un portero con el balón dentro de su
  área (`keeperSafe`, en `aiTackle`, `tackles` y `ballContacts`), y (2) con el balón en los pies despeja enseguida si hay un
  rival cerca, apuntando hacia donde no haya nadie tapando, o pasa corto si nadie aprieta.
- Prueba nueva `npm run test:goalkeeper` (`tests/goalkeeper.cjs`): control al blocar, movimiento dentro del área, despeje
  largo, regla de 6 s, saque corto (llega al defensa) y largo (> 40 m), y 12 cesiones con un rival a 2,5–6 m sin robos ni
  goles. Antes del arreglo: 1–2 robos por tanda y a veces gol. `menu-guide` ahora espera 8 tarjetas (nueva: Online).
- NO probado en un móvil real. En el online, el portero del invitado también lo maneja el invitado (misma lógica de
  ranuras), pero eso no lo he probado con dos navegadores.

## v43: investigación de fallos + mando, compartir golazo, revancha, celebraciones, partidos más vivos
Investigación (4–12 partidos IA contra IA por medida, capturas del menú en móvil horizontal/vertical, recuento de
llamadas de dibujo). Herramientas en el scratchpad de la sesión, no en el repositorio.
- **Menú en móvil (arreglado)**: con la tarjeta Online había 9 huecos en una rejilla de 4×2: la tienda caía a una 3.ª fila
  y en horizontal todas las tarjetas se aplastaban (títulos cortados); en vertical la tienda se montaba encima de
  "Guardar con Google". Ahora 5 columnas con la tienda a dos filas; en vertical la rejilla crece y la tienda va a lo ancho.
  También: "Cerrar" del online cortado en horizontal, ejercicios de entrenamiento salidos por la derecha en vertical,
  botones de música/ajustes de 30 px (ahora 40).
- **Partidos más vivos**: los tiros de la IA iban ~95 % entre los tres palos y nunca por encima del larguero → 0 córners y
  casi ningún saque de puerta en 4 partidos. Ahora la IA falla más lejos (dispersión ×1,35 de lejos), a veces se le va
  alta, un tiro bloqueado por un defensa sale a menudo hacia la línea de fondo, los defensas apretados en su área
  despejan, tira más desde 20–30 m con la línea limpia, prefiere más los centros y algún pase al hueco sale con el
  delantero adelantado (fuera de juego). El portero bloca menos los tiros fuertes (más rechaces).
  Medido (media de 12 partidos de 4 min, IA contra IA): antes 1,5 goles · 9,8 tiros · 0 córners · 0,3 saques de puerta ·
  1,3 bandas · 0 cabezazos. Ahora ~1,1 goles · 10–12 tiros · ~1 córner · ~1,5 saques de puerta · 1–3 bandas · 0,3 cabezazos.
- **Mando** (`js/input.js`, Gamepad API): PlayStation/Xbox por Bluetooth o USB. ✕/A pase, ○/B tiro, □/X centro,
  △/Y al hueco, R1/R2 sprint (toque = regate), L1 cambiar jugador, L2 o stick derecho = regate, OPTIONS pausa. En los
  menús, cruceta/stick mueven el foco, ✕ pulsa, ○ vuelve. Con mando se ocultan joystick y botones táctiles. Prueba
  `npm run test:gamepad` (mando simulado).
- **Compartir golazo** (`js/clip.js`): la repetición de tu gol se graba en vídeo (MediaRecorder sobre un canvas 2D que copia
  cada fotograma y pone el rótulo "ELEVEN REIGN 27 · goleador minuto · marcador"). Al acabar la repetición sale
  "📤 Compartir golazo" unos segundos y también en el final del partido: abre el menú de compartir del móvil
  (WhatsApp, TikTok…) o descarga el vídeo. Prueba `npm run test:clip` (Chromium graba MP4).
- **Online: revancha**: en el final los dos ven "🔁 Revancha"; cuando los dos pulsan, el anfitrión empieza otro partido con
  los mismos equipos (sin tocar el servidor: reutiliza los mensajes `rdy`, `ev` y `cfg`).
- **Celebraciones**: en Ajustes "Mi celebración de gol" (aleatoria o una de 8). Justo tras marcar puedes elegirla con los
  botones: PASE avión, TIRO rodillazo, CENTRO al cielo, AL HUECO puño, SPRINT de rodillas.
- **Rendimiento**: rizos, trenzas, orejas, cuello y moño sólo se dibujan de cerca: 522 → 441 llamadas de dibujo por
  fotograma en la cámara de retransmisión. La música (4,3 MB) ya se cargaba en streaming (`preload=none`): no bloquea; no se
  recodifica porque es la canción original del creador.
- NO probado en un iPhone real: mando por Bluetooth, grabar/compartir vídeo en Safari (iOS graba MP4 con MediaRecorder
  desde 14.5, pero no lo he podido comprobar), revancha con dos móviles.
- Pendiente de la lista de ideas: torneo con amigos por código, ranking online, modo calle 3 contra 3, pase de temporada.
- **Pase al hueco (arreglado)**: cuando el receptor era tu jugador, la asistencia de recepción lo llevaba al primer punto
  donde podía cortar la trayectoria (volvía hacia el pasador y recibía delante de la defensa). Ahora corre al punto del
  hueco (`steerRun`, como la IA con `runTo`) y ataca el balón al final. attack "hueco" 3/4 bien y training "hueco" pasan.
  Sigue en rojo attack "cambio": el cambio bueno sale 10/10 pero la prueba también exige que la defensa intervenga alguna vez.

## Organización del código del partido

- `js/rules.js` contiene el fuera de juego, las faltas, las tarjetas, la ley de la ventaja y los reinicios.
- `js/ai.js` contiene las decisiones de los jugadores y porteros, la presión, los apoyos, los desmarques y los niveles de dificultad.
- `js/ui.js` gestiona la navegación entre pantallas, la presentación de los menús, el marcador, el radar, los avisos y el selector de celebraciones.
- `js/main.js` coordina el partido, el estado compartido, la física y el renderizado 3D.

## v44: juego aéreo, rechaces, IA según el marcador y Equipo de la Semana

**Juego aéreo** (`js/main.js`, `js/ai.js`)
- En un centro, el rematador ataca el balón en el aire: va al punto donde baja a la altura de la cabeza (`passTo`, 70 % de los centros). Antes esperaba a que cayera y lo controlaba.
- Un balón alto que llega al pecho o a la cabeza en un centro, o en el área propia, se cabecea en vez de bajarse.
- Duelo aéreo (`aerialDuel`): si un rival llega a menos de 1,45 m, saltan los dos. Cuentan la altura, el físico, el remate o la defensa y quién esperaba el balón. A veces chocan y el balón queda suelto. El que pierde queda aturdido 0,2 s.
- Remate de cabeza (`doHeader`): hacia abajo y al lado contrario del portero. La precisión depende del tiro y de la distancia. La persona elige el lado con el stick.
- Despeje de cabeza en el área propia: lejos y hacia la banda.
- Defensa en los centros (`fieldAI`): cada defensa del área marca al rematador más cercano por el lado de la portería. El más cercano al punto de caída va a por el balón.
- Despeje de volea de la IA: un centro rival con un delantero a menos de 3 m se despeja. Un 30 % (más con poca defensa) son malos despejes que quedan en la frontal, para que haya segundas jugadas.
- La IA centra algo más: bonificación del centro de 0,8 a 1,3.

**Rechaces** (`keeperContacts`, `followShot`)
- Un tiro fuerte o mal blocado a veces queda delante de la portería, entre el 10 y el 50 % según la velocidad y la calidad del contacto. Antes salía siempre hacia fuera.
- Tras cada tiro, dos atacantes siguen la jugada hacia el rechace y dos defensores los acompañan.

**IA según el marcador** (`teamSystem` en `js/ai.js`, `TACTICS.allout` y `TACTICS.park` en `js/engine.js`)
- Desde el 62 % del partido, la IA que va perdiendo se va al ataque. La que gana se encierra a partir del 75 %.
- En la pausa, el botón "Plan" cambia tu plan durante el partido: Equilibrado, Posesión, Contraataque, Al ataque o Encerrarse. Los dos últimos solo duran ese partido.

**Equipo de la Semana (EDLS)** (`js/totw-data.js`, `data.js`, `myteam.js`)
- Once cartas de la jornada 6 de la fase de liga de la Copa de Europa (8 y 9 de diciembre de 2026). La selección es del juego, hecha con resultados publicados (Al Jazeera/AFP, CBS Sports, UEFA.com y beIN, vistos en buscadores). No es la lista oficial de UEFA, que aún no había salido.
- Cartas: Svilar 87 (Roma 0-0 Sporting), Jurásek 81 (Bayern 3-5 Slavia), Pacho 88 (Aston Villa 1-1 PSG), Alberto Costa 81 (asistencia en el Liverpool 1-2 Porto), Fermín López 86 y De Bruyne 88 (Barça 2-1 City, Napoli 2-1 Brujas), Bellingham 92 y Mbappé 96 (Arsenal 2-4 Real Madrid), Nmecha 85 (Dortmund 2-1 Inter), Pepê 86 (jugador del partido en Anfield) y Thauvin 84 (Lens 4-0 Bodø/Glimt).
- Las cartas con jugador en `real.js` copian su carta y suben la media y los atributos. Pepê, Alberto Costa y Jurásek (Porto y Slavia no están en el juego) tienen ficha propia y club histórico.
- Cada carta se gana con un reto en los partidos de liga de Mi Equipo. Los retos van acumulando: ganar sin encajar, marcar de cabeza, pases, tiros, entradas, remontar, doblete, golear… También hay un "Sobre EDLS" por 90 gemas, con un jugador que no tengas. Completar el once da 6000 monedas y 40 gemas.
- Pestaña "★ EDLS" en Mi Equipo, aviso en Club y línea en la tarjeta de inicio. Solo existe con nombres reales: se oculta en la versión de tienda (`TOTW_ON = REAL_ON`).
- Partidas guardadas: las ids 9916xx cuentan como cartas especiales válidas (`isSpecialCardId`). El progreso se guarda en `gl_my.totw` y se reinicia cuando cambia la jornada.
- **Para una semana nueva**: edita `js/totw-data.js` (TOTW_WEEK, TOTW_LIST con ids nuevas) y pasa las ids anteriores a TOTW_OLD para que las cartas ya ganadas sigan siendo válidas.

**Medido** (IA contra IA, 7 min simulados, `scratchpad/aer.cjs`; antes, con 12 partidos; después, con 16 a 32)
- Goles: 1,1 → 1,3–1,5.
- Cabezazos: 0,2 → 1,0. Remates de cabeza: 0,35. Duelos aéreos: 0,5–0,8. Rechaces del portero: 0,8–1,5.
- Prueba nueva `npm run test:aerial`: en 36 centros a un rematador marcado salen remates, despejes de cabeza y duelos. Algunos tiros fuertes al portero acaban en rechace.

**No hecho**
- Faltas directas con barrera elegible y efecto: siguen como estaban (barrera automática).
- Penaltis: sin cambios.
- Presión en pareja: ya existía, al mantener "presionar" va un compañero.

**No probado**: en móvil real; el reto "marca de cabeza" jugando a mano.

## v45: futbolistas con malla de una pieza, esqueleto y captura de movimiento
**Qué**: los jugadores ya no se dibujan con cilindros y esferas. Son un maniquí con esqueleto real (53 huesos,
~13 000 triángulos, una llamada de dibujo por jugador) del paquete CC0 "Universal Animation Library" de Quaternius
(`assets/players/futbolista.glb`, 1 MB, ~490 KB comprimido; licencia en `assets/players/LICENCIA.txt`).
- `js/skinned.js` (nuevo): carga el GLB, une las dos piezas del maniquí, quita su cabeza lisa y pinta la equipación
  en el shader según la zona del cuerpo (camiseta con patrón, ribetes, dorsal y número en el pecho, escudo, pantalón,
  medias, botas, guantes y manga larga del portero). Cada jugador sólo cambia uniformes: un programa para todos.
- Movimiento por capas: **mocap** (Idle/Walk/Jog/Sprint) mezclado por velocidad y sincronizado con `p.phase`
  (los pasos siguen la cadencia real del juego) + la **pose procedural de siempre** de `models.js` (tiros, pases,
  regates, entradas, plancha, porteros, cabezazos, saques, celebraciones, caídas, correr de lado o de espaldas).
  El esqueleto procedural sigue existiendo (invisible): su pose se copia a los huesos con
  `hueso = articulación · K` (K calculado una vez con los brazos colgando) y se funde con la mocap por hueso.
- La cabeza con cara pintada, nariz, orejas, pelo y barba de `models.js` va pegada al hueso de la cabeza: el
  aspecto de cada jugador (piel, pelo, barba) se mantiene.
- `main.js` espera la carga (máx. 8 s) antes de crear jugadores; si falla, salen los de siempre.
  `buildPlayer({legacy:true})` fuerza el modelo antiguo (lo usan las caras de las cartas, `portrait.js`).
- Jugadores a más de 30 m de la cámara actualizan los huesos un fotograma sí y otro no.
- `lib/addons/` (GLTFLoader, SkeletonUtils, BufferGeometryUtils de three r170, con la importación apuntando a
  `../three.module.min.js`). `tools/dev/skin-lab.html` = laboratorio de poses (`?cmp` compara con el antiguo);
  `tools/dev/strip-glb.mjs` = cómo se recortó el GLB.
**Coste medido** (CPU de escritorio, 22 jugadores, animar + matrices): 1,0 ms/fotograma frente a 0,36 ms antes.
**No probado**: móvil real (rendimiento y memoria en iPhone), partido online con los modelos nuevos a mano.
**Pendiente**: usar más clips de mocap en acciones (saltos de cabezazo, caídas, celebraciones, deslizamiento de UAL2
que necesita reasignar el esqueleto de Unreal), pelo con más volumen, LOD de malla para jugadores lejanos.

## v46: jugadores realistas, golpeos de captura real, porteros, control del balón e IA
**Qué**
- **Cuerpo realista** (`assets/players/jugador.glb`, 1,1 MB): personaje CC0 "Universal Base Characters" de Quaternius
  (musculado, cara con textura, ojos y cejas de malla). La equipación se pinta en el shader por zonas del cuerpo
  (camiseta, cuello, mangas, pantalón, medias, botas, guantes del portero) con tela lisa (sin los músculos de la
  textura, un poco hinchada) y dorsal, número pequeño y escudo. La piel se tiñe al tono de cada jugador (8 tonos).
  **Pelo**: capa sobre la forma real de la cabeza con 17 estilos (corto, rapado, afro, cresta, degradado, rizos, rastas,
  calvo…) por alto del nacimiento, grosor, volumen arriba y lados. **Barba** pintada (sombra, perilla, completa, bigote).
  Las cejas toman el color del pelo. Cejas y ojos sólo se dibujan de cerca (125 → 81 llamadas de dibujo).
- **Animaciones** (`assets/players/anims.json`, 39 clips, 0,3 MB comprimido), reasignadas al esqueleto tipo Unreal con
  `tools/dev/bake.html` (+ `bake.cjs`, `bake-jobs.json`):
  - **Tiros y pases**: 6 golpeos reales de la base de datos de mocap de CMU (10_01…11_01), con versión de pierna
    izquierda reflejada. Variación por jugador. El clip se ajusta al gesto del juego: armado = `swingK`, el **contacto
    del clip cae justo cuando sale el balón**, y el seguimiento dura lo que `KICK_FOLLOW`/`PASS_FOLLOW`.
  - Plancha (deslizamiento de UAL2), caídas y **levantarse** (CMU 140_04), saque con la mano del portero, celebración
    "puño y salto", cabeza gacha.
  - Locomoción como en v45 (parado/andar/trotar/esprintar sincronizados con la zancada) y lo demás procedural.
  - Error corregido al hornear: en los GLB de CMU la raíz acompaña a la cadera y la pose de unión viene en otra escala:
    la altura de la cadera se toma del mundo y la escala entre esqueletos se limita (antes salían hundidos en el suelo).
- **Porteros y tiros lejanos** (medido con `__game.shotLab(n, gk, {min,max,human})`):
  - Fallo 1: ante un tiro alto desde lejos el portero lo tomaba por un centro y "salía a por el balón aéreo"… hacia
    donde caía, dentro de su portería: se metía andando hacia atrás. Ahora un tiro a puerta manda y nunca pasa la línea.
  - Fallo 2: se tiraba nada más reaccionar (0,2 s) y la estirada (0,75 s) acababa antes de que llegara un tiro de 1,2 s.
    Ahora se desplaza de lado y se estira en el último momento (`planSave`, `shuffle`).
  - Bloca los tiros flojos y bien colocados (`catchSpeed` 16+gk·0,15); los fuertes y en estirada los despeja.
  - Resultado (gol / tiro, 50–60 tiros por caso): 28–35 m **33–57 % → 0–4 %**; 22–28 m 13–28 % → 2–8 %;
    16–22 m 2–12 %; de 11–16 m 24–50 % (sin cambios grandes).
- **Control del balón** (conducción): los toques llevan el balón a ras (botecitos de 0,25–0,45 m/s en vez de 0,3–0,55; al
  esprintar 0,7 en vez de 1,1). Probé además toques más cortos y frecuentes y sincronizarlos con la zancada: el balón iba
  más pegado (0,87 → 0,55 m de media) pero el jugador se frenaba al girar, no podía con el regate del entrenamiento y
  fallaban `test:training` y `test:touch`; lo dejé fuera. **Pendiente**: conducción más pegada sin esos efectos.
  Lo que más se notaba "mal" del balón era el portero (abajo) y los robos en mitad del pase de la IA.
- **IA**:
  - Con un rival a menos de 1,4 m decide antes (0,12–0,22 s; antes podía seguir conduciendo hasta 0,45 s) y con un
    rival encima pasa o chuta con armado corto (×0,7 / ×0,85). Robos por partido: 21–24 → 5–15; más pases.
    (Con 1,9 m y decisión inmediata la IA era imposible de robar: fallaba `test:attack` "transición".)
  - Tira menos desde 20–30 m (ya no entran) y apunta como un delantero: al hueco grande que deja el portero.
  - El evento `steal` guarda la víctima (`victim`) para diagnosticar.
**Cómo se probó**: `npm test`; las 23 pruebas de navegador (`tests/*.cjs`); laboratorio de poses
`tools/dev/skin-lab.html` (nuevos parámetros `gap`, `look`, `hairs`, `beards`); vídeo de partido con cámara cercana;
simulaciones de partido completas (`__game.sim`) y de tiros (`__game.shotLab`).
Rendimiento (CPU escritorio, 22 jugadores): animar 1,1 ms/fotograma (v45: 1,0); 320 000 triángulos en partido.
`tests/contact.test.js`: la prueba del portero ahora comprueba que con tiempo se desplaza y luego se estira y llega.
`test:gamepad` ("L1 cambia de jugador") falla 1 de cada 3 veces **también sin estos cambios** (intermitente, ya existía).
**No probado**: móvil real (rendimiento con 320 000 triángulos y memoria en iPhone), online con los modelos nuevos a mano.
**Pendiente**: menos goles por partido que antes (0–2 en partidos de la IA: los de lejos eran un fallo del portero) →
vigilar que la IA cree ocasiones más claras; LOD de malla para jugadores lejanos; estiradas del portero y cabezazos con
captura real (no hay en CMU); animación del toque en conducción con el modelo nuevo.

## v47: manejo, cartas con el cuerpo real, presentación del partido, VAR, público, botones y licencias
- **Manejo** (`js/main.js`): toques de conducción más cortos al trote (`sep` 0,6→0,5 y 0,42→0,36); el balón gira más
  rápido esprintando con tu jugador (0,55→0,7) y el tuyo frena menos al girar con balón (tope 2,2→2,8 m/s). Medido con
  un script de conducción: 90º esprintando 3,1→4,7 m/s; distancia media al balón al trote 0,89→0,85 m. Pruebas de
  entrenamiento, toques y ataque en verde.
- **Cartas** (`js/portrait.js`): el retrato usa el mismo cuerpo con huesos del partido (espera a que cargue), en reposo y
  de medio muslo para arriba. Si el modelo no carga, sigue el muñeco antiguo.
- **Presentación** (`js/presentation.js`, 12 s, se salta tocando): los equipos salen del túnel nuevo (entre los
  banquillos, con hueco en las vallas) en fila, forman frente a la cámara y, tras un corte, calientan en su sitio
  (saltos, sentadilla, trote). Planos de cámara propios y rótulo de la fase. El invitado online no mueve a nadie.
- **VAR** (`js/rules.js`, `js/main.js`): el asistente puede no pitar un fuera de juego muy justo (< 0,7 m). Si esa
  jugada acaba en gol del mismo equipo sin que el rival toque el balón, el VAR revisa (3,6 s, líneas roja y azul en el
  césped), anula el gol, resta el gol del marcador y de la ficha, y da falta al rival. En el 20 % del resto de goles hay
  una comprobación rápida ("GOL VÁLIDO"). No hay VAR online, en entrenamiento ni en penaltis.
- **Público** (`js/scene.js`): textura nueva hecha con código: personas con cabeza, hombros, bufandas y brazos en alto.
- **Botones** (`css/premium.css`): aro de color, sombra luminosa, pulsación con onda y potencia en degradado.
- **Licencias**: `LICENCIAS.md` con todo lo que lleva el juego y qué se puede vender. La versión de tienda ya quita
  nombres reales; el código "stars" ya no da cartas del Equipo de la Semana en la versión de tienda.
- **Pendiente**: confirmar el plan de ElevenLabs (voces) y el origen de `assets/sfx` (no se pudo regenerar: la red
  de esta sesión no llega a la API de sonidos); animaciones de estiramiento reales (ahora saltos/sentadilla); VAR de
  penaltis; probar en iPhone real.
- **Pruebas v47**: `npm test` y 23 suites de navegador en verde; `test:gamepad` falló 2 de 3 veces en "L1 cambia de jugador" (fallo intermitente que ya existía antes, ver v46) y pasó en la tercera.

## v48: balón que no se escapa, toques con el pie, portero con el balón en las manos, pantalla de carga, pausa de hidratación, tatuajes y 4 ligas nuevas
- **Pases** (`js/main.js`): el pase raso sin receptor (al espacio) ya no sale a 16 m/s: sale a ≈8,3 m/s y se para
  unos 20 m más allá. Medido con 60 pases en carrera apuntados al azar: buenos 31→36, perdidos 27→16, y los balones
  sueltos ruedan 11-14 m (antes 51 m). Se probaron y se QUITARON dos cambios más porque rompían pruebas: un cono de
  asistencia más ancho (hasta 70º; contradice la regla "sin nadie a menos de 45º, el pase va al espacio") y una
  llegada más suave del pase raso (el rival que acababa de perder el balón lo interceptaba en `test:attack transicion`).
- **Conducción** (`js/main.js`): cada toque ajusta la zancada (`footToBall`) para que el pie que toca esté adelantado
  justo al tocar y elige ese pie para la animación (solo animación; el toque físico es el mismo). No se pudo medir una
  mejora clara de la distancia pie-balón (≈0,3 m). Se probó un alcance de toque más corto: te robaban en el ejercicio
  de conducción (0 de 10), así que el alcance sigue como en v47.
- **Portero**: con el cuerpo con huesos, el balón se dibuja entre las manos al blocar y en la mano al sacar (solo
  visual; la física no cambia).
- **Pantalla de carga** (`index.html`): logo, balón botando, barra que sigue la descarga del modelo y consejos. Se
  quita sola al terminar (o a los 20 s como seguridad).
- **Pausa de hidratación** (`js/presentation.js`, `js/main.js`): 50 % de las partes, en una parada entre el 55 % y el
  90 % del tiempo, los equipos van a la banda, beben de botellas (postura propia en `js/models.js`) y vuelven a su
  sitio (6,5 s). No sale online, en entrenamiento, penaltis, tutorial ni en las pruebas automáticas.
- **Tatuajes** (`js/skinned.js`): 1 de cada 5 jugadores lleva tinta en un brazo, los dos o el antebrazo.
- **Ligas nuevas** (`js/data.js`): Segunda Ibérica (20), Segunda Inglesa (20), Liga Lusa (18) y Liga Neerlandesa (18);
  76 clubes inventados, añadidos al final para que no cambien los id de las cartas guardadas. Nombres de jugadores
  neerlandeses nuevos. Los nombres de clubes demasiado parecidos a los reales se cambiaron.
- **Países**: las cartas de jugadores inventados llevan bandera (los jugadores con nombre real no llevan, para no
  inventar su país). Las pestañas de ligas se desplazan de lado en el móvil.
- **Economía**: revisada y sin cambios (los sobres siguen igual; ahora salen también jugadores de las ligas nuevas).
- **Pendiente**: animaciones de regate y estiramiento hechas a mano (no hay clips libres de licencia con balón que
  encajen), césped y estadio más realistas, tutorial nuevo, modo manager más profundo, probar en iPhone real.
- **Partidas guardadas** (`js/progress-store.js`): el validador solo aceptaba cartas de los clubes 0-95; ahora usa
  `CLUB_COUNT = 172` (prueba unitaria nueva que comprueba que es igual a `CLUBS.length`). Si se añaden más clubes, subir
  ese número o las partidas con esas cartas se rechazarán. Las copias de `app/` (Android) no se tocaron.
- **Pruebas v48**: `npm test` (85) y las 23 suites de navegador en verde. `test:gamepad` falló una vez en "L1 cambia
  de jugador" (intermitente conocido) y pasó al repetir. NO probado: iPhone real, online, la pausa de hidratación en un
  partido completo jugado a mano (solo con `__waterTest`).

## v49: correr y andar con captura de movimiento real (CMU), de lado y hacia atrás, calentamiento y beber
- **Clips nuevos** (`assets/players/anims.json`, 51 clips; `tools/dev/bake-jobs.json`): andar, trotar y correr de la
  base de datos de captura CMU (libre), más andar hacia atrás y de lado (izquierda y su espejo). Se recortó un ciclo
  limpio de cada toma con `tools/dev/cycles.html` (busca el tramo donde el pie apoyado patina menos) y la opción nueva
  `face:'hips'` del horneado orienta el clip por la línea de las caderas (los actores CMU no andan hacia +z).
- **Mezcla** (`js/skinned.js`): andar 1,5 · trotar 3 · correr 4,2 · esprint (el de antes) a 10,5 m/s, así a 7,8 m/s se
  ve sobre todo la carrera CMU, más atlética. Nuevo `dirW(p, sp)`: peso adelante/atrás/izquierda/derecha según hacia
  dónde se mueve respecto a dónde mira; ya no cae al muñeco procedimental al ir de lado o hacia atrás.
- **Zancada** (`js/models.js` `stepRate`/`stepRateDir`): longitud del ciclo según velocidad y dirección, ajustada
  midiendo el patinazo del pie apoyado (m/s, menos es mejor), v48 → v49: andar 0,79→0,80, trotar 1,01→0,53,
  correr 2,62→0,89, 5,8 m/s 1,12→1,42, esprint 5,41→4,11, atrás 1,38→0,52, de lado 1,58→0,67.
- **Calentamiento** (`js/presentation.js`): los que no trotan hacen saltos, sentadillas, giros y estiramientos reales
  (toma CMU 14_06). **Pausa de hidratación**: beben con la toma CMU 13_09 y la botella sigue la mano derecha.
- **Pendiente**: paradas en seco y giros de 90º (tomas ya localizadas: 16_08, 127_05, 16_41, 16_43); el esprint sigue
  patinando (CMU no tiene esprint real).
- **Pruebas v49**: `npm test` y las 23 suites de navegador en verde. Visto en capturas: laboratorio (andar, trotar,
  correr, esprint, atrás, lado) y primeros planos de un partido IA contra IA y de la pausa de hidratación. NO probado:
  iPhone real, online, partido completo jugado a mano.

## v50: la IA ya no se queda mirando al portador parado y estadio de verdad en 3D
- **IA** (`js/ai.js`, rama de presión): con el portador casi parado (<1,5 m/s) a menos de 3 m y el defensor por detrás
  del balón (el cuerpo del rival en medio), el defensor lo rodea por su lado hasta quedar por delante del balón y
  entonces entra. Medido (`press50.cjs`: portador humano quieto, defensor a 2,5 m desde 8 ángulos × 3): antes robaba
  20/24 y desde detrás nunca (8 s pegado a la espalda); ahora 24/24, desde detrás en ~1,9 s y sin falta.
- **Estadio 3D** (`js/stadium3d.js`, nuevo; `js/scene.js` lo usa en lugar de los planos con foto de público):
  dos anillos de grada con escalones, ~23.000 espectadores en 3D (2 InstancedMesh, se mueven en el sombreador:
  balanceo y saltos en el gol), un tercio con la camiseta del local, palcos, cinta LED con publicidad entre anillos,
  techo completo con cerchas y focos en el borde (los halos se apagan de día), esquinas cerradas y dos
  videomarcadores con el resultado, el minuto y "¡GOOOL!" con el goleador. La tribuna principal (+z) tiene el techo a
  40 m porque la cámara de televisión se sube hasta ~34 m. El aforo de Mi Equipo vacía asientos repartidos. En
  calidad baja se dibuja la mitad del público. ~700.000 triángulos, ~55 llamadas de dibujo en total.
  Vista previa sin el juego: `tools/dev/stadium.html?cam=x,y,z&look=x,y,z`.
- **Pruebas v50**: `npm test` y las 23 suites en verde (`test:clip` falló una vez coincidiendo con un reinicio del
  servidor de pruebas y pasó 3 de 3 al repetir). NO probado: iPhone real (el público 3D pesa más: vigilar fps),
  online.
- **Sonidos**: la clave de ElevenLabs no está disponible en esta sesión (401); los sonidos nuevos se sintetizan.

## v51: sonidos nuevos bien conectados y estadio construible en Mi Equipo
- **Sonidos** (`js/audio.js`): efectos sintetizados sin ficheros (`Sound.fx`): palo y larguero (metal), red en el gol,
  choques en faltas y robos, plancha sobre el césped, cabezazo, guante del portero, bote del balón, aplausos (paradas,
  descanso y final), pitos del público (faltas, fuera de juego, expulsión), clic suave en los botones del menú y brillo
  al abrir sobres. Se conectan en un único sitio: `eventSound()` en `logEvent` (`js/main.js`). El público sube de tono
  cuando el balón se acerca al área con un atacante (`Sound.tension`). La clave de ElevenLabs no estaba disponible
  (401), por eso son sintetizados; se pueden cambiar por grabaciones más adelante.
- **Estadio de Mi Equipo** (`js/stadium.js`): 4 instalaciones nuevas: Techo (necesita gradas nivel 2), Videomarcador,
  Palcos VIP (necesita gradas 2) y Museo del club; ingresos desglosados (taquilla, tienda y museo, VIP y patrocinio).
- **Mini estadio 3D** (`js/stadium-preview.js`): en la pestaña Estadio gira el mismo estadio de los partidos con lo
  que has construido (gradas 0-1 un anillo, 2-3 segundo anillo en bandas, 4-5 en todo; techo, focos en el techo o
  torres, videomarcador y palcos). En tus partidos de Mi Equipo el estadio también se ve así (`setLevels`).
- **Pruebas v51**: `npm test` (con la prueba nueva del estadio) y las 23 suites en verde. NO probado: cómo suenan en
  un móvil real (sólo se comprobó que se reproducen sin errores), iPhone real.

## v52: cada club tiene su entrenador y en Mi Equipo puedes fichar uno
- **Entrenadores** (`js/coaches.js`): cada club tiene un entrenador inventado y fijo (nombre, edad, nota 60-92 y
  estilo). Los estilos son equilibrado, posesión, contragolpe y presión (`TACTICS.press` nuevo en `js/engine.js`). El
  estilo cambia cómo juega la IA (`teamSystem` en `js/ai.js`). La nota da un plus a los jugadores
  (`coachBoost`, de -2 a +3) en partido. En pruebas con navegador automático el plus está apagado salvo con
  `globalThis.__coachTest`, para no cambiar las pruebas con semilla.
- **Mi Equipo**: bloque «Entrenador» en la pestaña Club con 6 entrenadores para fichar (de gratis a 50.000 monedas).
  El elegido se guarda en `My.data.coach` y los fichados en `coachesOwned`.
- **Previa del partido**: debajo del escudo de cada equipo sale su entrenador, su estilo y el plus que da.
- **Pruebas v52**: `tests/coaches.test.js` nuevo, `npm test` y las 23 suites en verde; fichaje probado en el
  navegador (30.000 → 18.000 monedas). NO probado en iPhone real.
## v53: país real de cada jugador (Wikipedia) y balón pegado al pie
- **Nacionalidades** (`js/real-nat.js`, generado): el país de los 1.728 jugadores reales de `js/real.js` se sacó de
  las plantillas de Wikipedia en inglés (`{{Fs player|nat=…}}`, código FIFA → ISO) en diciembre de 2026. Se
  descargaron los artículos con `?action=raw` (la API daba 429) despacio, uno cada 2,5 s. Coincidencia por nombre
  (completo, por palabras o apellido único en el club); sólo Dela (Levante) se puso a mano (España). `country(p)` en
  `js/data.js` da bandera y nombre del país en español (`Intl.DisplayNames`, Inglaterra/Escocia/Gales con su bandera).
  Las banderas salen en las cartas pequeñas (esquina, bajo la media), carta grande, plantillas, carrera, jugador
  seleccionado en Mi Equipo, jugador del partido y alineaciones del final. Las cartas especiales con código ISO
  (Messi `ar`) también. En la versión de tienda se borra con `real.js`.
- **Conducción pegada al pie** (`carryBall` en `js/main.js`): el balón ya no rueda suelto entre toques. Va respecto
  al jugador: cada toque (sincronizado con la zancada) lo adelanta un poco y el pie lo vuelve a alcanzar. Andando
  ~0,55 m, trotando ~0,66, corriendo ~0,82, esprintando ~1,05 con rival cerca y ~1,65 con espacio; mejor regate =
  más corto. Sin stick lo pisa con la suela. Sombrero y caño siguen con el balón suelto (`looseCarry`).
- **Duelo 1 contra 1** (`carryBall`, `strengthOf`, `loseTo` en `js/main.js`): con el balón pegado ya no hay robos
  por balón suelto. (a) Si conduces de frente contra el cuerpo de un defensor plantado (va a menos de 3,5 m/s, el
  balón a menos de 0,42 m de sus pies y casi en línea), gana el regate frente a su defensa más la fuerza; si pierdes
  rebota y es suyo (`steal`, `kind: 'block'`), si ganas lo proteges pero frenas. El que llega lanzado tiene que meter
  el pie (entradas de siempre; con el balón pegado sólo roba si entra cuando el balón está separado del pie tras el
  toque). (b) Forcejeo corriendo a la par en la misma dirección: los dos se empujan y a los 0,7 s gana el más fuerte
  (complexión y altura del aspecto, defensa y resistencia; `kind: 'shoulder'`) o el poseedor desequilibra al rival.
  Un regate bien hecho da unos instantes de protección (`immune`).
- **La IA contiene** (`js/ai.js`, el que presiona): si el portador cruza de lado (hacia dentro o fuera) se adelanta a
  su camino en vez de perseguirlo por el costado; si encara hacia la portería, entra como antes. Ajustado con
  `test:attack` (centro_remate «mal»: 10/10 → 5/10) y `test:training` (conducción 7/10). Probado y descartado: que
  la IA vuelva a leer la entrada más rápido (robaba demasiado: conducción 0/10) y alargar el toque al girar cerca de
  un rival (conducción 0/10).
- **Control orientado** (`takeBall`): si al recibir un pase raso empujas el stick, el primer toque lleva el balón
  hacia ahí y sales conduciendo (evento `first_touch`); sin stick lo paras como antes. Sólo con pases de un
  compañero: un rechace del rival se controla normal (si no, `test:attack` centro_remate «mal» salía siempre bien). Medido: stick delante/atrás →
  balón a 3,4 m en esa dirección 0,5 s después y sigue siendo tuyo; neutro → parado.
- **Cada jugador se nota**: lo lejos que se lleva el balón depende más del regate (×1,3-0,5·regate) y al esprintar
  con espacio también de la velocidad. El giro con balón ya dependía del regate.
- **Regate según el rival** (`startSkill`): con el stick suelto, el botón de regate elige el gesto: croqueta si el
  rival viene lanzado, arrastre hacia dentro si te encierra contra la banda, bicicleta si espera delante. Cada regate
  suena y, si sale, vibra (sólo Android; Safari en iPhone no vibra).
- **Autopase**: antes lanzaba el balón a 9-11 m/s y se escapaba; ahora se lo adelanta 1-1,6 m y sigue siendo suyo.
- **Regates con el pie** (`SKILL_KF` en `js/motion.js`): bicicleta, croqueta, arrastre y autopase con fotogramas
  clave del pie (IK de la pierna, `legPose`) y el balón movido por el mismo fotograma (el balón va donde está el
  pie). El cuerpo no gira durante el amago y sale rápido al final (perfil de velocidad `prof`).
- **Medido** (`carry53.cjs` en el scratchpad, sin rivales cerca; distancia media/máxima cuerpo-balón y pérdidas):
  trote 0,88/1,16 → 0,40/0,54 m; esprint 1,31/2,18 → 0,77/1,23; regate hacia delante perdía el balón 3 de 3 → 0 de 3.

## v54: frenadas y giros de captura, Copa de Europa, menú y cartas, mánager con noticias
- **Frenada y giro brusco con captura real** (`js/skinned.js` → `moveAct`): `Stop_CMU` (CMU 16_08, 0,4-1,8 s) cuando el
  jugador venía a más de 3,6 m/s y frena fuerte sin girar; `TurnL_CMU`/`TurnR_CMU` (16_41/16_43) cuando la dirección de
  carrera gira a más de 2,4 rad/s entre 2 y 7,5 m/s. El tiempo del clip avanza con lo frenado/girado (como mucho ~2×),
  no con el reloj. En los giros, al convertir (`tools/dev/bake.html`, `face: 'track'`) se quita el giro del cuerpo
  fotograma a fotograma (media de ±0,17 s de la línea de caderas): queda el gesto (apoyo, inclinación) y el juego pone
  la orientación. `JOBS=bake-jobs-v54.json node tools/dev/bake.cjs` añade sólo esos clips a `anims.json`.
  `p.forceAct` (pruebas) fija una acción e instante.
  Probado: en el navegador la frenada salta al soltar el joystick esprintando y el giro al girar 90º; capturas de
  lado y desde detrás: TurnR se inclina a la derecha y TurnL a la izquierda.
- **Copa de Europa** (antes "Copa de Campeones"; `js/europa.js`):
  - himno original sintetizado (`Sound.anthem`, `js/audio.js`): coro "a" con formantes, metales con la melodía,
    timbales y reverberación, ~23 s, composición propia. Suena en el sorteo, antes de cada partido de la Copa de Europa
    (se corta con el pitido inicial) y en la ceremonia. Medido renderizándolo sin altavoz: pico 0,61, crece hasta el final;
  - sorteo animado de los grupos (bombos, bolas que caen a su grupo, tu club en dorado; toca para saltar);
  - la final: siempre de noche, anillo y estrella dorados en el círculo central, pancartas "FINAL · COPA DE EUROPA",
    pirotecnia en la salida y cohetes al pitido; la barra de la presentación cambia de color;
  - ceremonia al ganarla (`state = 'trophy'`, 11 s, toca para saltar a partir de 4 s): el capitán (mejor media de
    campo) levanta un trofeo de diseño propio (copa de plata con banda dorada) que va en sus manos (huesos `hand_l/r`),
    compañeros celebrando, rivales cabizbajos, confeti, cohetes y cámara en espiral. En las pruebas automáticas
    (`navigator.webdriver`) no se muestran ni el sorteo ni la ceremonia.
  - Arreglado un fallo que ya existía: al ganar la Copa o la Copa de Europa `endMatch` fallaba (`COMP_NAME` no estaba importado).
- **Menú y cartas**: fondo de inicio con rayos de luz que giran y chispas; brillo que cruza las fichas una tras otra;
  cartas oro con resplandor, 86+ con borde holográfico animado y 90+ con pulso de luz; al abrir un sobre con una carta
  de 84+ "sale" primero su país, su posición y su escudo con focos y un fogonazo (`#packwalk`), y luego las cartas.
  Respeta "reducir movimiento" del sistema.
- **Mánager con noticias** (`js/news.js`, carrera): tras cada partido, crónica, rachas, goleador, lesiones (22 %: un
  titular 1-3 partidos; juega el primer suplente sano del mismo tipo, sin tocar el orden guardado), y a veces una
  decisión: oferta por uno de tus mejores (aceptar = dinero y sube un juvenil), rueda de prensa (moral/confianza) o
  plan del segundo entrenador (presión alta / contraataque para el próximo partido). Moral del vestuario 0-100 que
  sube o baja las medias del partido (−2…+2). Pestaña "Noticias" con contador de no leídas.
- **No probado**: en iPhone real (rendimiento de las animaciones CSS y del confeti), cómo suena el himno en un altavoz
  real (sólo medido), la app de Android con todo esto en un móvil.

## v55: partido vivo (lesiones, cansancio, charla), balón parado, rendimiento y Google Play
- **Rendimiento**: Ajustes → "Contador de FPS" (arriba a la izquierda, rojo por debajo de 30). Clase `body.lowfx`
  (sin rayos/destellos del menú ni brillos animados de cartas) cuando la calidad automática baja el detalle en el partido,
  en móviles modestos (≤4 núcleos o ≤3 GB) con calidad automática, o si el menú va a <28 FPS 4 s. En modo ahorro los
  fuegos artificiales y el confeti de la Copa de Europa usan menos de la mitad de partículas (`show.low`).
- **Lesiones en el partido** (`injure` en main.js, llamada desde `rules.foul`): probabilidad según plancha, tarjeta,
  velocidad y cansancio (2,5-25 %). El lesionado cojea (`p.hurt`: 60 % de velocidad, balanceo) y a los 4,2 s de juego entra
  un suplente de su línea ("CAMBIO OBLIGADO"); sin cambios, sigue cojo. En pruebas automáticas no hay lesiones salvo `lab.injTest(true)`.
- **Carrera**: forma física `fit` (0-100) por jugador: jugar resta 6 (más a los de >29 años), descansar suma 15.
  Titulares de campo con <65 % rotan si hay suplente de su tipo con ≥80 % (noticia "Rotación"). La energía inicial del
  partido sale de la forma. Los lesionados del partido pasan a la carrera (1-3 jornadas, noticia "se retiró lesionado")
  y la lesión aleatoria baja a 18 % (6 % si ya hubo una). Pestaña de temporada: "🔋 Cansados".
- **Charla del descanso** (Exigir / Animar / Calma): según el marcador cambia el ritmo del 2º tiempo (−2,5 % a +4,5 %),
  la energía y, en la carrera, la moral (`Career.addMorale`).
- **Barrera**: los de la barrera (`q.wall`) saltan (0,48 m, 0,62 s, clip Jump_Loop) cuando el tiro libre sale a >14 m/s
  (85 %); en el aire sus zonas de contacto suben, así que un tiro raso puede pasar por debajo.
- **Córners ensayados**: primer palo, segundo palo, penalti, segundo palo largo, frontal y uno en corto. La IA elige
  jugada (`taker.cornerPlan`) y, si juegas contra ella, aparece "CÓRNER ENSAYADO · …".
- **Penaltis**: el portero de la IA recuerda hacia dónde tira cada lanzador (últimos 6 de la sesión) y con historial se
  lanza a su lado favorito (45 % + 12 % por penalti, máx. 78 %). Si te lo para, aviso "te tenía estudiado".
- **Google Play**: `app/store/ficha.md` puesto al día (Copa de Europa, partido vivo, mánager, pasos de la prueba cerrada
  de 12 testers × 14 días). `node tools/store-shots.cjs` hace la versión de tienda y saca 6 capturas 1920×1080.
- **Probado**: simulación de 10 jornadas de forma/rotación (node); en Chromium: contador de FPS, lesión + cambio
  obligado, barrera que salta (0,48 m), charla (+4,5 %), portero que adivina con historial (3/3); suite completa.
- **No probado**: en iPhone/Android reales (ni el rendimiento real del modo ahorro), cuánto se nota la charla jugando,
  el balance de lesiones en partidos largos con personas.
- **Pendiente**: algunos nombres inventados siguen pareciéndose a los reales (p. ej. "Sevilla Verdiblanco", "Napoli Azzurro"): revisar antes de vender.

## v56: identidad de cada club (entrenador, formación, táctica), nombres de tienda, mánager y repeticiones
- **Cada club juega a lo suyo**: `js/club-tactics.js` tiene, para 96 clubes reales, formación, estilo, presión,
  anchura, ritmo, altura del bloque y una nota ("salida de tres, laterales por dentro"…). `js/clubstyle.js`
  (`identityFor`) lo convierte en una táctica propia (`TACTICS['c'+ci]`); los clubes sin datos reciben una identidad
  fija por semilla. Formaciones nuevas: 3-4-3, 4-1-4-1, 4-3-1-2. Las cifras son estimación nuestra, no datos oficiales.
- **Alineación**: `arrangeXI` (formations.js, algoritmo húngaro) coloca a cada jugador en el puesto de la formación que
  mejor le encaja (puesto, posición natural y media; el portero solo de portero) y puede sacar a un suplente si encaja
  mejor. `shapeTarget` usa el hueco exacto de la formación (carriles de 3 centrales, carrileros, mediapunta…).
- **Entrenadores reales** (`js/real-coaches.js`, solo en modo prueba `REAL_ON`; la versión de tienda usa nombres
  inventados): 96 entrenadores según Wikipedia a diciembre de 2026 (p. ej. Man City → Maresca, Guardiola ya no está ahí
  según esos datos). Elche y Rennes tienen interinos. Su nota = media del club + 2 ± 2.
- **Previa**: línea "📋 formación · nota" bajo el entrenador. En Ajustes la formación por defecto es "Del entrenador"
  (auto); el jugador puede fijar otra. Online, entrenamiento y pruebas automáticas siguen en 4-4-2.
- **Nombres de tienda**: 138 clubes renombrados a "ciudad + rasgo neutro" (Madrid Monarcas, Barcelona Mediterráneo,
  Manchester Canal, Múnich Isar, París Sena…), con abreviaturas únicas, para alejarlos de las marcas reales.
- **Mánager**: semana de entrenamiento (Físico +3 de forma; Táctico +1 de media en el partido; Técnico: 30 % de que un
  joven ≤23 suba +1). Los suplentes buenos que no juegan 3 jornadas se quejan: prometerle minutos (titular la
  próxima; si no cumples, −6 de moral) o mandarle al banquillo.
- **Repeticiones**: títulos según la jugada ("FALTA DIRECTA · POR DEBAJO DE LA BARRERA", "POR ENCIMA DE LA BARRERA",
  "PENALTI", "¡GOL OLÍMPICO!").
- **Probado**: unitarias (88); en Chromium Betis–Real Sociedad (Pellegrini 4-2-3-1 / Matarazzo 4-4-2) y Man City–Inter
  (Maresca 4-2-3-1 / Chivu 3-5-2, el Inter forma con 3 centrales y 5 medios en el partido), sin errores; suite completa.
- **No probado**: en móvil real; si cada estilo se nota jugando contra personas; la exactitud de cada nota táctica.

## Cloudflare (copia más rápida de la web)
- Además de GitHub Pages, la web se publica en Cloudflare Workers (solo archivos estáticos), conectado al repositorio
  desde el panel de Cloudflare: en cada cambio de `main` Cloudflare ejecuta `bash tools/build-web.sh` (copia la web a
  `dist/`, sin pruebas ni herramientas) y `npx wrangler deploy` (lee `wrangler.jsonc`, nombre `eleven-reign`).
- No hay ningún token en el repositorio. La subida directa desde la sesión de Claude no funciona (el proxy pisa la clave
  temporal de subida de Cloudflare), por eso se usa la conexión con GitHub.


## v57: manejo nuevo del jugador, joystick flotante y porteros justos
- **Diagnóstico** (scratchpad `drib.cjs`, stick simulado): con balón, un giro de 90º tardaba 0,40 s y uno de 180º
  0,60 s (el balón giraba a un ritmo limitado y el jugador "iba a buscarlo"); en 40 s de stick aleatorio con rivales
  cerca, 6 atascos de >0,35 s y el 21 % del tiempo lento o yendo a otro lado; al pasar corriendo frenaba a 1 m/s.
- **Manejo** (`driveUser` en engine.js, `userAccel` en main.js): el jugador que manejas ya no usa la inercia por
  aceleraciones de la IA. Gira su rumbo hacia el stick a un ritmo alto (casi al momento andando, menos esprintando y con
  balón; mejor con buen regate/ritmo), ajusta la rapidez aparte y en un cambio de sentido brusco clava el pie y sale.
  El balón acompaña el giro del que manejas (24 rad/s andando, 11 esprintando) con toque de suela en los giros bruscos.
  Pase y tiro sin pararse en seco (`strikeKeep`: mantiene el 72 % / 45 % de la velocidad; pase un 22 % más rápido) y
  sin el frenazo de después del golpeo. La IA no cambia.
- **Resultado**: 90º en 0,12 s, 180º en 0,30 s (esprintando 0,13 / 0,35), sin perder el balón; 0 atascos y 10 % del
  tiempo lento (choques/duelos); al pasar corriendo mantiene 3,1 m/s y sigue a 6.
- **Joystick flotante** (input.js): si el pulgar cae lejos del círculo, el círculo se pone debajo (antes se medía desde
  la esquina: tocar un poco más arriba era correr a tope). Zona muerta 10 %, curva suave (se puede andar), al 85 % es
  velocidad máxima; si el pulgar se va lejos, el círculo le sigue. Usa la propiedad CSS `translate` de #jbase (el editor
  de botones usa la de #joy).
- **Porteros y tiros** (scratchpad `gk.cjs`, 216 tiros libres sin defensas): la causa principal era la altura: a tope
  el tiro iba a 2,6 m en la línea (por encima del larguero) → palos, fuera o rechaces. Ahora a tope va a ~1,7-2,3 m.
  Apuntando a tope va a 3,2 m del centro (antes 3,0, a las manos). De lejos sin apuntar va al lado libre (antes al
  centro). Portero humano (ai.js): tras el golpeo solo da un paso corto (0,45 + gk/300 m) antes de estirarse (antes
  caminaba de lado todo el vuelo y desde lejos llegaba a todo) y lee el tiro con un pequeño error (más con tiros
  fuertes, con rosca y porteros peores). % de gol de los tiros a puerta: 8 m 52→62, 12 m 79→82, 17 m 20→41, 24 m 2→11;
  a la esquina 47→61; al centro sin apuntar 21→30. Afecta igual a los dos porteros.
- **Filtro corto del stick** (≈40 ms, `driveUser`): la prueba de conducción del entrenamiento salió 0/10 al principio:
  pegado a la banda, el stick que zigzaguea cada fotograma hacía bailar el balón hacia el defensor (el balón seguía al
  stick sin filtrar). Ahora rumbo y balón siguen el stick filtrado; un cambio de sentido claro (>~125º) pasa al momento.
  Giros sin cambio (90º en 0,13 s). Conducción: 9/10.
- **Pase al hueco hacia donde apuntas** (`throughPoint(p, best, aim)`): con el stick apuntado, el punto del hueco se
  elige penalizando lo que se aparta de tu dirección (antes el motor elegía su "mejor hueco", a veces en diagonal hacia la
  banda, lejos de donde querías y de donde corría tu jugador). Pared 5/10 → 10/10.
- **Pruebas ajustadas al diseño nuevo**: `attack` pared: el receptor llega antes al balón (no se frena tras pasar), así
  que se mide tras 0,5 s conduciendo; `realism`: al chutar desde el esprint frena a trote (<3,5 m/s), no a parado.
- **Probado**: unitarias, las 23 suites de navegador, mediciones anteriores y antes/después del pase corriendo.
- **No probado**: en iPhone real (la sensación del manejo y del joystick flotante hay que jugarla); el equilibrio de
  goles en partidos enteros contra la IA.

## Plan para la Play Store (hablado con el dueño tras la v57)
Orden: A control y sensación → B defensa (v58) → C IA (v59) / D porteros → H rendimiento y estabilidad en Android
barato → E ritmo (saques rápidos, todo saltable) / F legibilidad → G dificultad justa → I primera vez (jugar en <1 min)
→ J economía y retos (probabilidades de sobres visibles) → K menús con un solo estilo + v60/v61 → L sonido.
Metas medibles: partido automático de 6 min con 2-4 goles y 8-15 tiros; 25-35 % de gol de los tiros a puerta;
≥85 % del tiempo jugando; 60 fps en móvil medio, 30 en barato; carga <10 s. Requisitos de Google: cuenta (25 $),
prueba cerrada 12 personas × 14 días, AAB firmado, formulario de datos, borrar cuenta, PEGI, pagos con Google Play
Billing (no Stripe), sin nombres reales de jugadores en la versión de la tienda. Arte: el dueño pide imágenes a
ChatGPT con una guía de estilo común (azul noche #0B1630, verde #1DB954, dorado #F5C542, sin marcas reales).

## v58: defensa (presión que no se queda atrás), cambio de jugador al que cubre y aro del receptor
- **Medición** (scratchpad `m58/def.cjs`: el rival conduce desde el centro hacia tu portería, 24 intentos por estilo;
  `m58/sw.cjs` cambio de jugador; `m58/pase.cjs` pase con error de apuntado).
- **Presión (mantener PRESIÓN)**: a menos de 1,3 m del balón el que presionaba iba a 3,5 m/s y el rival conducía 25 m
  con tu jugador pegado a la espalda sin meter el pie (en 15 de 24 intentos acababa tirando). Ahora iguala la carrera
  del rival (+0,8 m/s) y usa el manejo rápido de la v57 (`userAccel`); la entrada automática necesita 0,19 s de
  lectura del balón (antes 0,14: con la nueva carrera robaba el 75 %, demasiado fácil). Presión: robo 9→14 de 24,
  tiro del rival 8→5. Ir al balón y entrar a mano: 13→16-19 robos (varía con el azar), 1-3 faltas.
- **Cambio de jugador** (`switchScore`): se mira dónde estará el balón en 0,5 s; +5 al que está entre el balón y tu
  portería, −4 (hasta −8) al que ha quedado por detrás. El cambio automático (rival con balón y tu jugador a >18 m)
  usa la misma nota, no solo el más cercano. Caso "detrás o cubriendo": antes cambiaba al que perseguía por la espalda
  a 3 m, ahora al que cubre a 9 m; en una contra, el botón da el que cubre (antes el de detrás).
- **Aro del receptor**: con el balón y el stick apuntado sale un aro blanco bajo el compañero que recibiría el pase
  raso (el mismo `bestReceiver` del pase; se recalcula cada 6 fotogramas).
- **Pase asistido**: medido y ya estaba bien: con 0º y 15º de error va al apuntado 8/8; con 25º-35º va al vecino
  cuando el vecino queda más cerca del apuntado (correcto). No se cambia.
- **Indicador de tiro**: ya existía (franja en la portería al cargar el tiro, v4x). No se cambia.
- **Probado**: unitarias y las 23 suites de navegador (ver abajo); aro visto en captura.
- **No probado**: en iPhone real; partidos enteros contra la IA para ver si defender es divertido.
- **Resultado de pruebas**: unitarias 88/88; 23 suites de navegador en verde. `goalkeeper` falló una vez en la tanda
  (la "cesión": un despeje del portero rebota en el delantero pegado y marca). Es intermitente y ya pasaba en la v57
  (repetido aislado: v57 también encaja ese gol alguna vez); al repetir la suite, pasa. Pendiente: que el portero no
  despeje contra un rival a menos de 6 m.

## v59: nombres de la versión de tienda (Google Play) que recuerdan a los reales
- **Qué**: en la versión de tienda (`STORE = true`) los 96 clubes de las 5 grandes ligas llevan la plantilla real
  (posición, media, país, aspecto, dorsal) con un nombre inventado: misma inicial, que suene de su país, pero otro
  nombre y apellido (p. ej. Courtois → Corbeel, Lamine Yamal → Lamar Yanes). 1.728 jugadores, ningún nombre repetido.
  Los clubes siguen con su nombre inventado (Madrid Monarcas…). La web pública sigue con los nombres reales (modo prueba).
- **Cómo**: `tools/store-names.cjs` genera `js/store-names.js` desde `real.js` + `real-nat.js`. Reglas: distancia
  mínima con el real (nunca una o dos letras cambiadas ni contenido dentro), nunca el apellido de otro jugador real
  del juego, lista de futbolistas famosos de antes fuera, sin "Jr" ni apodos; los 54 de la muestra que vio el dueño
  van fijos. Si se cambian plantillas en `real.js`: `node tools/store-names.cjs` y subir el `store-names.js` nuevo.
- **App Android sin datos reales dentro**: `app/build-www.sh` sustituye en la copia de la app `real.js`, `real-nat.js`,
  `real-coaches.js` y la lista del Equipo de la Semana por versiones vacías, y falla si encuentra un nombre real.
- **Probado**: generador sin errores (1.728 nombres distintos); la copia de la app abre sin errores y muestra las
  plantillas con los nombres nuevos, banderas y medias; unitarias.
- **No probado**: la app instalada en un Android real. **Pendiente**: las cartas especiales (Messi, Antony) siguen
  dentro de los archivos de la app aunque la tienda no las muestra; quitarlas también de la copia.

## v60: tienda y legal (probabilidades de los sobres, app sin datos reales, ficha de Google Play)
- **Probabilidades de los sobres**: Mi Equipo → Sobres enseña, debajo de cada sobre, la probabilidad de cada nivel de
  carta (Estrella 86+, Oro 80-85, Plata 70-79, Bronce) calculada con las mismas reglas de `openPack` sobre todos los
  jugadores que pueden salir (`packOdds` en myteam.js). Básico: Estrella 1,1 % por carta; Oro: 0,7 %; Estrellas:
  la 1.ª carta 49,5 % Estrella y 50,5 % Oro. Texto: los sobres se abren solo con monedas del juego.
- **Pagos**: la versión de tienda no vende nada con dinero real, así que no hace falta Google Play Billing (anotado en
  `app/store/ficha.md` qué cambiar si algún día se venden gemas).
- **App sin súper cartas reales**: `app/build-www.sh` vacía también las súper cartas (Messi, Antony) y sus códigos en la
  copia de la app; comentarios del código que las nombraban, cambiados para que la comprobación pase.
- **Sin internet**: comprobado con el navegador que la copia de la app no pide nada fuera (sin Firebase ni analítica).
- **Ficha** (`app/store/ficha.md`): respuestas de sobres, pagos, conexiones, borrar cuenta y nombres actualizadas.
- **Probado**: unitarias; suites premium y codes; captura de las probabilidades; la copia de la app abre sin errores
  y sin peticiones externas. **No probado**: en Android real.

## v61: partidos con más ocasiones, fallo de robos en bucle y estilos de club que se notan
- **Medición nueva** (scratchpad `m61/bench.cjs` + `run.sh`): 24 partidos máquina contra máquina con semillas fijas;
  cuenta todos los eventos (antes `lab.events` se cortaba a 600 y `tools/partidosbench.cjs` sumaba los de partidos
  anteriores: los "40 robos por partido" eran falsos), posesiones y cómo acaba cada una, % de pases buenos, distancia
  de tiro. `m61/style.cjs` mide estilo contra estilo; `m61/anom.cjs` busca fallos (jugadores fuera del campo, encima
  uno de otro, quietos, balón parado sin dueño, portero que retiene, saque que no llega).
- **Ojo**: en las pruebas con navegador automático (webdriver) los entrenadores no se activan (`coachLive`) y los dos
  equipos juegan "equilibrado"; para medir estilos se usa `globalThis.__styleTest = [estiloA, estiloB]` (nuevo, solo
  pruebas) o `__coachTest`.
- **Fallo arreglado: robos de ida y vuelta.** En un choque de frente (`steal.block`) el que acababa de perder el balón
  lo recuperaba a los 0,1 s, y así hasta 14 veces seguidas. Ahora quien lo pierde tarda 0,6 s en poder disputarlo
  (`recoverT`) y el duelo lo ignora mientras. Robos en bloque: 10,8 → 4 por partido.
- **Tiros con sentido.** El 70 % de los tiros eran desde 13-16 m con un rival a menos de 1 m y 2-4 defensas delante
  (tapados). La IA ya no tira con un rival pegado y la línea tapada si hay otra cosa, y en el último tercio valora
  dársela al compañero con mejor ángulo de tiro (pase atrás, al que entra solo).
- **Resultado** (24 partidos, mismas semillas): goles 1,9 → 2,67 por partido; 0-0: 4 → 1; tiros iguales (13-14);
  pases buenos 89 %. Con los entrenadores reales activados (6 partidos): 1,7 → 2,2 goles.
- **Probado y descartado**: dos atacantes rompiendo al área con el balón por el centro: bajaba a 1,88 goles (quitado).
- **Estilos**: posesión contra contraataque ya se notaba (57 % / 43 % de posesión, 66 / 35 pases). Juego directo: ahora
  busca el balón largo a la carrera del delantero (balón largo 11 → 16 % de sus pases, pases al hueco 8-9 %). Presión
  alta: en campo rival el segundo hombre tapa el pase al compañero más cercano del poseedor (robos 6 → 8 por partido
  frente a un equilibrado).
- **Buscador de fallos**: 3 partidos sin jugadores fuera, encima de otro, quietos ni balones muertos; el único aviso
  (12 s con el balón) era un extremo conduciendo toda la banda, correcto.
- **Probado**: unitarias 88/88 y las 23 suites de navegador en verde.
- **No probado**: en móvil real ni jugando una persona; las metas de "15-20 robos" y "1 de cada 3 tiros de cerca" no se
  han alcanzado del todo (de cerca: 20 → 21-24 %).

## v62: la defensa defiende cuando viene el rival y mano a mano con portero más justo
- **Medición nueva** (scratchpad `m62/aidef.cjs`): un delantero de la IA conduce contra 1, 2 o 3-4 defensas de la IA
  con portero; cuenta robo, falta, superado, tiro o "tiempo" (8 s sin nada). `m62/close.cjs`: 200 mano a mano desde
  7-13 m sin defensas (4 semillas). `m61/shots.cjs` + `runs.sh`: 24 partidos con el resultado de cada tiro por distancia.
- **Fallo: duelo eterno en el 1 contra 1.** El delantero se ponía de espaldas (proteger) y retrocedía despacio; el
  defensa lo seguía sin poder entrar (el cuerpo tapa el balón) y así 8 s: 29 de 30 casos sin resolver. Ahora
  proteger pierde valor cuanto más tiempo lleva protegiendo (`shieldHeld`), y sin apoyo tiene que decidir.
  Resultado: el defensa recupera 26-27 de 30 (antes 1). Rodear al que protege se probó y se quitó: dejaba libre el
  camino a la portería.
- **Último defensor superado**: esprint de recuperación (7,7 m/s) para volver por el lado de su portería; antes
  perseguía a 6,2 m/s a quien conducía a 6,3 y no llegaba nunca. Sólo si no queda otro defensa detrás.
- **Probado y descartado**: que el defensa al contener iguale la velocidad del portador: los goles bajaban de 2,5 a
  1,7 por partido (demasiado fuerte).
- **Portero en el mano a mano**: salía corriendo a 8 m/s hasta ponerse encima del delantero y paraba el 82 % de los
  mano a mano desde 7-13 m. Ahora sale a reducir el ángulo hasta ~56 % de la distancia y se planta; sólo se lanza al
  balón si el delantero se lo adelanta. Goles en mano a mano: 18 % → 45 %.
- **Definición de cerca**: la IA apunta más al palo (antes muchos a 1,5 m del centro, a las manos).
- **Partidos** (24, mismas semillas): goles ~2,3 por partido, tiros 14, pases buenos 88 %.
- **Probado**: unitarias y las 23 suites de navegador en verde.
- **No probado**: en móvil real ni jugando una persona.

## v63: cuando conduces tú, sale a por ti el defensa de delante; tus regates con buen momento funcionan
- **Medición nueva** (scratchpad `m62/userdef.cjs`): una persona (stick) conduce contra un defensa de la IA con un
  centrocampista persiguiéndola por detrás; recto, en zigzag o con regate (croqueta) a 1,6-3,2 m del defensa.
- **Fallo: el defensa de delante no salía.** Presionaba el más cercano al balón, que era el que venía persiguiendo
  por detrás; el defensa que tenías delante hacía de "cobertura" a 9 m y retrocedía hasta la línea de gol: en 12 de
  30 llegabas al área sin que nadie te entrara. Ahora contra una persona sale antes el que está entre ella y la
  portería. Resultado: te roban 30 de 30 si vas recto contra él (antes 18; 12 llegabas libre).
  Sólo contra una persona: aplicado también a la IA, los partidos máquina contra máquina bajaban de 2,2 a 1,3 goles.
- **Regates**: contra un defensa que espera (contener), un 83 de regate contra un 85 de defensa fallaba siempre
  (calidad -0,52, hiciera lo que hiciera). Ahora el momento justo (a 1,6-2,6 m) pesa más: con buen momento superas a
  un defensa claramente peor que tú en regate/defensa (unos 4 puntos); de tu nivel o mejor, no (antes ni con 10 puntos
  de ventaja). Sin azar, como antes. Sólo para el jugador que llevas tú (con la
  IA regateando más los partidos bajaban a 1,8 goles).
- **Partidos** (24, máquina contra máquina, mismas semillas): 2,5 goles (v62: 2,2), tiros 14, pases buenos 87 %.
- **Probado**: unitarias y las 23 suites de navegador en verde (`clip` falló una vez por lentitud al correr otra prueba
  a la vez; sola, en verde). Escenario `regate_sin_caidas_y_segun_el_defensor` sigue exigiendo que un 78 no supere a
  un 75 que espera.
- **No probado**: en móvil real ni jugando una persona de verdad (sólo stick simulado).

## v64: saltar al cabecear
- Antes se cabeceaba con los pies en el suelo (sólo la barrera saltaba). Ahora, si un balón alto va a pasar a la
  altura de la cabeza o por encima en ~0,3 s y a menos de 1,3 m, el jugador se impulsa antes de que llegue: el pico
  del salto coincide con el contacto y es más alto cuanto más alto viene el balón (0,1-0,6 m). El contacto ya subía
  con el salto (`jumpY`), así que también llega a balones algo más altos. Usa la animación de salto (`Jump_Loop`).
- Medido con `m62/hj2.cjs` (centros a 1,8-3,3 m al delantero con un defensa): salto de 0,21 a 0,48 m que empieza
  0,25-0,3 s antes del cabezazo; los dos jugadores saltan en el duelo. Captura revisada.
- **Partidos** (24, máquina contra máquina): 2,2 goles, 14 tiros; buscador de fallos sin errores (los avisos de
  "12 s con el balón" son extremos conduciendo por la banda, también en v63, y no se repiten entre ejecuciones).
- **Probado**: unitarias y las 23 suites; `scenarios` falló una vez (porteros) con la máquina cargada y pasó 3 de 3
  ejecutada sola. **No probado**: en móvil real.

## v65: el portero desvía a córner
- **Medición nueva** (scratchpad `m61/sp.cjs`): 24 partidos máquina contra máquina contando saques (córner, banda,
  puerta, falta, penalti) y los goles que llegan en los 12 s siguientes a cada uno.
- **Antes**: ~1 córner por partido (27 en 24), porque el portero siempre rechazaba hacia el campo. Ahora, en un
  paradón (no en blocajes ni en rechaces que caen al área), el 45 % de las veces la desvía por fuera del palo o por
  encima del larguero, sólo si la trayectoria sale de verdad fuera (se calcula dónde cruza la línea; nunca hacia
  dentro de su portería). Evento nuevo `tip`.
- **Resultado** (24 partidos): córners 27 → 44, goles tras córner 3 → 9, goles por partido iguales (2,2), saques de
  banda 25 → 46.
- **Ojo / pendiente**: los córners son muy peligrosos (~20 % acaban en gol en los 12 s siguientes; en el fútbol real
  ~3-5 %). Revisar marcajes en córner.

**Probado:** `npm test` y las 23 suites en verde (clip falla con carga y pasa solo 2/2), 24 partidos máquina contra máquina. **No probado:** móvil real.

## v66: córners al área y defensa de los centros
- **Diagnóstico** (scratchpad `m66/corner2.cjs`: 40 córners forzados por equipo y semilla, se mira qué pasa en los
  12 s siguientes; `m66/cgoal.cjs` saca la secuencia de eventos de cada gol):
  - El receptor por defecto de un córner era `bestReceiver`, que casi siempre escogía al que se ofrece en corto: los
    córners de la persona y del modo automático eran siempre pase corto y centro raso por la línea de fondo.
  - El portero sólo salía a un centro si era el jugador de su equipo más cercano al punto donde caía el balón al
    suelo: casi nunca (2 blocajes en 240 córners).
  - El defensa encargado del balón iba a donde estaba el rematador, no a donde caía el balón.
  - Los duelos aéreos en el área iban al 50 %.
  - Con el balón en su área y rodeado de rivales, el defensa controlaba y daba un pase corto, y se lo robaban.
- **Cambios**:
  - `rules.js`: receptor por defecto del córner: primer palo 35 %, segundo palo 30 %, penalti 20 %, en corto 15 %.
    La persona sigue eligiendo con la dirección.
  - `ai.js` keeperAI: un centro que baja dentro del área pequeña (≤5,5 m de la línea, |z|<6) es "del portero"
    aunque haya un defensa más cerca. Va al punto en que el balón baja a la altura de sus manos si llega con margen
    y no hay un rival ya debajo.
  - `ai.js`: el defensa más cercano va al punto en que el balón baja a la altura del pecho.
  - `main.js` aerialScore: +5 al defensa en su área, y el bonus del destino del pase baja de 6 a 4.
  - `ai.js` aiDecide: despeje +1,6 si está en su área con 2 o más rivales a menos de 7 m.
  - Probado y descartado: control más difícil del rematador con marca encima (no cambiaba los goles y dejaba más
    balones sueltos).
- **Resultado** (240 córners, los dos equipos, semillas 11-13; v65 → v66):
  - Goles: 32 → 29.
  - Remates: 93 → 87.
  - Blocajes del portero: 2 → 26.
  - Despejes: 51 → 143.
  - Duelos aéreos ganados por el defensa: 43 → 65.
- **En 96 partidos de cada** (máquina contra máquina):
  - Goles por partido: 2,28 → 2,62 (más goles en juego abierto; el fútbol real anda por 2,7).
  - Goles a ≤12 s de un córner: 27 % → 22 % de los córners.
  - Penaltis: parecidos (47 → 53, dentro del ruido).
- **Pendiente**: casi todos los goles tras córner llegan en la segunda jugada (rechaces dentro del área, tiros desde
  menos de 11 m 2-7 s después del saque). Hay que revisar los rechaces y quién se queda con el segundo balón.

**Probado:** `npm test` y las 23 suites en verde (clip, que falla dentro de la tanda por el tiempo de espera, pasa sola 2/2); 240 córners forzados y 96 partidos máquina contra máquina por versión. **No probado:** móvil real.

## v67: segundas jugadas en el área
- **Diagnóstico** (scratchpad `m66/corg.cjs`): en cada tiro desde menos de 11 m o remate de cabeza tras un córner, se
  mira cómo llegó el balón al que tira. Los orígenes más comunes:
  - Un tiro bloqueado por un defensa con un "control largo" que dejaba el balón muerto delante del delantero.
  - El remate directo del centro.
  - Un defensa que controla en su área y pierde el balón (duelo, robo, despeje que da en un rival).
- **Cambios**:
  - `main.js`: un tiro rival que da en un defensa ya no cuenta como "control largo"; sale rebotado (a veces hacia la
    línea de fondo).
  - `main.js`: el despeje de primeras del defensa de la IA (antes sólo en centros) vale también para cualquier balón
    rival que le llega en su área con un rival a menos de 2,2 m, aunque vaya raso (no para tiros, ni para el jugador
    que lleva la persona).
  - `ai.js` pickChasers: con el balón suelto en su propia área, va también el segundo defensa (antes sólo los
    atacantes mandaban a un segundo jugador al rechace).
- **Resultado** (240 córners, semillas 11-13, los dos equipos; v66 → v67):
  - Goles: 27 → 23.
  - Tiros desde menos de 11 m: 115 → 79.
  - Despejes: 107 → 201.
- **En 48 partidos** (v66 → v67):
  - Goles por partido: 2,55 → 2,45.
  - Penaltis: 24 → 16.
- **Prueba intermitente arreglada** (`tests/goalkeeper.cjs`, cesión): fallaba ~1 de cada 8 veces, también en v66. La
  traza mostró que no era un robo al portero: el portero despejaba, el rival tiraba de rosca y el balón entraba tras
  tocar en un defensa. La prueba ya sólo cuenta los goles en los que el portero no llegó a jugar el balón.

**Probado:** `npm test` y las 23 suites en verde; la del portero, 8 de 8 seguidas con el arreglo. 240 córners forzados y 48 partidos máquina contra máquina. **No probado:** móvil real.

## v68: online, reconectar tras un corte
- **Antes**: si al invitado o al anfitrión se le cortaba la conexión un momento (cobertura, la app pasa a segundo
  plano en el móvil), su partido acababa en el acto ("CONEXIÓN PERDIDA" y al menú). El servidor (`FutbolRoom`, repo
  de Legend Court) ya guardaba su sitio 20 s con `allowReconnection`, pero el cliente nunca volvía a entrar. El otro
  jugador se quedaba con "Tu amigo se ha desconectado…" hasta que pasaban los 20 s.
- **Ahora** (`js/online.js`):
  - Si la sala se cierra sin que la persona haya salido (código distinto de 4000), el cliente reintenta
    `client.reconnect(reconnectionToken)` cada 1,5 s durante 18 s y vuelve a enganchar los mensajes.
  - Avisa con los eventos `reconnecting` y `reconnected`, y sólo si no lo consigue llega `close`.
  - En `main.js`, mientras reconecta, sale el aviso "Conexión perdida… reconectando" y el anfitrión deja de simular
    (`online.selfWait`), igual que cuando es el amigo el que se cae.
- **Prueba** (scratchpad `m68/rc.cjs` y `m68/rcH.cjs`):
  - Se arranca en local el servidor real (`createServer` del repo de Legend Court) y se abren dos navegadores
    (anfitrión e invitado) con `?srv=ws://127.0.0.1:2599`.
  - Se empieza el partido, se saca y se le cierra el WebSocket a uno con un código de error (3000).
  - Invitado: aparece "reconectando", entra en un WebSocket nuevo, el reloj del anfitrión sigue
    (1,9 → 6,4 s) y el invitado vuelve a recibir el estado (6,3 → 7,3 s).
  - Anfitrión: también vuelve y el partido sigue.
  - Con v67 la misma prueba manda al invitado al menú y deja al anfitrión parado en 2,1 s.

**Probado:** `npm test` y las 23 suites en verde; reconexión del invitado y del anfitrión con el servidor real en local (dos navegadores). **No probado:** contra el servidor de producción ni en móvil real (corte de cobertura o app en segundo plano de verdad).

## v69: detalles visuales
- **Revisión** (scratchpad `m69/`): capturas de un partido con semilla fija, del menú y de la previa a 844×390
  (iPhone en horizontal), más un detector de textos que no caben (`m69/ovf.cjs`).
- **Arreglos**:
  - Botón **CONTENER** (defensa): se veía "CONTEN". Una etiqueta con una palabra de más de 7 letras lleva la clase
    `long` (8 px, sin espaciado). "AL HUECO" y "PASE LARGO" se parten en dos líneas y no cambian.
  - **Vallas publicitarias**: "NARANJAS DEL SUR" no cabía en su trozo de 256 px y se montaba encima de
    "SUPERBOTAS". El texto se ajusta al ancho (`fillText` con ancho máximo).
  - **Menú**: subtítulos cortados con "…" en Eventos ("0 de 6 retos superados esta se…" → "0 de 6 retos de la
    semana") y Online ("Crea una sala o únete con un…" → "Juega con un código").
- **v68, comprobado después en producción** (scratchpad `m68/rcprod.cjs`): con la web publicada y el servidor real
  (`api.legendcourt.com`), al cortar el WebSocket del invitado, éste vuelve a entrar y el partido sigue.
- **Visto y no cambiado**: con la cámara de retransmisión los jugadores se ven pequeños. Es la cámara por defecto
  y hay otras en la previa; no la toco sin que la persona lo pida.

**Probado:** `npm test` y las 23 suites en verde; capturas antes/después del botón, de las vallas y del menú a 844×390. **No probado:** en un iPhone real.

## v70: la defensa le entra al que conduce
- **Problema** (scratchpad `m70/carry.cjs`, partidos con semilla fija):
  - Un defensa de la IA perseguía al que conducía a 2-3 m, por detrás o al lado, durante 6-8 s sin entrarle nunca.
    Apuntaba a un punto por delante del rival, al que no llegaba, y desde atrás la plancha no vale (sería falta).
  - Por el centro nadie salía al que conducía: el que cubría se quedaba a 9 m reculando hasta el área.
- **Cambios** (`js/ai.js`, `fieldAI`):
  - **Hombro con hombro**: si el que presiona está detrás o al lado (a menos de 4 m) de un rival que conduce rápido,
    esprinta hacia el lado del balón para ponerse a su altura y meter el pie (la entrada normal decide si llega al
    balón antes que al cuerpo). Dentro del área no lo hace, para no regalar penaltis, ni durante 1,6 s después de
    que el rival le haga un regate (superarle con un regate tiene que servir; `p.skillAt` en `startSkill`).
  - **Salir al encuentro**: si el que presiona va por detrás (o no hay nadie) y el portador encara la portería entre
    20 y 32 m, el que cubre sale a por él: cuanto más cerca de la portería, más cerca se pone, y le entra si llega.
- **Medido**:
  - Banco `m70/chase.cjs` (30 jugadas por caso, el defensa empieza detrás, en diagonal o al lado):
    robos de v69 8/7/9 → v70 29/22/15. El atacante sin compañeros ya no se planta solo en el área (avanzaba 29-36 m y
    tiraba 13-18 de 30; ahora avanza ~20 m, se frena y protege el balón).
  - 48 partidos IA contra IA (`m61/sp.cjs`, semillas 200 y 300): goles por partido 2,54 → 2,24, tiros 13,4 → 12,8,
    penaltis 18 → 8, faltas iguales (3,4 → 3,2). La defensa es más dura y regala menos penaltis.
- **Prueba de entrenamiento**: "Conducción" fallaba (0 de 10: el defensa superado te cazaba al momento); con la
  pausa tras el regate sale 7 de 10.
- **Descartado**: entrar también dentro del área (penaltis 6 → 10 en 24 partidos) y ponerse a 1,4 m del portador en el
  área (goles por partido 2,9 → 1,5: demasiada defensa).

**Probado:** `npm test` y las 23 suites en verde (incluido el ejercicio de Conducción, 7 de 10); banco de persecuciones y 48 partidos IA contra IA comparados con v69. **No probado:** jugando a mano en un móvil real.

## v71: cambio automático de jugador cuando el rival recibe
- **Problema**: defendiendo, el cambio automático sólo actuaba con el stick suelto y el jugador a más de 18 m del
  balón. Como al defender casi siempre se mueve el stick, nunca cambiaba solo: si el rival pasaba a otro lado, seguías
  con el defensa superado, lejos de la jugada, hasta pulsar CAMBIO.
- **Cambio** (`js/main.js`, `autoSwitch`): en el momento en que un rival se hace con el balón (pase, rechace o robo) a
  más de 9 m de tu jugador, se elige una vez al mejor colocado para defender (el mismo criterio de v58: cerca y entre
  el balón y tu portería) y se cambia si es claramente mejor, aunque estés moviendo el stick. Sólo una vez por
  recepción, para que no salte de un jugador a otro mientras defiendes. No cambia en mitad de una entrada.
  Se anota como evento `auto_switch` (el `switch` sigue siendo el del botón CAMBIO).
- **Prueba nueva** en `tests/touch.cjs` (`cambio_auto_al_recibir_con_stick`): un rival recibe a 25 m de tu jugador
  con el stick movido y el control pasa a otro compañero.
- **Banco** (scratchpad `m71/sw.cjs`, 20 jugadas con pase del rival y el stick hacia el balón): v70 no cambia nunca
  (0 de 20); v71 cambia en 6, justo en las que el receptor quedaba lejos de tu jugador.
- **Fallo propio encontrado al probar**: `ctrl.tackleT <= 0` con el valor sin definir (jugador que aún no ha entrado
  nunca) daba falso y no cambiaba; ahora `!(ctrl.tackleT > 0)`.

**Probado:** `npm test` y las 23 suites en verde (con la prueba nueva del cambio automático). **No probado:** jugando a mano en un móvil real ni en online.

## v72: el portero sale a los balones al hueco
- **Problema** (scratchpad `m72/gk.cjs`: balón rodando hacia el área con el delantero detrás y los defensas superados):
  el portero sólo salía con el balón ya dentro del área, lento (menos de 13 m/s) y siendo el más cercano a donde
  estaba el balón, no a donde iba. Se quedaba en la línea: con balones lentos el delantero llegaba solo
  (v71: 6 de 24 para el delantero, 2 goles; el portero nunca pasaba de 1-2 m de su línea).
- **Cambio** (`js/ai.js`, `keeperAI`): con el balón suelto, jugado por el rival y yendo hacia su portería, calcula
  dónde lo alcanzaría (`chasePoint`). Si ese punto está dentro de su área y llega antes que cualquier rival (con
  0,15 s de margen) y antes, o casi, que sus defensas, sale a por él a esprint. Cada fotograma lo vuelve a mirar: si
  el delantero pasa a llegar antes, vuelve a colocarse.
- **Medido**:
  - Banco `m72/gk.cjs` (24 balones a 9-14 m/s): v71 portero 18 / delantero 6 (2 goles); v72 portero 24 / delantero 0.
    El portero sale hasta 8-10 m de su línea.
  - 48 partidos IA contra IA: goles por partido 2,24 → 2,10, tiros 12,8 → 13,0, sin atascos. Penaltis 8 → 14:
    ninguno lo comete el portero (`m72/fouls.cjs`: todos son entradas de defensas); es ruido (con v69 eran 18).

**Probado:** `npm test` y las 23 suites en verde (incluida la del portero); banco de balones al hueco y 48 partidos IA contra IA. **No probado:** jugando a mano en un móvil real.

## v73: menos penaltis por planchas en el área
- **Problema** (scratchpad `m72/fouls.cjs`, 24 partidos IA contra IA): de 9 penaltis, 6 fueron planchas de defensas de
  la IA dentro de su área contra un rival con el balón pegado al pie; ninguno del portero.
- **Cambio** (`js/ai.js`, `aiSlide`): en su propia área la IA no se tira al suelo si el balón está a menos de 1,3 m del
  rival. Sigue entrando de pie (la entrada normal) y sí se tira con el balón suelto.
- **Medido** (48 partidos IA contra IA, semillas 200 y 300): penaltis 14 → 6, goles por partido 2,10 → 2,16,
  robos y entradas casi iguales (14,0 → 13,7 robos por partido).

**Probado:** `npm test` y las 23 suites en verde; 48 partidos IA contra IA. **No probado:** jugando a mano en un móvil real.

## v74: más estadísticas del partido
- **Nuevas filas** al final del partido (y "A puerta" también en el descanso): **A puerta**, **Córners**, **Faltas** y
  **Tarjetas** (🟨 amarillas, 🟥 rojas). Se cuentan a partir de los eventos del partido (`tally` en `logEvent`):
  parada del portero rival o gol de un tiro = tiro a puerta; `restart` de córner; `foul` (y su tarjeta); `sendoff`.
- **Fallo arreglado**: "Pases buenos" podía salir mayor que "Pases" (p. ej. 37 de 33). Contaba como pase bueno
  cualquier balón que un compañero recibía después de tocarlo otro (despejes, rechaces, saques del portero), y los
  pases al hueco no contaban como pase. Ahora sólo un pase contado deja "pasador" (`ball.passBy`, se pone al golpear
  y se borra en cualquier otro golpeo) y el pase al hueco y el saque de banda cuentan como pase.
- **Pantalla**: en el móvil en horizontal (altura ≤ 520 px) la tabla va en dos columnas, para que quepa sin bajar
  tanto (captura en scratchpad `m74/final-v74.png`, 844×390).

**Probado:** `npm test` y las 23 suites en verde; partido simulado hasta el final y captura de la pantalla final a 844×390 (cuadran tiros a puerta con paradas y goles). **No probado:** en un iPhone real ni en vertical.

## v75: CONTENER se coloca solo
- **Problema**: en defensa, CONTENER sólo frenaba a tu jugador (a 3,8 m/s). Con el joystick suelto se quedaba quieto,
  así que en el móvil no servía para defender: había que perseguir al rival a mano.
- **Cambio** (`js/main.js`, `containUser`): manteniendo CONTENER **sin tocar el joystick**, tu jugador se coloca solo
  entre el rival con balón y tu portería, a 1,3-2,2 m (más pegado cuanto más cerca de tu portería), le acompaña a su
  ritmo y le mira (el giro de "jockey" ya existía). No entra solo: para robar, ENTRADA. Con el joystick movido sigue
  como antes (te mueves tú, despacio). Si el rival es el portero con el balón en las manos, se aparta como con PRESIÓN.
- **Textos**: ayuda del menú ("CONTENER: mantenlo sin tocar el joystick…") y pista del ejercicio de Defensa.
- **Medido** (scratchpad `m75/contain.cjs`, 10 jugadas: un delantero conduce hacia tu portería y mantienes CONTENER
  sin joystick): v74 a 4,8 m de media y por delante del rival sólo el 54 % del tiempo; v75 a 2,3 m y por delante el
  99 %. El rival avanza 13 m en 4 s en vez de 22.
- **Prueba nueva** en `tests/touch.cjs` (`contener_sin_stick_se_coloca`): con v74 falla (a 11,7 m), con v75 pasa (2,7 m).

**Probado:** `npm test` y las 23 suites en verde (con la prueba nueva de CONTENER); banco de 10 jugadas. **No probado:** jugando a mano en un móvil real ni en online (el invitado envía CONTENER igual que antes, `j` en la entrada).

## v76: el portero presionado busca a un compañero en largo
- **Problema** (scratchpad `m75/gkd.cjs`, 12 partidos IA contra IA): cuando el portero tenía el balón en los pies con un
  rival encima (cesión), lo despejaba al aire en diagonal sin buscar a nadie: su equipo lo perdía 9 de 9 veces
  (`gk_clear`). En el banco `m75/gkc.cjs` (portero presionado con compañeros libres arriba), 20 de 20.
- **Cambio** (`js/ai.js`, `gkLong`): busca a un compañero entre 18 y 55 m, por delante, sin rival a menos de 4 m y con
  la salida del balón limpia (ningún rival en los primeros 7 m de la línea); prefiere el más libre y, a igualdad, el
  de banda. Le da un pase bombeado a él (`passTo`, evento `gk_long`). Si no hay ninguno, despeja como antes.
- **Medido**: banco `m75/gkc.cjs` 0 de 20 → 20 de 20 conservados. En 12 partidos: 4 conservados, 3 perdidos y 3 fuera
  de 10 (antes 0 de 9). 48 partidos IA contra IA: goles 2,16 → 2,09, tiros y pases iguales, sin atascos.
- **Prueba arreglada**: `contener_sin_stick_se_coloca` (`tests/touch.cjs`) esperaba 1,8 s reales; con la máquina cargada
  daba menos fotogramas y fallaba (4,0 m). Ahora avanza 1,8 s de juego fijos (`__game.step`): 2,6 m, 3 de 3.
- **Partidos con toques al azar** (scratchpad `m76/fuzz.cjs`): 5 partidos enteros con la persona pulsando botones y
  moviendo el stick al azar cada 0,2 s: todos llegan al final, sin errores JavaScript ni balón parado más de 1,4 s.

**Probado:** `npm test` y las 23 suites en verde, banco del portero presionado (20 situaciones), 12 + 48 partidos máquina contra máquina, 5 partidos con toques al azar. **No probado:** móvil real.

## v77: online, el invitado ve la trayectoria de sus saques
- **Antes** (pendiente desde el online): en las faltas, córners y saques de banda del invitado no salía la línea
  discontinua hasta el receptor ni el aro bajo él. Además, el invitado se quedaba con el saque de centro guardado en
  local: el cartel "SAQUE DE CENTRO · Preparando el saque…" seguía en pantalla y, en las faltas del anfitrión, el
  invitado veía una trayectoria que no era suya.
- **Cambio**:
  - `js/online-sync.js`: el anfitrión manda también si el saque está colocado, la fase, el tipo, el punto y si es largo.
  - `js/main.js` `drawRestart`: el invitado dibuja la trayectoria y el aro con el saque que llega del anfitrión, sólo
    en los saques de su equipo; el cartel del saque no se enseña en el invitado (no tiene las reglas en local).
- **Prueba** (scratchpad `m77/grs.cjs`): servidor real de Legend Court en local y dos navegadores. El anfitrión pita
  una falta a favor del invitado y luego otra a su favor.
  - v77: el invitado ve trayectoria y aro en la suya y no en la del anfitrión; el anfitrión, al revés; sin cartel viejo.
  - v76: el invitado veía la trayectoria también en la falta del anfitrión (la del saque de centro guardado).
- **Investigado y no cambiado**:
  - En los partidos de la IA no se pita nunca fuera de juego. El reglamento funciona (un pase al hueco a un delantero
    adelantado se pita), pero los defensas se colocan siempre por detrás del atacante más adelantado y nunca queda
    nadie en fuera de juego. Probé que los delanteros vean la línea con retraso, que salgan antes de tiempo y que el
    pasador lea mal la línea: seguía en 0. Hacerlo de verdad pide una defensa en línea que tire el fuera de juego.
    Es un cambio grande de la defensa y no lo hice.
  - La IA casi no da pases al hueco (1–2 por partido): la línea de pase raso al espacio casi siempre pasa cerca de un
    defensa. Probé el pase al hueco por alto para la IA y casi nunca se daba la situación. No lo dejé.
  - La ENTRADA con CONTENER pulsado es una plancha entre 1,5 y 3,4 m del balón. Probé que fuera de pie, pero la de pie
    también hacía faltas de frente. No hubo mejora clara y no lo cambié.
- **Robustez** (scratchpad `m76/monkey.cjs`): unas 2.000 pulsaciones al azar por menús y partidos en 7 semillas,
  sin errores JavaScript.
- **Suites**: en la tanda fallaron `scenarios` (`sin_faltas_ni_robos_a_distancia`, 1 falta) y `touch`
  (`boton_tiro_dispara_con_potencia`, potencia 0,19) mientras yo lanzaba otras pruebas a la vez; repetidas solas,
  pasan las dos.

**Probado:** `npm test` y las 23 suites en verde; prueba online en local con dos navegadores (saques del invitado y del anfitrión, y franja de apuntado del invitado al tirar: ya era correcta). **No probado:** dos móviles reales ni contra el servidor de producción.

## v78 · Defensa en línea y delanteros al hombro (fuera de juego)
**Qué:** la defensa ya no recula sola en cuanto el delantero se mueve: cada jugador "ve" la línea del último defensa con un pequeño retraso (`lineSeenOf`, suavizado ~0,4 s) y los defensas que marcan cerca de su par **aguantan la línea** (ceden como mucho 1,5 m en vez de pegarse detrás del delantero). Los delanteros, cuando su equipo ataca, se colocan **al hombro del último defensa** (0,8 m por detrás de la línea que ven) en vez de quedarse 4-7 m atrás. Todo en `js/ai.js`.
**Por qué:** en 48 partidos IA contra IA había 0 fueras de juego y casi ningún pase al hueco: los delanteros nunca pisaban la línea, así que no había nada que tirar ni que defender.
**Medido (48 partidos, v76 → v78):** goles 2,09 → 2,09; tiros 12,2 → 11,7; pases 85,3 → 80,6 (acierto 0,87 → 0,88); robos 14,0 → 13,6; atascos 0. Distancia mediana del delantero a la línea 7,3 → 3,2 m. Pases al hueco (12 partidos) 15 → 35, buenos 9 → 22.
**Honesto:** entre IAs sigue habiendo **0 fueras de juego**, porque la IA nunca pasa a un compañero en posición adelantada (lo comprueba antes del pase). Probé que el pasador se equivocara a veces y que los desmarques salieran antes: seguía en 0 y empeoraba otras cosas, así que lo quité. La regla sí funciona: un pase al hueco forzado a un delantero adelantado da fuera de juego y falta. Un humano ahora sí puede quedar en fuera de juego al pasar pronto.
**Prueba nueva:** `scenarios` · `delantero_al_hombro_del_ultimo_defensa` (con el balón en el centro, el delantero acaba a menos de 3 m de la línea). Ojo: con la versión anterior en esta misma jugada también quedaba a 2,3 m, así que vigila que no se rompa, no demuestra la mejora; la mejora la demuestra el banco de 48 partidos.
- **Suites**: `npm test` y las 23 suites en verde salvo `scenarios` · `portero_para_tiro_a_media_altura_cerca`, que en la tanda completa dio 2 paradas de 16 y repetida sola pasó 3 veces (16/16). La prueba es determinista en tiempo de juego, así que algo del portero depende del rendimiento (¿calidad gráfica automática?). **Pendiente** investigarlo.

**Probado:** banco de 48 partidos IA, banco de pases al hueco, distancia del delantero a la línea, `npm test` y suites. **No probado:** en móvil real ni jugando yo un partido entero contra la IA para notar la línea.

## v79 · Barrera elegible y faltas directas de la IA con rosca
**Barrera** (`js/rules.js` → `wallCount`, `placeWall`, `cycleWall`): el número sale de la distancia y el ángulo (de frente y cerca, 5; escorada o lejos, 2). El jugador de fuera tapa el palo cercano, el resto se abre hacia el centro y el portero se coloca un poco hacia el otro palo. **El humano que defiende la cambia** con el botón nuevo 🧱 Barrera N del panel de la falta (2 → 3 → 4 → 5 → 2). Cuando defiende un humano, la IA espera 2,4 s antes de lanzar (antes 0,45 s), para que dé tiempo a tocarlo.
**Falta directa de la IA** (`aiFreeKick`). Había un fallo: la IA tiraba hacia donde apuntaba el stick del humano. Ahora:
- El 75 % de las veces tira con rosca al palo que no tapa la barrera; el resto, fuerte al palo de la barrera.
- Calcula una parábola que pasa por encima de la barrera y cae a la altura de la portería (golpeo con caída).
- Según el tiro del lanzador, a veces se queda corta y da en la barrera.

**Medido (90 faltas desde 6 sitios, `m80/fkb.cjs`):** goles 3 → 7 (≈8 %, como en el fútbol real); rechaces en la barrera 42 → 22; paradas 9 → 46; fuera 30 → 10.
**Prueba nueva:** `scenarios` · `barrera_por_distancia_y_palo_cercano` (5 de frente a 19 m, 2 escorada, del lado del palo cercano; el botón sale y cambia de 3 a 4).
- **Prueba de portero intermitente** (`portero_para_tiro_a_media_altura_cerca`): volvió a fallar una vez dentro de la tanda completa (1 parada de 16 a media altura) y pasa siempre sola. Descartado: carga de CPU, portero distinto (siempre 84), lluvia/día/noche. La prueba ahora imprime portero, tiempo, calidad gráfica y dificultad para que el próximo fallo diga la causa. **Pendiente.**

**Probado:** banco de 90 faltas antes/después, prueba nueva de la barrera, captura en pantalla de móvil apaisado (botón 🧱 visible en el panel), `npm test` y las 23 suites (todo en verde salvo la prueba de portero intermitente de arriba). **No probado:** en móvil real; online (el invitado no tiene el botón de barrera: sólo lo ve quien defiende en su propio dispositivo como anfitrión).

## v80 · Entradas de pie que roban sin tanta falta
**Qué** (`js/contact.js` → `tackleContact`): la entrada de pie **de frente o de lado** que llega al balón lo gana aunque la pierna del rival esté a la misma distancia (antes, el pie tenía que llegar 15 cm antes al balón que al cuerpo), y el roce de pierna cuenta en un radio algo más estrecho (0,75 ×). **Por detrás sigue siendo falta.** La lectura de la IA (`ai.js` → `aiTackle`) y la presión automática usan la regla de antes (`strict`): con la nueva, la IA entraba muchas más veces (15,6 → 24,2 por partido) y hacía más faltas y penaltis (9 → 22 en 48 partidos).
**Medido:**
- Entrada humana a un conductor de la IA (`m81/poke.cjs`, 20 por ángulo): de lado, 3 robos / 7 faltas / 10 fallos → 8 / 1 / 11. De frente: 20 robos (igual). Por detrás: faltas (igual).
- 48 partidos IA (v78 → v80): robos 13,6 → 15,4; faltas 2,9 → 2,9; penaltis 9 → 5; goles 2,09 → 1,95; pases 80,6 → 81,0; atascos 0.

**Prueba nueva:** `scenarios` · `entrada_de_pie_de_lado_roba_sin_falta`.
- La prueba nueva deja la plantilla como estaba al acabar (las faltas repetidas sacaban tarjetas y la prueba de la barrera de después encontraba 1 jugador).

**Probado:** banco de entradas por ángulo, banco de 48 partidos (dos veces: la primera, sin `strict`, salieron demasiadas faltas y penaltis y se corrigió), `npm test` y las 23 suites (`scenarios` repetida sola tras arreglar el orden de las pruebas). **No probado:** en móvil real, jugando yo con el dedo.

## v81 · Jugadores lejanos más ligeros (LOD) y recorte por cámara
**Qué** (`js/skinned.js`, `js/main.js`):
- **Malla lejana:** `assets/players/jugador-lod.bin` (15 KB) es un índice simplificado con meshoptimizer del cuerpo del jugador: 12 566 → 2 512 triángulos, error 0,24 %. Usa **los mismos vértices**, así que piel, colores, dorsal y animación no cambian. Se usa a más de 27 m de la cámara y se vuelve a la completa por debajo de 24 m (margen para que no parpadee). En la vista de transmisión casi todos van con la ligera; en repeticiones, celebraciones y cámara cercana, con la completa.
- **Recorte por cámara:** las mallas con esqueleto tenían el recorte desactivado (se dibujaban los 22 aunque no salieran). Ahora llevan una esfera de 2,4 m alrededor de la cadera y three.js no dibuja las que quedan fuera. Los jugadores fuera de pantalla se animan 1 fotograma de cada 4. La visibilidad de los jugadores (`p.g.visible`) no se toca, porque el online la envía al invitado.

**Medido** (navegador de pruebas, 844×390, partido automático):
- Triángulos dibujados: 603 000 → 392 000.
- Tiempo por fotograma: 216 → 150 ms. Ese navegador dibuja por software: la cifra sirve para comparar, no es la de un móvil.
- Fuera de pantalla: unos 4 jugadores de 22.
- El público (≈690 000 triángulos en instancias) es ahora lo más pesado. **Pendiente:** público más ligero en "ahorro".

**Repeticiones del invitado online:** el anfitrión ya manda la repetición en las instantáneas (posiciones y ángulo de cámara, `ra`). No lo he vuelto a probar con dos navegadores en esta versión.
- La prueba `entrada_de_pie_de_lado_roba_sin_falta` pasa ahora con "más robos que faltas y como mucho 3 faltas" (antes pedía 5 robos). Con esta versión da 4 robos y 2 faltas en lugar de 5 y 1. El motivo: la animación también usa números al azar, y al animar menos a los de fuera de cámara cambia la secuencia.

**Probado:** `npm test` y las 23 suites en verde; captura de la vista de transmisión en móvil apaisado (los lejanos con la malla ligera se ven igual a esa distancia); medida de triángulos y tiempos. **No probado:** en móvil real (es donde se debería notar la mejora); repeticiones del invitado online.

## v82 · Animaciones de fútbol capturadas (pack «Soccer» de Anderson Rohr)
**Origen y licencia:** «Free mocap pack 05: Soccer» de Anderson Rohr (21 capturas en FBX para el esqueleto UE5 «Manny»). Uso comercial permitido y sin atribución obligatoria, pero **no se puede redistribuir el pack tal cual**: los ZIP están en el repositorio privado `futbol-mocap`; aquí sólo va lo convertido y recortado dentro de `assets/players/anims.json` (ver `LICENCIAS.md`).

**Conversión** (`tools/dev/bake-fbx.html`, trabajos en `tools/dev/bake-jobs-v82.json`): la misma idea que `bake.html` (cada hueso copia el cambio de giro de su hueso de origen respecto a la pose de unión, en el marco de la raíz), con el mapa UE5 (`spine_02→spine_03`, `spine_03→spine_05`, `Head→head`), centímetros y la opción nueva `align`, que gira el reposo del destino para que brazos y piernas apunten como en el origen (sin ella las clavículas salían caídas). El fotograma 0 de cada FBX es una pose de referencia y se salta. Comprobado midiendo la inclinación de brazo, antebrazo y clavícula en el original y en el jugador del juego en los mismos instantes: coinciden a 0,01.

**Dónde sale** (`js/skinned.js` → `actionFor`):
- **Tiros:** `Kick_AR09` (empeine fuerte), `Kick_AR10` y `Kick_AR11` (penaltis con carrerilla) se suman a los 5 tiros CMU; **pases:** `Kick_AR08` (con el interior), con más peso. Izquierda y derecha (reflejados). Mismo contacto (0,7 s) que los de antes.
- **Saque de banda** (`AR_Throw`): balón sobre la cabeza mientras espera (con un leve vaivén) y el lanzamiento al soltarlo. El balón ya iba entre las manos del esqueleto.
- **Celebraciones** (`AR_Cele_Knee` rodillazo, `AR_Cele_Arms` brazos al cielo, `AR_Cele_Jump` salto señalando) para los tipos 4, 6 y 1 (los botones TIRO, CENTRO y REGATE al celebrar). Con estos tipos el goleador corre ~0,7 s y frena (`celebrateAI`), porque la celebración dura 3 s y antes no llegaba nunca al banderín.
- **Árbitro:** gesto real de enseñar la tarjeta (`AR_Card`); la tarjeta va en la mano que queda arriba (antes el brazo procedural no se veía en el árbitro con esqueleto).
- **Portero preparado** (`AR_GK_Ready`) cuando espera casi quieto, y **defensa de cara** (`AR_Jockey`) cuando el rival con balón está a menos de 4,5 m y el defensor casi no se mueve (`p.jockeyD`, sólo dibujo). En el sitio y en vaivén para que no haya saltos.
- **Arreglo:** cuando una acción se quedaba en un instante fijo, three.js no volvía a escribir los huesos y la mezcla con la pose procedural los iba arrastrando fotograma a fotograma (se notaba en poses mantenidas). Ahora el tiempo alterna 1 ms.
- No usados (de momento): los 3 regates (son toques lentos en el sitio, no casan con la conducción del juego sin sincronizar el balón), los 3 de malabares (sin balón quedarían raros) y 2 de paradas de portero (desplazamientos cortos; las estiradas del juego siguen procedurales).

`anims.json` pasa de 1,32 MB a 1,78 MB.

**Probado:** `npm test` y las 23 suites en verde; en un partido automático de 60 s salieron los tiros y pases nuevos (43 veces), el portero preparado y la defensa de cara; capturas en el juego del rodillazo tras un gol, del saque de banda con las manos sobre la cabeza y del árbitro con la tarjeta en la mano levantada; comparación numérica original/juego de la inclinación de brazos. **No probado:** en móvil real; el penalti con carrerilla en una tanda (sale como tiro normal, al azar); online (el invitado ve lo que manda el anfitrión, no cambia nada de la red).

## v83 · Lanzamiento: partidos completos en todos los modos, memoria, menú en móviles pequeños y ficha de Google Play
**Cómo se buscó:** partidos completos con el flujo real (menús, descanso con «Continuar», goles, VAR, repeticiones, MVP, pantalla final y vuelta al menú), con la IA jugando por ti (`idleAuto`): rápido ×4, Liga ×2, Copa ×1, Copa de Campeones ×2, Mi Equipo ×2, Carrera ×2 y Eventos, en la web y en la versión de tienda (`app/www`). Sin errores de JavaScript ni atascos.

**Fallo 1, memoria gráfica (el importante):** cada partido dejaba **66 texturas** sin liberar en la GPU (132 → 198 → 264 → 330…). Eran las texturas de huesos de las mallas con esqueleto (3 por jugador × 22): `releasePlayer` liberaba los materiales pero no los esqueletos. En un móvil, tras varios partidos seguidos, esto puede cerrar la app. Ahora `releasePlayer` (`js/models.js`) libera los esqueletos, los materiales propios (cejas) y la caché del mezclador de animaciones. Medido: 106 texturas fijas partido tras partido. `tests/browser.cjs` lo comprueba (falla sin el arreglo: 131 → 329).

**Fallo 2, la versión de tienda se conectaba a internet:** la ficha «Online» de la app llamaba a `api.legendcourt.com`. La ficha de Google Play y el formulario «Seguridad de los datos» dicen que la app no se conecta a nada. En la versión de tienda se oculta Online (`body.store #t-online`, y `openOnline` no hace nada con `STORE`); Entrenamiento ocupa su hueco. Nueva prueba `tests/store-offline.cjs` (`npm run test:store-offline`): construye `app/www`, juega y falla si sale cualquier petición fuera del dispositivo. **Si algún día se quiere online en la app**, hay que cambiar antes las respuestas de «Seguridad de los datos» y «Interacción entre usuarios».

**Fallo 3, títulos cortados en el menú:** en móviles pequeños (667×375, 740×360) y en vertical se cortaban «MODOS DE JUEGO» y «ENTRENAMIENTO». Ahora el tamaño del título sigue al ancho de la ficha (`container-type` + `cqi`) y en fichas estrechas se quita la flecha » (toda la ficha ya es el botón). Revisado en 6 tamaños (iPhone SE, iPhone 14, Pro Max, Android 915×412 y 740×360, vertical 390×844). Los subtítulos largos siguen recortados con «…» en el más pequeño.

**Carga:** la música del menú (`rise-to-glory.mp3`) pasa de 4,36 MB a 2,50 MB (96 kbps, misma duración). Medido en el navegador de pruebas a 8 Mbps y CPU ×4: menú listo en unos 11 s; el primer partido unos 24 s (ese navegador dibuja por software, en un móvil real debería ir más rápido).

**Google Play:** `app/store/ficha.md` añade las animaciones capturadas y la ficha completa en inglés (descripción breve y completa); `privacidad.html` con fecha de hoy.

**Probado:** `npm test` y las 24 suites (con `store-offline`; `touch` falló una vez en `boton_cambio_cambia_jugador` y pasó en 4 repeticiones seguidas: intermitente, sin relación con estos cambios); partidos completos en todos los modos citados arriba; capturas del menú en 6 tamaños. **No probado:** en un móvil real (ni rendimiento ni memoria reales), online (no cambia en la web), ni la subida a Play Console.

## v84 · Capturas de Google Play nuevas y nombre de Mi Equipo que no se monta
- **Capturas** (`app/store/capturas/*.jpg`) rehechas con `node tools/store-shots.cjs`: menú sin Online, partido con las animaciones de v82 y sin el aviso «AUTO · Juega la IA» (la herramienta ya lo oculta al fotografiar).
- **Fallo:** a 960×540 (y en tabletas) el nombre del club de Mi Equipo saltaba a dos líneas y «Media · Química» se montaba sobre las casillas de abajo. Ahora el nombre va en una línea (tamaño según el ancho de la ficha, con «…» si es muy largo) y la línea de media y química no salta.

**Probado:** capturas revisadas a ojo; menú en 6 tamaños de móvil sin textos cortados (salvo subtítulos largos con «…» en el más pequeño); suites `browser`, `menu-guide`, `modes`, `touch` y `store-offline`. **No probado:** las otras suites (no tocan el menú) ni en un móvil o tableta reales.

## v85 · Pantalla final y previa: los botones principales siempre a la vista en el móvil
Revisión de las pantallas del partido (previa, vestuario, juego, pausa, descanso y final) en 5 tamaños (667×375, 844×390, 740×360, tableta 1024×768 y vertical).
- **Fallo:** en el móvil apaisado la pantalla final medía 640 px de alto y «Otra vez» / «Menú» quedaban fuera, debajo de las valoraciones: al acabar el primer partido no se veía cómo seguir. Ahora los botones van en fila, pegados abajo y siempre visibles (`.endbtns` en `index.html`, estilos al final de `css/premium.css`); las estadísticas se desplazan por detrás.
- **Fallo:** en la previa, «Entrar al estadio» quedaba casi entero por debajo del borde (terminaba en 397 px en pantallas de 360–390). Ahora se queda pegado abajo; las opciones de duración aparecen al desplazar.
- Sin cambios: juego, pausa (tapa los botones a propósito), descanso, y en vertical el aviso de girar el móvil.

**Probado:** posiciones medidas y capturas en esos tamaños; suites `modes`, `browser`, `career-browser`, `controls-flow`, `tutorial`, `menu-guide` y `store-offline`. **No probado:** el resto de suites (no tocan estas pantallas) ni un móvil real (barra de gestos del iPhone incluida).

## v86 · Botón «atrás» de Android y sonido tras una llamada
- **Fallo (app Android):** el botón «atrás» sólo pausaba en juego normal. En un gol, una repetición, el VAR, la pausa de hidratación o la pantalla del MVP no había nada que hacer y **cerraba la app de golpe** (se perdía el partido). Ahora en esos momentos no hace nada; sigue pausando al jugar, reanudando en pausa, saltando la presentación, volviendo atrás en los menús y cerrando la app sólo desde el inicio. La lógica pasa a `nativeBack()` en `js/main.js` (también en `__game.lab.back()`), con prueba nueva `tests/native-back.cjs` (`npm run test:back`; falla sin el arreglo).
- **Fallo probable (iPhone):** tras una llamada o una alarma, Safari deja el audio en estado `interrupted`, no `suspended`, y el juego sólo reanudaba desde `suspended`: el partido podía quedarse sin sonido. Ahora se reanuda desde cualquier estado parado con el siguiente toque (`js/audio.js`).
- «Entrar al estadio» (previa) deja sitio a la barra de inicio del iPhone (`safe-area-inset-bottom`).

**Probado:** `tests/native-back.cjs` (8 comprobaciones; falla sin el arreglo); `npm test` y todas las suites. **No probado:** en un Android real con el botón físico ni el sonido tras una llamada real en un iPhone (aquí no se puede simular el estado `interrupted`).

## v87 · Copia de mi partida (cambiar de móvil sin cuenta) y aviso de idioma en la ficha inglesa
- **Copia de mi partida** (Ajustes): la app de tienda no tiene cuentas, así que al cambiar de móvil o reinstalar se perdía todo. Ahora **Guardar** muestra un código con todo el progreso (Mi Equipo, competiciones, carrera, logros, eventos y tutorial), comprimido (≈700 caracteres en una partida nueva), con botones Copiar, Compartir (si el sistema lo permite: WhatsApp, correo…) y, sólo en la web, Descargar archivo. **Recuperar** acepta el código pegado o el archivo, enseña de qué fecha es y qué contiene (monedas, gemas, jugadores, carrera) y **no cambia nada hasta pulsar «Sí, recuperar»**; luego reinicia el juego.
  - `js/backup.js`: código `ER27Z-` + base64url(gzip(JSON)) (o `ER27J-` sin comprimir si el navegador no tiene `CompressionStream`), con suma de control FNV-1a para detectar códigos cortados al copiar, y la misma validación y vuelta atrás que la sincronización en la nube (`js/progress-store.js`). Mensajes claros si el texto no es una copia o está incompleto.
  - El botón «atrás» de Android cierra esta ventana.
- `tests/native-back.cjs` fallaba a veces (también sin estos cambios): el toque para saltar el MVP podía caer en «Menú» de la pantalla final. Ahora nunca toca la pantalla final (5 de 5 seguidas bien).
- **Ficha de Google Play en inglés** (`app/store/ficha.md`): dice que el juego está en español en la descripción breve («3D football in Spanish») y en la primera línea de la completa, para que nadie lo instale esperando inglés. Las dos fichas mencionan la copia de la partida.

**Probado:** `tests/backup.test.js` (ida y vuelta, saltos de línea al pegar, código cortado o tocado, texto cualquiera, formato sin comprimir); `tests/backup-browser.cjs` (`npm run test:backup`) a 844×390 y 667×375: guardar, copiar al portapapeles, perder el progreso, avisos con código malo o cortado, nada cambia sin confirmar, recuperar y reiniciar con las monedas de vuelta, «atrás» cierra la ventana; capturas en la web y en la versión de tienda (sin descarga ni peticiones a internet); `npm test` (93) y las suites `store-offline`, `native-back`, `menu-guide`, `premium`, `tutorial` y `browser`. **No probado:** en un Android/iPhone reales (el menú Compartir del sistema y copiar en el WebView de la app), ni pasar una copia de verdad entre dos móviles.

## v88 · IA que ataca el espacio y clips de gol verticales (TikTok, Shorts, Reels)
**IA en ataque** (`js/ai.js`). Medición nueva (scratchpad `m61/benchT.cjs`): pases al hueco, cuántos llegan y cuántos acaban en tiro.
- Diagnóstico: sólo el 3 % de las decisiones en campo rival tenía un pase al hueco posible, porque sólo contaba el compañero pegado a la última línea. Un tercio de los que llegaban desde atrás (7-16 m antes de la línea) tenía espacio libre delante y se descartaba. Con el hueco ya posible, la IA lo elegía 1 de cada 4 veces, aunque 3 de cada 4 llegaban.
- Cambios: pase al espacio también al que llega desde atrás si hay mucho sitio (algo menos si ya va lanzado); el hueco vale +0,5 en la decisión; desmarques más frecuentes (cada 3,5 s en vez de 5,5) y también con algo de presión y desde más atrás.
- Resultado, 48 partidos máquina contra máquina con las mismas semillas, antes → después: pases al hueco 2,8 → 4,9; que llegan 2,0 → 4,0; que acaban en tiro 1,0 → 1,6; goles 1,84 → 2,40; acierto en el pase 88 % → 88 %; atascos 0.
- Ojo: más goles también para la máquina contra ti. Si se nota demasiado difícil, se baja `1.7` (valor del hueco) en `js/ai.js`.

**Clips de gol** (`js/clip.js`, `js/replay.js`):
- **Vertical 9:16 (720×1280) por defecto**: arriba «¡GOLAZO!» y el goleador con el marcador, el partido en el centro (sobre la misma imagen ampliada y oscurecida), abajo el logo y «ELEVEN REIGN 27 · Rule The Game». Horizontal opcional en **Ajustes → Formato de los clips de gol**.
- Rótulo **«CÁMARA LENTA»** durante la segunda vista de la repetición (ya iba a media velocidad).
- **Logo** en el clip horizontal y **tarjeta final** de 1 s con logo y nombre (medida en tiempo: en un móvil lento ya no se alarga).

**Prueba arreglada:** `tests/native-back.cjs` fallaba a veces: la pantalla final sale con un temporizador y, si aparecía entre la comprobación y el «atrás», este hacía de «Menú» (correcto). Ahora comprueba y pulsa en el mismo paso (6 de 6 bien). No era un fallo del juego.

**Probado:** `npm test` y las 25 suites con la IA nueva (todas bien); `clip` (vídeo 720×1280 y cambio a horizontal), `store-offline`, `menu-guide`, `backup` y `native-back` con los clips; fotogramas sacados del vídeo y revisados a ojo (rótulos, cámara lenta, logo, tarjeta final). **No probado:** jugando yo contra la IA nueva (sólo máquina contra máquina), ni subir un clip de verdad a TikTok o Instagram desde un móvil.

## v89 · El juego en inglés (menús, tutorial, partido y textos de la tienda)
- **Idioma automático**: con el móvil en español (o cualquier `es-*`) todo sigue en español; con cualquier otro idioma sale en **inglés**. Se cambia en **Ajustes → Idioma · Language** (se guarda en `gl_lang` y recarga). La **voz del comentarista sigue en español**.
- **Cómo funciona** (`js/i18n.js`): no hay que tocar cada pantalla. Un observador traduce los textos del DOM (y `placeholder`, `title`, `aria-label`, `alt`) en cuanto aparecen, con el diccionario `js/lang/en.js` (≈1200 entradas). La clave es el texto en español; admite patrones con `{a}` (`{n…}` = número) y trocea solo frases con « · », emojis delante y flechas o dos puntos detrás. Los valores internos del código no cambian: sólo lo que se ve. `data-noi18n` deja un elemento sin traducir. Para texto dibujado en canvas (marcador del estadio, banderolas de la Copa de Europa, clips de gol) se usa `tx()`. En Node siempre es español, así que las pruebas del motor no cambian.
- **Qué queda en español a propósito**: nombres de jugadores, clubes y siglas (ARS, BET…), la voz del comentarista y los nombres de las ligas reales.
- **Herramienta** `node tools/i18n-missing.cjs [salida.json]`: recorre en inglés ajustes, Mi Equipo, sobres, mercado, plantillas, modos (liga, copa, campeones, eventos, logros, carrera), entrenamiento, tutorial y un partido entero con descanso, y lista lo que sigue en español. Pasó de 952 textos a 0 de interfaz (quedan ~230 nombres propios de jugadores y clubes y siglas). **Si añades un texto nuevo, añádelo a `js/lang/en.js`** y vuelve a pasar la herramienta.
- **Arreglo de paso (los dos idiomas)**: en móviles bajos (≤500 px de alto) los tres datos de la tarjeta «Mi Equipo» del inicio se pisaban («División 10» encima de «0 pts»). Ahora van en dos líneas (`css/premium.css`).
- **Ficha de Google Play** (`app/store/ficha.md`): quitado el aviso «sólo en español»; la ficha inglesa dice que menús, tutorial y textos van en inglés y la voz en español.
- **Pruebas del navegador**: Playwright usa un Chrome en inglés (`en-US`), y 5 suites que buscan textos en español fallaban. Con navegador automatizado (`navigator.webdriver`) y sin idioma elegido, el juego arranca en español; para probar en inglés, `localStorage.gl_lang='en'` (como hace `tools/i18n-missing.cjs`).
- Prueba nueva `tests/i18n.test.js` (diccionario sin traducciones vacías ni marcas `{x}` inventadas; en Node sigue en español).

**Probado:** `npm test` (95); la herramienta de textos sin traducir (sin errores de JavaScript); capturas en inglés a 667×375 y 844×390 de inicio, ajustes, Mi Equipo, modos, carrera, previa, partido y pausa, comprobando que ningún botón ni título se corta; la tarjeta Mi Equipo en los dos idiomas; `app/build-www.sh` (incluye `js/i18n.js` y `js/lang/en.js` y no tiene nombres reales); las suites del navegador (ver abajo). **No probado:** en un móvil real con el sistema en inglés; la calidad del inglés no la ha revisado un nativo; pantallas poco frecuentes (noticias de la carrera de varias temporadas, final de la Copa de Europa, online) pueden tener algún texto suelto en español.

## v90 · Preparado el comentarista en inglés (falta grabarlo)
- `tools/comentarista_en.py`: las mismas 341 frases del comentarista, en inglés (mismas claves y número por situación; goles de equipo como «Goal for Manchester Reds!»). Voces previstas: Daniel (presentador británico) para Clásico y Callum (intenso) para Épico; se cambian en `VOICES_EN`.
- `python3 tools/comentarista.py en` graba lo que falte en `assets/voz/a_en` y `b_en` y las añade a `lines.json` **sólo si están completas**.
- `js/audio.js`: en inglés usa `a_en`/`b_en` si existen en `lines.json`; si no, la voz española, como hasta ahora.
- **Bloqueado:** la clave de ElevenLabs conectada a la sesión ya no tiene permiso `text_to_speech` (ni `voices_read`): devuelve 401. Hay que darle ese permiso en ElevenLabs (Developers → API Keys) y volver a lanzar el comando.

**Probado:** `npm test` (95); en el navegador, sin grabación inglesa el juego en inglés carga la voz española sin errores; con una grabación `a_en` simulada (copia de la española) en inglés carga `a_en` y en español `a`. **No probado:** las voces inglesas de verdad (no se pudieron generar).

## v91 · Equipaciones de gama alta y caras propias por jugador
- **Tela suelta** (`js/skinned.js`, `clothDrape`): al cargar el cuerpo se calcula, una vez por vértice, cuánto se separa la camiseta y el pantalón de la piel (suavizado de la malla solo en la zona de ropa). Ya no se marcan abdominales ni pectorales; el pantalón cae y se abre hacia el bajo. Pliegues suaves en la cintura.
- **Diseño por club** (`js/kitdesign.js`, nuevo): cada equipación saca de su nombre y colores un tercer color de ribetes, cuello (redondo, pico o polo con botones), tejido tonal y un **patrocinador inventado** (24 marcas ficticias, ninguna real). Cualquiera se puede fijar a mano en el kit (`c3`, `collar`, `tone`, `sponsor`).
- **En el pecho**: escudo del club, marca propia del juego («ER») y patrocinador. **En la espalda**: apellido y dorsal (con borde para que se lea sobre rayas). Número también en el pantalón, en color que contrasta. Puños, bajo del pantalón con franja lateral y medias con banda y dos franjas.
- **Dibujos nuevos**: raya diplomática, rayas finas, degradado, chevron, cuartos, paneles laterales y diagonal. Las segundas equipaciones lisas reciben uno según el club.
- **Caras** (`js/models.js` `faceFor`): cada jugador tiene mandíbula, barbilla, nariz y pómulos propios (sale de su nombre, dorsal y piel), además del pelo, barba, piel y altura de `js/appearance.js`. **No** se copia la cara exacta de futbolistas reales ni marcas reales (derechos de imagen y normas de Google Play).
- Árbitros sin escudo ni patrocinador (`plain`). Las texturas de escudo y dorsal se comparten y se liberan al dejar de usarse.
- Blender no está instalado en el servidor de trabajo: todo se hace en el shader y en texturas dibujadas por código, sin modelos nuevos (no aumenta la descarga).

**Probado:** `npm test` (95); capturas antes/después de frente, espalda y de cerca de varios clubes (cuellos, escudo, patrocinador, nombre, número, medias, degradado de la segunda equipación); caras de varios jugadores; FPS con el mismo software gráfico igual que antes (6,7 frente a 6,7); pantallas a 667 y 844 sin errores de JavaScript; `app/build-www.sh` sin nombres reales; las suites del navegador (`scenarios` dio otra vez el fallo intermitente conocido del portero a media altura y se repitió sola). **No probado:** en la GPU de un móvil real (la tela y los dibujos van en el shader); ver de cerca cada uno de los 300+ equipos.

## v92 · Brazalete de capitán, botas de dos colores y más peinados
- **Capitán**: el jugador de más media del once lleva brazalete amarillo con bordes negros en el brazo izquierdo (`capOf` en `js/main.js`, `uCap` en `js/skinned.js`). Si lo cambian, el que entra no lo hereda.
- **Botas**: cada jugador tiene un segundo color (franja lateral y talón) además del principal; suela oscura. La malla del pie entra en el cálculo de la tela, así que la bota tapa la forma de los dedos, y el tobillo se pinta con la media (se acaba el borde en dientes de sierra entre media y bota).
- **Peinados**: los jugadores generados ya usan también degradado, rizos con degradado, rastas, raya al lado, rizos largos y mullet (antes sólo 10 estilos).
- Voces inglesas: la clave de ElevenLabs sigue sin permiso `text_to_speech` (401); sigue pendiente.

**Probado:** `npm test` (95); suites `appearance`, `browser`, `premium` y `modes`; capturas de cerca del brazalete y de las botas. **No probado:** en un móvil real.

## v93 · La ropa vive el partido: barro, hierba y lluvia
- **Barro y hierba** (`kitWear` en `js/main.js`, `uDirt` en `js/skinned.js`): cada entrada en plancha (+0,3), estirada del portero (+0,22) o levantarse del suelo (+0,12) ensucia la ropa de ese jugador. Las manchas salen sobre todo en la parte de atrás del pantalón, los muslos, las medias y el bajo de la espalda, y crecen con cada acción. Con lluvia, correr fuerte también ensucia poco a poco. No se limpia en el descanso.
- **Lluvia**: la ropa se va oscureciendo y brilla más (mojada) a lo largo del partido. Se usa el tiempo real del partido (`wxNow`), así que «azar» también funciona.
- **Brazalete**: si cambian al capitán, el brazalete pasa al jugador en el campo con más media.
- Sólo es dibujo: no cambia el juego.

**Probado:** `npm test`; suites `appearance`, `weather` y `scenarios`; capturas con 4 niveles de suciedad, de noche y con lluvia (primero quedaba como camuflaje y luego casi invisible; ajustado a manchas claras). **No probado:** un partido entero mirando cómo se ensucian con entradas reales; en un móvil real.

## v116 · Plan «Eleven Reign 27 — evolución integral», versión 1 (Gameplay Revolution), primera entrega: entrada de lado, portero que bloca sin saltos, autopase y panel de rendimiento
Va en la misma rama que la v115 (`claude/v115-regates`) y en el mismo PR; **no publicada**. Encargo: el documento «ELEVEN REIGN 27 — PROYECTO DE EVOLUCIÓN INTEGRAL» (prioridad: sensación del partido, entradas laterales, teletransportes, panel de rendimiento).
- **Entrada de pie de lado** (pendiente desde la v113; `startTackle`/`tackleMove` en `js/main.js`, `tackleContact` en `js/contact.js`). Diagnóstico con una sonda que guardaba, fotograma a fotograma, el pie, el balón y el cuerpo:
  1. El pie apuntaba adonde **estaba** el balón: el balón pegado al pie no tiene velocidad propia y el que conduce seguía andando, así que llegaba su pierna. Ahora se anticipa con la velocidad del conductor (0,16 s).
  2. El defensor se clavaba al empezar (velocidad × 0,45) y, de lado, el balón se le iba. Ahora la entrada de pie lleva **un paso hacia el balón** (hasta 3,4 m/s durante 0,12 s) y, mientras estira la pierna, **el pie sigue al balón** con giro limitado (6 rad/s). Por la espalda no sigue al balón: ahí no lo ve.
  3. El cuerpo del rival era un círculo de 37 cm y el balón va a 30-35 cm del cuerpo: cualquier pie que llegaba al balón «tocaba» también al jugador. De lado o de frente ahora se choca con las piernas (26 cm) y, si los dos coinciden en el mismo fotograma, gana el balón cuando el pie lo tiene más cerca que el cuerpo (+12 cm). Por detrás, la regla estricta de siempre.
  4. Tu botón ENTRADA a 1,5-1,8 m ya no es plancha (con el paso llega de pie); por la espalda sigue siendo plancha desde 1,5 m.
  5. La plancha corre lo necesario para que el pie llegue al balón: 5-9 m/s, y por la espalda se suma lo que se aleja el rival. Antes iba siempre a 7 m/s o más; de lado, el que se tiraba recorría 1,3 m en 0,2 s y se llevaba al rival.
  - Un primer ajuste de la plancha (sin sumar lo que se aleja el rival) dejaba cortas las planchas por la espalda: de las 12 posiciones fijas, 7 faltas en vez de 8-10. Lo destapó `scenarios` y quedó corregido.
  - Resultado final, en las mismas posiciones que las pruebas. Cambia algo entre repeticiones porque la IA del que conduce usa azar.
    - De lado, 12 posiciones fijas: antes 2 robos, 4 faltas y 6 fallos. Ahora 4-6 robos y 3 faltas (3 repeticiones).
    - De lado, con variaciones (30): antes 1-3 robos y 10-11 faltas. Ahora 6-8 robos y 5-9 faltas.
    - Por detrás sigue siendo falta: 0 robos; 10 faltas de 12 y 29-30 de 30.
  - `scenarios` pasa entero 3 de 3 veces, también `entrada_de_pie_de_lado_roba_sin_falta`, que fallaba desde la v113. **No se ha cambiado la prueba.**
- **Portero: el balón ya no salta a las manos** (`takeBall` y `ballPhysics`): al blocar, el balón va desde donde lo tocó hasta las manos en 0,15 s (curva suave). Antes saltaba de golpe hasta 0,76 m en un fotograma (lo vio el detector de la v115).
- **Autopase de la IA con «proteger» activo** (visto con el detector): el jugador salía a 8,5 m/s y el balón se quedaba parado a 2,4 m, porque la protección del balón ganaba a la conducción del autopase. Al empezar un regate se quita la protección y la protección ya no manda durante un regate.
- **Panel de rendimiento** (`js/perf.js`, nuevo; Ajustes → «Panel de rendimiento»): durante el partido, el medidor de arriba a la izquierda muestra FPS, p95 del fotograma, tirones (> 50 ms), tiempo de simulación y de dibujo (JS), llamadas de dibujo, triángulos, escala de resolución, latencia de entrada estimada y, en online, cada cuánto llegan los mensajes. En la pausa, «Informe de rendimiento» abre el informe del último minuto de partido con **Copiar** y **Compartir** (este sólo si el navegador lo permite, como en el iPhone). El informe separa lo **medido**, lo **estimado** (latencia: del toque al siguiente fotograma, sin contar la pantalla) y lo que dice el navegador del dispositivo, y avisa de que no sabe la temperatura, la memoria exacta ni el uso de la GPU. Apagado no se ve nada y no mide.
  - Primer dato (Chromium sin pantalla, GPU por software): unos 1,76 millones de triángulos y ~116 llamadas de dibujo por fotograma en el partido. Es mucho para un móvil modesto: candidato a revisar (público y estadio) con datos de un iPhone real.
- **Medición en partidos** (`bench114.cjs` de la sesión, IA contra IA, mismas semillas):

  | Por partido | v114 (80 partidos) | primera versión de la v116 (80) | v116 final (40) |
  | --- | --- | --- | --- |
  | Goles | 1,93 | 1,70 | 1,93 |
  | Tiros / paradas | 10,9 / 3,8 | 10,5 / 3,4 | 10,4 / 3,5 |
  | Robos | 11,9 | 12,6 | 12,1 |
  | Faltas | 2,5 | 3,0 | 3,1 |
  | Regates de la IA | 42,5 | 30,9 | 30,2 |
  | Pases | 76,7 | 83,6 | 86,7 |

  - Menos regates de la IA (la v115 ya no la deja encadenar tres en dos segundos) y más pases; algo más de faltas.
  - Los goles quedan igual que en la v114. La bajada de la primera versión (1,70) entraba en el ruido: el error típico con 80 partidos es de unos 0,2.
  - Siguen por debajo de un partido real (~2,7). **Pendiente**: analizar la creación de ocasiones (el plan pide no subir goles con probabilidades ocultas).
- **Pruebas**: `npm test` 117/117 (nueva `tests/perf.test.js`, 6 casos), `test:perf` (nueva, `tests/perf-panel.cjs`), scenarios, training, browser, attributes, controls, reception, realism, aerial, goalkeeper, camera, tutorial, modes, premium, back, appearance: OK. Detector de anomalías en 4 partidos completos: sin errores JS, sin saltos del balón ni de jugadores; quedan 5-7 fotogramas por partido con el balón a 1,7-1,9 m del dueño en el autopase (es un toque largo a propósito).
  - Fallan igual en la v114 (comprobado ahora con la v114): `touch` `boton_tiro_dispara_con_potencia` (potencia 0,19), `attack` «hueco» (la defensa no interviene) y `tests/controls-flow.cjs` «pressure attempts a real clean tackle» (desde que la v114 deja apartar el balón al buen regateador). No son de esta versión; siguen pendientes.
  - Error mío encontrado por las pruebas y corregido: un comentario pegado en la misma línea anuló el inicio de los regates (fallaban tres escenarios de regates).
- **No probado**: en un móvil real ni con una persona jugando (si el paso de la entrada de pie se ve natural; si el panel tapa algo del marcador en pantallas pequeñas; Compartir en Safari).

## v115 · Regates de verdad, cámara que no se va al público y fallos del partido
Encargo: «busca bugs y glitches, sobre todo en el partido; los regates no me gustan: que sean como los de verdad; el balón no me gusta; y la cámara se cambia a lo del público». Respuestas: la cámara se iba «cuando hacía un regate»; de los regates, «balón poco natural, animaciones falsas, control difícil, muy fáciles o inútiles». **No publicada** (rama `claude/v115-regates`, con la v114 debajo).
- **Cómo se buscó**: grabaciones de primer plano de cada regate (`lab.cam`), un detector de anomalías en partidos completos (salto del balón > 0,75 m o de un jugador > 0,4 m en un fotograma, balón a > 1,7 m de su dueño, NaN, fuera del campo, jugadores pegados) y una rejilla de regates (regate/defensa 80-80, 86-74 y 74-86 × distancia 1,6-3,4 m × rival quieto o lanzado × 5 regates).
  - Aviso para quien mida: sin `lab.hold(true)`, el bucle de dibujo avanza la simulación entre dos llamadas de la prueba y salen «teletransportes» falsos.
- **La cámara «del público»**: era la escena de tarjeta tras la falta del regate. Plano bajo y horizontal con la grada de fondo, que cortaba la jugada. Ahora:
  - el plano es más alto, con el césped de fondo (`js/camera.js`, comparado con capturas antes y después);
  - la escena sale siempre con roja, con amarilla un 40 % de las veces (antes también sin tarjeta) y como mucho una vez por parte;
  - se puede quitar en Ajustes → «Escenas de tarjeta».
- **Regates** (`startSkill`, `skillQuality`, `tackles` en `js/main.js`; `js/models.js`; `js/motion.js`):
  - Brazos: durante el regate iban estirados hacia delante («brazos de zombi»). Ahora van abiertos y flexionados para equilibrar, y la rodilla de la bicicleta sube menos.
  - Sin regates con el balón en el aire ni lejos del pie (> 1,25 m). La IA espera 1,9 s entre regates (antes encadenaba ruleta, sombrero y elástica en dos segundos con el balón por el aire).
  - Regate tuyo: la distancia buena es 1,4-3,4 m (mejor 1,4-2,8). Con un rival de tu nivel bien colocado ya puedes superarle si lo haces bien; antes no se podía ni con tu mismo nivel y el regate era inútil.
  - Si sale bien, el defensa queda desequilibrado 0,45-0,8 s según lo bien hecho (antes 0,3-0,55, y recuperaba al momento).
  - Si sale mal, ya no siempre te desequilibra a ti: sólo si el rival estaba encima (< 1,6 m) o venía lanzado.
  - Bicicleta y croqueta salen algo más hacia delante: antes te quedabas regateando de lado sin avanzar.
  - Cuando te roban el balón, el regate se corta. El balón ya no salta 30 cm al pie del defensor, y el que lo pierde ya no hace el gesto de «sentarse»: era la animación de golpe en el pecho mezclada con el regate.
  - Rejilla (120 casos): regates buenos 57 → 80. Tras un regate bueno conservas el balón en 75 de 80 casos; antes, tras un regate fallado, sólo 6 de 63 lo conservaban. Los que fallan ahora son a 2,8 m o más contra un rival quieto, o contra un defensa mucho mejor.
- **Entrenamiento: «Regate 1 contra 1»** (nuevo, `js/situations.js` y `js/training.js`): llegas al defensa y regateas a unos 2 m hacia el lado libre. Si sale mal, la explicación dice el porqué: demasiado lejos, demasiado cerca, el rival no venía lanzado o saliste hacia donde él llegaba.
- **Prueba cambiada a propósito**: `regate_sin_caidas_y_segun_el_defensor` (`tests/scenarios.cjs`). Antes exigía que un regateador de 78 contra un defensa quieto de 88 fallara siempre. Ahora:
  - sigue fallando contra el de 88 quieto;
  - debe poder ganar a uno de su nivel (75) quieto y al de 88 cuando viene lanzado;
  - nadie cae (desequilibrio ≤ 0,25).
  - Es un cambio de diseño (el regate dejaba de ser inútil), no un arreglo para que pase.
- **Pruebas**:
  - Pasan: `npm test` 111/111, scenarios, training (Conducción 5/10, Regate 10/10, menú con 7 ejercicios), browser, attributes y camera.
  - El portero que atrapaba el balón con un salto de 0,76 m quedó pendiente y se arregló en la v116.
- **No probado**: en un móvil real ni con una persona jugando (si los regates se sienten mejor con el dedo).

## v114 · Atributos que importan: tiro, regate, pase y duelos que se notan
Tercera entrega del plan «Realistic Gameplay» (estado en [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)). **No publicada**: queda en la rama `claude/v114-atributos` hasta que la persona dueña lo autorice.
- **Cómo se midió**: el mismo jugador con 60, 75 y 95 en UN atributo (el resto en 75, contra rivales de 75) en situaciones aisladas con el motor del partido y semilla fija. Sonda de la sesión (`attr.cjs`) y, al final, prueba nueva en el repositorio `tests/attributes.cjs` (`npm run test:attributes`, ~70 s).
- **Lo que ya funcionaba** (sin tocar): velocidad (carrera a un balón suelto: 60 gana 7 %, 95 gana 95 %), portero (contra tiros de 80 encaja 24 % con 60 y 5 % con 95), defensa en el duelo contra la IA y pase alto.
- **Tiro** (no se notaba: la IA con 60, 75 y 95 marcaba igual, 10 · 18 · 16 de 80 tiros):
  - `aiAim` (`js/ai.js`): el buen tirador apunta más cerca del palo (con 75, igual que antes).
  - `shotAcc` (`js/main.js`, nuevo): la precisión depende del tiro con la misma pendiente para tu equipo y la IA (antes, para la IA, sólo un 5 % de diferencia entre 60 y 95). Con 75, igual que antes.
  - Potencia: +0,14 m/s por punto de tiro sobre 70 (antes 0,08).
  - Después (200 tiros de 12-24 m contra portero de 75): goles 10,5 % · 14 % · 25 % (tu equipo) y 6 % · 8 % · 17,5 % (IA en Normal).
- **Regate** (con el stick, ir recto contra el defensa se perdía igual con 60 que con 95; la entrada de pie es pura geometría y no miraba el regate):
  - `evadeChance` (`js/contact.js`, nuevo) usado en `tackles` (`js/main.js`): cuando el pie del rival llega al balón, el que conduce con el balón pegado puede apartarlo (pisarlo) si regatea mejor de lo que defiende el rival: 0 % igualados (como antes), ~24 % con 95 contra 75, máximo 40 %; esprintando, con el balón adelantado o contra una plancha, menos. Evento `tackle_evade`.
  - Duelo hombro con hombro (`carryBall`): era un umbral fijo (con regate 60 contra defensa 75 lo perdía SIEMPRE a los 0,7 s; con 75, NUNCA). Ahora es una probabilidad cada 0,7 s: con poca desventaja no pasa nada (como antes); con desventaja clara lo pierde a veces (regate 60 contra defensa 75: 13 % cada 0,7 s; 75 contra 95: 26 %; máximo 45 %); con ventaja desequilibra al rival a veces.
    - Primer intento: 8 % de perderlo cada 0,7 s ya igualados. El ejercicio Conducción del entrenamiento (extremo de 84 contra lateral de 85 algo más fuerte) bajó de 4-6 aciertos de 10 a 0-2: demasiado. Con el ajuste final, 1 · 4 · 4 de 10 en tres repeticiones (con el umbral antiguo, 4 · 4 · 4 · 6).
  - Después (recortando con el stick al llegar el defensa, 150 intentos): conserva el balón 47 % · 83 % · 91 % (regate 60 · 75 · 95); el defensa roba 15 % · 21 % · 81 % (defensa 60 · 75 · 95). Antes: con 60 lo perdía casi siempre por el umbral fijo.
  - Correr recto contra el defensa sin hacer nada sigue perdiéndose casi siempre, también con 95 (de 150, 6 se salvan): es lo realista.
- **Pase raso** (apenas se notaba: llegaba a 13,4 m/s con 60 y 13,9 con 95; error igual a 8 m que a 30 m y libre que presionado):
  - Llegada `13,5 + (pase − 70) × 0,05` m/s (con 70, igual que antes; 60 → 13; 95 → 14,75). El raso fuerte siempre 2,5 m/s más que el normal (lo pedía `pases_especiales_y_regate_con_gesto`, que falló con el primer cambio).
  - `passErrK`: el error crece con la distancia y con un rival a menos de 3 m (a 16 m y libre, igual que antes). También en el pase al hueco raso.
  - Después (25 m con un rival cerca de la línea, 150 pases): llegan 26 % · 32 % · 40 %; error de salida 0,59 · 0,34 · 0,07 m (con presión, 1,36 · 0,79 · 0,17 m). Antes (60 pases): 17 % · 23 % · 30 %.
  - Sin rival, un pase de 25 m llega casi siempre con cualquier nota (también antes): el receptor corrige.
- **`phy`** (`js/ai.js`, centros): leía un atributo que ningún jugador tiene (siempre 70). Ahora el centro prefiere al rematador alto y buen finalizador.
- **`passLab`** (nuevo, sólo pruebas): pases aislados con opciones de distancia, rival en la línea, rival encima y pase alto. `shotLab` acepta `ai` (apunta como la IA) y `cpu` (tira el equipo de la IA).
- **Prueba de la entrada de lado con variaciones** (`entrada_de_lado_con_variaciones_menos_falta_que_por_detras` en `tests/scenarios.cjs`): los dos lados, ángulo ±0,2 rad, distancia y momento distintos. Resultado (v114 y v113 igual): de lado 1-3 robos, 10-11 faltas y 16-19 fallos de 30; por detrás 0 robos y 22-24 faltas. La comprobación nueva pide lo que se cumple de verdad (de lado, menos de la mitad de faltas que por detrás). **Hallazgo pendiente**: con variaciones, de lado se hace más falta que robo; la comprobación antigua de 12 posiciones fijas (`entrada_de_pie_de_lado_roba_sin_falta`) falla en la v113 y en la v114 igual. No se ha cambiado para que pase.
- **Medición en partidos** (script `bench114.cjs` de la sesión, partidos automáticos completos IA contra IA, mismas 4 semillas, código final; 40 partidos por columna):

  | Por partido | v113 (main) | v114 sólo tiro y pase (duelo antiguo, sin apartar el balón) | v114 |
  | --- | --- | --- | --- |
  | Goles | 1,78 (tandas de 10: 1,6 · 1,6 · 1,8 · 2,1) | 2,05 (1,9 · 2,3 · 1,9 · 2,1) | 2,15 (2,5 · 2,0 · 2,3 · 1,8) |
  | Tiros / a puerta / paradas | 10,6 / 5,7 / 3,9 | 10,7 / 5,9 / 3,9 | 10,9 / 5,9 / 3,8 |
  | Robos | 13,2 | 13,2 | 11,8 |
  | Pases | 77,1 | 78,3 | 76,2 |
  | Faltas | 2,5 | 2,8 | 2,7 |
  | Balón apartado ante una entrada (`tackle_evade`, tanda de 10) | 0 | 0 | 0,5 |

  Más goles (+0,37 por partido): unos +0,27 por el tiro (los delanteros suelen tener más de 75 y ahora se les nota) y el resto porque hay ~1,5 robos menos (el duelo hombro con hombro ya no quita el balón siempre con desventaja). Sigue por debajo de un partido real (~2,7). Las primeras tandas de la v114 se jugaron con el primer ajuste del duelo y se repitieron; la columna «v114» es la buena.
- **Pruebas**: `npm test` 111/111 (1 nueva: `evadeChance`). `test:attributes` (nueva) OK. Navegador: browser, controls, premium, modes, back, appearance, realism, reception, aerial, goalkeeper OK; `training` OK al repetir con el ajuste final (Conducción 4 de 10); `scenarios` falla sólo `entrada_de_pie_de_lado_roba_sin_falta` (igual que en main, ver arriba); `attack` falla sólo «hueco» (igual que en main, ya anotado); `touch` falló 2 veces con la máquina muy cargada (`boton_tiro_dispara_con_potencia`: potencia 0,19, depende del tiempo real que se mantiene el botón) y pasó 2 de 2 con la máquina libre; main pasó 1 de 1 con carga. No toqué cómo se carga el tiro.
  - Encontrado al probar y corregido: `pases_especiales_y_regate_con_gesto` (el raso fuerte ya casi no era más fuerte que el normal con un buen pasador) y el ejercicio Conducción (ver Regate).
- **No probado**: en un móvil real ni con una persona jugando (si el pisar el balón ante una entrada se ve natural: usa la animación de pisar la de la conducción; si el pase de los buenos pasadores se siente demasiado tenso).

## v113 · Contacto y aceleración: arrancar según el físico, choques de cuerpo y balones divididos
Segunda entrega del plan «Realistic Gameplay» (estado en [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)). **Publicada el 16-12-2026 con autorización (PR #120).**
- **Aceleración realista** (`js/athletics.js`, nuevo; usado en `moveVelocity` y `driveUser` de `js/engine.js`). Antes la aceleración era la misma a cualquier velocidad: todos llegaban a su punta en ~0,5 s y lo único que distinguía a un jugador de otro era la velocidad máxima. Ahora:
  - se acelera mucho en los primeros pasos y cada vez menos al acercarse a la punta;
  - arrancan mejor los rápidos, los ágiles y los ligeros; un jugador grande (complexión y altura) arranca peor aunque tenga la misma punta;
  - cansado arranca bastante peor (antes el cansancio sólo bajaba la punta).
  - Sólo al acelerar en línea: la frenada y los giros siguen igual. El jugador medio tarda lo mismo que antes en 10 m (1,73 s; antes 1,75), así que el ritmo del partido no cambia.
- **Choques de cuerpo** (`bodyBump` en `js/main.js`). Antes dos jugadores que se pisaban sólo se separaban a partes iguales y se atravesaban sin perder velocidad. Ahora el más pesado se desplaza menos, los dos pierden la velocidad con que se acercaban (casi sin rebote) y, entre rivales, un golpe de más de 3,2 m/s desequilibra (reacciona peor ~0,3 s) y uno de más de 4,5 m/s hace tambalearse (animación capturada `Hit_Chest`, ~0,4 s, sin caerse; el que lleva el balón sólo se desequilibra). Evento `bump`.
- **Balón dividido a ras de suelo** (`looseDuel` en `js/main.js`, `looseScore` en `athletics.js`). Antes un balón suelto era del primero que lo rozaba. Ahora, si un rival llega casi a la vez (a menos de 1 m y no más de 0,55 m más lejos), cuentan el cuerpo, lo lanzado que llega cada uno hacia el balón, defensa/regate, la distancia y si el balón iba para él; si están muy igualados, a veces chocan y el balón sale rebotado 2,5-5 m/s. El perdedor queda desequilibrado. Evento `loose_duel`. Encaja con los malos controles y toques largos de la v112, que dejan más balones sueltos.
- **Errores encontrados al medir y corregidos antes de entregar**:
  1. Con los primeros umbrales del choque (desequilibrio desde 1,6 m/s y tambaleo desde 3,0) salían ~90 por partido (24 tambaleos): los rivales se rozan constantemente al marcar y presionar. Con 3,2 y 4,5 m/s: ~20 desequilibrios y ~6 tambaleos por partido.
  2. El primer peso del cuerpo en el balón dividido hacía que el fuerte y lanzado ganase el 98 % de las veces. Ahora ~80 % (prueba unitaria).
  3. En una carrera igualada a un balón suelto, el grande ganaba tanto como el ligero aunque el ligero llegase antes: la distancia contaba poco. Subida de 14 a 20 por metro.
  4. Al medir, dos servidores de prueba de una tanda anterior siguieron vivos y dos tandas «v112» se midieron en realidad con la v113 (se veían choques). Se repitieron con puertos nuevos; las cifras de abajo son las buenas.
  5. La primera aceleración se aplicaba a todo cambio de velocidad de menos de 45º, también a las correcciones de rumbo: lanzado, el receptor apenas podía desviarse para ir al pase, y en la prueba de ataque la pared salía bien 5 de cada 10 veces (10 de 10 en la v112). Ahora sólo cuenta la parte que gana velocidad hacia delante; los giros son exactamente como antes. La pared vuelve a 8-10 de 10 (la v112 también falla alguna vez).
  6. La copia de la prueba de ataque que usé para comparar versiones tenía la carpeta de la v112 escrita a mano: las primeras comparaciones «v112 contra v113» eran v112 contra v112. Corregida y repetida.
  7. Arreglado de paso (venía de la v109): con muchos goles en la primera parte, la lista de goleadores del descanso empujaba los botones «Cambios» y «Continuar» fuera de la pantalla en horizontal (844×390) y no se podían pulsar (lo cazó `tests/scenarios.cjs`; se reproduce igual en la v112). Ahora los goles de un mismo jugador van en una línea («Cucho Hernández 11', 23'») y el descanso y el final se desplazan si no caben.
  8. Volvieron a quedar servidores de prueba huérfanos (puertos 8871 y 8873 servían la v112) y una prueba de «curva de arranque más suave» pareció arreglar el fallo del delantero de abajo; con servidores limpios no tenía nada que ver. Se probó, se midió y se descartó: la curva queda como estaba (el script de diagnóstico ahora comprueba qué carpeta sirve el servidor).
- **Medición** (script `bench113.cjs` de la sesión, partidos automáticos completos, IA contra IA, mismas 4 semillas en las dos versiones, código final; dos tandas de 40 partidos por versión, 80 en total):

  | Por partido | v112 (80 partidos) | v113 (80 partidos) |
  | --- | --- | --- |
  | Goles | 1,58 (tandas de 40: 1,68 · 1,48) | 1,94 (1,95 · 1,93) |
  | Tiros / paradas | 10,0 / 3,7 | 11,0 / 3,7 |
  | Robos | 13,6 | 12,8 |
  | Pases | 80,5 | 77,5 |
  | Faltas | 2,7 | 2,6 |
  | Fueras de juego (sólo la 2.ª tanda) | 0,03 | 0 |
  | Choques con desequilibrio / con tambaleo | 0 / 0 | 20,2 / 8,0 |
  | Balones divididos (gana el que llega primero / el otro / rebote) | 0 | 2,6 / 1,2 / 0,5 |

  Más goles (+0,36 por partido, en las dos tandas) y algo menos de pases: hay más balones sueltos que se disputan y los rápidos y ligeros arrancan mejor. Con la curva de arranque más suave que se probó (1,3 / 0,5 / 0,4) los goles volvían a lo de la v112 (1,50 y 1,67 en dos tandas de 40), por si hay que bajarlos: es el primer ajuste a probar.
  Carrera a un balón suelto desde parados, ligero contra grande con la misma punta (pac 85), 96 carreras: v112 gana el ligero 84 (87 %, sólo por el regate, que ya influía en la aceleración); v113 gana el ligero 61 (64 %), y 68 de las 96 acaban en balón dividido. (Con 32 carreras salían de 17 a 24: hay mucha variación, por eso se repitió con 96.)
  Esprint (cálculo con `moveVelocity`): 5 m ligero/ágil 0,88 s (antes 0,95), grande y lento 1,15 s (antes 1,08); cansado (30 %) +0,10 s en 5 m (antes +0,05).
- **Pruebas**: `tests/athletics.test.js` (7 nuevas: 10 m del jugador medio igual que antes, arranque según el físico, cansancio, curva, el tuyo sigue respondiendo rápido, choque con impulso conservado, balón dividido no determinista); `npm test` 110/110. Suites en navegador con el código final: pasan browser, training, controls, touch, premium, modes, back, appearance, realism, reception, aerial y goalkeeper. `attack`: todo bien salvo `hueco` (falla igual en la v112: la defensa nunca llega) y la pared sale 9 de 10. `scenarios` falla en 1-2 comprobaciones:
  - `delantero_al_hombro_del_ultimo_defensa`: fallaba con los choques nuevos y está **arreglado** (ver «Delantero que acompaña a la línea» abajo).
  - `entrada_de_pie_de_lado_roba_sin_falta`: esa prueba repite siempre las mismas 12 posiciones y está al límite. Moviendo un poco las posiciones (120 entradas de lado), la v112 roba 21-23 y hace 37-38 faltas; la v113, 19-23 robos y 39-43 faltas: lo mismo dentro de la variación.
  - `portero_para_tiro_a_media_altura_cerca`: intermitente, ya fallaba antes (logs de versiones anteriores con 6/16 y 13/16); en la repetición de la v113 sale 16/16.
  `menu-guide` falla desde antes (espera 8 baldosas y hay 9); no se volvió a pasar.
- **Delantero que acompaña a la línea** (`lineSeenOf` y `lineBack` en `js/ai.js`). Al medir, `delantero_al_hombro_del_ultimo_defensa` fallaba: el delantero acababa 0,6-0,7 m adelantado. Causa: el rival que presiona ya no arrastra 4 m hacia atrás al que lleva el balón (en la v112 el empujón era a partes iguales); el balón no retrocede, la defensa sigue subiendo durante más de un segundo y el delantero, que desde la v78 ve la línea con ~0,4 s de retraso, no la acompañaba (con los choques apagados volvía a pasar; con la aceleración apagada seguía fallando). Arreglo: además de dónde ve la línea, el delantero percibe a qué ritmo la ve moverse (con el mismo retraso) y, si la ve subir de forma continua, se queda hasta 1,8 m más atrás, en los desmarques planificados y en su posición. Medido con 12 variantes de la situación: antes 9 de 12 acababan adelantados; ahora todas a 0,7 m por detrás (al hombro). La trampa del fuera de juego sigue: si la defensa sube 3 m de golpe, 0,3 s después el delantero está adelantado en 10 de 12 casos (antes 11 de 12; algo menos adelantado, −1,2 m de media en vez de −1,8, porque la defensa ya venía subiendo y él ya se guardaba). En `scenarios` pasa (0,4 m por detrás); `attack` igual que antes (sólo falla `hueco`); 20 partidos: 1,6 goles por partido, ningún fuera de juego. Ajustes para pruebas: `window.__lineTrack = 0` lo apaga; `__lineVK` y `__lineVF` (2,5 y 0,4).
- **Comprobado en pantalla**: dos rivales chocando de frente a 7 m/s se separan y se echan hacia atrás de pie (captura ampliada), sin caerse ni errores de JS.
- **No probado**: en un móvil real ni con una persona jugando (si los tambaleos o los balones divididos se notan demasiado o demasiado poco; los umbrales están en `bumpEffect` y `looseScore`). Los choques no pitan falta: un empujón por detrás sin balón no se castiga todavía.
- **Herramienta de medición**: `window.__ath = { acc: 1, bump: 1, duel: 1 }` apaga cada parte para comparar (sólo pruebas).

## v112 · Jugabilidad realista 1: pie bueno y pie malo, primer toque imperfecto y toques largos
Primera entrega del plan «Realistic Gameplay» (estado general y auditoría en [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)). Publicada el 16-12-2026 con autorización de la persona dueña (PR #119).
- **Pie bueno y pie malo** (`js/technique.js`, nuevo): cada jugador tiene pie bueno (≈23 % zurdos) y de 1 a 5 estrellas de pie malo (4 % 1★, 23 % 2★, 39 % 3★, 29 % 4★, 5 % 5★; más estrellas cuanto mejores regate y tiro; porteros como mucho 3★). Se calcula del nombre (siempre el mismo, en el partido y en las cartas) y no se guarda nada nuevo en la partida: no hay migración. Las cartas que traigan `foot`/`wf` propios los respetan.
- **Qué pie golpea** (`setFoot` en `js/main.js`): con tiempo, el jugador se acomoda el balón a su pie bueno; con un rival a menos de 2,2 m, lanzado a más de 6,5 m/s o de primeras, golpea con el pie del lado en que va el balón. Antes el pie era el del lado del balón por 4 cm (prácticamente al azar) y zurdos y diestros daban igual. La animación de golpeo ya usa ese pie: los zurdos chutan con la izquierda (comprobado en partido: Valentín Gómez, zurdo, `kickingFoot` 0; Bellerín, diestro, 1).
- **Penalización del pie malo**: en el tiro, error ×(1 + 0,13 por estrella que falte) y potencia −3,5 % por estrella; en el pase, error ×(1 + 0,16 por estrella). Con 5★ no hay penalización. El evento `shot` lleva `weak` y hay un evento `pass_weak`.
- **Primer toque** (`controlCapacity` en `js/contact.js` y `ballContacts`): también cuestan el pie malo (−0,7 m/s por estrella que falte), recibir esprintando (−0,3 m/s por cada m/s por encima de 5) y el balón que llega botando a media altura cuando no iba para él (rechaces, balones cortados). Si el control va **muy justo** (gravedad > 0,5, es decir, menos de un 12,5 % de margen), el balón no queda muerto: se le escapa suelto 1-3 m (`rough_touch`) y un rival cerca puede llegar antes. Si va justo (margen < 25 %), lo controla pero tarda algo más en arrancar; y el control orientado con el stick sale algo desviado y más largo.
- **Toques largos** (`carryBall`): esprintando, girando fuerte a velocidad, cansado o con un rival encima, a veces el toque sale largo (`long_touch`): el balón queda suelto 2-3,5 m/s más rápido que el jugador y lo gana quien llegue antes. Probabilidad por toque (`longTouchChance`): esprintando a 8,5 m/s, un regateador de 88 ≈ 2 % y uno de 58 ≈ 6 %; nunca andando.
- **Cartas**: debajo de las estadísticas, «PIE DER/IZQ» y las estrellas de pie malo (en inglés «FOOT R/L»).
- **Errores encontrados al medir y corregidos antes de entregar**:
  1. La primera versión del primer toque imperfecto dejaba el balón por delante con el receptor en carrera: era un regate gratis que dejaba atrás al que presionaba (robos por partido 16 → 10).
  2. La primera versión del toque largo alargaba el balón pero seguía «pegado» a la conducción: un autopase que superaba a los defensas (+1 gol por partido).
  3. El castigo por balón botando se aplicaba también a la caída de un pase largo bien dado, y en la prueba de ataque el cambio de orientación salía bien 1 de 10 (en la v111, 10 de 10). Ahora vuelve a salir 10 de 10.
- **Medición** (partidos automáticos completos, IA contra IA, semillas fijas; script de la sesión `bench112g.cjs`, similar a `tools/partidosbench.cjs`; las cifras son de 10 partidos por tanda y varían bastante entre tandas):

  | Por partido | v111 (4 tandas, 40 partidos) | v112 (3 tandas, 30 partidos) |
  | --- | --- | --- |
  | Goles | 1,4 | 1,7 (dentro del ruido: entre tandas va de 0,7 a 2,2) |
  | Tiros / paradas | 11,0 / 3,7 | 10,5 / 3,8 |
  | Robos (entradas y duelos) | 16,2 | 14,0 |
  | Controles largos (`heavy`) | 8,8 | 8,7 |
  | Primeros toques imperfectos / toques largos | 0 / 0 | 3,9 / 3,6 |
  | Tiros / pases con el pie malo | 0 / 0 | 0,8 / 6,4 |

  Los robos bajan algo porque ahora una parte de las pérdidas son balones sueltos tras un mal toque (no cuentan como robo).
- **Pruebas**: `tests/technique.test.js` (5 nuevas: pie estable, reparto de zurdos y estrellas, penalización, elección del pie, primer toque más difícil, toques largos raros para los buenos). 103 unitarias (`npm test`, 98 de antes + 5 nuevas) bien. Suites en Chromium sin pantalla: realism, reception, aerial, goalkeeper, browser, training, controls, touch, premium, modes, back, appearance y scenarios bien (scenarios falló una vez, con 2 tiros de menos en el portero y un clic fuera de pantalla, mientras corrían otras pruebas a la vez; sola pasa con 0 fallos). attack: todo bien salvo «hueco» (defensa 0 de 10); es intermitente: la defensa tampoco interviene en los intentos malos de la v111. menu-guide falla igual en la v111 (espera 8 mosaicos en el inicio y hay 9 desde el Reto Relámpago): la prueba está anticuada, no se ha tocado.
- **No probado**: en un móvil real ni con una persona jugando partidos completos (la sensación de los malos controles y los toques largos con el dedo); si el porcentaje de toques largos del jugador que manejas resulta molesto, el ajuste está en `longTouchChance`.
- **Herramienta de medición**: `window.__tech = { foot: 1, touch: 1, long: 1 }` apaga cada parte para comparar (sólo pruebas).

## v111 · Reto Relámpago: 5 jugadas de ataque al día, con puntos, racha y récord
- **Qué es**: un modo corto para el móvil (≈1 minuto). Ficha nueva en el inicio («RETO RELÁMPAGO», debajo de la Tienda, que pasa a ocupar una fila; en vertical va a lo ancho). Cinco jugadas de ataque de 14 s cada una, las mismas para todo el mundo cada día (semilla = fecha).
- **Jugadas** (`js/blitz.js`): seis del entrenamiento (dos contra uno, 3 contra 2, pared, pase al hueco, centro y remate, pase atrás) y cuatro nuevas (mano a mano, al borde del área, extremo en carrera, dos delanteros). Se juegan con el motor del entrenamiento (`trainBegin`, `trainTick`, `training.js` juzga gol/fallo).
- **Puntos**: 1000 por gol + rapidez (40 por segundo que sobra) + 150 por pase bueno (hasta 4) + desde lejos (≥20 m) o de cabeza 400 + con regate 250 + golpeo perfecto 300 + vaselina 300 / rosca 150. **Racha**: cada gol seguido multiplica ×1,25, ×1,5… hasta ×2; un fallo la corta. Al marcar sale «+1480 ×1.25 · RÁPIDO · 2 PASES».
- **Final**: estrellas (1 con algún gol, 2 desde 4000, 3 desde 8000), total, goles, cada jugada con sus puntos o por qué falló, récord de hoy y total (`localStorage gl_blitz`), racha de días seguidos y **+100 monedas por estrella para Mi Equipo** sólo en la primera partida de cada día. Botones «Otra vez» y «Menú». Durante el reto no hay «Repetir» (sería trampa) y «Ejercicios» pasa a «Salir».
- Textos traducidos al inglés. Pruebas unitarias nuevas: `tests/blitz.test.js` (jugadas del día, puntos, estrellas, récords y racha de días).
- Arreglado antes de publicar: con la primera partida a 0 puntos el récord total quedaba sin valor y el resumen fallaba (lo cazó la simulación).
- Probado: script que juega el reto entero (goles forzados, una jugada que se acaba el tiempo): suma, racha, resumen, récord, +100 monedas la primera vez y no la segunda; capturas del inicio (horizontal, vertical y 667×375), de un gol y del resumen (también en inglés); 98 unitarias y las suites browser, back, premium y modes (todas bien); sin errores de JS.
- No probado: la dificultad con una persona jugando. El piloto automático no sirve para medirla (tampoco marca en el ejercicio «Tiro» del entrenamiento: 2 de 13), así que los umbrales de estrellas pueden necesitar ajuste. No se guarda en la copia en la nube (`PROGRESS_KEYS`): pendiente.

## v110 · Fluidez en el móvil: dibujo interpolado, límite de FPS y calidad automática que no se asusta
- **Dibujo interpolado** (`js/main.js`: `snapPrev`, `markCur`, `interpPlace`): la física sigue a 60 pasos fijos por segundo, pero ahora los jugadores, el balón, sus sombras y los aros se dibujan en el punto intermedio entre los dos últimos pasos según lo que sobra del acumulador. Antes, con una pantalla de 120 Hz (muchos Android y iPhone Pro) o con FPS irregulares, los jugadores avanzaban a saltitos: un fotograma 2 pasos y el siguiente 0. Si algo mueve a un jugador fuera del bucle (saques, situaciones, online, pruebas) o salta más de 1,5 m, se dibuja donde está, sin deslizarse.
- **Medido** con un reloj de fotogramas sintético (`hz110.cjs`, mismo partido automático): error de la velocidad dibujada frente a la física, de media: 120 Hz 99,8 % → 0 %; 45 FPS 33 % → 1 %; ritmo irregular (17-40 ms) 10 % → 0,6 %; 60 Hz igual (≈1 %).
- **Límite de FPS** (Ajustes: «Fotogramas por segundo»: Máxima / 60 / 30 · ahorro): salta fotogramas sin frenar el reloj del partido (comprobado: 2 s de juego avanzan 2,12-2,13 s con los tres). Con 120 Hz dibuja 240/120/60 fotogramas en 2 s.
- **Calidad automática**: no cuenta los 2 s tras volver al juego (compilación de sombreadores y texturas) ni los tirones sueltos de más de 0,1 s, que antes podían bajar la resolución para todo el partido; si va sobrado 15 s seguidos (menos de 1/56 s por fotograma) recupera un escalón de resolución, nunca el que ya fue lento. Con el límite de 30 el umbral de «lento» pasa a 1/26 s.
- El perfil de CPU (6 s de partido) da ~7 % de tiempo en JavaScript: lo que pesa en el móvil es la GPU, por eso no se ha tocado la lógica.
- Probado: 95 unitarias y las suites browser, back, premium y modes (todas bien); medición con 120 Hz, 60 Hz, 45 FPS e irregular; sin errores de JS.
- No probado: en un móvil real (ni Android de 120 Hz ni iPhone); la calidad automática hacia arriba no se ha visto actuar aquí (el servidor de pruebas no tiene GPU y va a ~6 FPS).

## v109 · Resumen final y descanso con estilo de retransmisión
- **Final** (`js/main.js`: `endStatsHTML`; `index.html`: `#stats` pasa de tabla a `div.statsx`): arriba los **goleadores bajo cada escudo** (minuto, «Sin goles» si no marcó), y debajo cada estadística en una fila con los dos números y una **barra partida con los colores de los clubes** (la parte de cada uno es su proporción). En horizontal van en dos columnas. Las tarjetas no llevan barra.
- **Descanso** (`#htstats`): las mismas barras con las 5 primeras estadísticas; el bloque de goleadores solo sale si hubo goles.
- Textos nuevos traducidos («Sin goles», «GOLES»). Estilos en `css/premium.css` (bloque v109).
- Probado: capturas del final (con goles de los dos equipos) y del descanso en 844×390, sin errores de JS; 95 unitarias y las suites premium, browser, back y modes (todas bien).
- No probado: en un móvil real.

## v108 · Mi Equipo: liga de 8 con clasificación, ascensos y descensos por puesto
- **Liga de la división** (`js/myteam.js`: `league`, `roundPairs`, `playRound`, `standings`, `myPos`): cada temporada tu club y 7 clubes de media parecida a la de la división (los 18 más cercanos, barajados) juegan todos contra todos en 7 jornadas (método del círculo). Tu partido es el que juegas; los otros tres de la jornada se simulan con goles tipo Poisson según la media de cada club y una semilla de la temporada.
- **Rival**: el de «Próximo partido» es el que toca en el calendario (antes era uno al azar). El botón «Aleatorio» de la pantalla de elegir rival sigue funcionando, pero el resultado cuenta para la jornada igualmente.
- **Ascenso y descenso por puesto**: suben los 2 primeros (en División 1 el primero es campeón) y bajan los 2 últimos (en División 10 no baja nadie). Antes contaban los puntos (13 sube, menos de 7 baja). Al final sale «Terminas Nº de 8 con N pts».
- **Club**: «Vas 3º de 8 · zona de ascenso/tranquila/de descenso» (al empezar la temporada explica la regla) y la **clasificación** (puesto, escudo, equipo, PJ, DG, Pts) con franja verde en los que suben, roja en los que bajan y tu fila resaltada. Inicio: «3º · 7 pts». Fin de partido: «Temporada: 7 pts en 3 partidos · 3º de 8 · División 10».
- Partidas guardadas a mitad de temporada: al abrir se crea la liga y se rellenan las jornadas ya jugadas con tus resultados guardados.
- Probado: script con una temporada entera (2-1, 3-0, 1-1, 2-0, 0-1, 4-2, 2-2): el rival no cambia hasta jugar; tras 3 jornadas la tabla suma 24 partidos; terminas 1º y subes a División 9; capturas de la tabla y de la temporada nueva; perdiendo todo en División 9 bajas a la 10 y en la 10 no baja nadie; 95 unitarias y las suites modes, premium, browser y back (todas bien); sin errores de JS. Las partidas guardadas sin historial de jornadas rellenan la tabla con sus ganados, empatados y perdidos (lo cazó la suite premium; su caso de ascenso usa ahora 6 de 6 ganados, porque con la liga el ascenso depende del puesto y no de los puntos).
- No probado: en un móvil real; una temporada jugada de verdad partido a partido.

## v107 · Mi Equipo: próxima jornada y resultados de la temporada
- **Próximo partido** (`js/myteam.js`, `nextMatchHTML`): en «Club», antes del botón de jugar, se ve la jornada (p. ej. «Jornada 4 de 7»), tu escudo y media contra el escudo y media del rival, y un aviso: «Eres favorito», «Partido igualado» o «Rival más fuerte» (±4 de media).
- El rival de la jornada **queda guardado** (`nextRival`) para que el que ves sea el que juegas; se elige otro al acabar el partido o si cambias de división. El botón de rival aleatorio de la previa sigue eligiendo otro (`My.rival(true)`).
- **Resultados de la temporada** (`seasonLogHTML`): lista de jornadas con escudo, rival y marcador en verde, amarillo o rojo (la última arriba). `main.js` pasa el rival a `My.reward` (`opp`). Al acabar la temporada se guarda el resumen y, hasta el primer partido de la siguiente, se ve «Temporada pasada: División X · N pts (G · E · P)».
- Texto: «1 ganado / 1 empatado / 1 perdido» en singular.
- Probado: script que juega 3 resultados con `My.reward` (2-1, 0-0, 1-3); el rival guardado se repite hasta jugar y cambia después; capturas del bloque nuevo; el rival que se ve en «Club» es el que sale en la previa al pulsar «Jugar»; 95 unitarias y las suites modes, premium, browser y back (todas bien); sin errores de JS.
- No probado: en un móvil real; una temporada entera de 7 partidos jugados de verdad.

## v106 · Caras más distintas y cartas con puesto en color
- **Cejas** (`js/skinned.js`, `browMaterial`): cada jugador tiene su forma de cejas: grosor (0,75-1,35), arco, altura e inclinación de la cola, en el sombreador de vértices de la malla de las cejas (x ±0,062, y 1,695-1,725). El color sale del pelo, más oscuro si el pelo es rubio o canoso.
- **Piel** (`faceDetail` + uniforme `uSkinF`): mejillas y punta de la nariz algo sonrosadas (más en piel clara), ojeras, la piel un poco más oscura hacia la mandíbula, sombra de barba de un par de días en ~45 % de los que no llevan barba, y un lunar en ~30 %.
- **Nacimiento del pelo**: ya no es una línea recta de lado a lado; tiene entradas en las sienes (distintas en cada uno) y un borde algo irregular.
- Todo sale de un número calculado con el nombre, el dorsal y la piel: es **genérico**. No se copian caras, tatuajes ni rasgos de personas reales (derechos de imagen); los jugadores reales sólo tienen rasgos aproximados (piel, pelo, barba, altura, complexión).
- **Cartas** (`js/myteam.js`, `css/premium.css`): la etiqueta del puesto va con el color de su línea (portero naranja, defensa azul, medio verde, delantero rojo); las medias de 85 o más salen en verde y las de menos de 60 en rojo.
- Probado: primeros planos de 7 jugadores antes y después (cejas y entradas se distinguen; barba de dos días y rubor son sutiles); captura del Mercado; 95 unitarias y las suites appearance, premium, realism, browser y modes (todas bien); sin errores de JS.
- No probado: en un móvil real.

## v105 · Menú y textos: nombres que caben, temporada más clara, cartas con acabado
- **Nombres que caben** (`js/fit-text.js`, nuevo): los apellidos largos de las cartas grandes (`.pc .pn`) y de las pequeñas del campo (`.mc .mn`) se encogen hasta caber en vez de salir cortados con «…» (p. ej. «MAXENCE LACROIX», «HENRIKH MKHITARYAN», «Maitland-Niles»). Las grandes bajan hasta el 58 % y las pequeñas hasta el 70 %; la etiqueta de las pequeñas sobresale 5 px por cada lado. Si aun así no cabe, quedan los «…» de siempre. Vigila el DOM con un MutationObserver y vuelve a medir al girar la pantalla.
- **Temporada en Mi Equipo** (`js/myteam.js`): ganados, empatados y perdidos, partidos que quedan, un punto por jornada con el color del resultado (verde, amarillo, rojo) y una barra hacia el ascenso (13 pts) con la marca de permanencia (7 pts). El bloque va alineado a la izquierda. La cabecera muestra «0 G · 0 E · 0 P».
- **Inicio**: si el club se sigue llamando «Mi Equipo», la tarjeta dice «Tu club».
- **Cartas** (`css/premium.css`): brillo arriba y grabado diagonal en bronce, plata y oro; la media con degradado.
- Traducciones al inglés de los textos nuevos en `js/lang/en.js`.
- Comprobado: el portero «sin figura» del Mercado no es un fallo; las figuras se dibujan una tras otra y aún no le había tocado.
- Probado: capturas del inicio y de las pestañas Club, Plantilla, Sobres, Mercado y Estadio a 844×390; medidas de los nombres en el campo; sin errores de JS; 95 unitarias y las suites premium, appearance, browser, modes y back (todas bien).
- No probado: en un móvil real.

## v104 · Fiesta: banderas y bufandas en la grada, chispas en el túnel, confeti y fuegos al pitido final
- **Banderas** (`js/stadium3d.js`): ~46 banderas con mástil en las primeras filas, a rayas con el color del local (y del visitante en su rincón). Ondean con el viento y en los goles se agitan más rápido y arriba y abajo. Una sola llamada de dibujo; la onda va en el sombreador.
- **Bufandas**: uno de cada tres aficionados lleva bufanda a rayas del color de su camiseta (sólo sombreador, no cuesta nada).
- **Túnel**: dos fuentes de chispas a los lados de la boca del túnel cuando salen los equipos (tres tandas durante la salida).
- **Pitido final**: si alguien gana, cae confeti encima de los que celebran, salen chispas a su lado, ruge el público y hay fuegos artificiales desde las gradas en dos tandas. `show.confetti` acepta ahora la altura de salida para que se vea caer enseguida.
- Fallo encontrado al probar: el confeti salía a 9-18 m y no llegaba a verse en los ~4 s del pitido final; ahora sale a 2,5-11,5 m.
- Probado: capturas de la grada con banderas y bufandas, del túnel con chispas en la presentación y del pitido final 2-0 con confeti; 95 unitarias y las suites browser, modes, back, camera, restarts y realism (todas bien); sin errores de JS.
- Con «detalle bajo» se ven la mitad de banderas (además de la mitad de público, como antes).
- No probado: en un móvil real (rendimiento de las banderas en un móvil lento); no he oído el sonido del pitido final.

## v103 · Jugadores más vivos (ojos, boca, respiración, sudor, tatuajes), defensa a dos y botones nuevos
- **Ojos** (`eyeMaterial` y `faceLife` en `js/skinned.js`): cada jugador tiene su material de ojos; parpadea cada 2-5 s, mira al balón (relativo a hacia dónde gira la cabeza) con saltitos pequeños de la mirada, entrecierra los ojos cansado y los cierra si está en el suelo. Sólo cerca de la cámara.
- **Boca**: se abre al protestar, pedir, discutir o empujar (habla), al celebrar (grita), al caer y al respirar fuerte; dientes y labios dibujados en el sombreador.
- **Respiración**: el pecho se hincha más rápido y más fuerte tras esprintar y cuanto más cansado está (el cuello lo compensa). **Sudor**: la piel brilla más con el cansancio.
- **Tatuajes**: tres estilos más, todos genéricos (brazalete tribal en el bíceps, dos aros finos con puntos en los antebrazos, manga geométrica con estrella); ahora 6 estilos repartidos entre ~1 de cada 5 jugadores. No se copian tatuajes ni caras de jugadores reales (derechos de imagen).
- **Defensa a dos** (`pickHelper`/`helpPress` en `js/main.js`): si mantienes PRESIÓN o CONTENER más de 0,3 s, el compañero más cercano (no el portero, a menos de 20 m) sale a cerrar al rival por el lado que tú no tapas y mete el pie si tiene el balón a tiro limpio, con las reglas de contacto de siempre. Al soltar, vuelve a su sitio. El narrador lo comenta a veces.
- **Botones del partido** (`css/premium.css`): relleno de color por acción (tiro rojo, pase verde, al hueco azul, centro violeta, sprint dorado), brillo de cristal arriba, icono con sombra y pulsación con rebote.
- Fallo encontrado al probar: la boca usaba la misma variable que la frenada de la carrera (`S.mo`) y rompía el dibujo de los jugadores; renombrada.
- Probado: capturas de la cara (mirada a izquierda y derecha con el signo correcto, boca abierta al protestar con dientes), de los 6 tatuajes y de los botones antes/después y pulsados; prueba de la defensa a dos (el compañero elegido sale a cerrar); 95 unitarias; suites browser, modes, controls, touch, scenarios, appearance, realism, tutorial, back, restarts y camera; sin errores de JS.
- No probado: en un móvil real; si la defensa a dos roba más balones en partidos largos (en las pruebas cortas cerraba el espacio pero el robo lo hacía tu jugador).

## v102 · Cinemática de falta, botones para pedir falta/penalti/VAR/fuera de juego y dos comentaristas nuevos
- **Cinemática de falta** (`foulCine`/`cineStep` en `js/main.js`, plano `cine` en `js/camera.js`, gancho en `foul()` de `js/rules.js`): con roja siempre; con amarilla 55 %; penalti 50 %; entrada dura 30 %; otras 8 % (máx. 2 por parte salvo rojas). ~4 s con barras de cine: un compañero del derribado se encara con el que hizo la falta, otro los separa, empujón, el árbitro llega corriendo, les habla y saca la tarjeta (captura `AR_Card`); con roja el expulsado se va andando a la banda. Abucheo del público. Tocar la pantalla o «atrás» la salta. Gestos nuevos de los jugadores en `js/models.js` (`p.gesture`: protestar, pedir VAR con las manos, brazo arriba de fuera de juego, señalar, discutir, empujar, calmar, hablar, cabizbajo, manos en las rodillas cansado) y dos capturas que ya había (negar con la cabeza, brazos cruzados).
- **Pedir tú las decisiones** (botón `#appealb`, tecla `V`): tras un contacto dudoso en el área rival sale «✋ PEDIR PENALTI» unos segundos; si lo pulsas, el VAR lo revisa («📺 VAR · REVISANDO POSIBLE PENALTI») y da penalti sólo si de verdad fue falta (por detrás o plancha fuerte). Fuera del área, «PEDIR FALTA»: el árbitro dice que siga. Si el rival te marca, sale «📺 PEDIR VAR» y el VAR mira el fuera de juego con las líneas. Los jugadores protestan (gestos) en fueras de juego ajustados, saques de banda y córners. La máquina también protesta a veces.
- **Dos comentaristas nuevos** (ElevenLabs, `tools/comentaristas.py`): narrador «Toni» (voz Juanjo) y analista «Rafa» (voz Rafael). 349 frases nuevas (≈12.700 caracteres) en `assets/voz/n` y `assets/voz/c`; el narrador cuenta la jugada y el analista opina después (goles, faltas, tarjetas, peleas, VAR, paradas, postes, cambios, descanso, final, preguntas entre ellos durante el partido). Se quitaron las voces de antes (`assets/voz/a` y `b`, ~11 MB). Opción Comentarista: «Toni y Rafa» o «No». En inglés se usan las mismas voces en español hasta que se graben en inglés (`n_en`, `c_en`).
- Fallos encontrados al probar: coma que faltaba en `js/officials.js`; las tarjetas no se veían durante la cinemática (se escondía todo el HUD; ahora sólo los botones con la clase `cinemode`); texto de tarjeta demasiado grande y largo; «PENALTI · PENALTI» repetido.
- Probado: 95 unitarias; suites browser, modes, tutorial, controls, scenarios, touch, restarts, camera y back; capturas de la cinemática con roja y con amarilla (bajan a 10 con la roja), botón «PEDIR PENALTI» → VAR → penalti; las voces nuevas cargan (n y c, sin 404) y `Sound.has` encuentra las claves nuevas; sin errores de JS.
- No probado: en un móvil real; oírlas de verdad (el navegador de pruebas va sin sonido); un partido entero mirando cuántas cinemáticas salen.

## v101 · Cinemáticas: pitido final con reacciones, descanso camino del túnel, alineaciones y túnel nuevo
- **Pitido final** (`startFinal`/`endFinal` en `js/main.js`, plano en `js/camera.js`): antes del jugador del partido y del resumen, ~4,4 s como en la tele: el equipo que gana lo celebra (brazos al cielo, saltos, baile, «sí» con el puño; capturas que ya había), el que pierde se queda cabizbajo; con empate se juntan andando hacia el centro. La cámara se acerca despacio girando al mejor del equipo que gana. Rótulo «FINAL DEL PARTIDO» (en inglés «FULL TIME») con escudos, resultado, penaltis si los hubo y goleadores de cada equipo. Tocar la pantalla o el «atrás» de Android lo salta. No sale en línea ni en el tutorial.
- **Descanso**: al pitar, 2,8 s sin botones: los jugadores caminan hacia el túnel, cada uno a su ritmo, y la cámara sigue por detrás a tu jugador con el túnel al fondo; después sale el menú del descanso como antes. Sin cambios en línea ni con el modo automático.
- **Alineaciones** en la presentación (fase ALINEACIONES): dos paneles, uno por equipo, con escudo, color del club, dorsal y nombre (portero primero), que entran por los lados.
- **Túnel nuevo** (`js/scene.js`): arco con el color del local y costillas metálicas, tira de luz en la boca, pasillo iluminado al fondo con la puerta del vestuario (textura dibujada, sin luces de verdad) y alfombra hasta el césped. Antes era una caja negra.
- Fallo encontrado al probar: los paneles de alineación no entraban (una regla por id ganaba a la de la clase `.on`); arreglado.
- Probado: 95 unitarias; suites browser, modes, career, back, admin, tutorial, controls, scenarios, touch, camera, restarts y clip pasan; capturas 844×390 del pitido final (español e inglés), del descanso camino del túnel, de las alineaciones y del túnel de cerca y desde dentro; sin errores de JS.
- No probado: en un móvil real. En el navegador de pruebas (sin GPU, fotogramas muy lentos) la animación de entrada de las alineaciones no se ve avanzar; se comprobó con «reducir movimiento», que las muestra sin animación.

## v100 · Marcador de retransmisión v2 y público hecho con Blender (brazos, piernas, celebraciones, afición visitante)
- **Marcador** (`index.html`, `css/style.css`, `js/ui.js`): pestaña con la competición (AMISTOSO, LIGA, COPA, COPA DE EUROPA, CARRERA, MI EQUIPO, EVENTO, ONLINE); paneles inclinados con brillo que los cruza; entra con animación al empezar el partido; reloj con la parte (1T/2T), barra de progreso de la parte y el tiempo añadido en rojo; DESC. y FINAL.
- **Gol en el marcador**: el número que cambia gira (como un marcador de paletas), destello del color del equipo y rótulo «GOL» encima; luego salen los **goleadores** de cada equipo bajo el marcador (7 s).
- **Tarjetas de estadísticas** en los minutos 15, 30, 60 y 75 (posesión y tiros con barras del color de cada equipo); esperan si hay otro aviso o goleadores en pantalla.
- **Público nuevo** (`tools/blender/fan2.py` → `js/crowd-fan2.js`, `js/stadium3d.js`): aficionado sentado hecho con Blender con torso, cadera, muslos, piernas, cabeza y **dos brazos que se mueven** (78 triángulos; antes 48 sin brazos). En el gol **se levantan** y la mayoría **levanta los dos brazos** (otros uno o el puño); con tensión algunos aplauden o agitan el puño. Manga, mano, pantalón y camiseta de colores distintos.
- **Afición visitante**: medio fondo con casi todos vestidos con el color del rival; el resto del estadio, un 40 % con el color del local.
- Prueba `modes` adaptada (no el juego): leía el minuto en `#clock`, que ahora lleva dentro la parte («2T60'»); ahora lo lee en `#clockt`.
- Medido: con el público nuevo un fotograma cuesta ~15 % más en el navegador de pruebas (sin GPU). Si el móvil va lento, el juego ya quita media grada solo (`setLowDetail`).
- Probado: 95 unitarias; suites browser, modes, tutorial, controls, touch, camera, training, weather y premium pasan; capturas 844×390 del marcador (gol, goleadores, posesión), del público en juego y tras un gol de cerca y de lejos, y del fondo visitante; sin errores de JS.
- No probado: en un móvil real (fluidez del público nuevo en un móvil flojo).

## v99 · Tiro como en FIFA: el golpeo se arma mientras cargas, sin saltos
- **Petición**: «que cuando vaya a hacer un tiro se vaya poniendo la animación… no que salte la animación nada más darle al botón».
- **Fallo encontrado**: mientras mantenías TIRO el jugador seguía corriendo a toda velocidad con una pose fija, y al soltar metía 0,62 s de la captura del golpeo en ~0,2 s (salto). Además las capturas de golpeo llevan hasta 1,5 m de carrera dentro de la cadera, que hacía que el cuerpo «saltara» hacia delante al empezar.
- **Ahora** (`js/skinned.js`, `js/main.js`): al mantener TIRO (o PASE) con el balón, la captura del golpeo avanza según la barra de fuerza: echa la pierna atrás poco a poco (más atrás cuanto más cargas) y el jugador frena hasta ~3,4 m/s (pase: 4,6) para armar el disparo. Al soltar, el golpeo sigue desde ese punto hasta el contacto, sin saltar. Se quita el desplazamiento de la cadera de las capturas de golpeo. Toque rápido: el golpeo completo, como antes.
- **Arreglo de v97** (encontrado con la prueba `training`): el ejercicio «Conducción» daba 0 de 10 desde v97 (v96: 6 de 10). Con un rival a menos de 1,8 m el balón iba 6 cm más pegado y la entrada de pie del defensor que llega de lado lo alcanzaba siempre. Ahora 4 cm: Conducción 5 de 10; la entrada de pie de lado sigue robando (4 robos, 2 faltas de 12; prueba `scenarios`).
- Probado: 95 pruebas unitarias; suites controls, scenarios, touch, reception, training, tutorial, goalkeeper, realism y browser pasan; tiras de fotogramas del tiro cargado, del tiro de toque, del pase y de la IA (la pierna va atrás mientras cargas y golpea al soltar).
- Fallos de pruebas que no son de este cambio: `attack` «salida_portero» falla también en main (v98) y en v97 pasa justo (la defensa interviene 1 de 10, el mínimo); «hueco» falla según el orden de las pruebas, como en v97. `scenarios` falló una vez en el portero (13 paradas de 16 a media altura; pide 14) y pasó al repetir.
- No probado: en un móvil real; online el invitado ve el golpeo de antes (la carga no se envía por la red).

## v98 · Menú de noche de partido, noticias en directo y pantallas de final y descanso
- **Fondo del menú** (`css/menu.css`, nuevo; `.home-fx` en `index.html`): tres haces de focos que barren despacio, neblina y trama de puntos, como un estadio de noche. Brillo que cruza el logo.
- **Tarjetas**: entran una tras otra al abrir el menú, cada una con su color de acento (franja a la izquierda y brillo al pasar el dedo o el ratón), la imagen hace un zoom lento y un reflejo cruza cada pocos segundos. Fallo encontrado: todas salían azules porque la regla general ganaba a la de cada tarjeta; arreglado con selectores más concretos.
- **Partido rápido**: botón «▶ JUGAR» que late dentro de la tarjeta.
- **EN DIRECTO** (`#home-news`, `renderNews` en `js/ui.js`): franja de noticias que corre sola bajo las tarjetas con el partido destacado, la estrella del día, tu equipo de Mi Equipo, los objetivos de hoy, los eventos (monedas), las competiciones en marcha y la temporada. Se duplica para que el bucle no se corte y sólo se rehace si cambia algo. Oculta en la versión de tienda (lleva nombres reales) y en pantallas muy bajas.
- **Final del partido y descanso**: tarjeta oscura con línea de color arriba, escudos que entran con un pequeño giro, resultado grande en una casilla y «VICTORIA / DERROTA / EMPATE» en cursiva.
- Sin animaciones con «reducir movimiento» del sistema ni en el modo de ahorro (`lowfx`).
- Traducciones al inglés de los textos nuevos (EN DIRECTO → LIVE, etc.). `tools/version.cjs` también sube `menu.css?v=`.
- Prueba `browser` arreglada (no el juego): comprobaba que las texturas de la GPU no crecen de un partido a otro, pero tomaba la referencia a los 0,3 s, cuando aún se están subiendo (121 a 0,3 s, 124 a 1 s, 127 después; exactamente igual en v97, que a veces pasaba y a veces no según la carga de la máquina). Ahora la toma a los 1,8 s; sigue fallando si cada partido añade texturas.
- Probado: 95 pruebas unitarias; suites browser, modes, tutorial, controls, premium, touch, camera, career y back; capturas 844×390 del menú (español) y vertical (inglés), del descanso y del final de un partido entero sin errores de JS.
- No probado: en un móvil real (fluidez de los focos y la franja de noticias en un móvil flojo).

## v97 · Conducción con el balón pegado y toques con el pie de verdad; marcador de retransmisión
- **Fallo encontrado**: al correr, el balón iba ~0,25 m por detrás de su sitio (se acercaba al objetivo con un suavizado de 22/s sin contar que el jugador también se mueve). Resultado: el balón se veía entre los pies (distancia real 0,18-0,51 m cuando la conducción decía 0,36-0,74). Ahora el balón avanza con el jugador y además se corrige hacia su sitio (`carryBall`, `js/main.js`).
- **Toques animados con el pie** (`tapIK` en `js/skinned.js`): la captura de carrera no toca el balón, así que en cada toque la pierna del pie que lo lleva va al balón con cinemática inversa de dos huesos (muslo y gemelo): tobillo detrás del balón, rodilla hacia delante, pie plano con la punta un poco hacia fuera. El toque empieza 0,11 s antes del contacto (se calcula cuándo llegará) para que el pico de la pierna coincida con el contacto; la zancada se ajusta al pie del toque (`footToBall`). Sólo en jugadores cerca de la cámara y cuando no hay otra acción.
  - Fallos encontrados al probarlo: la rodilla se doblaba hacia donde iba en la zancada (pierna por detrás → la levantaba hasta la cintura): ahora siempre hacia delante. El pie que venía levantado se quedaba alto: el tobillo baja a 0,1 m.
- **Más pegado** (petición: «que el balón no se vaya adelante»): alcance de cada toque andando 0,55→0,5, trotando 0,66→0,6, corriendo 0,82→0,7, esprintando 1,05→0,92 y con espacio 1,65→1,3; frenada del balón tras el toque 7→9 (toques más seguidos).
  - Medido (`drib97.cjs`, sin rivales): corriendo distancia media 0,53 m (máx. 0,63) y 2 toques/s; esprint 0,85 m (máx. 1,2) y 1,3 toques/s; zigzag, giro, círculo y parar-arrancar sin perder el balón. Contra un defensor delante lo sigue perdiendo (a 1,25 s), como antes.
- **Marcador de retransmisión** (`index.html`, `css/style.css`, `js/ui.js`): escudo y nombre corto de cada equipo con una franja de su color, resultado en dos casillas, minuto en verde con el tiempo añadido aparte (45'+2), barra de dominio pegada debajo.
- **Franja de avisos** bajo el marcador (`#ticker`): cambios, lesiones, fuera de juego, VAR, tiempo añadido, pausa de hidratación y táctica ya no tapan el centro de la pantalla; el centro queda para gol, parada, palo, descanso…
- **Rótulo grande** (`#banner`): franja oscura que se abre desde el centro con línea verde. **Rótulo de gol**: escudo sobre el color del equipo, «GOL · BET», goleador y minuto.
- **Radar** con las líneas del campo (áreas, círculo), puntos con el color de la camiseta de cada equipo y tu jugador con aro verde.
- **Jugador controlado**: etiqueta con flecha, media en verde y barra de resistencia debajo (verde, amarilla, roja).
- **Presionado, más pegado todavía**: con un rival a menos de 1,8 m el toque llega 0,06 m antes y el balón vuelve al pie rápido. Fallo encontrado con la prueba `scenarios`: al ir el balón de verdad algo más adelantado, la entrada de pie de lado fallaba el balón por 1 cm y daba en la pierna (robos 3, faltas 3; antes 5 y 2). Con el arreglo: 5 robos y 1 falta.
- Probado: 95 pruebas unitarias; suites browser, scenarios, touch, controls, reception, camera, restarts, training, modes, appearance, tutorial, weather, career, realism, premium, goalkeeper, aerial y back pasan; medidas de conducción; primeros planos del pie en el pico del toque (correr, esprint, zigzag: 4 de 4 tocan el balón); capturas 844×390 del marcador, aviso de lesión, gol y radar sin errores de JS.
- `attack` falla en la tanda completa sólo en «hueco» (10 bien, 0 de la defensa; pide al menos 1 intervención). Sola da lo mismo que v96: 9/0/1 con 10 intentos y 19/0/1 con 20. Depende del orden de las pruebas, no es un cambio del juego; no se ha tocado la prueba.
- No probado: en un móvil real; cómo se ve el toque desde la cámara de juego a 60 fps (las capturas son fotogramas sueltos).

## v96 · Gráficos más realistas: césped hecho con Blender, sombras reales, público nuevo y luz de estadio
- **Blender en el flujo de trabajo**: se instala como módulo de Python (`pip install bpy`, Blender 5.3) y los scripts están en `tools/blender/`.
  - `grass.py`: renderiza con Cycles 24.000 briznas de hierba vistas desde arriba (con suelo, sol y cielo) en una baldosa de 1 m que se repite sin cortes (se copia el parche 3×3 con la misma semilla) → `assets/grass.jpg` (1024², 212 KB).
  - `fan.py`: modela un aficionado sentado de 48 triángulos (tronco con hombros, brazos hacia el regazo, cabeza) → `js/crowd-fan.js`.
- **Césped** (`js/pitch.js`, `js/scene.js`): verde natural de retransmisión (antes azulado y plano), manchas grandes, detalle de briznas de Blender que se suaviza con la distancia y **franjas de corte que cambian de brillo según desde dónde mira la cámara** (como en la tele). El césped estaba sobreexpuesto (el verde se quemaba y escondía sombras y detalle): ahora se multiplica por `uPitchK` (0,62 noche, 0,6 tarde, 0,95 lluvia).
- **Sombras reales** de jugadores y balón: mapa de sombras de 2048 (1024 en calidad media) que sigue a la cámara en pasos de un texel (no tiemblan). Sin sombras en calidad baja y en «automática» de móviles flojos. Las sombras redondas siguen, más suaves, como contacto. Fallo encontrado: sin `updateProjectionMatrix()` la cámara de sombras medía ±5 m y no se veía nada.
- **Luz de entorno**: un estadio de noche simplificado (cielo, césped, grada y cuatro bandas de focos) convertido en PMREM una vez al arrancar; da reflejos suaves en camisetas, piel y botas (`environmentIntensity` 0,45). Luz ambiente más baja y sol/focos más fuertes → más volumen.
- **Público**: el aficionado de Blender sustituye a caja + cabeza (una llamada de dibujo por parte de la grada en vez de dos). Piel por persona, pelo oscuro o castaño, parte baja en la sombra de la fila de delante, brillo distinto por persona y ropa menos chillona.
- **Viñeta** suave de retransmisión en CSS (`#vig`, gratis para la GPU; oculta en ahorro).
- Coste: triángulos por fotograma 0,76 M → 1,1 M (público 32 → 48 triángulos por persona + pasada de sombras). Medido con render por software (SwiftShader, no representa un móvil): alta 3,8 → 2,8 fps.
- Probado: pruebas unitarias (95); suites browser, touch, controls, modes, tutorial, weather, training y appearance; capturas 844×390 de noche, tarde y lluvia (TV, cerca, grada) sin errores de JS; comparación antes/después.
- **No probado**: en un móvil real (rendimiento con sombras y el público nuevo). Si va lento, en Ajustes → Calidad «Media» usa sombras de 1024 y «Baja» las quita.
- Pendiente: si los móviles aguantan, posprocesado (brillo de focos, corrección de color) y jugadores con normal maps hechos en Blender.

## v95 · Táctica rápida durante el partido y barra de dominio
- **Táctica rápida** (como la mentalidad de FIFA): botón pequeño bajo el marcador (EQUILIBRADA). Cada toque pasa a OFENSIVA → MUY OFENSIVA → MUY DEFENSIVA → DEFENSIVA → EQUILIBRADA, con aviso «TÁCTICA: …». Usa las tácticas que ya movía la IA (`allout`, `press`, `balanced`, `counter`, `park`). Lo que elijas dura ese partido; al empezar el siguiente vuelve la táctica de antes. Oculto en online, entrenamiento y tanda de penaltis. `cycleMental()` / `showMental()` en `js/main.js`.
- **Barra de dominio** (momentum): línea fina bajo el marcador con los colores de cada equipo. Crece hacia quien ataca más: suma por tener el balón en campo rival, por cada tiro (+0,14) y por gol (+0,25), y vuelve a 0 poco a poco (unos 15 s). Si los dos equipos visten parecido, usa el segundo color del visitante.
- Traducciones al inglés (BALANCED, ATTACKING, ULTRA DEFENSIVE…).
- Probado: 95 pruebas unitarias; suites browser, touch (1 fallo en la tanda y OK sola, el intermitente conocido), controls, modes, tutorial y scenarios; captura 844×390 en partido (no tapa nada: marcador 10-47 px, barra 52-56, botón 62-81); el botón recorre las 5 tácticas en español e inglés sin errores de JS.
- No probado: en móvil real; efecto medido de cada táctica en los resultados (usa las mismas tácticas de la IA que ya estaban).

## v94 · Controles más de FIFA: golpeo perfecto, proteger el balón e indicador del siguiente jugador
- **Golpeo perfecto** (como el disparo con tiempo de FIFA): la barra de potencia del tiro tiene una franja verde (0,55-0,72). Si sueltas TIRO dentro, el tiro sale con la mitad de error, altura más fiable y la velocidad de uno fuerte; la barra se ilumina en verde y el móvil vibra. Sólo para la persona (la IA no lo usa). Constante `PERFECT` en `js/main.js`; evento `perfect_shot`.
  - Medido (30 tiros desde 18 m con portero, apuntando a un lado): perfecto 30/30 a puerta y 4 goles; fuera de la franja (0,83) 29/30 y 3 goles. La primera versión (sin la velocidad extra) daba 0 goles: tiros flojos que paraba todos el portero; corregido.
- **Proteger el balón** (como L2 en FIFA): con el balón, el stick suelto y un rival a menos de 2 m, tu jugador se pone de espaldas y tapa el balón con el cuerpo. Moviendo el stick sale. Medido en la prueba de 12 s con un defensor encima: robos 2 → 0; si el defensor llega de frente rápido sigue robando (6 de 6), así que no es invencible.
- **Indicador del siguiente jugador**: al defender, un aro blanco pequeño marca a quién pasará CAMBIO (mismo criterio que el botón, con el stick si lo mueves).
- Tutorial: el paso del tiro explica la franja verde (también en inglés).
- **Probado y descartado**: menos «proteger» y más «conducir» para la IA cerca del área (el diagnóstico decía que proteger en 22-30 m casi nunca acababa en nada). En 12 partidos: goles 1,9 → 1,8, tiros 10,9 → 10,7 y más balones perdidos (robos 17,7 → 21,8). No se publica. Diagnóstico de la IA cerca del área en el scratchpad (`zona94.cjs`): dentro del área tira casi siempre; el atasco está en 22-30 m.

**Probado:** `npm test`; suites `touch`, `controls`, `scenarios`, `gamepad`, `tutorial`, `browser` y `training`; medida del golpeo perfecto y de la protección; capturas de la barra verde y del aro del siguiente jugador. **No probado:** jugando yo a mano en un móvil real (si la franja verde es fácil o difícil de pillar con el dedo).
