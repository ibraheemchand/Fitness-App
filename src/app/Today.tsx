import { ArrowRight, ChevronRight, Dumbbell, Plus, RotateCcw, Scale, Sparkles, Utensils } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { activeSession, dayTotals, entriesOn, finishedSessions, latestWeight, plannedOn, plansOn, prsFor, sessionsOn, totalsOf, volume, weighInOn, weightAvg } from '../core/calc';
import { addDays, dateMed, dayLong, diffDays, rangeEnding, relDay, weekday, dayShort } from '../core/dates';
import { useStore } from '../core/store';
import { body, num, toUnit } from '../core/units';
import { DateBar, Rings } from '../ui/bits';
import { Btn, Card, Count, cx, Head, Status } from '../ui/kit';
import { spring } from '../ui/motion';
import { LoggedRow, PlannedRow } from '../features/food/FoodScreen';
import { macroLine, Macros } from '../features/food/parts';
import { openAddFood, openSources } from '../features/food/sheets';
import { openWeight } from '../features/progress/weight';
import { editPlan, openReplay } from '../features/replay/open';
import { DraftStrip, PlanCard } from '../features/train/TrainScreen';
import { openSaveWithMeals, openSession } from '../features/train/sheets';
import { go } from './nav';

/** The one loud element on the screen. */
const ReplayHero = () => {
  const { diary, date, today } = useStore();
  const hist = finishedSessions(diary);
  if (diary.draft) {
    const d = diary.draft;
    return <Hero title={`Finish planning ${d.name}`} text={`Your preview for ${relDay(d.date, today).toLowerCase()} at ${d.time} isn’t saved yet.`} cta="Continue" onClick={() => go('replay')} />;
  }
  if (!hist.length) return null;
  const target = date >= today ? date : today;
  const s = [...hist].reverse().find((x) => weekday(x.date) === weekday(target) && x.date < target) ?? hist.at(-1)!;
  const tpl = diary.templates.find((t) => t.sessionId === s.id);
  const when = diffDays(target, s.date) === 7 ? `Last ${dayLong(s.date)}` : dateMed(s.date);
  return <Hero title={`Replay ${s.name}`} text={`${when} at ${s.time}${tpl?.meals.length ? `, with your ${tpl.meals.map((m) => m.snap.name.toLowerCase()).join(' and ')}` : ''}. Move the time and the meals follow.`} cta={`Replay ${s.name}`} onClick={() => openReplay(s, target)} other={() => go("replay")} />;
};
const Hero = ({ title, text, cta, onClick, other }: { title: string; text: string; cta: string; onClick: () => void; other?: () => void }) => (
  <section className="relative overflow-hidden rounded-[28px] bg-accent p-5 text-on-accent">
    <div aria-hidden className="absolute -right-3 top-0 flex h-full gap-4 opacity-[0.09]">{[0, 1].map((i) => <motion.span key={i} className="block h-full w-16 bg-current" style={{ skewX: -18 }} initial={{ x: 160 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 90, damping: 16, delay: 0.15 + i * 0.09 }} />)}</div>
    <div className="relative"><h2 className="text-[27px] big">{title}</h2><p className="mt-2.5 max-w-[34ch] text-[15px] font-medium leading-snug">{text}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2"><motion.button type="button" whileTap={{ scale: 0.96 }} transition={spring} onClick={onClick} className="flex min-h-13 items-center gap-2.5 rounded-2xl bg-on-accent px-5 font-bold text-accent"><RotateCcw size={18} strokeWidth={2.6} aria-hidden />{cta}</motion.button>
        {other && <button type="button" onClick={other} className="min-h-13 px-3 font-bold underline underline-offset-4">Another day</button>}</div></div>
  </section>
);

