import type { EnvironmentType, MuscleGroup } from '../types/models';

export interface EnvTheme {
  isHome: boolean;
  label: string;
  glassBtnClass: string;
  heroCardClass: string;
  bgClass: string;
  pillActiveClass: string;
  badgeClass: string;
  accentText: string;
  accentBg: string;
  accentHex: string;
  ringAccent: string;
  sliderAccent: string;
}

export function getEnvTheme(env: EnvironmentType): EnvTheme {
  if (env === 'home') {
    return {
      isHome: true,
      label: 'Casa',
      glassBtnClass: 'glass-btn-home',
      heroCardClass: 'hero-card-home',
      bgClass: 'cel-bg-home',
      pillActiveClass:
        'bg-emerald-500/25 text-emerald-700 ring-1 ring-emerald-400/50 dark:bg-emerald-400/22 dark:text-emerald-200 dark:ring-emerald-300/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]',
      badgeClass: 'bg-emerald-500/18 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      accentBg: 'bg-emerald-500',
      accentHex: '#10b981',
      ringAccent: 'focus:border-emerald-500',
      sliderAccent: 'accent-emerald-500',
    };
  }

  return {
    isHome: false,
    label: 'Gimnasio',
    glassBtnClass: 'glass-btn-gym',
    heroCardClass: 'hero-card-gym',
    bgClass: 'cel-bg-gym',
    pillActiveClass:
      'bg-rose-500/25 text-rose-700 ring-1 ring-rose-400/50 dark:bg-rose-500/25 dark:text-rose-200 dark:ring-rose-300/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]',
    badgeClass: 'bg-rose-500/18 text-rose-700 ring-1 ring-rose-500/30 dark:text-rose-300',
    accentText: 'text-rose-600 dark:text-rose-400',
    accentBg: 'bg-rose-500',
    accentHex: '#f43f5e',
    ringAccent: 'focus:border-rose-500',
    sliderAccent: 'accent-rose-500',
  };
}

/**
 * Transit-line inspired color coding per muscle group (Garraio L1/C3/T1 style)
 * so exercises and routines are scannable at a single glance.
 */
export const MUSCLE_BADGE_CLASSES: Record<MuscleGroup, string> = {
  chest: 'bg-rose-500/20 text-rose-700 ring-1 ring-rose-500/30 dark:text-rose-300',
  lats: 'bg-blue-500/20 text-blue-700 ring-1 ring-blue-500/30 dark:text-blue-300',
  upper_back: 'bg-sky-500/20 text-sky-700 ring-1 ring-sky-500/30 dark:text-sky-300',
  lower_back: 'bg-indigo-500/20 text-indigo-700 ring-1 ring-indigo-500/30 dark:text-indigo-300',
  shoulders: 'bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300',
  biceps: 'bg-violet-500/20 text-violet-700 ring-1 ring-violet-500/30 dark:text-violet-300',
  triceps: 'bg-fuchsia-500/20 text-fuchsia-700 ring-1 ring-fuchsia-500/30 dark:text-fuchsia-300',
  forearms: 'bg-purple-500/20 text-purple-700 ring-1 ring-purple-500/30 dark:text-purple-300',
  quads: 'bg-orange-500/20 text-orange-700 ring-1 ring-orange-500/30 dark:text-orange-300',
  hamstrings: 'bg-orange-600/20 text-orange-800 ring-1 ring-orange-500/30 dark:text-orange-200',
  glutes: 'bg-pink-500/20 text-pink-700 ring-1 ring-pink-500/30 dark:text-pink-300',
  calves: 'bg-yellow-500/20 text-yellow-700 ring-1 ring-yellow-500/30 dark:text-yellow-300',
  core: 'bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300',
  full_body: 'bg-teal-500/20 text-teal-700 ring-1 ring-teal-500/30 dark:text-teal-300',
};

export function getTimeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 13) return 'Buenos días';
  if (hour >= 13 && hour < 21) return 'Buenas tardes';
  return 'Buenas noches';
}

export function formatLongSpanishDate(date = new Date()): string {
  const raw = date.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
