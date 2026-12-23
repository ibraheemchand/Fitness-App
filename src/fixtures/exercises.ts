import type { Exercise, Muscle, Routine, RoutineExercise } from '../contracts/types';

const x = (id: string, name: string, muscle: Muscle, equipment: string): Exercise =>
  ({ id, name, muscle, equipment, kind: muscle === 'Cardio' ? 'cardio' : 'strength' });

export const EXERCISES: Exercise[] = [
  x('bench', 'Bench press', 'Chest', 'Barbell'),
  x('incline-db', 'Incline press', 'Chest', 'Dumbbells'),
  x('db-bench', 'Dumbbell bench press', 'Chest', 'Dumbbells'),
  x('cable-fly', 'Cable fly', 'Chest', 'Cable'),
  x('push-up', 'Weighted push-up', 'Chest', 'Bodyweight + load'),
  x('deadlift', 'Deadlift', 'Back', 'Barbell'),
  x('row', 'Bent-over row', 'Back', 'Barbell'),
  x('lat-pulldown', 'Lat pulldown', 'Back', 'Cable'),
  x('pull-up', 'Weighted pull-up', 'Back', 'Bodyweight + load'),
  x('seated-row', 'Seated cable row', 'Back', 'Cable'),
  x('ohp', 'Shoulder press', 'Shoulders', 'Barbell'),
  x('db-ohp', 'Seated shoulder press', 'Shoulders', 'Dumbbells'),
  x('lateral-raise', 'Lateral raise', 'Shoulders', 'Dumbbells'),
  x('face-pull', 'Face pull', 'Shoulders', 'Cable'),
  x('triceps-pushdown', 'Triceps pushdown', 'Triceps', 'Cable'),
  x('skullcrusher', 'Skullcrusher', 'Triceps', 'EZ bar'),
  x('dip', 'Weighted dip', 'Triceps', 'Bodyweight + load'),
  x('curl', 'Biceps curl', 'Biceps', 'Dumbbells'),
  x('ez-curl', 'EZ-bar curl', 'Biceps', 'EZ bar'),
  x('hammer-curl', 'Hammer curl', 'Biceps', 'Dumbbells'),
  x('squat', 'Back squat', 'Quads', 'Barbell'),
  x('front-squat', 'Front squat', 'Quads', 'Barbell'),
  x('leg-press', 'Leg press', 'Quads', 'Machine'),
  x('leg-extension', 'Leg extension', 'Quads', 'Machine'),
  x('rdl', 'Romanian deadlift', 'Hamstrings', 'Barbell'),
  x('leg-curl', 'Leg curl', 'Hamstrings', 'Machine'),
  x('hip-thrust', 'Hip thrust', 'Glutes', 'Barbell'),
  x('split-squat', 'Bulgarian split squat', 'Glutes', 'Dumbbells'),
  x('calf-raise', 'Standing calf raise', 'Calves', 'Machine'),
  x('cable-crunch', 'Cable crunch', 'Core', 'Cable'),
  x('leg-raise', 'Hanging leg raise', 'Core', 'Bodyweight'),
  x('treadmill', 'Treadmill', 'Cardio', 'Machine'),
  x('bike', 'Stationary bike', 'Cardio', 'Machine'),
  x('rower', 'Rowing machine', 'Cardio', 'Machine'),
];

const ex = (exerciseId: string, restSec: number, warm: [number, number] | null, n: number, kg: number, reps: number): RoutineExercise => ({
  exerciseId, restSec,
  sets: [
    ...(warm ? [{ kind: 'warmup' as const, kg: warm[0], reps: warm[1] }] : []),
    ...Array.from({ length: n }, () => ({ kind: 'working' as const, kg, reps })),
  ],
});

/** Push A carries one working set per lift, exactly as the walkthrough specifies. */
export const ROUTINES: Routine[] = [
  { id: 'push-a', name: 'Push A', tag: 'Push', exercises: [ex('bench', 120, [40, 10], 1, 60, 8), ex('ohp', 90, null, 1, 35, 10), ex('triceps-pushdown', 60, null, 1, 25, 12)] },
  { id: 'pull-a', name: 'Pull A', tag: 'Pull', exercises: [ex('row', 120, [40, 10], 3, 55, 8), ex('lat-pulldown', 90, null, 3, 50, 10), ex('curl', 60, null, 2, 12.5, 12)] },
  { id: 'legs-a', name: 'Legs A', tag: 'Legs', exercises: [ex('squat', 150, [50, 8], 3, 80, 6), ex('rdl', 120, null, 3, 70, 8), ex('calf-raise', 60, null, 3, 60, 12)] },
];
