# Cel-gym

Aplicación personal offline-first para entrenar en **casa** y en el **gimnasio**, sin suscripciones ni cuentas externas. Funciona en navegador (PC) y se empaqueta como `.apk` nativo de Android mediante Capacitor y GitHub Actions.

## Uso para ti y tu hermano

Cada móvil mantiene sus propios datos, rutinas, historial y perfil de equipamiento en `IndexedDB` local:

- **Opción A (acceso directo a actualizaciones):** añade la cuenta de GitHub de tu hermano en *Settings → Collaborators* de este repositorio privado para que pueda descargar cada nueva versión desde la pestaña **Releases**.
- **Opción B (envío manual):** descarga el `.apk` desde **Releases** y envíaselo directamente.
- **Actualizar sin perder datos:** todas las versiones oficiales de Release se firman con la misma clave (`keystore` guardada en GitHub Secrets), por lo que al instalar un `.apk` nuevo se actualiza encima del anterior conservando tus datos locales.

## Desarrollo en PC (Windows)

```powershell
npm install
npm run dev
```

Abre la URL local que muestre Vite (normalmente `http://localhost:5173`).

## Generación automática de `.apk`

El workflow [.github/workflows/build-android-apk.yml](.github/workflows/build-android-apk.yml) compila el proyecto web, sincroniza Capacitor Android y genera el `.apk` automáticamente en los runners gratuitos de GitHub:

- En cada `push` a `main` o ejecución manual (`workflow_dispatch`): genera el `.apk` como **Artifact** descargable.
- Al crear una etiqueta `v*` (ej. `v0.1.0`) o activar la publicación de Release en `workflow_dispatch`: publica un **GitHub Release** con el archivo `Cel-gym-<version>.apk` listo para instalar en Android.

Consulta la especificación completa y hoja de ruta en [SPEC.md](SPEC.md).
