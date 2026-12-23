import { BookOpen, CalendarClock, ChevronRight, Dumbbell, Pencil, Play, Plus, RotateCcw } from 'lucide-react';
import type { Plan, Routine } from '../../contracts/types';
import { activeSession, finishedSessions, prsFor, volume } from '../../core/calc';
import { cancelPlan } from '../../core/actions';
import { dateMed, relDay } from '../../core/dates';
import { exerciseName } from '../../core/insights';
import { act, useStore } from '../../core/store';
import { num, toUnit } from '../../core/units';
import { useState } from 'react';
import { go } from '../../app/nav';
import { Btn, Card, Empty, Head, IconBtn, Status } from '../../ui/kit';
import { confirmSheet } from '../../ui/Sheet';
import { editPlan, openReplay, planRoutine, startPlan, startRoutine } from '../replay/open';
import { openLibrary, openRoutine, openSession } from './sheets';

export const PlanCard = ({ p }: { p: Plan }) => {
  const { today } = useStore();
  const pend = p.meals.filter((m) => m.status === 'pending').length;
  return (
    <Card className="hatch border-dashed!">
      <div className="mb-2 flex items-center justify-between"><Status s="planned" /><span className="tnum font-bold">{relDay(p.date, today)}, {p.time}</span></div>
      <h3 className="text-[22px] font-bold">{p.name}</h3>
      <p className="mb-4 text-[14px] text-mute">{p.exercises.length} exercises{p.meals.length ? ` · ${p.meals.length} linked ${p.meals.length === 1 ? 'meal' : 'meals'}${pend < p.meals.length ? `, ${p.meals.length - pend} logged or skipped` : ''}` : ' · no linked meals'}</p>
      <div className="flex flex-wrap gap-2">{p.date === today && <Btn className="flex-1" icon={Play} onClick={() => startPlan(p)}>Start {p.name}</Btn>}<Btn v={p.date === today ? 'soft' : 'primary'} className={p.date === today ? '' : 'flex-1'} icon={CalendarClock} onClick={() => editPlan(p.id)}>Edit plan</Btn></div>
      <Btn v="quiet" size="sm" className="mt-1 px-0!" onClick={() => confirmSheet('Cancel this plan?', 'Pending meals and the planned workout will be removed. Anything you already logged stays in your diary.', 'Cancel plan', () => act((d) => cancelPlan(d, p.id), 'Plan cancelled. Logged items kept'))}>Cancel plan</Btn>
    </Card>
  );
};

/** An unsaved preview, shown wherever something else already has the main spot. */
export const DraftStrip = () => {
  const { diary, today } = useStore();
  const d = diary.draft;
  const stored = d && diary.plans.find((p) => p.id === d.id);
  if (!d || (stored && JSON.stringify(stored) === JSON.stringify(d))) return null;
  return (
    <button type="button" onClick={() => go('replay')} className="hatch flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-left">
      <span><b className="block">{stored ? `Unsaved changes to ${d.name}` : `Unsaved preview: ${d.name}`}</b><span className="tnum text-[13px] text-mute">{relDay(d.date, today)}, {d.time}. Continue where you left off</span></span><ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />
    </button>
  );
};

const RoutineCard = ({ r }: { r: Routine }) => {
  const { diary } = useStore();
  const last = finishedSessions(diary).filter((s) => s.routineId === r.id).at(-1);
  return (
    <div className="border-t border-line py-4 first:border-0 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><h3 className="text-[19px] font-bold">{r.name}</h3><p className="text-[14px] text-mute">{r.exercises.map((x) => exerciseName(diary, x.exerciseId)).join(', ')}</p><p className="mt-0.5 text-[13px] text-mute">{last ? `Last done ${dateMed(last.date)}` : 'Not done yet'}</p></div>
        <IconBtn label={`Edit ${r.name}`} icon={Pencil} size={17} onClick={() => openRoutine(r)} className="-mr-2" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Btn size="sm" v="soft" icon={Play} className="flex-1" onClick={() => startRoutine(r)} aria-label={`Start now: ${r.name}, without meals`}>Start now</Btn>
        <Btn size="sm" v="ghost" icon={RotateCcw} className="flex-1" aria-label={last ? `Replay ${r.name}` : `Plan ${r.name} with meals`} onClick={() => (last ? openReplay(last) : planRoutine(r))}>{last ? 'Replay day' : 'Plan with meals'}</Btn></div>
    </div>
  );
};

export const TrainScreen = () => {
  const { diary, today } = useStore();
  const [more, setMore] = useState(false);
  const u = diary.settings.units;
  const on = activeSession(diary);
  const plans = diary.plans.filter((p) => p.status === 'planned' && p.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const hist = finishedSessions(diary).reverse();
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-[34px] big">Train</h1><Btn size="sm" v="soft" icon={BookOpen} onClick={openLibrary}>Exercises</Btn></div>
        {on && <Btn size="lg" icon={Play} onClick={() => go('workout')}>Resume {on.name}</Btn>}
        <DraftStrip />
        {plans.map((p) => <PlanCard key={p.id} p={p} />)}
        <Card><Head right={<Btn size="sm" v="quiet" icon={Plus} className="-mr-2 px-2!" onClick={() => openRoutine(null)}>New routine</Btn>}>Routines</Head>
          {diary.routines.length ? diary.routines.map((r) => <RoutineCard key={r.id} r={r} />) : <p className="text-mute">No routines yet. Create one to get started.</p>}</Card>
      </div>
      <div className="lg:pt-16">
        {hist.length ? (
          <Card><Head sub="Tap one to review it or replay the day">History</Head>
            {hist.slice(0, more ? undefined : 7).map((s) => {
              const prs = prsFor(diary, s.id).length;
              return <button key={s.id} type="button" onClick={() => openSession(s)} className="flex min-h-16 w-full items-center gap-3 border-t border-line py-2 text-left"><span className="slash h-8 w-1.5 shrink-0 rounded-[2px] bg-ring" aria-hidden /><span className="min-w-0 flex-1"><b className="block">{s.name}</b><span className="tnum text-[13px] text-mute">{dateMed(s.date)}, {s.time} · {num(toUnit(volume(s), u))} {u}{prs ? ` · ${prs} ${prs === 1 ? 'record' : 'records'}` : ''}</span></span><ChevronRight size={18} className="text-mute" aria-hidden /></button>;
            })}
            {hist.length > 7 && <Btn v="quiet" size="sm" className="mt-2 px-0!" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${hist.length}`}</Btn>}</Card>
        ) : <Empty icon={Dumbbell} title="Your workouts will collect here" text="Finish one session and you can replay it, with the meals you choose, on any other day." />}
      </div>
    </div>
  );
};
