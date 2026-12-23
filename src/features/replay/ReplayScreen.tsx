import { ArrowLeft, ArrowLeftRight, CalendarDays, ChevronRight, Minus, Play, Plus, RotateCcw, SlidersHorizontal, Trash2, Utensils } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Plan, PlanMeal } from '../../contracts/types';
import { nearbyMeals, newPlanMeal, saveDraft } from '../../core/actions';
import { dayTotals, entriesOn, finishedSessions, mealWhen, totalsOf, type Totals } from '../../core/calc';
import { dateMed, dayLong, fromMin, isDate, isTime, relDay, toMin } from '../../core/dates';
import { exerciseName } from '../../core/insights';
import { act, useStore } from '../../core/store';
import { num, portion, signed, portionText } from '../../core/units';
import { focusScreen, go } from '../../app/nav';
import { Mark } from '../../ui/Logo';
import { Btn, Card, Chip, Count, cx, Dock, Empty, Head, IconBtn, Status, Stepper } from '../../ui/kit';
import { soft, spring } from '../../ui/motion';
import { closeSheet, openSheet } from '../../ui/Sheet';
import { FoodPicker } from '../food/Picker';
import { macroLine } from '../food/parts';
import { openSwap } from '../food/sheets';
import { offsetText, openSession, setText } from '../train/sheets';
import { openReplay, startPlan } from './open';
import { Timeline } from './Timeline';

const edit = (f: (p: Plan) => void, msg?: string) => act((d) => { if (d.draft) f(d.draft); }, msg);
const editMeal = (id: string, f: (m: PlanMeal) => void, msg?: string) => edit((p) => { const m = p.meals.find((x) => x.id === id); if (m && m.status !== 'logged') f(m); }, msg);

const Source = () => {
  const { diary, today } = useStore();
  const hist = finishedSessions(diary).reverse();
  return (
    <div className="mx-auto max-w-lg">
      <button type="button" onClick={() => go('today')} className="-ml-1 flex min-h-11 items-center gap-2 font-semibold text-mute"><ArrowLeft size={18} aria-hidden />Today</button>
      <h1 className="mt-2 text-[34px] big">Replay a gym day</h1>
      <p className="mb-6 mt-3 text-mute">Pick a day you finished. You get a copy to move and edit. The original never changes.</p>
      {hist.length ? hist.slice(0, 12).map((s) => {
        const tpl = diary.templates.find((t) => t.sessionId === s.id);
        return <button key={s.id} type="button" onClick={() => openReplay(s, today)} className="mb-2 flex min-h-18 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left"><span className="slash h-9 w-1.5 rounded-[2px] bg-ring" aria-hidden /><span className="flex-1"><b className="block text-[17px]">{s.name}</b><span className="tnum text-[14px] text-mute">{dateMed(s.date)}, {s.time}{tpl ? ` · ${tpl.meals.map((m) => m.snap.name.toLowerCase()).join(', ') || 'no meals'}` : ''}</span></span><ChevronRight size={18} className="text-mute" aria-hidden /></button>;
      }) : <Empty icon={RotateCcw} title="Finish a workout first" text="Log a workout and what you ate around it. Then you can replay both on another day."><Btn onClick={() => go('train')}>Go to Train</Btn></Empty>}
    </div>
  );
};

