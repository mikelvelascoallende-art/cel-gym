import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Dumbbell,
  Home,
  Pencil,
  Play,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { RoutineEditorModal } from '../components/RoutineEditorModal';
import { RoutineWizardModal } from '../components/RoutineWizardModal';
import type { EnvironmentType, Exercise, Routine, UserSettings } from '../types/models';
import { exportSingleRoutine, parseImportedRoutine } from '../utils/routineShare';

interface RoutinesPageProps {
  settings: UserSettings;
  routines: Routine[];
  allExercises: Exercise[];
  onSaveRoutine: (routine: Routine) => Promise<void>;
  onApplyGeneratedPlan: (options: {
    routines: Routine[];
    mode: 'append' | 'replace_env';
    updateWeeklyGoalDays?: number;
    targetEnvironments: EnvironmentType[];
  }) => Promise<void>;
  onDeleteRoutine: (id: string) => Promise<void>;
  onStartRoutine: (routine: Routine) => void;
  onStartFreeWorkout: () => void;
}

type EnvFilter = 'all' | 'gym' | 'home';

export function RoutinesPage({
  settings,
  routines,
  allExercises,
  onSaveRoutine,
  onApplyGeneratedPlan,
  onDeleteRoutine,
  onStartRoutine,
  onStartFreeWorkout,
}: RoutinesPageProps) {
  const [envFilter, setEnvFilter] = useState<EnvFilter>(settings.activeEnvironment);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEnvFilter(settings.activeEnvironment);
  }, [settings.activeEnvironment]);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const filteredRoutines = useMemo(() => {
    return [...routines]
      .filter((r) => {
        if (envFilter === 'all') return true;
        return r.environment === envFilter || r.environment === 'both';
      })
      .sort(
        (a, b) =>
          a.rotationOrder - b.rotationOrder || a.name.localeCompare(b.name, 'es'),
      );
  }, [routines, envFilter]);

  const handleDuplicate = async (routine: Routine) => {
    const now = new Date().toISOString();
    await onSaveRoutine({
      ...routine,
      id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${routine.name} (copia)`,
      isTemplate: false,
      rotationOrder: routines.length + 1,
      createdAt: now,
      updatedAt: now,
    });
    setNotice(`Rutina "${routine.name}" duplicada.`);
  };

  const handleShare = async (routine: Routine) => {
    try {
      const msg = await exportSingleRoutine(routine);
      setNotice(msg);
    } catch {
      setNotice('No se pudo exportar la rutina.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedRoutine(text);
      await onSaveRoutine(imported);
      setNotice(`Rutina importada: "${imported.name}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Archivo de rutina no válido.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-clip">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Rutinas</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Splits populares, encuesta personalizada y exportación JSON
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowWizard(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-white hover:bg-sky-400 active:scale-95"
          >
            <Sparkles className="h-4 w-4" />
            Crear con encuesta
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Upload className="h-4 w-4" />
            Importar
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              setEditingRoutine(null);
              setShowEditor(true);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Manual
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Filter pills + Free workout */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
          {(
            [
              ['all', 'Todas'],
              ['gym', 'Gimnasio'],
              ['home', 'Casa'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setEnvFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                envFilter === id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onStartFreeWorkout}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-emerald-500/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <Play className="h-3.5 w-3.5 text-emerald-500" />
          Entrenamiento libre
        </button>
      </div>

      {/* Routines Grid */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {filteredRoutines.map((routine) => {
          const totalSets = routine.exercises.reduce((acc, e) => acc + e.targetSets, 0);
          return (
            <article
              key={routine.id}
              className="flex w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        routine.environment === 'home'
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {routine.environment === 'home' ? (
                        <Home className="h-3 w-3" />
                      ) : (
                        <Dumbbell className="h-3 w-3" />
                      )}
                      {routine.environment === 'home'
                        ? 'Casa'
                        : routine.environment === 'gym'
                          ? 'Gimnasio'
                          : 'Casa / Gym'}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 tabular-nums dark:bg-slate-800 dark:text-slate-400">
                      Rotación #{routine.rotationOrder}
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {routine.exercises.length} ej · {totalSets} series
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-bold leading-snug">{routine.name}</h3>
                {routine.description && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {routine.description}
                  </p>
                )}

                <ul className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {routine.exercises.slice(0, 5).map((item) => {
                    const ex = exercisesById.get(item.exerciseId);
                    return (
                      <li key={item.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          {item.supersetGroup && (
                            <span className="mr-1 rounded bg-violet-500/20 px-1 text-[10px] font-bold text-violet-500">
                              {item.supersetGroup}
                            </span>
                          )}
                          {ex?.name ?? item.exerciseId}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                          {item.targetSets}×
                          {item.targetReps ??
                            (item.targetDurationSec ? `${item.targetDurationSec}s` : '')}
                        </span>
                      </li>
                    );
                  })}
                  {routine.exercises.length > 5 && (
                    <li className="text-[11px] text-slate-400">
                      +{routine.exercises.length - 5} ejercicios más...
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => onStartRoutine(routine)}
                  className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                    routine.environment === 'home'
                      ? 'bg-sky-500 text-white hover:bg-sky-400'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Empezar
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingRoutine(routine);
                    setShowEditor(true);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                  title="Editar rutina"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDuplicate(routine)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                  title="Duplicar rutina"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare(routine)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                  title="Compartir rutina (JSON)"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`¿Eliminar la rutina "${routine.name}"?`)) {
                      void onDeleteRoutine(routine.id);
                    }
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-red-500 hover:bg-red-500/10 dark:border-slate-800"
                  title="Eliminar rutina"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filteredRoutines.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900/70">
          <p className="text-sm font-semibold">No tienes rutinas en este filtro</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Crea una nueva rutina, cambia a &quot;Todas&quot; o restablece las plantillas en Ajustes.
          </p>
        </div>
      )}

      {showEditor && (
        <RoutineEditorModal
          initialRoutine={editingRoutine}
          defaultEnvironment={settings.activeEnvironment}
          defaultRestSeconds={settings.defaultRestSeconds}
          allExercises={allExercises}
          homeEquipment={settings.homeEquipment}
          gymEquipment={settings.gymEquipment}
          nextRotationOrder={routines.length + 1}
          onClose={() => {
            setShowEditor(false);
            setEditingRoutine(null);
          }}
          onSave={async (routine) => {
            await onSaveRoutine(routine);
            setShowEditor(false);
            setEditingRoutine(null);
            setNotice(`Rutina "${routine.name}" guardada.`);
          }}
        />
      )}

      {showWizard && (
        <RoutineWizardModal
          defaultEnvironment={settings.activeEnvironment}
          defaultWeeklyGoal={settings.weeklyGoalDays}
          allExercises={allExercises}
          homeEquipment={settings.homeEquipment}
          gymEquipment={settings.gymEquipment}
          onClose={() => setShowWizard(false)}
          onApplyPlan={async (options) => {
            await onApplyGeneratedPlan(options);
            setShowWizard(false);
            setNotice(
              `Plan creado (${options.routines.length} rutinas adaptadas a tu encuesta).`,
            );
          }}
        />
      )}
    </div>
  );
}
