# Ficha de Google Play (copiar y pegar en Play Console → Presencia en Google Play → Ficha principal)

**Nombre de la app** (máx. 30): Eleven Reign 27

**Descripción breve** (máx. 80):
Rule The Game. Fútbol 3D: modo carrera, liga, copa y Mi Equipo.

**Descripción completa** (máx. 4000):
Eleven Reign 27 (ER27) es un juego de fútbol 3D pensado para jugar con el móvil en horizontal.

⚽ PARTIDOS CON CONTROL REAL
Joystick y botones táctiles: pase raso o bombeado, al hueco, centro, tiro con efecto, vaselina, regates con gesto, entradas y presión. Las flechas en el campo te enseñan el tipo de pase o de tiro antes de soltarlo.

👔 MODO CARRERA
Elige club y vive temporada tras temporada: liga y copa, objetivos de la directiva, jugadores que crecen o se retiran, cantera y fichajes con presupuesto. Entre partidos, noticias del mánager: lesiones, rachas, ofertas por tus jugadores, ruedas de prensa y la moral del vestuario.

🏆 LIGA, COPA Y COPA DE EUROPA
Tablas, eliminatorias y tandas de penaltis jugadas. La Copa de Europa tiene himno propio, sorteo animado de grupos, una final con estadio engalanado y la ceremonia del trofeo.

🩹 PARTIDOS VIVOS
Lesiones por entradas duras (el jugador sale cojeando y entra un suplente), cansancio que se arrastra entre partidos y obliga a rotar, charla del descanso que cambia el ritmo del equipo, barrera que salta en las faltas, córners ensayados y porteros que estudian a tus lanzadores de penalti.

⭐ MI EQUIPO
Abre sobres, ficha en el mercado, mejora tu química y sube de división.

🌧 AMBIENTE
Partidos de noche, de tarde o con lluvia, comentarista en español, repeticiones y celebraciones.

🎓 TUTORIAL Y ENTRENAMIENTO
Aprende los controles paso a paso y practica con ejercicios.

🔔 Recordatorios opcionales de tu próximo partido y de los retos de la semana.

Sin anuncios y sin compras con dinero real. Todos los clubes y jugadores son inventados.

**Categoría**: Juegos → Deportes
**Etiquetas**: fútbol, deportes, 3D
**Correo de contacto**: (el tuyo, obligatorio)
**Política de privacidad**: https://ghostproloco.github.io/futbol-3d/privacidad.html

**Gráficos** (carpeta app/store/):
- Icono 512×512: `icono-512.png`
- Gráfico destacado 1024×500: `grafico-destacado.png`
- Capturas de teléfono (1920×1080): `capturas/*.jpg` (6 capturas de la versión de tienda, con nombres inventados). Para rehacerlas: `node tools/store-shots.cjs`

## Respuestas de los formularios (Contenido de la app)
- **Política de privacidad**: la URL de arriba.
- **Anuncios**: No, la app no contiene anuncios.
- **Acceso a la app**: Toda la funcionalidad está disponible sin restricciones (no hay inicio de sesión).
- **Clasificación de contenido**: categoría "Juego". Violencia: no. Miedo: no. Sexo: no. Lenguaje: no. Drogas: no. Apuestas o juegos de azar con dinero: no. ⚠️ Pregunta de "elementos aleatorios" (sobres): sí hay sobres con jugadores al azar, pero se compran sólo con monedas del juego, nunca con dinero real. Las probabilidades de cada sobre se ven en Mi Equipo → Sobres → "Probabilidades" (v60). Interacción entre usuarios: no. Compras digitales: no.
- **Público objetivo**: 13 años o más (evita los requisitos extra de apps para niños).
- **Seguridad de los datos**: ¿Recoge o comparte datos? **No**. (Todo se guarda en el dispositivo; no hay cuentas ni analítica. Las notificaciones son locales, programadas en el propio móvil.)
- **App gubernamental / financiera / de salud**: No.
- **Pagos (Google Play Billing)**: no hace falta: la app no vende nada con dinero real (monedas y gemas se ganan jugando). Si algún día se venden gemas, hay que usar Google Play Billing (no Stripe) y cambiar las respuestas de "Compras digitales" y de los sobres (con dinero real, PEGI añade "Compras en el juego (incluye elementos aleatorios)").
- **Conexiones**: comprobado (v60) que la versión de tienda no hace ninguna petición a internet: sin cuenta, sin Firebase, sin analítica.
- **Borrar cuenta**: no aplica (no hay cuentas en la versión de tienda).
- **Nombres**: los clubes son inventados y los jugadores llevan nombres inventados que recuerdan a los reales (v59, `tools/store-names.cjs`). La app no lleva dentro nombres reales de jugadores, entrenadores ni súper cartas: `app/build-www.sh` los quita y falla si queda alguno.

## Prueba cerrada (antes de producción)
Las cuentas de desarrollador personales nuevas deben hacer una **prueba cerrada con al menos 12 testers durante 14 días seguidos** antes de poder pedir acceso a producción.
1. Play Console → Pruebas → **Prueba cerrada** → Crear canal (o usar "Alpha").
2. **Testers**: crea una lista de correo con 12 o más cuentas de Gmail (amigos, familia). Cada uno debe **aceptar la invitación** con el enlace de suscripción y **dejar la app instalada** los 14 días.
3. **Crear versión**: sube el `.aab` firmado que sale de GitHub Actions (pestaña Actions → "Android" → artefacto). Notas de la versión: "Primera prueba cerrada".
4. Enviar a revisión. Tras 14 días con 12 testers: Panel → **Solicitar acceso a producción** (preguntas sobre la prueba: cómo reclutaste testers, qué comentarios hubo y qué cambiaste).
