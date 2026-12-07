# Prompt para Claude — evolución completa del partido de Golazo Liga

Copia desde la siguiente línea hasta el final en Claude Code, con acceso al repositorio.

---

Trabaja en **Ghostproloco/futbol-3d**. Quiero transformar Golazo Liga en un juego de fútbol 3D con partidos coherentes, controles precisos y presentación cuidada, tomando FIFA y PES como referencia de sensaciones. Implementa y verifica los cambios: no te limites a enumerar ideas, añadir menús o decir que ya parece un juego de consola.

Repositorio: https://github.com/Ghostproloco/futbol-3d
Juego: https://ghostproloco.github.io/futbol-3d/
Publicación: GitHub Pages desde `main`, carpeta raíz. Los cambios integrados en `main` se publican automáticamente.

## 1. Lee y reproduce antes de cambiar

Actualiza tu copia desde GitHub y lee README.md, NOTAS.md, las instrucciones del repositorio y las pruebas. Comprueba qué cambios hay ya integrados: otro desarrollador puede haber avanzado desde este documento. No sobrescribas trabajo reciente ni fuerces el historial.

Arquitectura actual:

- `index.html`, `css/style.css`: menú Matchday, selección de clubes, previa, ajustes, interfaz de partido, panel de saques y Mi Equipo.
- `js/main.js`: integración del partido, entradas, IA, reglas, balón, porteros, repeticiones, cámaras y flujo de pantallas. Todavía concentra demasiadas responsabilidades.
- `js/engine.js`: cálculos de movimiento, fricción de rodadura, pases, distancia a segmentos y objetivos tácticos.
- `js/restarts.js`: preparación, espera de orden, armado y liberación de los reinicios; dirección interior del saque de banda, trayectoria y primera línea de salida.
- `js/models.js`: modelos estilizados generados con Three.js y animaciones procedurales por articulaciones. No son modelos escaneados ni animación capturada.
- `js/data.js`, `js/real.js`: clubes, jugadores, atributos, apariencia y nombres.
- `js/myteam.js`: monedas, sobres, mercado y alineación, actualmente guardados en localStorage.
- `js/audio.js`, `js/music.js`, `assets/`: efectos, comentaristas y música personal en IndexedDB.
- `lib/three.module.min.js`: Three.js local. No requiere compilación ni CDN.
- `tests/engine.test.js`, `tests/restarts.test.js`: pruebas de cálculos y transiciones.
- `tests/browser.cjs`, `tests/restarts-browser.cjs`: pruebas del juego integrado.

Mantén las rutas relativas compatibles con `/futbol-3d/`. Conserva clubes, personalizaciones, música, sobres y guardados existentes. Si cambias un formato de datos, añade migración y recuperación ante datos inválidos.

## 2. Prioridad máxima: fiabilidad del partido

Antes de ampliar contenido, reproduce y registra los fallos con pasos concretos y resultado esperado. Comprueba especialmente:

- Banda en los dos lados, cerca del centro y de ambas esquinas, para ambos equipos y en ambas partes.
- Pulsar antes de terminar la preparación, mantener un botón, soltar fuera, cancelar un toque, tocar dos botones y pausar durante el armado.
- Pasar corto, lanzar largo, seleccionar otro receptor y apuntar hacia fuera del campo.
- CPU sacando: jamás puede empezar a conducir con el balón encima de la cabeza ni esperar indefinidamente.
- Rival situado exactamente encima del punto del saque o del sacador.
- Balón que cruza diagonalmente dos líneas en un paso: debe contar la primera salida real.
- Saque de centro después de un gol y tras el descanso: orientación, rival fuera del círculo y pase inicial útil.
- Córner con rematadores, marcas y alternativa de pase corto. No lanzar automáticamente fuera por apuntar hacia la portería desde detrás de los receptores.
- Saque de puerta corto y largo: presión rival legal y salida sin bucles.
- Faltas, penaltis, rojas, sustituciones, pausa, repetición y final de partido, sin estados incompatibles.

El balón debe permanecer muerto durante la preparación y el armado. El juego solo se activa cuando se libera. Una orden temprana debe guardarse y ejecutarse una sola vez cuando corresponda. Ningún temporizador debe depender del número de fotogramas dibujados.

Usa las reglas oficiales de IFAB como referencia y distingue simplificaciones del videojuego de reglas reales. Ejemplos importantes: distancia rival en banda, doble toque, imposibilidad de marcar directamente de banda, exenciones de fuera de juego y restricciones del portero al recibir de un compañero. No anuncies “reglamento completo” si solo cubres algunos casos.

Referencias:
https://www.theifab.com/laws/latest/the-throw-in/
https://www.theifab.com/laws/latest/offside/

## 3. Reestructura el motor sin romperlo

Separa progresivamente las responsabilidades en módulos de simulación, balón, posesión, acciones, árbitro/reinicios, IA, porteros, entradas, presentación y repeticiones. Define contratos y una única fuente de verdad para el estado del partido.

Distingue jugador que controla el balón, último toque, último pase, receptor previsto, tirador y origen de un reinicio. Evita banderas globales que queden activas al cambiar de estado. Restablece controles y acciones al reiniciar, sustituir, expulsar, pausar o salir al menú.

Mantén el paso fijo de simulación y verifica un comportamiento comparable a distintas tasas de renderizado. El renderizador debe leer la simulación; no decidir reglas, posesión ni tiempos de las acciones.

