import { isExerciseAvailable } from '../data/exercises.ts';
import type {
  EnvironmentType,
  EquipmentId,
  Exercise,
  MovementPattern,
  MuscleGroup,
  Routine,
  RoutineExercise,
} from '../types/models';

export type SurveySituation = 'gym' | 'home' | 'hybrid';
export type SurveyGoal = 'hypertrophy' | 'strength' | 'fat_loss' | 'health_habit';
export type SurveyExperience = 'beginner' | 'intermediate' | 'advanced';
export type SurveySplitChoice = 'auto' | 'full_body' | 'upper_lower' | 'phul' | 'ppl' | 'ulppl';
export type SurveyFocusArea =
  | 'balanced'
  | 'upper_push'
  | 'back_shoulders'
  | 'legs_glutes'
  | 'core_mobility';

export interface RoutineSurveyInput {
  situation: SurveySituation;
  goal: SurveyGoal;
  daysPerWeek: 2 | 3 | 4 | 5 | 6;
  sessionMinutes: 30 | 45 | 60;
  experience: SurveyExperience;
  preferredSplit: SurveySplitChoice;
  focusArea: SurveyFocusArea;
  includeCardioFinisher: boolean;
}

export interface GeneratedRoutinePlan {
  resolvedSplit: Exclude<SurveySplitChoice, 'auto'>;
  splitTitle: string;
  rationale: string;
  estimatedWeeklySetsNote: string;
  routines: Routine[];
}

interface SlotSpec {
  role: 'compound' | 'secondary' | 'accessory' | 'core' | 'cardio' | 'mobility';
  preferredGymIds: string[];
  preferredHomeIds: string[];
  fallbackPattern: MovementPattern;
  fallbackMuscle: MuscleGroup;
  supersetTag?: string;
}

interface DayBlueprint {
  title: string;
  subtitle: string;
  env: EnvironmentType;
  powerDay?: boolean;
  slots: SlotSpec[];
}

export function resolveRecommendedSplit(
  daysPerWeek: RoutineSurveyInput['daysPerWeek'],
  goal: SurveyGoal,
  preferred: SurveySplitChoice,
): Exclude<SurveySplitChoice, 'auto'> {
  if (preferred !== 'auto') return preferred;
  if (daysPerWeek <= 3) return 'full_body';
  if (daysPerWeek === 4) {
    return goal === 'strength' ? 'phul' : 'upper_lower';
  }
  if (daysPerWeek === 5) return 'ulppl';
  return 'ppl';
}

