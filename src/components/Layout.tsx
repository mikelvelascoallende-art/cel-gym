import type { ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Dumbbell,
  Flame,
  Home,
  Settings,
} from 'lucide-react';
import type { EnvironmentType, UserSettings } from '../types/models';

export type TabId = 'today' | 'routines' | 'exercises' | 'progress' | 'settings';

interface NavItem {
  id: TabId;
  label: string;
  icon: typeof Flame;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Hoy', icon: Flame },
  { id: 'routines', label: 'Rutinas', icon: ClipboardList },
  { id: 'exercises', label: 'Ejercicios', icon: BookOpen },
  { id: 'progress', label: 'Progreso', icon: BarChart3 },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  settings: UserSettings;
  onEnvironmentChange: (env: EnvironmentType) => void;
  children: ReactNode;
}

export function Layout({
  activeTab,
  onTabChange,
  settings,
  onEnvironmentChange,
  children,
}: LayoutProps) {
  const isHome = settings.activeEnvironment === 'home';

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 dark:md:border-slate-800/80 md:bg-white dark:md:bg-slate-950/90 md:px-4 md:py-6 md:sticky md:top-0 md:h-dvh">
        <div className="mb-6 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Cel-gym</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Entreno personal offline
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Entorno activo
          </p>
          <EnvironmentToggle
            environment={settings.activeEnvironment}
            onChange={onEnvironmentChange}
            fullWidth
          />
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? isHome
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            Perfil: {settings.userName}
          </p>
          <p className="mt-0.5">v1.1.0 · Offline</p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-dvh min-w-0 max-w-full flex-1 flex-col overflow-x-clip">
        {/* Mobile Header */}
        <header className="pt-safe sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 pb-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">Cel-gym</span>
              <span className="block text-[11px] leading-none text-slate-500 dark:text-slate-400">
                {settings.userName}
              </span>
            </div>
          </div>

          <EnvironmentToggle
            environment={settings.activeEnvironment}
            onChange={onEnvironmentChange}
          />
        </header>

        {/* Scrollable Content */}
        <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 overflow-x-clip px-4 pt-5 pb-24 md:px-8 md:py-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navegación principal"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 md:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-medium transition active:scale-95 ${
                    active
                      ? isHome
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 transition-transform ${active ? 'scale-110' : ''}`}
                    strokeWidth={active ? 2.4 : 1.9}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

interface EnvironmentToggleProps {
  environment: EnvironmentType;
  onChange: (env: EnvironmentType) => void;
  fullWidth?: boolean;
}

function EnvironmentToggle({ environment, onChange, fullWidth }: EnvironmentToggleProps) {
  return (
    <div
      className={`inline-flex rounded-xl bg-slate-200/80 p-1 dark:bg-slate-900 ${
        fullWidth ? 'w-full' : ''
      }`}
      role="group"
      aria-label="Seleccionar entorno de entrenamiento"
    >
      <button
        type="button"
        onClick={() => onChange('home')}
        className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
          fullWidth ? 'flex-1' : ''
        } ${
          environment === 'home'
            ? 'bg-sky-500 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Home className="h-3.5 w-3.5" />
        <span>Casa</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('gym')}
        className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
          fullWidth ? 'flex-1' : ''
        } ${
          environment === 'gym'
            ? 'bg-emerald-500 text-slate-950 shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Dumbbell className="h-3.5 w-3.5" />
        <span>Gimnasio</span>
      </button>
    </div>
  );
}
