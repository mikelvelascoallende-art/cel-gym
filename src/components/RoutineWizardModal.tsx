import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Home,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { getEquipmentLabel } from '../data/equipment';
import type { EnvironmentType, EquipmentId, Exercise, Routine } from '../types/models';
import {
  generatePlanFromSurvey,
  resolveRecommendedSplit,
  type RoutineSurveyInput,
  type SurveyExperience,
  type SurveyFocusArea,
  type SurveyGoal,
  type SurveySituation,
  type SurveySplitChoice,
} from '../utils/routineGenerator';

interface RoutineWizardModalProps {
  defaultEnvironment: EnvironmentType;
  defaultWeeklyGoal: number;
  allExercises: Exercise[];
  homeEquipment: EquipmentId[];
  gymEquipment: EquipmentId[];
  onApplyPlan: (options: {
    routines: Routine[];
    mode: 'append' | 'replace_env';
    updateWeeklyGoalDays?: number;
    targetEnvironments: EnvironmentType[];
  }) => Promise<void>;
  onClose: () => void;
}

const TOTAL_STEPS = 5;

const SPLIT_LABELS: Record<SurveySplitChoice, string> = {
  auto: 'Recomendado automáticamente',
  full_body: 'Full Body (Cuerpo completo)',
  upper_lower: 'Torso / Pierna (Upper / Lower)',
  phul: 'PHUL (Fuerza + Hipertrofia)',
  ulppl: 'ULPPL (5 días moderno)',
  ppl: 'Push / Pull / Legs (PPL)',
};

