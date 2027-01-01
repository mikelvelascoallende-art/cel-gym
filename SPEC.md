# Cel-gym — Especificación de Producto y Arquitectura

## 1. Propósito y Alcance
- **Nombre:** Cel-gym
- **Uso:** Aplicación personal sin suscripciones, paywalls ni cuentas en la nube (coste $0 permanente).
- **Instalación independiente multiusuario:** Diseñada para que cada usuario instale el mismo `.apk` en su propio dispositivo Android con historial, perfiles de equipamiento, rutinas y métricas 100 % independientes. Preparada para compartir rutinas individuales mediante exportación/importación JSON sin mezclar historiales.

## 2. Arquitectura Técnica
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Lucide Icons + Recharts + Mapa muscular SVG propio.
- **Empaquetado móvil:** Capacitor (`@capacitor/android`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor/status-bar`). Un único código base ejecutable en PC (navegador) y compilado a `.apk` nativo Android.
- **Almacenamiento offline-first:** `IndexedDB` mediante **Dexie.js** con esquema versionado, respaldo completo (`export/import JSON`) y exportación de historial a `CSV`.
- **Distribución y CI/CD:** Repositorio `mikelvelascoallende-art/cel-gym` en GitHub + workflow de GitHub Actions (`ubuntu-latest`) que compila, firma con keystore persistente aislada en *GitHub Secrets* (para actualizar encima sin perder datos) y publica el `.apk` en GitHub Releases.

## 3. Reglas Funcionales Cerradas
1. **Entornos Casa ↔ Gimnasio:**
   - Perfil `Casa` preconfigurado con **peso corporal / esterilla** y **bandas elásticas** (editable por usuario en Ajustes).
   - Perfil `Gimnasio` completo por defecto (también editable).
   - Sustitución inteligente en vivo por grupo muscular primario, patrón de movimiento y equipamiento disponible en el entorno activo.
2. **Modalidades soportadas (`trackingType`):**
   - `weight_reps`: fuerza con pesas/máquinas (`series × reps × kg`).
   - `bodyweight_reps`: calistenia/peso corporal (`reps` + lastre/asistencia opcional).
   - `duration`: isométricos, core y estiramientos por tiempo (`segundos`).
   - `cardio`: tiempo + distancia opcional.
3. **Catálogo técnico offline (~250–350 ejercicios curados en español):**
   - Ficha técnica: posición inicial, ejecución paso a paso, respiración, errores comunes y consejos.
   - Mapa muscular SVG interactivo (músculos primarios y secundarios).
   - Imágenes inicio/fin comprimidas en WebP embebidas offline (fuentes de dominio público).
   - Acceso rápido a búsqueda en YouTube (opcional cuando hay conexión).
   - Creador y editor de ejercicios propios.
4. **Rutinas y constancia:**
   - Plantillas editables iniciales para Casa y Gimnasio.
   - Rotación flexible (sugiere la siguiente rutina sin romper el plan al cambiar días) + objetivo semanal configurable + entrenamiento libre.
5. **Entrenamiento en vivo:**
   - Referencia automática de la sesión anterior por serie.
   - Temporizador de descanso automático al completar serie (`-15s / +15s / Saltar`), vibración háptica y notificación local para pantalla bloqueada.
   - Tipos de serie (`warmup`, `normal`, `failure`), superseries, notas por ejercicio/sesión, acceso en 1 toque a la explicación técnica y sustitución rápida.
6. **Estadísticas y seguimiento:**
   - Calendario/mapa de calor anual y racha semanal.
   - Gráficas por ejercicio (peso máximo, 1RM estimado, volumen, reps/tiempo).
   - Detección automática de récords personales (PRs).
   - Volumen semanal por grupo muscular con mapa anatómico de calor.
   - Registro opcional de peso corporal y medidas + exportación JSON/CSV.
7. **Interfaz:**
   - Modo oscuro deportivo moderno por defecto (con interruptor a modo claro).
   - Ergonomía de una sola mano en móvil (navegación inferior de 5 pestañas: `Hoy`, `Rutinas`, `Ejercicios`, `Progreso`, `Ajustes`) y vista adaptable en escritorio.

## 4. Hoja de Ruta
- **Fase 1:** Entorno local, proyecto React + Vite + Tailwind + Dexie + Capacitor, 5 pestañas con persistencia local, repositorio privado y primer `.apk` compilado automáticamente en GitHub Releases.
- **Fase 2:** Catálogo offline curado (~250–350 ejercicios en español), mapa muscular SVG interactivo, imágenes WebP optimizadas, filtros y motor de sustitución Casa ↔ Gimnasio + creador de ejercicios propios.
- **Fase 3:** Plantillas Casa/Gimnasio, constructor de rutinas, rotación flexible, pantalla de sesión en vivo con temporizador nativo, última marca, superseries y sustitución en vivo.
- **Fase 4:** Estadísticas completas, PRs automáticos, mapa de calor anual, mapa muscular de carga semanal, registro corporal opcional y exportación/importación JSON/CSV (incluyendo compartir rutinas individuales).
- **Fase 5:** Pulido táctil/visual en dispositivo Android real, optimización del `.apk` y Release `v1.0.0`.
