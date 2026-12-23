import type {
  Diary, Exercise, Food, FoodEntry, FoodSnapshot, HHMM, ISODate, Plan, PlanMeal, Profile, Routine, RoutineExercise,
  Session, SessionSet, Settings, WeighIn,
} from '../contracts/types';
import { previousFor } from './calc';
import { minutesBetween, slotFor } from './dates';

/**
 * Every mutation of the diary lives here as a recipe on an Immer draft, so the rules can be
 * tested without UI and a future sync layer has one place to hook into.
 */
export const uid = (prefix = 'id'): string =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`}`;

const plainSnap = (s: FoodSnapshot): FoodSnapshot => ({ ...s });
const findMeal = (d: Diary, planId: string, mealId: string) => {
  const plan = d.plans.find((p) => p.id === planId);
  const meal = plan?.meals.find((m) => m.id === mealId);
  return plan && meal ? { plan, meal } : null;
};
/** Every live copy of a planned meal: the saved plan and, while it is being edited, the open preview. */
const mealCopies = (d: Diary, mealId: string | undefined) =>
  mealId ? [...d.plans, ...(d.draft ? [d.draft] : [])].flatMap((p) => p.meals).filter((m) => m.id === mealId) : [];
export const entryIdFor = (mealId: string) => `e-${mealId}`;

/* ---------- food ---------- */
export type NewEntry = Omit<FoodEntry, 'id'> & { id?: string };
export const addEntries = (d: Diary, items: NewEntry[]) => {
  for (const it of items) {
    const id = it.id ?? uid('e');
    if (!d.entries.some((e) => e.id === id)) d.entries.push({ ...it, id });
  }
};
export const editEntry = (d: Diary, id: string, patch: Partial<Pick<FoodEntry, 'qty' | 'time' | 'slot' | 'snap' | 'date'>>) => {
  const e = d.entries.find((x) => x.id === id);
  if (!e) return;
  Object.assign(e, patch);
  for (const m of mealCopies(d, e.planMealId)) {
    m.qty = e.qty; m.snap = plainSnap(e.snap); m.loggedAt = { date: e.date, time: e.time };
  }
};
/** Removing a confirmed record hands its plan item back as pending, unless that plan was cancelled. */
export const deleteEntry = (d: Diary, id: string) => {
  const e = d.entries.find((x) => x.id === id);
  if (!e) return;
  d.entries = d.entries.filter((x) => x.id !== id);
  for (const p of d.plans) if (p.status === 'cancelled') p.meals = p.meals.filter((m) => m.id !== e.planMealId);
  for (const m of mealCopies(d, e.planMealId)) { m.status = 'pending'; delete m.loggedAt; }
};
/** Idempotent: the entry id is derived from the plan item, so a repeat can only update it. */
export const confirmMeal = (
  d: Diary, planId: string, mealId: string, at: { date: ISODate; time: HHMM; qty?: number; snap?: FoodSnapshot },
) => {
  const f = findMeal(d, planId, mealId);
  if (!f) return;
  const { meal } = f;
  if (at.qty) meal.qty = at.qty;
  if (at.snap) meal.snap = plainSnap(at.snap);
  for (const m of mealCopies(d, mealId)) {
    m.qty = meal.qty; m.snap = plainSnap(meal.snap); m.status = 'logged'; m.loggedAt = { date: at.date, time: at.time };
  }
  const id = entryIdFor(mealId);
  const rec: FoodEntry = { id, planMealId: mealId, date: at.date, time: at.time, slot: slotFor(at.time), qty: meal.qty, snap: plainSnap(meal.snap) };
  const i = d.entries.findIndex((e) => e.id === id);
  if (i >= 0) d.entries[i] = rec; else d.entries.push(rec);
};
export const setMealStatus = (d: Diary, planId: string, mealId: string, status: 'pending' | 'skipped') => {
  const f = findMeal(d, planId, mealId);
  if (f && f.meal.status !== 'logged') for (const m of mealCopies(d, mealId)) m.status = status;
};
export const patchPlanMeal = (d: Diary, planId: string, mealId: string, patch: { snap?: FoodSnapshot; qty?: number }) => {
  const f = findMeal(d, planId, mealId);
  if (f && f.meal.status !== 'logged') for (const m of mealCopies(d, mealId)) Object.assign(m, patch);
};
export const toggleFavourite = (d: Diary, foodId: string) => {
  d.favourites = d.favourites.includes(foodId) ? d.favourites.filter((x) => x !== foodId) : [...d.favourites, foodId];
};
export const saveCustomFood = (d: Diary, food: Food) => {
  const i = d.customFoods.findIndex((f) => f.id === food.id);
  if (i >= 0) d.customFoods[i] = food; else d.customFoods.unshift(food);
};
export const deleteCustomFood = (d: Diary, id: string) => {
  d.customFoods = d.customFoods.filter((f) => f.id !== id);
  d.favourites = d.favourites.filter((x) => x !== id);
};
export const setDayComplete = (d: Diary, date: ISODate, on: boolean) => {
  d.completeDays = on ? [...new Set([...d.completeDays, date])] : d.completeDays.filter((x) => x !== date);
};

