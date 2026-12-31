import { useState } from 'react';
import { Award, CheckCircle2, Clock, Dumbbell, Flame } from 'lucide-react';
import type { WorkoutSession } from '../types/models';
import {
  computeSessionCompletedSets,
  computeSessionVolume,
  type DetectedPR,
  formatDurationCompact,
} from '../utils/stats';

interface WorkoutSummaryModalProps {
  session: WorkoutSession;
  prs: DetectedPR[];
  onConfirmSave: (finalSession: WorkoutSession) => Promise<void>;
  onCancelBack: () => void;
}

export function WorkoutSummaryModal({
  session,
  prs,
  onConfirmSave,
  onCancelBack,
}: WorkoutSummaryModalProps) {
  const [notes, setNotes] = useState(session.notes ?? '');
  const [saving, setSaving] = useState(false);

  const completedSets = computeSessionCompletedSets(session);
  const volumeKg = computeSessionVolume(session);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onConfirmSave({
        ...session,
        notes: notes.trim() || undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Resumen de entrenamiento"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="bg-gradient-to-br from-emerald-500/20 via-emerald-500/5 to-transparent p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold">¡Entrenamiento completado!</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {session.routineName} · {session.environment === 'home' ? 'Casa' : 'Gimnasio'}
          </p>
        </div>

        <div className="space-y-4 p-5">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-900">
              <Clock className="mx-auto h-4 w-4 text-emerald-500" />
              <p className="mt-1 text-base font-bold tabular-nums">
                {formatDurationCompact(session.durationSec)}
              </p>
              <p className="text-[10px] text-slate-500">Duración</p>
            </div>
            <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-900">
              <Flame className="mx-auto h-4 w-4 text-sky-500" />
              <p className="mt-1 text-base font-bold tabular-nums">{completedSets}</p>
              <p className="text-[10px] text-slate-500">Series</p>
            </div>
            <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-900">
              <Dumbbell className="mx-auto h-4 w-4 text-amber-500" />
              <p className="mt-1 text-base font-bold tabular-nums">
                {volumeKg.toLocaleString('es-ES')}
              </p>
              <p className="text-[10px] text-slate-500">kg volumen</p>
            </div>
          </div>

          {/* Detected PRs */}
          {prs.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase dark:text-amber-300">
                <Award className="h-4 w-4" />
                <span>
                  {prs.length} {prs.length === 1 ? 'nuevo récord personal' : 'nuevos récords personales'}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {prs.map((pr, i) => (
                  <li key={`${pr.exerciseId}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{pr.exerciseName}</span>
                    <span className="shrink-0 rounded-md bg-amber-500/20 px-2 py-0.5 font-bold text-amber-700 tabular-nums dark:text-amber-200">
                      {pr.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Session Notes */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Notas de la sesión (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sensaciones, fatiga, sueño, ajustes para la próxima..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onCancelBack}
              disabled={saving}
              className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-800"
            >
              Volver
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="min-h-11 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400 active:scale-95 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Guardar entrenamiento'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
