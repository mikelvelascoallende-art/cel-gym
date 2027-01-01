import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronsRight,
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
import { getEnvTheme } from '../utils/theme';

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

  const activeTheme = getEnvTheme(settings.activeEnvironment);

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Rutinas</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Splits populares, encuesta personalizada y compartir JSON
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowWizard(true)}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 ${activeTheme.glassBtnClass}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Crear con encuesta
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingRoutine(null);
              setShowEditor(true);
            }}
            className="glass-btn-neutral inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            Manual
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="glass-btn-neutral inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition active:scale-95"
            title="Importar rutina JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />
        </div>
      </div>

      {notice && (
        <div className="glass-card rounded-2xl border-emerald-500/35 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Segmented glass pill + Free workout */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-slate-300/60 bg-white/70 p-1 backdrop-blur-xl dark:border-white/[0.12] dark:bg-white/[0.06]">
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
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                envFilter === id
                  ? id === 'home'
                    ? 'glass-btn-home'
                    : id === 'gym'
                      ? 'glass-btn-gym'
                      : 'bg-slate-900 text-white dark:bg-white/20 dark:text-white'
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
          className="glass-btn-neutral inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-95"
        >
          <Play className={`h-3.5 w-3.5 ${activeTheme.accentText}`} />
          Sesión libre
        </button>
      </div>

      {/* Routines Grid (Garraio ticket cards) */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2">
        {filteredRoutines.map((routine) => {
          const totalSets = routine.exercises.reduce((acc, e) => acc + e.targetSets, 0);
          const cardEnv: EnvironmentType = routine.environment === 'home' ? 'home' : 'gym';
          const cardTheme = getEnvTheme(cardEnv);

          return (
            <article
              key={routine.id}
              className="glass-card flex w-full min-w-0 flex-col justify-between overflow-hidden rounded-[24px] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${cardTheme.badgeClass}`}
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
                    <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums dark:bg-white/[0.08] dark:text-slate-300">
                      #{routine.rotationOrder}
                    </span>
                  </div>

                  <span className="text-xs font-bold text-slate-500 tabular-nums dark:text-slate-400">
                    {routine.exercises.length} ej · {totalSets} s
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-extrabold leading-snug">{routine.name}</h3>
                {routine.description && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {routine.description}
                  </p>
                )}

                <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {routine.exercises.slice(0, 5).map((item) => {
                    const ex = exercisesById.get(item.exerciseId);
                    return (
                      <li key={item.id} className="flex items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 truncate">
                          {item.supersetGroup && (
                            <span className="mr-1.5 rounded-md bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-500 dark:text-violet-300">
                              SS {item.supersetGroup}
                            </span>
                          )}
                          {ex?.name ?? item.exerciseId}
                        </span>
                        <span className="shrink-0 font-bold text-slate-500 tabular-nums dark:text-slate-400">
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

              <div>
                <div className="ticket-divider my-3.5" />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartRoutine(routine)}
                    className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-full px-4 text-xs font-extrabold transition active:scale-95 ${cardTheme.glassBtnClass}`}
                  >
                    <span>Empezar</span>
                    <ChevronsRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingRoutine(routine);
                      setShowEditor(true);
                    }}
                    className="glass-btn-neutral flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
                    title="Editar rutina"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(routine)}
                    className="glass-btn-neutral flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
                    title="Duplicar rutina"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShare(routine)}
                    className="glass-btn-neutral flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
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
                    className="glass-btn-neutral flex h-10 w-10 items-center justify-center rounded-full text-rose-500 transition hover:bg-rose-500/15 active:scale-95"
                    title="Eliminar rutina"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filteredRoutines.length === 0 && (
        <div className="glass-card rounded-[24px] p-8 text-center">
          <p className="text-sm font-bold">No tienes rutinas en este filtro</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Usa &quot;Crear con encuesta&quot; o restablece las plantillas en Ajustes.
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
