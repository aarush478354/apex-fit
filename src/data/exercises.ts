import type { Difficulty, Exercise, MuscleGroup } from '../types';

// "Name:Equipment:Level" (B = Beginner, I = Intermediate, A = Advanced)
const RAW: Record<MuscleGroup, string> = {
  Chest: 'Weight Loaded Chest Press:Machine:B|Barbell Bench Press:Barbell:I|Incline Barbell Press:Barbell:I|Decline Bench Press:Barbell:I|Dumbbell Bench Press:Dumbbell:B|Incline Dumbbell Press:Dumbbell:B|Dumbbell Fly:Dumbbell:B|Incline Dumbbell Fly:Dumbbell:I|Cable Crossover:Cable:I|Low-to-High Cable Fly:Cable:I|Pec Deck:Machine:B|Machine Chest Press:Machine:B|Push-Up:Bodyweight:B|Decline Push-Up:Bodyweight:I|Chest Dip:Bodyweight:A|Smith Machine Incline Press:Machine:B',
  Back: 'Deadlift:Barbell:A|Barbell Row:Barbell:I|Pendlay Row:Barbell:A|T-Bar Row:Barbell:I|Pull-Up:Bodyweight:I|Chin-Up:Bodyweight:I|Lat Pulldown:Cable:B|Close-Grip Pulldown:Cable:B|Seated Cable Row:Cable:B|One-Arm Dumbbell Row:Dumbbell:B|Chest-Supported Row:Dumbbell:B|Straight-Arm Pulldown:Cable:I|Machine Row:Machine:B|Inverted Row:Bodyweight:B|Rack Pull:Barbell:I|Back Extension:Bodyweight:B',
  Quadriceps: 'Back Squat:Barbell:I|Front Squat:Barbell:A|Leg Press:Machine:B|Hack Squat:Machine:I|Leg Extension:Machine:B|Bulgarian Split Squat:Dumbbell:I|Walking Lunge:Dumbbell:B|Reverse Lunge:Dumbbell:B|Goblet Squat:Dumbbell:B|Step-Up:Dumbbell:B|Sissy Squat:Bodyweight:A|Smith Machine Squat:Machine:B|Pistol Squat:Bodyweight:A',
  Hamstrings: 'Romanian Deadlift:Barbell:I|Stiff-Leg Deadlift:Barbell:I|Dumbbell Romanian Deadlift:Dumbbell:B|Lying Leg Curl:Machine:B|Seated Leg Curl:Machine:B|Standing Leg Curl:Machine:B|Nordic Curl:Bodyweight:A|Good Morning:Barbell:A|Glute-Ham Raise:Machine:A|Cable Pull-Through:Cable:B|Single-Leg RDL:Dumbbell:I|Swiss Ball Leg Curl:Bodyweight:B',
  Calves: 'Standing Calf Raise:Machine:B|Seated Calf Raise:Machine:B|Leg Press Calf Raise:Machine:B|Smith Calf Raise:Machine:B|Single-Leg Calf Raise:Bodyweight:B|Donkey Calf Raise:Machine:I|Dumbbell Calf Raise:Dumbbell:B|Tibialis Raise:Bodyweight:B|Jump Rope:Bodyweight:B',
  Shoulders: 'Overhead Press:Barbell:I|Seated Dumbbell Press:Dumbbell:B|Arnold Press:Dumbbell:I|Machine Shoulder Press:Machine:B|Push Press:Barbell:A|Lateral Raise:Dumbbell:B|Cable Lateral Raise:Cable:I|Front Raise:Dumbbell:B|Rear Delt Fly:Dumbbell:B|Reverse Pec Deck:Machine:B|Face Pull:Cable:B|Upright Row:Barbell:I|Barbell Shrug:Barbell:B|Landmine Press:Barbell:I|Pike Push-Up:Bodyweight:I',
  Biceps: 'Barbell Curl:Barbell:B|EZ-Bar Curl:Barbell:B|Dumbbell Curl:Dumbbell:B|Hammer Curl:Dumbbell:B|Incline Dumbbell Curl:Dumbbell:I|Preacher Curl:Machine:B|Concentration Curl:Dumbbell:B|Cable Curl:Cable:B|Bayesian Curl:Cable:I|Spider Curl:Dumbbell:I|Reverse Curl:Barbell:B|Zottman Curl:Dumbbell:I',
  Triceps: 'Close-Grip Bench Press:Barbell:I|Skull Crusher:Barbell:I|Triceps Pushdown:Cable:B|Rope Pushdown:Cable:B|Overhead Cable Extension:Cable:B|Dumbbell Overhead Extension:Dumbbell:B|Triceps Kickback:Dumbbell:B|Bench Dip:Bodyweight:B|Parallel Bar Dip:Bodyweight:I|Diamond Push-Up:Bodyweight:I|JM Press:Barbell:A|Machine Triceps Extension:Machine:B',
  Core: 'Plank:Bodyweight:B|Side Plank:Bodyweight:B|Hanging Leg Raise:Bodyweight:I|Cable Crunch:Cable:B|Ab Wheel Rollout:Bodyweight:A|Russian Twist:Bodyweight:B|Dead Bug:Bodyweight:B|Bicycle Crunch:Bodyweight:B|Decline Sit-Up:Bodyweight:I|Pallof Press:Cable:B|Dragon Flag:Bodyweight:A|Mountain Climber:Bodyweight:B',
  'Full Body': 'Clean and Jerk:Barbell:A|Power Clean:Barbell:A|Snatch:Barbell:A|Thruster:Barbell:I|Kettlebell Swing:Kettlebell:B|Turkish Get-Up:Kettlebell:A|Burpee:Bodyweight:B|Farmer Carry:Dumbbell:B|Sled Push:Sled:I|Man Maker:Dumbbell:A|Trap Bar Deadlift:Barbell:B|Battle Ropes:Ropes:B',
};

const LEVEL: Record<string, Difficulty> = { B: 'Beginner', I: 'Intermediate', A: 'Advanced' };

export const GROUPS = Object.keys(RAW) as MuscleGroup[];
export const EXERCISES: Exercise[] = GROUPS.flatMap((group) =>
  RAW[group].split('|').map((row) => {
    const [name, equipment, level] = row.split(':');
    return { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, group, equipment, difficulty: LEVEL[level] };
  }),
);
export const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e])) as Record<string, Exercise>;


/** Adds a user-created exercise to the in-memory library. */
export function register(e: Exercise) {
  if (!byId[e.id]) { byId[e.id] = e; EXERCISES.push(e); }
}
