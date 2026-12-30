import type { BaselineSet, Routine, RoutineItem } from '../types';

// reps = top of the target range; 0 = to failure
const item = (exerciseId: string, sets: number, reps: number): RoutineItem => ({ exerciseId, sets, reps });

export const DEFAULT_ROUTINES: Routine[] = [
  // Starter lineups: change them under "My stats"
  { name: 'Push', items: [item('weight-loaded-chest-press', 3, 8), item('barbell-bench-press', 3, 8), item('incline-dumbbell-press', 3, 10), item('seated-dumbbell-press', 3, 8), item('lateral-raise', 3, 12), item('triceps-pushdown', 3, 10)] },
  { name: 'Pull', items: [item('lat-pulldown', 3, 10), item('barbell-row', 3, 8), item('seated-cable-row', 3, 10), item('face-pull', 2, 15), item('dumbbell-curl', 3, 10)] },
  { name: 'Legs', items: [item('back-squat', 3, 8), item('romanian-deadlift', 3, 8), item('leg-press', 3, 10), item('lying-leg-curl', 2, 12), item('standing-calf-raise', 3, 12)] },
];

/** Blank on purpose: you enter your own numbers. */
export const DEFAULT_BASELINES: Record<string, BaselineSet[]> = {};
