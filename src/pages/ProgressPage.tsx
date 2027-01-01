import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MuscleMapSVG,
  TRACKABLE_MUSCLE_GROUPS,
  type BodyFigureGender,
} from '../components/MuscleMapSVG';
import { MUSCLE_LABELS } from '../data/equipment';
import type {
  BodyMetricEntry,
  Exercise,
  MuscleGroup,
  UserSettings,
  WorkoutSession,
} from '../types/models';
import { exportCsvFile } from '../utils/routineShare';
import { getEnvTheme } from '../utils/theme';
import {
  computeExerciseHistory,
  computeHeatmapDays,
  computeMuscleRecencyDays,
  computeSessionCompletedSets,
  computeSessionVolume,
  computeWeeklyMuscleSets,
  computeWeeklyStreak,
  exportSessionsToCsv,
  formatDurationCompact,
  formatIsoDateLocal,
  formatRecencyShort,
  formatSetSummary,
} from '../utils/stats';

interface ProgressPageProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  allExercises: Exercise[];
  bodyMetrics: BodyMetricEntry[];
  onDeleteSession: (id: string) => Promise<void>;
  onSaveBodyMetric: (entry: BodyMetricEntry) => Promise<void>;
  onDeleteBodyMetric: (id: string) => Promise<void>;
}

type ProgressSubTab = 'overview' | 'exercises' | 'history' | 'body';
type MetricChartKey = 'maxWeight' | 'estimated1RM' | 'volume' | 'maxReps' | 'maxDurationSec';
type MuscleCardView = 'heatmap' | 'recency' | 'unworked';

function loadSavedFigure(): BodyFigureGender {
  try {
    return window.localStorage.getItem('celgym_body_figure') === 'female' ? 'female' : 'male';
  } catch {
    return 'male';
  }
}

