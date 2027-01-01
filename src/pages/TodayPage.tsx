import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Dumbbell,
  Flame,
  Home,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { TabId } from '../components/Layout';
import type { Exercise, Routine, UserSettings, WorkoutSession } from '../types/models';
import {
  computeSessionCompletedSets,
  computeSessionVolume,
  computeWeeklyStreak,
  formatDurationCompact,
  formatIsoDateLocal,
  getStartOfIsoWeek,
  suggestNextRoutine,
} from '../utils/stats';

interface TodayPageProps {
  settings: UserSettings;
  routines: Routine[];
  sessions: WorkoutSession[];
  allExercises: Exercise[];
  hasActiveDraft: boolean;
  activeDraftName?: string;
  onResumeDraft: () => void;
  onStartRoutine: (routine: Routine) => void;
  onStartFreeWorkout: () => void;
  onOpenSurveyWizard: () => void;
  onNavigate: (tab: TabId) => void;
}

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function TodayPage({
  settings,
  routines,
  sessions,
  allExercises,
  hasActiveDraft,
  activeDraftName,
  onResumeDraft,
  onStartRoutine,
  onStartFreeWorkout,
  onOpenSurveyWizard,
  onNavigate,
}: TodayPageProps) {
  const isHome = settings.activeEnvironment === 'home';

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const suggestedRoutine = useMemo(
    () => suggestNextRoutine(routines, sessions, settings.activeEnvironment),
    [routines, sessions, settings.activeEnvironment],
  );

  const weekInfo = useMemo(() => {
    const start = getStartOfIsoWeek(new Date());
    const trainedDates = new Set<string>();
    let count = 0;

    for (const s of sessions) {
      if (!s.finishedAt) continue;
      const dt = new Date(s.startedAt);
      if (dt >= start) {
        count++;
        trainedDates.add(formatIsoDateLocal(dt));
      }
    }

    const days = WEEKDAY_LABELS.map((label, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      const iso = formatIsoDateLocal(d);
      const isToday = iso === formatIsoDateLocal(new Date());
      return { label, iso, done: trainedDates.has(iso), isToday };
    });

    return { count, days };
  }, [sessions]);

  const weeklyStreak = useMemo(
    () => computeWeeklyStreak(sessions, settings.weeklyGoalDays),
    [sessions, settings.weeklyGoalDays],
  );

  const recentSessions = useMemo(
    () =>
      [...sessions]
        .filter((s) => Boolean(s.finishedAt))
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
        .slice(0, 3),
    [sessions],
  );

  const progressPct = Math.min(
    100,
    Math.round((weekInfo.count / Math.max(1, settings.weeklyGoalDays)) * 100),
  );

  return (
    <div className="space-y-5">
      {/* Active workout banner */}
      {hasActiveDraft && (
        <button
          type="button"
          onClick={onResumeDraft}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-4 text-left transition hover:bg-amber-500/20 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <RotateCcw className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
                Entrenamiento en curso
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-300/80">
                Pulsa para reanudar: {activeDraftName || 'Sesión activa'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-amber-500" />
        </button>
      )}

      {/* Hero Suggested Routine */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-5 ${
          isHome
            ? 'border-sky-500/30 bg-gradient-to-br from-sky-500/15 via-white to-white dark:from-sky-500/15 dark:via-slate-900 dark:to-slate-950'
            : 'border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 via-white to-white dark:from-emerald-500/15 dark:via-slate-900 dark:to-slate-950'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isHome
                ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {isHome ? <Home className="h-3.5 w-3.5" /> : <Dumbbell className="h-3.5 w-3.5" />}
            Siguiente en {isHome ? 'Casa' : 'Gimnasio'}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hola, {settings.userName}
          </span>
        </div>

        {suggestedRoutine ? (
          <>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              {suggestedRoutine.name}
            </h2>
            {suggestedRoutine.description && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {suggestedRoutine.description}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {suggestedRoutine.exercises.slice(0, 4).map((item) => (
                <span
                  key={item.id}
                  className="rounded-lg bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900/80 dark:text-slate-300 dark:ring-slate-800"
                >
                  {exercisesById.get(item.exerciseId)?.name ?? item.exerciseId}
                </span>
              ))}
              {suggestedRoutine.exercises.length > 4 && (
                <span className="rounded-lg bg-white/60 px-2 py-1 text-[11px] text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  +{suggestedRoutine.exercises.length - 4} más
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => onStartRoutine(suggestedRoutine)}
                className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold shadow-lg transition active:scale-[0.98] ${
                  isHome
                    ? 'bg-sky-500 text-white shadow-sky-500/20 hover:bg-sky-400'
                    : 'bg-emerald-500 text-slate-950 shadow-emerald-500/20 hover:bg-emerald-400'
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                Empezar rutina sugerida
              </button>

              <button
                type="button"
                onClick={onStartFreeWorkout}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white/90 px-4 text-xs font-bold text-slate-700 transition hover:bg-white active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200"
              >
                <Plus className="h-4 w-4" />
                Sesión libre
              </button>
            </div>
          </>
        ) : (
          <div className="mt-3 space-y-3">
            <h2 className="text-xl font-bold">Sin rutinas para este entorno</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onStartFreeWorkout}
                className="min-h-11 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950"
              >
                Empezar sesión libre
              </button>
              <button
                type="button"
                onClick={() => onNavigate('routines')}
                className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-800"
              >
                Ver rutinas
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Weekly Habit & Streak */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Constancia semanal</h3>
              <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Racha: <strong className="text-slate-800 dark:text-slate-200">{weeklyStreak}</strong>{' '}
                {weeklyStreak === 1 ? 'semana' : 'semanas'}
              </p>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <span className="text-2xl font-bold">{weekInfo.count}</span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {' '}
              / {settings.weeklyGoalDays} días
            </span>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isHome ? 'bg-sky-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {weekInfo.days.map((d) => (
            <div
              key={d.iso}
              className={`flex flex-col items-center rounded-xl py-2 text-xs font-bold ${
                d.done
                  ? isHome
                    ? 'bg-sky-500 text-white'
                    : 'bg-emerald-500 text-slate-950'
                  : d.isToday
                    ? 'border border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-950 dark:text-slate-500'
              }`}
            >
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Survey CTA */}
      <button
        type="button"
        onClick={onOpenSurveyWizard}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-sky-500/50 active:scale-[0.99] dark:border-slate-800/90 dark:bg-slate-900/70"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold">Crear plan a medida (encuesta)</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Genera tu rutina popular ideal según días, objetivo, tiempo y equipo
            </p>
          </div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-slate-400" />
      </button>

      {/* Recent sessions or quick links */}
      {recentSessions.length > 0 ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Últimos entrenamientos</h3>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400"
            >
              Ver todo
            </button>
          </div>
          <div className="space-y-2">
            {recentSessions.map((s) => {
              const vol = computeSessionVolume(s);
              const sets = computeSessionCompletedSets(s);
              const prCount = s.exercises.reduce(
                (acc, ex) => acc + ex.sets.filter((st) => st.isPR).length,
                0,
              );
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-500/40 dark:border-slate-800/90 dark:bg-slate-900/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          s.environment === 'home'
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {s.environment === 'home' ? 'Casa' : 'Gym'}
                      </span>
                      <p className="truncate text-sm font-semibold">{s.routineName}</p>
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {new Date(s.startedAt).toLocaleDateString('es-ES', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDurationCompact(s.durationSec)}
                      </span>
                      <span>·</span>
                      <span>{sets} series</span>
                      {vol > 0 && <span>· {vol.toLocaleString('es-ES')} kg</span>}
                    </p>
                  </div>
                  {prCount > 0 && (
                    <span className="shrink-0 rounded-lg bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                      {prCount} PR
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('routines')}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-500/50 dark:border-slate-800/90 dark:bg-slate-900/70"
          >
            <div>
              <p className="text-sm font-semibold">8 plantillas Casa y Gimnasio</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Edítalas o crea tus propias rutinas en segundos
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exercises')}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-sky-500/50 dark:border-slate-800/90 dark:bg-slate-900/70"
          >
            <div>
              <p className="text-sm font-semibold">Explorar {allExercises.length} ejercicios</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Fotos inicio/fin, mapa muscular SVG y técnica offline
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400" />
          </button>
        </section>
      )}
    </div>
  );
}
