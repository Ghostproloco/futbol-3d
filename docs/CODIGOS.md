# Códigos y ediciones históricas

La pestaña Códigos está dentro de Mi Equipo. No se muestran códigos nuevos antes de que el creador los comparta. Se aceptan mayúsculas/minúsculas, espacios y guiones ASCII. El historial muestra los regalos ya canjeados.

## Publicar una recompensa nueva

1. Añadir una entrada a `PROMOS` en `js/promo-codes.js`, con un `id` permanente, `codes`, `title`, `players`, `coins` y `gems`. Ambos saldos son enteros no negativos. `players: []` permite regalos de monedas o gemas solamente. `active: false` retira un código sin borrar su historial.
2. Para un jugador nuevo, añadir su ficha con un ID único en `SPECIAL_CARDS` (`js/special-cards.js`). No reutilizar IDs de jugadores ni de promociones. La validación de progreso admite automáticamente los IDs del registro y amplía el número máximo de cartas.
3. Publicar código y datos juntos y comprobar `npm test` y `npm run test:codes`. Los jugadores especiales no se añaden a los sobres, mercado o plantillas normales.

Los alias apuntan al mismo `id` de promoción y comparten el límite. Un jugador ya presente no se duplica, aunque un regalo distinto pueda incluirlo junto con monedas o gemas. Messi 105 no se reduce a 99 ni se entrena por encima de esa media; los atributos jugables siguen con límite 99. Antony puede entrenarse con gemas siguiendo las reglas existentes.

## Guardado y alcance

Se crea una copia de la cartera, se añaden las recompensas y su registro y se escribe todo junto mediante `writeProgress`. Solo después se sustituye el estado en memoria. Web Locks serializa canjes locales simultáneos donde está disponible; antes de cada canje se vuelve a leer el guardado para detectar cobros de otra pestaña. Sin Web Locks se conserva el guardado síncrono y la comprobación de uso. La nube conserva los IDs especiales y el historial mediante el sistema actual de progreso y conflictos; no se han cambiado las reglas de Firestore.

El límite es por partida guardada, no una garantía de una vez por persona para siempre. Restablecer el club crea otra partida. La economía y el catálogo son locales y públicos: no es un servicio de canje antitrampas ni un inventario autoritativo en servidor. Las cuentas conservan el aislamiento y control de revisiones ya existentes.

## Apariencia

Messi 2012: piel clara, pelo castaño medio con flequillo ladeado y nuca corta, sin barba, proporción de 1,70 m. Antony Ajax 2020: piel intermedia, pelo oscuro corto, sin barba, proporción de 1,72 m. La ficha histórica usa colores de Barcelona/Ajax y escudos procedurales del juego, sin añadir fotografías de terceros. En partido conservan la apariencia y visten la equipación de tu equipo. Los números de la alineación siguen las reglas del club.

Ajax fecha su fichaje el 22 de febrero de 2020 y su incorporación el 1 de julio de 2020: https://spanish.ajax.nl/archivo/ajax-firma-antony-matheus-dos-santos. Por eso `ANTONY2019` es un alias de compatibilidad; la carta dice 2020.

## Validación

76 unitarias, incluyendo transferencia a un segundo dispositivo con el adaptador de nube simulado, rechazo de IDs desconocidos y cobro único. Integración en Chromium: interfaz real, canje exacto, historial tras recarga, alias, Web Locks, fallo de almacenamiento y reintento, colocación en el once y arranque de partido. Regresión del centro de entrenamiento y cartera con `test:premium`. No se ha usado una cuenta Google personal ni un iPhone físico en estas pruebas.