## 4. Movimiento, balón y controles

- Caminar, trotar y esprintar con stick analógico, aceleración y frenada claras, cambios de dirección con peso y respuesta rápida.
- Conducción con balón independiente entre toques, protección corporal y pérdida de control explicable al esprintar o girar bruscamente.
- Primer control según dirección, velocidad recibida, presión, atributos y pie disponible. Diferenciar pie, muslo, pecho y cabeza cuando la animación lo permita.
- Recepciones de saques y pases elevados: evitar que todos cabeceen automáticamente y creen un partido de pinball.
- Pase corto, potente, elevado, al hueco, centro y devolución. Orientación y fuerza deben producir resultados predecibles.
- Indicador discreto de receptor. Cambio manual de jugador orientado por el stick, con estabilidad para evitar cambios automáticos constantes.
- Entrada de pie, contención y plancha diferenciadas; robo condicionado por distancia al balón, ángulo y equilibrio. Evitar robos a distancia y faltas aleatorias sin contacto.
- En Android/iPhone, botones suficientemente grandes, sin tapar la zona de recepción. Manejar correctamente multitáctil, pérdida de foco y pointercancel.

## 5. IA colectiva y porteros

El equipo debe jugar como un conjunto: líneas con distancia razonable, amplitud, triángulos, apoyos por detrás, desmarques a la espalda, coberturas y ocupación del área. Evita que varios compañeros elijan el mismo destino o que los once persigan el balón.

Puntúa pases por tiempo de llegada e intercepción, orientación, presión y riesgo. Permite conservar, cambiar de banda, acelerar y volver atrás. Las dificultades deben cambiar decisiones, reacción y errores de forma explicable, sin teletransportes ni ventajas físicas arbitrarias.

Porteros: colocación, reacción, pasos de ajuste, estirada, blocaje, despeje, recuperación y salida. La parada debe depender de una intersección plausible con manos/cuerpo. Diferenciar tiro fuerte, balón dividido, centro y pase al pie. Verifica las reglas de cesión al portero. No sustituir la lógica por una probabilidad genérica de “parada”.

## 6. Jugadores, animación y presentación

Busca una silueta atlética legible y transiciones naturales: apoyo del pie, rodillas, caderas, pecho, equilibrio y seguimiento del balón. Sin pies patinando, cabezas giradas en exceso, cuerpos atravesándose o planchas eternas.

Si los modelos procedurales limitan el acabado, propón e integra una ruta real de modelos riggeados y clips compatibles, con licencias de uso comprobadas. No descargues personajes, caras, escudos o animaciones extraídos de FIFA/PES. No sustituyas calidad del partido por una imagen de portada que no represente el juego.

Cámara de retransmisión que encuadre balón, poseedor y opciones de pase; encuadre específico de reinicios, sin perder al receptor fuera de pantalla. Evita oscilaciones y cambios de zoom repentinos. Mantén radar e indicadores discretos.

Conserva y pule la identidad Matchday del menú. Mejora alineación sobre el campo, formación y planes tácticos si ya funcionan las reglas. Cada ajuste visible debe modificar realmente el partido. No añadas botones decorativos sin funcionalidad.

## 7. Rendimiento y guardados

Mide geometrías, materiales, texturas, llamadas de dibujo y duración de fotogramas. Reutiliza recursos y libera los exclusivos al cambiar equipos, repetir partidos o hacer sustituciones. Usa detalle por distancia y evita asignaciones grandes por fotograma.

Objetivo de fluidez: 60 FPS cuando el dispositivo lo permita y funcionamiento estable en dispositivos modestos; informa mediciones reales, no promesas. Chromium con renderizado por software no representa el rendimiento de un iPhone. Un navegador remoto con WebGL desactivado tampoco demuestra que el juego falle en el teléfono.

No conviertas una economía local en competitiva o de pago sin autoridad del servidor. Si se añade inicio de sesión o juego online, diseña validación de resultados, dinero y compras de forma separada y explícita.

## 8. Validación y entrega obligatorias

1. Ejecuta las pruebas existentes y añade regresiones que reproduzcan fallos reales antes de corregirlos.
2. Prueba los reinicios indicados arriba mediante la lógica real del partido, no solo utilidades aisladas.
3. Juega partidos con teclado y multitáctil. Simula varios encuentros completos con semillas y configuraciones documentadas; revisa tiempos, pases, pérdidas, tiros, paradas, goles y bloqueos.
4. Comprueba descanso, añadido, expulsiones, cambios, repeticiones y final. Las simulaciones sin dibujo deben usar el mismo motor.
5. Comprueba que se puede comprar, abrir un sobre, editar el equipo, volver y jugar sin perder datos.
6. Verifica pantalla móvil horizontal y zonas seguras. Deja claramente identificadas las pruebas que exigen Safari/iPhone real.
7. Integra los cambios por etapas verificables, con commits y descripción de problema, solución y validación. Actualiza README y NOTAS sin afirmar pruebas que no hayas realizado.
8. Revisa cambios nuevos de `main` antes de integrar. Publica por el flujo de GitHub autorizado y espera el resultado de Pages. Comprueba que el enlace sirve la versión nueva.

Entrega una explicación breve de lo corregido, pruebas ejecutadas, limitaciones pendientes y enlace jugable. No prometas que todos los bugs están resueltos ni que el resultado equivale a FIFA/PES sin evidencia de juego y calidad de assets.
