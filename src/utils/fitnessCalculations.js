/**
 * Progressive overload and strength math. Weights can be kg or lbs, as long as
 * every value passed to one call uses the same unit. No React in this file.
 *
 * @typedef {{ weight: number, reps: number, done?: boolean, warmup?: boolean }} LoggedSet
 * @typedef {{ date: string | number, sets: LoggedSet[] }} WorkoutLog
 * @typedef {{ min: number, max: number }} RepRange
 */

/** @type {RepRange} */
export const DEFAULT_REP_RANGE = Object.freeze({ min: 8, max: 12 });
export const INCREMENT_KG = 2.5;
export const OVERLOAD_MESSAGE =
  '⚡ Progressive Overload: Target rep range mastered. Increase weight by 2.5kg / 5lbs next session.';
const STORAGE_KEY = 'apexfit-exercise-logs';
const SAME = 0.1; // tolerance for unit-conversion rounding

/** Blank, negative and non-numeric input all become 0. */
const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

/** Epley: weight x (1 + reps / 30). Returns 0 without both a weight and reps (so bodyweight-only is 0). */
export function calculateEpley1RM(weight, reps) {
  const w = num(weight);
  const r = num(reps);
  return w && r ? w * (1 + r / 30) : 0;
}

/** A working set has reps, is not a warm-up, and is not explicitly unfinished. */
const isWorkingSet = (s) => Boolean(s) && !s.warmup && s.done !== false && num(s.reps) > 0;

/** Sum of weight x reps over completed working sets. */
export function calculateSessionVolume(setsArray) {
  return (setsArray ?? []).filter(isWorkingSet).reduce((total, s) => total + num(s.weight) * num(s.reps), 0);
}

/** 1RM divided by body weight, or null when body weight is unknown. */
export function calculateRelativeStrength(oneRepMax, bodyWeight) {
  return num(bodyWeight) ? num(oneRepMax) / num(bodyWeight) : null;
}

/** Heaviest working set; more reps (higher weight x reps) wins a tie. Also works for bodyweight sets. */
export function getTopSet(sets) {
  return (sets ?? []).filter(isWorkingSet).reduce((best, s) => {
    if (!best) return s;
    const diff = num(s.weight) - num(best.weight);
    if (diff > SAME) return s;
    return Math.abs(diff) <= SAME && num(s.reps) > num(best.reps) ? s : best;
  }, null);
}

export function getBestHistorical1RM(exerciseHistory) {
  return Math.max(0, ...(exerciseHistory ?? []).flatMap((log) =>
    (log.sets ?? []).filter(isWorkingSet).map((s) => calculateEpley1RM(s.weight, s.reps))));
}

/** True only when there is something to beat and this set beats it. */
export function isPersonalRecord(weight, reps, exerciseHistory) {
  const best = getBestHistorical1RM(exerciseHistory);
  return best > 0 && calculateEpley1RM(weight, reps) > best + SAME;
}

/**
 * @param {WorkoutLog[]} exerciseHistory sorted oldest to newest
 * @param {RepRange} [repRange]
 * @returns {{ shouldProgress: boolean, action: 'increase'|'maintain'|'add-reps'|'start',
 *   suggestedWeightIncrease: number, message: string }} the increase is in kg
 */
export function evaluateProgressiveOverload(exerciseHistory, repRange = DEFAULT_REP_RANGE) {
  const status = (action, message) => ({
    shouldProgress: action === 'increase',
    action,
    suggestedWeightIncrease: action === 'increase' ? INCREMENT_KG : 0,
    message,
  });
  // sessions with no working sets don't count
  const tops = (exerciseHistory ?? []).map((log) => getTopSet(log.sets)).filter(Boolean);
  const last = tops[tops.length - 1];
  const previous = tops[tops.length - 2];
  if (!last) return status('start', 'Log a session to get a recommendation.');

  const mastered = previous
    && Math.abs(num(last.weight) - num(previous.weight)) <= SAME
    && num(last.reps) >= repRange.max
    && num(previous.reps) >= repRange.max;
  if (mastered) return status('increase', OVERLOAD_MESSAGE);
  if (num(last.reps) < repRange.min) return status('maintain', 'Keep weight steady to lock in form.');
  return status('add-reps', `Stay at this weight until you hit ${repRange.max} reps 2 sessions in a row.`);
}

/* ---------- Persistence for standalone use ---------- */

const readAll = () => {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {}; // storage blocked or corrupted
  }
};

/** Oldest first. */
export const loadHistory = (exerciseName) => readAll()[exerciseName] ?? [];

/** Adds a set to today's log and returns the new history. */
export function saveSet(exerciseName, set, date = new Date().toLocaleDateString('en-CA')) {
  const all = readAll();
  const logs = all[exerciseName] ?? [];
  const today = logs.find((l) => l.date === date);
  const next = today
    ? logs.map((l) => (l === today ? { ...l, sets: [...l.sets, set] } : l))
    : [...logs, { date, sets: [set] }].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...all, [exerciseName]: next }));
  } catch {
    // storage full or blocked: the returned history still works for this visit
  }
  return next;
}
