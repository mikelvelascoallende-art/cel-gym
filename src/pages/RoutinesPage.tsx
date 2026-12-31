import { ClipboardList, Dumbbell, Home, Plus } from 'lucide-react';
import type { UserSettings } from '../types/models';

interface RoutinesPageProps {
  settings: UserSettings;
}

const PLANNED_TEMPLATES = [
  {
    name: 'Torso / Pierna · Gimnasio',
    env: 'gym' as const,
    meta: '4 días sugeridos · Fuerza e hipertrofia',
  },
  {
    name: 'Full Body · Casa (Peso corporal + Bandas)',
    env: 'home' as const,
    meta: '3 días sugeridos · Sin máquinas',
  },
  {
    name: 'Empuje / Tirón / Pierna (PPL)',
    env: 'gym' as const,
    meta: '3–6 días · Rotación flexible',
  },
  {
    name: 'Core y Movilidad · Casa',
    env: 'home' as const,
    meta: '20 min · Esterilla y bandas',
  },
];

export function RoutinesPage({ settings }: RoutinesPageProps) {
  const isHome = settings.activeEnvironment === 'home';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Rutinas</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Entorno activo: {isHome ? 'Casa' : 'Gimnasio'} · Rotación flexible
          </p>
        </div>
        <button
          type="button"
          disabled
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          title="Disponible en Fase 3"
        >
          <Plus className="h-4 w-4" />
          Nueva rutina (Fase 3)
        </button>
      </div>

      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
          <ClipboardList className="h-4 w-4 text-emerald-500" />
          <span>Plantillas previstas para la Fase 3 (totalmente editables y compartibles)</span>
        </div>
        <p className="mt-1">
          Incluirá constructor de rutinas propias, sustitución rápida Casa ↔ Gimnasio en vivo y exportación individual de rutinas para compartir con tu hermano sin mezclar historiales.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {PLANNED_TEMPLATES.map((tpl) => (
          <article
            key={tpl.name}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                  tpl.env === 'home'
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {tpl.env === 'home' ? (
                  <Home className="h-3 w-3" />
                ) : (
                  <Dumbbell className="h-3 w-3" />
                )}
                {tpl.env === 'home' ? 'Casa' : 'Gimnasio'}
              </span>
              <span className="text-[11px] text-slate-400">Fase 3</span>
            </div>
            <h3 className="mt-2.5 text-sm font-semibold">{tpl.name}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{tpl.meta}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
