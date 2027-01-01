import type { EnvironmentType, MuscleGroup } from '../types/models';
import { MUSCLE_LABELS } from '../data/equipment';

interface MuscleMapSVGProps {
  mode?: 'exercise' | 'filter' | 'heatmap';
  primaryMuscles?: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  selectedMuscle?: MuscleGroup | null;
  muscleIntensity?: Partial<Record<MuscleGroup, number>>;
  accentEnvironment?: EnvironmentType;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
  compact?: boolean;
}

/**
 * Anatomical full-body human silhouette (Front + Back) with overlaid
 * muscle groups inside the body contour (inspired by Hevy / MuscleWiki).
 */
export function MuscleMapSVG({
  mode = 'exercise',
  primaryMuscles = [],
  secondaryMuscles = [],
  selectedMuscle = null,
  muscleIntensity = {},
  accentEnvironment = 'gym',
  onSelectMuscle,
  compact = false,
}: MuscleMapSVGProps) {
  const isHome = accentEnvironment === 'home';
  const primaryAccent = isHome ? '#10b981' : '#f43f5e';
  const secondaryAccent = isHome ? '#38bdf8' : '#fb923c';

  const isFullBody =
    primaryMuscles.includes('full_body') || secondaryMuscles.includes('full_body');

  const getMuscleFill = (muscle: MuscleGroup): string => {
    if (mode === 'filter') {
      return selectedMuscle === muscle ? primaryAccent : '#475569';
    }

    if (mode === 'heatmap') {
      const sets = muscleIntensity[muscle] ?? 0;
      if (sets <= 0) return '#475569';
      if (isHome) {
        if (sets < 4) return '#6ee7b7';
        if (sets < 9) return '#34d399';
        if (sets < 15) return '#10b981';
        return '#f59e0b';
      }
      if (sets < 4) return '#fda4af';
      if (sets < 9) return '#fb7185';
      if (sets < 15) return '#f43f5e';
      return '#f59e0b';
    }

    if (primaryMuscles.includes(muscle)) return primaryAccent;
    if (secondaryMuscles.includes(muscle)) return secondaryAccent;
    if (isFullBody) return primaryAccent;
    return '#475569';
  };

  const getMuscleOpacity = (muscle: MuscleGroup): number => {
    if (mode === 'filter') {
      return selectedMuscle === muscle ? 0.96 : 0.34;
    }
    if (mode === 'heatmap') {
      const sets = muscleIntensity[muscle] ?? 0;
      return sets > 0 ? 0.94 : 0.28;
    }
    if (primaryMuscles.includes(muscle)) return 0.96;
    if (secondaryMuscles.includes(muscle)) return 0.78;
    if (isFullBody) return 0.72;
    return 0.28;
  };

  const getTitle = (muscle: MuscleGroup): string => {
    const label = MUSCLE_LABELS[muscle];
    if (mode === 'heatmap') {
      const sets = muscleIntensity[muscle] ?? 0;
      return `${label}: ${sets} ${sets === 1 ? 'serie' : 'series'}`;
    }
    return label;
  };

  const muscleProps = (muscle: MuscleGroup) => ({
    onClick: onSelectMuscle ? () => onSelectMuscle(muscle) : undefined,
    className: onSelectMuscle
      ? 'cursor-pointer transition-opacity duration-150 hover:opacity-100'
      : 'transition-all duration-200',
    'data-muscle': muscle,
    fill: getMuscleFill(muscle),
    fillOpacity: getMuscleOpacity(muscle),
    stroke: '#0f172a',
    strokeOpacity: 0.55,
    strokeWidth: 0.9,
    strokeLinejoin: 'round' as const,
  });

  // Full continuous human silhouette path (x centered at 90, height ~288)
  const BODY_SILHOUETTE_PATH = `
    M 90 18
    C 100 18, 105 26, 104 37
    C 103 45, 99 50, 97 52
    L 98 61
    C 106 63, 121 67, 130 73
    C 138 78, 141 88, 143 102
    L 148 128
    L 155 154
    C 157 161, 155 170, 150 172
    C 146 173, 143 168, 142 161
    L 137 152
    L 131 128
    L 124 102
    L 120 100
    C 118 114, 114 128, 115 140
    C 117 151, 120 162, 119 178
    C 118 194, 115 206, 113 216
    C 115 227, 114 242, 110 258
    L 109 272
    C 113 277, 115 282, 108 284
    L 98 284
    C 95 283, 95 278, 97 272
    L 98 256
    C 96 240, 95 226, 97 215
    L 95 190
    L 91 168
    L 89 168
    L 85 190
    L 83 215
    C 85 226, 84 240, 82 256
    L 83 272
    C 85 278, 85 283, 82 284
    L 72 284
    C 65 282, 67 277, 71 272
    L 70 258
    C 66 242, 65 227, 67 216
    C 65 206, 62 194, 61 178
    C 60 162, 63 151, 65 140
    C 66 128, 62 114, 60 100
    L 56 102
    L 49 128
    L 43 152
    L 38 161
    C 37 168, 34 173, 30 172
    C 25 170, 23 161, 25 154
    L 32 128
    L 37 102
    C 39 88, 42 78, 50 73
    C 59 67, 74 63, 82 61
    L 83 52
    C 81 50, 77 45, 76 37
    C 75 26, 80 18, 90 18
    Z
  `;

  return (
    <div className="flex w-full flex-col items-center">
      <svg
        viewBox="0 0 380 306"
        role="img"
        aria-label="Mapa muscular anatómico frontal y posterior"
        className={`w-full ${compact ? 'max-w-[270px]' : 'max-w-[350px]'}`}
      >
        {/* ================= FRONT VIEW ================= */}
        <g transform="translate(5, 10)">
          <text
            x="90"
            y="8"
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-bold tracking-widest uppercase dark:fill-slate-500"
          >
            Frontal
          </text>

          {/* Full Human Body Silhouette Base */}
          <path
            d={BODY_SILHOUETTE_PATH}
            className="fill-slate-200 stroke-slate-400/70 dark:fill-[#252b3b] dark:stroke-slate-500/45"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Subtle collarbones & knee contour lines for anatomical realism */}
          <path
            d="M72 72 Q90 77 108 72"
            fill="none"
            className="stroke-slate-400/40 dark:stroke-slate-500/35"
            strokeWidth="1"
          />
          <path
            d="M68 214 Q76 218 82 214 M98 214 Q104 218 112 214"
            fill="none"
            className="stroke-slate-400/40 dark:stroke-slate-500/35"
            strokeWidth="1"
          />

          {/* Upper Traps visible from front */}
          <g {...muscleProps('upper_back')}>
            <title>{getTitle('upper_back')}</title>
            <path d="M82 61 L71 67 L79 71 L84 65 Z" />
            <path d="M98 61 L109 67 L101 71 L96 65 Z" />
          </g>

          {/* Front & Lateral Deltoids (Shoulders) */}
          <g {...muscleProps('shoulders')}>
            <title>{getTitle('shoulders')}</title>
            <path d="M51 74 C57 69, 65 69, 71 73 L66 92 C57 93, 47 90, 46 82 Z" />
            <path d="M129 74 C123 69, 115 69, 109 73 L114 92 C123 93, 133 90, 134 82 Z" />
          </g>

          {/* Chest (Pectoralis Major) */}
          <g {...muscleProps('chest')}>
            <title>{getTitle('chest')}</title>
            <path d="M70 74 Q80 73 89 77 L89 101 Q74 103 65 93 Z" />
            <path d="M110 74 Q100 73 91 77 L91 101 Q106 103 115 93 Z" />
          </g>

          {/* Biceps */}
          <g {...muscleProps('biceps')}>
            <title>{getTitle('biceps')}</title>
            <path d="M46 92 C53 91, 59 94, 61 99 L56 123 C49 124, 43 121, 41 114 Z" />
            <path d="M134 92 C127 91, 121 94, 119 99 L124 123 C131 124, 137 121, 139 114 Z" />
          </g>

          {/* Forearms */}
          <g {...muscleProps('forearms')}>
            <title>{getTitle('forearms')}</title>
            <path d="M41 122 L54 124 L44 152 L34 150 Z" />
            <path d="M139 122 L126 124 L136 152 L146 150 Z" />
          </g>

          {/* Core (6-pack abs + obliques) */}
          <g {...muscleProps('core')}>
            <title>{getTitle('core')}</title>
            {/* Rectus abdominis */}
            <rect x="79" y="104" width="9.5" height="11" rx="3" />
            <rect x="91.5" y="104" width="9.5" height="11" rx="3" />
            <rect x="79" y="117" width="9.5" height="11" rx="3" />
            <rect x="91.5" y="117" width="9.5" height="11" rx="3" />
            <path d="M80 130 L88.5 130 L88.5 147 L82 143 Z" />
            <path d="M100 130 L91.5 130 L91.5 147 L98 143 Z" />
            {/* Obliques */}
            <path d="M66 99 L77 104 L77 142 L68 136 Z" />
            <path d="M114 99 L103 104 L103 142 L112 136 Z" />
          </g>

          {/* Quadriceps (outer sweep + central + teardrop) */}
          <g {...muscleProps('quads')}>
            <title>{getTitle('quads')}</title>
            <path d="M67 154 L87 161 L83 209 Q73 213 65 204 C62 188, 63 168, 67 154 Z" />
            <path d="M113 154 L93 161 L97 209 Q107 213 115 204 C118 188, 117 168, 113 154 Z" />
          </g>

          {/* Front Calves / Tibialis */}
          <g {...muscleProps('calves')}>
            <title>{getTitle('calves')}</title>
            <path d="M69 221 Q76 218 82 223 L80 259 L72 259 Z" />
            <path d="M111 221 Q104 218 98 223 L100 259 L108 259 Z" />
          </g>
        </g>

        {/* Center subtle divider */}
        <line
          x1="190"
          y1="26"
          x2="190"
          y2="292"
          className="stroke-slate-300/60 dark:stroke-white/[0.08]"
          strokeDasharray="3 4"
        />

        {/* ================= BACK VIEW ================= */}
        <g transform="translate(195, 10)">
          <text
            x="90"
            y="8"
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-bold tracking-widest uppercase dark:fill-slate-500"
          >
            Posterior
          </text>

          {/* Full Human Body Silhouette Base */}
          <path
            d={BODY_SILHOUETTE_PATH}
            className="fill-slate-200 stroke-slate-400/70 dark:fill-[#252b3b] dark:stroke-slate-500/45"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Spine vertical guide */}
          <line
            x1="90"
            y1="62"
            x2="90"
            y2="146"
            className="stroke-slate-400/35 dark:stroke-slate-500/30"
            strokeWidth="1"
          />

          {/* Upper Back & Trapezius diamond */}
          <g {...muscleProps('upper_back')}>
            <title>{getTitle('upper_back')}</title>
            <path d="M83 61 L97 61 L113 73 L106 96 L90 109 L74 96 L67 73 Z" />
          </g>

          {/* Rear Deltoids (Shoulders) */}
          <g {...muscleProps('shoulders')}>
            <title>{getTitle('shoulders')}</title>
            <path d="M50 74 C56 69, 64 70, 69 75 L64 93 C55 93, 47 90, 46 82 Z" />
            <path d="M130 74 C124 69, 116 70, 111 75 L116 93 C125 93, 133 90, 134 82 Z" />
          </g>

          {/* Lats (V-taper wings) */}
          <g {...muscleProps('lats')}>
            <title>{getTitle('lats')}</title>
            <path d="M64 92 L76 99 L81 128 L69 125 C63 114, 62 102, 64 92 Z" />
            <path d="M116 92 L104 99 L99 128 L111 125 C117 114, 118 102, 116 92 Z" />
          </g>

          {/* Lower Back (Erectors) */}
          <g {...muscleProps('lower_back')}>
            <title>{getTitle('lower_back')}</title>
            <path d="M80 111 L100 111 L103 141 L77 141 Z" />
          </g>

          {/* Triceps */}
          <g {...muscleProps('triceps')}>
            <title>{getTitle('triceps')}</title>
            <path d="M46 93 C53 92, 59 95, 61 100 L55 124 C48 124, 43 121, 41 114 Z" />
            <path d="M134 93 C127 92, 121 95, 119 100 L125 124 C132 124, 137 121, 139 114 Z" />
          </g>

          {/* Forearms (posterior) */}
          <g {...muscleProps('forearms')}>
            <title>{getTitle('forearms')}</title>
            <path d="M41 122 L54 124 L44 152 L34 150 Z" />
            <path d="M139 122 L126 124 L136 152 L146 150 Z" />
          </g>

          {/* Glutes */}
          <g {...muscleProps('glutes')}>
            <title>{getTitle('glutes')}</title>
            <path d="M68 144 L89 144 L89 173 C76 177, 65 170, 64 158 Z" />
            <path d="M112 144 L91 144 L91 173 C104 177, 115 170, 116 158 Z" />
          </g>

          {/* Hamstrings */}
          <g {...muscleProps('hamstrings')}>
            <title>{getTitle('hamstrings')}</title>
            <path d="M65 172 L88 175 L84 211 L68 209 Z" />
            <path d="M115 172 L92 175 L96 211 L112 209 Z" />
          </g>

          {/* Posterior Calves (Gastrocnemius diamond heads) */}
          <g {...muscleProps('calves')}>
            <title>{getTitle('calves')}</title>
            <path d="M69 219 Q76 215 83 221 C84 234, 82 248, 79 260 L72 260 C69 248, 67 234, 69 219 Z" />
            <path d="M111 219 Q104 215 97 221 C96 234, 98 248, 101 260 L108 260 C111 248, 113 234, 111 219 Z" />
          </g>
        </g>
      </svg>

      {/* Legend */}
      {mode === 'exercise' && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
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

      {mode === 'heatmap' && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-500/35" /> 0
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
    </div>
  );
}
