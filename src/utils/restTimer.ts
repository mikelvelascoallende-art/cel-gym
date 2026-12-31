import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const REST_NOTIFICATION_ID = 7701;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleRestNotification(
  endsAtMs: number,
  exerciseName: string,
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return;

    await cancelRestNotification();
    const at = new Date(Math.max(Date.now() + 1000, endsAtMs));

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REST_NOTIFICATION_ID,
          title: 'Descanso completado · Cel-gym',
          body: `Siguiente serie lista: ${exerciseName}`,
          schedule: { at, allowWhileIdle: true },
          smallIcon: 'ic_stat_celgym',
          iconColor: '#10b981',
        },
      ],
    });
  } catch {
    // Graceful fallback if notification API is restricted
  }
}

export async function cancelRestNotification(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: REST_NOTIFICATION_ID }],
    });
  } catch {
    // Safe fallback
  }
}

export function playRestFinishBeep(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.001, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.15);
    });
  } catch {
    // Audio blocked before gesture or unsupported
  }
}
