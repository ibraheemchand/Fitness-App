import type { ISODate, Plan, Routine, Session } from '../../contracts/types';
import { draftFromRoutine, draftFromSession, startSession } from '../../core/actions';
import { activeSession } from '../../core/calc';
import { act, clock, toast, useStore } from '../../core/store';
import { closeSheet } from '../../ui/Sheet';
import { go } from '../../app/nav';

const S = () => useStore.getState();
const setDraft = (p: Plan) => {
  const old = S().diary.draft;
  const unsaved = old && old.id !== p.id;
  act((d) => { d.draft = p; }, unsaved ? 'Started a new preview' : undefined);
  closeSheet();
  go('replay');
};
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** Reopening the same source on the same day edits the existing plan; a different day is a new copy. */
export const openReplay = (s: Session, date: ISODate = S().today, time?: string) => {
  const { diary } = S();
  const match = (p: Plan | null) => p && p.sourceSessionId === s.id && p.date === date && p.status === 'planned';
  if (match(diary.draft)) { closeSheet(); go('replay'); return; }
  const existing = diary.plans.find(match);
  setDraft(existing ? clone(existing) : draftFromSession(diary, s, date, time));
};
export const editPlan = (id: string) => {
  const { diary } = S();
  if (diary.draft?.id === id) { closeSheet(); go('replay'); return; }
  const p = diary.plans.find((x) => x.id === id);
  if (p) setDraft(clone(p));
};
export const planRoutine = (r: Routine, date: ISODate = S().today) => setDraft(draftFromRoutine(r, date, '18:00'));

/** `planId` null is the ordinary start: a workout with no meals attached. */
export const beginWorkout = (a: { name: string; routineId: string | null; exercises: Plan['exercises']; plan?: Plan }) => {
  const { diary, meta } = S();
  if (activeSession(diary)) { toast('You already have a workout running'); go('workout'); return; }
  const c = clock();
  const time = meta.workspace === 'sample' ? a.plan?.time ?? '18:00' : c.time;
  act((d) => startSession(d, { name: a.name, routineId: a.routineId, planId: a.plan?.id ?? null, exercises: a.exercises, date: c.date, time, now: Date.now() }));
  closeSheet();
  go('workout');
};
export const startPlan = (p: Plan) => beginWorkout({ name: p.name, routineId: p.routineId, exercises: p.exercises, plan: p });
export const startRoutine = (r: Routine) => beginWorkout({ name: r.name, routineId: r.id, exercises: r.exercises });
