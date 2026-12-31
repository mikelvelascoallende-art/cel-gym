import type { MuscleGroup } from '../types/models';
import { MUSCLE_LABELS } from '../data/equipment';

interface MuscleMapSVGProps {
  mode?: 'exercise' | 'filter' | 'heatmap';
  primaryMuscles?: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  selectedMuscle?: MuscleGroup | null;
  muscleIntensity?: Partial<Record<MuscleGroup, number>>;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
  compact?: boolean;
}

export function MuscleMapSVG({
  mode = 'exercise',
  primaryMuscles = [],
  secondaryMuscles = [],
  selectedMuscle = null,
  muscleIntensity = {},
  onSelectMuscle,
  compact = false,
}: MuscleMapSVGProps) {
  const isFullBody =
    primaryMuscles.includes('full_body') || secondaryMuscles.includes('full_body');

  const getFill = (muscle: MuscleGroup): string => {
    if (mode === 'filter') {
      if (selectedMuscle === muscle) return '#10b981';
      return 'currentColor';
    }

    if (mode === 'heatmap') {
      const sets = muscleIntensity[muscle] ?? 0;
      if (sets <= 0) return 'currentColor';
      if (sets < 4) return '#0ea5e9';
      if (sets < 9) return '#34d399';
      if (sets < 15) return '#10b981';
      return '#f59e0b';
    }

    if (primaryMuscles.includes(muscle)) return '#10b981';
    if (secondaryMuscles.includes(muscle)) return '#38bdf8';
    if (isFullBody) return '#10b981';
    return 'currentColor';
  };

  const getOpacity = (muscle: MuscleGroup): number => {
    if (mode === 'filter') {
      return selectedMuscle === muscle ? 0.95 : 0.18;
    }
    if (mode === 'heatmap') {
      const sets = muscleIntensity[muscle] ?? 0;
      return sets > 0 ? 0.92 : 0.15;
    }
    if (primaryMuscles.includes(muscle)) return 0.95;
    if (secondaryMuscles.includes(muscle)) return 0.72;
    if (isFullBody) return 0.65;
    return 0.16;
  };

  const interactiveProps = (muscle: MuscleGroup) => ({
    onClick: onSelectMuscle ? () => onSelectMuscle(muscle) : undefined,
    className: onSelectMuscle
      ? 'cursor-pointer transition-opacity duration-150 hover:opacity-100'
      : 'transition-all duration-200',
    'data-muscle': muscle,
    fill: getFill(muscle),
    fillOpacity: getOpacity(muscle),
    stroke: '#0f172a',
    strokeWidth: 1.2,
  });

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 420 265"
        role="img"
        aria-label="Mapa muscular frontal y posterior"
        className={`w-full text-slate-400 dark:text-slate-600 ${
          compact ? 'max-w-[270px]' : 'max-w-[360px]'
        }`}
      >
        {/* ================= FRONT VIEW (left) ================= */}
        <g transform="translate(10, 6)">
          <text
            x="95"
            y="12"
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-semibold tracking-wider uppercase dark:fill-slate-500"
          >
            Frontal
          </text>

          {/* Head & Neck silhouette */}
          <ellipse cx="95" cy="34" rx="13" ry="16" fill="currentColor" fillOpacity="0.22" />
          <rect x="88" y="48" width="14" height="10" rx="4" fill="currentColor" fillOpacity="0.22" />
          {/* Pelvis / joints silhouette */}
          <path
            d="M73 130 Q95 142 117 130 L114 146 Q95 154 76 146 Z"
            fill="currentColor"
            fillOpacity="0.16"
          />

          {/* Shoulders (Front Delts) */}
          <g {...interactiveProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
            <path d="M58 63 Q64 55 75 58 L71 78 Q58 80 55 71 Z" />
            <path d="M132 63 Q126 55 115 58 L119 78 Q132 80 135 71 Z" />
          </g>

          {/* Chest */}
          <g {...interactiveProps('chest')}>
            <title>{MUSCLE_LABELS.chest}</title>
            <path d="M74 61 Q84 58 94 62 L94 86 Q77 88 71 78 Z" />
            <path d="M116 61 Q106 58 96 62 L96 86 Q113 88 119 78 Z" />
          </g>

          {/* Biceps */}
          <g {...interactiveProps('biceps')}>
            <title>{MUSCLE_LABELS.biceps}</title>
            <path d="M56 79 Q64 78 69 83 L65 110 Q56 110 53 102 Z" />
            <path d="M134 79 Q126 78 121 83 L125 110 Q134 110 137 102 Z" />
          </g>

          {/* Forearms */}
          <g {...interactiveProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
            <path d="M53 111 L64 111 L58 142 L48 140 Z" />
            <path d="M137 111 L126 111 L132 142 L142 140 Z" />
          </g>

          {/* Core / Abs & Obliques */}
          <g {...interactiveProps('core')}>
            <title>{MUSCLE_LABELS.core}</title>
            <rect x="83" y="88" width="11" height="12" rx="3" />
            <rect x="96" y="88" width="11" height="12" rx="3" />
            <rect x="83" y="102" width="11" height="12" rx="3" />
            <rect x="96" y="102" width="11" height="12" rx="3" />
            <rect x="84" y="116" width="10" height="15" rx="3" />
            <rect x="96" y="116" width="10" height="15" rx="3" />
            {/* Obliques */}
            <path d="M72 86 L81 89 L81 128 L74 124 Z" />
            <path d="M118 86 L109 89 L109 128 L116 124 Z" />
          </g>

          {/* Quads */}
          <g {...interactiveProps('quads')}>
            <title>{MUSCLE_LABELS.quads}</title>
            <path d="M73 142 L93 147 L90 200 Q80 204 71 196 Z" />
            <path d="M117 142 L97 147 L100 200 Q110 204 119 196 Z" />
          </g>

          {/* Calves (front/shin silhouette) */}
          <g {...interactiveProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
            <path d="M73 205 L88 205 L85 247 L76 247 Z" />
            <path d="M117 205 L102 205 L105 247 L114 247 Z" />
          </g>
        </g>

        {/* Divider */}
        <line
          x1="210"
          y1="26"
          x2="210"
          y2="250"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeDasharray="3 4"
        />

        {/* ================= BACK VIEW (right) ================= */}
        <g transform="translate(220, 6)">
          <text
            x="95"
            y="12"
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-semibold tracking-wider uppercase dark:fill-slate-500"
          >
            Posterior
          </text>

          {/* Head & Neck */}
          <ellipse cx="95" cy="34" rx="13" ry="16" fill="currentColor" fillOpacity="0.22" />
          <rect x="88" y="48" width="14" height="10" rx="4" fill="currentColor" fillOpacity="0.22" />

          {/* Upper Back & Traps */}
          <g {...interactiveProps('upper_back')}>
            <title>{MUSCLE_LABELS.upper_back}</title>
            <path d="M84 53 L106 53 L121 66 L112 86 L95 96 L78 86 L69 66 Z" />
          </g>

          {/* Rear Shoulders */}
          <g {...interactiveProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
            <path d="M57 65 Q62 56 71 60 L69 80 Q57 80 55 72 Z" />
            <path d="M133 65 Q128 56 119 60 L121 80 Q133 80 135 72 Z" />
          </g>

          {/* Lats */}
          <g {...interactiveProps('lats')}>
            <title>{MUSCLE_LABELS.lats}</title>
            <path d="M70 81 L83 89 L86 115 L75 113 Q69 98 70 81 Z" />
            <path d="M120 81 L107 89 L104 115 L115 113 Q121 98 120 81 Z" />
          </g>

          {/* Lower Back */}
          <g {...interactiveProps('lower_back')}>
            <title>{MUSCLE_LABELS.lower_back}</title>
            <path d="M84 98 L106 98 L109 126 L81 126 Z" />
          </g>

          {/* Triceps */}
          <g {...interactiveProps('triceps')}>
            <title>{MUSCLE_LABELS.triceps}</title>
            <path d="M55 80 Q63 79 68 84 L64 110 Q56 111 53 102 Z" />
            <path d="M135 80 Q127 79 122 84 L126 110 Q134 111 137 102 Z" />
          </g>

          {/* Forearms (posterior) */}
          <g {...interactiveProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
            <path d="M53 111 L64 111 L58 142 L48 140 Z" />
            <path d="M137 111 L126 111 L132 142 L142 140 Z" />
          </g>

          {/* Glutes */}
          <g {...interactiveProps('glutes')}>
            <title>{MUSCLE_LABELS.glutes}</title>
            <path d="M74 128 L94 128 L94 156 Q78 159 71 146 Z" />
            <path d="M116 128 L96 128 L96 156 Q112 159 119 146 Z" />
          </g>

          {/* Hamstrings */}
          <g {...interactiveProps('hamstrings')}>
            <title>{MUSCLE_LABELS.hamstrings}</title>
            <path d="M72 155 L93 158 L90 200 L73 197 Z" />
            <path d="M118 155 L97 158 L100 200 L117 197 Z" />
          </g>

          {/* Calves (posterior) */}
          <g {...interactiveProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
            <path d="M73 205 Q81 200 89 207 L85 247 L76 247 Z" />
            <path d="M117 205 Q109 200 101 207 L105 247 L114 247 Z" />
          </g>
        </g>
      </svg>

      {/* Legend */}
      {mode === 'exercise' && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Primario
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Secundario
          </span>
        </div>
      )}

      {mode === 'heatmap' && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-500/25" /> 0
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> 1–3
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> 4–8
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> 9–14
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> 15+ series
          </span>
        </div>
      )}
    </div>
  );
}
