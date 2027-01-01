# Cel-gym

Aplicación personal **100 % offline-first** para entrenar en **casa** y en el **gimnasio**, sin suscripciones, sin cuentas externas y con tus datos guardados localmente en el dispositivo. Funciona en navegador (PC/móvil) y se compila como `.apk` nativo de Android mediante Capacitor y GitHub Actions.

> **Descarga directa (Android):** obtén el último `.apk` firmado en [**GitHub Releases**](https://github.com/mikelvelascoallende-art/cel-gym/releases/latest). Al instalar una versión nueva sobre la anterior se conservan tus rutinas, perfil e historial.

## Funcionalidades principales (`v1.3.1`)

- **Interfaz *Liquid Glass* con doble entorno (`Casa` ↔ `Gimnasio`):** modo oscuro en grafito suave con barra flotante inferior, botones traslúcidos y acento dinámico por entorno (**verde esmeralda** en `Casa`, **carmesí** en `Gimnasio`).
- **Catálogo offline de 299 ejercicios en español:** 263 con fotos inicio/fin locales optimizadas (`6.35 MB`), 124 listos para casa (peso corporal, esterilla y 45 ejercicios con bandas elásticas), instrucciones paso a paso, respiración, errores frecuentes, consejos técnicos, sustitución inteligente en vivo y creador de ejercicios propios.
- **13 rutinas populares + generador por encuesta:** plantillas editables basadas en splits probados (*Upper/Lower*, *PPL*, *Full Body* en gimnasio y casa, movilidad/core) más un asistente de 5 pasos que genera un plan personalizado según situación, objetivo, días por semana, duración, experiencia y material disponible. Incluye superseries y exportación/importación individual en JSON.
- **Entrenamiento en vivo:** última marca clicable para autorrellenar, tipos de serie (`W` calentamiento, normal, `F` al fallo), cronómetro para ejercicios isométricos, temporizador de descanso flotante con vibración háptica y notificaciones locales Android (`-15 s / +15 s / Saltar`), auto-guardado de borrador y resumen con detección automática de récords personales (PRs).
- **Progreso y mapa anatómico semanal (`Trabajo muscular · 7 días`):** KPIs dinámicos por entorno, rejilla de constancia de 22 semanas, mapa corporal vectorial segmentado (frontal/posterior y selector de figura masculina/femenina) con 3 modos (**`SERIES`**, **`ÚLTIMA ACTIVIDAD`** hoy/ayer vs. 2–6 días, y **`SIN TRABAJAR`**) + inspección táctil por músculo, gráficas de evolución (1RM Epley, peso máximo, volumen, reps y tiempo), historial exportable a **CSV**, medidas corporales opcionales y copias completas en **JSON**.
- **Aviso automático de nuevas versiones:** comprueba silenciosamente GitHub Releases cuando hay conexión (caché de 6 h + botón manual en **Ajustes → Actualizaciones de Cel-gym**) y muestra un banner con descarga directa del `.apk`.

## Instalación y uso en varios dispositivos

Cada móvil mantiene su propio perfil, equipamiento e historial en `IndexedDB` local:

1. Descarga e instala `Cel-gym-vX.Y.Z.apk` desde [**Releases**](https://github.com/mikelvelascoallende-art/cel-gym/releases/latest) (no requiere cuenta de GitHub).
2. Cuando se publique una versión nueva, la app mostrará un aviso en pantalla para bajar el `.apk` actualizado en un toque; todas las Releases comparten la misma keystore (`PKCS12` en GitHub Secrets) para actualizar sin perder datos.
3. Para compartir una rutina concreta con otro dispositivo, usa el icono de compartir en la pestaña **Rutinas** (exporta/importa un `.json` individual sin mezclar historiales).

## Historial de versiones destacadas

| Versión | Cambios principales |
| :--- | :--- |
| **`v1.3.1`** | Endurecimiento de seguridad para repositorio público: CI sin *script injection*, borrado de keystore temporal, `allowBackup="false"`, CSP estricta, lista blanca de URLs de descarga y [SECURITY.md](SECURITY.md). |
| **`v1.3.0`** | Comprobador automático de actualizaciones dentro de la app, banner de descarga directa y sección de actualizaciones en `Ajustes`. |
| **`v1.2.2`** | Mapa muscular semanal rediseñado con anatomía vectorial segmentada (`SERIES`, `ÚLTIMA ACTIVIDAD`, `SIN TRABAJAR`) y cambio de figura. |
| **`v1.2.1`** | Tema `Casa` en verde esmeralda e iconos KPI de `Progreso` sincronizados por entorno. |
| **`v1.2.0`** | Rediseño visual en grafito oscuro, barra flotante y botones *Liquid Glass*. |
| **`v1.1.0`** | 13 rutinas populares, generador por encuesta en 5 pasos y corrección de ancho móvil. |
| **`v1.0.0`** | Primera versión completa offline con 299 ejercicios, fotos locales, PRs, gráficas y APK firmado. |

## Stack y desarrollo local

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Dexie (`IndexedDB`), Recharts, Lucide, `react-muscle-highlighter`.
- **Android:** Capacitor 9 + Gradle (compilación y firma automáticas en [`.github/workflows/build-android-apk.yml`](.github/workflows/build-android-apk.yml)).

```powershell
npm install
npm run dev       # Servidor local de desarrollo
npm run build     # Verificación TypeScript + bundle de producción
npm test          # Suite de tests (catálogo, PRs, recencia muscular, generador y SemVer)
```

Especificación de arquitectura en [SPEC.md](SPEC.md) y política de seguridad en [SECURITY.md](SECURITY.md).
