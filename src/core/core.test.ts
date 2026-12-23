import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import type { Diary } from '../contracts/types';
import { makeOwn, makeSample, SAMPLE_LAST_TUESDAY, SAMPLE_SOURCE_SESSION, SAMPLE_TODAY as T } from '../fixtures/sample';
import { FOODS } from '../fixtures/foods';
import * as A from './actions';
import * as C from './calc';
import { addDays, isDate, shift } from './dates';
import { suggestTargets, weeklySummary } from './insights';
import { exclusions, familiarity, findSwaps, searchFoods, snapOf } from './match';
import { parseFoodText } from './parser';
import { fromUnit, load, parseNum, portion, toUnit } from './units';

const run = (d: Diary, ...fs: ((d: Diary) => void)[]) => fs.reduce((x, f) => produce(x, (y) => { f(y); }), d);
const food = (id: string) => FOODS.find((f) => f.id === id)!;
const total = (d: Diary, date = T) => { const t = C.dayTotals(d, date); return [t.kcal, t.protein]; };
const source = (d: Diary) => d.sessions.find((s) => s.id === SAMPLE_SOURCE_SESSION)!;
const planned = (time = '20:00', swap = true) => {
  let d = makeSample();
  d = run(d, (x) => { x.draft = A.draftFromSession(x, source(x), T); });
  d = run(d, (x) => { x.draft!.time = time; if (swap) x.draft!.meals[0].snap = snapOf(food('paneer-dal-bowl')); });
  return run(d, A.saveDraft);
};

describe('sample day', () => {
  it('loads 1,260 kcal and 72 g, plus coherent history', () => {
    const d = makeSample();
    expect(total(d)).toEqual([1260, 72]);
    expect(new Set(d.entries.map((e) => e.date)).size).toBeGreaterThanOrEqual(30);
    expect(new Set(d.entries.map((e) => e.id)).size).toBe(d.entries.length);
  });
  it('averages 75.0 over five measured days once 74.6 is logged', () => {
    const d = run(makeSample(), (x) => A.saveWeighIn(x, { date: T, time: '07:30', kg: 74.6 }));
    const w = C.weightAvg(d, T);
    expect(w.count).toBe(5);
    expect(w.avg).toBeCloseTo(75, 10);
  });
  it('starts empty for a new diary', () => {
    const d = makeOwn();
    expect([d.entries.length, d.sessions.length, d.weighIns.length, d.plans.length]).toEqual([0, 0, 0, 0]);
    expect(C.weightAvg(d, T)).toEqual({ avg: null, count: 0 });
  });
});

describe('replay', () => {
  it('moves the linked meal 16:30 → 18:30 without touching totals or history', () => {
    const base = makeSample();
    const d = planned('20:00', false);
    expect(C.plannedOn(d, T).map((m) => [m.time, m.meal.snap.name])).toEqual([['18:30', 'Chicken roti roll']]);
    expect(total(d)).toEqual([1260, 72]);
    expect(d.entries).toEqual(base.entries);
    expect(d.sessions).toEqual(base.sessions);
    expect(C.entriesOn(d, SAMPLE_LAST_TUESDAY)).toEqual(C.entriesOn(base, SAMPLE_LAST_TUESDAY));
  });
  it('saves once and confirms once, however often it is tapped', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, A.saveDraft, (x) => { x.draft = JSON.parse(JSON.stringify(x.plans[0])); }, A.saveDraft);
    const go = (x: Diary) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:35' });
    d = run(d, go, go, go);
    expect(d.plans).toHaveLength(1);
    expect(d.entries.filter((e) => e.planMealId === p.meals[0].id)).toHaveLength(1);
    expect(total(d)).toEqual([1700, 102]);
    const before = d;
    d = run(d, (x) => A.editEntry(x, A.entryIdFor(p.meals[0].id), { qty: 0.5 }));
    expect(total(d)).toEqual([1480, 87]);
    expect(total(before)).toEqual([1700, 102]);
  });
  it('leaves a logged meal at its actual time when training moves again', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, (x) => { x.plans[0].meals.push(A.newPlanMeal(snapOf(food('whey')), 1, 60)); });
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:35' }));
    d = run(d, (x) => { x.draft = JSON.parse(JSON.stringify(x.plans[0])); x.draft!.time = '21:00'; }, A.saveDraft);
    const [bowl, whey] = d.plans[0].meals;
    expect(C.mealWhen(d.plans[0], bowl)).toEqual({ date: T, time: '18:35' });
    expect(C.mealWhen(d.plans[0], whey)).toEqual({ date: T, time: '22:00' });
    expect(d.entries.find((e) => e.planMealId === bowl.id)!.time).toBe('18:35');
  });
  it('does not resurrect a meal logged while a stale preview was open', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, (x) => { x.draft = JSON.parse(JSON.stringify(x.plans[0])); });
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:30' }), A.saveDraft);
    expect(d.plans[0].meals[0].status).toBe('logged');
    expect(total(d)).toEqual([1700, 102]);
  });
  it('rolls meals across midnight both ways', () => {
    expect(shift('2026-12-22', '00:30', -90)).toEqual({ date: '2026-12-21', time: '23:00' });
    expect(shift('2026-12-31', '23:30', 60)).toEqual({ date: '2027-01-01', time: '00:30' });
    const d = planned('00:45');
    expect(C.plannedOn(d, addDays(T, -1))[0].time).toBe('23:15');
    expect(C.plannedOn(d, T)).toHaveLength(0);
  });
  it('cancels only pending items', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:30' }), (x) => A.cancelPlan(x, p.id));
    expect(total(d)).toEqual([1700, 102]);
    expect(C.plansOn(d, T)).toHaveLength(0);
  });
  it('gives a second copy fresh ids', () => {
    const d = makeSample();
    const [a, b] = [A.draftFromSession(d, source(d), T), A.draftFromSession(d, source(d), addDays(T, 7))];
    expect(a.id).not.toBe(b.id);
    expect(a.meals[0].id).not.toBe(b.meals[0].id);
  });
  it('returns a deleted entry to pending', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:30' }), (x) => A.deleteEntry(x, A.entryIdFor(p.meals[0].id)));
    expect(d.plans[0].meals[0].status).toBe('pending');
    expect(total(d)).toEqual([1260, 72]);
  });
});

