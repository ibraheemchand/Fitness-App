import { ChevronDown, Flag, MoreHorizontal, Plus, SkipForward, Timer, Trash2, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { Session, SessionSet } from '../../contracts/types';
import * as A from '../../core/actions';
import { activeSession, firstWorking, previousFor } from '../../core/calc';
import { duration } from '../../core/dates';
import { exerciseName, exerciseOf } from '../../core/insights';
import { act, useStore } from '../../core/store';
import { fromUnit, sameLoad, step, toUnit } from '../../core/units';
import { go } from '../../app/nav';
import { Btn, Card, cx, Dock, Empty, IconBtn, Stepper, TickMark } from '../../ui/kit';
import { spring, useNow } from '../../ui/motion';
import { closeSheet, openSheet } from '../../ui/Sheet';
import { confirmDiscard, openExercisePicker, setText } from './sheets';

export const RestRing = ({ rest, size = 60 }: { rest: NonNullable<Session['rest']>; size?: number }) => {
  const now = useNow(250);
  const left = Math.max(0, rest.endsAt - now);
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="timer" aria-label={`${Math.ceil(left / 1000)} seconds of rest left`}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="30" cy="30" r="26" fill="none" stroke="var(--ring)" strokeOpacity=".18" strokeWidth="5" />
        <circle cx="30" cy="30" r="26" fill="none" stroke="var(--ring)" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, left / (rest.totalSec * 1000))} style={{ transition: 'stroke-dashoffset .25s linear' }} /></svg>
      <span className="tnum text-[14px] font-extrabold" aria-hidden>{duration(Math.ceil(left / 1000) * 1000)}</span>
    </span>
  );
};

const nextTodo = (s: Session, afterEx?: string) => {
  const i = Math.max(0, s.exercises.findIndex((x) => x.id === afterEx));
  const order = [...s.exercises.slice(i), ...s.exercises.slice(0, i)];
  for (const x of order) { const t = x.sets.find((y) => y.status === 'todo'); if (t) return { ex: x.id, set: t.id }; }
  return null;
};

