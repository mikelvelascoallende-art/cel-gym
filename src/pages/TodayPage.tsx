import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  ChevronsRight,
  Clock,
  Dumbbell,
  Flame,
  Home,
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
import { formatLongSpanishDate, getEnvTheme, getTimeGreeting } from '../utils/theme';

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
  const theme = getEnvTheme(settings.activeEnvironment);
  const greeting = getTimeGreeting();
  const dateLabel = formatLongSpanishDate();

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

  const totalSuggestedSets = suggestedRoutine
    ? suggestedRoutine.exercises.reduce((acc, e) => acc + e.targetSets, 0)
    : 0;

  return (
    <div className="w-full min-w-0 max-w-full space-y-5 overflow-x-clip">
      {/* Garraio-style temporal greeting */}
      <div className="px-0.5">
        <h2 className="text-2xl font-extrabold tracking-tight">
          {greeting}, {settings.userName}
        </h2>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {dateLabel} · Modo {theme.label}
        </p>
      </div>

      {/* Active workout banner (Live Activity glass pill) */}
      {hasActiveDraft && (
        <button
          type="button"
          onClick={onResumeDraft}
          className="glass-card flex w-full items-center justify-between gap-3 rounded-[22px] border-amber-400/40 bg-amber-500/15 p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30">
              <RotateCcw className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
                Sesión en directo activa
              </p>
              <p className="truncate text-xs text-amber-700/80 dark:text-amber-300/80">
                Reanudar: {activeDraftName || 'Entrenamiento actual'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-amber-400" />
        </button>
      )}

      {/* Garraio-inspired Featured Hero Pass Card */}
      <section
        className={`relative overflow-hidden rounded-[28px] p-5 text-white ${theme.heroCardClass}`}
      >
        {/* Soft specular top-right sheen */}
        <div className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full bg-white/15 blur-2xl" />

        <div className="relative flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
            {theme.isHome ? <Home className="h-3.5 w-3.5" /> : <Dumbbell className="h-3.5 w-3.5" />}
            Siguiente en {theme.label}
          </span>
          {suggestedRoutine && (
            <span className="text-xs font-semibold text-white/80 tabular-nums">
              {suggestedRoutine.exercises.length} ej · {totalSuggestedSets} series
            </span>
          )}
        </div>

        {suggestedRoutine ? (
          <div className="relative mt-3.5">
            <h3 className="text-2xl font-extrabold leading-tight tracking-tight">
              {suggestedRoutine.name}
            </h3>
            {suggestedRoutine.description && (
              <p className="mt-1 text-xs text-white/80">{suggestedRoutine.description}</p>
            )}

            {/* Inner translucent list panel (like Garraio departures list inside hero card) */}
            <div className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/15 bg-black/20 px-3.5 py-1 backdrop-blur-md">
              {suggestedRoutine.exercises.slice(0, 4).map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/15 text-[10px] font-bold tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="truncate font-medium text-white/95">
                      {exercisesById.get(item.exerciseId)?.name ?? item.exerciseId}
                    </span>
                  </div>
                  <span className="shrink-0 font-bold text-white/90 tabular-nums">
                    {item.targetSets}×
                    {item.targetReps ??
                      (item.targetDurationSec ? `${item.targetDurationSec}s` : '')}
                  </span>
                </div>
              ))}
              {suggestedRoutine.exercises.length > 4 && (
                <div className="py-1.5 text-center text-[11px] font-medium text-white/70">
                  +{suggestedRoutine.exercises.length - 4} ejercicios adicionales
                </div>
              )}
            </div>

            {/* Liquid Glass Pill CTAs */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onStartRoutine(suggestedRoutine)}
                className="glass-btn-hero inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-extrabold tracking-tight transition active:scale-[0.97]"
              >
                <span>Empezar rutina</span>
                <ChevronsRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onStartFreeWorkout}
                className="inline-flex min-h-12 items-center justify-center gap-1 rounded-full border border-white/25 bg-black/25 px-4 text-xs font-bold text-white backdrop-blur-md transition hover:bg-black/35 active:scale-[0.97]"
              >
                <Plus className="h-4 w-4" />
                <span>Libre</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative mt-4 space-y-3">
            <h3 className="text-xl font-bold">Sin rutinas para {theme.label}</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onStartFreeWorkout}
                className="glass-btn-hero min-h-11 rounded-full px-5 text-xs font-bold"
              >
                Sesión libre
              </button>
              <button
                type="button"
                onClick={onOpenSurveyWizard}
                className="min-h-11 rounded-full border border-white/25 bg-black/20 px-4 text-xs font-bold"
              >
                Crear por encuesta
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Weekly Habit Ticket Card (Garraio ticket + circular weekday toggles) */}
      <section className="glass-card rounded-[26px] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${theme.badgeClass}`}
            >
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
            <span className="text-2xl font-extrabold">{weekInfo.count}</span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              /{settings.weeklyGoalDays}
            </span>
            <p className="text-[10px] font-bold text-slate-400 uppercase">{progressPct}%</p>
          </div>
        </div>

        <div className="ticket-divider my-4" />

        <div className="grid grid-cols-7 gap-1.5">
          {weekInfo.days.map((d) => (
            <div
              key={d.iso}
              className={`flex aspect-square max-h-11 flex-col items-center justify-center rounded-full text-xs font-bold transition ${
                d.done
                  ? `${theme.glassBtnClass}`
                  : d.isToday
                    ? `border-2 ${
                        theme.isHome
                          ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'border-rose-400/70 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      }`
                    : 'bg-slate-200/70 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400'
              }`}
            >
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Survey CTA (Liquid Glass card) */}
      <button
        type="button"
        onClick={onOpenSurveyWizard}
        className="glass-card flex w-full items-center justify-between gap-3 rounded-[24px] p-4 text-left transition hover:border-white/25 active:scale-[0.98]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${theme.glassBtnClass}`}
          >
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold">Crear plan a medida (encuesta)</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              PPL, Torso/Pierna, PHUL o Casa según tus días y objetivo
            </p>
          </div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-slate-400" />
      </button>

      {/* Recent sessions or quick links */}
      {recentSessions.length > 0 ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-sm font-bold">Actividad reciente</h3>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className={`text-xs font-bold ${theme.accentText}`}
            >
              Ver todo
            </button>
          </div>
          <div className="space-y-2.5">
            {recentSessions.map((s) => {
              const vol = computeSessionVolume(s);
              const sets = computeSessionCompletedSets(s);
              const prCount = s.exercises.reduce(
                (acc, ex) => acc + ex.sets.filter((st) => st.isPR).length,
                0,
              );
              const sTheme = getEnvTheme(s.environment);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="glass-card flex w-full items-center justify-between gap-3 rounded-[22px] p-4 text-left transition active:scale-[0.98]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sTheme.badgeClass}`}
                      >
                        {sTheme.label}
                      </span>
                      <p className="truncate text-sm font-bold">{s.routineName}</p>
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      <span>
                        {new Date(s.startedAt).toLocaleDateString('es-ES', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDurationCompact(s.durationSec)}
                      </span>
                      <span>{sets} series</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    {vol > 0 && (
                      <p className="text-sm font-extrabold">
                        {vol.toLocaleString('es-ES')} <span className="text-[10px] font-semibold text-slate-400">kg</span>
                      </p>
                    )}
                    {prCount > 0 && (
                      <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                        {prCount} PR ★
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('routines')}
            className="glass-card rounded-[22px] p-4 text-left transition active:scale-[0.98]"
          >
            <p className="text-2xl font-extrabold tabular-nums">{routines.length}</p>
            <p className="mt-1 text-xs font-bold">Rutinas listas</p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              PPL, Torso/Pierna y Casa
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exercises')}
            className="glass-card rounded-[22px] p-4 text-left transition active:scale-[0.98]"
          >
            <p className="text-2xl font-extrabold tabular-nums">{allExercises.length}</p>
            <p className="mt-1 text-xs font-bold">Ejercicios offline</p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Fotos y mapa muscular
            </p>
          </button>
        </section>
      )}
    </div>
  );
}
