import type { Diary, FoodEntry, Profile, Session, Settings, WeighIn } from '../contracts/types';
import { addDays, slotFor, weekday } from '../core/dates';
import { snapOf } from '../core/match';
import { FOODS } from './foods';
import { ROUTINES } from './exercises';

/** The sample week is frozen, so the walkthrough gives the same numbers on any real date. */
export const SAMPLE_TODAY = '2026-12-22'; // a Tuesday
export const SAMPLE_LAST_TUESDAY = '2026-12-15';
export const SAMPLE_SOURCE_SESSION = `s-push-${SAMPLE_LAST_TUESDAY}`;

export const DEFAULT_SETTINGS: Settings = { units: 'kg', hideWeight: false, restVibrate: true, restSound: false, mealNudges: true };
export const DEFAULT_PROFILE: Profile = {
  name: '', goal: 'maintain', sex: 'unspecified', age: null, heightCm: null, activity: 'moderate',
  experience: 'intermediate', diet: 'none', exclude: [], kcalTarget: null, proteinTarget: null,
};

const food = (id: string) => {
  const f = FOODS.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown fixture food ${id}`);
  return snapOf(f);
};
const entry = (date: string, time: string, id: string, qty = 1): FoodEntry =>
  ({ id: `e-${date}-${time}-${id}`, date, time, slot: slotFor(time), snap: food(id), qty });

type Item = [time: string, id: string, qty?: number];
const BREAKFASTS: Item[][] = [
  [['08:10', 'oats-whey-bowl']],
  [['08:20', 'omelette'], ['08:20', 'toast', 2]],
  [['08:00', 'greek-yogurt', 1.5], ['08:00', 'banana'], ['08:00', 'almonds']],
  [['08:30', 'protein-pancakes'], ['08:30', 'chai']],
];
const LUNCHES: Item[][] = [
  [['13:05', 'chicken-biryani']],
  [['13:15', 'dal', 1.5], ['13:15', 'roti', 2], ['13:15', 'chicken-breast']],
  [['12:50', 'burrito-bowl']],
  [['13:10', 'chicken-karahi'], ['13:10', 'roti', 2]],
  [['13:00', 'chicken-tikka-rice']],
];
const SNACKS: Item[][] = [
  [['16:30', 'paneer-dal-bowl']],
  [['16:15', 'tuna-sandwich']],
  [['16:45', 'whey'], ['16:45', 'banana']],
  [['17:00', 'protein-bar'], ['17:00', 'chai']],
];
const DINNERS: Item[][] = [
  [['21:00', 'salmon-potatoes']],
  [['20:45', 'chicken-karahi'], ['20:45', 'roti', 2]],
  [['21:15', 'spag-bol']],
  [['20:30', 'steak-potato']],
  [['21:00', 'rajma-chawal'], ['21:00', 'greek-yogurt']],
];

/** Coherent weigh-ins, oldest first. `null` = the lifter did not weigh in that day. */
const WEIGHTS: (number | null)[] = [
  76.9, 76.8, null, 76.9, 76.6, 76.7, null, 76.5, 76.6, 76.3, null, 76.4, 76.2, null,
  76.2, 76.0, 76.1, null, 75.9, 75.9, 75.8, 75.7, 75.6, null, 75.5, 75.4, null, 75.3, 75.2,
  75.4, 75.2, null, 75.0, null, 74.8, // the six days before today, exactly as specified
];

/** [kg, reps] of the working sets per week, oldest first; the last value is last week. */
const PROGRESS: Record<string, [number, number][]> = {
  bench: [[57.5, 7], [57.5, 8], [57.5, 9], [60, 7], [60, 8]],
  ohp: [[32.5, 10], [35, 9], [35, 10], [35, 8], [35, 10]],
  'triceps-pushdown': [[22.5, 14], [25, 12], [25, 10], [25, 11], [25, 12]],
  row: [[52.5, 8], [52.5, 8], [55, 7], [52.5, 9], [55, 8]],
  'lat-pulldown': [[50, 9], [50, 10], [47.5, 10], [50, 9], [50, 10]],
  curl: [[12.5, 11], [12.5, 12], [12.5, 10], [12.5, 12], [12.5, 12]],
  squat: [[77.5, 5], [77.5, 6], [77.5, 6], [80, 5], [80, 6]],
  rdl: [[67.5, 8], [70, 7], [70, 8], [67.5, 8], [70, 8]],
  'calf-raise': [[60, 11], [60, 12], [60, 12], [60, 11], [60, 12]],
};

const session = (date: string, routineId: string, week: number): Session => {
  const r = ROUTINES.find((x) => x.id === routineId)!;
  const key = routineId.split('-')[0];
  const mins = key === 'push' ? 48 : key === 'pull' ? 61 : 68;
  return {
    id: `s-${key}-${date}`, name: r.name, routineId, planId: null, date, time: '18:00', status: 'finished',
    startedAt: 0, endedAt: (mins + week) * 60_000, rest: null,
    exercises: r.exercises.map((x) => ({
      id: `x-${date}-${x.exerciseId}`, exerciseId: x.exerciseId, restSec: x.restSec,
      sets: x.sets.map((s, i) => {
        const [kg, reps] = PROGRESS[x.exerciseId][week];
        const drop = s.kind === 'working' ? Math.floor(Math.max(0, i - 1) / 2) : 0;
        return { id: `t-${date}-${x.exerciseId}-${i}`, kind: s.kind, status: 'done' as const, kg: s.kind === 'warmup' ? s.kg : kg, reps: s.kind === 'warmup' ? s.reps : reps - drop };
      }),
    })),
  };
};

export const makeSample = (): Diary => {
  const T = SAMPLE_TODAY;
  const entries: FoodEntry[] = [];
  const completeDays: string[] = [];
  for (let back = 35; back >= 1; back--) {
    const date = addDays(T, -back);
    if (date === SAMPLE_LAST_TUESDAY) {
      entries.push(entry(date, '08:15', 'oats-whey-bowl'), entry(date, '13:00', 'chicken-tikka-rice'), entry(date, '16:30', 'chicken-roti-roll'), entry(date, '21:15', 'salmon-potatoes'));
      completeDays.push(date);
      continue;
    }
    const i = 35 - back;
    const push = weekday(date) === 1;
    const items = [
      ...BREAKFASTS[(i * 3) % 4], ...LUNCHES[(i * 2 + 1) % 5],
      ...(push ? ([['16:30', 'chicken-roti-roll']] as Item[]) : SNACKS[(i * 3 + 1) % 4]),
      ...(i % 9 === 4 ? [] : DINNERS[(i * 3 + 2) % 5]),
      ...(i % 3 === 0 ? ([['11:00', 'apple'], ['22:00', 'greek-yogurt']] as Item[]) : []),
    ];
    entries.push(...items.map(([t, id, q]) => entry(date, t, id, q)));
    if (i % 9 !== 4 && i % 7 !== 6) completeDays.push(date);
  }
  entries.push(entry(T, '08:15', 'oats-whey-bowl'), entry(T, '13:05', 'chicken-biryani'));

  const weighIns: WeighIn[] = WEIGHTS.flatMap((kg, i) => {
    const date = addDays(T, i - WEIGHTS.length);
    return kg === null ? [] : [{ id: `w-${date}`, date, time: '07:20', kg }];
  });

  const sessions = [0, 1, 2, 3, 4].flatMap((w) => {
    const tue = addDays(T, -7 * (5 - w));
    return [session(tue, 'push-a', w), session(addDays(tue, 2), 'pull-a', w), ...(w === 1 ? [] : [session(addDays(tue, 4), 'legs-a', w)])];
  });

  return {
    schema: 1, kind: 'sample',
    profile: { ...DEFAULT_PROFILE, name: 'Sam', goal: 'cut', sex: 'male', age: 28, heightCm: 176, kcalTarget: 2300, proteinTarget: 150 },
    settings: { ...DEFAULT_SETTINGS },
    customFoods: [], customExercises: [], favourites: ['chicken-roti-roll', 'paneer-dal-bowl', 'tuna-sandwich'],
    entries, weighIns, routines: structuredClone(ROUTINES), sessions, plans: [],
    templates: [{ id: 'tpl-push-last', sessionId: SAMPLE_SOURCE_SESSION, name: 'Push A', meals: [{ offsetMin: -90, snap: food('chicken-roti-roll'), qty: 1 }] }],
    completeDays, draft: null,
  };
};

export const makeOwn = (): Diary => ({
  schema: 1, kind: 'own', profile: { ...DEFAULT_PROFILE }, settings: { ...DEFAULT_SETTINGS },
  customFoods: [], customExercises: [], favourites: [], entries: [], weighIns: [],
  // Loads start blank: we do not guess what a new lifter can move.
  routines: ROUTINES.map((r) => ({ ...r, exercises: r.exercises.map((x) => ({ ...x, sets: Array.from({ length: 3 }, () => ({ kind: 'working' as const, kg: null, reps: 8 })) })) })),
  sessions: [], plans: [], templates: [], completeDays: [], draft: null,
});
