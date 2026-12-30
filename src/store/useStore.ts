import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { stateStorage } from '@storage';
import { byId, register } from '../data/exercises';
import { DEFAULT_BASELINES, DEFAULT_ROUTINES } from '../data/routines';
import { e1rm, filled, historyFor, toKg, toUnit } from '../lib/strength';
import type { ActiveSession, BaselineSet, Exercise, MuscleGroup, Routine, RoutineItem, DayLog, Food, FoodEntry, PR, Profile, SessionExercise, SetEntry, Unit, Workout } from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10);
export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
export const EMPTY_DAY: DayLog = { foods: [], water: 0 };
const NUDGE_MS = 90 * 60_000;

const newSet = (): SetEntry => ({ id: uid(), weight: '', reps: '', done: false });
const newExercise = (exerciseId: string, sets = 3, reps = 8): SessionExercise =>
  ({ id: uid(), exerciseId, targetReps: reps, sets: Array.from({ length: sets }, newSet) });

interface State {
  unit: Unit;
  restSec: number;
  history: Workout[];
  routines: Routine[];
  custom: Exercise[];
  customFoods: Food[];
  baselines: Record<string, BaselineSet[]>;
  session: ActiveSession | null;
  restEndsAt: number | null;
  restTotal: number;
  pr: PR | null;
  profile: Profile;
  days: Record<string, DayLog>;
  nextNudge: number;

  setUnit(u: Unit): void;
  start(name: string): void;
  addExercise(exerciseId: string): void;
  swapExercise(rowId: string, exerciseId: string): void;
  removeExercise(rowId: string): void;
  setTarget(rowId: string, reps: number): void;
  addSet(rowId: string): void;
  removeSet(rowId: string, setId: string): void;
  editSet(rowId: string, setId: string, patch: Partial<SetEntry>): void;
  toggleSet(rowId: string, setId: string, ghost: { kg?: number; reps?: number }): boolean;
  finish(): void;
  discard(): void;
  startRest(sec: number): void;
  adjustRest(sec: number): void;
  stopRest(): void;
  clearPr(): void;
  setProfile(p: Partial<Profile>): void;
  addFood(f: Omit<FoodEntry, 'id'>): void;
  removeFood(id: string): void;
  saveFood(f: Food): void;
  deleteFood(name: string): void;
  addWater(ml: number): void;
  snooze(min: number): void;
  createExercise(name: string, group: MuscleGroup): string;
  setRoutine(name: string, items: RoutineItem[]): void;
  setBaseline(exerciseId: string, sets: BaselineSet[]): void;
}

