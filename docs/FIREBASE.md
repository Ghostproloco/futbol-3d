# Cuenta de Google y guardado

Proyecto dedicado: `golazo-futbol-3d`. Aplicación web: `1:1026062521183:web:89e2e4cb371ed5cd66dcea`.
Firestore Standard, base `(default)`, región `europe-west1`. Google está habilitado y `ghostproloco.github.io` está autorizado.

Al abrir el juego puedes entrar con Google o jugar como invitado. La cuenta guarda Mi Equipo (plantilla, monedas, mejoras y divisiones), competiciones, carrera, eventos, logros y tutorial. No sincroniza un partido que está en curso. Son seis claves explícitas en `progress-store.js`; música, controles y preferencias gráficas permanecen en el dispositivo. Google solo autentica: no se pide acceso a Drive.

El progreso se guarda localmente inmediatamente y se envía tras 1,5 segundos sin cambios. Una transacción comprueba la revisión anterior para impedir sobrescribir una partida más reciente de otro dispositivo. Si hay dos partidas diferentes, el usuario elige y se conserva una copia local de ambas. Al cambiar de cuenta se recarga el juego para vaciar las cachés de los modos. Invitado y cuentas tienen copias separadas. Sin red se conserva el progreso local; hay botón para reintentar. Antes de cambiar de dispositivo, comprobar «Guardado en tu cuenta de Google».

Cada cuenta solo puede leer y escribir `golazoSaves/{su uid}`. No se permite enumerar partidas ajenas ni borrar documentos. Las reglas validan campos, tamaño, revisión y fecha del servidor. El contenido JSON se almacena como texto para admitir las matrices anidadas de los calendarios de competición. Esto es sincronización de un juego individual: no convierte la economía local en una economía competitiva autoritativa de servidor.

## Mantenimiento

La configuración web de `js/firebase-config.js` es pública por diseño. Nunca añadir contraseñas, secretos OAuth ni cuentas de servicio al repositorio.

```sh
npm ci
firebase login
firebase deploy --only firestore:rules --project golazo-futbol-3d
npm test
npm run test:cloud
npm run test:cloud-rules
npm run test:cloud-adapter
```

Las pruebas con emulador requieren Java 21 y Chromium de Playwright (`npx playwright install chromium` o `CHROMIUM_PATH`). El proyecto `demo-golazo` no escribe datos reales. `FIREBASE_SDK_CACHE` es una opción de pruebas para servir copias locales de los tres módulos oficiales del SDK 13.4.0.

El inicio de sesión usa una ventana de Google abierta directamente al pulsar el botón, para conservar el gesto requerido por Safari. Si el navegador integrado bloquea la ventana, abrir el juego en Safari. No se debe pedir al jugador ningún código de administración de Firebase: esos códigos solo son para configurar el proyecto.

## Límites de la comprobación

Hay pruebas unitarias de recuperación, aislamiento de cuentas, conflictos, desconexión y cambios durante una escritura; pruebas de interfaz; reglas ejecutadas con Firestore Emulator; e integración del adaptador con el SDK y Auth/Firestore emulados. La prueba emulada no equivale a iniciar sesión con una cuenta real ni a probar Safari en un iPhone físico.
