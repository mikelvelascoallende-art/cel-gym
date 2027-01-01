import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Dumbbell,
  ExternalLink,
  FileSpreadsheet,
  Home,
  Moon,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_GYM_EQUIPMENT,
  DEFAULT_HOME_EQUIPMENT,
  EQUIPMENT_CATALOG,
} from '../data/equipment';
import {
  buildBackupPayload,
  restoreBackupPayload,
  restoreDefaultTemplates,
} from '../db/database';
import type {
  BackupPayload,
  EquipmentId,
  UserSettings,
  WorkoutSession,
} from '../types/models';
import {
  exportJsonBackup,
  isNativeAndroid,
  triggerHapticSuccess,
  triggerHapticTap,
} from '../utils/native';
import { exportCsvFile } from '../utils/routineShare';
import { exportSessionsToCsv, formatIsoDateLocal } from '../utils/stats';

import { APP_VERSION, RELEASES_PAGE_URL } from '../utils/appVersion';
import { getEnvTheme } from '../utils/theme';
import { formatApkSize, type UpdateCheckState } from '../utils/updateChecker';

interface SettingsPageProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  updateState: UpdateCheckState;
  onCheckUpdates: (force: boolean) => Promise<void>;
  onUpdateSettings: (patch: Partial<Omit<UserSettings, 'id'>>) => Promise<void>;
  onReloadAll: () => Promise<void>;
}

