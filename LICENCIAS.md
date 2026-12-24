# Licencias y uso comercial

Inventario de todo lo que lleva el juego y si se puede vender. **Tienes que revisarlo tú antes de cobrar.** Esto es una guía práctica, no asesoría legal.

## Resumen: qué versión vender

| Versión | Nombres reales (clubes, jugadores, Copa de Europa) | Para vender |
|---|---|---|
| Web pública (`STORE = false`) | Sí: plantillas reales, Equipo de la Semana, cartas de Messi y Antony | **No.** Usar nombres y caras de jugadores y escudos de clubes sin licencia es arriesgado si cobras (anuncios, compras dentro del juego, suscripciones). |
| Tienda (`STORE = true`, `tools/android/build.sh`) | No: clubes y jugadores inventados, sin Messi/Antony, sin Equipo de la Semana real | **Sí**, si se resuelven los puntos de abajo marcados como "pendiente". |

Los jugadores pueden escribir nombres ellos mismos con el editor; eso sí está permitido (lo hacen otros juegos de fútbol sin licencia), siempre que el juego no los traiga ya puestos.

## Código y bibliotecas

| Qué | Licencia | Uso comercial |
|---|---|---|
| Código del juego (`js/`, `css/`, `index.html`) | Tuyo | Sí |
| Three.js r170 (`lib/three.module.min.js`, `lib/addons/`) | MIT | Sí; mantener el aviso de copyright de MIT |
| colyseus.js (`lib/colyseus.js`) | MIT | Sí |

## Modelos y animaciones

| Qué | Origen | Licencia | Uso comercial |
|---|---|---|---|
| `assets/players/jugador.glb` (cuerpo, cara, ojos) | Quaternius, Universal Base Characters | CC0 1.0 | Sí, sin condiciones |
| `assets/players/jugador-lod.bin` (malla lejana: índices simplificados de `jugador.glb` con meshoptimizer) | Derivado del anterior | CC0 1.0 | Sí |
| Animaciones de correr, andar, plancha, caídas, celebraciones (`anims.json`) | Quaternius, Universal Animation Library 1 y 2 | CC0 1.0 | Sí |
| Tiros, pases, levantarse (`anims.json`) | Base de datos de captura de movimiento de CMU | Libre, también comercial; pide citarla (ya está en `assets/players/LICENCIA.txt`) | Sí |
| Golpeos de empeine y penaltis, pase con el interior, saque de banda, celebraciones, tarjeta del árbitro, portero preparado, defensa de cara (`anims.json`, clips `Kick_AR*` y `AR_*`) | Anderson Rohr, «Free mocap pack 05: Soccer» | Uso comercial permitido, sin atribución obligatoria; **no se puede redistribuir el pack tal cual**: aquí sólo va lo convertido y recortado al esqueleto del juego. Los FBX originales están en un repositorio privado | Sí |
| Locomoción y conducción por captura (`mm.bin`, v117): andar, trotar, correr, frenar, girar, salir, ir de lado y de espaldas | Base de datos de captura de movimiento de CMU | Libre, también comercial; pide citarla (está en `assets/players/LICENCIA.txt`) | Sí |
| Regates, robos, controles, paradas y conducción (`mm.bin`, v117) | Anderson Rohr, «Free mocap pack 05: Soccer» | Uso comercial permitido; **no se puede redistribuir el pack tal cual**: aquí sólo va lo recortado y convertido al esqueleto del juego | Sí |
| Estadio, gradas, público, árbitro, balón | Hechos con código (geometría y texturas generadas en `js/`) | Tuyo | Sí |

No usar animaciones de Mixamo: sus condiciones prohíben redistribuir los archivos tal cual, y este repositorio es público.

## Imágenes

| Qué | Origen | Uso comercial |
|---|---|---|
| `assets/menu/*.webp`, `assets/ui/*.webp` | Generadas con IA para este proyecto, sin marcas ni personas reales (ver sus README) | Sí |
| Iconos de controles | SVG originales en `js/ui-art.js` | Sí |
| `icons/` | Del proyecto | Sí |

## Sonido

| Qué | Origen | Uso comercial |
|---|---|---|
| `audio/music/rise-to-glory.mp3` | Canción tuya | Sí |
| Comentarista `assets/voz/a` y `assets/voz/b` | ElevenLabs (`tools/comentarista.py`) | **Depende de tu plan de ElevenLabs.** El plan gratuito no permite uso comercial; los planes de pago sí (también para lo generado mientras estabas en ese plan). Pendiente: confirmarlo en tu cuenta. |
| `assets/sfx/*.mp3` (público, pitido, golpeo, "uyyy") | Añadidos en la tanda 3 junto al comentarista; el origen no quedó apuntado | **Pendiente.** Si salieron de ElevenLabs, vale lo mismo que para las voces. Si no estás seguro, se pueden sustituir por sonidos CC0 (por ejemplo de freesound.org con filtro "Creative Commons 0") o por sonidos generados con código. |

## Datos

| Qué | Uso comercial |
|---|---|
| Plantillas reales (`js/real.js`) | **No** en la versión de pago; se desactivan con `STORE = true` |
| Equipo de la Semana (`js/totw-data.js`) | **No**; sólo se muestra si `REAL_ON` (también se quita del código de administración "stars" en la versión de tienda) |
| Cartas Messi/Antony (`js/special-cards.js`) | **No**; se quitan con `STORE = true` |
| Nombres de competiciones | Se usan nombres genéricos ("Copa de Europa", "Copa de Campeones"), sin logotipos oficiales |

## Cómo ganar dinero sin problemas

1. Publicar la versión de tienda (`STORE = true`): clubes y jugadores inventados.
2. Confirmar el plan de ElevenLabs para las voces y aclarar el origen de `assets/sfx` (o sustituirlos).
3. Vender cosas que son tuyas: sobres, monedas, gemas, pase de temporada, estadio, botas, equipaciones inventadas, quitar anuncios.
4. Política de privacidad (`privacidad.html`) y, si hay compras, las normas de pago de Google Play y Apple.
