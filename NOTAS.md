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

## Pendiente
- Tiros libres con barrera, saques de esquina con centro dirigido, porteros que se lanzan.
- Modo carrera: divisiones, monedas, fichajes, mejorar jugadores, estadio.
- Multijugador (posible reutilizar el servidor Colyseus de Legend Court).
