# Cel-gym v1.0.0

Aplicación personal 100 % offline-first para entrenar en **casa** y en el **gimnasio**, sin suscripciones ni cuentas externas. Funciona en navegador (PC) y se empaqueta como `.apk` nativo de Android mediante Capacitor y GitHub Actions.

## Funcionalidades incluidas (v1.0.0)

- **Catálogo offline de 299 ejercicios en español:** 263 con fotos inicio/fin reales comprimidas (`6.35 MB` totales), 124 listos para Casa (peso corporal + esterilla + 45 con bandas elásticas), ejecución paso a paso, respiración, errores frecuentes, consejos técnicos, mapa muscular SVG frontal/posterior interactivo, acceso opcional a YouTube y creador de ejercicios propios.
- **Entornos Casa ↔ Gimnasio + sustitución inteligente:** perfiles editables por dispositivo y motor de sustitución en vivo por grupo muscular, patrón de movimiento y equipo disponible.
- **Rutinas y constancia:** 8 plantillas iniciales editables (4 Gimnasio, 4 Casa), constructor de rutinas con superseries y descansos por ejercicio, rotación flexible en `Hoy`, entrenamiento libre y compartir/importar rutinas individuales JSON (ideal para compartir rutinas con tu hermano sin mezclar historiales).
- **Entrenamiento en vivo:** última marca clicable para rellenar rápido, tipos de serie (`W` calentamiento, normal, `F` al fallo), cronómetro integrado para isométricos/planchas, temporizador de descanso automático con vibración háptica y notificaciones locales Android (`-15s / +15s / Saltar`), auto-guardado de sesión en curso y resumen con detección automática de récords personales (PRs).
- **Progreso y métricas:** KPIs, mapa de calor de 22 semanas, mapa anatómico de carga muscular semanal, gráficas interactivas (peso máximo, 1RM Epley, volumen, reps y duración), historial detallado exportable a **CSV**, seguimiento opcional de peso/medidas corporales y copias de seguridad completas en **JSON**.

## Uso para ti y tu hermano

Cada móvil guarda su propio perfil, nombre, equipamiento e historial en `IndexedDB` local:

- **Actualizaciones automáticas:** añade a tu hermano en *Settings → Collaborators* del repositorio privado para descargar nuevos `.apk` desde **Releases**, o envíale directamente el archivo `.apk`.
- **Actualizar sin perder datos:** todos los Releases se firman con la misma keystore persistente en GitHub Secrets (`PKCS12`), por lo que cada nueva versión se instala encima conservando el historial.
- **Compartir rutinas:** en la pestaña `Rutinas`, usa el icono de compartir para exportar una rutina individual en JSON e importarla en el otro móvil.

## Desarrollo y pruebas en PC (Windows)

```powershell
npm install
npm run dev       # Servidor local (http://localhost:5173)
npm run build     # Verificación TypeScript + bundle de producción
npm test          # Suite automatizada (integridad de catálogo, imágenes, PRs, sustituciones)
```

Consulta la especificación técnica completa en [SPEC.md](SPEC.md).
