export type EnvironmentType = 'home' | 'gym';

export type ThemeMode = 'dark' | 'light';

export type EquipmentId =
  | 'bodyweight'
  | 'mat'
  | 'resistance_bands'
  | 'dumbbells'
  | 'barbell'
  | 'bench'
  | 'pullup_bar'
  | 'kettlebell'
  | 'cable'
  | 'machine'
  | 'cardio_machine';

export type MuscleGroup =
  | 'chest'
  | 'upper_back'
  | 'lats'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'lower_back'
  | 'full_body';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'knee_dominant'
  | 'hip_dominant'
  | 'isolation_arms'
  | 'isolation_legs'
  | 'core_stability'
  | 'core_flexion'
  | 'mobility'
  | 'cardio';

export type TrackingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'duration'
  | 'cardio';

export type SetType = 'warmup' | 'normal' | 'failure';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Exercise {
  id: string;
  name: string;
  aliases?: string[];
  trackingType: TrackingType;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  movementPattern: MovementPattern;
  requiredEquipment: EquipmentId[];
  difficulty: DifficultyLevel;
  instructions: string[];
  commonMistakes: string[];
  tips: string[];
  breathing: string;
  substituteIds: string[];
  images?: string[];
  youtubeQuery: string;
  isCustom?: boolean;
  createdAt?: string;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps?: string;
  targetDurationSec?: number;
  restSeconds: number;
  supersetGroup?: string | null;
  notes?: string;
}

export interface Routine {
  id: string;
  name: string;
  description?: string;
  environment: EnvironmentType | 'both';
  rotationOrder: number;
  isTemplate?: boolean;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface SetEntry {
  id: string;
  type: SetType;
  weightKg?: number | null;
  reps?: number | null;
  durationSec?: number | null;
  distanceKm?: number | null;
  completed: boolean;
  isPR?: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  exerciseId: string;
  exerciseNameSnapshot: string;
  substitutedFromId?: string | null;
  supersetGroup?: string | null;
  notes?: string;
  sets: SetEntry[];
}

export interface WorkoutSession {
  id: string;
  routineId?: string | null;
  routineName: string;
  environment: EnvironmentType;
  startedAt: string;
  finishedAt?: string | null;
  durationSec: number;
  notes?: string;
  exercises: WorkoutExerciseLog[];
}

export interface BodyMetricEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg?: number | null;
  waistCm?: number | null;
  chestCm?: number | null;
  armCm?: number | null;
  thighCm?: number | null;
  notes?: string;
}

export interface UserSettings {
  id: 'default';
  userName: string;
  theme: ThemeMode;
  activeEnvironment: EnvironmentType;
  weeklyGoalDays: number;
  defaultRestSeconds: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  homeEquipment: EquipmentId[];
  gymEquipment: EquipmentId[];
  schemaVersion: number;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'Cel-gym';
  schemaVersion: number;
  exportedAt: string;
  data: {
    settings: UserSettings[];
    exercises: Exercise[];
    routines: Routine[];
    sessions: WorkoutSession[];
    bodyMetrics: BodyMetricEntry[];
  };
}