export function RoutineWizardModal({
  defaultEnvironment,
  defaultWeeklyGoal,
  allExercises,
  homeEquipment,
  gymEquipment,
  onApplyPlan,
  onClose,
}: RoutineWizardModalProps) {
  const clampDays = (n: number): 2 | 3 | 4 | 5 | 6 => {
    if (n <= 2) return 2;
    if (n === 3) return 3;
    if (n === 4) return 4;
    if (n === 5) return 5;
    return 6;
  };

  const [step, setStep] = useState(1);
  const [input, setInput] = useState<RoutineSurveyInput>({
    situation: defaultEnvironment,
    goal: 'hypertrophy',
    daysPerWeek: clampDays(defaultWeeklyGoal),
    sessionMinutes: 45,
    experience: 'intermediate',
    preferredSplit: 'auto',
    focusArea: 'balanced',
    includeCardioFinisher: false,
  });
  const [syncWeeklyGoal, setSyncWeeklyGoal] = useState(true);
  const [saving, setSaving] = useState(false);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const previewPlan = useMemo(
    () => generatePlanFromSurvey(input, allExercises, homeEquipment, gymEquipment),
    [input, allExercises, homeEquipment, gymEquipment],
  );

  const recommendedAutoSplit = resolveRecommendedSplit(
    input.daysPerWeek,
    input.goal,
    'auto',
  );

  const handleSave = async (mode: 'append' | 'replace_env') => {
    setSaving(true);
    try {
      const targetEnvs: EnvironmentType[] =
        input.situation === 'hybrid'
          ? ['gym', 'home']
          : [input.situation];
      await onApplyPlan({
        routines: previewPlan.routines,
        mode,
        updateWeeklyGoalDays: syncWeeklyGoal ? input.daysPerWeek : undefined,
        targetEnvironments: targetEnvs,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Encuesta para crear rutina a medida"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white shadow-2xl dark:border-white/[0.12] dark:bg-[#191d28] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-bold">Crear plan por encuesta</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Paso {step} de {TOTAL_STEPS} · Basado en tu situación y material real
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Cerrar asistente"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={`h-1.5 rounded-full transition-colors ${
                  n <= step ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* STEP 1: Situation / Environment */}
          {step === 1 && (
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold">1. ¿Dónde vas a entrenar este plan?</h4>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Todos los ejercicios seleccionados respetarán el equipamiento activo en tus Ajustes.
                </p>
              </div>

              {(
                [
                  {
                    id: 'gym' as SurveySituation,
                    title: 'Gimnasio completo',
                    desc: 'Barras, mancuernas, poleas y máquinas guiadas.',
                    icon: Dumbbell,
                  },
                  {
                    id: 'home' as SurveySituation,
                    title: 'En casa (con mi equipo)',
                    desc: `Usando: ${homeEquipment.map(getEquipmentLabel).join(', ')}.`,
                    icon: Home,
                  },
                  {
                    id: 'hybrid' as SurveySituation,
                    title: 'Híbrido (Gimnasio + Casa)',
                    desc: 'Combina los días principales en gimnasio con días adaptados a casa.',
                    icon: Sparkles,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = input.situation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, situation: opt.id }))}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 2: Goal */}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold">2. ¿Cuál es tu objetivo principal ahora?</h4>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Ajusta rangos de repeticiones, tiempos de descanso y densidad de superseries.
                </p>
              </div>

              {(
                [
                  {
                    id: 'hypertrophy' as SurveyGoal,
                    title: 'Ganar masa muscular (Hipertrofia)',
                    desc: '6–15 reps, volumen equilibrado (10–18 series/sem) y 60–120s descanso.',
                  },
                  {
                    id: 'strength' as SurveyGoal,
                    title: 'Ganar fuerza máxima',
                    desc: '4–6 reps pesadas en compuestos clave con descansos largos (150s).',
                  },
                  {
                    id: 'fat_loss' as SurveyGoal,
                    title: 'Perder grasa / Recomposición',
                    desc: 'Mayor densidad metabólica (10–15 reps, superseries y descansos de 60–75s).',
                  },
                  {
                    id: 'health_habit' as SurveyGoal,
                    title: 'Hábito rutinario, salud y tonificación',
                    desc: 'Volumen sostenible, técnica amigable y foco en constancia semanal.',
                  },
                ] as const
              ).map((opt) => {
                const active = input.goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, goal: opt.id }))}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70'
                    }`}
                  >
                    <Target
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        active ? 'text-emerald-500' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 3: Days, Time & Split */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold">3. Disponibilidad y estructura semanal</h4>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Elige cuántos días reales puedes cumplir cada semana y cuánto dura cada sesión.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Días por semana
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {([2, 3, 4, 5, 6] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, daysPerWeek: d }))}
                      className={`min-h-12 rounded-xl text-sm font-bold tabular-nums transition ${
                        input.daysPerWeek === d
                          ? 'bg-emerald-500 text-slate-950'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5" />
                  Tiempo por sesión
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      [30, '30 min', 'Express (4 ej)'],
                      [45, '45 min', 'Estándar (6 ej)'],
                      [60, '60+ min', 'Completa (7 ej)'],
                    ] as const
                  ).map(([mins, title, sub]) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, sessionMinutes: mins }))}
                      className={`rounded-xl border p-2.5 text-center transition ${
                        input.sessionMinutes === mins
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      <p className="text-sm font-bold">{title}</p>
                      <p className="text-[10px] opacity-80">{sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Split popular
                </label>
                <select
                  value={input.preferredSplit}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      preferredSplit: e.target.value as SurveySplitChoice,
                    }))
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="auto">
                    Automático → {SPLIT_LABELS[recommendedAutoSplit]}
                  </option>
                  <option value="full_body">{SPLIT_LABELS.full_body}</option>
                  <option value="upper_lower">{SPLIT_LABELS.upper_lower}</option>
                  <option value="phul">{SPLIT_LABELS.phul}</option>
                  <option value="ulppl">{SPLIT_LABELS.ulppl}</option>
                  <option value="ppl">{SPLIT_LABELS.ppl}</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 4: Experience & Focus */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold">4. Nivel y prioridades</h4>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Afinamos el volumen semanal y los ejercicios complementarios.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Experiencia entrenando fuerza
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['beginner', 'Principiante', '0–6 meses'],
                      ['intermediate', 'Intermedio', '6m – 2 años'],
                      ['advanced', 'Avanzado', '+2 años'],
                    ] as [SurveyExperience, string, string][]
                  ).map(([val, title, sub]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, experience: val }))}
                      className={`rounded-xl border p-2.5 text-center transition ${
                        input.experience === val
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      <p className="text-xs font-bold">{title}</p>
                      <p className="text-[10px] opacity-75">{sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  ¿Alguna zona prioritaria?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['balanced', 'Equilibrado (todo el cuerpo)'],
                      ['upper_push', 'Énfasis Pecho y Brazos'],
                      ['back_shoulders', 'Énfasis Espalda y Hombros'],
                      ['legs_glutes', 'Énfasis Pierna y Glúteo'],
                      ['core_mobility', 'Extra Core y Movilidad'],
                    ] as [SurveyFocusArea, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, focusArea: val }))}
                      className={`min-h-10 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        input.focusArea === val
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setInput((p) => ({
                    ...p,
                    includeCardioFinisher: !p.includeCardioFinisher,
                  }))
                }
                className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-3.5 text-left text-xs font-semibold transition ${
                  input.includeCardioFinisher
                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-500" />
                  Añadir bloque final de cardio / metabólico (10–15 min)
                </span>
                <span className="font-bold">
                  {input.includeCardioFinisher ? 'Sí' : 'No'}
                </span>
              </button>
            </div>
          )}

          {/* STEP 5: Plan Preview */}
          {step === 5 && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                <p className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                  Plan recomendado · {previewPlan.estimatedWeeklySetsNote}
                </p>
                <h4 className="mt-1 text-base font-bold">{previewPlan.splitTitle}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {previewPlan.rationale}
                </p>
              </div>

              <div className="space-y-2.5">
                {previewPlan.routines.map((rt) => (
                  <div
                    key={rt.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{rt.name}</p>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          rt.environment === 'home'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {rt.environment === 'home' ? 'Casa' : 'Gimnasio'}
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {rt.exercises.map((item) => {
                        const ex = exercisesById.get(item.exerciseId);
                        return (
                          <li key={item.id} className="flex items-center justify-between gap-2">
                            <span className="min-w-0 flex-1 truncate">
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
                    </ul>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSyncWeeklyGoal((v) => !v)}
                className="flex min-h-10 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
              >
                <span>Actualizar mi objetivo semanal a {input.daysPerWeek} días/semana</span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md ${
                    syncWeeklyGoal
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {syncWeeklyGoal && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          {step < TOTAL_STEPS ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Atrás
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                className={`inline-flex min-h-10 items-center gap-1 rounded-full px-5 text-xs font-bold active:scale-95 ${
                  input.situation === 'home' ? 'glass-btn-home' : 'glass-btn-gym'
                }`}
              >
                {step === 4 ? 'Generar plan' : 'Siguiente'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={saving}
                onClick={() => setStep(4)}
                className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold dark:border-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Ajustar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('append')}
                className="min-h-10 flex-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                Añadir a mis rutinas
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('replace_env')}
                className={`min-h-10 flex-1 rounded-full px-3 text-xs font-bold ${
                  input.situation === 'home' ? 'glass-btn-home' : 'glass-btn-gym'
                }`}
              >
                {saving ? 'Guardando...' : 'Usar este plan'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
