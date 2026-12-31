import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { BackupPayload, ThemeMode } from '../types/models';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncNativeStatusBar(theme: ThemeMode): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#090d16' : '#f8fafc',
    });
  } catch {
    // Ignore on platforms where StatusBar plugin is unavailable
  }
}

export async function triggerHapticTap(enabled = true): Promise<void> {
  if (!enabled) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(18);
    }
  } catch {
    // Safe fallback
  }
}

export async function triggerHapticSuccess(enabled = true): Promise<void> {
  if (!enabled) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([30, 40, 30]);
    }
  } catch {
    // Safe fallback
  }
}

export async function exportJsonBackup(payload: BackupPayload): Promise<string> {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `cel-gym-backup-${dateStamp}.json`;
  const jsonContent = JSON.stringify(payload, null, 2);

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: jsonContent,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    await Share.share({
      title: 'Copia de seguridad Cel-gym',
      text: `Backup completo de Cel-gym (${dateStamp})`,
      url: written.uri,
      dialogTitle: 'Guardar o compartir copia de seguridad',
    });

    return `Copia lista para guardar/compartir (${fileName}).`;
  }

  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return `Archivo descargado: ${fileName}`;
}