export function SettingsPage({
  settings,
  sessions,
  updateState,
  onCheckUpdates,
  onUpdateSettings,
  onReloadAll,
}: SettingsPageProps) {
  const [nameInput, setNameInput] = useState(settings.userName);
  const [equipmentTab, setEquipmentTab] = useState<'home' | 'gym'>('home');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedEquipment =
    equipmentTab === 'home' ? settings.homeEquipment : settings.gymEquipment;
  const theme = getEnvTheme(settings.activeEnvironment);

  const showNotice = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
  };

  const showError = (msg: string) => {
    setStatusMessage(null);
    setErrorMessage(msg);
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim() || 'Atleta';
    setNameInput(trimmed);
    await onUpdateSettings({ userName: trimmed });
    await triggerHapticTap(settings.hapticsEnabled);
    showNotice(`Perfil actualizado a "${trimmed}".`);
  };

  const handleToggleEquipment = async (id: EquipmentId) => {
    if (id === 'bodyweight') return;
    const exists = selectedEquipment.includes(id);
    const nextList = exists
      ? selectedEquipment.filter((item) => item !== id)
      : [...selectedEquipment, id];

    await onUpdateSettings(
      equipmentTab === 'home' ? { homeEquipment: nextList } : { gymEquipment: nextList },
    );
    await triggerHapticTap(settings.hapticsEnabled);
  };

  const handleResetEquipment = async () => {
    await onUpdateSettings(
      equipmentTab === 'home'
        ? { homeEquipment: [...DEFAULT_HOME_EQUIPMENT] }
        : { gymEquipment: [...DEFAULT_GYM_EQUIPMENT] },
    );
    showNotice(
      `Equipamiento de ${equipmentTab === 'home' ? 'Casa' : 'Gimnasio'} restablecido.`,
    );
  };

  const handleRestoreTemplates = async () => {
    await restoreDefaultTemplates();
    await onReloadAll();
    showNotice('Plantillas iniciales de Casa y Gimnasio restauradas.');
  };

  const handleExportBackup = async () => {
    try {
      const payload = await buildBackupPayload();
      const result = await exportJsonBackup(payload);
      await triggerHapticSuccess(settings.hapticsEnabled);
      showNotice(result);
    } catch (err) {
      showError(
        err instanceof Error ? err.message : 'No se pudo exportar la copia de seguridad.',
      );
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = exportSessionsToCsv(sessions);
      const stamp = formatIsoDateLocal(new Date());
      const result = await exportCsvFile(csv, `cel-gym-historial-${stamp}.csv`);
      showNotice(result);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo exportar CSV.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await restoreBackupPayload(parsed);
      await onReloadAll();
      await triggerHapticSuccess(settings.hapticsEnabled);
      showNotice(`Copia restaurada correctamente (${file.name}).`);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : 'Archivo JSON inválido o incompatible con Cel-gym.',
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-5 overflow-x-clip">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Ajustes</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configuración local independiente por dispositivo · 100% offline.
        </p>
      </div>

      {statusMessage && (
        <div className="glass-card rounded-2xl border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="glass-card rounded-2xl border-rose-500/35 bg-rose-500/12 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* Profile & Theme */}
      <section className="glass-card space-y-4 rounded-[24px] p-4">
        <h3 className="text-sm font-bold">Perfil y apariencia</h3>

        <div className="space-y-1.5">
          <label htmlFor="userName" className="text-xs text-slate-500 dark:text-slate-400">
            Nombre en este dispositivo
          </label>
          <div className="flex gap-2">
            <input
              id="userName"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveName();
              }}
              className={`min-h-11 flex-1 rounded-full border border-slate-200 bg-white/70 px-4 text-sm outline-none dark:border-white/[0.12] dark:bg-white/[0.06] ${theme.ringAccent}`}
            />
            <button
              type="button"
              onClick={() => void handleSaveName()}
              className={`min-h-11 rounded-full px-5 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
            >
              Guardar
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div>
            <p className="text-sm font-semibold">Tema visual</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grafito oscuro con cristal o modo claro
            </p>
          </div>
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-1 dark:border-white/[0.12] dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                settings.theme === 'dark'
                  ? theme.glassBtnClass
                  : 'text-slate-500'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Oscuro
            </button>
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Claro
            </button>
          </div>
        </div>
      </section>

      {/* Training preferences */}
      <section className="glass-card space-y-4 rounded-[24px] p-4">
        <h3 className="text-sm font-bold">Entrenamiento y avisos</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Objetivo semanal</span>
              <span className="font-bold tabular-nums">{settings.weeklyGoalDays} días/sem</span>
            </div>
            <input
              type="range"
              min={1}
              max={7}
              value={settings.weeklyGoalDays}
              onChange={(e) =>
                void onUpdateSettings({ weeklyGoalDays: Number(e.target.value) })
              }
              className={`w-full ${theme.sliderAccent}`}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Descanso por defecto</span>
              <span className="font-bold tabular-nums">{settings.defaultRestSeconds} s</span>
            </div>
            <input
              type="range"
              min={30}
              max={240}
              step={15}
              value={settings.defaultRestSeconds}
              onChange={(e) =>
                void onUpdateSettings({ defaultRestSeconds: Number(e.target.value) })
              }
              className={`w-full ${theme.sliderAccent}`}
            />
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`flex min-h-11 items-center justify-between rounded-2xl px-4 text-xs font-bold transition active:scale-[0.98] ${
              settings.soundEnabled ? theme.pillActiveClass : 'glass-btn-neutral opacity-75'
            }`}
          >
            <span className="flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              Sonido fin de descanso
            </span>
            <span>{settings.soundEnabled ? 'Activo' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const next = !settings.hapticsEnabled;
              await onUpdateSettings({ hapticsEnabled: next });
              if (next) await triggerHapticSuccess(true);
            }}
            className={`flex min-h-11 items-center justify-between rounded-2xl px-4 text-xs font-bold transition active:scale-[0.98] ${
              settings.hapticsEnabled ? theme.pillActiveClass : 'glass-btn-neutral opacity-75'
            }`}
          >
            <span className="flex items-center gap-2">
              <Vibrate className="h-4 w-4" />
              Vibración háptica
            </span>
            <span>{settings.hapticsEnabled ? 'Activa' : 'Off'}</span>
          </button>
        </div>
      </section>

      {/* Equipment Profile Editor */}
      <section className="glass-card space-y-3 rounded-[24px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">Equipamiento por entorno</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define qué tienes en casa y en tu gimnasio para filtros y sustituciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleResetEquipment()}
            className="glass-btn-neutral inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restablecer
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-full border border-slate-200 bg-slate-100/80 p-1 dark:border-white/[0.12] dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => setEquipmentTab('home')}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition ${
              equipmentTab === 'home'
                ? 'glass-btn-home'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            Casa ({settings.homeEquipment.length})
          </button>
          <button
            type="button"
            onClick={() => setEquipmentTab('gym')}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition ${
              equipmentTab === 'gym'
                ? 'glass-btn-gym'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5" />
            Gimnasio ({settings.gymEquipment.length})
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {EQUIPMENT_CATALOG.map((item) => {
            const active = selectedEquipment.includes(item.id);
            const locked = item.id === 'bodyweight';
            const eqTheme = getEnvTheme(equipmentTab);
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => void handleToggleEquipment(item.id)}
                className={`flex min-h-11 items-center justify-between rounded-2xl px-3.5 text-left text-xs font-semibold transition ${
                  active
                    ? eqTheme.pillActiveClass
                    : 'border border-slate-200/80 bg-slate-50/70 text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400'
                } ${locked ? 'opacity-80' : 'active:scale-[0.98]'}`}
              >
                <span>{item.label}</span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                    active
                      ? equipmentTab === 'home'
                        ? 'border-emerald-400 bg-emerald-500 text-white'
                        : 'border-rose-400 bg-rose-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Backups & Data */}
      <section className="glass-card space-y-3 rounded-[24px] p-4">
        <div>
          <h3 className="text-sm font-bold">Copias de seguridad y datos</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Respalda o transfiere tus datos entre móvil y PC sin servidores externos.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
          >
            <Download className="h-4 w-4" />
            Exportar copia JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="glass-btn-neutral flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition active:scale-95"
          >
            <Upload className="h-4 w-4" />
            Importar copia JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="glass-btn-neutral flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition active:scale-95"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar historial CSV
          </button>

          <button
            type="button"
            onClick={() => void handleRestoreTemplates()}
            className="glass-btn-neutral flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            Restaurar plantillas Casa/Gym
          </button>
        </div>
      </section>

      {/* App Updates */}
      <section className="glass-card space-y-3 rounded-[24px] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
              <span>Actualizaciones de Cel-gym</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Versión instalada: <span className="font-mono font-bold">v{APP_VERSION}</span>
              {updateState.checkedAt && (
                <>
                  {' '}
                  · Comprobado{' '}
                  {new Date(updateState.checkedAt).toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </>
              )}
            </p>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
              updateState.status === 'update_available'
                ? 'bg-amber-500/20 text-amber-700 ring-1 ring-amber-400/50 dark:text-amber-200'
                : updateState.status === 'up_to_date'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-200/80 text-slate-600 dark:bg-white/[0.08] dark:text-slate-300'
            }`}
          >
            {updateState.status === 'checking'
              ? 'Comprobando...'
              : updateState.status === 'update_available' && updateState.latest
                ? `Nueva v${updateState.latest.version}`
                : updateState.status === 'up_to_date'
                  ? 'Actualizada'
                  : updateState.status === 'offline'
                    ? 'Sin conexión'
                    : updateState.status === 'error'
                      ? 'Sin verificar'
                      : 'Listo'}
          </span>
        </div>

        {updateState.status === 'update_available' && updateState.latest && (
          <div
            className={`rounded-2xl border p-3 text-xs ${
              theme.isHome
                ? 'border-emerald-500/30 bg-emerald-500/10'
                : 'border-rose-500/30 bg-rose-500/10'
            }`}
          >
            <p className="font-bold">
              Disponible Cel-gym v{updateState.latest.version}
              {formatApkSize(updateState.latest.apkSizeBytes)
                ? ` (${formatApkSize(updateState.latest.apkSizeBytes)})`
                : ''}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              Descarga e instala el nuevo APK encima del actual para actualizar conservando tus rutinas e historial.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a
                href={updateState.latest.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 ${theme.glassBtnClass}`}
              >
                <Download className="h-3.5 w-3.5" />
                Descargar APK v{updateState.latest.version}
              </a>
              <a
                href={updateState.latest.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn-neutral inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition active:scale-95"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Notas de versión
              </a>
            </div>
          </div>
        )}

        {updateState.status === 'error' && updateState.errorMessage && (
          <p className="text-xs text-amber-600 dark:text-amber-300">
            {updateState.errorMessage}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={updateState.status === 'checking'}
            onClick={() => void onCheckUpdates(true)}
            className="glass-btn-neutral inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${updateState.status === 'checking' ? 'animate-spin' : ''}`}
            />
            Buscar actualizaciones
          </button>

          <a
            href={RELEASES_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-btn-neutral inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition active:scale-95"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Todas las versiones
          </a>
        </div>
      </section>

      {/* Diagnostics */}
      <section className="glass-card flex items-center justify-between rounded-full px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-2">
          <Smartphone className="h-4 w-4" />
          Plataforma: {isNativeAndroid() ? 'Android APK (Capacitor)' : 'Navegador Web / PC'}
        </span>
        <span className="font-mono font-bold">v{APP_VERSION}</span>
      </section>
    </div>
  );
}