const SLOTS = {
  horizPushMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['bench-press-barbell', 'dumbbell-bench-press', 'machine-chest-press'],
    preferredHomeIds: ['push-up-standard', 'band-chest-press', 'push-up-incline'],
    fallbackPattern: 'horizontal_push',
    fallbackMuscle: 'chest',
  }),
  horizPushIncline: (): SlotSpec => ({
    role: 'secondary',
    preferredGymIds: ['incline-dumbbell-press', 'incline-bench-press-barbell', 'leverage-incline-chest-press'],
    preferredHomeIds: ['push-up-decline', 'band-chest-press', 'band-chest-crossover'],
    fallbackPattern: 'horizontal_push',
    fallbackMuscle: 'chest',
  }),
  chestIso: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['cable-crossover-high', 'pec-deck-butterfly', 'dumbbell-flyes'],
    preferredHomeIds: ['band-chest-crossover', 'band-chest-fly-floor', 'push-up-wide'],
    fallbackPattern: 'horizontal_push',
    fallbackMuscle: 'chest',
  }),
  vertPushMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['overhead-press-barbell', 'seated-dumbbell-shoulder-press', 'machine-shoulder-press'],
    preferredHomeIds: ['band-shoulder-press', 'pike-push-up', 'push-up-decline'],
    fallbackPattern: 'vertical_push',
    fallbackMuscle: 'shoulders',
  }),
  lateralDelt: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['lateral-raise-dumbbell', 'cable-lateral-raise', 'seated-lateral-raise'],
    preferredHomeIds: ['band-lateral-raise', 'band-upright-row', 'band-front-raise'],
    fallbackPattern: 'vertical_push',
    fallbackMuscle: 'shoulders',
  }),
  horizPullMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['barbell-bent-over-row', 'chest-supported-dumbbell-row', 'seated-cable-row'],
    preferredHomeIds: ['seated-band-row', 'band-one-arm-row', 'inverted-row', 'reverse-snow-angels'],
    fallbackPattern: 'horizontal_pull',
    fallbackMuscle: 'upper_back',
  }),
  horizPullAlt: (): SlotSpec => ({
    role: 'secondary',
    preferredGymIds: ['seated-cable-row', 'one-arm-dumbbell-row', 'machine-iso-row'],
    preferredHomeIds: ['band-one-arm-row', 'seated-band-row', 'band-archer-pull', 'prone-y-t-w-raises'],
    fallbackPattern: 'horizontal_pull',
    fallbackMuscle: 'upper_back',
  }),
  vertPullMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['lat-pulldown-wide', 'pull-ups', 'lat-pulldown-close'],
    preferredHomeIds: ['band-lat-pulldown', 'pull-ups', 'band-straight-arm-pulldown', 'reverse-snow-angels'],
    fallbackPattern: 'vertical_pull',
    fallbackMuscle: 'lats',
  }),
  vertPullClose: (): SlotSpec => ({
    role: 'secondary',
    preferredGymIds: ['lat-pulldown-close', 'chin-ups', 'straight-arm-pulldown'],
    preferredHomeIds: ['band-straight-arm-pulldown', 'band-lat-pulldown', 'band-pull-apart'],
    fallbackPattern: 'vertical_pull',
    fallbackMuscle: 'lats',
  }),
  rearDelt: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['face-pull', 'reverse-machine-flyes', 'reverse-flyes-dumbbell'],
    preferredHomeIds: ['band-face-pull', 'band-pull-apart', 'band-rear-delt-fly', 'prone-y-t-w-raises'],
    fallbackPattern: 'horizontal_pull',
    fallbackMuscle: 'shoulders',
  }),
  bicepsMain: (supersetTag?: string): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['ez-bar-curl', 'dumbbell-bicep-curl', 'cable-bicep-curl'],
    preferredHomeIds: ['band-bicep-curl', 'band-bicep-concentration', 'chin-ups'],
    fallbackPattern: 'isolation_arms',
    fallbackMuscle: 'biceps',
    supersetTag,
  }),
  bicepsHammer: (supersetTag?: string): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['hammer-curl', 'cable-rope-hammer-curl', 'incline-dumbbell-curl'],
    preferredHomeIds: ['band-hammer-curl', 'band-bicep-curl'],
    fallbackPattern: 'isolation_arms',
    fallbackMuscle: 'biceps',
    supersetTag,
  }),
  tricepsMain: (supersetTag?: string): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['triceps-pushdown-rope', 'cable-overhead-triceps-rope', 'ez-bar-skullcrusher'],
    preferredHomeIds: ['band-overhead-triceps', 'band-triceps-pushdown', 'push-up-diamond', 'bench-dips'],
    fallbackPattern: 'isolation_arms',
    fallbackMuscle: 'triceps',
    supersetTag,
  }),
  tricepsOverhead: (supersetTag?: string): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['cable-overhead-triceps-rope', 'dumbbell-overhead-triceps', 'parallel-bar-dips-triceps'],
    preferredHomeIds: ['band-overhead-triceps', 'band-skullcrusher', 'tuck-planche-pushup-prep', 'bench-dips'],
    fallbackPattern: 'isolation_arms',
    fallbackMuscle: 'triceps',
    supersetTag,
  }),
  kneeMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['barbell-back-squat', 'leg-press', 'hack-squat-machine', 'goblet-squat'],
    preferredHomeIds: ['band-squat', 'bulgarian-split-squat-bw', 'bodyweight-squat'],
    fallbackPattern: 'knee_dominant',
    fallbackMuscle: 'quads',
  }),
  kneeSecondary: (): SlotSpec => ({
    role: 'secondary',
    preferredGymIds: ['leg-press', 'bulgarian-split-squat-db', 'dumbbell-lunges', 'goblet-squat'],
    preferredHomeIds: ['bulgarian-split-squat-bw', 'band-split-squat', 'bodyweight-lunges', 'step-up-bodyweight'],
    fallbackPattern: 'knee_dominant',
    fallbackMuscle: 'quads',
  }),
  quadIso: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['leg-extension-machine', 'smith-machine-squat', 'goblet-squat'],
    preferredHomeIds: ['sissy-squat-bw', 'wall-sit', 'band-squat-abduction'],
    fallbackPattern: 'isolation_legs',
    fallbackMuscle: 'quads',
  }),
  hipMain: (): SlotSpec => ({
    role: 'compound',
    preferredGymIds: ['romanian-deadlift-barbell', 'barbell-deadlift', 'dumbbell-rdl'],
    preferredHomeIds: ['band-rdl', 'band-good-morning', 'band-glute-bridge', 'single-leg-glute-bridge'],
    fallbackPattern: 'hip_dominant',
    fallbackMuscle: 'hamstrings',
  }),
  gluteMain: (): SlotSpec => ({
    role: 'secondary',
    preferredGymIds: ['barbell-hip-thrust', 'cable-pull-through', 'dumbbell-reverse-lunge'],
    preferredHomeIds: ['band-glute-bridge', 'single-leg-glute-bridge', 'band-pull-through', 'glute-bridge-floor'],
    fallbackPattern: 'hip_dominant',
    fallbackMuscle: 'glutes',
  }),
  hamIso: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['seated-leg-curl', 'lying-leg-curl', 'standing-leg-curl'],
    preferredHomeIds: ['band-hamstring-curl', 'nordic-hamstring-slide', 'glute-bridge-march'],
    fallbackPattern: 'isolation_legs',
    fallbackMuscle: 'hamstrings',
  }),
  calves: (): SlotSpec => ({
    role: 'accessory',
    preferredGymIds: ['standing-calf-raise-machine', 'seated-calf-raise', 'leg-press-calf-raise'],
    preferredHomeIds: ['band-calf-raise', 'single-leg-calf-raise-bw', 'bodyweight-calf-raise'],
    fallbackPattern: 'isolation_legs',
    fallbackMuscle: 'calves',
  }),
  coreMain: (): SlotSpec => ({
    role: 'core',
    preferredGymIds: ['cable-crunch', 'hanging-leg-raise', 'pallof-press-cable', 'plank'],
    preferredHomeIds: ['plank', 'dead-bug', 'band-pallof-press', 'reverse-crunch'],
    fallbackPattern: 'core_stability',
    fallbackMuscle: 'core',
  }),
  coreAlt: (): SlotSpec => ({
    role: 'core',
    preferredGymIds: ['pallof-press-cable', 'ab-crunch-machine', 'side-plank', 'dead-bug'],
    preferredHomeIds: ['band-pallof-press', 'side-plank', 'bicycle-crunch', 'hollow-body-hold'],
    fallbackPattern: 'core_flexion',
    fallbackMuscle: 'core',
  }),
  mobilityFinisher: (): SlotSpec => ({
    role: 'mobility',
    preferredGymIds: ['worlds-greatest-stretch', 'cat-cow-stretch', 'childs-pose'],
    preferredHomeIds: ['worlds-greatest-stretch', 'cat-cow-stretch', 'childs-pose'],
    fallbackPattern: 'mobility',
    fallbackMuscle: 'lower_back',
  }),
  cardioFinisher: (): SlotSpec => ({
    role: 'cardio',
    preferredGymIds: ['treadmill-incline-walk', 'rowing-machine', 'stationary-bike'],
    preferredHomeIds: ['mountain-climbers', 'jumping-jacks', 'burpees', 'jump-rope'],
    fallbackPattern: 'cardio',
    fallbackMuscle: 'full_body',
  }),
};

