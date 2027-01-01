import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { Layout, type TabId } from './components/Layout';
import { RoutineWizardModal } from './components/RoutineWizardModal';
import { UpdateBanner } from './components/UpdateBanner';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import { mergeExercises } from './data/exercises';
import {
  type ActiveWorkoutDraft,
  applyGeneratedPlan,
  clearActiveWorkoutDraft,
  db,
  deleteBodyMetric,
  deleteCustomExercise,
  deleteRoutine,
  deleteSession,
  ensureDefaultRoutines,
  ensureSettings,
  loadActiveWorkoutDraft,
  saveActiveWorkoutDraft,
  saveBodyMetric,
  saveCustomExercise,
  saveRoutine,
  saveSession,
  updateSettings,
} from './db/database';
import { ExercisesPage } from './pages/ExercisesPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';

const ProgressPage = lazy(() => import('./pages/ProgressPage'));
import type {
  BodyMetricEntry,
  EnvironmentType,
  Exercise,
  Routine,
  SetEntry,
  UserSettings,
  WorkoutExerciseLog,
  WorkoutSession,
} from './types/models';
import { APP_VERSION } from './utils/appVersion';
import { syncNativeStatusBar, triggerHapticSuccess, triggerHapticTap } from './utils/native';
import {
  detectAndMarkSessionPRs,
  type DetectedPR,
  getPreviousExercisePerformance,
} from './utils/stats';
import {
  checkForAppUpdate,
  dismissUpdateVersion,
  getDismissedUpdateVersion,
  type UpdateCheckState,
} from './utils/updateChecker';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [customExercises, setCustomExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetricEntry[]>([]);

  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(() =>
    loadActiveWorkoutDraft(),
  );
  const [workoutViewOpen, setWorkoutViewOpen] = useState(false);
  const [pendingSummary, setPendingSummary] = useState<{
    session: WorkoutSession;
    prs: DetectedPR[];
  } | null>(null);
  const [showGlobalWizard, setShowGlobalWizard] = useState(false);
  const [updateState, setUpdateState] = useState<UpdateCheckState>({
    status: 'idle',
    currentVersion: APP_VERSION,
    latest: null,
    checkedAt: null,
  });
  const [dismissedUpdateVer, setDismissedUpdateVer] = useState<string | null>(() =>
    getDismissedUpdateVersion(),
  );

  const runUpdateCheck = useCallback(async (force: boolean) => {
    setUpdateState((prev) => ({ ...prev, status: 'checking', errorMessage: null }));
    const result = await checkForAppUpdate({ force });
    setUpdateState(result);
  }, []);

  useEffect(() => {
    void runUpdateCheck(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void runUpdateCheck(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [runUpdateCheck]);

  const allExercises = useMemo(
    () => mergeExercises(customExercises),
    [customExercises],
  );

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const loadAppState = useCallback(async () => {
    const [loadedSettings, loadedRoutines, loadedCustom, loadedSessions, loadedBody] =
      await Promise.all([
        ensureSettings(),
        ensureDefaultRoutines(),
        db.exercises.toArray(),
        db.sessions.toArray(),
        db.bodyMetrics.toArray(),
      ]);

    setSettings(loadedSettings);
    setRoutines(loadedRoutines);
    setCustomExercises(loadedCustom);
    setSessions(loadedSessions);
    setBodyMetrics(loadedBody);
  }, []);

  useEffect(() => {
    void loadAppState();
  }, [loadAppState]);

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#141720' : '#f3f5fa');
    }
    void syncNativeStatusBar(settings.theme);
  }, [settings]);

  const handleDraftChange = useCallback(
    (updater: ActiveWorkoutDraft | ((prev: ActiveWorkoutDraft) => ActiveWorkoutDraft)) => {
      setActiveDraft((prev) => {
        const next =
          typeof updater === 'function'
            ? prev
              ? updater(prev)
              : null
            : updater;
        if (next) {
          saveActiveWorkoutDraft(next);
        }
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab, workoutViewOpen]);

  const handleUpdateSettings = async (patch: Partial<Omit<UserSettings, 'id'>>) => {
    const updated = await updateSettings(patch);
    setSettings(updated);
  };

  const handleEnvironmentChange = async (env: EnvironmentType) => {
    if (!settings || settings.activeEnvironment === env) return;
    await triggerHapticTap(settings.hapticsEnabled);
    await handleUpdateSettings({ activeEnvironment: env });
  };

  const startRoutineWorkout = (routine: Routine) => {
    if (!settings) return;
    if (activeDraft) {
      if (
        !window.confirm(
          'Ya tienes un entrenamiento en curso. ¿Quieres descartarlo e iniciar esta rutina?',
        )
      ) {
        setWorkoutViewOpen(true);
        return;
      }
    }

    const env: EnvironmentType =
      routine.environment === 'both' ? settings.activeEnvironment : routine.environment;

    const restMap: Record<string, number> = {};
    const exerciseLogs: WorkoutExerciseLog[] = routine.exercises.map((item, idx) => {
      const meta = exercisesById.get(item.exerciseId);
      const prevSets = getPreviousExercisePerformance(item.exerciseId, sessions);
      const logId = `wl-${Date.now()}-${idx}`;
      restMap[logId] = item.restSeconds ?? settings.defaultRestSeconds;

      const sets: SetEntry[] = Array.from({ length: Math.max(1, item.targetSets) }, (_, sIdx) => ({
        id: `st-${Date.now()}-${idx}-${sIdx}`,
        type: 'normal',
        weightKg: prevSets[sIdx]?.weightKg ?? null,
        reps: prevSets[sIdx]?.reps ?? null,
        durationSec:
          prevSets[sIdx]?.durationSec ?? item.targetDurationSec ?? null,
        distanceKm: prevSets[sIdx]?.distanceKm ?? null,
        completed: false,
      }));

      return {
        id: logId,
        exerciseId: item.exerciseId,
        exerciseNameSnapshot: meta?.name ?? item.exerciseId,
        supersetGroup: item.supersetGroup ?? null,
        notes: item.notes,
        sets,
      };
    });

    const draft: ActiveWorkoutDraft = {
      session: {
        id: `ws-${Date.now()}`,
        routineId: routine.id,
        routineName: routine.name,
        environment: env,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        durationSec: 0,
        exercises: exerciseLogs,
      },
      restSecondsByExerciseLogId: restMap,
      restEndsAtMs: null,
      restTotalSec: 0,
      restExerciseName: '',
    };

    handleDraftChange(draft);
    setWorkoutViewOpen(true);
  };

  const startFreeWorkout = () => {
    if (!settings) return;
    if (activeDraft) {
      if (
        !window.confirm(
          'Ya tienes un entrenamiento en curso. ¿Quieres descartarlo e iniciar una sesión libre?',
        )
      ) {
        setWorkoutViewOpen(true);
        return;
      }
    }

    const draft: ActiveWorkoutDraft = {
      session: {
        id: `ws-${Date.now()}`,
        routineId: null,
        routineName: `Sesión libre (${settings.activeEnvironment === 'home' ? 'Casa' : 'Gimnasio'})`,
        environment: settings.activeEnvironment,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        durationSec: 0,
        exercises: [],
      },
      restSecondsByExerciseLogId: {},
      restEndsAtMs: null,
      restTotalSec: 0,
      restExerciseName: '',
    };

    handleDraftChange(draft);
    setWorkoutViewOpen(true);
  };

  const handleFinishWorkout = (completedSession: WorkoutSession) => {
    const { sessionWithPRs, prs } = detectAndMarkSessionPRs(
      completedSession,
      sessions,
      exercisesById,
    );
    setPendingSummary({ session: sessionWithPRs, prs });
  };

  const handleConfirmSaveWorkout = async (finalSession: WorkoutSession) => {
    await saveSession(finalSession);
    clearActiveWorkoutDraft();
    setActiveDraft(null);
    setWorkoutViewOpen(false);
    setPendingSummary(null);
    await triggerHapticSuccess(settings?.hapticsEnabled ?? true);
    await loadAppState();
    setActiveTab('progress');
  };

  const handleDiscardWorkout = () => {
    clearActiveWorkoutDraft();
    setActiveDraft(null);
    setWorkoutViewOpen(false);
    setPendingSummary(null);
  };

  const handleApplyGeneratedPlan = async (options: {
    routines: Routine[];
    mode: 'append' | 'replace_env';
    updateWeeklyGoalDays?: number;
    targetEnvironments: EnvironmentType[];
  }) => {
    await applyGeneratedPlan(
      options.routines,
      options.mode,
      options.targetEnvironments,
    );
    if (options.updateWeeklyGoalDays) {
      await handleUpdateSettings({ weeklyGoalDays: options.updateWeeklyGoalDays });
    }
    await loadAppState();
  };

  if (!settings) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#141720] text-slate-300">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
          <p className="mt-3 text-xs tracking-wide text-slate-400">Cargando Cel-gym...</p>
        </div>
      </div>
    );
  }

  // Fullscreen Active Workout View
  if (workoutViewOpen && activeDraft) {
    return (
      <>
        <ActiveWorkoutView
          draft={activeDraft}
          settings={settings}
          allExercises={allExercises}
          priorSessions={sessions}
          onChangeDraft={handleDraftChange}
          onMinimize={() => setWorkoutViewOpen(false)}
          onFinish={handleFinishWorkout}
          onDiscard={handleDiscardWorkout}
        />
        {pendingSummary && (
          <WorkoutSummaryModal
            session={pendingSummary.session}
            prs={pendingSummary.prs}
            onConfirmSave={handleConfirmSaveWorkout}
            onCancelBack={() => setPendingSummary(null)}
          />
        )}
      </>
    );
  }

  const hasUpdateAvailable =
    updateState.status === 'update_available' && updateState.latest != null;
  const showUpdateBanner =
    hasUpdateAvailable &&
    updateState.latest != null &&
    dismissedUpdateVer !== updateState.latest.version;

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={(tab) => {
        void triggerHapticTap(settings.hapticsEnabled);
        setActiveTab(tab);
      }}
      settings={settings}
      onEnvironmentChange={(env) => void handleEnvironmentChange(env)}
      hasUpdateAvailable={hasUpdateAvailable}
    >
      {showUpdateBanner && updateState.latest && (
        <UpdateBanner
          currentVersion={updateState.currentVersion}
          release={updateState.latest}
          environment={settings.activeEnvironment}
          onDismiss={() => {
            if (!updateState.latest) return;
            dismissUpdateVersion(updateState.latest.version);
            setDismissedUpdateVer(updateState.latest.version);
          }}
        />
      )}
      {activeTab === 'today' && (
        <TodayPage
          settings={settings}
          routines={routines}
          sessions={sessions}
          allExercises={allExercises}
          hasActiveDraft={Boolean(activeDraft)}
          activeDraftName={activeDraft?.session.routineName}
          onResumeDraft={() => setWorkoutViewOpen(true)}
          onStartRoutine={startRoutineWorkout}
          onStartFreeWorkout={startFreeWorkout}
          onOpenSurveyWizard={() => setShowGlobalWizard(true)}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'routines' && (
        <RoutinesPage
          settings={settings}
          routines={routines}
          allExercises={allExercises}
          onSaveRoutine={async (r) => {
            await saveRoutine(r);
            await loadAppState();
          }}
          onApplyGeneratedPlan={handleApplyGeneratedPlan}
          onDeleteRoutine={async (id) => {
            await deleteRoutine(id);
            await loadAppState();
          }}
          onStartRoutine={startRoutineWorkout}
          onStartFreeWorkout={startFreeWorkout}
        />
      )}

      {activeTab === 'exercises' && (
        <ExercisesPage
          settings={settings}
          allExercises={allExercises}
          onSaveCustomExercise={async (ex) => {
            await saveCustomExercise(ex);
            await loadAppState();
          }}
          onDeleteCustomExercise={async (id) => {
            await deleteCustomExercise(id);
            await loadAppState();
          }}
        />
      )}

      {activeTab === 'progress' && (
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-16 text-xs text-slate-400">
              Cargando estadísticas...
            </div>
          }
        >
          <ProgressPage
            settings={settings}
            sessions={sessions}
            allExercises={allExercises}
            bodyMetrics={bodyMetrics}
            onDeleteSession={async (id) => {
              await deleteSession(id);
              await loadAppState();
            }}
            onSaveBodyMetric={async (entry) => {
              await saveBodyMetric(entry);
              await loadAppState();
            }}
            onDeleteBodyMetric={async (id) => {
              await deleteBodyMetric(id);
              await loadAppState();
            }}
          />
        </Suspense>
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          settings={settings}
          sessions={sessions}
          updateState={updateState}
          onCheckUpdates={runUpdateCheck}
          onUpdateSettings={handleUpdateSettings}
          onReloadAll={loadAppState}
        />
      )}
      {showGlobalWizard && (
        <RoutineWizardModal
          defaultEnvironment={settings.activeEnvironment}
          defaultWeeklyGoal={settings.weeklyGoalDays}
          allExercises={allExercises}
          homeEquipment={settings.homeEquipment}
          gymEquipment={settings.gymEquipment}
          onClose={() => setShowGlobalWizard(false)}
          onApplyPlan={async (options) => {
            await handleApplyGeneratedPlan(options);
            setShowGlobalWizard(false);
            setActiveTab('routines');
          }}
        />
      )}
    </Layout>
  );
}

export default App;
