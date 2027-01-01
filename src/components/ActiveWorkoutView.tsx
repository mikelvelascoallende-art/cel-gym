import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Clock,
  Info,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipForward,
  StickyNote,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { ActiveWorkoutDraft } from '../db/database';
import type {
  Exercise,
  SetEntry,
  SetType,
  UserSettings,
  WorkoutExerciseLog,
  WorkoutSession,
} from '../types/models';
import { triggerHapticSuccess, triggerHapticTap } from '../utils/native';
import {
  cancelRestNotification,
  playRestFinishBeep,
  scheduleRestNotification,
} from '../utils/restTimer';
import {
  computeSessionCompletedSets,
  computeSessionVolume,
  formatDurationCompact,
  formatSetSummary,
  getPreviousExercisePerformance,
} from '../utils/stats';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { ExercisePickerModal } from './ExercisePickerModal';

interface ActiveWorkoutViewProps {
  draft: ActiveWorkoutDraft;
  settings: UserSettings;
  allExercises: Exercise[];
  priorSessions: WorkoutSession[];
  onChangeDraft: (
    updater: ActiveWorkoutDraft | ((prev: ActiveWorkoutDraft) => ActiveWorkoutDraft),
  ) => void;
  onMinimize: () => void;
  onFinish: (completedSession: WorkoutSession) => void;
  onDiscard: () => void;
}

const REST_PRESETS = [30, 45, 60, 75, 90, 120, 150, 180];

