# Movimiento, recepción y golpeo — primera entrega

## Cambios

- El receptor humano asistido y los compañeros de la CPU usan el punto de intercepción de la trayectoria actual de un pase raso. El destino inicial ya no manda si el balón cambia de trayectoria. El punto de caída se conserva para envíos aéreos mientras el balón está alto.
- La estimación distingue correr hacia el balón de correr alejándose de él. El receptor frena al acercarse al control. Mantener el stick del pase sigue permitiendo la recepción; cambiarlo de dirección deliberadamente conserva el control manual.
- Preparar un tiro lleva más tiempo si se llega esprintando o hay que girar. El jugador frena y se orienta; el balón se acomoda con toques cortos y sale al final de la preparación. El partido continúa durante el gesto.
- El pie de apoyo queda bajo el cuerpo, y la pierna de golpeo se calcula con dos articulaciones hacia la posición del balón. El seguimiento empieza en la misma pose de contacto. Se elimina el retraso del suavizado visual durante este gesto.
- Si pierde el balón durante la preparación, se cancela el golpeo. Si el balón se aleja del alcance del pie, no sale un tiro a distancia. Tras el golpeo hay una recuperación breve de 120 ms (tiro) o 45 ms (pase).
- Césped con detalle fino, bandas de siega, desgaste suave delante de las porterías, líneas de 12 cm y arcos de córner. Una sola textura generada al arrancar: no se añaden briznas de geometría ni trabajo por fotograma.

## Comparación reproducible

La misma prueba se ejecutó sobre `18737dc` y sobre esta entrega, con la misma semilla y situaciones. Datos completos: [comparacion.json](capturas/realismo/comparacion.json). Son casos concretos, no porcentajes generales de acierto en partidos.

| Comprobación | Antes | Después |
| --- | --- | --- |
| Pase raso con destino antiguo desviado | No se acerca ni recibe | Se acerca y recibe |
| Seis pases con receptor quieto, lateral o alejándose | 5 recibidos | 6 recibidos |
| Velocidad del tirador al contacto en el caso de esprint | 2,02 m/s | 0 m/s |
| Tiempo desde soltar TIRO al golpeo en ese caso | 183 ms | 283 ms |
| Compañeros y reloj durante el tiro | Siguen | Siguen |

Pruebas: `npm test`, `npm run test:realism`, `npm run test:reception`, `npm run test:scenarios`, `npm run test:browser`, `npm run test:touch`. Las pruebas de jugabilidad aíslan la conexión externa a Google; las de cuenta y guardado siguen separadas.

Capturas del mismo gesto: [preparación](capturas/realismo/tiro-armado.jpg), [contacto](capturas/realismo/tiro-contacto.jpg), [seguimiento](capturas/realismo/tiro-seguimiento.jpg).

## Próximas fases y límites

Esta entrega mejora el motor y las poses procedurales existentes. Los jugadores siguen siendo modelos procedurales estilizados. La siguiente mejora visual grande requiere un rig de calidad, animaciones de locomoción y transiciones, más ajustes para recepción con pecho, voleas, porteros y balón parado. Los saques conservan su propio sistema; los remates de primeras siguen siendo inmediatos para no perder la ventana de contacto. No se ha convertido el juego en un simulador del nivel visual de FIFA/PES.

Falta valorar la sensación con una persona jugando partidos completos y probar Safari, tacto y rendimiento en un iPhone físico. No se ha medido una mejora general de goles, victorias o dificultad.
