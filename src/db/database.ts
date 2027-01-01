import Dexie, { type Table } from 'dexie';
import { DEFAULT_GYM_EQUIPMENT, DEFAULT_HOME_EQUIPMENT } from '../data/equipment';
import { DEFAULT_ROUTINES } from '../data/defaultRoutines';
import type {
  BackupPayload,
  BodyMetricEntry,
  Exercise,
  Routine,
  UserSettings,
  WorkoutSession,
} from '../types/models';

export const CURRENT_SCHEMA_VERSION = 1;
const TEMPLATES_SEEDED_KEY = 'celgym_templates_seeded_v1';
const ACTIVE_DRAFT_KEY = 'celgym_active_workout_draft_v1';

export class CelGymDB extends Dexie {
  settings!: Table<UserSettings, string>;
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  sessions!: Table<WorkoutSession, string>;
  bodyMetrics!: Table<BodyMetricEntry, string>;

  constructor() {
    super('cel-gym-db');
    this.version(1).stores({
      settings: 'id',
      exercises: 'id, name, trackingType, movementPattern, isCustom',
      routines: 'id, name, environment, rotationOrder',
      sessions: 'id, routineId, environment, startedAt, finishedAt',
      bodyMetrics: 'id, date',
    });
  }
}

export const db = new CelGymDB();

export function createDefaultSettings(): UserSettings {
  return {
    id: 'default',
    userName: 'Atleta',
    theme: 'dark',
    activeEnvironment: 'gym',
    weeklyGoalDays: 4,
    defaultRestSeconds: 90,
    soundEnabled: true,
    hapticsEnabled: true,
    homeEquipment: [...DEFAULT_HOME_EQUIPMENT],
    gymEquipment: [...DEFAULT_GYM_EQUIPMENT],
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('default');
  if (existing) return existing;
  const initial = createDefaultSettings();
  await db.settings.put(initial);
  return initial;
}

export async function ensureDefaultRoutines(): Promise<Routine[]> {
  const count = await db.routines.count();
  const alreadySeeded =
    typeof localStorage !== 'undefined' && localStorage.getItem(TEMPLATES_SEEDED_KEY) === '1';

  if (count === 0 && !alreadySeeded) {
    await db.routines.bulkPut(DEFAULT_ROUTINES);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TEMPLATES_SEEDED_KEY, '1');
    }
  }
  return db.routines.toArray();
}

export async function restoreDefaultTemplates(): Promise<Routine[]> {
  await db.routines.bulkPut(DEFAULT_ROUTINES);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(TEMPLATES_SEEDED_KEY, '1');
  }
  return db.routines.toArray();
}

export async function updateSettings(
  patch: Partial<Omit<UserSettings, 'id'>>,
): Promise<UserSettings> {
  const current = await ensureSettings();
  const next: UserSettings = {
    ...current,
    ...patch,
    id: 'default',
    updatedAt: new Date().toISOString(),
  };
  await db.settings.put(next);
  return next;
}

export async function saveCustomExercise(exercise: Exercise): Promise<void> {
  await db.exercises.put({
    ...exercise,
    isCustom: true,
    createdAt: exercise.createdAt ?? new Date().toISOString(),
  });
}

export async function deleteCustomExercise(id: string): Promise<void> {
  await db.exercises.delete(id);
}

export async function saveRoutine(routine: Routine): Promise<void> {
  await db.routines.put({
    ...routine,
    updatedAt: new Date().toISOString(),
  });
}

export async function applyGeneratedPlan(
  newRoutines: Routine[],
  mode: 'append' | 'replace_env',
  targetEnvironments: Array<'home' | 'gym'>,
): Promise<void> {
  await db.transaction('rw', db.routines, async () => {
    if (mode === 'replace_env') {
      const existing = await db.routines.toArray();
      const envSet = new Set(targetEnvironments);
      const idsToDelete = existing
        .filter((r) => r.environment !== 'both' && envSet.has(r.environment))
        .map((r) => r.id);
      if (idsToDelete.length > 0) {
        await db.routines.bulkDelete(idsToDelete);
      }
    }
    await db.routines.bulkPut(newRoutines);
  });
}

export async function deleteRoutine(id: string): Promise<void> {
  await db.routines.delete(id);
}

export async function saveSession(session: WorkoutSession): Promise<void> {
  await db.sessions.put(session);
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id);
}

export async function saveBodyMetric(entry: BodyMetricEntry): Promise<void> {
  await db.bodyMetrics.put(entry);
}

export async function deleteBodyMetric(id: string): Promise<void> {
  await db.bodyMetrics.delete(id);
}

export interface ActiveWorkoutDraft {
  session: WorkoutSession;
  restSecondsByExerciseLogId: Record<string, number>;
  restEndsAtMs: number | null;
  restTotalSec: number;
  restExerciseName: string;
}

export function saveActiveWorkoutDraft(draft: ActiveWorkoutDraft): void {
  try {
    localStorage.setItem(ACTIVE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveWorkoutDraft(): ActiveWorkoutDraft | null {
  try {
    const raw = localStorage.getItem(ACTIVE_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveWorkoutDraft;
    if (!parsed?.session?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveWorkoutDraft(): void {
  try {
    localStorage.removeItem(ACTIVE_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const [settings, exercises, routines, sessions, bodyMetrics] = await Promise.all([
    db.settings.toArray(),
    db.exercises.toArray(),
    db.routines.toArray(),
    db.sessions.toArray(),
    db.bodyMetrics.toArray(),
  ]);

  return {
    app: 'Cel-gym',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      settings,
      exercises,
      routines,
      sessions,
      bodyMetrics,
    },
  };
}

function sanitizeObject<T>(input: T): T {
  return JSON.parse(
    JSON.stringify(input),
    (key, value) =>
      key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value,
  ) as T;
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  if (!payload || payload.app !== 'Cel-gym' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('El archivo no corresponde a una copia de seguridad válida de Cel-gym.');
  }

  const safeData = sanitizeObject(payload.data);

  await db.transaction(
    'rw',
    [db.settings, db.exercises, db.routines, db.sessions, db.bodyMetrics],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.exercises.clear(),
        db.routines.clear(),
        db.sessions.clear(),
        db.bodyMetrics.clear(),
      ]);

      if (Array.isArray(safeData.settings) && safeData.settings.length) {
        await db.settings.bulkPut(safeData.settings);
      } else {
        await db.settings.put(createDefaultSettings());
      }
      if (Array.isArray(safeData.exercises) && safeData.exercises.length) {
        await db.exercises.bulkPut(safeData.exercises);
      }
      if (Array.isArray(safeData.routines) && safeData.routines.length) {
        await db.routines.bulkPut(safeData.routines);
      }
      if (Array.isArray(safeData.sessions) && safeData.sessions.length) {
        await db.sessions.bulkPut(safeData.sessions);
      }
      if (Array.isArray(safeData.bodyMetrics) && safeData.bodyMetrics.length) {
        await db.bodyMetrics.bulkPut(safeData.bodyMetrics);
      }
    },
  );
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(TEMPLATES_SEEDED_KEY, '1');
  }
}
