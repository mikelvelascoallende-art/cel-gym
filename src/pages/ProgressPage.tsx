import { Activity, Award, Calendar, Scale, TrendingUp } from 'lucide-react';

interface ProgressPageProps {
  totalSessions: number;
}

export function ProgressPage({ totalSessions }: ProgressPageProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Progreso y estadísticas</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Panel completo sin límites ni suscripciones · Se poblará en Fase 3 y Fase 4.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={Calendar} label="Sesiones" value={String(totalSessions)} />
        <StatTile icon={Award} label="Récords (PR)" value="0" />
        <StatTile icon={TrendingUp} label="Racha semanal" value="0 sem" />
        <StatTile icon={Scale} label="Peso corporal" value="—" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-emerald-500" />
            <span>Mapa de calor anual y evolución por ejercicio</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            En la Fase 4 verás aquí tu constancia anual por días, gráficas interactivas de peso máximo, 1RM estimado, volumen por sesión y tiempo máximo en isométricos.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Scale className="h-4 w-4 text-sky-500" />
            <span>Equilibrio muscular y medidas opcionales</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Mapa anatómico semanal coloreado según tus series efectivas por grupo muscular, más seguimiento opcional de peso corporal y medidas exportables a CSV/JSON.
          </p>
        </div>
      </div>
    </div>
  );
}

interface StatTileProps {
  icon: typeof Calendar;
  label: string;
  value: string;
}

function StatTile({ icon: Icon, label, value }: StatTileProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
      <Icon className="h-4 w-4 text-emerald-500" />
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
