# Golazo Liga — Matchday

Juego de fútbol 3D para navegador, con 96 clubes, cinco ligas y un modo Mi Equipo.
Se ejecuta con archivos estáticos y Three.js incluido en el repositorio; no requiere compilación ni CDN.

![Menú Matchday](docs/screenshots/home-desktop.webp)

## Ejecutar

```sh
python3 -m http.server 8765
```

Abre `http://localhost:8765`. En móvil, juega en horizontal. El audio requiere un primer toque.

## Partido

- Simulación a 60 pasos por segundo; orientación, pasos y tiempos de las acciones independientes del renderizado.
- Aceleración, frenada y conducción por toques. La recepción amortigua la velocidad entrante del balón.
- Pases rasos con desaceleración de rodadura, pases al espacio y centros por alto.
- Bloqueos contra el recorrido real del balón, en lugar de bloquear un tiro a distancia cuando se dispara.
- Dos líneas defensivas, amplitud, apoyos y ocupación del área. Planes Equilibrado, Posesión y Contraataque.
- Cámaras Retransmisión, Táctica y Cercana desde la previa.
- Descanso, cambios, tarjetas, faltas, penaltis, fuera de juego, tiempo añadido y repeticiones.

| Tecla | Con balón | En defensa |
| --- | --- | --- |
| Flechas / WASD | Mover; sin sprint se puede dosificar la velocidad con el stick táctil | Mover |
| J | Pase corto; mantener para pase elevado | Cambiar de jugador |
| K | Mantener y soltar para disparar | Entrada |
| L | Pase al hueco | Presión |
| I | Centro | Mantener para contener con menor velocidad |
| Shift | Mantener para sprint; toque para regate | Sprint |
| Escape / P | Pausa | Pausa |

Los cinco botones táctiles ofrecen las mismas acciones. Pausar o salir de la pestaña cancela las entradas mantenidas.

## Comprobar

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
npm run test:restarts
```

`tests/engine.test.js` comprueba la distancia de pase, colisiones entre pasos, aceleración y colocación táctica.
`tests/browser.cjs` comprueba navegación móvil, sobres, recepción, pausa, descanso y final, simulaciones completas y
liberación de texturas al reconstruir equipos. Genera capturas en una carpeta temporal; `ARTIFACT_DIR` permite elegirla.
`CHROMIUM_PATH` permite utilizar un navegador ya instalado.

## Alcance actual

Los jugadores son modelos procedurales estilizados, con animaciones por articulaciones; no son modelos escaneados ni
animaciones de captura de movimiento. Las pruebas automáticas de Chromium no sustituyen probar el tacto y rendimiento
en Safari de un iPhone real. La dificultad y las nuevas tácticas necesitan pruebas de juego con personas.

Mi Equipo y sus monedas se guardan en el navegador; la música personal se guarda en IndexedDB. No hay cuentas ni economía
validada por servidor. Este cambio no añade multijugador ni convierte la progresión local en un sistema competitivo seguro.

## Reinicios y siguiente fase

`js/restarts.js` controla preparación, orden pendiente, armado y liberación. Los saques de banda ofrecen receptor y
trayectoria, apoyos cercanos y lanzamiento por encima de la cabeza. No se convierte la pausa de preparación en
posesión activa al expirar un temporizador. Las salidas diagonales se clasifican por la primera línea cruzada.

El plan detallado para continuar la evolución completa del motor está en
[CLAUDE_MATCH_ENGINE_BRIEF.md](docs/CLAUDE_MATCH_ENGINE_BRIEF.md).
