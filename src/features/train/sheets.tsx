import { ArrowDown, ArrowUp, Plus, RotateCcw, Search, Trash2, Trophy, Utensils, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Exercise, Muscle, Routine, RoutineExercise, Session, SessionSet } from '../../contracts/types';
import { deleteRoutine, entryIdFor, nearbyMeals, saveCustomExercise, saveRoutine, saveTemplate, uid } from '../../core/actions';
import { compareLift, prsFor, volume, type Comparison } from '../../core/calc';
import { addDays, dateMed, dayLong } from '../../core/dates';
import { exerciseName, exerciseOf } from '../../core/insights';
import { act, useStore } from '../../core/store';
import { atLoad, load, num, portion, signed, step, fromUnit, toUnit, type Unit } from '../../core/units';
import { EXERCISES } from '../../fixtures/exercises';
import { Btn, Chip, cx, Empty, Field, IconBtn, Seg, Stepper, TickMark } from '../../ui/kit';
import { closeSheet, confirmSheet, openSheet } from '../../ui/Sheet';
import { openReplay } from '../replay/open';
import { macroLine } from '../food/parts';

export const setText = (t: Pick<SessionSet, 'kg' | 'reps' | 'minutes'>, u: Unit) =>
  t.minutes != null ? `${t.minutes} min` : t.kg ? `${load(t.kg, u)} ${u} × ${t.reps ?? '–'}` : `${t.reps ?? '–'} reps`;
export const offsetText = (m: number) => {
  const a = Math.abs(m);
  const t = a < 60 ? `${a} min` : a % 60 ? `${Math.floor(a / 60)} h ${a % 60} min` : `${a / 60} h`;
  return m === 0 ? 'At workout start' : `${t} ${m < 0 ? 'before' : 'after'}`;
};
export const compareText = (c: Comparison, u: Unit): { text: string; up: boolean } => {
  switch (c.kind) {
    case 'reps': return c.diff > 0 ? { text: `+${c.diff} ${c.diff === 1 ? 'rep' : 'reps'}${atLoad(c.kg, u)}`, up: true } : c.diff === 0 ? { text: `Matched ${c.was} reps${atLoad(c.kg, u)}`, up: false } : { text: `${c.diff} ${c.diff === -1 ? 'rep' : 'reps'}${atLoad(c.kg, u)}`, up: false };
    case 'load': return { text: `Load changed from ${load(c.fromKg, u)} to ${load(c.toKg, u)} ${u}, so reps aren’t compared`, up: false };
    case 'first': return { text: 'First entry. This sets your baseline', up: false };
    case 'cardio': return c.was === null ? { text: 'First entry. This sets your baseline', up: false } : c.now === c.was ? { text: `Matched ${c.was} min`, up: false } : { text: `${signed(c.now - c.was)} min on last time`, up: false };
    case 'none': return { text: 'No working set logged', up: false };
  }
};

