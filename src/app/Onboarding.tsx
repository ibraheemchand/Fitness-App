import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import type { Allergen, Profile } from '../contracts/types';
import { saveWeighIn } from '../core/actions';
import { localTime, localToday } from '../core/dates';
import { suggestTargets } from '../core/insights';
import { createOwn, hasOwn, openWorkspace, toast } from '../core/store';
import { fromUnit, num, parseNum, type Unit } from '../core/units';
import { DEFAULT_PROFILE } from '../fixtures/sample';
import { Btn, Chip, cx, Field, IconBtn, NumField, Seg } from '../ui/kit';
import { Mark, Word } from '../ui/Logo';
import { soft, spring, useStill } from '../ui/motion';
import { go } from './nav';

export const GOALS: { id: Profile['goal']; label: string; hint: string }[] = [
  { id: 'cut', label: 'Cut', hint: 'Lose fat, hold on to strength' }, { id: 'bulk', label: 'Bulk', hint: 'Build muscle with a small surplus' },
  { id: 'maintain', label: 'Maintain', hint: 'Stay where I am' }, { id: 'strength', label: 'Get stronger', hint: 'Progress my main lifts' }];
export const ACTIVITY: { id: Profile['activity']; label: string; hint: string }[] = [
  { id: 'low', label: 'Mostly sitting', hint: 'Desk job, little walking' }, { id: 'light', label: 'Lightly active', hint: 'Some walking, 1 to 2 workouts a week' },
  { id: 'moderate', label: 'Active', hint: '3 to 5 workouts a week' }, { id: 'high', label: 'Very active', hint: 'Physical job or daily training' }];
export const LEVELS: { id: Profile['experience']; label: string; hint: string }[] = [
  { id: 'new', label: 'New to lifting', hint: 'Under a year' }, { id: 'intermediate', label: 'Some experience', hint: 'One to three years' }, { id: 'advanced', label: 'Experienced', hint: 'More than three years' }];
export const DIETS: { id: Profile['diet']; label: string }[] = [{ id: 'none', label: 'Everything' }, { id: 'vegetarian', label: 'Vegetarian' }, { id: 'vegan', label: 'Vegan' }, { id: 'pescatarian', label: 'Pescatarian' }];
export const AVOID: { id: Allergen; label: string }[] = [{ id: 'dairy', label: 'Dairy' }, { id: 'egg', label: 'Egg' }, { id: 'gluten', label: 'Gluten' }, { id: 'nuts', label: 'Nuts' }, { id: 'soy', label: 'Soy' }, { id: 'fish', label: 'Fish' }, { id: 'beef', label: 'Beef' }, { id: 'pork', label: 'Pork' }];

export const Choice = <T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; hint?: string }[]; label: string }) => (
  <div role="radiogroup" aria-label={label} className="grid gap-2">{options.map((o) => { const on = o.id === value; return (
    <motion.button key={o.id} type="button" role="radio" aria-checked={on} whileTap={{ scale: 0.98 }} transition={spring} onClick={() => onChange(o.id)} className={cx('flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors', on ? 'border-accent-ink bg-soft' : 'border-line bg-surface')}>
      <span><b className="block text-[16px]">{o.label}</b>{o.hint && <span className="text-[13px] text-mute">{o.hint}</span>}</span>
      <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', on ? 'border-accent-ink' : 'border-line')}>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} className="size-3 rounded-full bg-accent-ink" />}</span>
    </motion.button>); })}</div>
);

/** The product idea in one looping picture: training moves, and the meal goes with it. */
const Teaser = () => {
  const still = useStill();
  const move = still ? {} : { animate: { y: [0, 0, 56, 56, 0] }, transition: { duration: 5.5, times: [0, 0.22, 0.36, 0.86, 1], repeat: Infinity, ease: 'easeInOut' as const } };
  const lag = still ? {} : { animate: { y: [0, 0, 56, 56, 0] }, transition: { duration: 5.5, times: [0, 0.26, 0.44, 0.88, 1], repeat: Infinity, ease: 'easeInOut' as const } };
  return (
    <div aria-hidden className="relative mx-auto h-[236px] w-full max-w-[330px]">
      {['16:00', '17:00', '18:00', '19:00', '20:00'].map((h, i) => <div key={h} className="absolute inset-x-0 flex items-center gap-3" style={{ top: 12 + i * 48 }}><span className="tnum w-10 text-right text-[12px] font-semibold text-mute">{h}</span><span className="h-px flex-1 bg-line" /></div>)}
      <motion.div {...lag} className="absolute left-16 right-0 top-[14px] flex h-12 items-center justify-between rounded-2xl border border-dashed border-ring bg-surface px-4 text-[14px] font-bold"><span>Chicken roti roll</span><span className="text-[12px] font-semibold text-accent-ink">Planned</span></motion.div>
      <motion.div {...move} className="absolute left-16 right-0 top-[84px] flex h-16 items-center justify-between rounded-[20px] bg-accent px-4 text-on-accent"><span className="text-[18px] font-extrabold tracking-tight">Push A</span><Mark size={26} /></motion.div>
    </div>
  );
};