/* ---------- weight ---------- */
/** One reading per day. Saving again on the same day replaces the value. */
export const saveWeighIn = (d: Diary, w: Omit<WeighIn, 'id'> & { id?: string }) => {
  d.weighIns = d.weighIns.filter((x) => x.id !== w.id && x.date !== w.date);
  d.weighIns.push({ id: w.id ?? uid('w'), date: w.date, time: w.time, kg: w.kg });
};
export const deleteWeighIn = (d: Diary, id: string) => { d.weighIns = d.weighIns.filter((w) => w.id !== id); };

/* ---------- routines ---------- */
export const saveRoutine = (d: Diary, r: Routine) => {
  const i = d.routines.findIndex((x) => x.id === r.id);
  if (i >= 0) d.routines[i] = r; else d.routines.push(r);
};
export const deleteRoutine = (d: Diary, id: string) => { d.routines = d.routines.filter((r) => r.id !== id); };
export const saveCustomExercise = (d: Diary, x: Exercise) => { d.customExercises.push(x); };

/* ---------- sessions ---------- */
export interface StartArgs {
  name: string; routineId: string | null; planId: string | null; exercises: RoutineExercise[]; date: ISODate; time: HHMM; now: number;
}
const freshSets = (sets: RoutineExercise['sets']): SessionSet[] =>
  sets.map((s) => ({ id: uid('t'), kind: s.kind, kg: s.kg, reps: s.reps, minutes: s.minutes ?? null, status: 'todo' }));

