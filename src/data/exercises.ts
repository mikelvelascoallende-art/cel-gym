import rawCatalog from './exercisesCatalog.json' with { type: 'json' };
import { MUSCLE_LABELS } from './equipment.ts';
import type { EquipmentId, Exercise, MovementPattern, MuscleGroup } from '../types/models';

export const BUILTIN_EXERCISES: Exercise[] = rawCatalog as Exercise[];

export const MOVEMENT_PATTERN_LABELS: Record<MovementPattern, string> = {
  horizontal_push: 'Empuje horizontal',
  vertical_push: 'Empuje vertical',
  horizontal_pull: 'Tirón horizontal',
  vertical_pull: 'Tirón vertical',
  knee_dominant: 'Dominante de rodilla',
  hip_dominant: 'Dominante de cadera',
  isolation_arms: 'Aislamiento brazos',
  isolation_legs: 'Aislamiento piernas',
  core_stability: 'Estabilidad core',
  core_flexion: 'Flexión / rotación core',
  mobility: 'Movilidad / estiramiento',
  cardio: 'Cardio / acondicionamiento',
};

export const TRACKING_TYPE_LABELS: Record<Exercise['trackingType'], string> = {
  weight_reps: 'Peso × Reps',
  bodyweight_reps: 'Peso corporal × Reps',
  duration: 'Tiempo (seg)',
  cardio: 'Cardio (min / km)',
};

export const DIFFICULTY_LABELS: Record<Exercise['difficulty'], string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};

export function mergeExercises(customExercises: Exercise[]): Exercise[] {
  const map = new Map<string, Exercise>();
  for (const ex of BUILTIN_EXERCISES) {
    map.set(ex.id, ex);
  }
  for (const custom of customExercises) {
    map.set(custom.id, { ...custom, isCustom: true });
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function isExerciseAvailable(
  exercise: Exercise,
  availableEquipment: EquipmentId[],
): boolean {
  const availableSet = new Set<EquipmentId>(availableEquipment);
  // bodyweight is always implicitly available
  availableSet.add('bodyweight');
  return exercise.requiredEquipment.every((eq) => availableSet.has(eq));
}

export function matchesExerciseQuery(exercise: Exercise, rawQuery: string): boolean {
  const q = normalizeText(rawQuery);
  if (!q) return true;
  if (normalizeText(exercise.name).includes(q)) return true;
  if (exercise.aliases?.some((a) => normalizeText(a).includes(q))) return true;
  if (
    exercise.primaryMuscles.some((m) => normalizeText(MUSCLE_LABELS[m]).includes(q)) ||
    exercise.secondaryMuscles.some((m) => normalizeText(MUSCLE_LABELS[m]).includes(q))
  ) {
    return true;
  }
  return false;
}

export interface SubstituteSuggestion {
  exercise: Exercise;
  score: number;
  reason: string;
  availableInCurrentEnv: boolean;
}

export function findExerciseSubstitutes(
  target: Exercise,
  allExercises: Exercise[],
  availableEquipment: EquipmentId[],
  limit = 8,
): SubstituteSuggestion[] {
  const curatedSet = new Set(target.substituteIds);
  const results: SubstituteSuggestion[] = [];

  for (const candidate of allExercises) {
    if (candidate.id === target.id) continue;

    const sharedPrimary = candidate.primaryMuscles.filter((m) =>
      target.primaryMuscles.includes(m),
    );
    const sharedSecondary = candidate.secondaryMuscles.filter((m) =>
      target.primaryMuscles.includes(m),
    );

    if (sharedPrimary.length === 0 && !curatedSet.has(candidate.id)) continue;

    const available = isExerciseAvailable(candidate, availableEquipment);
    const samePattern = candidate.movementPattern === target.movementPattern;

    let score = 0;
    if (available) score += 100;
    if (curatedSet.has(candidate.id)) score += 45;
    score += sharedPrimary.length * 30;
    score += sharedSecondary.length * 10;
    if (samePattern) score += 28;
    if (candidate.images && candidate.images.length > 0) score += 4;

    let reason = 'Mismo músculo objetivo';
    if (curatedSet.has(candidate.id) && samePattern) {
      reason = 'Equivalente directo recomendado';
    } else if (samePattern) {
      reason = `Mismo patrón (${MOVEMENT_PATTERN_LABELS[candidate.movementPattern]})`;
    } else if (sharedPrimary.length > 0) {
      reason = `Trabaja ${sharedPrimary.map((m) => MUSCLE_LABELS[m]).join(', ')}`;
    }

    results.push({
      exercise: candidate,
      score,
      reason,
      availableInCurrentEnv: available,
    });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function getMuscleList(): MuscleGroup[] {
  return [
    'chest',
    'lats',
    'upper_back',
    'shoulders',
    'biceps',
    'triceps',
    'forearms',
    'core',
    'quads',
    'hamstrings',
    'glutes',
    'calves',
    'lower_back',
    'full_body',
  ];
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