function pickExerciseForSlot(
  slot: SlotSpec,
  env: EnvironmentType,
  availableEquipment: EquipmentId[],
  allExercises: Exercise[],
  usedIdsInDay: Set<string>,
  experience: SurveyExperience,
): Exercise | null {
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const preferredIds = env === 'home' ? slot.preferredHomeIds : slot.preferredGymIds;

  // Beginners slightly prefer machines/dumbbells/bodyweight basics over advanced barbell picks
  const orderedIds =
    experience === 'beginner' && env === 'gym' && preferredIds.length >= 2
      ? [preferredIds[1], preferredIds[0], ...preferredIds.slice(2)]
      : preferredIds;

  for (const id of orderedIds) {
    const candidate = byId.get(id);
    if (
      candidate &&
      !usedIdsInDay.has(candidate.id) &&
      isExerciseAvailable(candidate, availableEquipment)
    ) {
      return candidate;
    }
  }

  // Fallback 1: same pattern & primary muscle available in environment
  const fallbackStrict = allExercises.find(
    (ex) =>
      !usedIdsInDay.has(ex.id) &&
      ex.movementPattern === slot.fallbackPattern &&
      ex.primaryMuscles.includes(slot.fallbackMuscle) &&
      isExerciseAvailable(ex, availableEquipment),
  );
  if (fallbackStrict) return fallbackStrict;

  // Fallback 2: same primary muscle available in environment
  const fallbackMuscle = allExercises.find(
    (ex) =>
      !usedIdsInDay.has(ex.id) &&
      ex.primaryMuscles.includes(slot.fallbackMuscle) &&
      isExerciseAvailable(ex, availableEquipment),
  );
  if (fallbackMuscle) return fallbackMuscle;

  return null;
}

