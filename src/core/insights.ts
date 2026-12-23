import type { Diary, Food, ISODate, Profile } from '../contracts/types';
import { compareLift, completeAverages, dayTotals, finishedSessions, prsFor, weightAvg } from './calc';
import { addDays, slotFor } from './dates';
import { allFoods, dietCheck, exclusions, familiarity } from './match';
import { EXERCISES } from '../fixtures/exercises';
import { atLoad, body, load, num } from './units';

const ACTIVITY = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 } as const;
const GOAL = { cut: 0.83, maintain: 1, strength: 1.03, bulk: 1.1 } as const;
const PROTEIN = { cut: 2, maintain: 1.6, strength: 1.8, bulk: 1.8 } as const;

/** Mifflin-St Jeor starting point. Sex "unspecified" uses the midpoint of the two constants. */
export const suggestTargets = (p: Pick<Profile, 'age' | 'heightCm' | 'sex' | 'activity' | 'goal'>, kg: number | null) => {
  if (!kg || !p.age || !p.heightCm) return null;
  const c = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78;
  const bmr = 10 * kg + 6.25 * p.heightCm - 5 * p.age + c;
  // A cut never suggests eating below resting needs, or below 1,500 kcal.
  const kcal = Math.max(bmr * ACTIVITY[p.activity] * GOAL[p.goal], bmr, 1500);
  return { kcal: Math.round(kcal / 50) * 50, protein: Math.min(220, Math.round((kg * PROTEIN[p.goal]) / 5) * 5) };
};

export const proteinIdeas = (d: Diary, date: ISODate, plannedProtein = 0): { gap: number; ideas: Food[] } | null => {
  const target = d.profile.proteinTarget;
  if (!target) return null;
  const t = dayTotals(d, date);
  const gap = target - t.protein - plannedProtein;
  if (gap < 10) return { gap: Math.max(0, gap), ideas: [] };
  const room = d.profile.kcalTarget ? d.profile.kcalTarget - t.kcal : Infinity;
  const ex = exclusions(d.profile);
  const uses = familiarity(d);
  const ideas = allFoods(d)
    .filter((f) => f.protein >= 15 && f.kcal <= Math.max(room, 200) && dietCheck(f, ex) === 'ok')
    .map((f) => ({ f, s: (f.protein / f.kcal) * 100 + Math.min(uses.get(f.id) ?? 0, 10) * 0.6 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.f);
  return { gap, ideas };
};

/** What this lifter usually logs at this time of day. */
export const shortcuts = (d: Diary, time: string, limit = 6): Food[] => {
  const slot = slotFor(time);
  const n = new Map<string, number>();
  for (const e of d.entries) if (e.snap.foodId) n.set(e.snap.foodId, (n.get(e.snap.foodId) ?? 0) + (e.slot === slot ? 3 : 0.5));
  const foods = allFoods(d);
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => foods.find((f) => f.id === id)).filter((f): f is Food => Boolean(f)).slice(0, limit);
};

export const exerciseName = (d: Diary, id: string) => [...EXERCISES, ...d.customExercises].find((x) => x.id === id)?.name ?? 'Exercise';
export const exerciseOf = (d: Diary, id: string) => [...EXERCISES, ...d.customExercises].find((x) => x.id === id);

/** Plain sentences assembled from the diary. No model is involved, and nothing here claims a cause. */
export const weeklySummary = (d: Diary, end: ISODate): string[] => {
  const out: string[] = [];
  const u = d.settings.units;
  if (!d.settings.hideWeight) {
    const now = weightAvg(d, end);
    const was = weightAvg(d, addDays(end, -7));
    if (now.avg !== null && was.avg !== null) {
      const same = body(now.avg, u) === body(was.avg, u);
      out.push(same ? `Average weight held at ${body(now.avg, u)} ${u}.` : `Average weight moved from ${body(was.avg, u)} to ${body(now.avg, u)} ${u}.`);
    } else if (now.avg !== null) out.push(`Average weight is ${body(now.avg, u)} ${u} from ${now.count} ${now.count === 1 ? 'reading' : 'readings'}.`);
  }
  const from = addDays(end, -6);
  const week = finishedSessions(d).filter((s) => s.date >= from && s.date <= end);
  if (week.length) {
    const prs = week.reduce((n, s) => n + prsFor(d, s.id).length, 0);
    out.push(`You finished ${week.length} ${week.length === 1 ? 'workout' : 'workouts'}${prs ? ` with ${prs} personal ${prs === 1 ? 'record' : 'records'}` : ''}.`);
    const last = week.at(-1)!;
    for (const x of last.exercises.slice(0, 1)) {
      const c = compareLift(d, last, x);
      if (c.kind === 'reps') out.push(c.diff === 0 ? `${exerciseName(d, x.exerciseId)} held at ${c.kg ? `${load(c.kg, u)} ${u} × ${c.now}` : `${c.now} reps`}.` : `${exerciseName(d, x.exerciseId)} went from ${c.was} to ${c.now} reps${atLoad(c.kg, u)}.`);
      if (c.kind === 'load') out.push(`${exerciseName(d, x.exerciseId)} moved from ${load(c.fromKg, u)} to ${load(c.toKg, u)} ${u}.`);
    }
  }
  const avg = completeAverages(d, end, 7);
  if (avg.days) out.push(`You marked ${avg.days} ${avg.days === 1 ? 'day' : 'days'} complete, averaging ${num(avg.kcal!)} kcal and ${num(avg.protein!)} g of protein.`);
  return out;
};
