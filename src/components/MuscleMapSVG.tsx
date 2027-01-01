import { useMemo } from 'react';
import Body, { type ExtendedBodyPart, type Slug } from 'react-muscle-highlighter';
import type { EnvironmentType, MuscleGroup } from '../types/models';

export type BodyFigureGender = 'male' | 'female';
export type MuscleMapMode = 'exercise' | 'filter' | 'heatmap' | 'recency' | 'unworked';

interface MuscleMapSVGProps {
  mode?: MuscleMapMode;
  primaryMuscles?: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  selectedMuscle?: MuscleGroup | null;
  muscleIntensity?: Partial<Record<MuscleGroup, number>>;
  muscleRecencyDays?: Partial<Record<MuscleGroup, number>>;
  accentEnvironment?: EnvironmentType;
  gender?: BodyFigureGender;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
  compact?: boolean;
  hideLegend?: boolean;
}

export const TRACKABLE_MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'lats',
  'upper_back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
];

const STRUCTURAL_SLUGS: Slug[] = [
  'head',
  'hair',
  'neck',
  'hands',
  'knees',
  'ankles',
  'feet',
];

const SLUG_TO_MUSCLES: Partial<Record<Slug, MuscleGroup[]>> = {
  chest: ['chest'],
  trapezius: ['upper_back'],
  'upper-back': ['lats', 'upper_back'],
  'lower-back': ['lower_back'],
  deltoids: ['shoulders'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  forearm: ['forearms'],
  abs: ['core'],
  obliques: ['core'],
  gluteal: ['glutes'],
  quadriceps: ['quads'],
  adductors: ['quads'],
  hamstring: ['hamstrings'],
  calves: ['calves'],
  tibialis: ['calves'],
};

const SLUG_PRIMARY_CLICK_MUSCLE: Partial<Record<Slug, MuscleGroup>> = {
  chest: 'chest',
  trapezius: 'upper_back',
  'upper-back': 'lats',
  'lower-back': 'lower_back',
  deltoids: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearm: 'forearms',
  abs: 'core',
  obliques: 'core',
  gluteal: 'glutes',
  quadriceps: 'quads',
  adductors: 'quads',
  hamstring: 'hamstrings',
  calves: 'calves',
  tibialis: 'calves',
};

const MUSCLE_SLUGS = Object.keys(SLUG_TO_MUSCLES) as Slug[];

const RECENCY_FRESH_COLOR = '#f4a261'; // Hoy o ayer (naranja cálido)
const RECENCY_WEEK_COLOR = '#7dd3fc'; // Hace 2 a 6 días (azul celeste)
const UNWORKED_ALERT_COLOR = '#f4a261'; // Sin trabajar en 7 días

/**
 * Segmented anatomical full-body vector map (Front + Back, Male / Female)
 * inspired by Tu Entrenamiento de Escalada.
 */
export function MuscleMapSVG({
  mode = 'exercise',
  primaryMuscles = [],
  secondaryMuscles = [],
  selectedMuscle = null,
  muscleIntensity = {},
  muscleRecencyDays = {},
  accentEnvironment = 'gym',
  gender = 'male',
  onSelectMuscle,
  compact = false,
  hideLegend = false,
}: MuscleMapSVGProps) {
  const isHome = accentEnvironment === 'home';
  const primaryAccent = isHome ? '#10b981' : '#f43f5e';
  const secondaryAccent = isHome ? '#38bdf8' : '#fb923c';

  const isFullBody =
    primaryMuscles.includes('full_body') || secondaryMuscles.includes('full_body');

  const bodyData = useMemo<ExtendedBodyPart[]>(() => {
    const parts: ExtendedBodyPart[] = STRUCTURAL_SLUGS.map((slug) => ({
      slug,
      color: 'var(--muscle-struct)',
    }));

    for (const slug of MUSCLE_SLUGS) {
      const mapped = SLUG_TO_MUSCLES[slug] ?? [];
      let color = 'var(--muscle-unworked)';

      if (mode === 'filter') {
        if (selectedMuscle && mapped.includes(selectedMuscle)) {
          color = primaryAccent;
        }
      } else if (mode === 'heatmap') {
        const sets = Math.max(0, ...mapped.map((m) => muscleIntensity[m] ?? 0));
        if (sets > 0) {
          if (isHome) {
            if (sets < 4) color = '#6ee7b7';
            else if (sets < 9) color = '#34d399';
            else if (sets < 15) color = '#10b981';
            else color = '#f59e0b';
          } else {
            if (sets < 4) color = '#fda4af';
            else if (sets < 9) color = '#fb7185';
            else if (sets < 15) color = '#f43f5e';
            else color = '#f59e0b';
          }
        }
      } else if (mode === 'recency') {
        const daysList = mapped
          .map((m) => muscleRecencyDays[m])
          .filter((d): d is number => d !== undefined);
        if (daysList.length > 0) {
          const minDays = Math.min(...daysList);
          color = minDays <= 1 ? RECENCY_FRESH_COLOR : RECENCY_WEEK_COLOR;
        }
      } else if (mode === 'unworked') {
        const sets = Math.max(0, ...mapped.map((m) => muscleIntensity[m] ?? 0));
        color = sets <= 0 ? UNWORKED_ALERT_COLOR : 'var(--muscle-dim)';
      } else {
        // exercise mode
        if (mapped.some((m) => primaryMuscles.includes(m))) {
          color = primaryAccent;
        } else if (mapped.some((m) => secondaryMuscles.includes(m))) {
          color = secondaryAccent;
        } else if (isFullBody) {
          color = primaryAccent;
        }
      }

      // Highlight actively tapped muscle in Progress views
      const isSelectedInspect =
        selectedMuscle != null &&
        mode !== 'filter' &&
        mode !== 'exercise' &&
        mapped.includes(selectedMuscle);

      parts.push({
        slug,
        color,
        styles: isSelectedInspect
          ? {
              fill: color,
              stroke: '#ffffff',
              strokeWidth: 4,
            }
          : undefined,
      });
    }

    return parts;
  }, [
    mode,
    selectedMuscle,
    muscleIntensity,
    muscleRecencyDays,
    primaryMuscles,
    secondaryMuscles,
    isFullBody,
    isHome,
    primaryAccent,
    secondaryAccent,
  ]);

  const handlePress = (part: ExtendedBodyPart) => {
    if (!onSelectMuscle || !part.slug) return;
    const muscle = SLUG_PRIMARY_CLICK_MUSCLE[part.slug];
    if (muscle) {
      onSelectMuscle(muscle);
    }
  };

  const figureMaxWidth = compact ? 'max-w-[110px]' : 'max-w-[148px]';
  const stageClass = isHome ? 'cel-anatomy-stage-home' : 'cel-anatomy-stage-gym';

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className={`cel-anatomy-map ${onSelectMuscle ? 'is-interactive' : ''} ${stageClass} grid w-full grid-cols-2 items-end justify-items-center gap-2 rounded-2xl px-2 py-2 ${
          compact ? 'max-w-[260px]' : 'max-w-[340px]'
        }`}
      >
        {/* Front (Anterior) */}
        <div className={`flex w-full flex-col items-center ${figureMaxWidth}`}>
          <span className="mb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
            Frontal
          </span>
          <Body
            data={bodyData}
            gender={gender}
            side="front"
            scale={1}
            border="none"
            defaultFill="var(--muscle-unworked)"
            onBodyPartPress={onSelectMuscle ? handlePress : undefined}
          />
        </div>

        {/* Back (Posterior) */}
        <div className={`flex w-full flex-col items-center ${figureMaxWidth}`}>
          <span className="mb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
            Posterior
          </span>
          <Body
            data={bodyData}
            gender={gender}
            side="back"
            scale={1}
            border="none"
            defaultFill="var(--muscle-unworked)"
            onBodyPartPress={onSelectMuscle ? handlePress : undefined}
          />
        </div>
      </div>

      {/* Contextual Legend */}
      {!hideLegend && mode === 'exercise' && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: primaryAccent }}
            />
            Primario
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: secondaryAccent }}
            />
            Secundario
          </span>
        </div>
      )}

      {!hideLegend && mode === 'heatmap' && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--muscle-unworked)' }}
            />{' '}
            0
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: isHome ? '#6ee7b7' : '#fda4af' }}
            />{' '}
            1–3
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: isHome ? '#34d399' : '#fb7185' }}
            />{' '}
            4–8
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: isHome ? '#10b981' : '#f43f5e' }}
            />{' '}
            9–14
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> 15+ s
          </span>
        </div>
      )}

      {!hideLegend && mode === 'recency' && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: RECENCY_FRESH_COLOR }}
            />
            Hoy o ayer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: RECENCY_WEEK_COLOR }}
            />
            Hace 2 a 6 días
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--muscle-unworked)' }}
            />
            Sin entrenar
          </span>
        </div>
      )}

      {!hideLegend && mode === 'unworked' && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: UNWORKED_ALERT_COLOR }}
            />
            Sin trabajar (7 días)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--muscle-dim)' }}
            />
            Ya trabajado
          </span>
        </div>
      )}
    </div>
  );
}