function getTargetParameters(
  slot: SlotSpec,
  exercise: Exercise,
  input: RoutineSurveyInput,
  powerDay: boolean,
): Pick<RoutineExercise, 'targetSets' | 'targetReps' | 'targetDurationSec' | 'restSeconds'> {
  const expSetAdjust =
    input.experience === 'beginner' ? -1 : input.experience === 'advanced' ? 1 : 0;

  if (exercise.trackingType === 'cardio') {
    return {
      targetSets: 1,
      targetDurationSec: input.sessionMinutes === 30 ? 480 : 900,
      restSeconds: 60,
    };
  }

  if (exercise.trackingType === 'duration') {
    return {
      targetSets: slot.role === 'mobility' ? 2 : 3,
      targetDurationSec: slot.role === 'mobility' ? 45 : input.experience === 'beginner' ? 35 : 50,
      restSeconds: slot.role === 'mobility' ? 20 : 45,
    };
  }

  const baseSets =
    slot.role === 'compound'
      ? 4
      : slot.role === 'secondary'
        ? 3
        : slot.role === 'accessory'
          ? 3
          : 3;

  const durationCap = input.sessionMinutes === 30 ? 3 : 5;
  const targetSets = Math.max(2, Math.min(durationCap, baseSets + (slot.role === 'compound' ? expSetAdjust : 0)));

  if (input.goal === 'strength' || powerDay) {
    if (slot.role === 'compound') {
      return {
        targetSets,
        targetReps: exercise.trackingType === 'bodyweight_reps' ? '6–10' : '4–6',
        restSeconds: 150,
      };
    }
    return {
      targetSets: Math.min(3, targetSets),
      targetReps: '8–10',
      restSeconds: 90,
    };
  }

  if (input.goal === 'fat_loss') {
    return {
      targetSets: Math.min(3, targetSets),
      targetReps: slot.role === 'compound' ? '10–12' : '12–15',
      restSeconds: slot.role === 'compound' ? 75 : 60,
    };
  }

  if (input.goal === 'health_habit') {
    return {
      targetSets: Math.min(3, targetSets),
      targetReps: '10–12',
      restSeconds: slot.role === 'compound' ? 90 : 60,
    };
  }

  // Hypertrophy default
  return {
    targetSets,
    targetReps:
      slot.role === 'compound'
        ? exercise.trackingType === 'bodyweight_reps'
          ? '8–14'
          : '6–10'
        : slot.role === 'secondary'
          ? '8–12'
          : '12–15',
    restSeconds: slot.role === 'compound' ? 120 : slot.role === 'secondary' ? 90 : 60,
  };
}

