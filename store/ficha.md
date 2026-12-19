# Ficha de Google Play

Borrador basado en las funciones presentes en el repositorio. Antes de enviarlo, verificar la versión Android candidata y el estado de la app en Play Console.

## Nombre

Eleven Reign 27

## Descripción breve

Crea tu club, juega partidos 3D y reta a tus amigos en el campo.

## Descripción completa

Lleva tu equipo al campo en Eleven Reign 27, un juego de fútbol 3D con partidos rápidos, competiciones y una carrera como entrenador.

JUEGA A TU MANERA
Controla los pases, los tiros, los centros y los regates con los controles táctiles. También puedes conectar un mando compatible.

CONSTRUYE TU CLUB
Organiza tu once en Mi Equipo, mejora jugadores con las monedas y gemas que consigues jugando y desarrolla tu estadio.

PERSIGUE EL SIGUIENTE TROFEO
Disputa ligas y copas, gestiona tu plantilla en el modo carrera y supera los retos del entrenamiento.

RETA A UN AMIGO
Crea una sala y comparte su código para jugar online. Al terminar, podéis pedir la revancha.

GUARDA TU GOLAZO
Revive los goles desde dos ángulos y comparte un vídeo desde dispositivos compatibles.

La versión Android incluye clubes y jugadores con nombres inventados. Puedes jugar los modos individuales sin conexión. El modo online requiere Internet y otro jugador. El progreso de Android se guarda en el dispositivo.

## Material y verificaciones antes del envío

- Usar capturas del AAB candidato en Android y comprobar que coincidan con esta descripción.
- Revisar la política de privacidad y Seguridad de los datos. El cliente online envía nombre elegido, código de sala, controles y estado del partido a un servidor externo. Falta confirmar conservación de datos y registros del servidor.
- Sustituir en la política la referencia antigua a «Mi música» y revisar las afirmaciones generales sobre recogida de datos.
- Confirmar correo de asistencia, público objetivo, clasificación de contenido y países de publicación con el titular de la cuenta.
- Confirmar el canal de prueba y los requisitos que muestre Play Console para esta cuenta.
- Probar entrada por código, desconexión y revancha con dos dispositivos y el servidor real.
- La última release consultada es Android 1.0.3. Compilar una versión nueva desde main para incorporar los cambios posteriores antes de subirla.

## Datos del modo online comprobados en el cliente

| Datos enviados | Uso observado |
| --- | --- |
| Nombre elegido, código de sala y rol | Crear o entrar en la sala y mostrar al rival |
| Equipo elegido y nombres de sus jugadores | Preparar ambos clientes con las mismas plantillas |
| Posiciones, animaciones, balón, tiempo y marcador | Dibujar el partido del anfitrión en el dispositivo invitado |
| Dirección del joystick, botones y gestos | Controlar el equipo del invitado en la simulación del anfitrión |
| Petición de revancha y estado de conexión | Reanudar el encuentro o empezar otro |

El servidor configurado es `wss://api.legendcourt.com`. Una conexión al servidor también permite al proveedor recibir información de conexión, como la dirección IP. La conservación de registros, sus plazos y los responsables del tratamiento deben confirmarse con el operador. Esta tabla documenta el cliente y sirve para preparar la revisión de privacidad y Seguridad de los datos.