describe('workout', () => {
  const start = (d: Diary) => run(d, (x) => A.startSession(x, { name: 'Push A', routineId: 'push-a', planId: x.plans[0]?.id ?? null, exercises: x.plans[0].exercises, date: T, time: '20:00', now: 1e6 }));
  it('logs +1 rep, sets a rest end time, finishes once, and leaves food alone', () => {
    let d = start(planned());
    d = start(d);
    expect(d.sessions.filter((s) => s.status === 'active')).toHaveLength(1);
    const s = C.activeSession(d)!;
    const bench = s.exercises[0].sets.find((t) => t.kind === 'working')!;
    expect([bench.kg, bench.reps, bench.status]).toEqual([60, 8, 'todo']);
    d = run(d, (x) => A.logSet(x, bench.id, { kg: 60, reps: 9 }, 2e6));
    expect(C.activeSession(d)!.rest).toEqual({ endsAt: 2e6 + 120_000, totalSec: 120 });
    d = run(d, (x) => A.finishSession(x, s.id, 3e6), (x) => A.finishSession(x, s.id, 9e6));
    const f = d.sessions.find((x) => x.id === s.id)!;
    expect(f.endedAt).toBe(3e6);
    expect(C.compareLift(d, f, f.exercises[0])).toMatchObject({ kind: 'reps', diff: 1, kg: 60, now: 9, was: 8 });
    expect(C.prsFor(d, s.id)).toMatchObject([{ exerciseId: 'bench', kind: 'reps', kg: 60, reps: 9 }]);
    expect(C.volume(f)).toBe(540);
    expect(f.exercises[1].sets.every((t) => t.status === 'skipped')).toBe(true);
    expect(C.compareLift(d, f, f.exercises[1])).toEqual({ kind: 'none' });
    expect(total(d)).toEqual([1260, 72]);
    expect(d.plans[0].status).toBe('done');
  });
  it('never calls a first entry a record, or compares different loads as reps', () => {
    let d = start(planned());
    const s = C.activeSession(d)!;
    const bench = s.exercises[0].sets.find((t) => t.kind === 'working')!;
    d = run(d, (x) => A.addSessionExercise(x, 'hip-thrust', false));
    const hip = C.activeSession(d)!.exercises.at(-1)!.sets[0];
    d = run(d, (x) => A.logSet(x, bench.id, { kg: 62.5, reps: 6 }, 0), (x) => A.logSet(x, hip.id, { kg: 100, reps: 8 }, 0), (x) => A.finishSession(x, s.id, 1));
    const f = d.sessions.find((x) => x.id === s.id)!;
    expect(C.compareLift(d, f, f.exercises[0]).kind).toBe('load');
    expect(C.compareLift(d, f, f.exercises.at(-1)!).kind).toBe('first');
    expect(C.prsFor(d, s.id).map((p) => p.exerciseId)).toEqual(['bench']);
  });
  it('reuses the bowl after saving with meals, and discards cleanly', () => {
    let d = planned();
    const p = d.plans[0];
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:30' }));
    d = start(d);
    const s = C.activeSession(d)!;
    const undone = run(d, (x) => A.discardSession(x, s.id));
    expect(undone.plans[0].status).toBe('planned');
    d = run(d, (x) => A.logSet(x, s.exercises[0].sets[0].id, {}, 0), (x) => A.finishSession(x, s.id, 1), (x) => A.saveTemplate(x, s.id, [A.entryIdFor(p.meals[0].id)]));
    const next = A.draftFromSession(d, d.sessions.find((x) => x.id === s.id)!, addDays(T, 7));
    expect(next.meals.map((m) => [m.snap.name, m.offsetMin, m.status])).toEqual([['Paneer and dal bowl', -90, 'pending']]);
    expect(d.weighIns.some((w) => w.date === addDays(T, 7))).toBe(false);
  });
});