function buildBlueprints(
  split: Exclude<SurveySplitChoice, 'auto'>,
  input: RoutineSurveyInput,
): DayBlueprint[] {
  const envForDay = (dayIdx: number, totalDays: number): EnvironmentType => {
    if (input.situation === 'home') return 'home';
    if (input.situation === 'gym') return 'gym';
    // Hybrid: heavier first half in gym, second half / extra days at home
    const gymDays = Math.ceil(totalDays / 2);
    return dayIdx < gymDays ? 'gym' : 'home';
  };

  if (split === 'full_body') {
    const count = Math.min(3, Math.max(2, input.daysPerWeek));
    const templates: DayBlueprint[] = [
      {
        title: 'Full Body A',
        subtitle: 'Empuje horizontal, tirón horizontal, sentadilla y core',
        env: envForDay(0, count),
        slots: [
          SLOTS.kneeMain(),
          SLOTS.horizPushMain(),
          SLOTS.horizPullMain(),
          SLOTS.hipMain(),
          SLOTS.lateralDelt(),
          SLOTS.bicepsMain('A'),
          SLOTS.coreMain(),
        ],
      },
      {
        title: 'Full Body B',
        subtitle: 'Bisagra de cadera, empuje vertical, tracción vertical y brazos',
        env: envForDay(1, count),
        slots: [
          SLOTS.hipMain(),
          SLOTS.vertPushMain(),
          SLOTS.vertPullMain(),
          SLOTS.kneeSecondary(),
          SLOTS.rearDelt(),
          SLOTS.tricepsMain('A'),
          SLOTS.coreAlt(),
        ],
      },
      {
        title: 'Full Body C',
        subtitle: 'Enfoque hipertrofia global, unilateral y espalda alta',
        env: envForDay(2, count),
        slots: [
          SLOTS.kneeSecondary(),
          SLOTS.horizPushIncline(),
          SLOTS.horizPullAlt(),
          SLOTS.gluteMain(),
          SLOTS.bicepsHammer('A'),
          SLOTS.tricepsOverhead('A'),
          SLOTS.calves(),
        ],
      },
    ];
    return templates.slice(0, count);
  }

  if (split === 'upper_lower' || split === 'phul') {
    const isPhul = split === 'phul';
    return [
      {
        title: isPhul ? 'Torso Fuerza (PHUL)' : 'Torso A · Empuje y Tirón',
        subtitle: isPhul ? 'Compuestos pesados a bajas repeticiones' : 'Pecho, espalda, hombro lateral y brazos',
        env: envForDay(0, 4),
        powerDay: isPhul,
        slots: [
          SLOTS.horizPushMain(),
          SLOTS.horizPullMain(),
          SLOTS.vertPushMain(),
          SLOTS.vertPullMain(),
          SLOTS.lateralDelt(),
          SLOTS.bicepsMain('A'),
          SLOTS.tricepsMain('A'),
        ],
      },
      {
        title: isPhul ? 'Pierna Fuerza (PHUL)' : 'Pierna A · Cuádriceps y Core',
        subtitle: isPhul ? 'Fuerza en tren inferior y cadena posterior' : 'Dominante de rodilla + isquios y abdomen',
        env: envForDay(1, 4),
        powerDay: isPhul,
        slots: [
          SLOTS.kneeMain(),
          SLOTS.hipMain(),
          SLOTS.kneeSecondary(),
          SLOTS.hamIso(),
          SLOTS.calves(),
          SLOTS.coreMain(),
        ],
      },
      {
        title: isPhul ? 'Torso Hipertrofia (PHUL)' : 'Torso B · Hombro y Espalda',
        subtitle: isPhul ? 'Volumen moderado-alto y superseries de brazo' : 'Inclinado, tracción vertical, hombro posterior y brazos',
        env: envForDay(2, 4),
        slots: [
          SLOTS.horizPushIncline(),
          SLOTS.vertPullClose(),
          SLOTS.chestIso(),
          SLOTS.horizPullAlt(),
          SLOTS.rearDelt(),
          SLOTS.bicepsHammer('A'),
          SLOTS.tricepsOverhead('A'),
        ],
      },
      {
        title: isPhul ? 'Pierna Hipertrofia (PHUL)' : 'Pierna B · Glúteo e Isquios',
        subtitle: isPhul ? 'Unilateral, aislamiento y bombeo controlado' : 'Bisagra de cadera, glúteo y core',
        env: envForDay(3, 4),
        slots: [
          SLOTS.hipMain(),
          SLOTS.gluteMain(),
          SLOTS.kneeSecondary(),
          SLOTS.quadIso(),
          SLOTS.hamIso(),
          SLOTS.coreAlt(),
        ],
      },
    ];
  }

  if (split === 'ulppl') {
    return [
      {
        title: 'Día 1 · Torso (Fuerza)',
        subtitle: 'Compuestos de pecho, espalda y hombro',
        env: envForDay(0, 5),
        powerDay: true,
        slots: [
          SLOTS.horizPushMain(),
          SLOTS.horizPullMain(),
          SLOTS.vertPushMain(),
          SLOTS.vertPullMain(),
          SLOTS.bicepsMain('A'),
          SLOTS.tricepsMain('A'),
        ],
      },
      {
        title: 'Día 2 · Pierna (Cuádriceps)',
        subtitle: 'Sentadilla, prensa/unilateral, gemelo y core',
        env: envForDay(1, 5),
        powerDay: true,
        slots: [
          SLOTS.kneeMain(),
          SLOTS.hipMain(),
          SLOTS.quadIso(),
          SLOTS.hamIso(),
          SLOTS.calves(),
          SLOTS.coreMain(),
        ],
      },
      {
        title: 'Día 3 · Empuje (Push)',
        subtitle: 'Pecho, deltoides lateral y tríceps',
        env: envForDay(2, 5),
        slots: [
          SLOTS.horizPushIncline(),
          SLOTS.vertPushMain(),
          SLOTS.chestIso(),
          SLOTS.lateralDelt(),
          SLOTS.tricepsOverhead(),
          SLOTS.tricepsMain(),
        ],
      },
      {
        title: 'Día 4 · Tirón (Pull)',
        subtitle: 'Dorsal, espalda media, deltoides posterior y bíceps',
        env: envForDay(3, 5),
        slots: [
          SLOTS.vertPullMain(),
          SLOTS.horizPullAlt(),
          SLOTS.vertPullClose(),
          SLOTS.rearDelt(),
          SLOTS.bicepsMain(),
          SLOTS.bicepsHammer(),
        ],
      },
      {
        title: 'Día 5 · Pierna (Posterior y Glúteo)',
        subtitle: 'Isquiotibiales, glúteo, unilateral y core',
        env: envForDay(4, 5),
        slots: [
          SLOTS.hipMain(),
          SLOTS.gluteMain(),
          SLOTS.kneeSecondary(),
          SLOTS.hamIso(),
          SLOTS.calves(),
          SLOTS.coreAlt(),
        ],
      },
    ];
  }

  // PPL (3 or 6 days)
  const sixDays = input.daysPerWeek >= 6;
  const pplDays: DayBlueprint[] = [
    {
      title: sixDays ? 'Empuje A (Push)' : 'Empuje (Push)',
      subtitle: 'Pecho, hombro y tríceps',
      env: envForDay(0, sixDays ? 6 : 3),
      slots: [
        SLOTS.horizPushMain(),
        SLOTS.vertPushMain(),
        SLOTS.chestIso(),
        SLOTS.lateralDelt(),
        SLOTS.tricepsOverhead(),
        SLOTS.tricepsMain(),
      ],
    },
    {
      title: sixDays ? 'Tirón A (Pull)' : 'Tirón (Pull)',
      subtitle: 'Espalda, deltoides posterior y bíceps',
      env: envForDay(1, sixDays ? 6 : 3),
      slots: [
        SLOTS.vertPullMain(),
        SLOTS.horizPullMain(),
        SLOTS.vertPullClose(),
        SLOTS.rearDelt(),
        SLOTS.bicepsMain(),
        SLOTS.bicepsHammer(),
      ],
    },
    {
      title: sixDays ? 'Pierna A (Legs)' : 'Pierna (Legs)',
      subtitle: 'Cuádriceps, isquios, glúteo, gemelo y core',
      env: envForDay(2, sixDays ? 6 : 3),
      slots: [
        SLOTS.kneeMain(),
        SLOTS.hipMain(),
        SLOTS.kneeSecondary(),
        SLOTS.hamIso(),
        SLOTS.calves(),
        SLOTS.coreMain(),
      ],
    },
  ];

  if (sixDays) {
    pplDays.push(
      {
        title: 'Empuje B (Push)',
        subtitle: 'Pecho inclinado, hombro lateral y tríceps',
        env: envForDay(3, 6),
        slots: [
          SLOTS.horizPushIncline(),
          SLOTS.horizPushMain(),
          SLOTS.lateralDelt(),
          SLOTS.chestIso(),
          SLOTS.tricepsMain(),
          SLOTS.tricepsOverhead(),
        ],
      },
      {
        title: 'Tirón B (Pull)',
        subtitle: 'Remo pesado, dorsal, espalda alta y bíceps',
        env: envForDay(4, 6),
        slots: [
          SLOTS.horizPullAlt(),
          SLOTS.vertPullClose(),
          SLOTS.horizPullMain(),
          SLOTS.rearDelt(),
          SLOTS.bicepsHammer(),
          SLOTS.bicepsMain(),
        ],
      },
      {
        title: 'Pierna B (Legs)',
        subtitle: 'Cadena posterior, glúteo, cuádriceps y core',
        env: envForDay(5, 6),
        slots: [
          SLOTS.hipMain(),
          SLOTS.gluteMain(),
          SLOTS.kneeSecondary(),
          SLOTS.quadIso(),
          SLOTS.calves(),
          SLOTS.coreAlt(),
        ],
      },
    );
  }

  return pplDays;
}