export function ActiveWorkoutView({
  draft,
  settings,
  allExercises,
  priorSessions,
  onChangeDraft,
  onMinimize,
  onFinish,
  onDiscard,
}: ActiveWorkoutViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [substitutingLogId, setSubstitutingLogId] = useState<string | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [showNotesFor, setShowNotesFor] = useState<Record<string, boolean>>({});
  const [restDoneBanner, setRestDoneBanner] = useState(false);
  // Active stopwatch for duration sets (e.g. planks/stretches)
  const [runningSetTimer, setRunningSetTimer] = useState<{
    logId: string;
    setId: string;
    startedAtMs: number;
    baseSec: number;
  } | null>(null);

  const restFiredRef = useRef<number | null>(null);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const availableEquipment =
    draft.session.environment === 'home' ? settings.homeEquipment : settings.gymEquipment;

  // 1-second tick for global elapsed time, rest countdown, and duration stopwatch
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Trigger haptic + sound when rest reaches 0
  const restRemainingSec = draft.restEndsAtMs
    ? Math.min(
        draft.restTotalSec || Number.MAX_SAFE_INTEGER,
        Math.max(0, Math.ceil((draft.restEndsAtMs - nowMs) / 1000)),
      )
    : 0;

  useEffect(() => {
    if (
      draft.restEndsAtMs &&
      restRemainingSec === 0 &&
      restFiredRef.current !== draft.restEndsAtMs
    ) {
      restFiredRef.current = draft.restEndsAtMs;
      void triggerHapticSuccess(settings.hapticsEnabled);
      playRestFinishBeep(settings.soundEnabled);
      setRestDoneBanner(true);
      onChangeDraft((prev) => ({
        ...prev,
        restEndsAtMs: null,
        restTotalSec: 0,
      }));
      const t = window.setTimeout(() => setRestDoneBanner(false), 4000);
      return () => window.clearTimeout(t);
    }
  }, [draft.restEndsAtMs, restRemainingSec, settings.hapticsEnabled, settings.soundEnabled, onChangeDraft]);

  const elapsedSec = Math.max(
    0,
    Math.floor((nowMs - new Date(draft.session.startedAt).getTime()) / 1000),
  );

  const completedSets = computeSessionCompletedSets(draft.session);
  const totalVolume = computeSessionVolume(draft.session);

  const updateSession = (updater: (s: WorkoutSession) => WorkoutSession) => {
    onChangeDraft((prev) => ({
      ...prev,
      session: updater(prev.session),
    }));
  };

  const adjustRestTimer = async (deltaSec: number) => {
    if (!draft.restEndsAtMs) return;
    const now = Date.now();
    const nextEnds = draft.restEndsAtMs + deltaSec * 1000;
    if (nextEnds <= now) {
      await skipRestTimer();
      return;
    }
    const nextRemaining = Math.ceil((nextEnds - now) / 1000);
    setNowMs(now);
    onChangeDraft((prev) => ({
      ...prev,
      restEndsAtMs: nextEnds,
      restTotalSec: Math.max(prev.restTotalSec, nextRemaining),
    }));
    await scheduleRestNotification(nextEnds, draft.restExerciseName);
  };

  const skipRestTimer = async () => {
    await cancelRestNotification();
    onChangeDraft((prev) => ({
      ...prev,
      restEndsAtMs: null,
      restTotalSec: 0,
    }));
  };

  const handleSetChange = (
    logId: string,
    setId: string,
    patch: Partial<SetEntry>,
  ) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex) =>
        ex.id !== logId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) => (st.id === setId ? { ...st, ...patch } : st)),
            },
      ),
    }));
  };

  const handleToggleSetComplete = async (log: WorkoutExerciseLog, set: SetEntry) => {
    const now = Date.now();
    let durationPatch: Partial<SetEntry> = {};
    if (runningSetTimer && runningSetTimer.logId === log.id && runningSetTimer.setId === set.id) {
      const elapsed =
        runningSetTimer.baseSec +
        Math.floor((now - runningSetTimer.startedAtMs) / 1000);
      durationPatch = { durationSec: Math.max(1, elapsed) };
      setRunningSetTimer(null);
    }

    const nextCompleted = !set.completed;
    const restSec =
      draft.restSecondsByExerciseLogId[log.id] ?? settings.defaultRestSeconds;
    const shouldStartRest = nextCompleted && restSec > 0;
    const endsAt = shouldStartRest ? now + restSec * 1000 : null;

    if (shouldStartRest) {
      setNowMs(now);
      setRestDoneBanner(false);
      restFiredRef.current = null;
    }

    // Atomic state update for both set completion and rest timer
    onChangeDraft((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        exercises: prev.session.exercises.map((ex) =>
          ex.id !== log.id
            ? ex
            : {
                ...ex,
                sets: ex.sets.map((st) =>
                  st.id === set.id
                    ? { ...st, ...durationPatch, completed: nextCompleted }
                    : st,
                ),
              },
        ),
      },
      ...(shouldStartRest && endsAt
        ? {
            restEndsAtMs: endsAt,
            restTotalSec: restSec,
            restExerciseName: log.exerciseNameSnapshot,
          }
        : {}),
    }));

    await triggerHapticTap(settings.hapticsEnabled);
    if (shouldStartRest && endsAt) {
      await scheduleRestNotification(endsAt, log.exerciseNameSnapshot);
    }
  };

  const cycleSetType = (logId: string, set: SetEntry) => {
    const order: SetType[] = ['normal', 'warmup', 'failure'];
    const next = order[(order.indexOf(set.type) + 1) % order.length];
    handleSetChange(logId, set.id, { type: next });
  };

  const addSetToExercise = (logId: string) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex) => {
        if (ex.id !== logId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        const newSet: SetEntry = {
          id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'normal',
          weightKg: last?.weightKg ?? null,
          reps: last?.reps ?? null,
          durationSec: last?.durationSec ?? null,
          distanceKm: last?.distanceKm ?? null,
          completed: false,
        };
        return { ...ex, sets: [...ex.sets, newSet] };
      }),
    }));
  };

  const removeSetFromExercise = (logId: string, setId: string) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex) => {
        if (ex.id !== logId || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((st) => st.id !== setId) };
      }),
    }));
  };

  const cycleExerciseRest = (logId: string) => {
    const curr = draft.restSecondsByExerciseLogId[logId] ?? settings.defaultRestSeconds;
    const next =
      REST_PRESETS.find((r) => r > curr) ?? REST_PRESETS[0];
    onChangeDraft((prev) => ({
      ...prev,
      restSecondsByExerciseLogId: {
        ...prev.restSecondsByExerciseLogId,
        [logId]: next,
      },
    }));
  };

  const handleSubstituteExercise = (logId: string, replacement: Exercise) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex) =>
        ex.id !== logId
          ? ex
          : {
              ...ex,
              substitutedFromId: ex.substitutedFromId ?? ex.exerciseId,
              exerciseId: replacement.id,
              exerciseNameSnapshot: replacement.name,
            },
      ),
    }));
    setSubstitutingLogId(null);
    setDetailExercise(null);
  };

  const handleAddExerciseToWorkout = (ex: Exercise) => {
    const logId = `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const prevSets = getPreviousExercisePerformance(ex.id, priorSessions);
    const defaultCount = ex.trackingType === 'cardio' ? 1 : 3;
    const sets: SetEntry[] = Array.from({ length: defaultCount }, (_, idx) => ({
      id: `st-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      type: 'normal',
      weightKg: prevSets[idx]?.weightKg ?? null,
      reps: prevSets[idx]?.reps ?? null,
      durationSec:
        prevSets[idx]?.durationSec ??
        (ex.trackingType === 'duration' ? 45 : ex.trackingType === 'cardio' ? 1200 : null),
      distanceKm: prevSets[idx]?.distanceKm ?? null,
      completed: false,
    }));

    const newLog: WorkoutExerciseLog = {
      id: logId,
      exerciseId: ex.id,
      exerciseNameSnapshot: ex.name,
      sets,
    };

    onChangeDraft((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        exercises: [...prev.session.exercises, newLog],
      },
      restSecondsByExerciseLogId: {
        ...prev.restSecondsByExerciseLogId,
        [logId]: settings.defaultRestSeconds,
      },
    }));
    setShowAddPicker(false);
  };

  const handleRemoveExercise = (logId: string) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.filter((ex) => ex.id !== logId),
    }));
  };

  const handleFinishClick = async () => {
    if (completedSets === 0) {
      if (
        !window.confirm(
          'No has marcado ninguna serie como completada. ¿Quieres guardar igualmente la sesión?',
        )
      ) {
        return;
      }
    }
    await cancelRestNotification();
    const finishedSession: WorkoutSession = {
      ...draft.session,
      finishedAt: new Date().toISOString(),
      durationSec: elapsedSec,
    };
    onFinish(finishedSession);
  };

  const handleDiscardClick = async () => {
    if (window.confirm('¿Descartar este entrenamiento? Se perderán las series no guardadas.')) {
      await cancelRestNotification();
      onDiscard();
    }
  };

  const substitutingLog = substitutingLogId
    ? draft.session.exercises.find((e) => e.id === substitutingLogId) ?? null
    : null;
  const substitutingExercise = substitutingLog
    ? exercisesById.get(substitutingLog.exerciseId) ?? null
    : null;

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top sticky workout bar */}
      <header className="pt-safe sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 pb-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={onMinimize}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Minimizar sesión (sigue activa)"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-sm font-bold">{draft.session.routineName}</h1>
            <div className="mt-0.5 flex items-center justify-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <Clock className="h-3.5 w-3.5" />
                {formatDurationCompact(elapsedSec)}
              </span>
              <span>·</span>
              <span>{completedSets} series</span>
              {totalVolume > 0 && (
                <>
                  <span>·</span>
                  <span>{totalVolume.toLocaleString('es-ES')} kg</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleFinishClick()}
            className="min-h-10 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 shadow-sm hover:bg-emerald-400 active:scale-95"
          >
            Finalizar
          </button>
        </div>
      </header>

      {/* Rest finished toast */}
      {restDoneBanner && (
        <div className="mx-auto mt-3 max-w-3xl px-4">
          <div className="flex items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <span>¡Descanso completado! Siguiente serie lista.</span>
            <button type="button" onClick={() => setRestDoneBanner(false)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Exercises stack */}
      <main className="mx-auto max-w-3xl space-y-4 px-3 pt-4 pb-36 sm:px-4">
        {draft.session.exercises.map((log) => {
          const meta = exercisesById.get(log.exerciseId);
          const track = meta?.trackingType ?? 'weight_reps';
          const prevSets = getPreviousExercisePerformance(log.exerciseId, priorSessions);
          const restSec =
            draft.restSecondsByExerciseLogId[log.id] ?? settings.defaultRestSeconds;

          return (
            <section
              key={log.id}
              className={`rounded-2xl border bg-white p-3.5 dark:bg-slate-900/80 ${
                log.supersetGroup
                  ? 'border-violet-500/40 ring-1 ring-violet-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Exercise header */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => meta && setDetailExercise(meta)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {log.supersetGroup && (
                      <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                        Superserie {log.supersetGroup}
                      </span>
                    )}
                    {log.substitutedFromId && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-300">
                        Sustituido
                      </span>
                    )}
                  </div>
                  <h2 className="mt-0.5 text-base font-bold leading-snug text-emerald-700 hover:underline dark:text-emerald-400">
                    {log.exerciseNameSnapshot}
                  </h2>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {meta && (
                    <button
                      type="button"
                      onClick={() => setDetailExercise(meta)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Ver explicación técnica y fotos"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSubstitutingLogId(log.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-500 hover:bg-sky-500/10"
                    title="Sustituir ejercicio (Casa / máquina ocupada)"
                  >
                    <Repeat className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleExerciseRest(log.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[11px] font-semibold text-slate-600 tabular-nums hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    title="Cambiar tiempo de descanso automático"
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {restSec}s
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setShowNotesFor((prev) => ({ ...prev, [log.id]: !prev[log.id] }))
                    }
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      log.notes || showNotesFor[log.id]
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title="Nota del ejercicio"
                  >
                    <StickyNote className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveExercise(log.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                    title="Quitar ejercicio"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(showNotesFor[log.id] || log.notes) && (
                <input
                  type="text"
                  value={log.notes ?? ''}
                  onChange={(e) =>
                    updateSession((s) => ({
                      ...s,
                      exercises: s.exercises.map((item) =>
                        item.id === log.id ? { ...item, notes: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Nota rápida (asiento en 4, banda verde, buena sensación...)"
                  className="mt-2 min-h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-950"
                />
              )}

              {/* Sets Table Header */}
              <div className="mt-3 grid grid-cols-[40px_1fr_74px_74px_44px] items-center gap-1.5 px-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                <span className="text-center">Serie</span>
                <span>Anterior</span>
                <span className="text-center">
                  {track === 'weight_reps'
                    ? 'kg'
                    : track === 'bodyweight_reps'
                      ? '±kg'
                      : track === 'duration'
                        ? 'Seg'
                        : 'Min'}
                </span>
                <span className="text-center">
                  {track === 'duration' ? 'Crono' : track === 'cardio' ? 'Km' : 'Reps'}
                </span>
                <span className="text-center">OK</span>
              </div>

              {/* Sets rows */}
              <div className="mt-1.5 space-y-1.5">
                {log.sets.map((set, idx) => {
                  const prev = prevSets[idx];
                  const normalIdx =
                    log.sets
                      .slice(0, idx + 1)
                      .filter((st) => st.type !== 'warmup').length;
                  const isRunningThis =
                    runningSetTimer?.logId === log.id && runningSetTimer?.setId === set.id;
                  const liveSec = isRunningThis
                    ? runningSetTimer.baseSec +
                      Math.floor((nowMs - runningSetTimer.startedAtMs) / 1000)
                    : set.durationSec ?? 0;

                  return (
                    <div
                      key={set.id}
                      className={`grid grid-cols-[40px_1fr_74px_74px_44px] items-center gap-1.5 rounded-xl px-1 py-1 transition ${
                        set.completed
                          ? 'bg-emerald-500/12 ring-1 ring-emerald-500/25'
                          : 'bg-slate-50 dark:bg-slate-950/70'
                      }`}
                    >
                      {/* Set badge / type cycler */}
                      <button
                        type="button"
                        onClick={() => cycleSetType(log.id, set)}
                        title="Pulsa para cambiar: Normal / Calentamiento (W) / Al fallo (F)"
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                          set.type === 'warmup'
                            ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                            : set.type === 'failure'
                              ? 'bg-red-500/20 text-red-600 dark:text-red-300'
                              : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {set.type === 'warmup'
                          ? 'W'
                          : set.type === 'failure'
                            ? 'F'
                            : normalIdx}
                      </button>

                      {/* Previous performance (tap to copy) */}
                      <button
                        type="button"
                        disabled={!prev}
                        onClick={() => {
                          if (!prev) return;
                          handleSetChange(log.id, set.id, {
                            weightKg: prev.weightKg ?? null,
                            reps: prev.reps ?? null,
                            durationSec: prev.durationSec ?? null,
                            distanceKm: prev.distanceKm ?? null,
                          });
                        }}
                        className="truncate text-left text-xs text-slate-500 tabular-nums hover:text-emerald-500 disabled:hover:text-slate-500 dark:text-slate-400"
                        title={prev ? 'Pulsa para copiar marca anterior' : undefined}
                      >
                        {prev ? formatSetSummary(prev, track) : '—'}
                      </button>

                      {/* Col 3: Weight / Duration / Cardio Min */}
                      {track === 'duration' ? (
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={isRunningThis ? liveSec : set.durationSec ?? ''}
                          onChange={(e) =>
                            handleSetChange(log.id, set.id, {
                              durationSec: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder="45"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                        />
                      ) : track === 'cardio' ? (
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          value={
                            set.durationSec != null ? Math.round(set.durationSec / 60) : ''
                          }
                          onChange={(e) =>
                            handleSetChange(log.id, set.id, {
                              durationSec:
                                e.target.value === '' ? null : Math.round(Number(e.target.value) * 60),
                            })
                          }
                          placeholder="20"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                        />
                      ) : (
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          value={set.weightKg ?? ''}
                          onChange={(e) =>
                            handleSetChange(log.id, set.id, {
                              weightKg: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder={track === 'bodyweight_reps' ? '0' : 'kg'}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                        />
                      )}

                      {/* Col 4: Reps / Duration Stopwatch / Cardio Km */}
                      {track === 'duration' ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (isRunningThis) {
                              handleSetChange(log.id, set.id, { durationSec: liveSec });
                              setRunningSetTimer(null);
                            } else {
                              setRunningSetTimer({
                                logId: log.id,
                                setId: set.id,
                                startedAtMs: Date.now(),
                                baseSec: set.durationSec ?? 0,
                              });
                            }
                          }}
                          className={`inline-flex h-10 w-full items-center justify-center gap-1 rounded-lg text-xs font-bold ${
                            isRunningThis
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {isRunningThis ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          <span>{isRunningThis ? 'Parar' : 'Crono'}</span>
                        </button>
                      ) : track === 'cardio' ? (
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min={0}
                          value={set.distanceKm ?? ''}
                          onChange={(e) =>
                            handleSetChange(log.id, set.id, {
                              distanceKm: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder="km"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                        />
                      ) : (
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={set.reps ?? ''}
                          onChange={(e) =>
                            handleSetChange(log.id, set.id, {
                              reps: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder="reps"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                        />
                      )}

                      {/* Complete Check */}
                      <button
                        type="button"
                        onClick={() => void handleToggleSetComplete(log, set)}
                        aria-label={`Marcar serie ${idx + 1} como completada`}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl transition active:scale-90 ${
                          set.completed
                            ? 'bg-emerald-500 text-slate-950 shadow-sm'
                            : 'bg-slate-200 text-slate-500 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                        }`}
                      >
                        <Check className="h-5 w-5 stroke-[2.8]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove set buttons */}
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => addSetToExercise(log.id)}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir serie
                </button>
                {log.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      removeSetFromExercise(log.id, log.sets[log.sets.length - 1].id)
                    }
                    className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Minus className="h-3.5 w-3.5" />
                    Quitar
                  </button>
                )}
              </div>
            </section>
          );
        })}

        {/* Add Exercise / Discard */}
        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setShowAddPicker(true)}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-sm font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <Plus className="h-4 w-4" />
            Añadir ejercicio
          </button>

          <button
            type="button"
            onClick={() => void handleDiscardClick()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 text-xs font-bold text-red-600 hover:bg-red-500/20 dark:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            Descartar sesión
          </button>
        </div>
      </main>

      {/* Floating Rest Timer Bar */}
      {draft.restEndsAtMs && restRemainingSec > 0 && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-emerald-500/30 bg-slate-900/95 px-4 pt-3 text-white shadow-2xl backdrop-blur-md">
          <div className="mx-auto max-w-3xl">
            <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((restRemainingSec / Math.max(1, draft.restTotalSec)) * 100),
                  )}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pb-1">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
                  Descanso · {draft.restExerciseName}
                </p>
                <p className="text-2xl font-extrabold tabular-nums">
                  {formatDurationCompact(restRemainingSec)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void adjustRestTimer(-15)}
                  className="min-h-10 rounded-xl bg-slate-800 px-3 text-xs font-bold hover:bg-slate-700"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => void adjustRestTimer(15)}
                  className="min-h-10 rounded-xl bg-slate-800 px-3 text-xs font-bold hover:bg-slate-700"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={() => void skipRestTimer()}
                  className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Saltar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail modal (read-only technical sheet during workout) */}
      {detailExercise && !substitutingLogId && (
        <ExerciseDetailModal
          exercise={detailExercise}
          allExercises={allExercises}
          activeEnvironment={draft.session.environment}
          availableEquipment={availableEquipment}
          onClose={() => setDetailExercise(null)}
          onSelectExercise={(ex) => setDetailExercise(ex)}
        />
      )}

      {/* Live Substitute modal */}
      {substitutingLog && substitutingExercise && (
        <ExerciseDetailModal
          exercise={substitutingExercise}
          allExercises={allExercises}
          activeEnvironment={draft.session.environment}
          availableEquipment={availableEquipment}
          substituteActionLabel="Sustituir"
          onPickSubstitute={(replacement) =>
            handleSubstituteExercise(substitutingLog.id, replacement)
          }
          onClose={() => setSubstitutingLogId(null)}
          onSelectExercise={(ex) =>
            handleSubstituteExercise(substitutingLog.id, ex)
          }
        />
      )}

      {/* Add Exercise Picker */}
      {showAddPicker && (
        <ExercisePickerModal
          title="Añadir ejercicio al entrenamiento"
          allExercises={allExercises}
          activeEnvironment={draft.session.environment}
          availableEquipment={availableEquipment}
          onPick={handleAddExerciseToWorkout}
          onClose={() => setShowAddPicker(false)}
        />
      )}
    </div>
  );
}
