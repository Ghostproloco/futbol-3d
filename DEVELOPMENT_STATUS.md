# Estado del desarrollo · Eleven Reign 27

Documento vivo para continuar el trabajo sin volver a investigar el proyecto entero. Historial detallado por versión en
[NOTAS.md](NOTAS.md); mapa de módulos en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Actualizado: 16 de diciembre de 2026 · publicada **v112** · en curso **v113** (rama `claude/v113-contacto`, sin publicar).

## Cómo se trabaja

- Juego estático (Three.js r170, sin compilación). `main` se publica solo en GitHub Pages y Cloudflare: **no se mezcla a `main` sin autorización** de la persona dueña (plan maestro, regla «no publicar en producción sin mi autorización»).
- Cada versión: rama `claude/vNNN-tema`, `node tools/version.cjs`, sección en NOTAS.md, PR. Pruebas según [AGENTS.md](AGENTS.md#pruebas-según-el-cambio).
- Mediciones de partido: autoplay con semilla (`__game.sim(segundos, dificultad)` con `Math.random` sustituido por un generador con semilla). Script de referencia: `tools/partidosbench.cjs`.

## Auditoría de la v111 (motor, animación, controles, rendimiento)

Revisión del código hecha el 16-12-2026. «Existe» significa que está en el código y lo cubre alguna prueba; no que esté probado en móviles reales.

| Sistema | Qué hay | Qué falta o flojea |
| --- | --- | --- |
| Movimiento | `engine.js`: `driveUser` (jugador controlado: giro de rumbo limitado por velocidad, clavar el pie en cambios > 125º, filtro del stick de 40 ms), `moveVelocity` (IA: aceleración y frenada según regate y velocidad), cansancio que baja la velocidad máxima (`spd`). | Aceleración muy alta (14-20 m/s²): responde bien, pero un rápido y uno lento arrancan casi igual; sólo cambia la velocidad punta. No hay peso/complexión en la aceleración. |
| Conducción | `carryBall`: balón relativo al pie, toques sincronizados con la zancada (IK en `skinned.js`), más pegado con un rival cerca, duelos de cuerpo (bloqueo de frente, hombro con hombro según fuerza). | **Hasta v111, sin errores naturales**: el toque salía siempre perfecto. → v112. |
| Primer toque | `contact.js` `controlCapacity` (regate, zona del cuerpo, de espaldas, presión, preparado, cansancio) y `touchOutcome` (control, control largo, desvío). Control orientado con el stick. | **Hasta v111, sin pie malo, sin bote ni carrera del receptor**, y todo control por debajo del límite quedaba perfecto. → v112. |
| Pie bueno | No existía. El pie de golpeo era el del lado del balón por 4 cm (casi al azar). | → v112. |
| Tiro | `shotAim`/`doShot`: precisión por distancia, tiro, orientación, presión y cansancio; tipos normal, colocado, exterior, potente, raso, vaselina, de primeras, volea; golpeo perfecto. | Sin volea/semivolea con su propia física de golpeo; sin chilena/tijera/tacón. |
| Pase | Raso, bombeado, al hueco (raso y alto), pared, centros; error por pase y (v112) pie malo; el balón puede ser interceptado (`ballContacts`). | Sin pase de tacón ni exterior propios; sin centro al segundo palo elegible. |
| Contacto | Entradas de pie y en plancha por geometría del pie (`tackleContact`), faltas y tarjetas sin azar, desequilibrio y tropiezo (`balanceT`, `stun`), protección del balón (v94), duelos aéreos. | Choques sin balón (bloqueos de carrera) y disputas de balón suelto cuerpo a cuerpo. → v113. Faltan las faltas por empujón sin balón. |
| Porteros | `keeper.js`: colocación geométrica, estiradas, blocaje, desvío a córner, salidas en mano a mano y a pases al hueco, saque largo bajo presión. | Paradas con el pie, despeje de puños elegido, portero líbero. |
| IA | `ai.js`/`support.js`: forma por formación, presión, desmarques, paredes, pases al hueco, línea defensiva y fuera de juego, estilo por club y entrenador, mentalidad según el marcador (`allout`, `park`). | Marcaje individual, presión tras pérdida explícita, coberturas medibles. |
| Animación | Esqueleto único con mocap CMU (locomoción, frenadas, giros) y Anderson Rohr (golpeos, portero, celebraciones); IK de pierna en el golpeo y en el toque. Licencias en [LICENCIAS.md](LICENCIAS.md). | IK de pies contra el suelo en toda la locomoción, aditivas de torso/cabeza más allá de la mirada. |
| Rendimiento | Paso fijo a 60 Hz con dibujo interpolado (v110), límite de FPS, calidad automática sostenida, LOD y recorte (v81). JS ≈ 7 % del tiempo de CPU medido; el cuello de botella en móvil es la GPU. | Sin herramienta de diagnóstico exportable (FPS percentiles, draw calls) para móviles reales. |
| Economía y guardado | Todo en el cliente (`localStorage`); la nube (Firestore) guarda un `payload` opaco por usuario con revisión creciente (`firestore.rules`). | **La economía no es segura**: el cliente puede asignarse monedas, gemas y cartas. Válido para juego offline; no para ranking ni compras. Necesita un servidor de confianza (fase «Secure Football»). |
| Online | Colyseus en `api.legendcourt.com`, el anfitrión simula y el invitado interpola; reconexión y revancha. | Sin autoridad de servidor ni validación de resultados: no sirve para clasificatorias. |

## v112 · Jugabilidad realista 1 (publicada el 16-12-2026, PR #119)

Ver la sección v112 de [NOTAS.md](NOTAS.md) para el detalle, las pruebas y las mediciones.

- `js/technique.js` (nuevo): pie bueno y pie malo (1-5★) estables por jugador, penalización del pie malo, elección del pie de golpeo, gravedad del primer toque y probabilidad de toque largo.
- Golpeo: con tiempo se usa el pie bueno; con prisa (rival encima, carrera rápida o de primeras) el del lado del balón. Con el pie malo: más error y menos potencia en tiros y pases. Las animaciones de golpeo usan ya el pie que corresponde (los zurdos chutan con la izquierda).
- Primer toque: el pie malo, el balón que llega botando (si no iba para él) y recibir esprintando cuestan más. Un control muy justo deja el balón suelto a 1-3 m (`rough_touch`), y uno justo tarda más en arrancar.
- Conducción: toques largos ocasionales (`long_touch`, balón suelto 2-3,5 m/s más rápido que el jugador) esprintando, girando fuerte, cansado o con un rival encima; mucho menos con buen regate.
- Medido en 30 partidos automáticos frente a 40 de la v111: goles 1,4 → 1,7 (dentro del ruido), tiros 11 → 10,5, robos 16,2 → 14 (parte de las pérdidas son ahora balones sueltos). Tabla completa en NOTAS.
- Cartas: muestran el pie bueno y las estrellas de pie malo.

## v113 · Contacto y aceleración (hecho, pendiente de autorización para publicar)

Ver la sección v113 de [NOTAS.md](NOTAS.md).

- `js/athletics.js` (nuevo): masa (complexión y altura), capacidad de arranque, curva de aceleración, efecto del cansancio, choque entre cuerpos y puntuación del balón dividido.
- Aceleración (`moveVelocity` y `driveUser` en `engine.js`): se acelera más en los primeros pasos y menos cerca de la punta; arrancan mejor los rápidos, ágiles y ligeros; cansado se arranca peor. El jugador medio tarda lo mismo que antes en 10 m.
- Choques sin balón (`bodyBump` en `main.js`): el más pesado se mueve menos, los dos pierden la velocidad con que se acercaban; entre rivales, un golpe fuerte desequilibra o hace tambalearse (animación `Hit_Chest`).
- Balón dividido a ras de suelo (`looseDuel`): si un rival llega a la vez, decide el cuerpo, lo lanzado que llega, defensa/regate y la distancia; a veces chocan y sale rebotado.
- Descanso: los goles de un jugador van en una línea y el panel se desplaza si no cabe (antes, con muchos goles, los botones quedaban fuera de la pantalla).
- Medido en 80 partidos por versión: goles 1,58 → 1,94; ~20 desequilibrios y ~8 tambaleos por partido; ~4 balones divididos por partido; sin más faltas ni fueras de juego.
- Delantero que acompaña a la línea (`ai.js`): si ve subir la defensa de forma continua se queda algo más atrás; una subida brusca le sigue pillando en fuera de juego. Arregla `delantero_al_hombro_del_ultimo_defensa`, que había destapado el choque nuevo.

## Pendiente (siguiente tarea viable)

1. **Ajustar con personas** el contacto de la v113: si los tambaleos o los balones divididos se notan demasiado o demasiado poco (umbrales en `bumpEffect` y `looseScore`), y si sobran goles (la curva de arranque 1,3 / 0,5 / 0,4 los devuelve al nivel de la v112).
2. **Pruebas al límite**: revisar las comprobaciones de `scenarios` que dependen de una sola posición fija (entrada de lado) para que midan con variaciones.
3. **Ajustar con personas**: frecuencia de toques largos y malos controles del jugador que manejas (sensación con el dedo).
4. **v114 · Atributos que importan**: medir con escenarios que 95 de velocidad/regate/tiro se nota frente a 60 sin ser invencible (pruebas automáticas por atributo).
5. **v115 · Tiro y pase**: semivolea y volea con física propia, pase de tacón/exterior, centro al segundo palo.
6. **Pruebas con fallos que ya venían de la v111**: `tests/menu-guide.cjs` espera 8 mosaicos en el inicio y hay 9 (desde el Reto Relámpago); `attack` «hueco» y `salida_portero` son intermitentes (la defensa no interviene en los intentos malos). Revisar si las pruebas están anticuadas o hay algo que corregir.
7. Diagnóstico de rendimiento exportable (FPS medios, percentiles, draw calls) para probar en móviles reales.

## Bloqueado o con dependencia externa

- **Pruebas en dispositivos reales** (iPhone/Safari, Android 90-120 Hz): sólo las puede hacer la persona dueña. Todo lo medido aquí es en Chromium sin pantalla.
- **Economía segura, ranking online y divisiones competitivas**: necesitan un servidor con autoridad (no hay Cloud Functions sin el plan de pago de Firebase; el servidor de Legend Court en Hetzner es una opción a decidir). No se activa nada de pago sin autorización.
- **Blender** no está instalado en este entorno; los scripts de `tools/blender/` se pueden ejecutar donde lo esté.
- **Comentarista en inglés**: grabar voces cuesta créditos de ElevenLabs; pendiente de autorización.
