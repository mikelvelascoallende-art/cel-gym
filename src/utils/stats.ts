import type {
  EnvironmentType,
  Exercise,
  MuscleGroup,
  Routine,
  SetEntry,
  WorkoutSession,
} from '../types/models';

export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  // Epley formula (clamped at 15 reps for reasonable accuracy)
  const effectiveReps = Math.min(reps, 15);
  return Math.round(weightKg * (1 + effectiveReps / 30) * 10) / 10;
}

export function computeSetVolume(set: SetEntry): number {
  if (!set.completed || set.type === 'warmup') return 0;
  const w = set.weightKg ?? 0;
  const r = set.reps ?? 0;
  return w > 0 && r > 0 ? w * r : 0;
}

export function computeSessionVolume(session: WorkoutSession): number {
  let total = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      total += computeSetVolume(set);
    }
  }
  return Math.round(total);
}

export function computeSessionCompletedSets(session: WorkoutSession): number {
  let count = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.completed && set.type !== 'warmup') count++;
    }
  }
  return count;
}

export function getPreviousExercisePerformance(
  exerciseId: string,
  sessions: WorkoutSession[],
): SetEntry[] {
  const sorted = [...sessions]
    .filter((s) => Boolean(s.finishedAt))
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  for (const session of sorted) {
    const found = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (found) {
      const completed = found.sets.filter((s) => s.completed);
      if (completed.length > 0) {
        return completed;
      }
    }
  }
  return [];
}

export function formatSetSummary(set: SetEntry, trackingType: Exercise['trackingType']): string {
  if (trackingType === 'duration') {
    return set.durationSec ? `${set.durationSec}s` : '—';
  }
  if (trackingType === 'cardio') {
    const parts: string[] = [];
    if (set.durationSec) parts.push(`${Math.round(set.durationSec / 60)} min`);
    if (set.distanceKm) parts.push(`${set.distanceKm} km`);
    return parts.length > 0 ? parts.join(' · ') : '—';
  }
  if (trackingType === 'bodyweight_reps') {
    const w = set.weightKg ?? 0;
    const r = set.reps ?? 0;
    if (!r) return '—';
    if (w > 0) return `+${w} kg × ${r}`;
    if (w < 0) return `${w} kg × ${r}`;
    return `${r} reps`;
  }
  const w = set.weightKg ?? 0;
  const r = set.reps ?? 0;
  if (!r) return '—';
  return `${w} kg × ${r}`;
}

export interface DetectedPR {
  exerciseId: string;
  exerciseName: string;
  metric: 'weight' | '1rm' | 'reps' | 'duration';
  label: string;
  value: number;
  previousBest: number;
}

