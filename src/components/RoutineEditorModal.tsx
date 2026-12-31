import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Link2, Plus, Trash2, X } from 'lucide-react';
import type {
  EnvironmentType,
  EquipmentId,
  Exercise,
  Routine,
  RoutineExercise,
} from '../types/models';
import { ExercisePickerModal } from './ExercisePickerModal';

interface RoutineEditorModalProps {
  initialRoutine?: Routine | null;
  defaultEnvironment: EnvironmentType;
  defaultRestSeconds: number;
  allExercises: Exercise[];
  homeEquipment: EquipmentId[];
  gymEquipment: EquipmentId[];
  nextRotationOrder: number;
  onSave: (routine: Routine) => Promise<void>;
  onClose: () => void;
}

const SUPERSET_OPTIONS = ['', 'A', 'B', 'C', 'D'];

export function RoutineEditorModal({
  initialRoutine,
  defaultEnvironment,
  defaultRestSeconds,
  allExercises,
  homeEquipment,
  gymEquipment,
  nextRotationOrder,
  onSave,
  onClose,
}: RoutineEditorModalProps) {
  const [name, setName] = useState(initialRoutine?.name ?? '');
  const [description, setDescription] = useState(initialRoutine?.description ?? '');
  const [environment, setEnvironment] = useState<EnvironmentType | 'both'>(
    initialRoutine?.environment ?? defaultEnvironment,
  );
  const [rotationOrder, setRotationOrder] = useState(
    initialRoutine?.rotationOrder ?? nextRotationOrder,
  );
  const [exercises, setExercises] = useState<RoutineExercise[]>(
    initialRoutine?.exercises ?? [],
  );
  const [showPicker, setShowPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const pickerEnv: EnvironmentType = environment === 'home' ? 'home' : 'gym';
  const pickerEquip = pickerEnv === 'home' ? homeEquipment : gymEquipment;

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= exercises.length) return;
    const copy = [...exercises];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setExercises(copy);
  };

  const updateItem = (id: string, patch: Partial<RoutineExercise>) => {
    setExercises((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    setExercises((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddExercise = (ex: Exercise) => {
    const item: RoutineExercise = {
      id: `re-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      targetSets: ex.trackingType === 'cardio' ? 1 : 3,
      targetReps:
        ex.trackingType === 'weight_reps' || ex.trackingType === 'bodyweight_reps'
          ? '8–12'
          : undefined,
      targetDurationSec:
        ex.trackingType === 'duration' ? 45 : ex.trackingType === 'cardio' ? 1200 : undefined,
      restSeconds: ex.movementPattern === 'mobility' ? 30 : defaultRestSeconds,
      supersetGroup: null,
    };
    setExercises((prev) => [...prev, item]);
    setShowPicker(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Escribe un nombre para la rutina.');
      return;
    }
    if (exercises.length === 0) {
      setError('Añade al menos un ejercicio a la rutina.');
      return;
    }
    const now = new Date().toISOString();
    const routine: Routine = {
      id:
        initialRoutine?.id ??
        `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      description: description.trim() || undefined,
      environment,
      rotationOrder: Math.max(1, rotationOrder),
      isTemplate: false,
      exercises,
      createdAt: initialRoutine?.createdAt ?? now,
      updatedAt: now,
    };
    await onSave(routine);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={initialRoutine ? 'Editar rutina' : 'Nueva rutina'}
        onClick={onClose}
      >
        <form
          onSubmit={(e) => void handleSubmit(e)}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-base font-bold">
              {initialRoutine ? 'Editar rutina' : 'Crear nueva rutina'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nombre de la rutina *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Torso Fuerza · Gimnasio"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Orden rotación
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={rotationOrder}
                  onChange={(e) => setRotationOrder(Number(e.target.value) || 1)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Entorno</label>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                  {(
                    [
                      ['gym', 'Gimnasio'],
                      ['home', 'Casa'],
                      ['both', 'Ambos'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setEnvironment(val)}
                      className={`min-h-9 rounded-lg text-xs font-semibold transition ${
                        environment === val
                          ? val === 'home'
                            ? 'bg-sky-500 text-white'
                            : 'bg-emerald-500 text-slate-950'
                          : 'text-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">
                  Descripción corta (opcional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enfoque, objetivo o notas..."
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Exercises list */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Ejercicios ({exercises.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setShowPicker(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                >
                  <Plus className="h-4 w-4" />
                  Añadir ejercicio
                </button>
              </div>

              {exercises.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                  Aún no hay ejercicios en esta rutina. Pulsa &quot;Añadir ejercicio&quot; para construirla.
                </div>
              )}

              <div className="space-y-2">
                {exercises.map((item, idx) => {
                  const ex = exercisesById.get(item.exerciseId);
                  const isDuration =
                    ex?.trackingType === 'duration' || ex?.trackingType === 'cardio';
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3 ${
                        item.supersetGroup
                          ? 'border-violet-500/40 bg-violet-500/5'
                          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-400 tabular-nums">
                              {idx + 1}.
                            </span>
                            {item.supersetGroup && (
                              <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                                SS {item.supersetGroup}
                              </span>
                            )}
                            <p className="truncate text-sm font-semibold">
                              {ex?.name ?? item.exerciseId}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, -1)}
                            disabled={idx === 0}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Subir"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, 1)}
                            disabled={idx === exercises.length - 1}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Bajar"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10"
                            aria-label="Quitar"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] text-slate-500">Series</label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={item.targetSets}
                            onChange={(e) =>
                              updateItem(item.id, {
                                targetSets: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="mt-0.5 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-500">
                            {isDuration ? 'Segundos' : 'Reps obj.'}
                          </label>
                          {isDuration ? (
                            <input
                              type="number"
                              min={5}
                              max={7200}
                              value={item.targetDurationSec ?? 45}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  targetDurationSec: Math.max(5, Number(e.target.value) || 30),
                                })
                              }
                              className="mt-0.5 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                            />
                          ) : (
                            <input
                              type="text"
                              value={item.targetReps ?? '8–12'}
                              onChange={(e) =>
                                updateItem(item.id, { targetReps: e.target.value })
                              }
                              className="mt-0.5 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                            />
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-500">Descanso (s)</label>
                          <input
                            type="number"
                            min={0}
                            max={600}
                            step={15}
                            value={item.restSeconds}
                            onChange={(e) =>
                              updateItem(item.id, {
                                restSeconds: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-0.5 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                          />
                        </div>

                        <div>
                          <label className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Link2 className="h-3 w-3" />
                            Superserie
                          </label>
                          <select
                            value={item.supersetGroup ?? ''}
                            onChange={(e) =>
                              updateItem(item.id, {
                                supersetGroup: e.target.value || null,
                              })
                            }
                            className="mt-0.5 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                          >
                            {SUPERSET_OPTIONS.map((opt) => (
                              <option key={opt || 'none'} value={opt}>
                                {opt ? `Grupo ${opt}` : 'Ninguna'}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-10 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Guardar rutina
            </button>
          </div>
        </form>
      </div>

      {showPicker && (
        <ExercisePickerModal
          title="Añadir ejercicio a la rutina"
          allExercises={allExercises}
          activeEnvironment={pickerEnv}
          availableEquipment={pickerEquip}
          onPick={handleAddExercise}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );
}