export const WorkoutScreen = () => {
  const diary = useStore((s) => s.diary);
  const s = activeSession(diary);
  const u = diary.settings.units;
  const now = useNow(1000, Boolean(s));
  const [sel, setSel] = useState(() => (s ? nextTodo(s) : null));
  const x = s?.exercises.find((e) => e.id === sel?.ex) ?? s?.exercises[0];
  const t = x?.sets.find((y) => y.id === sel?.set) ?? x?.sets.find((y) => y.status === 'todo') ?? x?.sets.at(-1);
  const [v, setV] = useState<{ kg: number | null; reps: number | null; minutes: number | null }>({ kg: null, reps: null, minutes: null });
  useEffect(() => { if (t) setV({ kg: t.kg, reps: t.reps, minutes: t.minutes ?? null }); }, [t?.id, t?.kg, t?.reps, t?.minutes]);
  const prev = useMemo(() => (s && x ? previousFor(diary, s, x.exerciseId) : null), [diary, s, x]);

  if (!s) return <div className="mx-auto max-w-lg py-16"><Empty icon={Flag} title="No workout running" text="Start a routine and it will wait here, even if you close the app."><Btn onClick={() => go('train', true)}>Go to Train</Btn></Empty></div>;

  const info = x && exerciseOf(diary, x.exerciseId);
  const cardio = info?.kind === 'cardio';
  const bw = info?.equipment.startsWith('Bodyweight');
  const all = s.exercises.flatMap((e) => e.sets);
  const left = all.filter((y) => y.status === 'todo').length;
  const done = all.filter((y) => y.status === 'done').length;
  const kg = v.kg ?? (bw ? 0 : null);
  const ready = cardio ? Boolean(v.minutes) : kg !== null && Boolean(v.reps);
  const was = prev && firstWorking(prev.exercise);
  const plus = (y: SessionSet) => (y.status === 'done' && x && firstWorking(x)?.id === y.id && was && sameLoad(was.kg, y.kg) && y.reps! > was.reps! ? y.reps! - was.reps! : 0);

  const log = () => {
    if (!t || !x || !ready) return;
    const val = cardio ? { minutes: v.minutes } : { kg, reps: v.reps };
    const isEdit = t.status === 'done';
    act((d) => A.logSet(d, t.id, val, Date.now()), isEdit ? 'Set updated' : `${exerciseName(diary, x.exerciseId)} ${setText({ kg, reps: v.reps, minutes: cardio ? v.minutes : null }, u)} logged`);
    const n = nextTodo(activeSession(useStore.getState().diary)!, x.id);
    if (n) setSel(n);
  };
  const finish = () => {
    const end = () => { closeSheet(); act((d) => A.finishSession(d, s.id, Date.now())); go('summary', true); };
    if (!done) { confirmDiscard(() => { act((d) => A.discardSession(d, s.id)); go('train', true); }); return; }
    if (!left) { end(); return; }
    openSheet('Finish with sets left?', <div className="grid gap-2 pb-2"><p className="mb-3 text-mute">{left} {left === 1 ? 'set was' : 'sets were'} not logged. {left === 1 ? 'It' : 'They'} will show as skipped and won’t count towards volume or records.</p><Btn size="lg" onClick={end}>Finish workout</Btn><Btn v="ghost" onClick={closeSheet}>Keep training</Btn></div>);
  };
  const exMenu = () => x && openSheet(exerciseName(diary, x.exerciseId), (
    <ExMenu s={s} exId={x.id} onRemoved={() => setSel(null)} />
  ));
  const working = x?.sets.filter((y) => y.kind === 'working') ?? [];
  const label = (y: SessionSet) => (y.kind === 'warmup' ? 'Warm-up' : cardio ? 'Cardio' : `Set ${working.findIndex((w) => w.id === y.id) + 1}`);

  return (
    <div className="mx-auto max-w-2xl pb-88">
      <header className="sticky top-0 z-20 -mx-4 bg-bg px-4 pb-3 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1">
          <IconBtn label="Minimise workout" icon={ChevronDown} onClick={() => go('train')} className="-ml-2.5" size={26} />
          <div className="min-w-0 flex-1"><h1 className="truncate text-[19px] font-bold leading-tight">{s.name}</h1><p className="tnum text-[14px] text-mute">{duration(now - s.startedAt)} · {done} of {all.length} sets</p></div>
          <Btn size="sm" v={left ? 'soft' : 'primary'} icon={Flag} onClick={finish}>Finish</Btn>
        </div>
        <div className="mt-2.5 flex gap-1.5" aria-hidden>{all.map((y) => <span key={y.id} className={cx('slash h-1.5 flex-1 rounded-[2px] transition-colors duration-300', y.status === 'done' ? 'bg-ring' : y.id === t?.id ? 'bg-mute' : 'bg-raised')} />)}</div>
      </header>

      {x && (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={x.id} initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -50, opacity: 0 }} transition={spring}>
            <div className="mt-2 flex items-start justify-between gap-2">
              <div><h2 className="text-[30px] big">{exerciseName(diary, x.exerciseId)}</h2><p className="mt-2 text-[14px] text-mute">{info?.muscle} · {info?.equipment}</p></div>
              <IconBtn label="Exercise options" icon={MoreHorizontal} onClick={exMenu} className="bg-raised" />
            </div>
            <p className="mt-3 flex items-center gap-2 text-[15px]">{was ? <><span className="text-mute">Last time</span><b className="tnum">{setText(was, u)}</b></> : <span className="text-mute">First time logging this. Today sets your baseline.</span>}</p>
            <ul className="mt-4 grid gap-2">
              {x.sets.map((y) => {
                const on = y.id === t?.id;
                const p = plus(y);
                return (
                  <motion.li key={y.id} layout="position" transition={spring}>
                    <button type="button" aria-pressed={on} onClick={() => setSel({ ex: x.id, set: y.id })} className={cx('flex min-h-16 w-full items-center gap-3 rounded-2xl border px-3.5 text-left transition-colors', on ? 'border-accent-ink bg-soft' : 'border-line bg-surface')}>
                      <TickMark on={y.status === 'done'} />
                      <span className="w-18 text-[14px] font-semibold text-mute">{label(y)}</span>
                      <span className={cx('tnum flex-1 text-[18px] font-bold', y.status === 'todo' && 'text-mute', y.status === 'skipped' && 'text-mute line-through')}>{y.status === 'todo' && y.kg === null && !cardio && !bw ? `– × ${y.reps ?? '–'}` : setText(y, u)}</span>
                      <AnimatePresence>{p > 0 && <motion.span initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }} className="rounded-full bg-accent px-2.5 py-1 text-[13px] font-extrabold text-on-accent">+{p} {p === 1 ? 'rep' : 'reps'}</motion.span>}</AnimatePresence>
                      <span className="text-[12px] font-semibold text-mute">{y.status === 'todo' ? 'To do' : y.status === 'skipped' ? 'Skipped' : p ? '' : 'Done'}</span>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
            {!cardio && <div className="mt-2 flex gap-2"><Btn v="quiet" size="sm" icon={Plus} onClick={() => act((d) => A.addSet(d, x.id, 'working'))}>Add set</Btn><Btn v="quiet" size="sm" icon={Plus} onClick={() => act((d) => A.addSet(d, x.id, 'warmup'))}>Add warm-up</Btn></div>}
          </motion.div>
        </AnimatePresence>
      )}

      <Card className="mt-6 py-2!">
        {s.exercises.map((e) => {
          const n = e.sets.filter((y) => y.status === 'done').length;
          return <button key={e.id} type="button" aria-current={e.id === x?.id || undefined} onClick={() => setSel({ ex: e.id, set: (e.sets.find((y) => y.status === 'todo') ?? e.sets[0])?.id })} className="flex min-h-13 w-full items-center justify-between gap-3 border-b border-line text-left last:border-0"><span className={cx('font-semibold', e.id === x?.id && 'text-accent-ink')}>{exerciseName(diary, e.exerciseId)}</span><span className="tnum text-[14px] text-mute">{n === e.sets.length && n ? 'Done' : `${n} of ${e.sets.length}`}</span></button>;
        })}
        <Btn v="quiet" size="sm" icon={Plus} className="px-0!" onClick={() => openExercisePicker('Add exercise', (e) => { closeSheet(); act((d) => A.addSessionExercise(d, e.id, e.kind === 'cardio')); const last = activeSession(useStore.getState().diary)!.exercises.at(-1)!; setSel({ ex: last.id, set: last.sets[0].id }); }, s.exercises.map((e) => e.exerciseId))}>Add exercise</Btn>
      </Card>
      <Btn v="quiet" size="sm" icon={Trash2} className="mt-2" onClick={() => confirmDiscard(() => { act((d) => A.discardSession(d, s.id), 'Workout discarded'); go('train', true); })}>Discard workout</Btn>

      {/* Everything needed between sets sits in thumb reach. */}
      <Dock className="mx-auto max-w-2xl rounded-t-[28px] lg:left-[232px] border border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 shadow-(--shadow)">
        <AnimatePresence initial={false}>
          {s.rest && (
            <motion.div key="rest" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring} className="overflow-hidden">
              <div className="flex items-center gap-2 pb-3"><RestRing rest={s.rest} /><span className="min-w-0 flex-1 pl-1"><b className="block">Rest</b><span className="text-[13px] text-mute max-[379px]:hidden">Keeps running if you leave</span></span>
                <button type="button" aria-label="15 seconds less rest" onClick={() => act((d) => A.adjustRest(d, -15, Date.now()))} className="tnum min-h-11 rounded-xl bg-raised px-2.5 text-[14px] font-bold">−15</button>
                <button type="button" aria-label="15 seconds more rest" onClick={() => act((d) => A.adjustRest(d, 15, Date.now()))} className="tnum min-h-11 rounded-xl bg-raised px-2.5 text-[14px] font-bold">+15</button>
                <Btn size="sm" v="soft" aria-label="Skip rest" onClick={() => act(A.clearRest)}>Skip</Btn></div>
            </motion.div>
          )}
        </AnimatePresence>
        {t && x && (
          <>
            {cardio ? <Stepper big label="Minutes" unit="min" step={1} min={1} max={600} value={v.minutes} onChange={(n) => setV({ ...v, minutes: n })} /> : (
              <div className="grid grid-cols-2 gap-2">
                <Stepper big label="Weight" unit={bw ? `${u} added` : u} step={step(u)} max={u === 'lb' ? 2200 : 1000} value={kg === null ? null : toUnit(kg, u)} fmt={(n) => String(Number(n.toFixed(u === 'lb' ? 1 : 2)))} onChange={(n) => setV({ ...v, kg: n === null ? null : fromUnit(n, u) })} />
                <Stepper big label="Reps" unit="reps" step={1} max={200} value={v.reps} onChange={(n) => setV({ ...v, reps: n === null ? null : Math.round(n) })} />
              </div>
            )}
            <div className="mt-2 flex gap-2">
              {t.status === 'todo' && <IconBtn label="Skip this set" icon={SkipForward} onClick={() => { act((d) => A.setSetStatus(d, t.id, 'skipped'), 'Set skipped'); const n = nextTodo(activeSession(useStore.getState().diary)!, x.id); if (n) setSel(n); }} className="size-14! rounded-[18px]! bg-raised" />}
              {t.status !== 'todo' && <IconBtn label={t.status === 'done' ? 'Undo this set' : 'Bring set back'} icon={Undo2} onClick={() => act((d) => A.setSetStatus(d, t.id, 'todo'))} className="size-14! rounded-[18px]! bg-raised" />}
              {!left && t.status !== 'todo'
                ? <><Btn v="soft" size="lg" className="px-4!" disabled={!ready} onClick={log}>Update</Btn><Btn size="lg" icon={Flag} className="flex-1" onClick={finish}>Finish workout</Btn></>
                : <Btn size="lg" className="tnum flex-1 whitespace-nowrap px-3!" disabled={!ready} onClick={log}>{!ready ? (cardio ? 'Enter minutes' : kg === null ? 'Enter a weight' : 'Enter reps') : t.status === 'done' ? 'Update set' : `Log ${setText({ kg, reps: v.reps, minutes: cardio ? v.minutes : null }, u)}`}</Btn>}
            </div>
          </>
        )}
      </Dock>
    </div>
  );
};