const Saved = ({ plan, onClose }: { plan: Plan; onClose: () => void }) => {
  const { diary, today } = useStore();
  const t = dayTotals(diary, plan.date);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto flex max-w-md flex-col items-center pt-14 text-center">
      <Mark size={84} reveal />
      <h1 className="mt-6 text-[34px] big">Plan saved</h1>
      <p className="mt-3 text-mute">{plan.name}, {relDay(plan.date, today).toLowerCase()} at <b className="tnum text-ink">{plan.time}</b></p>
      <ul className="mt-6 w-full">{plan.meals.filter((m) => m.status === 'pending').map((m) => <li key={m.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-line text-left"><span className="font-semibold">{m.snap.name}</span><span className="flex items-center gap-2"><b className="tnum">{mealWhen(plan, m).time}</b><Status s="planned" /></span></li>)}</ul>
      <p className="mt-4 w-full rounded-2xl bg-raised px-4 py-3 text-[14px]">Nothing new is counted. Your log for that day is still <b className="tnum">{num(t.kcal)} kcal</b> and <b className="tnum">{num(t.protein)} g</b> of protein.</p>
      <div className="mt-6 grid w-full gap-2">
        <Btn size="lg" onClick={() => { onClose(); useStore.setState({ date: plan.date }); go('today', true); }}>See the day</Btn>
        {plan.date === today && <Btn size="lg" v="ghost" icon={Play} onClick={() => startPlan(plan)}>Start {plan.name} now</Btn>}
      </div>
    </motion.div>
  );
};

const MealCard = ({ p, m }: { p: Plan; m: PlanMeal }) => {
  const [open, setOpen] = useState(false);
  const w = mealWhen(p, m);
  const now = totalsOf([m]), was = totalsOf([m.original]);
  const changed = now.kcal !== was.kcal || now.protein !== was.protein;
  if (m.status === 'logged') return <div className="rounded-3xl border border-line bg-surface p-4"><div className="mb-1 flex items-center justify-between"><Status s="locked" /><b className="tnum">{w.time}</b></div><b>{m.snap.name}</b><p className="text-[13px] text-mute">{macroLine(m.snap, m.qty)}</p></div>;
  return (
    <motion.div layout="position" transition={spring} exit={{ opacity: 0, x: -80 }} className="overflow-hidden rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2"><Status s={m.status === 'skipped' ? 'skipped' : 'planned'} /><span className="tnum text-[14px]"><b>{w.time}</b>{w.date !== p.date && <span className="text-mute"> {dateMed(w.date)}</span>} <span className="text-mute">· {offsetText(m.offsetMin)}</span></span></div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={m.snap.name} initial={{ x: 90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -90, opacity: 0 }} transition={soft} className="mt-2.5">
          <h3 className="text-[19px] font-bold leading-tight">{m.snap.name}</h3>
          <p className="mt-0.5 text-[14px] text-mute">{portionText(m.qty, m.snap.portionLabel)} · {macroLine(m.snap, m.qty)}</p>
        </motion.div>
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {changed && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><span className="tnum mt-3 block rounded-xl bg-soft px-3 py-2 text-[14px]"><b>{signed(now.kcal - was.kcal)} kcal, {signed(now.protein - was.protein)} g protein</b> <span className="text-mute">vs {m.original.snap.name === m.snap.name ? `${portion(m.original.qty)} portion` : m.original.snap.name.toLowerCase()}</span></span></motion.p>}
      </AnimatePresence>
      <div className="mt-3 flex gap-2 max-[379px]:gap-1">
        <Btn size="sm" v="soft" icon={ArrowLeftRight} className="flex-1 max-[379px]:px-2!" aria-label={`Swap ${m.snap.name}`} onClick={() => openSwap(m.original, m.snap.foodId, (snap, qty) => editMeal(m.id, (x) => { x.snap = snap; x.qty = qty; x.status = 'pending'; }, `Swapped to ${snap.name.toLowerCase()}`))}>Swap meal</Btn>
        <Btn size="sm" v={open ? 'soft' : 'ghost'} icon={SlidersHorizontal} className="max-[379px]:px-2.5!" aria-expanded={open} aria-label={`Adjust ${m.snap.name}`} onClick={() => setOpen(!open)}>Adjust</Btn>
        <IconBtn label={`Remove ${m.snap.name}`} icon={Trash2} size={18} onClick={() => edit((d) => { d.meals = d.meals.filter((x) => x.id !== m.id); }, `${m.snap.name} removed from plan`)} />
      </div>
      <AnimatePresence initial={false}>
        {open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
          <div className="grid gap-3 pt-3 sm:grid-cols-2">
            <div><p className="mb-1.5 text-[13px] font-semibold text-mute">Portions</p><Stepper label={`${m.snap.name} portions`} step={0.25} min={0.25} max={20} value={m.qty} onChange={(n) => n !== null && editMeal(m.id, (x) => { x.qty = n; })} /></div>
            <div><p className="mb-1.5 text-[13px] font-semibold text-mute">Timing</p>
              <div className="flex items-center justify-between rounded-[18px] bg-raised p-1"><IconBtn label="15 minutes earlier" icon={Minus} className="rounded-[14px]! bg-surface" onClick={() => editMeal(m.id, (x) => { x.offsetMin = Math.max(-1080, x.offsetMin - 15); })} /><span className="tnum text-center"><b className="block leading-tight">{w.time}</b><span className="text-[12px] text-mute">{offsetText(m.offsetMin)}</span></span><IconBtn label="15 minutes later" icon={Plus} className="rounded-[14px]! bg-surface" onClick={() => editMeal(m.id, (x) => { x.offsetMin = Math.min(1080, x.offsetMin + 15); })} /></div></div>
          </div>
        </motion.div>}
      </AnimatePresence>
    </motion.div>
  );
};

const LinkMeal = ({ p }: { p: Plan }) => {
  const diary = useStore((s) => s.diary);
  const src = diary.sessions.find((s) => s.id === p.sourceSessionId);
  const around = src ? nearbyMeals(diary, src).filter(({ entry: e }) => !p.meals.some((m) => m.original.snap.name === e.snap.name)) : [];
  // Food really eaten around that session joins "last time"; anything else is a change to it.
  const add = (m: PlanMeal, eaten = false) => { closeSheet(); edit((d) => { d.meals.push(m); d.meals.sort((a, b) => a.offsetMin - b.offsetMin); if (eaten && d.before && !d.before.some((b) => b.snap.name === m.snap.name)) d.before.push({ snap: { ...m.snap }, qty: m.qty }); }, `${m.snap.name} linked`); };
  const any = () => openSheet('Link a meal', <FoodPicker mode="plan" time={fromMin(toMin(p.time) - 90)} slot="snacks" onPick={([x]) => add(newPlanMeal(x.snap, x.qty, -90))} />, { tall: true });
  return (
    <div className="pb-2">
      {around.length > 0 && src && <><p className="mb-1 text-[14px] text-mute">You ate these around {dateMed(src.date)}. They keep their distance from the workout.</p>
        {around.map(({ entry: e, offsetMin: o }) => { return <button key={e.id} type="button" onClick={() => add(newPlanMeal(e.snap, e.qty, o), true)} className="flex min-h-15 w-full items-center justify-between gap-3 border-b border-line py-2 text-left"><span><b className="block">{e.snap.name}</b><span className="text-[13px] text-mute">{macroLine(e.snap, e.qty)}</span></span><span className="shrink-0 text-right text-[13px] text-mute">{offsetText(o)}</span></button>; })}</>}
      <Btn v={around.length ? 'ghost' : 'primary'} className="mt-4 w-full" onClick={any}>Choose any food</Btn>
    </div>
  );
};

const Compare = ({ p }: { p: Plan }) => {
  const { diary, today } = useStore();
  const live = p.meals.filter((m) => m.status !== 'skipped');
  const a = totalsOf(p.before ?? p.meals.map((m) => m.original)), b = totalsOf(live);
  const day = dayTotals(diary, p.date);
  const pend = totalsOf(live.filter((m) => m.status === 'pending' && mealWhen(p, m).date === p.date));
  const row = (n: string, k: keyof Pick<Totals, 'kcal' | 'protein' | 'carbs' | 'fat'>, u: string) => {
    const unk = (k === 'carbs' && (a.unknownCarbs || b.unknownCarbs)) || (k === 'fat' && (a.unknownFat || b.unknownFat));
    return <tr key={n} className="border-t border-line"><th scope="row" className="py-2.5 text-left font-semibold">{n}</th><td className="text-right text-mute">{p.sourceDate ? num(a[k]) : '–'}</td><td className="text-right font-bold"><Count v={b[k]} /> {u}</td><td className="text-right font-bold">{!p.sourceDate ? '–' : unk ? 'Partial' : signed(b[k] - a[k])}</td></tr>;
  };
  return (
    <Card>
      <Head sub="Linked meals only">Before and after</Head>
      <table className="tnum w-full text-[14px]"><thead><tr className="text-[13px] text-mute"><th className="text-left font-medium"><span className="sr-only">Nutrient</span></th><th className="pb-1.5 text-right font-medium">Last time</th><th className="pb-1.5 text-right font-medium">This plan</th><th className="pb-1.5 text-right font-medium">Change</th></tr></thead>
        <tbody>{row('Calories', 'kcal', 'kcal')}{row('Protein', 'protein', 'g')}{row('Carbs', 'carbs', 'g')}{row('Fat', 'fat', 'g')}</tbody></table>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-2xl bg-raised p-3"><span className="text-mute">Counted {p.date === today ? 'today' : 'that day'}</span><b className="tnum block text-[17px]" data-testid="counted">{num(day.kcal)} kcal</b><span className="tnum">{num(day.protein)} g protein</span></div>
        <div className="hatch rounded-2xl border border-dashed border-line p-3"><span className="text-mute">If you log it all</span><b className="tnum block text-[17px]">{num(day.kcal + pend.kcal)} kcal</b><span className="tnum">{num(day.protein + pend.protein)} g protein</span></div>
      </div>
    </Card>
  );
};

export const ReplayScreen = () => {
  const { diary, today } = useStore();
  const [saved, setSaved] = useState<Plan | null>(null);
  const p = diary.draft;
  // The screen swaps its content without changing route, so move focus with it.
  const step = p ? 'preview' : saved ? 'saved' : 'source';
  const shown = useRef(step);
  useEffect(() => { if (shown.current !== step) { shown.current = step; focusScreen(); } }, [step]);
  if (!p) return saved ? <Saved plan={saved} onClose={() => setSaved(null)} /> : <Source />;
  const isEdit = diary.plans.some((x) => x.id === p.id);
  const src = diary.sessions.find((s) => s.id === p.sourceSessionId);
  const clash = !isEdit && diary.plans.find((x) => x.status === 'planned' && x.date === p.date && x.name === p.name);
  const linked = new Set(p.meals.map((m) => `e-${m.id}`));
  const locked = entriesOn(diary, p.date).filter((e) => !linked.has(e.id));
  const setTime = (min: number) => edit((d) => { d.time = fromMin(min); });
  const past = p.date < today;
  const first = Math.min(20, Math.max(1, Math.floor(toMin(p.sourceTime) / 60) - 1));
  const quick = [...new Set([first, first + 1, first + 2, first + 3, first + 4].map((h) => fromMin(h * 60)))].filter((t) => toMin(t) >= first * 60);
  const pend = p.meals.filter((m) => m.status === 'pending');
  const save = () => { act(saveDraft); const plan = useStore.getState().diary.plans.find((x) => x.id === p.id); if (plan) setSaved(plan); scrollTo(0, 0); };
  return (
    <div className="pb-28">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="flex gap-1">
          <IconBtn label="Back, keep this preview" icon={ArrowLeft} onClick={() => history.length > 1 ? history.back() : go('today')} className="-ml-2.5" />
          <div><h1 className="pt-1 text-[32px] big">{src ? 'Replay' : 'Plan'} {p.name}</h1>
            {src ? <button type="button" onClick={() => openSession(src)} className="mt-1 min-h-8 text-left text-[14px] text-mute underline decoration-line underline-offset-4">From {dateMed(src.date)}, {src.time}</button> : <p className="mt-2 text-[14px] text-mute">Move the workout and its meals follow.</p>}</div>
        </div>
        <Btn size="sm" v="ghost" onClick={() => { act((d) => { d.draft = null; }, 'Preview discarded'); go('today', true); }}>Cancel</Btn>
      </header>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card className="min-w-0 lg:sticky lg:top-6">
          <div className="flex items-end justify-between gap-3">
            <div><p className="text-[14px] font-semibold text-mute">Workout starts</p>
              <div className="flex items-baseline gap-2">
                <label className="relative -ml-1 flex h-14 items-center rounded-xl px-1 has-focus-visible:outline-2 has-focus-visible:outline-accent-ink"><span aria-hidden className="tnum text-[44px] big">{p.time}</span>
                  <input type="time" aria-label="Workout start time" value={p.time} step={300} onChange={(e) => { if (isTime(e.target.value)) setTime(toMin(e.target.value)); }} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* not supported */ } }} className="absolute inset-0 w-full cursor-pointer opacity-0" /></label>
                {p.time !== p.sourceTime && <span className="tnum text-[15px] text-mute line-through"><span className="sr-only">instead of </span>{p.sourceTime}</span>}
              </div></div>
            <label className="relative mb-1.5 flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-raised px-3 text-[14px] font-bold has-focus-visible:outline-2 has-focus-visible:outline-accent-ink"><CalendarDays size={16} aria-hidden />{relDay(p.date, today)}
              <input type="date" aria-label="Plan date" min={today} value={p.date} onChange={(e) => { if (isDate(e.target.value)) edit((d) => { d.date = e.target.value; }); }} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* not supported */ } }} className="absolute inset-0 cursor-pointer opacity-0" /></label>
          </div>
          <div className="no-bar -mx-4 mb-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:-mx-5 sm:px-5" role="group" aria-label="Start time shortcuts">{quick.map((t) => <Chip key={t} on={p.time === t} onClick={() => setTime(toMin(t))} className="tnum">{t}</Chip>)}</div>
          <Timeline plan={p} locked={locked} onTime={setTime} />
          <p className="mt-2 text-center text-[13px] text-mute">Drag the workout and planned meals follow</p>
          <p className="sr-only" aria-live="polite">{p.name} at {p.time}. {pend.map((m) => `${m.snap.name} at ${mealWhen(p, m).time}`).join('. ')}</p>
        </Card>

        <div className="grid min-w-0 gap-4">
          {clash && <p role="status" className="rounded-2xl border border-line bg-raised px-4 py-3 text-[14px]">You already planned {p.name} for {relDay(p.date, today).toLowerCase()} at {clash.time}. Saving adds a second one.</p>}
          <div className="flex items-center justify-between"><h2 className="text-[20px] font-bold">Linked meals</h2><Btn size="sm" v="quiet" icon={Plus} className="-mr-2" onClick={() => openSheet('Link a meal', <LinkMeal p={p} />)}>Link a meal</Btn></div>
          <AnimatePresence mode="popLayout" initial={false}>{p.meals.map((m) => <MealCard key={m.id} p={p} m={m} />)}</AnimatePresence>
          {!p.meals.length && <Empty icon={Utensils} title="Workout only" text="No meals are linked. You can save the plan like this, or link one to have it move with your training." />}
          {(p.meals.length > 0 || Boolean(p.before?.length)) && <Compare p={p} />}
          <Card>
            <Head sub="Suggestions from last time. Nothing is logged until you do it.">{p.name}</Head>
            {p.exercises.map((x) => { const s = x.sets.find((y) => y.kind === 'working') ?? x.sets[0]; const n = x.sets.filter((y) => y.kind === 'working').length; return <div key={x.exerciseId} className="flex min-h-12 items-center justify-between gap-3 border-t border-line"><span className="font-semibold">{exerciseName(diary, x.exerciseId)}</span><span className="tnum text-[14px] text-mute">{n > 1 ? `${n} sets, ` : ''}{s ? (s.kg === null && s.minutes == null ? `${s.reps} reps` : setText({ ...s, minutes: s.minutes ?? null }, diary.settings.units)) : ''}</span></div>; })}
          </Card>
          {pend.length > 0 && <Btn v="quiet" size="sm" className="justify-self-start px-0!" onClick={() => edit((d) => { d.meals = d.meals.filter((m) => m.status === 'logged'); }, 'Planning the workout only')}>Plan the workout without meals</Btn>}
        </div>
      </div>

      <Dock className="border-t border-line bg-surface px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:left-[232px]">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <p className={cx('hidden flex-1 text-[14px] text-mute sm:block', past && 'text-danger!')}>{past ? 'Choose today or a later day to save.' : 'Saving plans the day. It does not log food or sets.'}</p>
          <Btn size="lg" disabled={past} className="w-full sm:w-auto sm:min-w-64" onClick={save}>{past ? 'Pick a later day' : isEdit ? 'Update plan' : p.date === today ? 'Save plan' : `Save plan for ${dayLong(p.date)}`}</Btn>
        </div>
      </Dock>
    </div>
  );
};