export function detectAndMarkSessionPRs(
  session: WorkoutSession,
  priorSessions: WorkoutSession[],
  exercisesById: Map<string, Exercise>,
): { sessionWithPRs: WorkoutSession; prs: DetectedPR[] } {
  // Build historical bests per exercise from completed prior sessions
  const bestWeight = new Map<string, number>();
  const best1RM = new Map<string, number>();
  const bestReps = new Map<string, number>();
  const bestDuration = new Map<string, number>();

  for (const prev of priorSessions) {
    if (!prev.finishedAt || prev.id === session.id) continue;
    for (const ex of prev.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || s.type === 'warmup') continue;
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        const d = s.durationSec ?? 0;
        if (w > (bestWeight.get(ex.exerciseId) ?? 0)) bestWeight.set(ex.exerciseId, w);
        const e1rm = estimate1RM(w, r);
        if (e1rm > (best1RM.get(ex.exerciseId) ?? 0)) best1RM.set(ex.exerciseId, e1rm);
        if (r > (bestReps.get(ex.exerciseId) ?? 0)) bestReps.set(ex.exerciseId, r);
        if (d > (bestDuration.get(ex.exerciseId) ?? 0)) bestDuration.set(ex.exerciseId, d);
      }
    }
  }

  const prs: DetectedPR[] = [];
  const nextExercises = session.exercises.map((exLog) => {
    const meta = exercisesById.get(exLog.exerciseId);
    const track = meta?.trackingType ?? 'weight_reps';
    let histWeight = bestWeight.get(exLog.exerciseId) ?? 0;
    let hist1RM = best1RM.get(exLog.exerciseId) ?? 0;
    let histReps = bestReps.get(exLog.exerciseId) ?? 0;
    let histDur = bestDuration.get(exLog.exerciseId) ?? 0;

    // Only emit PR medals if there is at least one completed working set
    let sessionBestWeight = 0;
    let sessionBest1RM = 0;
    let sessionBestReps = 0;
    let sessionBestDur = 0;

    const updatedSets = exLog.sets.map((set) => {
      if (!set.completed || set.type === 'warmup') return { ...set, isPR: false };
      let setIsPR = false;
      const w = set.weightKg ?? 0;
      const r = set.reps ?? 0;
      const d = set.durationSec ?? 0;
      const e1rm = estimate1RM(w, r);

      if (track === 'weight_reps') {
        if (w > histWeight && w > sessionBestWeight && r > 0) {
          sessionBestWeight = w;
          setIsPR = true;
        }
        if (e1rm > hist1RM && e1rm > sessionBest1RM) {
          sessionBest1RM = e1rm;
          setIsPR = true;
        }
      } else if (track === 'bodyweight_reps') {
        if (w > histWeight && w > sessionBestWeight && r > 0) {
          sessionBestWeight = w;
          setIsPR = true;
        } else if (w === 0 && r > histReps && r > sessionBestReps) {
          sessionBestReps = r;
          setIsPR = true;
        }
      } else if (track === 'duration') {
        if (d > histDur && d > sessionBestDur) {
          sessionBestDur = d;
          setIsPR = true;
        }
      }

      return { ...set, isPR: setIsPR };
    });

    if (track === 'weight_reps') {
      if (sessionBestWeight > histWeight && sessionBestWeight > 0) {
        prs.push({
          exerciseId: exLog.exerciseId,
          exerciseName: exLog.exerciseNameSnapshot,
          metric: 'weight',
          label: `${sessionBestWeight} kg máx`,
          value: sessionBestWeight,
          previousBest: histWeight,
        });
        histWeight = sessionBestWeight;
      } else if (sessionBest1RM > hist1RM && sessionBest1RM > 0) {
        prs.push({
          exerciseId: exLog.exerciseId,
          exerciseName: exLog.exerciseNameSnapshot,
          metric: '1rm',
          label: `${sessionBest1RM} kg 1RM est.`,
          value: sessionBest1RM,
          previousBest: hist1RM,
        });
        hist1RM = sessionBest1RM;
      }
    } else if (track === 'bodyweight_reps') {
      if (sessionBestWeight > histWeight && sessionBestWeight > 0) {
        prs.push({
          exerciseId: exLog.exerciseId,
          exerciseName: exLog.exerciseNameSnapshot,
          metric: 'weight',
          label: `+${sessionBestWeight} kg lastre`,
          value: sessionBestWeight,
          previousBest: histWeight,
        });
      } else if (sessionBestReps > histReps && sessionBestReps > 0) {
        prs.push({
          exerciseId: exLog.exerciseId,
          exerciseName: exLog.exerciseNameSnapshot,
          metric: 'reps',
          label: `${sessionBestReps} reps máx`,
          value: sessionBestReps,
          previousBest: histReps,
        });
      }
    } else if (track === 'duration' && sessionBestDur > histDur && sessionBestDur > 0) {
      prs.push({
        exerciseId: exLog.exerciseId,
        exerciseName: exLog.exerciseNameSnapshot,
        metric: 'duration',
        label: `${sessionBestDur}s récord`,
        value: sessionBestDur,
        previousBest: histDur,
      });
    }

    return { ...exLog, sets: updatedSets };
  });

  return {
    sessionWithPRs: { ...session, exercises: nextExercises },
    prs,
  };
}

