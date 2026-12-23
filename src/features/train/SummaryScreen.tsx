import { ArrowUpRight, Check, Trophy, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { compareLift, doneSets, finishedSessions, prsFor, volume } from '../../core/calc';
import { exerciseName } from '../../core/insights';
import { useStore } from '../../core/store';
import { load, toUnit } from '../../core/units';
import { go } from '../../app/nav';
import { Burst } from '../../ui/bits';
import { Btn, Card, Count, cx } from '../../ui/kit';
import { Empty } from '../../ui/kit';
import { compareText, openSaveWithMeals, setText } from './sheets';

export const SummaryScreen = () => {
  const diary = useStore((s) => s.diary);
  // A double tap on Finish must not land on whatever appears underneath it.
  const born = useRef(Date.now());
  const settled = (f: () => void) => () => { if (Date.now() - born.current > 450) f(); };
  const s = finishedSessions(diary).reduce<ReturnType<typeof finishedSessions>[number] | undefined>((a, b) => (!a || (b.endedAt ?? 0) > (a.endedAt ?? 0) ? b : a), undefined);
  if (!s) return <div className="mx-auto max-w-lg py-16"><Empty icon={Check} title="No finished workout yet" text="Finish a workout to see its summary here."><Btn onClick={() => go('train', true)}>Go to Train</Btn></Empty></div>;
  const u = diary.settings.units;
  const prs = prsFor(diary, s.id);
  const saved = diary.templates.some((t) => t.sessionId === s.id);
  const mins = Math.max(1, Math.round(((s.endedAt ?? 0) - s.startedAt) / 60000));
  const rise = (i: number) => ({ initial: { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { type: 'spring' as const, stiffness: 200, damping: 22, delay: 0.25 + i * 0.09 } });
  return (
    <div className="relative mx-auto max-w-lg pb-8 pt-8">
      <Burst />
      <motion.svg viewBox="0 0 96 96" width="96" height="96" className="mx-auto" aria-hidden initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }}>
        <rect width="96" height="96" rx="28" fill="var(--accent)" /><motion.path d="M27 50l14 14 28-31" fill="none" stroke="var(--on-accent)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.2 }} />
      </motion.svg>
      <h1 className="mt-5 text-center text-[34px] big">{s.name} finished</h1>
      <motion.div {...rise(0)} className="mt-6 grid grid-cols-3 divide-x divide-line text-center">
        {[['Minutes', mins], [`Volume, ${u}`, Math.round(toUnit(volume(s), u))], ['Sets', doneSets(s)]].map(([l, n]) => <div key={l}><div className="text-[28px] big"><Count v={n as number} /></div><div className="mt-1.5 text-[13px] text-mute">{l}</div></div>)}
      </motion.div>
      {prs.map((p, i) => (
        <motion.div key={p.exerciseId} {...rise(i + 1)} className="relative mt-5 overflow-hidden rounded-3xl bg-accent p-5 text-on-accent">
          <motion.span aria-hidden className="absolute inset-y-0 -left-24 w-16 bg-white/35" style={{ skewX: -18 }} animate={{ x: 640 }} transition={{ duration: 0.9, delay: 0.8 + i * 0.2 }} />
          <div className="flex items-center gap-4"><motion.span initial={{ rotate: -30, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 11, delay: 0.5 }}><Trophy size={34} strokeWidth={2.2} aria-hidden /></motion.span>
            <div><p className="text-[14px] font-bold">{p.kind === 'load' ? 'Personal record: heaviest set' : `Personal record: most reps at ${load(p.kg, u)} ${u}`}</p><p className="mt-0.5 text-[22px] font-extrabold tracking-tight">{exerciseName(diary, p.exerciseId)} {load(p.kg, u)} {u} × {p.reps}</p></div></div>
        </motion.div>
      ))}
      <motion.div {...rise(prs.length + 1)}>
        <Card className="mt-5">
          <h2 className="mb-1 text-[17px] font-bold">Compared with last time</h2>
          {s.exercises.map((x) => {
            const c = compareText(compareLift(diary, s, x), u);
            const skipped = x.sets.filter((t) => t.status === 'skipped').length;
            return <div key={x.id} className="border-t border-line py-3 first-of-type:border-0"><div className="flex flex-wrap justify-between gap-x-3"><b>{exerciseName(diary, x.exerciseId)}</b><span className="tnum text-[14px] text-mute">{x.sets.filter((t) => t.status === 'done' && t.kind === 'working').map((t) => setText(t, u)).join(', ') || 'No working sets'}</span></div>
              <p className={cx('flex items-center gap-1 text-[14px]', c.up ? 'font-bold text-accent-ink' : 'text-mute')}>{c.up && <ArrowUpRight size={15} strokeWidth={3} aria-hidden />}{c.text}</p>{skipped > 0 && <p className="text-[13px] text-mute">{skipped} {skipped === 1 ? 'set' : 'sets'} skipped</p>}</div>;
          })}
        </Card>
        <div className="mt-5 grid gap-2">
          <Btn size="lg" icon={saved ? Check : Utensils} v={saved ? 'soft' : 'primary'} onClick={settled(() => openSaveWithMeals(s))}>{saved ? 'Saved with meals. Edit' : 'Save with meals'}</Btn>
          <Btn size="lg" v={saved ? 'primary' : 'ghost'} onClick={settled(() => go('today', true))}>Done</Btn>
        </div>
        <p className="mt-3 text-center text-[13px] text-mute">Workouts never change your food totals.</p>
      </motion.div>
    </div>
  );
};