function getExtraFocusSlot(focus: SurveyFocusArea, dayTitle: string): SlotSpec | null {
  const lower = dayTitle.toLowerCase();
  const isLegDay = lower.includes('pierna') || lower.includes('legs');
  const isPullDay = lower.includes('tirón') || lower.includes('pull');
  const isPushDay = lower.includes('empuje') || lower.includes('push');

  if (focus === 'upper_push' && !isLegDay && !isPullDay) return SLOTS.chestIso();
  if (focus === 'back_shoulders' && !isLegDay && !isPushDay) return SLOTS.rearDelt();
  if (focus === 'legs_glutes' && (isLegDay || lower.includes('full body'))) return SLOTS.gluteMain();
  if (focus === 'core_mobility') return SLOTS.mobilityFinisher();
  return null;
}

const SPLIT_META: Record<
  Exclude<SurveySplitChoice, 'auto'>,
  { title: string; rationale: string }
> = {
  full_body: {
    title: 'Full Body (Cuerpo completo)',
    rationale:
      'Entrena cada grupo muscular 2–3 veces por semana con máxima flexibilidad horaria y alta eficiencia por sesión.',
  },
  upper_lower: {
    title: 'Torso / Pierna (Upper / Lower)',
    rationale:
      'El estándar más equilibrado para 4 días: frecuencia 2 por músculo, excelente recuperación y volumen óptimo sin fatiga excesiva.',
  },
  phul: {
    title: 'PHUL (Fuerza + Hipertrofia · 4 días)',
    rationale:
      'Combina 2 días pesados orientados a fuerza (4–6 reps) con 2 días de hipertrofia (8–15 reps) para progresar en cargas y masa muscular.',
  },
  ulppl: {
    title: 'ULPPL (Torso · Pierna · Empuje · Tirón · Pierna)',
    rationale:
      'Split moderno de 5 días muy popular: frecuencia 2 completa repartiendo mejor el volumen y evitando sesiones interminables.',
  },
  ppl: {
    title: 'Push / Pull / Legs (Empuje · Tirón · Pierna)',
    rationale:
      'Agrupa músculos por patrones de movimiento (Empuje, Tirón, Pierna) permitiendo máxima concentración por grupo muscular.',
  },
};

