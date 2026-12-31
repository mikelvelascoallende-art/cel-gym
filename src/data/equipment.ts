import type { EquipmentId, MuscleGroup } from '../types/models';

export interface EquipmentMeta {
  id: EquipmentId;
  label: string;
  shortLabel: string;
  category: 'home_core' | 'free_weights' | 'gym_machines';
}

export const EQUIPMENT_CATALOG: EquipmentMeta[] = [
  { id: 'bodyweight', label: 'Peso corporal', shortLabel: 'Peso corporal', category: 'home_core' },
  { id: 'mat', label: 'Esterilla', shortLabel: 'Esterilla', category: 'home_core' },
  {
    id: 'resistance_bands',
    label: 'Bandas elásticas / gomas',
    shortLabel: 'Bandas',
    category: 'home_core',
  },
  { id: 'dumbbells', label: 'Mancuernas', shortLabel: 'Mancuernas', category: 'free_weights' },
  { id: 'kettlebell', label: 'Kettlebell / pesa rusa', shortLabel: 'Kettlebell', category: 'free_weights' },
  { id: 'barbell', label: 'Barra y discos', shortLabel: 'Barra', category: 'free_weights' },
  { id: 'bench', label: 'Banco (plano / inclinable)', shortLabel: 'Banco', category: 'free_weights' },
  { id: 'pullup_bar', label: 'Barra de dominadas', shortLabel: 'Dominadas', category: 'free_weights' },
  { id: 'cable', label: 'Poleas / cables', shortLabel: 'Poleas', category: 'gym_machines' },
  { id: 'machine', label: 'Máquinas guiadas', shortLabel: 'Máquinas', category: 'gym_machines' },
  {
    id: 'cardio_machine',
    label: 'Máquinas cardio (cinta, bici, remo)',
    shortLabel: 'Cardio',
    category: 'gym_machines',
  },
];

export const DEFAULT_HOME_EQUIPMENT: EquipmentId[] = [
  'bodyweight',
  'mat',
  'resistance_bands',
];

export const DEFAULT_GYM_EQUIPMENT: EquipmentId[] = EQUIPMENT_CATALOG.map((e) => e.id);

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Pecho',
  upper_back: 'Espalda alta',
  lats: 'Dorsal',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebrazos',
  core: 'Core / Abdomen',
  quads: 'Cuádriceps',
  hamstrings: 'Isquiotibiales',
  glutes: 'Glúteos',
  calves: 'Gemelos',
  lower_back: 'Lumbar',
  full_body: 'Cuerpo completo',
};

export function getEquipmentLabel(id: EquipmentId): string {
  return EQUIPMENT_CATALOG.find((e) => e.id === id)?.shortLabel ?? id;
}