/** Only one workout can be active. A second start is ignored so a double tap cannot fork it. */
export const startSession = (d: Diary, a: StartArgs) => {
  if (d.sessions.some((s) => s.status === 'active')) return;
  const s: Session = {
    id: uid('s'), name: a.name, routineId: a.routineId, planId: a.planId, date: a.date, time: a.time, status: 'active',
    startedAt: a.now, endedAt: null, rest: null,
    exercises: a.exercises.map((x) => ({ id: uid('x'), exerciseId: x.exerciseId, restSec: x.restSec, sets: freshSets(x.sets) })),
  };
  for (const x of s.exercises) prefill(d, s, x);
  d.sessions.push(s);
  const p = d.plans.find((x) => x.id === a.planId);
  if (p) p.status = 'started';
};
/** Last time's numbers become editable suggestions. They stay "todo" until the lifter logs them. */
const prefill = (d: Diary, s: Session, x: Session['exercises'][number]) => {
  const prev = previousFor(d, s, x.exerciseId);
  if (!prev) return;
  for (const kind of ['warmup', 'working'] as const) {
    const was = prev.exercise.sets.filter((t) => t.kind === kind && t.status === 'done');
    x.sets.filter((t) => t.kind === kind).forEach((t, i) => {
      const w = was[i] ?? was.at(-1);
      if (w) { t.kg = w.kg; t.reps = w.reps; t.minutes = w.minutes ?? null; }
    });
  }
};
const active = (d: Diary) => d.sessions.find((s) => s.status === 'active');
const findSet = (d: Diary, setId: string) => {
  const s = active(d);
  for (const x of s?.exercises ?? []) {
    const t = x.sets.find((y) => y.id === setId);
    if (t) return { s: s!, x, t };
  }
  return null;
};
export const logSet = (d: Diary, setId: string, v: { kg?: number | null; reps?: number | null; minutes?: number | null }, now: number) => {
  const f = findSet(d, setId);
  if (!f) return;
  const first = f.t.status !== 'done';
  Object.assign(f.t, v, { status: 'done' });
  if (!first) return;
  // Carry an adjusted load forward to the sets still to come.
  if (f.t.kind === 'working' && v.kg != null) for (const t of f.x.sets) if (t.kind === 'working' && t.status === 'todo') t.kg = v.kg;
  f.s.rest = f.x.restSec > 0 ? { endsAt: now + f.x.restSec * 1000, totalSec: f.x.restSec } : null;
};
export const setSetStatus = (d: Diary, setId: string, status: 'todo' | 'skipped') => { const f = findSet(d, setId); if (f) f.t.status = status; };
export const setSetKind = (d: Diary, setId: string, kind: 'warmup' | 'working') => { const f = findSet(d, setId); if (f) f.t.kind = kind; };
export const removeSet = (d: Diary, setId: string) => { const f = findSet(d, setId); if (f) f.x.sets = f.x.sets.filter((t) => t.id !== setId); };
export const addSet = (d: Diary, exId: string, kind: 'warmup' | 'working') => {
  const x = active(d)?.exercises.find((e) => e.id === exId);
  if (!x) return;
  const like = x.sets.filter((t) => t.kind === kind).at(-1) ?? x.sets.at(-1);
  const t: SessionSet = { id: uid('t'), kind, kg: like?.kg ?? null, reps: like?.reps ?? null, minutes: like?.minutes ?? null, status: 'todo' };
  if (kind === 'warmup') x.sets.splice(x.sets.filter((y) => y.kind === 'warmup').length, 0, t); else x.sets.push(t);
};
export const addSessionExercise = (d: Diary, exerciseId: string, cardio: boolean) => {
  const s = active(d);
  if (!s) return;
  const set = { kind: 'working' as const, kg: null, reps: null, minutes: cardio ? 10 : null };
  const x = { id: uid('x'), exerciseId, restSec: cardio ? 0 : 90, sets: freshSets(cardio ? [set] : [set, set, set]) };
  prefill(d, s, x);
  s.exercises.push(x);
};
export const removeSessionExercise = (d: Diary, exId: string) => {
  const s = active(d);
  if (s) s.exercises = s.exercises.filter((x) => x.id !== exId);
};
export const setRestSec = (d: Diary, exId: string, sec: number) => {
  const x = active(d)?.exercises.find((e) => e.id === exId);
  if (x) x.restSec = sec;
};
export const adjustRest = (d: Diary, sec: number, now: number) => {
  const s = active(d);
  if (!s?.rest) return;
  s.rest.endsAt = Math.max(now, s.rest.endsAt + sec * 1000);
  s.rest.totalSec = Math.max(1, s.rest.totalSec + sec);
};
export const clearRest = (d: Diary) => { const s = active(d); if (s) s.rest = null; };
/** Safe to call twice. Sets never logged become "skipped" rather than disappearing. */
export const finishSession = (d: Diary, id: string, now: number) => {
  const s = d.sessions.find((x) => x.id === id);
  if (!s || s.status === 'finished') return;
  s.status = 'finished';
  s.endedAt = now;
  s.rest = null;
  for (const x of s.exercises) for (const t of x.sets) if (t.status === 'todo') t.status = 'skipped';
  const p = d.plans.find((x) => x.id === s.planId);
  if (p) p.status = 'done';
};
export const discardSession = (d: Diary, id: string) => {
  const s = d.sessions.find((x) => x.id === id);
  if (!s || s.status !== 'active') return;
  d.sessions = d.sessions.filter((x) => x.id !== id);
  const p = d.plans.find((x) => x.id === s.planId);
  if (p) p.status = 'planned';
};

/* ---------- replay ---------- */
export const toRoutineExercises = (s: Session): RoutineExercise[] =>
  s.exercises
    .map((x) => ({
      exerciseId: x.exerciseId, restSec: x.restSec,
      sets: x.sets.filter((t) => t.status === 'done').map((t) => ({ kind: t.kind, kg: t.kg, reps: t.reps, minutes: t.minutes ?? null })),
    }))
    .filter((x) => x.sets.length);

export const newPlanMeal = (snap: FoodSnapshot, qty: number, offsetMin: number): PlanMeal =>
  ({ id: uid('m'), offsetMin, snap: plainSnap(snap), qty, original: { snap: plainSnap(snap), qty }, status: 'pending' });