export const Onboarding = () => {
  const [step, setStep] = useState(-1);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState<Profile>({ ...DEFAULT_PROFILE });
  const [units, setUnits] = useState<Unit>('kg');
  const [b, setB] = useState({ age: '', cm: '', ft: '', inch: '', w: '' });
  const [tg, setTg] = useState<{ kcal: string; protein: string } | null>(null);
  const [tried, setTried] = useState(false);
  const metric = units === 'kg';
  const age = parseNum(b.age);
  const cm = metric ? parseNum(b.cm) : b.ft.trim() ? (parseNum(b.ft) ?? NaN) * 30.48 + (b.inch.trim() ? parseNum(b.inch) ?? NaN : 0) * 2.54 : null;
  const wn = parseNum(b.w);
  const kg = wn === null ? null : fromUnit(wn, units);
  const bad = {
    age: b.age.trim() !== '' && (age === null || age < 18 || age > 100 || !Number.isInteger(age)),
    h: (metric ? b.cm.trim() !== '' : (b.ft + b.inch).trim() !== '') && !(cm !== null && cm >= 100 && cm <= 240),
    w: b.w.trim() !== '' && (kg === null || kg < 25 || kg > 350),
  };
  const full: Profile = { ...p, age: bad.age ? null : age, heightCm: bad.h || cm === null ? null : Math.round(cm) };
  const sug = suggestTargets(full, bad.w ? null : kg);
  const t = tg ?? { kcal: sug ? String(sug.kcal) : '', protein: sug ? String(sug.protein) : '' };
  const kc = t.kcal.trim() ? parseNum(t.kcal) : null, pr = t.protein.trim() ? parseNum(t.protein) : null;
  const badT = { kcal: t.kcal.trim() !== '' && (kc === null || kc < 1000 || kc > 8000), protein: t.protein.trim() !== '' && (pr === null || pr < 20 || pr > 400) };
  const move = (n: number) => { setDir(n); setTried(false); setStep(step + n); scrollTo(0, 0); };
  const done = () => {
    setTried(true);
    if (badT.kcal || badT.protein) return;
    createOwn((d) => {
      Object.assign(d.profile, full, { kcalTarget: kc, proteinTarget: pr });
      d.settings.units = units;
      if (kg && !bad.w) saveWeighIn(d, { date: localToday(), time: localTime(), kg });
    });
    go('today', true);
    toast('You’re set up. Start with a meal or a workout');
  };
  const steps: { title: string; sub?: string; ok?: boolean; el: ReactNode }[] = [
    { title: 'What are you training for?', el: <div className="grid gap-5"><Field label="First name (optional)">{(id) => <input id={id} value={p.name} maxLength={24} autoComplete="given-name" onChange={(e) => setP({ ...p, name: e.target.value.trimStart() })} className="field" />}</Field><Choice label="Goal" value={p.goal} onChange={(goal) => setP({ ...p, goal })} options={GOALS} /></div> },
    { title: 'A few measurements', sub: 'Used once to suggest a starting target. Skip any you like. It all stays on this device.', ok: !bad.age && !bad.h && !bad.w, el: (
      <div className="grid gap-4">
        <Seg label="Units" value={units} onChange={(x) => { setUnits(x); setB({ ...b, w: '', cm: '', ft: '', inch: '' }); }} options={[{ id: 'kg', label: 'kg and cm' }, { id: 'lb', label: 'lb and feet' }]} />
        <Field label="Age" error={tried && bad.age ? 'SetReplay is for adults aged 18 to 100' : null}>{(id) => <NumField id={id} value={b.age} onChange={(age) => setB({ ...b, age })} suffix="years" className="pr-16!" invalid={tried && bad.age} />}</Field>
        {metric ? <Field label="Height" error={tried && bad.h ? 'Enter 100 to 240 cm' : null}>{(id) => <NumField id={id} value={b.cm} onChange={(x) => setB({ ...b, cm: x })} suffix="cm" invalid={tried && bad.h} />}</Field>
          : <div className="grid grid-cols-2 gap-3"><Field label="Height" error={tried && bad.h ? 'Check your height' : null}>{(id) => <NumField id={id} value={b.ft} onChange={(ft) => setB({ ...b, ft })} suffix="ft" />}</Field><Field label="Inches">{(id) => <NumField id={id} value={b.inch} onChange={(inch) => setB({ ...b, inch })} suffix="in" />}</Field></div>}
        <Field label="Weight" hint="Also saved as your first weigh-in" error={tried && bad.w ? 'Check your weight' : null}>{(id) => <NumField id={id} value={b.w} onChange={(w) => setB({ ...b, w })} suffix={units} invalid={tried && bad.w} />}</Field>
        <div><p className="mb-1.5 text-[14px] font-semibold">Sex, for the energy estimate</p><Seg label="Sex" value={p.sex} onChange={(sex) => setP({ ...p, sex })} options={[{ id: 'female', label: 'Female' }, { id: 'male', label: 'Male' }, { id: 'unspecified', label: 'Skip' }]} /></div>
      </div>) },
    { title: 'How active is a normal week?', el: <Choice label="Activity" value={p.activity} onChange={(activity) => setP({ ...p, activity })} options={ACTIVITY} /> },
    { title: 'How long have you been lifting?', el: <Choice label="Experience" value={p.experience} onChange={(experience) => setP({ ...p, experience })} options={LEVELS} /> },
    { title: 'What do you eat?', sub: 'Meal swaps will leave out anything you avoid.', el: <div className="grid gap-5"><div role="group" aria-label="Diet" className="grid grid-cols-2 gap-2">{DIETS.map((d) => <Chip key={d.id} on={p.diet === d.id} onClick={() => setP({ ...p, diet: d.id })} className="min-h-14 rounded-2xl!">{d.label}</Chip>)}</div><div><p className="mb-2 text-[14px] font-semibold">Anything to avoid?</p><div className="flex flex-wrap gap-2">{AVOID.map((a) => <Chip key={a.id} on={p.exclude.includes(a.id)} onClick={() => setP({ ...p, exclude: p.exclude.includes(a.id) ? p.exclude.filter((x) => x !== a.id) : [...p.exclude, a.id] })}>{a.label}</Chip>)}</div></div></div> },
    { title: 'Your daily targets', sub: sug ? 'A starting estimate from what you entered. Change it to suit you, or clear it.' : 'Set your own numbers, or leave them blank and just log.', el: (
      <div className="grid gap-4">
        <Field label="Calories" error={tried && badT.kcal ? 'Enter 1,000 to 8,000, or leave blank' : null}>{(id) => <NumField id={id} value={t.kcal} onChange={(kcal) => setTg({ ...t, kcal })} suffix="kcal" className="h-18! pr-16! text-[30px]! font-extrabold tracking-tight" invalid={tried && badT.kcal} />}</Field>
        <Field label="Protein" error={tried && badT.protein ? 'Enter 20 to 400, or leave blank' : null}>{(id) => <NumField id={id} value={t.protein} onChange={(protein) => setTg({ ...t, protein })} suffix="g" className="h-18! text-[30px]! font-extrabold tracking-tight" invalid={tried && badT.protein} />}</Field>
        {tg && sug && <Btn v="quiet" size="sm" className="justify-self-start px-0!" onClick={() => setTg(null)}>Use the estimate again: {num(sug.kcal)} kcal, {sug.protein} g</Btn>}
        <p className="text-[13px] text-mute">An estimate is not medical advice. Speak to a health professional before changing your diet if you have a condition or concerns.</p>
      </div>) },
  ];

  if (step < 0) return (
    <main className="relative mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
      <div aria-hidden className="ambient pointer-events-none absolute inset-x-0 top-0 h-[60vh]" />
      <div className="relative flex items-center gap-2.5"><Mark size={34} /><Word className="text-[20px]" /></div>
      <div className="relative flex flex-1 flex-col justify-center py-7"><Teaser /></div>
      <motion.div className="relative" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...soft, delay: 0.1 }}>
        <h1 className="text-[44px] big leading-[1.02]!">Replay your gym day.</h1>
        <p className="mt-3 text-[17px] leading-snug text-mute">Log lifts, food and weight. When your gym time moves, the meals around it move too.</p>
        <div className="mt-6 grid gap-2">
          <Btn size="lg" icon={Play} onClick={() => { openWorkspace('sample'); go('today', true); }}>Try the sample day</Btn>
          {hasOwn() ? <Btn size="lg" v="ghost" onClick={() => { openWorkspace('own'); go('today', true); }}>Open my diary</Btn> : <Btn size="lg" v="ghost" onClick={() => { setDir(1); setStep(0); }}>Start my own diary</Btn>}
        </div>
        <p className="mt-4 text-center text-[13px] text-mute">No account. Everything stays in this browser.</p>
      </motion.div>
    </main>
  );
  const s = steps[step];
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3"><IconBtn label="Back" icon={ArrowLeft} onClick={() => move(-1)} className="-ml-2.5" />
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Setup" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>{steps.map((x, i) => <span key={x.title} className="slash h-2 flex-1 overflow-hidden rounded-[2px] bg-raised"><motion.span className="block h-full bg-ring" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={spring} /></span>)}</div>
        <span className="tnum text-[13px] font-semibold text-mute">{step + 1} of {steps.length}</span></div>
      <div className="flex-1 overflow-x-clip pt-7">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={step} initial={{ x: dir * 70, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: dir * -70, opacity: 0 }} transition={spring}>
            <h1 className="text-[32px] big leading-[1.05]!">{s.title}</h1>{s.sub && <p className="mt-2.5 text-mute">{s.sub}</p>}<div className="mt-6">{s.el}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="sticky bottom-0 bg-bg pb-1 pt-4"><Btn size="lg" className="w-full" icon={step === steps.length - 1 ? undefined : ArrowRight} onClick={() => { setTried(true); if (s.ok === false) return; if (step === steps.length - 1) done(); else move(1); }}>{step === steps.length - 1 ? 'Open my diary' : 'Continue'}</Btn></div>
    </main>
  );
};
