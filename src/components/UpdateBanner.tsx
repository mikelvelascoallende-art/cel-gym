import { Download, ExternalLink, Sparkles, X } from 'lucide-react';
import type { EnvironmentType } from '../types/models';
import { getEnvTheme } from '../utils/theme';
import { formatApkSize, type ReleaseMetadata } from '../utils/updateChecker';

interface UpdateBannerProps {
  currentVersion: string;
  release: ReleaseMetadata;
  environment: EnvironmentType;
  onDismiss: () => void;
}

export function UpdateBanner({
  currentVersion,
  release,
  environment,
  onDismiss,
}: UpdateBannerProps) {
  const theme = getEnvTheme(environment);
  const sizeLabel = formatApkSize(release.apkSizeBytes);

  return (
    <aside
      role="status"
      aria-live="polite"
      className={`glass-card mb-4 overflow-hidden rounded-[22px] p-3.5 ring-1 transition-all ${
        theme.isHome ? 'ring-emerald-400/35' : 'ring-rose-400/35'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${theme.badgeClass}`}
        >
          <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-extrabold leading-tight">
                Nueva versión v{release.version} disponible
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Instalada: v{currentVersion}
                {sizeLabel ? ` · ${sizeLabel}` : ''} · Conserva todos tus datos
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Ocultar aviso de actualización"
              className="shrink-0 rounded-full p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <a
              href={release.apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Descargar APK</span>
            </a>

            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn-neutral inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition active:scale-95"
            >
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              <span>Ver cambios</span>
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