export function getStartOfIsoWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function formatIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeWeeklyStreak(
  sessions: WorkoutSession[],
  weeklyGoalDays: number,
  now = new Date(),
): number {
  const goal = Math.max(1, weeklyGoalDays);
  const weekCounts = new Map<string, number>();

  for (const s of sessions) {
    if (!s.finishedAt) continue;
    const wk = formatIsoDateLocal(getStartOfIsoWeek(new Date(s.startedAt)));
    weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
  }

  let streak = 0;
  const currentWeekStart = getStartOfIsoWeek(now);
  const currentWeekKey = formatIsoDateLocal(currentWeekStart);

  // If current week already meets goal, count it; otherwise start checking from last week
  const cursor = new Date(currentWeekStart);
  if ((weekCounts.get(currentWeekKey) ?? 0) >= goal) {
    streak = 1;
  }
  cursor.setDate(cursor.getDate() - 7);

  for (let i = 0; i < 104; i++) {
    const key = formatIsoDateLocal(cursor);
    if ((weekCounts.get(key) ?? 0) >= goal) {
      streak++;
      cursor.setDate(cursor.getDate() - 7);
    } else {
      break;
    }
  }

  return streak;
}

export function computeWeeklyMuscleSets(
  sessions: WorkoutSession[],
  exercisesById: Map<string, Exercise>,
  daysBack = 7,
  now = new Date(),
): Partial<Record<MuscleGroup, number>> {
  const cutoff = now.getTime() - daysBack * 24 * 60 * 60 * 1000;
  const totals: Partial<Record<MuscleGroup, number>> = {};

  for (const s of sessions) {
    if (!s.finishedAt) continue;
    if (new Date(s.startedAt).getTime() < cutoff) continue;

    for (const exLog of s.exercises) {
      const meta = exercisesById.get(exLog.exerciseId);
      if (!meta) continue;
      const workingSets = exLog.sets.filter((st) => st.completed && st.type !== 'warmup').length;
      if (workingSets === 0) continue;

      for (const m of meta.primaryMuscles) {
        totals[m] = Math.round(((totals[m] ?? 0) + workingSets) * 10) / 10;
      }
      for (const m of meta.secondaryMuscles) {
        totals[m] = Math.round(((totals[m] ?? 0) + workingSets * 0.5) * 10) / 10;
      }
    }
  }

  return totals;
}

/**
 * Returns the minimum number of calendar days elapsed since each muscle group
 * was trained within the last `daysBack` days (0 = today, 1 = yesterday, 2..6 = 2-6 days ago).
 */
export function computeMuscleRecencyDays(
  sessions: WorkoutSession[],
  exercisesById: Map<string, Exercise>,
  daysBack = 7,
  now = new Date(),
): Partial<Record<MuscleGroup, number>> {
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const recency: Partial<Record<MuscleGroup, number>> = {};

  for (const s of sessions) {
    if (!s.finishedAt) continue;
    const dt = new Date(s.startedAt);
    const sessionMidnight = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    const daysAgo = Math.max(0, Math.round((todayMidnight - sessionMidnight) / msPerDay));
    if (daysAgo >= daysBack) continue;

    for (const exLog of s.exercises) {
      const meta = exercisesById.get(exLog.exerciseId);
      if (!meta) continue;
      const hasWorkingSet = exLog.sets.some((st) => st.completed && st.type !== 'warmup');
      if (!hasWorkingSet) continue;

      for (const m of [...meta.primaryMuscles, ...meta.secondaryMuscles]) {
        const prev = recency[m];
        if (prev === undefined || daysAgo < prev) {
          recency[m] = daysAgo;
        }
      }
    }
  }

  return recency;
}

export function formatRecencyShort(daysAgo: number | undefined): string {
  if (daysAgo === undefined) return 'Sin entrenar';
  if (daysAgo <= 0) return 'Hoy';
  if (daysAgo === 1) return 'Ayer';
  return `Hace ${daysAgo} d`;
}

export interface ExerciseHistoryPoint {
  date: string;
  label: string;
  maxWeight: number;
  estimated1RM: number;
  volume: number;
  maxReps: number;
  maxDurationSec: number;
}

