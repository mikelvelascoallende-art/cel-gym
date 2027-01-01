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
import { APP_VERSION } from '../utils/appVersion';
import { getEnvTheme } from '../utils/theme';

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
  hasUpdateAvailable?: boolean;
  children: ReactNode;
}

export function Layout({
  activeTab,
  onTabChange,
  settings,
  onEnvironmentChange,
  hasUpdateAvailable = false,
  children,
}: LayoutProps) {
  const theme = getEnvTheme(settings.activeEnvironment);

  return (
    <div
      className={`min-h-dvh w-full max-w-full overflow-x-clip text-slate-900 transition-colors duration-300 dark:text-slate-100 md:flex ${theme.bgClass}`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:flex-col md:border-r md:border-slate-200/80 md:bg-white/75 md:px-4 md:py-6 md:backdrop-blur-xl dark:md:border-white/[0.08] dark:md:bg-[#181c28]/80">
        <div className="mb-6 flex items-center gap-3 px-2">
          <BrandMark isHome={theme.isHome} />
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">
              Cel<span className={theme.accentText}>▸</span>gym
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Offline · {settings.userName}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p className="mb-2 px-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Entorno activo
          </p>
          <EnvironmentToggle
            environment={settings.activeEnvironment}
            onChange={onEnvironmentChange}
            fullWidth
          />
        </div>

        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                  active
                    ? theme.pillActiveClass
                    : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 1.9} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === 'settings' && hasUpdateAvailable && (
                  <span
                    title="Nueva versión disponible"
                    className="h-2 w-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/60"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="glass-card mt-4 rounded-2xl p-3 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            {settings.userName}
          </p>
          <p className="mt-0.5 text-[11px]">v{APP_VERSION} · Liquid Glass</p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-dvh min-w-0 max-w-full flex-1 flex-col overflow-x-clip">
        {/* Mobile Header (Garraio clean glass top bar) */}
        <header className="pt-safe sticky top-0 z-20 flex items-center justify-between gap-2 px-4 pb-3 backdrop-blur-md md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark isHome={theme.isHome} small />
            <div className="min-w-0">
              <span className="text-base font-extrabold tracking-tight">
                Cel<span className={theme.accentText}>▸</span>gym
              </span>
            </div>
          </div>

          <EnvironmentToggle
            environment={settings.activeEnvironment}
            onChange={onEnvironmentChange}
          />
        </header>

        {/* Scrollable Content (extra bottom padding for floating pill dock) */}
        <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 overflow-x-clip px-4 pt-2 pb-28 md:px-8 md:py-8">
          {children}
        </main>

        {/* Mobile Floating Glass Pill Dock (Garraio signature) */}
        <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pt-2 md:hidden">
          <nav
            aria-label="Navegación principal"
            className="glass-dock pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center gap-0.5 rounded-full p-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-semibold transition-all duration-200 active:scale-95 ${
                    active
                      ? theme.pillActiveClass
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="relative inline-flex">
                    <Icon
                      className={`h-[18px] w-[18px] transition-transform ${active ? 'scale-105' : ''}`}
                      strokeWidth={active ? 2.4 : 1.9}
                    />
                    {item.id === 'settings' && hasUpdateAvailable && (
                      <span
                        aria-label="Nueva versión disponible"
                        className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#1c212e]"
                      />
                    )}
                  </span>
                  <span className="leading-none">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}

function BrandMark({ isHome, small }: { isHome: boolean; small?: boolean }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl text-white shadow-md ring-1 ring-white/25 transition-colors duration-300 ${
        small ? 'h-9 w-9' : 'h-10 w-10'
      } ${
        isHome
          ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-500/30'
          : 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-500/30'
      }`}
    >
      <Dumbbell className={small ? 'h-4 w-4' : 'h-5 w-5'} />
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
      className={`inline-flex rounded-full border border-slate-300/60 bg-white/70 p-1 backdrop-blur-xl dark:border-white/[0.14] dark:bg-white/[0.07] ${
        fullWidth ? 'w-full' : ''
      }`}
      role="group"
      aria-label="Seleccionar entorno de entrenamiento"
    >
      <button
        type="button"
        onClick={() => onChange('home')}
        className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
          fullWidth ? 'flex-1' : ''
        } ${
          environment === 'home'
            ? 'glass-btn-home'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Home className="h-3.5 w-3.5" />
        <span>Casa</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('gym')}
        className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
          fullWidth ? 'flex-1' : ''
        } ${
          environment === 'gym'
            ? 'glass-btn-gym'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Dumbbell className="h-3.5 w-3.5" />
        <span>Gimnasio</span>
      </button>
    </div>
  );
}
