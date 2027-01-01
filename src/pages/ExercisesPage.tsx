import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Dumbbell,
  Filter,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { CustomExerciseModal } from '../components/CustomExerciseModal';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { MuscleMapSVG } from '../components/MuscleMapSVG';
import { getEquipmentLabel, MUSCLE_LABELS } from '../data/equipment';
import {
  getMuscleList,
  isExerciseAvailable,
  matchesExerciseQuery,
  TRACKING_TYPE_LABELS,
} from '../data/exercises';
import type { Exercise, MuscleGroup, TrackingType, UserSettings } from '../types/models';

interface ExercisesPageProps {
  settings: UserSettings;
  allExercises: Exercise[];
  onSaveCustomExercise: (exercise: Exercise) => Promise<void>;
  onDeleteCustomExercise: (id: string) => Promise<void>;
}

const PAGE_SIZE = 36;

export function ExercisesPage({
  settings,
  allExercises,
  onSaveCustomExercise,
  onDeleteCustomExercise,
}: ExercisesPageProps) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedTracking, setSelectedTracking] = useState<TrackingType | 'all'>('all');
  const [onlyAvailableInEnv, setOnlyAvailableInEnv] = useState(true);
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [showMuscleMap, setShowMuscleMap] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [editingCustom, setEditingCustom] = useState<Exercise | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const availableEquipment =
    settings.activeEnvironment === 'home' ? settings.homeEquipment : settings.gymEquipment;

  const filteredExercises = useMemo(() => {
    return allExercises.filter((ex) => {
      if (onlyCustom && !ex.isCustom) return false;
      if (onlyAvailableInEnv && !isExerciseAvailable(ex, availableEquipment)) return false;
      if (selectedTracking !== 'all' && ex.trackingType !== selectedTracking) return false;
      if (
        selectedMuscle &&
        !ex.primaryMuscles.includes(selectedMuscle) &&
        !ex.secondaryMuscles.includes(selectedMuscle)
      ) {
        return false;
      }
      return matchesExerciseQuery(ex, query);
    });
  }, [
    allExercises,
    availableEquipment,
    onlyAvailableInEnv,
    onlyCustom,
    query,
    selectedMuscle,
    selectedTracking,
  ]);

  const displayedExercises = filteredExercises.slice(0, visibleCount);
  const isHome = settings.activeEnvironment === 'home';

  const resetFilters = () => {
    setQuery('');
    setSelectedMuscle(null);
    setSelectedTracking('all');
    setOnlyCustom(false);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-clip">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Catálogo de ejercicios</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filteredExercises.length} de {allExercises.length} ejercicios · Guía técnica y fotos 100% offline
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCustom(null);
            setShowCreateModal(true);
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Nuevo ejercicio
        </button>
      </div>

      {/* Search & Primary toggles */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Buscar ejercicio, músculo o nombre en inglés..."
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyAvailableInEnv((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition sm:flex-none ${
              onlyAvailableInEnv
                ? isHome
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Filter className="h-4 w-4 shrink-0" />
            <span>
              {onlyAvailableInEnv ? `Solo ${isHome ? 'Casa' : 'Gym'}` : 'Todo equipo'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowMuscleMap((v) => !v)}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              showMuscleMap || selectedMuscle
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Mapa</span>
          </button>
        </div>
      </div>

      {/* Collapsible interactive Muscle Map filter */}
      {showMuscleMap && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Pulsa un grupo muscular en el mapa para filtrar
            </p>
            {selectedMuscle && (
              <button
                type="button"
                onClick={() => setSelectedMuscle(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <X className="h-3 w-3" />
                Quitar ({MUSCLE_LABELS[selectedMuscle]})
              </button>
            )}
          </div>
          <MuscleMapSVG
            mode="filter"
            selectedMuscle={selectedMuscle}
            onSelectMuscle={(m) => {
              setSelectedMuscle((curr) => (curr === m ? null : m));
              setVisibleCount(PAGE_SIZE);
            }}
          />
        </div>
      )}

      {/* Horizontal muscle & modality chips */}
      <div className="w-full min-w-0 max-w-full space-y-2">
        <div className="no-scrollbar flex w-full max-w-full gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMuscle(null)}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              selectedMuscle === null
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800'
            }`}
          >
            Todos los músculos
          </button>
          {getMuscleList().map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setSelectedMuscle((curr) => (curr === m ? null : m));
                setVisibleCount(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedMuscle === m
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800'
              }`}
            >
              {MUSCLE_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'weight_reps', 'bodyweight_reps', 'duration', 'cardio'] as const).map(
            (tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => {
                  setSelectedTracking(tr);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedTracking === tr
                    ? 'bg-sky-500/20 text-sky-700 ring-1 ring-sky-500/40 dark:text-sky-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {tr === 'all' ? 'Todas modalidades' : TRACKING_TYPE_LABELS[tr]}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => setOnlyCustom((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              onlyCustom
                ? 'bg-violet-500/20 text-violet-700 ring-1 ring-violet-500/40 dark:text-violet-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Propios
          </button>

          {(query || selectedMuscle || selectedTracking !== 'all' || onlyCustom) && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-[11px] font-semibold text-slate-500 underline hover:text-slate-800 dark:hover:text-slate-200"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Exercise list */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
        {displayedExercises.map((ex) => {
          const thumb = ex.images?.[0];
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => setActiveExercise(ex)}
              className="group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-500/50 active:scale-[0.99] dark:border-slate-800/90 dark:bg-slate-900/70"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-950/90 ring-1 ring-slate-200 dark:ring-slate-800">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={ex.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Dumbbell className="h-6 w-6 text-emerald-500/70" />
                )}
              </div>

              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="flex items-start gap-1.5">
                  <h3 className="line-clamp-2 min-w-0 flex-1 break-words text-sm font-bold leading-snug">
                    {ex.name}
                  </h3>
                  {ex.isCustom && (
                    <span className="shrink-0 rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                      Propio
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {ex.primaryMuscles.slice(0, 2).map((m) => (
                    <span
                      key={m}
                      className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      {MUSCLE_LABELS[m]}
                    </span>
                  ))}
                  {ex.requiredEquipment.slice(0, 2).map((eq) => (
                    <span
                      key={eq}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    >
                      {getEquipmentLabel(eq)}
                    </span>
                  ))}
                </div>
              </div>

              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </button>
          );
        })}
      </div>

      {filteredExercises.length > visibleCount && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            Cargar más ({filteredExercises.length - visibleCount} restantes)
          </button>
        </div>
      )}

      {filteredExercises.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900/70">
          <p className="text-sm font-semibold">No hay ejercicios con estos filtros</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Prueba ampliando la búsqueda, desactivando el filtro de entorno o creando tu propio ejercicio.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
          >
            Restablecer filtros
          </button>
        </div>
      )}

      {/* Detail Modal */}
      {activeExercise && (
        <ExerciseDetailModal
          exercise={activeExercise}
          allExercises={allExercises}
          activeEnvironment={settings.activeEnvironment}
          availableEquipment={availableEquipment}
          onClose={() => setActiveExercise(null)}
          onSelectExercise={(next) => setActiveExercise(next)}
          onEditCustom={(ex) => {
            setActiveExercise(null);
            setEditingCustom(ex);
            setShowCreateModal(true);
          }}
          onDeleteCustom={async (id) => {
            if (window.confirm('¿Eliminar este ejercicio personalizado?')) {
              await onDeleteCustomExercise(id);
              setActiveExercise(null);
            }
          }}
        />
      )}

      {/* Create/Edit Custom Exercise Modal */}
      {showCreateModal && (
        <CustomExerciseModal
          initialExercise={editingCustom}
          onClose={() => {
            setShowCreateModal(false);
            setEditingCustom(null);
          }}
          onSave={async (ex) => {
            await onSaveCustomExercise(ex);
            setShowCreateModal(false);
            setEditingCustom(null);
            setActiveExercise(ex);
          }}
        />
      )}
    </div>
  );
}
