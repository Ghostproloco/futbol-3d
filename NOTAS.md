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

## Pendiente
- Fueras de juego, faltas, cambio de campo en el descanso.
- Modo carrera: divisiones, monedas, fichajes, mejorar jugadores, estadio.
- Multijugador (posible reutilizar el servidor Colyseus de Legend Court).
