import { calculateEpley1RM, evaluateProgressiveOverload } from '../utils/fitnessCalculations';
import type { BaselineSet, LoggedExercise, LoggedSet, Unit, Workout } from '../types';

const LB = 2.2046226218;
export const toUnit = (kg: number, unit: Unit) => Math.round((unit === 'kg' ? kg : kg * LB) * 10) / 10;
export const toKg = (v: number, unit: Unit) => (unit === 'kg' ? v : v / LB);
export const e1rm = calculateEpley1RM;

/** A goal of 8 means a range of 8 to 12 reps. */
export const repRange = (goal: number) => ({ min: goal, max: goal + 4 });

/** Oldest first, in the shape the strength engine reads. */
export const logsFor = (history: Workout[], exerciseId: string, unit: Unit) =>
  [...history].sort((a, b) => a.date - b.date).flatMap((w) => w.exercises.filter((e) => e.exerciseId === exerciseId)
    .map((e) => ({ date: w.date, sets: e.sets.map((s) => ({ weight: toUnit(s.kg, unit), reps: s.reps })) })));

/** Past logs for one exercise, newest first. */
export const historyFor = (history: Workout[], exerciseId: string): LoggedExercise[] =>
  [...history].sort((a, b) => b.date - a.date)
    .flatMap((w) => w.exercises.filter((e) => e.exerciseId === exerciseId));

/** Top set reached the top of the range in the last 2 sessions at the same weight. */
export function shouldOverload(history: Workout[], exerciseId: string): boolean {
  const goal = historyFor(history, exerciseId)[0]?.targetReps;
  if (!goal) return false; // no rep goal for to-failure sets
  const logs = logsFor(history, exerciseId, 'kg');
  // bodyweight sets have no load to increase
  return logs[logs.length - 1].sets.some((x) => x.weight > 0) && evaluateProgressiveOverload(logs, repRange(goal)).shouldProgress;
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
    return { weight: current + stepFor(unit), reps, note: 'You topped your rep range 2 sessions in a row, so move up.' };
  if (prev.some((s) => s.kg >= top - 0.1 && s.reps >= reps))
    return { weight: current, reps, note: `Reach ${repRange(reps).max} reps on your top set 2 sessions in a row, then add ${stepFor(unit)} ${unit}.` };
  const best = Math.max(...prev.map((s) => e1rm(s.kg, s.reps)));
  const weight = Math.min(current, loadable(toUnit(best / (1 + reps / 30), unit), unit));
  return { weight, reps, note: `Use this to reach all ${reps} reps with good form.` };
}
