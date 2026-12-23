/** Shared contracts. Every feature reads and writes the diary through these shapes. */

export type ISODate = string; // local calendar date, "2026-12-22"
export type HHMM = string; // local wall-clock time, "18:30"

export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type Allergen =
  | 'meat' | 'poultry' | 'fish' | 'dairy' | 'egg' | 'gluten' | 'nuts' | 'soy' | 'pork' | 'beef';

export type Region = 'Pakistan' | 'India' | 'UK' | 'US' | 'Europe' | 'Everyday';

/** `null` means "not specified". It is never treated as zero without telling the user. */
export type Nutrient = number | null;

export interface Food {
  id: string;
  name: string;
  region: Region;
  kind: 'food' | 'meal';
  portion: { label: string; grams: number | null };
  kcal: number;
  protein: number;
  carbs: Nutrient;
  fat: Nutrient;
  aliases: string[];
  /** `null` = the user has not said what it contains. */
  contains: Allergen[] | null;
  ingredients?: string;
  custom?: boolean;
}

/** A frozen copy of a food at the moment it was planned or logged. Values are per one portion. */
export interface FoodSnapshot {
  foodId: string | null;
  name: string;
  portionLabel: string;
  grams: number | null;
  kcal: number;
  protein: number;
  carbs: Nutrient;
  fat: Nutrient;
}

/** A confirmed food. The only thing nutrition totals are ever derived from. */
export interface FoodEntry {
  id: string;
  date: ISODate;
  time: HHMM;
  slot: Slot;
  snap: FoodSnapshot;
  qty: number;
  planMealId?: string;
}

export interface WeighIn { id: string; date: ISODate; time: HHMM; kg: number }

export type Muscle =
  | 'Chest' | 'Back' | 'Shoulders' | 'Triceps' | 'Biceps' | 'Quads' | 'Hamstrings' | 'Glutes' | 'Calves' | 'Core' | 'Cardio';

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  equipment: string;
  kind: 'strength' | 'cardio';
  custom?: boolean;
}

export interface RoutineSet { kind: 'warmup' | 'working'; kg: number | null; reps: number | null; minutes?: number | null }
export interface RoutineExercise { exerciseId: string; restSec: number; sets: RoutineSet[] }
export interface Routine { id: string; name: string; tag: 'Push' | 'Pull' | 'Legs' | 'Custom'; exercises: RoutineExercise[] }

export interface SessionSet extends RoutineSet { id: string; status: 'todo' | 'done' | 'skipped' }
export interface SessionExercise { id: string; exerciseId: string; restSec: number; sets: SessionSet[] }

export interface Session {
  id: string;
  name: string;
  routineId: string | null;
  planId: string | null;
  date: ISODate;
  /** Diary time the workout is recorded at. */
  time: HHMM;
  status: 'active' | 'finished';
  /** Epoch ms, used only for elapsed time. */
  startedAt: number;
  endedAt: number | null;
  exercises: SessionExercise[];
  /** Rest runs against an absolute end time, so it survives reloads and tab switches. */
  rest: { endsAt: number; totalSec: number } | null;
}

export interface PlanMeal {
  id: string;
  /** Minutes relative to workout start. -90 = ninety minutes before. */
  offsetMin: number;
  snap: FoodSnapshot;
  qty: number;
  /** What was eaten in the source session; swaps are always compared against this. */
  original: { snap: FoodSnapshot; qty: number };
  status: 'pending' | 'logged' | 'skipped';
  /** Fixed once logged. Pending meals derive their time from the workout. */
  loggedAt?: { date: ISODate; time: HHMM };
}

export interface Plan {
  id: string;
  name: string;
  date: ISODate;
  time: HHMM;
  /** Start time of the session being replayed, for the before/after view. */
  sourceTime: HHMM;
  sourceDate: ISODate | null;
  sourceSessionId: string | null;
  routineId: string | null;
  exercises: RoutineExercise[];
  meals: PlanMeal[];
  /** Meals linked in the source session. Fixed, so editing the plan never rewrites "last time". */
  before?: { snap: FoodSnapshot; qty: number }[];
  status: 'planned' | 'started' | 'done' | 'cancelled';
}

/** A finished session saved together with the meals the lifter chose. */
export interface Template {
  id: string;
  sessionId: string;
  name: string;
  meals: { offsetMin: number; snap: FoodSnapshot; qty: number }[];
}

export type Goal = 'cut' | 'bulk' | 'maintain' | 'strength';
export type DietPattern = 'none' | 'vegetarian' | 'vegan' | 'pescatarian';

export interface Profile {
  name: string;
  goal: Goal;
  sex: 'male' | 'female' | 'unspecified';
  age: number | null;
  heightCm: number | null;
  activity: 'low' | 'light' | 'moderate' | 'high';
  experience: 'new' | 'intermediate' | 'advanced';
  diet: DietPattern;
  exclude: Allergen[];
  kcalTarget: number | null;
  proteinTarget: number | null;
}

export interface Settings {
  units: 'kg' | 'lb';
  hideWeight: boolean;
  restVibrate: boolean;
  restSound: boolean;
  mealNudges: boolean;
}

export interface Diary {
  schema: 1;
  kind: 'sample' | 'own';
  profile: Profile;
  settings: Settings;
  customFoods: Food[];
  customExercises: Exercise[];
  favourites: string[];
  entries: FoodEntry[];
  weighIns: WeighIn[];
  routines: Routine[];
  sessions: Session[];
  plans: Plan[];
  templates: Template[];
  completeDays: ISODate[];
  /** Unsaved Replay preview. Kept so Back, tab changes and reloads never lose it. */
  draft: Plan | null;
}
