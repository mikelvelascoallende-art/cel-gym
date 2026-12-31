import { useState } from 'react';
import { X } from 'lucide-react';
import { EQUIPMENT_CATALOG, MUSCLE_LABELS } from '../data/equipment';
import {
  DIFFICULTY_LABELS,
  getMuscleList,
  MOVEMENT_PATTERN_LABELS,
  TRACKING_TYPE_LABELS,
} from '../data/exercises';
import type {
  DifficultyLevel,
  EquipmentId,
  Exercise,
  MovementPattern,
  MuscleGroup,
  TrackingType,
} from '../types/models';

interface CustomExerciseModalProps {
  initialExercise?: Exercise | null;
  onSave: (exercise: Exercise) => Promise<void>;
  onClose: () => void;
}

export function CustomExerciseModal({
  initialExercise,
  onSave,
  onClose,
}: CustomExerciseModalProps) {
  const [name, setName] = useState(initialExercise?.name ?? '');
  const [aliasesText, setAliasesText] = useState(initialExercise?.aliases?.join(', ') ?? '');
  const [trackingType, setTrackingType] = useState<TrackingType>(
    initialExercise?.trackingType ?? 'weight_reps',
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialExercise?.difficulty ?? 'beginner',
  );
  const [movementPattern, setMovementPattern] = useState<MovementPattern>(
    initialExercise?.movementPattern ?? 'horizontal_push',
  );
  const [primaryMuscles, setPrimaryMuscles] = useState<MuscleGroup[]>(
    initialExercise?.primaryMuscles ?? ['chest'],
  );
  const [secondaryMuscles, setSecondaryMuscles] = useState<MuscleGroup[]>(
    initialExercise?.secondaryMuscles ?? [],
  );
  const [requiredEquipment, setRequiredEquipment] = useState<EquipmentId[]>(
    initialExercise?.requiredEquipment ?? ['bodyweight'],
  );
  const [instructionsText, setInstructionsText] = useState(
    initialExercise?.instructions.join('\n') ?? '',
  );
  const [mistakesText, setMistakesText] = useState(
    initialExercise?.commonMistakes.join('\n') ?? '',
  );
  const [tipsText, setTipsText] = useState(initialExercise?.tips.join('\n') ?? '');
  const [breathing, setBreathing] = useState(
    initialExercise?.breathing ?? 'Inhala en la fase de control y exhala al aplicar fuerza.',
  );
  const [error, setError] = useState<string | null>(null);

  const muscles = getMuscleList();

  const toggleItem = <T extends string>(list: T[], item: T, setter: (next: T[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Introduce un nombre para el ejercicio.');
      return;
    }
    if (primaryMuscles.length === 0) {
      setError('Selecciona al menos un músculo primario.');
      return;
    }

    const instructions = instructionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const commonMistakes = mistakesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const tips = tipsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const exercise: Exercise = {
      id:
        initialExercise?.id ??
        `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      aliases: aliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      trackingType,
      difficulty,
      movementPattern,
      primaryMuscles,
      secondaryMuscles: secondaryMuscles.filter((m) => !primaryMuscles.includes(m)),
      requiredEquipment: requiredEquipment.length > 0 ? requiredEquipment : ['bodyweight'],
      instructions:
        instructions.length > 0
          ? instructions
          : ['Colócate en posición estable y ejecuta el recorrido completo con control.'],
      commonMistakes:
        commonMistakes.length > 0
          ? commonMistakes
          : ['Usar inercia o recortar el rango de movimiento.'],
      tips:
        tips.length > 0
          ? tips
          : ['Prioriza técnica limpia antes de subir carga o repeticiones.'],
      breathing: breathing.trim() || 'Respira de forma controlada acompañando el esfuerzo.',
      substituteIds: initialExercise?.substituteIds ?? [],
      images: initialExercise?.images ?? [],
      youtubeQuery: `${cleanName} tecnica correcta ejercicio`,
      isCustom: true,
      createdAt: initialExercise?.createdAt ?? new Date().toISOString(),
    };

    await onSave(exercise);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crear o editar ejercicio propio"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-bold">
            {initialExercise ? 'Editar ejercicio propio' : 'Nuevo ejercicio propio'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nombre del ejercicio *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Remo con banda anclada en puerta"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">Tipo de registro</label>
              <select
                value={trackingType}
                onChange={(e) => setTrackingType(e.target.value as TrackingType)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                {(Object.keys(TRACKING_TYPE_LABELS) as TrackingType[]).map((k) => (
                  <option key={k} value={k}>
                    {TRACKING_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">Patrón</label>
              <select
                value={movementPattern}
                onChange={(e) => setMovementPattern(e.target.value as MovementPattern)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                {(Object.keys(MOVEMENT_PATTERN_LABELS) as MovementPattern[]).map((k) => (
                  <option key={k} value={k}>
                    {MOVEMENT_PATTERN_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">Nivel</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((k) => (
                  <option key={k} value={k}>
                    {DIFFICULTY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Músculos primarios *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {muscles.map((m) => {
                const active = primaryMuscles.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleItem(primaryMuscles, m, setPrimaryMuscles)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {MUSCLE_LABELS[m]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Músculos secundarios (opcional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {muscles
                .filter((m) => !primaryMuscles.includes(m))
                .map((m) => {
                  const active = secondaryMuscles.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleItem(secondaryMuscles, m, setSecondaryMuscles)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? 'bg-sky-500 text-white font-bold'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {MUSCLE_LABELS[m]}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Equipamiento necesario
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_CATALOG.map((eq) => {
                const active = requiredEquipment.includes(eq.id);
                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => toggleItem(requiredEquipment, eq.id, setRequiredEquipment)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-bold'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {eq.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Pasos de ejecución (un paso por línea)
            </label>
            <textarea
              rows={3}
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              placeholder={'Posición inicial...\nEjecución controlada...\nVuelta al inicio...'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Errores frecuentes (1 por línea)
              </label>
              <textarea
                rows={2}
                value={mistakesText}
                onChange={(e) => setMistakesText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Consejos técnicos (1 por línea)
              </label>
              <textarea
                rows={2}
                value={tipsText}
                onChange={(e) => setTipsText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">Respiración</label>
              <input
                type="text"
                value={breathing}
                onChange={(e) => setBreathing(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Sinónimos (separados por comas)
              </label>
              <input
                type="text"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                placeholder="Ej. Remo puerta, Band row"
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              />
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
            Guardar ejercicio
          </button>
        </div>
      </form>
    </div>
  );
}
