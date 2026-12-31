import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Filter,
  Lightbulb,
  Repeat,
  Search,
  Wind,
} from 'lucide-react';
import { getEquipmentLabel, MUSCLE_LABELS } from '../data/equipment';
import { PREVIEW_EXERCISES } from '../data/previewExercises';
import type { Exercise, UserSettings } from '../types/models';

interface ExercisesPageProps {
  settings: UserSettings;
}

export function ExercisesPage({ settings }: ExercisesPageProps) {
  const [query, setQuery] = useState('');
  const [onlyAvailableInEnv, setOnlyAvailableInEnv] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(PREVIEW_EXERCISES[0]?.id ?? null);

  const activeEquipmentSet = useMemo(() => {
    const list =
      settings.activeEnvironment === 'home'
        ? settings.homeEquipment
        : settings.gymEquipment;
    return new Set(list);
  }, [settings]);

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PREVIEW_EXERCISES.filter((ex) => {
      const matchesQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.aliases?.some((a) => a.toLowerCase().includes(q)) ||
        ex.primaryMuscles.some((m) => MUSCLE_LABELS[m].toLowerCase().includes(q));

      const fitsEquipment = ex.requiredEquipment.every((eq) => activeEquipmentSet.has(eq));
      return matchesQuery && (!onlyAvailableInEnv || fitsEquipment);
    });
  }, [query, onlyAvailableInEnv, activeEquipmentSet]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Catálogo de ejercicios</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Muestra visual de Fase 1 (3 fichas completas). En Fase 2 se cargarán ~250–350 ejercicios offline con mapa muscular SVG e imágenes WebP.
        </p>
      </div>

      {/* Search & Environment filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ejercicio o músculo..."
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyAvailableInEnv((v) => !v)}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
            onlyAvailableInEnv
              ? settings.activeEnvironment === 'home'
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <Filter className="h-4 w-4" />
          <span>
            {onlyAvailableInEnv
              ? `Solo equipo de ${settings.activeEnvironment === 'home' ? 'Casa' : 'Gimnasio'}`
              : 'Mostrar todos'}
          </span>
        </button>
      </div>

      {/* Exercise Cards */}
      <div className="space-y-3">
        {filteredExercises.map((ex) => (
          <ExercisePreviewCard
            key={ex.id}
            exercise={ex}
            expanded={expandedId === ex.id}
            onToggle={() => setExpandedId((curr) => (curr === ex.id ? null : ex.id))}
            allExercises={PREVIEW_EXERCISES}
          />
        ))}

        {filteredExercises.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
            No hay ejercicios en la vista previa que coincidan con el filtro actual. Prueba desactivando el filtro de entorno o cambiando a Gimnasio/Casa arriba.
          </div>
        )}
      </div>
    </div>
  );
}

interface ExercisePreviewCardProps {
  exercise: Exercise;
  expanded: boolean;
  onToggle: () => void;
  allExercises: Exercise[];
}

function ExercisePreviewCard({
  exercise,
  expanded,
  onToggle,
  allExercises,
}: ExercisePreviewCardProps) {
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    exercise.youtubeQuery,
  )}`;

  const substitutes = exercise.substituteIds
    .map((id) => allExercises.find((e) => e.id === id))
    .filter((e): e is Exercise => Boolean(e));

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition dark:border-slate-800/90 dark:bg-slate-900/70">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3 p-4 text-left"
      >
        <div className="space-y-1.5">
          <h3 className="text-base font-bold leading-snug">{exercise.name}</h3>
          <div className="flex flex-wrap gap-1.5">
            {exercise.primaryMuscles.map((m) => (
              <span
                key={m}
                className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {MUSCLE_LABELS[m]}
              </span>
            ))}
            {exercise.requiredEquipment.map((eq) => (
              <span
                key={eq}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                {getEquipmentLabel(eq)}
              </span>
            ))}
          </div>
        </div>
        <span className="mt-0.5 rounded-lg p-1 text-slate-400">
          {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-slate-200/80 px-4 pt-4 pb-5 text-sm dark:border-slate-800/80">
          {/* Step by step */}
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Ejecución paso a paso
            </h4>
            <ol className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {exercise.instructions.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Breathing */}
          <div className="rounded-xl bg-sky-500/10 p-3 text-xs text-sky-900 dark:text-sky-200">
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              <Wind className="h-3.5 w-3.5" />
              <span>Respiración</span>
            </div>
            <p>{exercise.breathing}</p>
          </div>

          {/* Common mistakes */}
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-600 uppercase dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Errores frecuentes
            </h4>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600 dark:text-slate-400">
              {exercise.commonMistakes.map((mistake, idx) => (
                <li key={idx}>{mistake}</li>
              ))}
            </ul>
          </div>

          {/* Tips */}
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              <Lightbulb className="h-4 w-4" />
              Consejos técnicos
            </h4>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600 dark:text-slate-400">
              {exercise.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          {/* Substitutes + YouTube */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {substitutes.length > 0 ? (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Repeat className="h-3.5 w-3.5 text-sky-500" />
                <span>
                  Sustituto Casa/Gym:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {substitutes.map((s) => s.name).join(', ')}
                  </strong>
                </span>
              </div>
            ) : (
              <span />
            )}

            <a
              href={youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-red-500/15 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 dark:text-red-400"
            >
              <span>Ver vídeo en YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </article>
  );
}