/** That day's food, plus anything linked to the plan or eaten within six hours across midnight. */
export const nearbyMeals = (d: Diary, s: Session) =>
{
  const linked = new Set((d.plans.find((p) => p.id === s.planId)?.meals ?? []).map((m) => m.id));
  return d.entries
    .map((entry) => ({ entry, offsetMin: minutesBetween(s.date, s.time, entry.date, entry.time) }))
    .filter((x) => x.entry.date === s.date || Math.abs(x.offsetMin) <= 360 || (x.entry.planMealId && linked.has(x.entry.planMealId)))
    .sort((a, b) => a.offsetMin - b.offsetMin);
};

/** Builds a brand new plan with fresh ids. The source session and its meals are only read. */
export const draftFromSession = (d: Diary, s: Session, date: ISODate, time: HHMM = s.time): Plan => {
  const tpl = d.templates.find((t) => t.sessionId === s.id);
  const meals = tpl
    ? tpl.meals
    : nearbyMeals(d, s).filter((m) => m.offsetMin >= -180 && m.offsetMin <= 120).map((m) => ({ offsetMin: m.offsetMin, snap: m.entry.snap, qty: m.entry.qty }));
  return {
    id: uid('p'), name: s.name, date, time, sourceTime: s.time, sourceDate: s.date, sourceSessionId: s.id, routineId: s.routineId,
    exercises: toRoutineExercises(s), meals: meals.map((m) => newPlanMeal(m.snap, m.qty, m.offsetMin)),
    before: meals.map((m) => ({ snap: plainSnap(m.snap), qty: m.qty })), status: 'planned',
  };
};
export const draftFromRoutine = (r: Routine, date: ISODate, time: HHMM): Plan => ({
  id: uid('p'), name: r.name, date, time, sourceTime: time, sourceDate: null, sourceSessionId: null, routineId: r.id,
  exercises: r.exercises, meals: [], before: [], status: 'planned',
});

/** Writes the preview. Saving again updates the same plan; anything already logged is left alone. */
export const saveDraft = (d: Diary) => {
  const draft = d.draft;
  if (!draft) return;
  const i = d.plans.findIndex((p) => p.id === draft.id);
  const next: Plan = JSON.parse(JSON.stringify(draft));
  if (i < 0) d.plans.push(next);
  else {
    const stored = d.plans[i];
    const settled = stored.meals.filter((m) => m.status === 'logged');
    next.meals = [
      ...settled,
      // Only the diary can say a meal was eaten. If its record is gone, the meal is planned again.
      ...next.meals.filter((m) => !settled.some((x) => x.id === m.id))
        .map(({ loggedAt: _, ...m }): PlanMeal => (m.status === 'logged' ? { ...m, status: 'pending' } : m)),
    ];
    if (stored.status !== 'planned') { next.status = stored.status; next.date = stored.date; next.time = stored.time; next.exercises = stored.exercises; }
    d.plans[i] = next;
  }
  d.draft = null;
};
/** Drops what is still pending. Confirmed food stays in the diary. */
export const cancelPlan = (d: Diary, id: string) => {
  const p = d.plans.find((x) => x.id === id);
  if (!p || p.status !== 'planned') return;
  p.status = 'cancelled';
  p.meals = p.meals.filter((m) => m.status === 'logged');
  if (d.draft?.id === id) d.draft = null;
};
export const saveTemplate = (d: Diary, sessionId: string, entryIds: string[]) => {
  const s = d.sessions.find((x) => x.id === sessionId);
  if (!s) return;
  const meals = d.entries
    .filter((e) => entryIds.includes(e.id))
    .map((e) => ({ offsetMin: minutesBetween(s.date, s.time, e.date, e.time), snap: plainSnap(e.snap), qty: e.qty }))
    .sort((a, b) => a.offsetMin - b.offsetMin);
  const i = d.templates.findIndex((t) => t.sessionId === sessionId);
  if (i >= 0) d.templates[i].meals = meals; else d.templates.push({ id: uid('tpl'), sessionId, name: s.name, meals });
  // An unsaved preview of this day follows the new choice. A saved plan is left as it is.
  const dr = d.draft;
  if (dr?.sourceSessionId === sessionId && !d.plans.some((p) => p.id === dr.id)) {
    dr.meals = meals.map((m) => newPlanMeal(m.snap, m.qty, m.offsetMin));
    dr.before = meals.map((m) => ({ snap: plainSnap(m.snap), qty: m.qty }));
  }
};

/* ---------- profile ---------- */
export const patchProfile = (d: Diary, p: Partial<Profile>) => { Object.assign(d.profile, p); };
export const patchSettings = (d: Diary, s: Partial<Settings>) => { Object.assign(d.settings, s); };
