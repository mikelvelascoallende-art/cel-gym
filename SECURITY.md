# Política de seguridad de Cel-gym

## Privacidad y almacenamiento local

- **Sin servidores propios ni telemetría:** Cel-gym almacena perfiles, rutinas, historial de entrenamientos y medidas corporales exclusivamente en el almacenamiento local del dispositivo (`IndexedDB`).
- **Única conexión opcional en segundo plano:** una petición `GET` de solo lectura hacia `https://api.github.com/repos/mikelvelascoallende-art/cel-gym/releases/latest` para comprobar si existe una versión más reciente (no envía credenciales, cookies ni datos del usuario).
- **Validación estricta de enlaces:** los enlaces de actualización y descarga de `.apk` solo se aceptan si pertenecen exactamente a `https://github.com/mikelvelascoallende-art/cel-gym/releases/`.

## Seguridad de compilación y firma Android

- La keystore de firma (`.p12`) y sus contraseñas no residen en el repositorio; se gestionan exclusivamente en **GitHub Actions Secrets** y se eliminan de la memoria temporal del *runner* inmediatamente después de compilar.
- Los flujos de CI no se ejecutan sobre `pull_request` externos, usan permisos mínimos (`permissions: {}` por defecto y `persist-credentials: false` en `checkout`) y ejecutan el paquete con `android:allowBackup="false"`, `android:usesCleartextTraffic="false"` y Content-Security-Policy estricta en producción.

## Notificación de vulnerabilidades

Si encuentras un problema de seguridad en el código, abre una incidencia en este repositorio sin incluir datos personales ni credenciales.
