import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Dumbbell,
  FileSpreadsheet,
  Home,
  Moon,
  RotateCcw,
  Smartphone,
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

interface SettingsPageProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  onUpdateSettings: (patch: Partial<Omit<UserSettings, 'id'>>) => Promise<void>;
  onReloadAll: () => Promise<void>;
}

export function SettingsPage({
  settings,
  sessions,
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
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Ajustes</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configuración local independiente por dispositivo · 100% offline.
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* Profile & Theme */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
        <h3 className="text-sm font-semibold">Perfil y apariencia</h3>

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
              className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={() => void handleSaveName()}
              className="min-h-11 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
            >
              Guardar
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div>
            <p className="text-sm font-medium">Tema visual</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Oscuro deportivo por defecto o modo claro
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                settings.theme === 'dark'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Oscuro
            </button>
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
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
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
        <h3 className="text-sm font-semibold">Entrenamiento y avisos</h3>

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
              className="w-full accent-emerald-500"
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
              className="w-full accent-emerald-500"
            />
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`flex min-h-11 items-center justify-between rounded-xl border px-3.5 text-xs font-semibold transition ${
              settings.soundEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950'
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
            className={`flex min-h-11 items-center justify-between rounded-xl border px-3.5 text-xs font-semibold transition ${
              settings.hapticsEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950'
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
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Equipamiento por entorno</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define qué tienes en casa y en tu gimnasio para el filtrado y sustituciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleResetEquipment()}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restablecer
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setEquipmentTab('home')}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              equipmentTab === 'home'
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            Perfil Casa ({settings.homeEquipment.length})
          </button>
          <button
            type="button"
            onClick={() => setEquipmentTab('gym')}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              equipmentTab === 'gym'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5" />
            Perfil Gimnasio ({settings.gymEquipment.length})
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {EQUIPMENT_CATALOG.map((item) => {
            const active = selectedEquipment.includes(item.id);
            const locked = item.id === 'bodyweight';
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => void handleToggleEquipment(item.id)}
                className={`flex min-h-11 items-center justify-between rounded-xl border px-3.5 text-left text-xs font-medium transition ${
                  active
                    ? equipmentTab === 'home'
                      ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-200'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                } ${locked ? 'opacity-80' : 'active:scale-[0.99]'}`}
              >
                <span>{item.label}</span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                    active
                      ? equipmentTab === 'home'
                        ? 'border-sky-500 bg-sky-500 text-white'
                        : 'border-emerald-500 bg-emerald-500 text-slate-950'
                      : 'border-slate-300 dark:border-slate-700'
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
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
        <div>
          <h3 className="text-sm font-semibold">Copias de seguridad y datos</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Respalda o transfiere tus datos entre móvil y PC sin servidores externos.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-95 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
          >
            <Download className="h-4 w-4" />
            Exportar copia JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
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
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar historial CSV
          </button>

          <button
            type="button"
            onClick={() => void handleRestoreTemplates()}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            <RotateCcw className="h-4 w-4" />
            Restaurar plantillas Casa/Gym
          </button>
        </div>
      </section>

      {/* Diagnostics */}
      <section className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-slate-900/40 dark:text-slate-400">
        <span className="flex items-center gap-2">
          <Smartphone className="h-4 w-4" />
          Plataforma: {isNativeAndroid() ? 'Android APK (Capacitor)' : 'Navegador Web / PC'}
        </span>
        <span className="font-mono">v1.0.0</span>
      </section>
    </div>
  );
}