describe('food helpers', () => {
  it('offers both sample swaps, familiar first, with the right deltas', () => {
    const d = makeSample();
    const roll = { snap: snapOf(food('chicken-roti-roll')), qty: 1 };
    const s = findSwaps(roll, FOODS, exclusions(d.profile), familiarity(d));
    expect(s.slice(0, 2).map((x) => x.food.id).sort()).toEqual(['paneer-dal-bowl', 'tuna-sandwich']);
    expect(s.find((x) => x.food.id === 'paneer-dal-bowl')).toMatchObject({ dKcal: 20, dProtein: -2 });
    expect(s.find((x) => x.food.id === 'tuna-sandwich')).toMatchObject({ dKcal: -15, dProtein: 1 });
    expect(findSwaps(roll, FOODS, exclusions({ diet: 'vegan', exclude: ['soy'] }), new Map())).toEqual([]);
    expect(findSwaps(roll, [{ ...food('tuna-sandwich'), contains: null }], exclusions({ diet: 'vegetarian', exclude: [] }), new Map())).toEqual([]);
  });
  it('matches local spellings', () => {
    for (const q of ['dal', 'daal', 'dhal']) expect(searchFoods(FOODS, q).map((f) => f.id)).toContain('dal');
  });
  it('reads the example sentence', () => {
    const r = parseFoodText('I ate 2 rotis, 150 grams of chicken and one bowl of daal.', FOODS);
    expect(r.map((x) => [x.food?.id, x.qty, x.status])).toEqual([['roti', 2, 'matched'], ['chicken-breast', 1.5, 'matched'], ['dal', 1, 'matched']]);
    const odd = parseFoodText('3 eggs + 1 zorblax, half a naan', FOODS);
    expect(odd.map((x) => [x.food?.id ?? null, x.qty, x.status])).toEqual([['egg', 3, 'matched'], [null, 1, 'unknown'], ['naan', 0.5, 'matched']]);
  });
  it('counts unspecified nutrients instead of hiding them', () => {
    const t = C.totalsOf([{ snap: { ...snapOf(food('roti')), fat: null }, qty: 2 }]);
    expect([t.fat, t.unknownFat, t.kcal]).toEqual([0, 1, 240]);
  });
});

describe('units and text', () => {
  it('round-trips kg and lb', () => {
    for (const kg of [60, 74.6, 2.5, 101.25]) expect(fromUnit(toUnit(kg, 'lb'), 'lb')).toBeCloseTo(kg, 9);
    expect([load(60, 'kg'), load(60, 'lb'), portion(1.5), portion(0.5), portion(2)]).toEqual(['60', '132.3', '1½', '½', '2']);
    expect([isDate('2026-02-30'), isDate('2026-02-28')]).toEqual([false, true]);
  });
  it('writes a summary and never suggests an unsafe target', () => {
    const d = run(makeSample(), (x) => A.saveWeighIn(x, { date: T, time: '07:30', kg: 74.6 }));
    expect(weeklySummary(d, T)[0]).toBe('Average weight moved from 75.4 to 75.0 kg.');
    expect(suggestTargets({ age: 60, heightCm: 150, sex: 'female', activity: 'low', goal: 'cut' }, 45)!.kcal).toBe(1500);
  });
});

