import type { Diary, FoodEntry, FoodSnapshot, ISODate, Plan, PlanMeal, Session, SessionExercise, WeighIn } from '../contracts/types';
import { addDays, rangeEnding, shift } from './dates';
import { sameLoad } from './units';

export interface Totals { kcal: number; protein: number; carbs: number; fat: number; unknownCarbs: number; unknownFat: number; count: number }
export const ZERO: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, unknownCarbs: 0, unknownFat: 0, count: 0 };

export const totalsOf = (items: { snap: FoodSnapshot; qty: number }[]): Totals =>
  items.reduce<Totals>((t, { snap, qty }) => ({
    kcal: t.kcal + snap.kcal * qty,
    protein: t.protein + snap.protein * qty,
    carbs: t.carbs + (snap.carbs ?? 0) * qty,
    fat: t.fat + (snap.fat ?? 0) * qty,
    unknownCarbs: t.unknownCarbs + (snap.carbs === null ? 1 : 0),
    unknownFat: t.unknownFat + (snap.fat === null ? 1 : 0),
    count: t.count + 1,
  }), ZERO);

const byTime = (a: { date: string; time: string }, b: { date: string; time: string }) =>
  (a.date + a.time).localeCompare(b.date + b.time);

/** Only confirmed entries. Plans never reach this function. */
export const entriesOn = (d: Diary, date: ISODate): FoodEntry[] => d.entries.filter((e) => e.date === date).sort(byTime);
export const dayTotals = (d: Diary, date: ISODate) => totalsOf(entriesOn(d, date));

/* ---------- plans ---------- */
export const mealWhen = (p: Pick<Plan, 'date' | 'time'>, m: PlanMeal) => m.loggedAt ?? shift(p.date, p.time, m.offsetMin);

export interface PlannedMeal { plan: Plan; meal: PlanMeal; date: ISODate; time: string }
export const plannedOn = (d: Diary, date: ISODate): PlannedMeal[] =>
  d.plans
    .filter((p) => p.status !== 'cancelled')
    .flatMap((plan) => plan.meals.map((meal) => ({ plan, meal, ...mealWhen(plan, meal) })))
    .filter((x) => x.date === date && x.meal.status !== 'logged')
    .sort(byTime);
export const plansOn = (d: Diary, date: ISODate) => d.plans.filter((p) => p.date === date && p.status !== 'cancelled').sort(byTime);

/* ---------- weight ---------- */
export const weighInOn = (d: Diary, date: ISODate) => d.weighIns.find((w) => w.date === date);
export const latestWeight = (d: Diary, upTo: ISODate): WeighIn | undefined =>
  d.weighIns.filter((w) => w.date <= upTo).sort(byTime).at(-1);

/** Mean of measured days in the 7-day window. Missing days are left out, never counted as zero. */
export const weightAvg = (d: Diary, end: ISODate, days = 7): { avg: number | null; count: number } => {
  const start = addDays(end, 1 - days);
  const xs = d.weighIns.filter((w) => w.date >= start && w.date <= end).map((w) => w.kg);
  return { avg: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null, count: xs.length };
};

/* ---------- training ---------- */
/** Two workouts can share a start time, so the real start breaks the tie. */
const bySession = (a: Session, b: Session) => byTime(a, b) || a.startedAt - b.startedAt;
export const activeSession = (d: Diary) => d.sessions.find((s) => s.status === 'active');
export const finishedSessions = (d: Diary) => d.sessions.filter((s) => s.status === 'finished').sort(bySession);
export const sessionsOn = (d: Diary, date: ISODate) => finishedSessions(d).filter((s) => s.date === date);
export const volume = (s: Session) =>
  s.exercises.reduce((v, x) => v + x.sets.reduce((a, t) =>
    a + (t.status === 'done' && t.kind === 'working' ? (t.kg ?? 0) * (t.reps ?? 0) : 0), 0), 0);
