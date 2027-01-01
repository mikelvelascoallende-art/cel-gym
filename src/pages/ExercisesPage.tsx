import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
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
import { MuscleMapSVG, type BodyFigureGender } from '../components/MuscleMapSVG';
import { getEquipmentLabel, MUSCLE_LABELS } from '../data/equipment';
import {
  getMuscleList,
  isExerciseAvailable,
  matchesExerciseQuery,
  TRACKING_TYPE_LABELS,
} from '../data/exercises';
import type { Exercise, MuscleGroup, TrackingType, UserSettings } from '../types/models';
import { getEnvTheme, MUSCLE_BADGE_CLASSES } from '../utils/theme';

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
  const [bodyFigure, setBodyFigure] = useState<BodyFigureGender>(() => {
    try {
      return window.localStorage.getItem('celgym_body_figure') === 'female' ? 'female' : 'male';
    } catch {
      return 'male';
    }
  });
  const toggleBodyFigure = () => {
    setBodyFigure((prev) => {
      const next: BodyFigureGender = prev === 'male' ? 'female' : 'male';
      try {
        window.localStorage.setItem('celgym_body_figure', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [editingCustom, setEditingCustom] = useState<Exercise | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const theme = getEnvTheme(settings.activeEnvironment);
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
          <h2 className="text-2xl font-extrabold tracking-tight">Ejercicios</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filteredExercises.length} de {allExercises.length} · Guía técnica y fotos offline
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCustom(null);
            setShowCreateModal(true);
          }}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
        >
          <Plus className="h-4 w-4" />
          Nuevo
        </button>
      </div>

      {/* Glass Pill Search & Filter controls */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Buscar ejercicio, músculo o nombre..."
            className={`glass-card min-h-11 w-full rounded-full pr-4 pl-10 text-sm outline-none ${theme.ringAccent}`}
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyAvailableInEnv((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-95 sm:flex-none ${
              onlyAvailableInEnv ? theme.pillActiveClass : 'glass-btn-neutral'
            }`}
          >
            <Filter className="h-3.5 w-3.5 shrink-0" />
            <span>{onlyAvailableInEnv ? `Solo ${theme.label}` : 'Todo equipo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMuscleMap((v) => !v)}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-95 ${
              showMuscleMap || selectedMuscle ? theme.pillActiveClass : 'glass-btn-neutral'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Mapa</span>
          </button>
        </div>
      </div>

      {/* Collapsible interactive Muscle Map filter */}
      {showMuscleMap && (
        <div className="glass-card rounded-[24px] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold">Mapa muscular</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toca una zona para ver ejercicios
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {selectedMuscle && (
                <button
                  type="button"
                  onClick={() => setSelectedMuscle(null)}
                  className="glass-btn-neutral inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                >
                  <X className="h-3 w-3" />
                  {MUSCLE_LABELS[selectedMuscle]}
                </button>
              )}
              <button
                type="button"
                onClick={toggleBodyFigure}
                className="glass-btn-neutral inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95"
              >
                <span>Cambiar figura</span>
                <ArrowLeftRight className="h-3 w-3 opacity-80" />
              </button>
            </div>
          </div>
          <MuscleMapSVG
            mode="filter"
            selectedMuscle={selectedMuscle}
            accentEnvironment={settings.activeEnvironment}
            gender={bodyFigure}
            onSelectMuscle={(m) => {
              setSelectedMuscle((curr) => (curr === m ? null : m));
              setVisibleCount(PAGE_SIZE);
            }}
          />
        </div>
      )}

      {/* Horizontal muscle & modality pills */}
      <div className="w-full min-w-0 max-w-full space-y-2">
        <div className="no-scrollbar flex w-full max-w-full gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMuscle(null)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedMuscle === null
                ? theme.glassBtnClass
                : 'glass-btn-neutral'
            }`}
          >
            Todos
          </button>
          {getMuscleList().map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setSelectedMuscle((curr) => (curr === m ? null : m));
                setVisibleCount(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedMuscle === m
                  ? theme.glassBtnClass
                  : 'glass-btn-neutral'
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
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedTracking === tr
                    ? theme.pillActiveClass
                    : 'bg-slate-200/70 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
                }`}
              >
                {tr === 'all' ? 'Todas' : TRACKING_TYPE_LABELS[tr]}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => setOnlyCustom((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              onlyCustom
                ? 'bg-violet-500/25 text-violet-700 ring-1 ring-violet-400/50 dark:text-violet-200'
                : 'bg-slate-200/70 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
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
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Exercise list (glass cards + Garraio transit-line style colored muscle pills) */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
        {displayedExercises.map((ex) => {
          const thumb = ex.images?.[0];
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => setActiveExercise(ex)}
              className="glass-card group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-[22px] p-3 text-left transition hover:border-white/25 active:scale-[0.98]"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#10131a] ring-1 ring-white/10">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={ex.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Dumbbell className={`h-6 w-6 opacity-80 ${theme.accentText}`} />
                )}
              </div>

              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="flex items-start gap-1.5">
                  <h3 className="line-clamp-2 min-w-0 flex-1 break-words text-sm font-bold leading-snug">
                    {ex.name}
                  </h3>
                  {ex.isCustom && (
                    <span className="shrink-0 rounded-full bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                      Propio
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {ex.primaryMuscles.slice(0, 2).map((m) => (
                    <span
                      key={m}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${MUSCLE_BADGE_CLASSES[m]}`}
                    >
                      {MUSCLE_LABELS[m]}
                    </span>
                  ))}
                  {ex.requiredEquipment.slice(0, 2).map((eq) => (
                    <span
                      key={eq}
                      className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-white/[0.08] dark:text-slate-300"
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
            className="glass-btn-neutral min-h-11 rounded-full px-6 text-xs font-bold transition active:scale-95"
          >
            Cargar más ({filteredExercises.length - visibleCount} restantes)
          </button>
        </div>
      )}

      {filteredExercises.length === 0 && (
        <div className="glass-card rounded-[24px] p-8 text-center">
          <p className="text-sm font-bold">No hay ejercicios con estos filtros</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Prueba ampliando la búsqueda, desactivando el filtro de entorno o creando tu propio ejercicio.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className={`mt-3 rounded-full px-5 py-2 text-xs font-bold ${theme.glassBtnClass}`}
          >
            Restablecer filtros
          </button>
        </div>
      )}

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