const MUSCLES: Muscle[] = ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Cardio'];
export const ExercisePicker = ({ onPick, taken = [] }: { onPick: (x: Exercise) => void; taken?: string[] }) => {
  const custom = useStore((s) => s.diary.customExercises);
  const [q, setQ] = useState('');
  const [m, setM] = useState<Muscle | 'All'>('All');
  const [add, setAdd] = useState(false);
  const [equip, setEquip] = useState('Barbell');
  const list = [...custom, ...EXERCISES].filter((x) => (m === 'All' || x.muscle === m) && `${x.name} ${x.equipment} ${x.muscle}`.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = MUSCLES.map((g) => [g, list.filter((x) => x.muscle === g)] as const).filter(([, xs]) => xs.length);
  const create = () => {
    const muscle = m === 'All' ? 'Chest' : m;
    const x: Exercise = { id: uid('ex'), name: q.trim(), muscle, equipment: equip, kind: muscle === 'Cardio' ? 'cardio' : 'strength', custom: true };
    act((d) => saveCustomExercise(d, x), `${x.name} added to your library`);
    onPick(x);
  };
  return (
    <div>
      <div className="relative"><Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden /><input type="search" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises" className="field pl-11!" /></div>
      <div className="no-bar -mx-5 my-3 flex gap-2 overflow-x-auto px-5">{(['All', ...MUSCLES] as const).map((x) => <Chip key={x} on={m === x} onClick={() => setM(x)}>{x}</Chip>)}</div>
      {groups.map(([g, xs]) => (
        <div key={g} className="mb-3"><h3 className="text-[14px] font-semibold text-mute">{g}</h3>
          {xs.map((x) => <button key={x.id} type="button" disabled={taken.includes(x.id)} onClick={() => onPick(x)} className="flex min-h-13 w-full items-center justify-between gap-3 border-b border-line py-2 text-left disabled:opacity-45"><span><b className="block">{x.name}</b><span className="text-[13px] text-mute">{x.equipment}</span></span>{taken.includes(x.id) ? <span className="text-[13px]">Added</span> : <Plus size={18} className="text-accent-ink" aria-hidden />}</button>)}</div>
      ))}
      {!groups.length && <p className="py-4 text-center text-mute">No exercise matches that.</p>}
      {!add ? <Btn v="ghost" className="mt-1 w-full" icon={Plus} onClick={() => setAdd(true)}>Create an exercise</Btn> : (
        <div className="grid gap-3 rounded-2xl border border-line p-4">
          <Field label="Name">{(id) => <input id={id} value={q} maxLength={50} onChange={(e) => setQ(e.target.value)} className="field" />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Muscle">{(id) => <select id={id} value={m === 'All' ? 'Chest' : m} onChange={(e) => setM(e.target.value as Muscle)} className="field">{MUSCLES.map((x) => <option key={x}>{x}</option>)}</select>}</Field>
            <Field label="Equipment">{(id) => <select id={id} value={equip} onChange={(e) => setEquip(e.target.value)} className="field">{['Barbell', 'Dumbbells', 'Cable', 'Machine', 'Kettlebell', 'Bodyweight'].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
          </div>
          <Btn disabled={!q.trim()} onClick={create}>Add exercise</Btn>
        </div>
      )}
    </div>
  );
};
export const openExercisePicker = (title: string, onPick: (x: Exercise) => void, taken?: string[]) => openSheet(title, <ExercisePicker onPick={onPick} taken={taken} />, { tall: true });

const Library = () => {
  const diary = useStore((s) => s.diary);
  const [x, setX] = useState<Exercise | null>(null);
  if (!x) return <ExercisePicker onPick={setX} />;
  const u = diary.settings.units;
  const hist = diary.sessions.filter((s) => s.status === 'finished').map((s) => ({ s, e: s.exercises.find((e) => e.exerciseId === x.id) })).filter((h) => h.e?.sets.some((t) => t.status === 'done')).reverse();
  return (
    <div className="pb-2">
      <h3 className="text-[22px] font-bold">{x.name}</h3><p className="mb-4 text-mute">{x.muscle} · {x.equipment}</p>
      {hist.length ? hist.slice(0, 8).map(({ s, e }) => <div key={s.id} className="flex justify-between gap-3 border-b border-line py-3"><b>{dateMed(s.date)}</b><span className="tnum text-right text-[14px] text-mute">{e!.sets.filter((t) => t.status === 'done' && t.kind === 'working').map((t) => setText(t, u)).join(', ')}</span></div>) : <p className="hatch rounded-2xl border border-dashed border-line p-5 text-center text-mute">No sets logged for this exercise yet.</p>}
      <Btn v="ghost" className="mt-4 w-full" onClick={() => setX(null)}>Back to library</Btn>
    </div>
  );
};
export const openLibrary = () => openSheet('Exercise library', <Library />, { tall: true });

/* ---------- routine editor ---------- */
const RoutineEditor = ({ r }: { r: Routine | null }) => {
  const diary = useStore((s) => s.diary);
  const u = diary.settings.units;
  const [name, setName] = useState(r?.name ?? '');
  const [tag, setTag] = useState<Routine['tag']>(r?.tag ?? 'Custom');
  const [xs, setXs] = useState<RoutineExercise[]>(r?.exercises ?? []);
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);
  if (picking) return <><button type="button" onClick={() => setPicking(false)} className="mb-2 min-h-11 self-start font-semibold text-mute underline underline-offset-4">Back to routine</button><ExercisePicker taken={xs.map((x) => x.exerciseId)} onPick={(x) => {
    setXs([...xs, { exerciseId: x.id, restSec: x.kind === 'cardio' ? 0 : 90, sets: x.kind === 'cardio' ? [{ kind: 'working', kg: null, reps: null, minutes: 10 }] : Array.from({ length: 3 }, () => ({ kind: 'working' as const, kg: null, reps: 8 })) }]); setPicking(false); }} /></>;
  const edit = (i: number, f: (x: RoutineExercise) => RoutineExercise) => setXs(xs.map((x, j) => (j === i ? f(x) : x)));
  const move = (i: number, by: number) => { const c = [...xs]; [c[i], c[i + by]] = [c[i + by], c[i]]; setXs(c); };
  const save = () => {
    setTried(true);
    if (!name.trim() || !xs.length) return;
    act((d) => saveRoutine(d, { id: r?.id ?? uid('r'), name: name.trim(), tag, exercises: xs }), r ? 'Routine updated' : `${name.trim()} created`);
    closeSheet();
  };
  return (
    <div className="grid gap-4 pb-2">
      <Field label="Routine name" error={tried && !name.trim() ? 'Give it a name' : null}>{(id) => <input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Upper body" className="field" />}</Field>
      <Seg label="Type" value={tag} onChange={setTag} options={(['Push', 'Pull', 'Legs', 'Custom'] as const).map((x) => ({ id: x, label: x }))} />
      {xs.map((x, i) => {
        const work = x.sets.filter((s) => s.kind === 'working');
        const warm = x.sets.filter((s) => s.kind === 'warmup');
        const cardio = exerciseOf(diary, x.exerciseId)?.kind === 'cardio';
        const w = work[0];
        const setAll = (p: Partial<typeof w>) => edit(i, (y) => ({ ...y, sets: y.sets.map((s) => (s.kind === 'working' ? { ...s, ...p } : s)) }));
        return (
          <div key={x.exerciseId} className="rounded-2xl border border-line p-3">
            <div className="flex items-center justify-between gap-1"><b className="min-w-0 truncate">{exerciseName(diary, x.exerciseId)}</b>
              <span className="flex"><IconBtn label="Move up" icon={ArrowUp} size={17} disabled={i === 0} onClick={() => move(i, -1)} /><IconBtn label="Move down" icon={ArrowDown} size={17} disabled={i === xs.length - 1} onClick={() => move(i, 1)} /><IconBtn label={`Remove ${exerciseName(diary, x.exerciseId)}`} icon={X} size={17} onClick={() => setXs(xs.filter((_, j) => j !== i))} /></span></div>
            {cardio ? <Stepper label="Minutes" unit="min" step={5} min={1} max={300} value={w?.minutes ?? 10} onChange={(n) => setAll({ minutes: n })} /> : (
              <div className="grid grid-cols-2 gap-2">
                <Stepper label="Working sets" unit={work.length === 1 ? 'working set' : 'working sets'} step={1} min={1} max={10} value={work.length} onChange={(n) => edit(i, (y) => ({ ...y, sets: [...warm, ...Array.from({ length: Math.round(n ?? 1) }, (_, k) => work[k] ?? work.at(-1)!)] }))} />
                <Stepper label="Reps" unit="reps" step={1} min={1} max={100} value={w?.reps ?? null} onChange={(n) => setAll({ reps: n && Math.round(n) })} />
                <Stepper label="Weight" unit={`${u}, optional`} step={step(u)} max={1500} value={w?.kg == null ? null : toUnit(w.kg, u)} fmt={(n) => String(Number(n.toFixed(u === 'lb' ? 1 : 2)))} onChange={(n) => setAll({ kg: n === null ? null : fromUnit(n, u) })} />
                <Stepper label="Rest" unit="sec rest" step={15} min={0} max={600} value={x.restSec} onChange={(n) => edit(i, (y) => ({ ...y, restSec: Math.round(n ?? 0) }))} />
                <Btn v="quiet" size="sm" className="col-span-2 justify-self-start px-1" onClick={() => edit(i, (y) => ({ ...y, sets: warm.length ? work : [{ kind: 'warmup', kg: w?.kg ? w.kg / 2 : null, reps: 10 }, ...work] }))}>{warm.length ? 'Remove warm-up set' : 'Add a warm-up set'}</Btn>
              </div>
            )}
          </div>
        );
      })}
      <Btn v="ghost" icon={Plus} onClick={() => setPicking(true)}>Add exercise</Btn>
      {tried && !xs.length && <p role="alert" className="text-[13px] text-danger">Add at least one exercise.</p>}
      <Btn size="lg" onClick={save}>Save routine</Btn>
      {r && <Btn v="danger" icon={Trash2} onClick={() => { closeSheet(); act((d) => deleteRoutine(d, r.id), `${r.name} deleted. Past workouts are kept`); }}>Delete routine</Btn>}
    </div>
  );
};
export const openRoutine = (r: Routine | null) => openSheet(r ? 'Edit routine' : 'New routine', <RoutineEditor r={r} />, { tall: true });

/* ---------- save with meals ---------- */
const SaveWithMeals = ({ s }: { s: Session }) => {
  const diary = useStore((x) => x.diary);
  const meals = useMemo(() => nearbyMeals(diary, s), [diary, s]);
  const existing = diary.templates.find((t) => t.sessionId === s.id);
  const [on, setOn] = useState<string[]>(() => {
    const linked = (diary.plans.find((p) => p.id === s.planId)?.meals ?? []).map((m) => entryIdFor(m.id));
    const fromPlan = meals.filter((m) => linked.includes(m.entry.id));
    const fromTpl = existing ? meals.filter((m) => existing.meals.some((t) => t.offsetMin === m.offsetMin && t.snap.name === m.entry.snap.name)) : [];
    const pick = existing ? fromTpl : fromPlan.length ? fromPlan : meals.filter((m) => m.offsetMin >= -180 && m.offsetMin <= 120);
    return pick.map((m) => m.entry.id);
  });
  const save = (preview: boolean) => {
    act((d) => saveTemplate(d, s.id, on), 'Training day saved for replay');
    closeSheet();
    if (preview) openReplay(useStore.getState().diary.sessions.find((x) => x.id === s.id)!, addDays(s.date, 7));
  };
  return (
    <div className="pb-2">
      <p className="mb-3 text-[14px] text-mute">Choose which meals belong with {s.name}. Next time you move the workout, they move with it. Weigh-ins are never copied.</p>
      {meals.length ? meals.map(({ entry, offsetMin }) => {
        const c = on.includes(entry.id);
        return (
          <button key={entry.id} type="button" role="checkbox" aria-checked={c} onClick={() => setOn(c ? on.filter((x) => x !== entry.id) : [...on, entry.id])} className="flex min-h-16 w-full items-center gap-3 border-b border-line py-2 text-left">
            <TickMark on={c} /><span className="min-w-0 flex-1"><b className="block">{entry.snap.name}</b><span className="text-[13px] text-mute">{portion(entry.qty)} portion{entry.qty > 1 ? 's' : ''} · {macroLine(entry.snap, entry.qty)}</span></span>
            <span className="text-right text-[13px]"><b className="tnum block">{entry.time}</b>{entry.date !== s.date && <span className="block text-mute">{dateMed(entry.date)}</span>}<span className="text-mute">{offsetText(offsetMin)}</span></span>
          </button>
        );
      }) : <Empty icon={Utensils} title="No food logged that day" text="You can still save the workout, and link meals in the preview." />}
      <div className="mt-5 grid gap-2"><Btn size="lg" icon={RotateCcw} onClick={() => save(true)}>Save and preview next {dayLong(s.date)}</Btn><Btn v="ghost" onClick={() => save(false)}>Just save</Btn></div>
    </div>
  );
};
export const openSaveWithMeals = (s: Session) => openSheet('Save with meals', <SaveWithMeals s={s} />);

/* ---------- history ---------- */
const SessionDetail = ({ id }: { id: string }) => {
  const { diary, today } = useStore();
  const s = diary.sessions.find((x) => x.id === id);
  if (!s) return null;
  const u = diary.settings.units;
  const prs = prsFor(diary, id);
  return (
    <div className="pb-2">
      <p className="tnum mb-4 text-mute">{dateMed(s.date)}, {s.time} · {Math.max(1, Math.round(((s.endedAt ?? 0) - s.startedAt) / 60000))} min · {num(toUnit(volume(s), u))} {u} volume</p>
      {s.exercises.map((x) => {
        const c = compareText(compareLift(diary, s, x), u);
        return (
          <div key={x.id} className="border-t border-line py-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><b>{exerciseName(diary, x.exerciseId)}</b>{prs.some((p) => p.exerciseId === x.exerciseId) && <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[12px] font-bold text-on-accent"><Trophy size={12} aria-hidden />Record</span>}</div>
            <p className="tnum mt-1 text-[14px]">{x.sets.map((t, i) => <span key={t.id} className={cx('mr-3 inline-block', t.status === 'skipped' && 'text-mute line-through')}>{t.kind === 'warmup' && <span className="text-mute">Warm-up </span>}{setText(t, u)}{t.status === 'skipped' && <span className="sr-only"> skipped</span>}{i < x.sets.length - 1 ? '' : ''}</span>)}</p>
            <p className={cx('mt-0.5 text-[13px]', c.up ? 'font-bold text-accent-ink' : 'text-mute')}>{c.text}</p>
          </div>
        );
      })}
      <div className="mt-4 grid gap-2"><Btn size="lg" icon={RotateCcw} onClick={() => openReplay(s, today)}>Replay this day</Btn><Btn v="ghost" icon={Utensils} onClick={() => openSaveWithMeals(s)}>Save with meals</Btn></div>
      <p className="mt-3 text-center text-[13px] text-mute">Replaying makes a copy. This workout stays as it is.</p>
    </div>
  );
};
export const openSession = (s: Session) => openSheet(s.name, <SessionDetail id={s.id} />);
export const confirmDiscard = (yes: () => void) => confirmSheet('Discard workout?', 'The sets you logged in this workout will be removed. Your food diary is not affected.', 'Discard workout', yes);
