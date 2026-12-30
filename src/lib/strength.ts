import type { BaselineSet, LoggedExercise, LoggedSet, Unit, Workout } from '../types';

const LB = 2.2046226218;
export const toUnit = (kg: number, unit: Unit) => Math.round((unit === 'kg' ? kg : kg * LB) * 10) / 10;
export const toKg = (v: number, unit: Unit) => (unit === 'kg' ? v : v / LB);
/** Epley estimated one-rep max. */
export const e1rm = (kg: number, reps: number) => (reps === 1 ? kg : kg * (1 + reps / 30));

/** Past logs for one exercise, newest first. */
export const historyFor = (history: Workout[], exerciseId: string): LoggedExercise[] =>
  [...history].sort((a, b) => b.date - a.date)
    .flatMap((w) => w.exercises.filter((e) => e.exerciseId === exerciseId));

/**
 * True when the last 2 sessions used the same top weight and every planned set
 * was completed at that weight or above with the target reps.
 */
export function shouldOverload(history: Workout[], exerciseId: string): boolean {
  const last = historyFor(history, exerciseId).slice(0, 2);
  if (last.length < 2 || last.some((e) => !e.targetReps)) return false; // no rep goal for to-failure sets
  const top = last.map((e) => Math.max(...e.sets.map((s) => s.kg)));
  if (top[0] <= 0 || Math.abs(top[0] - top[1]) > 0.1) return false;
  return last.every((e) => e.sets.length >= e.plannedSets && e.sets.every((s) => s.reps >= e.targetReps));
}

/** Baseline rows that have both a weight and reps. */
export const filled = (base: BaselineSet[] = []) => base.filter((s): s is LoggedSet => s.kg !== null && !!s.reps);

/** Last session's sets, or the baseline before the first session. */
export const previousSets = (history: Workout[], baselines: Record<string, BaselineSet[]>, id: string): LoggedSet[] =>
  historyFor(history, id)[0]?.sets ?? filled(baselines[id]);

export const stepFor = (unit: Unit) => (unit === 'lbs' ? 5 : 2.5);
/** Round down to a loadable jump. */
export const loadable = (value: number, unit: Unit) => Math.max(stepFor(unit), Math.floor(value / stepFor(unit) + 0.01) * stepFor(unit));

/** Next working weight for muscle growth, from the last session or the baseline. */
export function suggest(history: Workout[], baselines: Record<string, BaselineSet[]>, id: string, targetReps: number, unit: Unit) {
  const prev = previousSets(history, baselines, id);
  if (!prev.length) return null;
  const top = Math.max(...prev.map((s) => s.kg));
  if (top <= 0) return null;
  const reps = targetReps || 10;
  const current = toUnit(top, unit);
  if (shouldOverload(history, id))
    return { weight: current + stepFor(unit), reps, note: 'You hit every rep 2 sessions in a row, so move up.' };
  if (prev.some((s) => s.kg >= top - 0.1 && s.reps >= reps))
    return { weight: current, reps, note: `Hit ${reps} reps on every set 2 sessions in a row, then add ${stepFor(unit)} ${unit}.` };
  const best = Math.max(...prev.map((s) => e1rm(s.kg, s.reps)));
  const weight = Math.min(current, loadable(toUnit(best / (1 + reps / 30), unit), unit));
  return { weight, reps, note: `Use this to reach all ${reps} reps with good form.` };
}