const ExMenu = ({ s, exId, onRemoved }: { s: Session; exId: string; onRemoved: () => void }) => {
  const x = useStore((st) => st.diary.sessions.find((y) => y.id === s.id)?.exercises.find((e) => e.id === exId));
  const u = useStore((st) => st.diary.settings.units);
  if (!x) return null;
  return (
    <div className="grid gap-3 pb-2">
      <div><p className="mb-1.5 flex items-center gap-2 text-[14px] font-semibold"><Timer size={16} aria-hidden />Rest after each set</p><Stepper label="Rest" unit="seconds" step={15} max={600} value={x.restSec} onChange={(n) => n !== null && act((d) => A.setRestSec(d, exId, Math.round(n)))} /></div>
      <p className="mt-1 text-[14px] font-semibold">Sets</p>
      {x.sets.map((t) => (
        <div key={t.id} className="flex items-center gap-2"><span className="tnum flex-1 font-semibold">{setText({ ...t, kg: t.kg ?? null }, u)}</span>
          {t.minutes == null && <Btn size="sm" v="soft" onClick={() => act((d) => A.setSetKind(d, t.id, t.kind === 'warmup' ? 'working' : 'warmup'))}>{t.kind === 'warmup' ? 'Warm-up' : 'Working'}</Btn>}
          <IconBtn label="Remove set" icon={Trash2} size={18} disabled={x.sets.length === 1} onClick={() => act((d) => A.removeSet(d, t.id))} /></div>
      ))}
      <p className="text-[13px] text-mute">Tap a set’s type to switch it. Warm-ups don’t count towards volume or records.</p>
      <Btn v="danger" icon={Trash2} className="mt-2" onClick={() => { closeSheet(); onRemoved(); act((d) => A.removeSessionExercise(d, exId), 'Exercise removed'); }}>Remove exercise</Btn>
    </div>
  );
};
