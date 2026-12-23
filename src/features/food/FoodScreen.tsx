import { Check, ChevronRight, Plus, Search, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { FoodEntry } from '../../contracts/types';
import { setDayComplete } from '../../core/actions';
import { dayTotals, entriesOn, plannedOn, totalsOf, type PlannedMeal } from '../../core/calc';
import { relDay, slotFor } from '../../core/dates';
import { proteinIdeas } from '../../core/insights';
import { act, useStore } from '../../core/store';
import { num, portionText } from '../../core/units';
import { DateBar, SwipeRow } from '../../ui/bits';
import { Btn, Card, Count, cx, Head, IconBtn, Meter, Status } from '../../ui/kit';
import { spring } from '../../ui/motion';
import { macroLine, Macros, SLOTS } from './parts';
import { quickLog } from './quick';
import { openAddFood, openConfirmMeal, openEntry, openSources, removeEntry } from './sheets';

export const LoggedRow = ({ e }: { e: FoodEntry }) => (
  <SwipeRow label={e.snap.name} onDelete={() => removeEntry(e.id)}>
    <button type="button" onClick={() => openEntry(e.id)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
      <span className="tnum w-11 shrink-0 text-[13px] font-semibold text-mute">{e.time}</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{e.snap.name}</span><span className="block text-[13px] text-mute">{portionText(e.qty, e.snap.portionLabel)} · {num(e.snap.protein * e.qty)} g protein</span></span>
      <span className="tnum shrink-0 font-bold">{num(e.snap.kcal * e.qty)}<span className="text-[13px] font-medium text-mute"> kcal</span></span>
      <ChevronRight size={16} className="shrink-0 text-mute" aria-hidden />
    </button>
  </SwipeRow>
);
export const PlannedRow = ({ p }: { p: PlannedMeal }) => (
  <div className="hatch my-1 rounded-2xl border border-dashed border-line p-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><div className="mb-1.5 flex flex-wrap items-center gap-2"><Status s={p.meal.status === 'skipped' ? 'skipped' : 'planned'} /><span className="tnum text-[13px] font-semibold text-mute">{p.time} · with {p.plan.name}</span></div>
        <p className={cx('font-bold', p.meal.status === 'skipped' && 'text-mute line-through decoration-1')}>{p.meal.snap.name}</p>
        <p className="text-[13px] text-mute">{portionText(p.meal.qty, p.meal.snap.portionLabel)} · {macroLine(p.meal.snap, p.meal.qty)}</p></div>
      <Btn size="sm" v={p.meal.status === 'skipped' ? 'ghost' : 'primary'} onClick={() => openConfirmMeal(p.plan.id, p.meal.id)}>{p.meal.status === 'skipped' ? 'Change' : 'Log meal'}</Btn>
    </div>
  </div>
);

export const FoodScreen = () => {
  const { diary, date, today } = useStore();
  const t = dayTotals(diary, date);
  const es = entriesOn(diary, date);
  const ps = plannedOn(diary, date);
  const { kcalTarget, proteinTarget } = diary.profile;
  const complete = diary.completeDays.includes(date);
  const canComplete = es.length > 0 && date <= today;
  const pend = totalsOf(ps.filter((p) => p.meal.status === 'pending').map((p) => p.meal));
  const ideas = date === today ? proteinIdeas(diary, date, pend.protein) : null;
  return (
    <div className="grid gap-5">
      <h1 className="sr-only">Food</h1>
      <DateBar />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="grid min-w-0 gap-5 lg:order-2">
          <Card>
            <button type="button" onClick={() => openSources(date)} className="block w-full text-left" aria-label={`${num(t.kcal)} kcal logged. Show what is counted`}>
              <span className="flex items-end justify-between"><span className="text-[42px] big"><Count v={t.kcal} /></span>
                <span className="pb-1 text-right text-[14px] text-mute">{kcalTarget ? <><b className="text-ink">{num(Math.abs(kcalTarget - t.kcal))}</b> {t.kcal > kcalTarget ? 'over' : 'left'}<br />of {num(kcalTarget)} kcal</> : 'kcal logged'}</span></span>
            </button>
            <div className="mb-5 mt-3"><Meter v={t.kcal} max={kcalTarget} color="var(--ring)" h={8} /></div>
            <Macros t={t} targets={{ protein: proteinTarget }} />
            {pend.count > 0 && <p className="mt-4 border-t border-line pt-3 text-[13px] text-mute">Planned but not counted: <b className="text-ink">{macroLine(pend)}</b></p>}
          </Card>
        </div>
        <div className="grid min-w-0 gap-4">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button type="button" onClick={() => openAddFood(date)} className="field flex items-center gap-3 text-left text-mute"><Search size={19} aria-hidden />Search foods</button>
            <Btn v="soft" icon={Sparkles} onClick={() => openAddFood(date, undefined, 'type')}>Type a meal</Btn>
          </div>
          {SLOTS.map((s) => {
            const mine = es.filter((e) => e.slot === s.id);
            const plan = ps.filter((p) => slotFor(p.time) === s.id);
            const k = totalsOf(mine).kcal;
            return (
              <Card key={s.id} className="py-3!">
                <div className="flex items-center justify-between"><h2 className="text-[17px] font-bold">{s.label}</h2>
                  <div className="flex items-center gap-1">{k > 0 && <span className="tnum text-[14px] font-semibold text-mute">{num(k)} kcal</span>}<IconBtn label={`Add to ${s.label.toLowerCase()}`} icon={Plus} onClick={() => openAddFood(date, s.id)} className="-mr-2 text-accent-ink" /></div></div>
                <AnimatePresence initial={false}>
                  {mine.map((e) => <motion.div key={e.id} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring}><LoggedRow e={e} /></motion.div>)}
                  {plan.map((p) => <motion.div key={p.meal.id} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring}><PlannedRow p={p} /></motion.div>)}
                </AnimatePresence>
              </Card>
            );
          })}
          {ideas && ideas.ideas.length > 0 && (
            <Card>
              <Head sub={`${num(ideas.gap)} g to go${pend.protein ? ', after planned meals' : ''}. Picked by simple rules on this device.`}>Closing the protein gap</Head>
              {ideas.ideas.map((f) => <div key={f.id} className="flex min-h-13 items-center justify-between gap-3 border-t border-line py-1.5"><span><b className="block">{f.name}</b><span className="text-[13px] text-mute">{f.portion.label} · {macroLine(f)}</span></span><Btn size="sm" v="soft" icon={Plus} aria-label={`Log ${f.name}`} onClick={() => quickLog(f.id)}>Log</Btn></div>)}
            </Card>
          )}
          <button type="button" aria-pressed={complete} disabled={!complete && !canComplete} onClick={() => act((d) => setDayComplete(d, date, !complete), complete ? 'Day reopened' : 'Day marked complete')} className="flex min-h-16 items-center gap-3 rounded-3xl border border-line px-5 py-3 text-left">
            <span className={cx('grid size-8 shrink-0 place-items-center rounded-full border-2', complete ? 'border-accent bg-accent text-on-accent' : 'border-mute')}>{complete && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring}><Check size={18} strokeWidth={3} /></motion.span>}</span>
            <span><b className="block">{complete ? `${relDay(date, today)} is complete` : 'Mark this day complete'}</b><span className="text-[13px] text-mute">{complete || canComplete ? 'Averages in Progress use complete days only.' : date > today ? 'You can do this once the day arrives.' : 'Log some food first. Empty days are left out of averages.'}</span></span>
          </button>
        </div>
      </div>
    </div>
  );
};
