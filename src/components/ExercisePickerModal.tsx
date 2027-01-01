import { useMemo, useState } from 'react';
import { Dumbbell, Filter, Plus, Search, X } from 'lucide-react';
import { getEquipmentLabel, MUSCLE_LABELS } from '../data/equipment';
import {
  getMuscleList,
  isExerciseAvailable,
  matchesExerciseQuery,
} from '../data/exercises';
import type { EnvironmentType, EquipmentId, Exercise, MuscleGroup } from '../types/models';

interface ExercisePickerModalProps {
  title?: string;
  allExercises: Exercise[];
  activeEnvironment: EnvironmentType;
  availableEquipment: EquipmentId[];
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
}

export function ExercisePickerModal({
  title = 'Añadir ejercicio',
  allExercises,
  activeEnvironment,
  availableEquipment,
  onPick,
  onClose,
}: ExercisePickerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const filtered = useMemo(() => {
    return allExercises
      .filter((ex) => {
        if (onlyAvailable && !isExerciseAvailable(ex, availableEquipment)) return false;
        if (
          selectedMuscle &&
          !ex.primaryMuscles.includes(selectedMuscle) &&
          !ex.secondaryMuscles.includes(selectedMuscle)
        ) {
          return false;
        }
        return matchesExerciseQuery(ex, query);
      })
      .slice(0, 80);
  }, [allExercises, availableEquipment, onlyAvailable, query, selectedMuscle]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-base font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar ejercicio o músculo..."
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                onlyAvailable
                  ? activeEnvironment === 'home'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              {onlyAvailable ? (activeEnvironment === 'home' ? 'Casa' : 'Gym') : 'Todos'}
            </button>
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedMuscle(null)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                selectedMuscle === null
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              Todos
            </button>
            {getMuscleList().map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMuscle((curr) => (curr === m ? null : m))}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  selectedMuscle === m
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {MUSCLE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-2 py-1 dark:divide-slate-900">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => onPick(ex)}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-950">
                {ex.images?.[0] ? (
                  <img
                    src={ex.images[0]}
                    alt={ex.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Dumbbell className="h-4 w-4 text-emerald-500/70" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{ex.name}</p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} ·{' '}
                  {ex.requiredEquipment.map(getEquipmentLabel).join(', ')}
                </p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Plus className="h-4 w-4" />
              </span>
            </button>
          ))}

          {filtered.length === 0 && (
            <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Sin coincidencias. Prueba quitando el filtro de entorno o buscando otro término.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
