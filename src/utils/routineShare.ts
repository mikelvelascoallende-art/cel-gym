import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { Routine } from '../types/models';

export interface RoutineSharePayload {
  app: 'Cel-gym';
  type: 'routine';
  exportedAt: string;
  routine: Routine;
}

export async function exportSingleRoutine(routine: Routine): Promise<string> {
  const payload: RoutineSharePayload = {
    app: 'Cel-gym',
    type: 'routine',
    exportedAt: new Date().toISOString(),
    routine,
  };
  const safeSlug = routine.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'rutina';
  const fileName = `cel-gym-rutina-${safeSlug}.json`;
  const content = JSON.stringify(payload, null, 2);

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: `Rutina Cel-gym: ${routine.name}`,
      text: `Te comparto la rutina "${routine.name}" para importar en Cel-gym.`,
      url: written.uri,
      dialogTitle: 'Compartir rutina',
    });
    return `Rutina "${routine.name}" lista para compartir.`;
  }

  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return `Rutina exportada: ${fileName}`;
}

export async function exportCsvFile(csvContent: string, fileName: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: csvContent,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: 'Historial Cel-gym (CSV)',
      url: written.uri,
      dialogTitle: 'Exportar entrenamientos CSV',
    });
    return `Archivo CSV listo para guardar/compartir (${fileName}).`;
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return `CSV descargado: ${fileName}`;
}

function safeJsonParse<T>(jsonText: string): T {
  if (jsonText.length > 2 * 1024 * 1024) {
    throw new Error('El archivo JSON supera el tamaño máximo permitido (2 MB).');
  }
  return JSON.parse(jsonText, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined;
    }
    return value;
  }) as T;
}

export function parseImportedRoutine(jsonText: string): Routine {
  const parsed = safeJsonParse<Partial<RoutineSharePayload>>(jsonText);
  if (
    !parsed ||
    parsed.app !== 'Cel-gym' ||
    parsed.type !== 'routine' ||
    !parsed.routine ||
    typeof parsed.routine.name !== 'string' ||
    !parsed.routine.name.trim() ||
    !Array.isArray(parsed.routine.exercises)
  ) {
    throw new Error('El archivo no es una rutina válida exportada desde Cel-gym.');
  }
  const now = new Date().toISOString();
  const env =
    parsed.routine.environment === 'home' ||
    parsed.routine.environment === 'gym' ||
    parsed.routine.environment === 'both'
      ? parsed.routine.environment
      : 'both';
  return {
    name: parsed.routine.name.trim().slice(0, 100),
    description:
      typeof parsed.routine.description === 'string'
        ? parsed.routine.description.slice(0, 300)
        : undefined,
    environment: env,
    rotationOrder:
      typeof parsed.routine.rotationOrder === 'number' &&
      Number.isFinite(parsed.routine.rotationOrder)
        ? parsed.routine.rotationOrder
        : 99,
    exercises: parsed.routine.exercises.slice(0, 60),
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    isTemplate: false,
    createdAt: now,
    updatedAt: now,
  };
}
