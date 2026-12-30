export type MuscleGroup =
  | 'Chest' | 'Back' | 'Quadriceps' | 'Hamstrings' | 'Calves'
  | 'Shoulders' | 'Biceps' | 'Triceps' | 'Core' | 'Full Body';
export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type Unit = 'kg' | 'lbs';
export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';
export type Pose = 'Front' | 'Side' | 'Back';

export interface Exercise { id: string; name: string; group: MuscleGroup; equipment: string; difficulty: Difficulty }

/** Logged weights are stored in kg; convert only at the UI edge. */
export interface SetEntry { id: string; weight: string; reps: string; done: boolean; kg?: number; repsDone?: number }
export interface SessionExercise { id: string; exerciseId: string; targetReps: number; sets: SetEntry[] }
export interface ActiveSession { name: string; startedAt: number; exercises: SessionExercise[] }

export interface LoggedSet { kg: number; reps: number }
export interface LoggedExercise { exerciseId: string; targetReps: number; plannedSets: number; sets: LoggedSet[] }
export interface Workout { id: string; name: string; date: number; durationSec: number; exercises: LoggedExercise[] }

export interface Food { name: string; serving: string; kcal: number; p: number; c: number; f: number }
export interface FoodEntry extends Food { id: string; meal: Meal; qty: number }
export interface DayLog { foods: FoodEntry[]; water: number }

export interface Profile {
  weightKg: number; heightCm: number; age: number; sex: 'male' | 'female';
  activity: number; goal: 'Bulking' | 'Cutting' | 'Maintenance';
}
export interface Photo { id: string; pose: Pose; takenAt: string; src: string }
export interface PR { exercise: string; kind: string; value: string }

export interface RoutineItem { exerciseId: string; sets: number; reps: number }
export interface Routine { name: string; items: RoutineItem[] }
export interface BaselineSet { kg: number | null; reps: number | null }