export function computeExerciseHistory(
  exerciseId: string,
  sessions: WorkoutSession[],
): ExerciseHistoryPoint[] {
  const completed = sessions
    .filter((s) => Boolean(s.finishedAt))
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());

  const points: ExerciseHistoryPoint[] = [];

  for (const s of completed) {
    const log = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!log) continue;
    const valid = log.sets.filter((st) => st.completed && st.type !== 'warmup');
    if (valid.length === 0) continue;

    let maxWeight = 0;
    let estimated1RM = 0;
    let volume = 0;
    let maxReps = 0;
    let maxDurationSec = 0;

    for (const st of valid) {
      const w = st.weightKg ?? 0;
      const r = st.reps ?? 0;
      const d = st.durationSec ?? 0;
      if (w > maxWeight) maxWeight = w;
      const e1 = estimate1RM(w, r);
      if (e1 > estimated1RM) estimated1RM = e1;
      volume += computeSetVolume(st);
      if (r > maxReps) maxReps = r;
      if (d > maxDurationSec) maxDurationSec = d;
    }

    const dt = new Date(s.startedAt);
    points.push({
      date: formatIsoDateLocal(dt),
      label: dt.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      maxWeight,
      estimated1RM,
      volume: Math.round(volume),
      maxReps,
      maxDurationSec,
    });
  }

  return points;
}

export interface HeatmapDay {
  date: string;
  count: number;
  sessions: WorkoutSession[];
}

export function computeHeatmapDays(
  sessions: WorkoutSession[],
  weeks = 22,
  now = new Date(),
): HeatmapDay[] {
  const byDate = new Map<string, WorkoutSession[]>();
  for (const s of sessions) {
    if (!s.finishedAt) continue;
    const key = formatIsoDateLocal(new Date(s.startedAt));
    const list = byDate.get(key) ?? [];
    list.push(s);
    byDate.set(key, list);
  }

  // Align end to Sunday of current week so columns are Mon..Sun
  const end = getStartOfIsoWeek(now);
  end.setDate(end.getDate() + 6);

  const totalDays = weeks * 7;
  const start = new Date(end);
  start.setDate(start.getDate() - (totalDays - 1));

  const days: HeatmapDay[] = [];
  const cursor = new Date(start);
  for (let i = 0; i < totalDays; i++) {
    const key = formatIsoDateLocal(cursor);
    const list = byDate.get(key) ?? [];
    days.push({ date: key, count: list.length, sessions: list });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function suggestNextRoutine(
  routines: Routine[],
  sessions: WorkoutSession[],
  activeEnvironment: EnvironmentType,
): Routine | null {
  const eligible = routines
    .filter((r) => r.environment === activeEnvironment || r.environment === 'both')
    .sort((a, b) => a.rotationOrder - b.rotationOrder || a.name.localeCompare(b.name, 'es'));

  if (eligible.length === 0) return null;

  const recentEnvSessions = [...sessions]
    .filter((s) => Boolean(s.finishedAt) && s.environment === activeEnvironment && s.routineId)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  const lastRoutineId = recentEnvSessions[0]?.routineId;
  if (!lastRoutineId) return eligible[0];

  const lastIdx = eligible.findIndex((r) => r.id === lastRoutineId);
  if (lastIdx === -1) return eligible[0];
  return eligible[(lastIdx + 1) % eligible.length];
}

export function exportSessionsToCsv(sessions: WorkoutSession[]): string {
  const headers = [
    'fecha',
    'entorno',
    'rutina',
    'duracion_min',
    'ejercicio',
    'serie_num',
    'tipo_serie',
    'peso_kg',
    'reps',
    'duracion_seg',
    'distancia_km',
    'es_pr',
    'notas',
  ];

  const escapeCsv = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [headers.join(',')];
  const sorted = [...sessions]
    .filter((s) => Boolean(s.finishedAt))
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  for (const s of sorted) {
    const dateStr = formatIsoDateLocal(new Date(s.startedAt));
    const durMin = Math.round(s.durationSec / 60);
    for (const ex of s.exercises) {
      ex.sets.forEach((st, idx) => {
        if (!st.completed) return;
        rows.push(
          [
            dateStr,
            s.environment === 'home' ? 'Casa' : 'Gimnasio',
            s.routineName,
            durMin,
            ex.exerciseNameSnapshot,
            idx + 1,
            st.type,
            st.weightKg ?? '',
            st.reps ?? '',
            st.durationSec ?? '',
            st.distanceKm ?? '',
            st.isPR ? 'SI' : 'NO',
            ex.notes ?? '',
          ]
            .map(escapeCsv)
            .join(','),
        );
      });
    }
  }

  // UTF-8 BOM for direct Excel compatibility
  return '\uFEFF' + rows.join('\n');
}

export function formatDurationCompact(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
