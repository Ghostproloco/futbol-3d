# Eleven Reign 27 (ER27) · App de Android para Google Play

El juego se mete en una app de Android con **Capacitor** (todos los archivos van dentro: funciona sin conexión).
La app es la **versión de tienda** (`js/store-build.js` → `STORE = true`, lo pone `build-www.sh`):
- clubes y jugadores con **nombres inventados** (los reales sin licencia harían que Google rechace o retire la app);
- sin las cartas de jugadores reales (Messi, Antony) ni sus códigos;
- sin "Guardar con Google" (ese inicio de sesión no funciona dentro de una app; en la web sigue igual);
- en horizontal, a pantalla completa y sin apagar la pantalla;
- **notificaciones locales** (`js/native.js`): al día siguiente (próximo partido de la carrera u objetivos del día), a los 3 días y los lunes (retos nuevos). El permiso se pide tras el primer partido; se apagan en Ajustes;
- **botón atrás** de Android: pausa el partido, vuelve a la pantalla anterior o sale desde el inicio.

GitHub la compila solo (no hace falta ordenador). El resultado sale en **Releases** del repositorio.

## Pasos (todo desde el iPhone)

### 1. Cuenta de desarrollador (una vez, lo haces tú)
1. Entra en https://play.google.com/console y crea una cuenta **personal** (25 $ una sola vez; pide DNI o pasaporte para verificar).
2. Con cuenta personal nueva, Google obliga a una **prueba cerrada con al menos 12 personas durante 14 días** antes de poder publicar para todo el mundo. Necesitan un Android.

### 2. Clave de firma (una vez, sin que nadie la vea)
1. GitHub (web) → tu foto → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
   - Nombre: `clave-android`. Caducidad: 7 días. Repository access: **Only select repositories** → `futbol-3d`.
   - Permissions → Repository permissions → **Secrets: Read and write**. Generar y **copiar** el token (no lo pegues en ningún chat).
2. Repositorio `futbol-3d` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   nombre `GH_SECRETS_TOKEN`, valor: el token. Guardar.
3. Repositorio → **Actions** → **Crear clave Android (una vez)** → **Run workflow**. Tiene que salir en verde ✅.
   Crea la clave y la guarda como secretos (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`). Nadie la ve.
4. Borra el secreto `GH_SECRETS_TOKEN` (y el token en Developer settings). Ya no hace falta.

> Si algún día se perdiera la clave, Google permite resetear la "clave de subida" desde Play Console (Configuración → Integridad de la app).

### 3. Compilar la app
Repositorio → **Actions** → **App Android** → **Run workflow** (≈10 min). Al acabar, en **Releases** aparece
`App Android 1.0.N` con:
- `eleven-reign-27.aab` → el archivo que se sube a Google Play;
- `eleven-reign-27.apk` → para instalarlo a mano en un Android y probar.

Cada vez que quieras subir una versión nueva, vuelve a lanzar **App Android** (el número de versión sube solo).

### 4. Subir a Play Console
1. **Crear app**: nombre "Eleven Reign 27", idioma español, **Juego**, **Gratis**.
2. Rellena **Contenido de la app** y la **Ficha principal** con lo que hay en `store/ficha.md` (textos, icono, gráfico destacado, capturas).
3. **Pruebas → Prueba cerrada** → crear versión → acepta **Firma de apps de Google Play** → sube `eleven-reign-27.aab` (descárgalo de Releases en Safari; se guarda en Archivos).
4. Añade los correos de los testers (12 o más), envía a revisión y espera los 14 días.
5. Después, **Producción** → **Solicitar acceso** → publicar.

## Para quien programe
- `app/build-www.sh` copia el juego a `app/www` con `STORE = true`.
- `npx cap sync android` (necesita Node 24) lo mete en `app/android`.
- Iconos y pantalla de carga: `python3 app/tools/icons.py` (desde `icons/icon-512.png`).
- Compilación: `.github/workflows/android.yml`. La firma lee `KEYSTORE_FILE`/`KEYSTORE_PASSWORD` del entorno (`app/android/app/build.gradle`). El almacén de claves **nunca** se sube al repositorio.
- Política de privacidad: `privacidad.html` (se publica con GitHub Pages).