export function ProgressPage({
  settings,
  sessions,
  allExercises,
  bodyMetrics,
  onDeleteSession,
  onSaveBodyMetric,
  onDeleteBodyMetric,
}: ProgressPageProps) {
  const [subTab, setSubTab] = useState<ProgressSubTab>('overview');
  const [selectedHeatmapDate, setSelectedHeatmapDate] = useState<string | null>(null);
  const [muscleCardView, setMuscleCardView] = useState<MuscleCardView>('heatmap');
  const [bodyFigure, setBodyFigure] = useState<BodyFigureGender>(loadSavedFigure);
  const [inspectedMuscle, setInspectedMuscle] = useState<MuscleGroup | null>(null);
  const [historyEnvFilter, setHistoryEnvFilter] = useState<'all' | 'gym' | 'home'>('all');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  // Body metric form state
  const [metricDate, setMetricDate] = useState(() => formatIsoDateLocal(new Date()));
  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [chestInput, setChestInput] = useState('');
  const [armInput, setArmInput] = useState('');
  const [thighInput, setThighInput] = useState('');

  const theme = getEnvTheme(settings.activeEnvironment);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const completedSessions = useMemo(
    () =>
      [...sessions]
        .filter((s) => Boolean(s.finishedAt))
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
    [sessions],
  );

  const kpis = useMemo(() => {
    let totalVolume = 0;
    let totalPRs = 0;
    for (const s of completedSessions) {
      totalVolume += computeSessionVolume(s);
      for (const ex of s.exercises) {
        totalPRs += ex.sets.filter((st) => st.isPR).length;
      }
    }
    const streak = computeWeeklyStreak(completedSessions, settings.weeklyGoalDays);
    return { totalVolume, totalPRs, streak };
  }, [completedSessions, settings.weeklyGoalDays]);

  const heatmapDays = useMemo(
    () => computeHeatmapDays(completedSessions, 22),
    [completedSessions],
  );

  const weeklyMuscles = useMemo(
    () => computeWeeklyMuscleSets(completedSessions, exercisesById, 7),
    [completedSessions, exercisesById],
  );

  const muscleRecency = useMemo(
    () => computeMuscleRecencyDays(completedSessions, exercisesById, 7),
    [completedSessions, exercisesById],
  );

  const sortedMuscleBars = useMemo(() => {
    return (Object.entries(weeklyMuscles) as [MuscleGroup, number][])
      .filter(([muscle, sets]) => sets > 0 && muscle !== 'full_body')
      .sort((a, b) => b[1] - a[1]);
  }, [weeklyMuscles]);

  const unworkedMuscles = useMemo(
    () => TRACKABLE_MUSCLE_GROUPS.filter((m) => (weeklyMuscles[m] ?? 0) <= 0),
    [weeklyMuscles],
  );

  const toggleBodyFigure = () => {
    setBodyFigure((prev) => {
      const next: BodyFigureGender = prev === 'male' ? 'female' : 'male';
      try {
        window.localStorage.setItem('celgym_body_figure', next);
      } catch {
        // Ignore storage errors in restricted WebViews
      }
      return next;
    });
  };

  // Trained exercises ordered by session frequency
  const trainedExercises = useMemo(() => {
    const counts = new Map<string, { id: string; name: string; count: number }>();
    for (const s of completedSessions) {
      for (const ex of s.exercises) {
        if (!ex.sets.some((st) => st.completed)) continue;
        const curr = counts.get(ex.exerciseId);
        if (curr) {
          curr.count++;
        } else {
          counts.set(ex.exerciseId, {
            id: ex.exerciseId,
            name: exercisesById.get(ex.exerciseId)?.name ?? ex.exerciseNameSnapshot,
            count: 1,
          });
        }
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [completedSessions, exercisesById]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const effectiveExerciseId =
    selectedExerciseId && trainedExercises.some((e) => e.id === selectedExerciseId)
      ? selectedExerciseId
      : trainedExercises[0]?.id ?? '';

  const [chartMetric, setChartMetric] = useState<MetricChartKey>('estimated1RM');

  const exerciseHistory = useMemo(
    () =>
      effectiveExerciseId
        ? computeExerciseHistory(effectiveExerciseId, completedSessions)
        : [],
    [effectiveExerciseId, completedSessions],
  );

  const filteredHistorySessions = useMemo(() => {
    return completedSessions.filter(
      (s) => historyEnvFilter === 'all' || s.environment === historyEnvFilter,
    );
  }, [completedSessions, historyEnvFilter]);

  const sortedBodyMetrics = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyMetrics],
  );

  const weightChartData = useMemo(
    () =>
      sortedBodyMetrics
        .filter((m) => m.weightKg != null)
        .map((m) => ({
          date: m.date,
          label: new Date(`${m.date}T12:00:00`).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
          }),
          weightKg: m.weightKg as number,
        })),
    [sortedBodyMetrics],
  );

  const handleExportCsv = async () => {
    const csv = exportSessionsToCsv(completedSessions);
    const stamp = formatIsoDateLocal(new Date());
    const msg = await exportCsvFile(csv, `cel-gym-historial-${stamp}.csv`);
    setCsvNotice(msg);
  };

  const handleSaveBody = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightInput && !waistInput && !chestInput && !armInput && !thighInput) return;
    await onSaveBodyMetric({
      id: `bm-${metricDate}-${Date.now()}`,
      date: metricDate,
      weightKg: weightInput ? Number(weightInput) : null,
      waistCm: waistInput ? Number(waistInput) : null,
      chestCm: chestInput ? Number(chestInput) : null,
      armCm: armInput ? Number(armInput) : null,
      thighCm: thighInput ? Number(thighInput) : null,
    });
    setWeightInput('');
    setWaistInput('');
    setChestInput('');
    setArmInput('');
    setThighInput('');
  };

  const selectedDayInfo = selectedHeatmapDate
    ? heatmapDays.find((d) => d.date === selectedHeatmapDate) ?? null
    : null;

  return (
    <div className="w-full min-w-0 max-w-full space-y-5 overflow-x-clip">
      {/* Title + Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Progreso</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Historial ilimitado, PRs, volumen muscular y métricas corporales
          </p>
        </div>
      </div>

      {/* Subtabs (Garraio glass segmented capsule) */}
      <div className="grid grid-cols-4 gap-1 rounded-full border border-slate-200 bg-white/70 p-1 backdrop-blur-xl dark:border-white/[0.12] dark:bg-white/[0.06]">
        {(
          [
            ['overview', 'Resumen'],
            ['exercises', 'Gráficas'],
            ['history', 'Historial'],
            ['body', 'Cuerpo'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`min-h-9 rounded-full text-xs font-bold transition ${
              subTab === id
                ? theme.glassBtnClass
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ===================== OVERVIEW TAB ===================== */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile
              icon={Calendar}
              label="Sesiones"
              value={String(completedSessions.length)}
              accentClass={theme.accentText}
              badgeClass={theme.badgeClass}
            />
            <StatTile
              icon={Flame}
              label="Racha semanal"
              value={`${kpis.streak} sem`}
              accentClass={theme.accentText}
              badgeClass={theme.badgeClass}
            />
            <StatTile
              icon={Award}
              label="Récords (PR)"
              value={String(kpis.totalPRs)}
              accentClass={theme.accentText}
              badgeClass={theme.badgeClass}
            />
            <StatTile
              icon={Dumbbell}
              label="Volumen total"
              value={
                kpis.totalVolume >= 1000
                  ? `${(kpis.totalVolume / 1000).toFixed(1)} t`
                  : `${kpis.totalVolume} kg`
              }
              accentClass={theme.accentText}
              badgeClass={theme.badgeClass}
            />
          </div>

          {/* Activity Heatmap (22 weeks) */}
          <section className="glass-card rounded-[24px] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Activity className={`h-4 w-4 ${theme.accentText}`} />
                <span>Constancia (últimas 22 semanas)</span>
              </div>
              <span className="text-[11px] text-slate-400">Pulsa un día</span>
            </div>

            <div className="no-scrollbar overflow-x-auto pb-1">
              <div
                className="grid grid-flow-col grid-rows-7 gap-1"
                style={{ width: 'max-content' }}
              >
                {heatmapDays.map((day) => {
                  const active = selectedHeatmapDate === day.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      title={`${day.date}: ${day.count} entreno(s)`}
                      onClick={() =>
                        setSelectedHeatmapDate((curr) => (curr === day.date ? null : day.date))
                      }
                      className={`h-3.5 w-3.5 rounded-[3px] transition ${
                        day.count === 0
                          ? 'bg-slate-200 dark:bg-white/[0.08]'
                          : day.count === 1
                            ? theme.accentBg
                            : theme.isHome
                              ? 'bg-emerald-300'
                              : 'bg-rose-300'
                      } ${active ? 'ring-2 ring-white ring-offset-1 dark:ring-offset-[#141720]' : ''}`}
                    />
                  );
                })}
              </div>
            </div>

            {selectedDayInfo && (
              <div className="mt-3 rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-950">
                <p className="font-bold">{selectedDayInfo.date}</p>
                {selectedDayInfo.sessions.length === 0 ? (
                  <p className="mt-0.5 text-slate-500">Día de descanso.</p>
                ) : (
                  <ul className="mt-1 space-y-1">
                    {selectedDayInfo.sessions.map((s) => (
                      <li key={s.id} className="flex justify-between">
                        <span>{s.routineName}</span>
                        <span className="text-slate-400 tabular-nums">
                          {formatDurationCompact(s.durationSec)} ·{' '}
                          {computeSessionCompletedSets(s)} series
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Weekly Muscle Work Card (inspired by Tu Entrenamiento de Escalada) */}
          <section className="glass-card rounded-[24px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-extrabold tracking-tight sm:text-base">
                Trabajo muscular · 7 días
              </h3>

              <button
                type="button"
                onClick={toggleBodyFigure}
                title="Cambiar entre figura masculina y femenina"
                className="glass-btn-neutral inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95"
              >
                <span>Figura</span>
                <ArrowLeftRight className="h-3 w-3 opacity-80" />
              </button>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {muscleCardView === 'heatmap'
                ? 'Cuanto más intenso el color, más series en los últimos 7 días.'
                : muscleCardView === 'recency'
                  ? 'Naranja = hoy o ayer. Azul = hace 2 a 6 días.'
                  : 'Zonas sin series efectivas acumuladas en los últimos 7 días.'}
            </p>

            {/* Mode Pills (SERIES · ÚLTIMA ACTIVIDAD · SIN TRABAJAR) */}
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {(
                [
                  ['heatmap', 'SERIES'],
                  ['recency', 'ÚLTIMA ACTIVIDAD'],
                  ['unworked', 'SIN TRABAJAR'],
                ] as const
              ).map(([viewId, label]) => {
                const active = muscleCardView === viewId;
                return (
                  <button
                    key={viewId}
                    type="button"
                    onClick={() => setMuscleCardView(viewId)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold tracking-wide transition active:scale-95 ${
                      active
                        ? theme.pillActiveClass
                        : 'border border-slate-200 bg-slate-100/70 text-slate-600 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Segmented Anatomical Body Map */}
            <div className="mt-3">
              <MuscleMapSVG
                mode={muscleCardView}
                muscleIntensity={weeklyMuscles}
                muscleRecencyDays={muscleRecency}
                selectedMuscle={inspectedMuscle}
                accentEnvironment={settings.activeEnvironment}
                gender={bodyFigure}
                onSelectMuscle={(m) =>
                  setInspectedMuscle((curr) => (curr === m ? null : m))
                }
              />
            </div>

            {/* Selected Muscle Inspector Chip */}
            {inspectedMuscle && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-100/80 px-3.5 py-2 text-xs dark:border-white/[0.09] dark:bg-white/[0.05]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{MUSCLE_LABELS[inspectedMuscle]}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${theme.badgeClass}`}>
                    {weeklyMuscles[inspectedMuscle] ?? 0}{' '}
                    {(weeklyMuscles[inspectedMuscle] ?? 0) === 1 ? 'serie' : 'series'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatRecencyShort(muscleRecency[inspectedMuscle])}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedMuscle(null)}
                  aria-label="Cerrar detalle muscular"
                  className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Breakdown List (single-row horizontal bars like Tu Entrenamiento de Escalada) */}
            <div className="ticket-divider mt-4 pt-3.5">
              {muscleCardView === 'unworked' ? (
                unworkedMuscles.length === 0 ? (
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Has trabajado todos los grupos musculares principales en los últimos 7 días.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {unworkedMuscles.length} zonas pendientes esta semana
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unworkedMuscles.map((muscle) => (
                        <button
                          key={muscle}
                          type="button"
                          onClick={() =>
                            setInspectedMuscle((curr) => (curr === muscle ? null : muscle))
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                            inspectedMuscle === muscle
                              ? 'bg-amber-500/25 text-amber-700 ring-1 ring-amber-400/60 dark:text-amber-200'
                              : 'bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.11]'
                          }`}
                        >
                          {MUSCLE_LABELS[muscle]}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              ) : sortedMuscleBars.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Completa tu primer entrenamiento para ver las series efectivas y la actividad reciente por grupo muscular.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sortedMuscleBars.slice(0, 10).map(([muscle, sets]) => {
                    const maxSets = Math.max(12, sortedMuscleBars[0]?.[1] ?? 12);
                    const pct = Math.min(100, Math.round((sets / maxSets) * 100));
                    const daysAgo = muscleRecency[muscle];
                    const barColorClass =
                      muscleCardView === 'recency'
                        ? daysAgo !== undefined && daysAgo <= 1
                          ? 'bg-[#f4a261]'
                          : 'bg-[#7dd3fc]'
                        : sets >= 15
                          ? 'bg-amber-500'
                          : sets >= 6
                            ? theme.accentBg
                            : theme.isHome
                              ? 'bg-emerald-400'
                              : 'bg-rose-400';

                    return (
                      <button
                        key={muscle}
                        type="button"
                        onClick={() =>
                          setInspectedMuscle((curr) => (curr === muscle ? null : muscle))
                        }
                        className={`flex w-full items-center gap-3 rounded-xl px-1.5 py-1 text-left transition ${
                          inspectedMuscle === muscle
                            ? 'bg-slate-200/60 dark:bg-white/[0.06]'
                            : 'hover:bg-slate-200/40 dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span className="w-24 shrink-0 truncate text-xs font-semibold text-slate-700 dark:text-slate-200 sm:w-28">
                          {MUSCLE_LABELS[muscle]}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.08]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
                            style={{ width: `${Math.max(8, pct)}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-right text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                          {muscleCardView === 'recency'
                            ? formatRecencyShort(daysAgo)
                            : `${sets}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ===================== EXERCISES CHARTS TAB ===================== */}
      {subTab === 'exercises' && (
        <div className="space-y-4">
          {trainedExercises.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              Registra al menos un entrenamiento para desbloquear tus gráficas de evolución por ejercicio (peso máximo, 1RM estimado, volumen, reps y tiempo).
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Ejercicio entrenado
                  </label>
                  <select
                    value={effectiveExerciseId}
                    onChange={(e) => setSelectedExerciseId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-800 dark:bg-slate-900"
                  >
                    {trainedExercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Métrica a graficar
                  </label>
                  <select
                    value={chartMetric}
                    onChange={(e) => setChartMetric(e.target.value as MetricChartKey)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-800 dark:bg-slate-900"
                  >
                    <option value="estimated1RM">1RM estimado (kg)</option>
                    <option value="maxWeight">Peso máximo (kg)</option>
                    <option value="volume">Volumen por sesión (kg)</option>
                    <option value="maxReps">Repeticiones máximas</option>
                    <option value="maxDurationSec">Duración máxima (seg)</option>
                  </select>
                </div>
              </div>

              {/* Exercise PR summary */}
              {exerciseHistory.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <MiniKpi
                    label="Peso máx"
                    value={`${Math.max(...exerciseHistory.map((p) => p.maxWeight))} kg`}
                  />
                  <MiniKpi
                    label="Mejor 1RM est."
                    value={`${Math.max(...exerciseHistory.map((p) => p.estimated1RM))} kg`}
                  />
                  <MiniKpi
                    label="Volumen máx"
                    value={`${Math.max(...exerciseHistory.map((p) => p.volume)).toLocaleString('es-ES')} kg`}
                  />
                  <MiniKpi
                    label="Reps máx"
                    value={String(Math.max(...exerciseHistory.map((p) => p.maxReps)))}
                  />
                </div>
              )}

              {/* Area Chart */}
              <div className="glass-card rounded-[24px] p-4">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={exerciseHistory}
                      margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="celgymArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={theme.accentHex} stopOpacity={0.38} />
                          <stop offset="95%" stopColor={theme.accentHex} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1a1f2e',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '14px',
                          fontSize: '12px',
                          color: '#f8fafc',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={chartMetric}
                        stroke={theme.accentHex}
                        strokeWidth={2.5}
                        fill="url(#celgymArea)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================== HISTORY TAB ===================== */}
      {subTab === 'history' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
              {(
                [
                  ['all', 'Todos'],
                  ['gym', 'Gimnasio'],
                  ['home', 'Casa'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHistoryEnvFilter(id)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    historyEnvFilter === id
                      ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {completedSessions.length > 0 && (
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </button>
            )}
          </div>

          {csvNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {csvNotice}
            </div>
          )}

          {filteredHistorySessions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70">
              Aún no hay entrenamientos guardados en este filtro.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredHistorySessions.map((s) => {
                const expanded = expandedSessionId === s.id;
                const vol = computeSessionVolume(s);
                const sets = computeSessionCompletedSets(s);
                const prs = s.exercises.reduce(
                  (acc, ex) => acc + ex.sets.filter((st) => st.isPR).length,
                  0,
                );
                return (
                  <article
                    key={s.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/90 dark:bg-slate-900/70"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedSessionId(expanded ? null : s.id)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              s.environment === 'home'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            {s.environment === 'home' ? 'Casa' : 'Gimnasio'}
                          </span>
                          <h3 className="truncate text-sm font-bold">{s.routineName}</h3>
                          {prs > 0 && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                              {prs} PR
                            </span>
                          )}
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          <span>
                            {new Date(s.startedAt).toLocaleDateString('es-ES', {
                              weekday: 'short',
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDurationCompact(s.durationSec)}
                          </span>
                          <span>{sets} series</span>
                          {vol > 0 && <span>{vol.toLocaleString('es-ES')} kg</span>}
                        </p>
                      </div>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>

                    {expanded && (
                      <div className="space-y-3 border-t border-slate-100 px-4 pt-3 pb-4 text-xs dark:border-slate-800">
                        {s.notes && (
                          <p className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                            {s.notes}
                          </p>
                        )}
                        {s.exercises.map((ex) => {
                          const meta = exercisesById.get(ex.exerciseId);
                          const track = meta?.trackingType ?? 'weight_reps';
                          const doneSets = ex.sets.filter((st) => st.completed);
                          if (doneSets.length === 0) return null;
                          return (
                            <div key={ex.id}>
                              <p className="font-semibold text-slate-800 dark:text-slate-200">
                                {ex.exerciseNameSnapshot}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {doneSets.map((st, idx) => (
                                  <span
                                    key={st.id}
                                    className={`rounded-lg px-2 py-1 text-[11px] tabular-nums ${
                                      st.isPR
                                        ? 'bg-amber-500/15 font-bold text-amber-700 dark:text-amber-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                  >
                                    #{idx + 1}: {formatSetSummary(st, track)}
                                    {st.isPR ? ' ★' : ''}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('¿Eliminar este entrenamiento del historial?')) {
                                void onDeleteSession(s.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Eliminar sesión
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== BODY METRICS TAB (OPTIONAL) ===================== */}
      {subTab === 'body' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleSaveBody(e)}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <Scale className={`h-4 w-4 ${theme.accentText}`} />
              <span>Registrar peso / medidas corporales (opcional)</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="text-[11px] text-slate-500">Fecha</label>
                <input
                  type="date"
                  value={metricDate}
                  onChange={(e) => setMetricDate(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="74.5"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Cintura (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="80"
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Pecho (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="100"
                  value={chestInput}
                  onChange={(e) => setChestInput(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Brazo (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="36"
                  value={armInput}
                  onChange={(e) => setArmInput(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Muslo (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="57"
                  value={thighInput}
                  onChange={(e) => setThighInput(e.target.value)}
                  className="mt-0.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
            </div>

            <button
              type="submit"
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
            >
              <Plus className="h-4 w-4" />
              Guardar registro
            </button>
          </form>

          {weightChartData.length >= 2 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
              <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                Evolución peso corporal (kg)
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={weightChartData}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={theme.accentHex} stopOpacity={0.38} />
                        <stop offset="95%" stopColor={theme.accentHex} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1a1f2e',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '14px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      stroke={theme.accentHex}
                      strokeWidth={2.5}
                      fill="url(#weightArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {sortedBodyMetrics.length > 0 && (
            <div className="space-y-2">
              {[...sortedBodyMetrics].reverse().map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800/90 dark:bg-slate-900/70"
                >
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-bold">{m.date}</span>
                    {m.weightKg != null && (
                      <span className={`rounded px-2 py-0.5 font-semibold ${theme.badgeClass}`}>
                        {m.weightKg} kg
                      </span>
                    )}
                    {m.waistCm != null && <span>Cintura {m.waistCm}cm</span>}
                    {m.chestCm != null && <span>Pecho {m.chestCm}cm</span>}
                    {m.armCm != null && <span>Brazo {m.armCm}cm</span>}
                    {m.thighCm != null && <span>Muslo {m.thighCm}cm</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteBodyMetric(m.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                    aria-label="Eliminar registro"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProgressPage;

function StatTile({
  icon: Icon,
  label,
  value,
  accentClass,
  badgeClass,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
  accentClass: string;
  badgeClass: string;
}) {
  return (
    <div className="glass-card rounded-[22px] p-4">
      <div className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${badgeClass}`}>
        <Icon className={`h-4 w-4 ${accentClass}`} />
      </div>
      <p className="mt-2.5 text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

function MiniKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card rounded-2xl p-3">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-base font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
