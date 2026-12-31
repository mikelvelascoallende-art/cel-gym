import Dexie, { type Table } from 'dexie';
import { DEFAULT_GYM_EQUIPMENT, DEFAULT_HOME_EQUIPMENT } from '../data/equipment';
import type {
  BackupPayload,
  BodyMetricEntry,
  Exercise,
  Routine,
  UserSettings,
  WorkoutSession,
} from '../types/models';

export const CURRENT_SCHEMA_VERSION = 1;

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
  if (existing) {
    return existing;
  }
  const initial = createDefaultSettings();
  await db.settings.put(initial);
  return initial;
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

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  if (!payload || payload.app !== 'Cel-gym' || !payload.data) {
    throw new Error('El archivo no corresponde a una copia de seguridad válida de Cel-gym.');
  }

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

      if (payload.data.settings?.length) {
        await db.settings.bulkPut(payload.data.settings);
      } else {
        await db.settings.put(createDefaultSettings());
      }
      if (payload.data.exercises?.length) {
        await db.exercises.bulkPut(payload.data.exercises);
      }
      if (payload.data.routines?.length) {
        await db.routines.bulkPut(payload.data.routines);
      }
      if (payload.data.sessions?.length) {
        await db.sessions.bulkPut(payload.data.sessions);
      }
      if (payload.data.bodyMetrics?.length) {
        await db.bodyMetrics.bulkPut(payload.data.bodyMetrics);
      }
    },
  );
}
