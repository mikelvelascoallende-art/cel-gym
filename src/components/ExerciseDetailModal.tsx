import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Repeat,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { getEquipmentLabel, MUSCLE_LABELS } from '../data/equipment';
import {
  DIFFICULTY_LABELS,
  findExerciseSubstitutes,
  isExerciseAvailable,
  MOVEMENT_PATTERN_LABELS,
  TRACKING_TYPE_LABELS,
} from '../data/exercises';
import type { EnvironmentType, EquipmentId, Exercise } from '../types/models';
import { MuscleMapSVG } from './MuscleMapSVG';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  allExercises: Exercise[];
  activeEnvironment: EnvironmentType;
  availableEquipment: EquipmentId[];
  onClose: () => void;
  onSelectExercise?: (ex: Exercise) => void;
  onEditCustom?: (ex: Exercise) => void;
  onDeleteCustom?: (id: string) => void;
  substituteActionLabel?: string;
  onPickSubstitute?: (ex: Exercise) => void;
}

export function ExerciseDetailModal({
  exercise,
  allExercises,
  activeEnvironment,
  availableEquipment,
  onClose,
  onSelectExercise,
  onEditCustom,
  onDeleteCustom,
  substituteActionLabel,
  onPickSubstitute,
}: ExerciseDetailModalProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const images = exercise.images ?? [];
  const hasPhotos = images.length > 0;
  const availableNow = isExerciseAvailable(exercise, availableEquipment);

  useEffect(() => {
    setFrameIndex(0);
    setIsPlaying(images.length > 1);
  }, [exercise.id, images.length]);

  useEffect(() => {
    if (!isPlaying || images.length < 2) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % images.length);
    }, 1150);
    return () => window.clearInterval(timer);
  }, [isPlaying, images.length]);

  const substitutes = useMemo(
    () => findExerciseSubstitutes(exercise, allExercises, availableEquipment, 6),
    [exercise, allExercises, availableEquipment],
  );

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    exercise.youtubeQuery || `${exercise.name} tecnica correcta`,
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha técnica de ${exercise.name}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white shadow-2xl dark:border-white/[0.12] dark:bg-[#191d28] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {exercise.isCustom && (
                <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold text-violet-600 uppercase dark:text-violet-300">
                  Propio
                </span>
              )}
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                  availableNow
                    ? activeEnvironment === 'home'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {availableNow
                  ? `Disponible en ${activeEnvironment === 'home' ? 'Casa' : 'Gimnasio'}`
                  : `Requiere otro equipo`}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {DIFFICULTY_LABELS[exercise.difficulty]}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-bold leading-snug">{exercise.name}</h3>
            {exercise.aliases && exercise.aliases.length > 0 && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                También: {exercise.aliases.slice(0, 3).join(' · ')}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {exercise.isCustom && onEditCustom && (
              <button
                type="button"
                onClick={() => onEditCustom(exercise)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Editar ejercicio"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {exercise.isCustom && onDeleteCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustom(exercise.id)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-red-500 hover:bg-red-500/10"
                title="Eliminar ejercicio"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Cerrar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Photos + Muscle Map grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Start / Finish photo viewer */}
            <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              {hasPhotos ? (
                <>
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
                    <img
                      src={images[frameIndex]}
                      alt={`${exercise.name} — fase ${frameIndex + 1}`}
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-950/75 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {frameIndex === 0 ? '1 · Posición inicial' : '2 · Posición final'}
                    </span>
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm hover:bg-slate-900"
                      >
                        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        <span>{isPlaying ? 'Pausar' : 'Animar'}</span>
                      </button>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div className="grid grid-cols-2 gap-1.5 p-2">
                      {images.map((src, idx) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setFrameIndex(idx);
                          }}
                          className={`overflow-hidden rounded-xl border text-center transition ${
                            frameIndex === idx
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Paso ${idx + 1}`}
                            className="h-14 w-full bg-slate-950 object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex h-full min-h-[190px] flex-col items-center justify-center p-5 text-center">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Guía visual por mapa anatómico y pasos
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Usa las instrucciones paso a paso o consulta una demostración en YouTube cuando tengas conexión.
                  </p>
                </div>
              )}
            </div>

            {/* Muscle Map */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
              <MuscleMapSVG
                mode="exercise"
                primaryMuscles={exercise.primaryMuscles}
                secondaryMuscles={exercise.secondaryMuscles}
                accentEnvironment={activeEnvironment}
                compact
              />
            </div>
          </div>

          {/* Metadata chips */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            {exercise.primaryMuscles.map((m) => (
              <span
                key={`p-${m}`}
                className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {MUSCLE_LABELS[m]}
              </span>
            ))}
            {exercise.secondaryMuscles.map((m) => (
              <span
                key={`s-${m}`}
                className="rounded-lg bg-sky-500/15 px-2.5 py-1 font-medium text-sky-700 dark:text-sky-300"
              >
                {MUSCLE_LABELS[m]}
              </span>
            ))}
            {exercise.requiredEquipment.map((eq) => (
              <span
                key={eq}
                className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {getEquipmentLabel(eq)}
              </span>
            ))}
            <span className="rounded-lg border border-slate-200 px-2.5 py-1 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {MOVEMENT_PATTERN_LABELS[exercise.movementPattern]}
            </span>
            <span className="rounded-lg border border-slate-200 px-2.5 py-1 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {TRACKING_TYPE_LABELS[exercise.trackingType]}
            </span>
          </div>

          {/* Instructions */}
          <div>
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Ejecución paso a paso
            </h4>
            <ol className="space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {exercise.instructions.map((step, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Breathing */}
          <div className="rounded-2xl border border-sky-500/20 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-900 dark:text-sky-200">
            <div className="mb-1 flex items-center gap-1.5 font-bold">
              <Wind className="h-4 w-4" />
              <span>Respiración</span>
            </div>
            <p>{exercise.breathing}</p>
          </div>

          {/* Mistakes & Tips */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                Errores frecuentes
              </h4>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {exercise.commonMistakes.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase dark:text-slate-300">
                <Lightbulb className="h-4 w-4 text-emerald-500" />
                Consejos técnicos
              </h4>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {exercise.tips.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Smart Substitutes for Current Environment */}
          {substitutes.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                <Repeat className="h-4 w-4" />
                Sustitutos recomendados ({activeEnvironment === 'home' ? 'Casa' : 'Gimnasio'})
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {substitutes.map((sub) => (
                  <div
                    key={sub.exercise.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectExercise?.(sub.exercise)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold">{sub.exercise.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {sub.reason}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            sub.availableInCurrentEnv
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {sub.availableInCurrentEnv ? 'Listo aquí' : 'Otro equipo'}
                        </span>
                        {sub.exercise.requiredEquipment.slice(0, 2).map((eq) => (
                          <span
                            key={eq}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          >
                            {getEquipmentLabel(eq)}
                          </span>
                        ))}
                      </div>
                    </button>

                    {onPickSubstitute && (
                      <button
                        type="button"
                        onClick={() => onPickSubstitute(sub.exercise)}
                        className="shrink-0 rounded-lg bg-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-400 active:scale-95"
                      >
                        {substituteActionLabel ?? 'Usar'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-red-500/15 px-3.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 dark:text-red-400"
          >
            <span>Ver vídeo en YouTube</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="glass-btn-neutral min-h-10 rounded-full px-5 text-xs font-bold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