const Quick = ({ icon: I, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) => (
  <motion.button type="button" whileTap={{ scale: 0.93 }} transition={spring} onClick={onClick} className="flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-2xl bg-raised text-[13px] font-semibold"><I size={21} className="text-accent-ink" aria-hidden />{label}</motion.button>
);

export const Today = () => {
  const { diary, date, today, meta } = useStore();
  const t = dayTotals(diary, date);
  const { kcalTarget, proteinTarget, name } = diary.profile;
  const u = diary.settings.units;
  const left = kcalTarget === null ? null : kcalTarget - t.kcal;
  const ps = plannedOn(diary, date), es = entriesOn(diary, date), ss = sessionsOn(diary, date);
  const plans = plansOn(diary, date).filter((p) => p.status === 'planned');
  const active = activeSession(diary);
  const w = weighInOn(diary, date), last = latestWeight(diary, date), avg = weightAvg(diary, date), was = weightAvg(diary, addDays(date, -7));
  const pend = totalsOf(ps.filter((p) => p.meal.status === 'pending').map((p) => p.meal));
  const h = new Date().getHours();
  const hi = meta.workspace === 'sample' ? 'Hi' : h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const rows: { k: string; at: string; el: ReactNode }[] = [
    ...es.map((e) => ({ k: e.id, at: e.time, el: <LoggedRow e={e} /> })),
    ...ps.map((p) => ({ k: p.meal.id, at: p.time, el: <PlannedRow p={p} /> })),
    ...plans.map((p) => ({ k: p.id, at: p.time, el: <button type="button" onClick={() => editPlan(p.id)} className="hatch my-1 flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-line p-3 text-left"><span><span className="mb-1.5 flex items-center gap-2"><Status s="planned" /><span className="tnum text-[13px] font-semibold text-mute">{p.time}</span></span><b className="block">{p.name}</b></span><ChevronRight size={17} className="text-mute" aria-hidden /></button> })),
    ...ss.map((s) => { const n = prsFor(diary, s.id).length; return { k: s.id, at: s.time, el: <button type="button" onClick={() => openSession(s)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left"><span className="tnum w-11 shrink-0 text-[13px] font-semibold text-mute">{s.time}</span><span className="min-w-0 flex-1"><b className="block">{s.name} <Status s="logged" /></b><span className="tnum text-[13px] text-mute">{num(toUnit(volume(s), u))} {u} volume{n ? ` · ${n} personal ${n === 1 ? 'record' : 'records'}` : ''}</span></span><ChevronRight size={16} className="text-mute" aria-hidden /></button> }; }),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const week = rangeEnding(date, 7);

  return (
    <div className="grid gap-5">
      <h1 className="text-[26px] font-bold leading-tight">{hi}{name && `, ${name}`}</h1>
      <DateBar />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-5">
          <section className="relative -mx-4 px-4 py-2 sm:mx-0" aria-label="Nutrition">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-80" />
            <div className="relative flex flex-col items-center gap-6 min-[420px]:flex-row">
              <button type="button" onClick={() => openSources(date)} aria-label={`${num(t.kcal)} kcal and ${num(t.protein)} g protein logged. Show what is counted`} className="rounded-full">
                <Rings kcal={t.kcal} kcalMax={kcalTarget} protein={t.protein} proteinMax={proteinTarget} size={208}>
                  <div className="text-[42px] big" data-testid="kcal"><Count v={t.kcal} /></div>
                  <div className="mt-1.5 text-[13px] text-mute">kcal eaten</div>
                  {left !== null && <div className="mt-1 text-[14px] font-bold"><Count v={Math.abs(left)} /> {left < 0 ? 'over' : 'left'}</div>}
                </Rings>
              </button>
              <Macros t={t} targets={{ protein: proteinTarget }} />
            </div>
            {pend.count > 0 && <p className="relative mt-4 text-center text-[13px] text-mute">Planned, not counted yet: <b className="text-ink">{macroLine(pend)}</b></p>}
          </section>
          {(active || plans.length > 0) && <DraftStrip />}
          {active ? <Hero title={`${active.name} is running`} text="Your sets and rest timer are saved. Pick up where you left off." cta="Resume workout" onClick={() => go('workout')} />
            : plans.length ? plans.map((p) => <PlanCard key={p.id} p={p} />)
            : ss.length && date === today && !diary.draft ? (() => { const s = ss.at(-1)!; const kept = diary.templates.some((x) => x.sessionId === s.id); return kept
                ? <Hero title={`Set up next ${dayLong(date)}`} text={`${s.name} is saved with its meals. Preview it for next week and change what you need.`} cta="Preview next week" onClick={() => openReplay(s, addDays(date, 7))} other={() => go('replay')} />
                : <Hero title={`Keep today’s ${s.name}`} text="Save the workout with the meals around it, ready to replay next time." cta="Save with meals" onClick={() => openSaveWithMeals(s)} />; })() : <ReplayHero />}
          <div className="grid grid-cols-4 gap-2">
            <Quick icon={Utensils} label="Add food" onClick={() => openAddFood(date)} />
            <Quick icon={Sparkles} label="Type meal" onClick={() => openAddFood(date, undefined, 'type')} />
            {diary.settings.hideWeight ? <Quick icon={RotateCcw} label="Replay" onClick={() => go('replay')} /> : <Quick icon={Scale} label="Log weight" onClick={() => openWeight(date > today ? today : date)} />}
            <Quick icon={Dumbbell} label="Workout" onClick={() => go(active ? 'workout' : 'train')} />
          </div>
        </div>
        <div className="grid gap-5">
          <Card>
            <Head>{date === today ? 'Your day' : relDay(date, today)}</Head>
            {rows.length ? <AnimatePresence initial={false}>{rows.map((r) => <motion.div key={r.k} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring}>{r.el}</motion.div>)}</AnimatePresence>
              : <div className="hatch rounded-2xl border border-dashed border-line p-5 text-center"><p className="font-bold">Nothing here yet</p><p className="mb-4 mt-1 text-[14px] text-mute">Start with a meal or set up a routine.</p><div className="flex flex-wrap justify-center gap-2"><Btn size="sm" icon={Plus} onClick={() => openAddFood(date)}>Add a meal</Btn><Btn size="sm" v="ghost" onClick={() => go('train')}>Choose a routine</Btn></div></div>}
          </Card>
          {!diary.settings.hideWeight && (
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-[15px] font-bold">Weight</h2><p className="mt-1 text-[30px] big tnum">{w ? body(w.kg, u) : last ? body(last.kg, u) : '–'}<span className="text-[16px] font-semibold tracking-normal"> {u}</span></p>
                  <p className="mt-1.5 text-[13px] text-mute">{w ? `Logged ${relDay(date, today).toLowerCase()}` : last ? `Last reading ${relDay(last.date, today).toLowerCase()}` : 'No weigh-ins yet'}</p></div>
                <Btn size="sm" v="soft" onClick={() => openWeight(date > today ? today : date)}>{w ? 'Edit weight' : 'Log weight'}</Btn>
              </div>
              {avg.avg !== null && <button type="button" onClick={() => go('progress')} className="mt-3 flex min-h-11 w-full items-center justify-between border-t border-line pt-3 text-left text-[14px]"><span><b className="tnum">{body(avg.avg, u)} {u}</b> average, {avg.count} {avg.count === 1 ? 'reading' : 'readings'} in 7 days{was.avg !== null && <span className="tnum text-mute"> ({((d) => (d === 0 ? 'no change' : `${d > 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)}`))(Number((toUnit(avg.avg, u) - toUnit(was.avg, u)).toFixed(1)))} on the week before)</span>}</span><ArrowRight size={16} className="shrink-0 text-mute" aria-hidden /></button>}
            </Card>
          )}
          <Card>
            <Head sub="Food logged against target, and workouts">Seven days</Head>
            <div className="grid grid-cols-7 gap-1.5">{week.map((d, i) => {
              const k = dayTotals(diary, d).kcal; const tr = sessionsOn(diary, d); const pct = Math.min(1, kcalTarget ? k / kcalTarget : k ? 1 : 0);
              return <button key={d} type="button" onClick={() => { useStore.setState({ date: d }); go('progress'); }} aria-label={`${dateMed(d)}: ${num(k)} kcal${tr.length ? `, ${tr.map((s) => s.name).join(', ')}` : ''}`} className="flex flex-col items-center gap-1.5 rounded-xl py-1">
                <span className="relative block h-20 w-full max-w-9 overflow-hidden rounded-lg bg-raised"><motion.span className={cx("absolute inset-x-0 bottom-0 rounded-t-[4px] bg-ring", d !== date && "opacity-55")} initial={{ height: 0 }} animate={{ height: `${pct * 100}%` }} transition={{ type: 'spring', stiffness: 90, damping: 18, delay: i * 0.04 }} /></span>
                <Dumbbell size={15} strokeWidth={2.6} className={tr.length ? 'text-accent-ink' : 'invisible'} aria-hidden /><span className={cx('text-[12px]', d === date ? 'font-bold' : 'text-mute')}>{dayShort(d)}</span></button>;
            })}</div>
          </Card>
        </div>
      </div>
    </div>
  );
};
