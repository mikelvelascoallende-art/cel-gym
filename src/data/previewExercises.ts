import type { Exercise } from '../types/models';

/**
 * Muestra inicial de 3 ejercicios completos (Gimnasio, Peso corporal y Bandas elásticas)
 * para validar el diseño visual de la ficha técnica y el filtrado por entorno en Fase 1.
 * En Fase 2 se sustituirá por el catálogo curado completo (~250-350 ejercicios con imágenes WebP y mapa SVG).
 */
export const PREVIEW_EXERCISES: Exercise[] = [
  {
    id: 'bench-press-barbell',
    name: 'Press de banca plano con barra',
    aliases: ['Press banca', 'Bench press'],
    trackingType: 'weight_reps',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'shoulders'],
    movementPattern: 'horizontal_push',
    requiredEquipment: ['barbell', 'bench'],
    difficulty: 'intermediate',
    instructions: [
      'Túmbate en el banco con los ojos justo debajo de la barra, pies firmes en el suelo y escápulas retraídas y deprimidas contra el respaldo.',
      'Agarra la barra ligeramente más ancho que tus hombros con muñecas neutras y pulgares rodeando la barra.',
      'Saca la barra del soporte, llévala sobre la línea del pecho y bájala de forma controlada hasta tocar suavemente el esternón inferior.',
      'Empuja en una ligera diagonal hacia arriba y atrás hasta extender los codos sin perder la retracción escapular.',
    ],
    commonMistakes: [
      'Abrir los codos a 90° en lugar de mantener un ángulo de 45°–60° respecto al torso.',
      'Rebotar la barra en el pecho o despegar los glúteos del banco.',
      'Doblar las muñecas hacia atrás dejando el peso fuera de la línea del antebrazo.',
    ],
    tips: [
      'Piensa en "doblar la barra" hacia afuera para activar dorsales y estabilizar los hombros.',
      'Mantén la misma trayectoria en cada repetición con una bajada controlada de 2 segundos.',
    ],
    breathing: 'Inhala profundo y bloquea el core antes de bajar; exhala al superar el punto más difícil de la subida.',
    substituteIds: ['push-up-standard'],
    youtubeQuery: 'press banca tecnica correcta ejecucion',
  },
  {
    id: 'push-up-standard',
    name: 'Flexiones clásicas',
    aliases: ['Lagartijas', 'Push-ups'],
    trackingType: 'bodyweight_reps',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'shoulders', 'core'],
    movementPattern: 'horizontal_push',
    requiredEquipment: ['bodyweight'],
    difficulty: 'beginner',
    instructions: [
      'Apoya las manos en el suelo algo más anchas que los hombros y extiende las piernas formando una línea recta de cabeza a talones.',
      'Contrae glúteos y abdomen para evitar que la cadera se hunda.',
      'Flexiona los codos en un ángulo de ~45° respecto al cuerpo y baja hasta acercar el pecho a 2–3 cm del suelo.',
      'Empuja fuerte contra el suelo hasta extender los brazos por completo.',
    ],
    commonMistakes: [
      'Dejar caer la zona lumbar formando un arco exagerado.',
      'Adelantar la cabeza para "acortar" el recorrido antes de que baje el pecho.',
      'Abrir los codos totalmente perpendiculares al cuerpo.',
    ],
    tips: [
      'Si quieres más dificultad en casa, coloca una banda elástica pasando por la espalda alta y sujétala con ambas manos.',
      'Para facilitar el movimiento, apoya las manos sobre una superficie elevada estable.',
    ],
    breathing: 'Inhala durante el descenso controlado y exhala al empujar hacia arriba.',
    substituteIds: ['bench-press-barbell'],
    youtubeQuery: 'flexiones pecho tecnica correcta',
  },
  {
    id: 'seated-band-row',
    name: 'Remo sentado con banda elástica',
    aliases: ['Remo con goma', 'Seated resistance band row'],
    trackingType: 'bodyweight_reps',
    primaryMuscles: ['upper_back', 'lats'],
    secondaryMuscles: ['biceps', 'forearms'],
    movementPattern: 'horizontal_pull',
    requiredEquipment: ['resistance_bands', 'mat'],
    difficulty: 'beginner',
    instructions: [
      'Siéntate en la esterilla con las piernas extendidas (o rodillas ligeramente flexionadas) y pasa la banda alrededor de las plantas de los pies.',
      'Mantén el pecho erguido, espalda neutra y agarra los extremos de la banda con tensión inicial.',
      'Tira de los codos hacia atrás pegados al costado del cuerpo hasta que las manos lleguen a la altura de las costillas bajas, juntando las escápulas.',
      'Aguanta 1 segundo en la contracción máxima y vuelve lentamente a la posición inicial sin encorvar la espalda.',
    ],
    commonMistakes: [
      'Balancear el torso hacia atrás para generar inercia.',
      'Subir los hombros hacia las orejas en lugar de mantenerlos bajos.',
      'Soltar la banda rápido perdiendo la fase excéntrica.',
    ],
    tips: [
      'Acorta el agarre cogiendo la banda más cerca de los pies para aumentar la resistencia.',
      'Concéntrate en llevar los codos hacia atrás, no solo en doblar los brazos.',
    ],
    breathing: 'Exhala al tirar hacia el torso e inhala al extender los brazos de forma controlada.',
    substituteIds: [],
    youtubeQuery: 'remo sentado banda elastica espalda tecnica',
  },
];
