import { useCallback, useEffect, useState } from 'react';
import { Layout, type TabId } from './components/Layout';
import { db, ensureSettings, updateSettings } from './db/database';
import { ExercisesPage } from './pages/ExercisesPage';
import { ProgressPage } from './pages/ProgressPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';
import type { EnvironmentType, UserSettings } from './types/models';
import { syncNativeStatusBar, triggerHapticTap } from './utils/native';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [totalSessions, setTotalSessions] = useState(0);
  const [sessionsThisWeek, setSessionsThisWeek] = useState(0);

  const loadAppState = useCallback(async () => {
    const loadedSettings = await ensureSettings();
    const allSessions = await db.sessions.toArray();
    const startOfWeek = getStartOfIsoWeek(new Date());
    const weekly = allSessions.filter((s) => new Date(s.startedAt) >= startOfWeek).length;

    setSettings(loadedSettings);
    setTotalSessions(allSessions.length);
    setSessionsThisWeek(weekly);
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
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#090d16' : '#f8fafc');
    }
    void syncNativeStatusBar(settings.theme);
  }, [settings]);

  const handleUpdateSettings = async (patch: Partial<Omit<UserSettings, 'id'>>) => {
    const updated = await updateSettings(patch);
    setSettings(updated);
  };

  const handleEnvironmentChange = async (env: EnvironmentType) => {
    if (!settings || settings.activeEnvironment === env) return;
    await triggerHapticTap(settings.hapticsEnabled);
    await handleUpdateSettings({ activeEnvironment: env });
  };

  if (!settings) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 text-slate-300">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="mt-3 text-xs tracking-wide text-slate-400">Cargando Cel-gym...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={(tab) => {
        void triggerHapticTap(settings.hapticsEnabled);
        setActiveTab(tab);
      }}
      settings={settings}
      onEnvironmentChange={(env) => void handleEnvironmentChange(env)}
    >
      {activeTab === 'today' && (
        <TodayPage
          settings={settings}
          sessionCountThisWeek={sessionsThisWeek}
          onNavigate={setActiveTab}
        />
      )}
      {activeTab === 'routines' && <RoutinesPage settings={settings} />}
      {activeTab === 'exercises' && <ExercisesPage settings={settings} />}
      {activeTab === 'progress' && <ProgressPage totalSessions={totalSessions} />}
      {activeTab === 'settings' && (
        <SettingsPage
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onBackupRestored={loadAppState}
        />
      )}
    </Layout>
  );
}

function getStartOfIsoWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export default App;