export function generatePlanFromSurvey(
  input: RoutineSurveyInput,
  allExercises: Exercise[],
  homeEquipment: EquipmentId[],
  gymEquipment: EquipmentId[],
): GeneratedRoutinePlan {
  const resolvedSplit = resolveRecommendedSplit(
    input.daysPerWeek,
    input.goal,
    input.preferredSplit,
  );
  const blueprints = buildBlueprints(resolvedSplit, input);
  const maxSlots =
    input.sessionMinutes === 30 ? 4 : input.sessionMinutes === 45 ? 6 : 7;

  const now = new Date().toISOString();
  const stamp = Date.now();

  const routines: Routine[] = blueprints.map((bp, dayIdx) => {
    const equip = bp.env === 'home' ? homeEquipment : gymEquipment;
    const usedIds = new Set<string>();

    const candidateSlots = bp.slots.slice(0, maxSlots);
    const focusExtra =
      input.sessionMinutes >= 45 ? getExtraFocusSlot(input.focusArea, bp.title) : null;
    if (focusExtra && candidateSlots.length < maxSlots + 1) {
      candidateSlots.push(focusExtra);
    }
    if (input.includeCardioFinisher) {
      candidateSlots.push(SLOTS.cardioFinisher());
    }

    const routineExercises: RoutineExercise[] = [];

    candidateSlots.forEach((slot, sIdx) => {
      const picked = pickExerciseForSlot(
        slot,
        bp.env,
        equip,
        allExercises,
        usedIds,
        input.experience,
      );
      if (!picked) return;
      usedIds.add(picked.id);
      const params = getTargetParameters(slot, picked, input, Boolean(bp.powerDay));
      routineExercises.push({
        id: `wiz-${stamp}-${dayIdx}-${sIdx}`,
        exerciseId: picked.id,
        ...params,
        supersetGroup:
          slot.supersetTag && (input.sessionMinutes === 30 || input.goal === 'fat_loss' || slot.role === 'accessory')
            ? slot.supersetTag
            : null,
      });
    });

    const envTag = bp.env === 'home' ? 'Casa' : 'Gym';
    return {
      id: `plan-${stamp}-${dayIdx + 1}`,
      name: `${bp.title} (${envTag})`,
      description: bp.subtitle,
      environment: bp.env,
      rotationOrder: dayIdx + 1,
      isTemplate: false,
      exercises: routineExercises,
      createdAt: now,
      updatedAt: now,
    };
  });

  const avgSetsPerRoutine = Math.round(
    routines.reduce(
      (acc, r) => acc + r.exercises.reduce((s, e) => s + e.targetSets, 0),
      0,
    ) / Math.max(1, routines.length),
  );

  return {
    resolvedSplit,
    splitTitle: SPLIT_META[resolvedSplit].title,
    rationale: SPLIT_META[resolvedSplit].rationale,
    estimatedWeeklySetsNote: `${routines.length} rutinas · ~${avgSetsPerRoutine} series/sesión · ~${input.sessionMinutes} min`,
    routines,
  };
}
