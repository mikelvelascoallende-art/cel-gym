import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Dumbbell,
  Home,
  Sparkles,
} from 'lucide-react';
import { getEquipmentLabel } from '../data/equipment';
import type { TabId } from '../components/Layout';
import type { UserSettings } from '../types/models';

interface TodayPageProps {
  settings: UserSettings;
  sessionCountThisWeek: number;
  onNavigate: (tab: TabId) => void;
}

export function TodayPage({
  settings,
  sessionCountThisWeek,
  onNavigate,
}: TodayPageProps) {
  const isHome = settings.activeEnvironment === 'home';
  const activeEquipment = isHome ? settings.homeEquipment : settings.gymEquipment;
  const progressPct = Math.min(
    100,
    Math.round((sessionCountThisWeek / Math.max(1, settings.weeklyGoalDays)) * 100),
  );

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section
        className={`relative overflow-hidden rounded-2xl border p-5 ${
          isHome
            ? 'border-sky-500/30 bg-gradient-to-br from-sky-500/15 via-slate-900/5 to-transparent dark:from-sky-500/15 dark:via-slate-900 dark:to-slate-950'
            : 'border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 via-slate-900/5 to-transparent dark:from-emerald-500/15 dark:via-slate-900 dark:to-slate-950'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isHome
                  ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                  : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {isHome ? <Home className="h-3.5 w-3.5" /> : <Dumbbell className="h-3.5 w-3.5" />}
              Modo {isHome ? 'Casa' : 'Gimnasio'} activo
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              Listo para entrenar, {settings.userName}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isHome
                ? `Equipamiento disponible en casa: ${activeEquipment.length} tipos configurados.`
                : `Acceso completo configurado (${activeEquipment.length} tipos de equipamiento).`}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {activeEquipment.slice(0, 6).map((eq) => (
            <span
              key={eq}
              className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900/80 dark:text-slate-300 dark:ring-slate-800"
            >
              {getEquipmentLabel(eq)}
            </span>
          ))}
          {activeEquipment.length > 6 && (
            <span className="rounded-lg bg-white/60 px-2.5 py-1 text-xs font-medium text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              +{activeEquipment.length - 6} más
            </span>
          )}
        </div>
      </section>

      {/* Weekly Habit Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Objetivo semanal</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rotación flexible sin días rígidos
              </p>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <span className="text-2xl font-bold">{sessionCountThisWeek}</span>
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
      </section>

      {/* Quick Actions */}
      <section className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('exercises')}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-500/50 active:scale-[0.99] dark:border-slate-800/90 dark:bg-slate-900/70"
        >
          <div>
            <p className="text-sm font-semibold">Explorar catálogo técnico</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Vista previa de fichas y filtro Casa/Gimnasio
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-sky-500/50 active:scale-[0.99] dark:border-slate-800/90 dark:bg-slate-900/70"
        >
          <div>
            <p className="text-sm font-semibold">Personalizar perfil y material</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Configura nombre, tema, descanso y copias JSON
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-400" />
        </button>
      </section>

      {/* Roadmap Status Card (Phase 1 transparency) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-emerald-500" />
          <span>Estado de construcción · Cel-gym v0.1.0</span>
        </div>
        <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <li className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Fase 1 activa: arquitectura offline IndexedDB, 5 pestañas, perfil Casa/Gimnasio y pipeline APK.</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
            <span>Fase 2 siguiente: catálogo completo (~250–350 ejercicios), mapa muscular SVG e imágenes WebP offline.</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
            <span>Fase 3: constructor de rutinas, plantillas Casa/Gimnasio y entrenamiento en vivo con temporizador nativo.</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
            <span>Fase 4: gráficas de progreso, PRs automáticos, mapa de calor anual y métricas corporales.</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