export const doneSets = (s: Session) => s.exercises.flatMap((x) => x.sets).filter((t) => t.status === 'done').length;
export const firstWorking = (x: SessionExercise) => x.sets.find((t) => t.kind === 'working' && t.status === 'done');
/** Epley estimate. Only meaningful for moderate reps, so it is withheld above 12. */
export const e1rm = (kg: number, reps: number) => (reps <= 0 || reps > 12 ? null : reps === 1 ? kg : kg * (1 + reps / 30));

const before = (a: Session, b: Session) => a.id !== b.id && bySession(a, b) < 0;
export const previousFor = (d: Diary, s: Session, exerciseId: string) => {
  for (const p of finishedSessions(d).reverse()) {
    if (!before(p, s)) continue;
    const x = p.exercises.find((e) => e.exerciseId === exerciseId && firstWorking(e));
    if (x) return { session: p, exercise: x };
  }
  return null;
};

export type Comparison =
  | { kind: 'first' }
  | { kind: 'none' }
  | { kind: 'cardio'; now: number; was: number | null }
  | { kind: 'reps'; diff: number; kg: number; now: number; was: number; prev: Session }
  | { kind: 'load'; fromKg: number; toKg: number; now: number; was: number; prev: Session };

/** Compares the first working set only, and only like with like. Exercise ids already pin movement and equipment. */
export const compareLift = (d: Diary, s: Session, x: SessionExercise): Comparison => {
  const now = firstWorking(x);
  const p = previousFor(d, s, x.exerciseId);
  const was = p && firstWorking(p.exercise);
  if (now?.minutes != null) return { kind: 'cardio', now: now.minutes, was: was?.minutes ?? null };
  if (!now || now.kg === null || now.reps === null) return { kind: 'none' };
  if (!p || !was || was.kg === null || was.reps === null) return { kind: 'first' };
  return sameLoad(now.kg, was.kg)
    ? { kind: 'reps', diff: now.reps - was.reps, kg: now.kg, now: now.reps, was: was.reps, prev: p.session }
    : { kind: 'load', fromKg: was.kg, toKg: now.kg, now: now.reps, was: was.reps, prev: p.session };
};

export interface PR { sessionId: string; exerciseId: string; date: ISODate; kind: 'load' | 'reps'; kg: number; reps: number }
/** Walks history in order. A first-ever entry sets a baseline and is never called a record. */
export const allPRs = (d: Diary): PR[] => {
  const out: PR[] = [];
  const seen = new Map<string, { kg: number; reps: number }[]>();
  for (const s of finishedSessions(d)) {
    for (const x of s.exercises) {
      const prior = seen.get(x.exerciseId) ?? [];
      const sets = x.sets.filter((t) => t.status === 'done' && t.kind === 'working' && t.kg !== null && t.reps)
        .map((t) => ({ kg: t.kg!, reps: t.reps! }));
      if (prior.length && sets.length) {
        const top = sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
        const maxKg = Math.max(...prior.map((p) => p.kg));
        const base = { sessionId: s.id, exerciseId: x.exerciseId, date: s.date };
        if (top.kg > maxKg + 0.05) out.push({ ...base, kind: 'load', ...top });
        else {
          const same = prior.filter((p) => sameLoad(p.kg, top.kg));
          if (same.length && top.reps > Math.max(...same.map((p) => p.reps))) out.push({ ...base, kind: 'reps', ...top });
        }
      }
      seen.set(x.exerciseId, [...prior, ...sets]);
    }
  }
  return out;
};
export const prsFor = (d: Diary, sessionId: string) => allPRs(d).filter((p) => p.sessionId === sessionId);

/* ---------- ranges ---------- */
/** Complete days that hold food. An empty day is missing data, never 0 kcal. */
export const completeAverages = (d: Diary, end: ISODate, days: number) => {
  const ds = rangeEnding(end, days).filter((x) => d.completeDays.includes(x) && entriesOn(d, x).length > 0);
  const ts = ds.map((x) => dayTotals(d, x));
  const n = ds.length;
  return { days: n, kcal: n ? ts.reduce((a, t) => a + t.kcal, 0) / n : null, protein: n ? ts.reduce((a, t) => a + t.protein, 0) / n : null };
};
