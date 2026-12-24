# Eleven Reign 27

- Lee primero [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) (auditoría, plan por fases, pendiente y bloqueado). Localiza el sistema en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Consulta [docs/STATUS.md](docs/STATUS.md) cuando importe el estado del juego, los fallos o el trabajo pendiente.
- Usa [NOTAS.md](NOTAS.md) como historial. Busca el encabezado o el término pertinente y lee solo esa sección.
- Empieza por `rg --files` y `rg -n` para encontrar funciones, referencias y pruebas. Lee fragmentos relevantes, especialmente en `js/main.js`.
- Excluye de las búsquedas exploratorias los recursos multimedia, las librerías externas, los archivos generados y los catálogos completos de jugadores. Ábrelos solo si la tarea los necesita.
- Haz los cambios sencillos sin subagentes. Conserva el comportamiento fuera del alcance pedido y resume en pocas líneas los cambios, las pruebas y los bloqueos.

## Pruebas según el cambio

Para documentación, revisa enlaces, rutas y comandos. Para cambios de código, elige las pruebas del sistema afectado. Usa `node --test tests/<módulo>.test.js` si existe una prueba unitaria específica y `npm test` para cambios compartidos o que afectan a varios sistemas.

| Sistema modificado | Pruebas de integración |
| --- | --- |
| Física, contactos, IA o dificultad | `test:scenarios`; `test:realism` para golpeo y movimiento |
| Saques, faltas, fuera de juego o penaltis | `test:restarts`; `test:scenarios` para faltas y tarjetas, `test:modes` para la tanda |
| Tiro, elección de pase, recepción o portero | `test:attack`, `test:reception` o `test:goalkeeper`, según la acción |
| Centros, cabezazos, duelos aéreos y rechaces | `test:aerial` |
| Controles, gestos y mando | `test:controls`; `test:touch`, `test:touch-options` (joystick, varios dedos, dedos perdidos, esquemas y ajustes), `test:menu-guide` o `test:gamepad` según el dispositivo o flujo |
| Arranque, menús, HUD, cámara o clima | `test:browser` para arranque y partido; `test:menu-guide`, `test:camera` o `test:weather` según el cambio |
| Competiciones, carrera, tutorial o entrenamiento | `test:modes`, `test:career`, `test:tutorial` o `test:training` para el modo afectado |
| Mi Equipo, cartas, códigos o administración | `test:premium`, `test:appearance`, `test:codes` o `test:admin` según corresponda |
| Guardado, cuenta y Firebase | `test:cloud` para interfaz; `test:cloud-rules` para reglas de Firestore; `test:cloud-adapter` para el adaptador |
| Repetición y vídeo | `test:clip` |
| Panel de rendimiento (`js/perf.js`) o el bucle de dibujo | `node --test tests/perf.test.js` y `test:perf` |
| Online | Comprueba con dos clientes la conexión, los controles de ambos y la revancha si se ven afectados. `test:touch-online` comprueba los controles del invitado sin servidor. |

Ejecuta los scripts `test:*` con `npm run <script>`. Para Chromium y los emuladores, consulta [README.md](README.md#comprobar) y [docs/FIREBASE.md](docs/FIREBASE.md). Si una prueba falla, indica si el fallo se reproduce en la rama base.
