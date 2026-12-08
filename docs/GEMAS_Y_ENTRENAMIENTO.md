# Mi Equipo: gemas y centro de rendimiento

Las monedas se usan para fichajes y sobres. El desarrollo de jugadores de Mi Equipo se compra únicamente con gemas en la pestaña **Entrenar**. Selecciona un jugador, consulta su overall y atributos antes/después, y pulsa **Entrenar · +1 OVR**. No basta con tener monedas: el saldo de gemas debe cubrir la sesión.

Cada sesión aumenta el overall y los atributos en un punto, con límite de 99 y un máximo de cinco sesiones por jugador. La química sigue afectando al rendimiento en el partido; no compra niveles de overall. El modo Carrera conserva su propio sistema de progresión.

## Saldos y recompensas

- Cartera nueva o partida antigua sin campo `gems`: 60 gemas iniciales. La migración no repone un saldo existente de cero ni borra jugadores, monedas, niveles o temporadas.
- Partido terminado en la liga de Mi Equipo: victoria 12, empate 7, derrota 4 gemas.
- Objetivo diario completado: 3 adicionales, solo al completarlo.
- Ascenso de división: 15 adicionales. Campeón de la División 1: 20 adicionales.
- Canjes: 600 monedas → 20 gemas; 1600 → 60; 3400 → 140. Todos son canjes con moneda del juego.

Coste: `20 + 15 × nivel actual + 5 × max(0, ceil((overall base − 75) / 5))` gemas. Un jugador de overall base 73 paga 20, 35, 50, 65 y 80 gemas por sus cinco sesiones. Se muestran el precio, el resultado y cualquier saldo que falte antes de pulsar.

Las partidas conservan las mejoras anteriores. La compatibilidad `My.upgradeCard()` aplica las mismas reglas de gemas; no hay una ruta alternativa de mejora con monedas.

## Guardado

Gemas y niveles viajan juntos dentro de `gl_my`, con las copias locales, cuentas separadas y control de revisiones de Firebase ya existentes. La validación rechaza gemas negativas, fraccionarias o de tipo incorrecto y sigue aceptando partidas antiguas sin ese campo. Entrenar y canjear escriben primero el nuevo estado; si falla el almacenamiento local, no se consumen monedas/gemas ni se aplica una mejora solo en memoria.

Es una economía de juego individual con sincronización; no es una economía autoritativa competitiva ni un sistema de cobros con dinero real.

## Diseño

Botones de partido con iconos vectoriales, superficies de cristal y acentos distintos para tiro, pase, hueco y sprint. Se conservan las zonas táctiles y los gestos. Menú, pestañas, tarjetas, cartera, centro de rendimiento y sobres comparten una paleta grafito, azul hielo y oro. Los menús se pueden abrir en vertical; el partido mantiene el aviso para girar el teléfono.

Las imágenes nuevas de moneda, gema y sobre se generaron para el proyecto y se optimizaron a WebP con transparencia: [assets/ui](../assets/ui). Las capturas son de partidas de prueba: [docs/capturas/premium](capturas/premium).

## Comprobaciones

- `npm test`: migración única, entrenamiento solo con gemas, saldo insuficiente, propiedad, límite +5/99, canje, recompensas y guardado compatible.
- `npm run test:premium`: migración de una partida con niveles anteriores, entrenar desde la interfaz, recargar, bloqueo sin gemas aunque sobren monedas, canje, vista móvil/vertical, iconos tras cambiar etiquetas, recompensas de liga/objetivos/ascenso/campeonato y fallo de almacenamiento sin consumo.
- `npm run test:browser`, `npm run test:touch`, `npm run test:cloud`: regresiones del juego, controles y cuenta.

Pendiente probar tacto, Safari y rendimiento en un iPhone físico y valorar los costes jugando temporadas completas. Los precios y recompensas actuales son decisiones de diseño iniciales, no resultados de una prueba de equilibrio con jugadores.