const mapRow = (s: ActiveSession | null, rowId: string, fn: (e: SessionExercise) => SessionExercise) =>
  s && { ...s, exercises: s.exercises.map((e) => (e.id === rowId ? fn(e) : e)) };

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const day = (fn: (d: DayLog) => DayLog) =>
        set((s) => ({ days: { ...s.days, [today()]: fn(s.days[today()] ?? EMPTY_DAY) } }));
      return {
        unit: 'lbs', restSec: 90, history: [], routines: DEFAULT_ROUTINES, custom: [], customFoods: [], baselines: DEFAULT_BASELINES, session: null, restEndsAt: null, restTotal: 90, pr: null,
        profile: { weightKg: 70, heightCm: 175, age: 16, sex: 'male', activity: 1.55, goal: 'Maintenance' },
        days: {}, nextNudge: Date.now() + NUDGE_MS,

        setUnit: (unit) => set((s) => (unit === s.unit ? {} : {
          unit,
          // convert anything already typed so the real load does not change
          session: s.session && { ...s.session, exercises: s.session.exercises.map((e) => ({
            ...e, sets: e.sets.map((x) => (x.weight === '' ? x : { ...x, weight: String(toUnit(toKg(+x.weight, s.unit), unit)) })),
          })) },
        })),
        start: (name) => set({ session: { name, startedAt: Date.now(), exercises: (get().routines.find((r) => r.name === name)?.items ?? []).map((i) => newExercise(i.exerciseId, i.sets, i.reps)) } }),
        addExercise: (id) => {
          if (!get().session) get().start('Workout');
          set((s) => ({ session: { ...s.session!, exercises: [...s.session!.exercises, newExercise(id)] } }));
        },
        swapExercise: (rowId, exerciseId) =>
          set((s) => ({ session: mapRow(s.session, rowId, () => ({ ...newExercise(exerciseId), id: rowId })) })),
        removeExercise: (rowId) =>
          set((s) => ({ session: s.session && { ...s.session, exercises: s.session.exercises.filter((e) => e.id !== rowId) } })),
        setTarget: (rowId, targetReps) => set((s) => ({ session: mapRow(s.session, rowId, (e) => ({ ...e, targetReps })) })),
        addSet: (rowId) => set((s) => ({ session: mapRow(s.session, rowId, (e) => ({ ...e, sets: [...e.sets, newSet()] })) })),
        removeSet: (rowId, setId) =>
          set((s) => ({ session: mapRow(s.session, rowId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== setId) })) })),
        editSet: (rowId, setId, patch) =>
          set((s) => ({ session: mapRow(s.session, rowId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? { ...x, ...patch } : x)) })) })),

        toggleSet: (rowId, setId, ghost) => {
          const { session, unit, history, restSec } = get();
          const row = session?.exercises.find((e) => e.id === rowId);
          const entry = row?.sets.find((x) => x.id === setId);
          if (!session || !row || !entry) return false;
          if (entry.done) { get().editSet(rowId, setId, { done: false }); return true; }

          // empty fields accept the ghost (previous) values
          const kg = entry.weight !== '' ? toKg(+entry.weight, unit) : ghost.kg;
          const reps = entry.reps !== '' ? +entry.reps : ghost.reps;
          if (kg === undefined || !(kg >= 0) || !reps || reps < 1 || !Number.isInteger(reps)) return false;

          // Records compare against saved history plus sets already done today
          const saved = [...historyFor(history, row.exerciseId).flatMap((e) => e.sets), ...filled(get().baselines[row.exerciseId])];
          const past = [
            ...saved,
            ...session.exercises.filter((e) => e.exerciseId === row.exerciseId)
              .flatMap((e) => e.sets.filter((x) => x.done).map((x) => ({ kg: x.kg!, reps: x.repsDone! }))),
          ];
          let pr: PR | null = null;
          if (saved.length && kg > 0) {
            const name = byId[row.exerciseId].name;
            const bestW = Math.max(...past.map((p) => p.kg));
            const best1 = Math.max(...past.map((p) => e1rm(p.kg, p.reps)));
            const bestR = Math.max(0, ...past.filter((p) => Math.abs(p.kg - kg) < 0.1).map((p) => p.reps));
            if (kg > bestW + 0.1) pr = { exercise: name, kind: 'Heaviest weight', value: `${toUnit(kg, unit)} ${unit} × ${reps}` };
            else if (e1rm(kg, reps) > best1 + 0.1) pr = { exercise: name, kind: 'Estimated 1RM', value: `${toUnit(e1rm(kg, reps), unit)} ${unit}` };
            else if (bestR && reps > bestR) pr = { exercise: name, kind: 'Most reps at this weight', value: `${reps} reps @ ${toUnit(kg, unit)} ${unit}` };
          }
          get().editSet(rowId, setId, { done: true, kg, repsDone: reps, weight: String(toUnit(kg, unit)), reps: String(reps) });
          if (pr) set({ pr });
          get().startRest(restSec);
          return true;
        },

        finish: () => set((s) => {
          if (!s.session) return {};
          const exercises = s.session.exercises
            .map((e) => ({
              exerciseId: e.exerciseId, targetReps: e.targetReps, plannedSets: e.sets.length,
              sets: e.sets.filter((x) => x.done).map((x) => ({ kg: x.kg!, reps: x.repsDone! })),
            }))
            .filter((e) => e.sets.length);
          const done: Workout = { id: uid(), name: s.session.name, date: Date.now(), durationSec: Math.round((Date.now() - s.session.startedAt) / 1000), exercises };
          return { session: null, restEndsAt: null, history: exercises.length ? [done, ...s.history] : s.history };
        }),
        discard: () => set({ session: null, restEndsAt: null }),
        startRest: (sec) => set({ restEndsAt: Date.now() + sec * 1000, restTotal: sec }),
        adjustRest: (sec) => set((s) => s.restEndsAt
          ? { restEndsAt: Math.max(Date.now(), s.restEndsAt + sec * 1000), restTotal: Math.max(1, s.restTotal + sec) } : {}),
        stopRest: () => set({ restEndsAt: null }),
        clearPr: () => set({ pr: null }),
        setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
        addFood: (f) => day((d) => ({ ...d, foods: [...d.foods, { ...f, id: uid() }] })),
        removeFood: (id) => day((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) })),
        saveFood: (f) => set((s) => ({ customFoods: [f, ...s.customFoods.filter((x) => x.name.toLowerCase() !== f.name.toLowerCase())] })),
        deleteFood: (name) => set((s) => ({ customFoods: s.customFoods.filter((x) => x.name !== name) })),
        addWater: (ml) => { day((d) => ({ ...d, water: Math.max(0, d.water + ml) })); if (ml > 0) set({ nextNudge: Date.now() + NUDGE_MS }); },
        snooze: (min) => set({ nextNudge: Date.now() + min * 60_000 }),
        createExercise: (name, group) => {
          const match = Object.values(byId).find((e) => e.name.toLowerCase() === name.toLowerCase());
          if (match) return match.id;
          const ex: Exercise = { id: `custom-${uid()}`, name, group, equipment: 'Custom', difficulty: 'Intermediate' };
          register(ex);
          set((s) => ({ custom: [...s.custom, ex] }));
          return ex.id;
        },
        setRoutine: (name, items) => set((s) => ({ routines: s.routines.map((r) => (r.name === name ? { ...r, items } : r)) })),
        setBaseline: (id, sets) => set((s) => ({ baselines: { ...s.baselines, [id]: sets } })),
      };
    },
    {
      name: 'apexfit-v1',
      storage: createJSONStorage(() => stateStorage),
      partialize: ({ pr, ...s }) => s,
      // runs before first render, so custom exercises resolve by id
      merge: (saved, current) => {
        const state = { ...current, ...(saved as Partial<State>) };
        state.custom.forEach(register);
        return state;
      },
    },
  ),
);