describe('QA regressions', () => {
  const logRoll = (time = '18:30') => { let d = planned('20:00', false); const p = d.plans[0]; d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time })); return { d, p, id: A.entryIdFor(p.meals[0].id) }; };
  const openDraft = (d: Diary) => { d.draft = JSON.parse(JSON.stringify(d.plans[0])); };
  it('M1: an open preview learns that its meal was logged', () => {
    let d = planned('20:00', false);
    const p = d.plans[0];
    d = run(d, openDraft, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: T, time: '18:30' }));
    expect(d.draft!.meals[0]).toMatchObject({ status: 'logged', loggedAt: { date: T, time: '18:30' } });
  });
  it('M2: un-logging during an edit keeps the meal in the plan', () => {
    const { d, id } = logRoll();
    const now = run(d, openDraft, (x) => A.deleteEntry(x, id), A.saveDraft);
    expect(now.plans[0].meals.map((m) => [m.status, m.loggedAt])).toEqual([['pending', undefined]]);
  });
  it('M3: a cancelled plan does not come back when its meal is deleted', () => {
    const { d, p, id } = logRoll();
    const now = run(d, (x) => A.cancelPlan(x, p.id), (x) => A.deleteEntry(x, id));
    expect(C.plannedOn(now, T)).toEqual([]);
    expect(total(now)).toEqual([1260, 72]);
  });
  it('M4: the source meals are fixed however the preview changes', () => {
    const d = run(makeSample(), (x) => { x.draft = A.draftFromSession(x, source(x), T); }, (x) => { x.draft!.meals = [A.newPlanMeal(snapOf(food('whey')), 1, 0)]; });
    expect(C.totalsOf(d.draft!.before!).kcal).toBe(420);
  });
  it('M5: a second workout at the same time compares with the first', () => {
    const go = (d: Diary, now: number) => {
      d = run(d, (x) => A.startSession(x, { name: 'Push A', routineId: 'push-a', planId: null, exercises: x.routines.find((r) => r.id === 'push-a')!.exercises, date: T, time: '18:00', now }));
      const s = C.activeSession(d)!;
      const b = s.exercises[0].sets.find((t) => t.kind === 'working')!;
      d = run(d, (x) => A.logSet(x, b.id, { kg: 60, reps: 9 }, now), (x) => A.finishSession(x, s.id, now + 1));
      return { d, s: d.sessions.find((x) => x.id === s.id)!, was: b.reps };
    };
    const t0 = Date.now();
    const one = go(makeSample(), t0), two = go(one.d, t0 + 1000);
    expect([one.was, two.was]).toEqual([8, 9]);
    expect(C.compareLift(two.d, two.s, two.s.exercises[0])).toMatchObject({ kind: 'reps', diff: 0 });
    expect(C.compareLift(two.d, one.s, one.s.exercises[0])).toMatchObject({ kind: 'reps', diff: 1 });
  });
  it('M6: a linked meal before midnight is offered after the workout', () => {
    let d = planned('00:45', false);
    const p = d.plans[0];
    d = run(d, (x) => A.confirmMeal(x, p.id, p.meals[0].id, { date: addDays(T, -1), time: '23:15' }),
      (x) => A.startSession(x, { name: 'Push A', routineId: null, planId: p.id, exercises: p.exercises, date: T, time: '00:45', now: 1 }));
    expect(A.nearbyMeals(d, C.activeSession(d)!).find((m) => m.entry.planMealId === p.meals[0].id)?.offsetMin).toBe(-90);
  });
  it('M7: reads thousands and decimal commas', () => {
    expect(['1,200', '1,234,567', '72,5', '72.5', '0,125', '1,2000', '-2', 'abc'].map(parseNum)).toEqual([1200, 1234567, 72.5, 72.5, 0.125, 1.2, null, null]);
  });
  it('M8 and m5: reads mixed fractions and amounts in other places', () => {
    const r = (s: string) => parseFoodText(s, FOODS).map((x) => [x.food?.id ?? null, x.qty]);
    for (const s of ['1½ rotis', '1 1/2 rotis', '1,5 rotis', 'one and a half rotis', '1 and a half rotis']) expect([s, r(s)]).toEqual([s, [['roti', 1.5]]]);
    expect(r('chicken 150g')).toEqual([['chicken-breast', 1.5]]);
    expect(r('eggs x2')).toEqual([['egg', 2]]);
    expect(r('2x eggs')).toEqual([['egg', 2]]);
    expect(r('half a dozen eggs')).toEqual([['egg', 6]]);
    expect(r('2 rotis with dal')).toEqual([['roti', 2], ['dal', 1]]);
    expect(r('mac and cheese')).toHaveLength(1);
    expect(r('no breakfast')).toEqual([[null, 1]]);
    expect(parseFoodText('1000000 eggs', FOODS)[0].status).toBe('check');
  });
  it('M10: an empty day marked complete is not averaged as zero', () => {
    const d = run(makeSample(), (x) => { x.entries = x.entries.filter((e) => e.date !== addDays(T, -2)); });
    const marked = run(d, (x) => A.setDayComplete(x, addDays(T, -2), true));
    const plain = run(d, (x) => A.setDayComplete(x, addDays(T, -2), false));
    expect(C.completeAverages(marked, T, 7)).toEqual(C.completeAverages(plain, T, 7));
  });
  it('m2: an unsaved preview follows a new Save with meals choice', () => {
    const d = run(makeSample(), (x) => { x.draft = A.draftFromSession(x, source(x), T); x.draft.time = '20:00'; }, (x) => A.saveTemplate(x, SAMPLE_SOURCE_SESSION, []));
    expect([d.draft!.meals.length, d.draft!.time]).toEqual([0, '20:00']);
  });
});
