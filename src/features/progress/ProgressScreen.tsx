import { ArrowRight, Dumbbell, Pencil, RotateCcw, Trophy } from 'lucide-react';
import { go } from '../../app/nav';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { ISODate } from '../../contracts/types';
import { allPRs, compareLift, completeAverages, dayTotals, e1rm, entriesOn, finishedSessions, firstWorking, sessionsOn, volume, weighInOn, weightAvg } from '../../core/calc';
import { addDays, dateMed, dateShort, dayShort, rangeEnding, relDay, startOfWeek } from '../../core/dates';
import { exerciseName, weeklySummary } from '../../core/insights';
import { setDate, useStore } from '../../core/store';
import { body, num, portion, toUnit } from '../../core/units';
import { DateBar } from '../../ui/bits';
import { Chart, ChartCard, Legend, type Pt } from '../../ui/charts';
import { Btn, Card, cx, Empty, Head, Seg } from '../../ui/kit';
import { openEntry } from '../food/sheets';
import { openReplay } from '../replay/open';
import { compareText, openSession, setText } from '../train/sheets';
import { openWeight } from './weight';

export const DayDetail = ({ date }: { date: ISODate }) => {
  const { diary, today } = useStore();
  const u = diary.settings.units;
  const es = entriesOn(diary, date), ss = sessionsOn(diary, date), w = weighInOn(diary, date), t = dayTotals(diary, date);
  return (
    <Card>
      <Head sub={diary.completeDays.includes(date) ? 'Food day marked complete' : 'Food day not marked complete'}>{relDay(date, today) === dateMed(date) ? dateMed(date) : `${relDay(date, today)}, ${dateMed(date)}`}</Head>
      {!diary.settings.hideWeight && <div className="flex min-h-13 items-center justify-between border-t border-line"><span className="font-semibold">Weight</span><Btn v="quiet" size="sm" className="tnum -mr-3" icon={Pencil} onClick={() => openWeight(date)}>{w ? <b className="text-ink">{body(w.kg, u)} {u}</b> : 'Add'}</Btn></div>}
      {ss.map((s) => (
        <div key={s.id} className="border-t border-line py-3">
          <button type="button" onClick={() => openSession(s)} className="flex min-h-11 w-full items-center justify-between text-left"><b>{s.name}</b><span className="tnum text-[14px] text-mute">{s.time} · {num(toUnit(volume(s), u))} {u}</span></button>
          {s.exercises.map((x) => { const f = firstWorking(x); const c = compareText(compareLift(diary, s, x), u); return <p key={x.id} className="flex flex-wrap justify-between gap-x-3 py-0.5 text-[14px]"><span className="text-mute">{exerciseName(diary, x.exerciseId)}</span><span className="tnum">{f ? setText(f, u) : 'Skipped'}{c.up && <b className="text-accent-ink"> · {c.text}</b>}</span></p>; })}
          <Btn size="sm" v="soft" icon={RotateCcw} className="mt-2" onClick={() => openReplay(s, today)}>Replay this day</Btn>
        </div>
      ))}
      {!ss.length && <p className="border-t border-line py-3.5 text-[14px] text-mute">No workout finished this day.</p>}
      <div className="border-t border-line pt-3"><div className="flex justify-between"><b>Food</b><span className="tnum font-bold">{num(t.kcal)} kcal · {num(t.protein)} g protein</span></div>
        {es.map((e) => <button key={e.id} type="button" onClick={() => openEntry(e.id)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-[14px]"><span className="min-w-0 truncate"><span className="tnum mr-2 text-mute">{e.time}</span>{e.qty !== 1 && `${portion(e.qty)} × `}{e.snap.name}</span><span className="tnum shrink-0 text-mute">{num(e.snap.kcal * e.qty)}</span></button>)}
        {!es.length && <p className="py-2 text-[14px] text-mute">Nothing logged.</p>}</div>
    </Card>
  );
};

type Range = 'day' | '7' | '30';
type Metric = 'e1rm' | 'load' | 'reps';

export const ProgressScreen = () => {
  const { diary, today, date } = useStore();
  const u = diary.settings.units;
  const [range, setRange] = useState<Range>('7');
  const n = range === '30' ? 30 : 7;
  const days = useMemo(() => rangeEnding(today, n), [today, n]);
  const sel = days.includes(date) ? date : null;
  const sessions = useMemo(() => finishedSessions(diary), [diary]);
  const totals = useMemo(() => days.map((d) => dayTotals(diary, d)), [days, diary]);
  const lab = (d: string) => (n === 7 ? dayShort(d) : dateShort(d));
  const wPts: Pt[] = days.map((d) => { const w = weighInOn(diary, d); const a = weightAvg(diary, d); return { key: d, label: lab(d), v: w ? toUnit(w.kg, u) : null, w: a.avg === null ? null : toUnit(a.avg, u), note: `${a.count} of 7 days measured` }; });
  const avg = weightAvg(diary, today), comp = completeAverages(diary, today, n);
  const lifts = useMemo(() => { const c = new Map<string, number>(); for (const s of sessions) for (const x of s.exercises) if (firstWorking(x)?.reps) c.set(x.exerciseId, (c.get(x.exerciseId) ?? 0) + 1); return [...c.keys()]; }, [sessions]);
  const [lift, setLift] = useState('bench');
  const ex = lifts.includes(lift) ? lift : lifts[0];
  const [metric, setMetric] = useState<Metric>('e1rm');
  const hist = sessions.flatMap((s) => { const x = s.exercises.find((y) => y.exerciseId === ex); const f = x && firstWorking(x); return x && f && f.reps ? [{ s, x, f }] : []; });
  const noLoad = hist.length > 0 && hist.every(({ f }) => !f.kg); // bodyweight only: a load or 1RM line would sit at zero
  const shown = noLoad ? 'reps' : metric;
  const val = (f: { kg: number | null; reps: number | null }) => { if (shown === 'reps') return f.reps; if (shown === 'load') return toUnit(f.kg ?? 0, u); const e = e1rm(f.kg ?? 0, f.reps!); return e === null ? null : toUnit(e, u); };
  const sPts: Pt[] = hist.map(({ s, f }) => ({ key: s.id, label: dateShort(s.date), v: val(f), note: setText(f, u) }));
  const inRange = sessions.filter((s) => s.date >= days[0] && s.date <= today);
  const vPts: Pt[] = days.map((d) => { const v = sessionsOn(diary, d).reduce((a, s) => a + volume(s), 0); return { key: d, label: lab(d), v: v ? Math.round(toUnit(v, u)) : null, note: sessionsOn(diary, d).map((s) => s.name).join(', ') || undefined }; });
  const prs = useMemo(() => allPRs(diary).reverse(), [diary]);
  const summary = weeklySummary(diary, today);
  const cal = Array.from({ length: 35 }, (_, i) => addDays(startOfWeek(today), i - 28));
  const pick = (d: string) => setDate(d);
  const lastLift = hist.at(-1);
  const empty = !diary.entries.length && !sessions.length && !diary.weighIns.length;

  return (
    <div className="grid gap-5">
      <h1 className="text-[34px] big">Progress</h1>
      <Seg label="Range" value={range} onChange={(r) => { setRange(r); if (r === 'day' && date > today) setDate(today); }} options={[{ id: 'day', label: 'Day' }, { id: '7', label: '7 days' }, { id: '30', label: '30 days' }]} />
      {range === 'day' ? <><DateBar /><DayDetail date={date} /></> : empty ? (
        <Empty icon={Dumbbell} title="Charts start with your first entry" text={`Log a meal${diary.settings.hideWeight ? ' or a set' : ', a set or a weigh-in'} and it will show up here straight away.`}>{diary.settings.hideWeight ? <Btn onClick={() => go('food')}>Log food</Btn> : <Btn onClick={() => openWeight(today)}>Log weight</Btn>}</Empty>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          {n === 7 && summary.length > 0 && (
            <Card className="lg:col-span-2"><Head sub="Written from your diary by simple rules, not an AI model">Your last 7 days</Head>
              <ul className="grid gap-2 text-[16px] leading-snug sm:grid-cols-2">{summary.map((t, i) => <motion.li key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="flex gap-2.5"><span className="slash mt-1 h-3.5 w-1 shrink-0 rounded-[1px] bg-ring" aria-hidden />{t}</motion.li>)}</ul>
              <p className="mt-3 text-[13px] text-mute">These sit side by side for context. They don’t show that one caused another.</p></Card>
          )}
          {!diary.settings.hideWeight && (
            <ChartCard title="Body weight" value={avg.avg === null ? 'No readings' : <span className="tnum">{body(avg.avg, u)} {u}</span>} sub={avg.count ? `7-day average from ${avg.count} ${avg.count === 1 ? 'reading' : 'readings'}` : 'Log a weight to start the trend'} cols={['Day', `Weight, ${u}`, '7-day average']} rows={wPts.map((p) => [dateMed(p.key), p.v === null ? 'Not measured' : p.v.toFixed(1), p.w == null ? '–' : p.w.toFixed(1)])}
              legend={avg.count ? <Legend items={[{ label: '7-day average', color: 'var(--ring)' }, { label: 'Weigh-in', color: 'var(--mute)', dot: true }]} /> : undefined}>
              {wPts.some((p) => p.v !== null) ? <Chart data={wPts} kind="line" name="Weight" wName="7-day average" fmt={(v) => `${v.toFixed(1)} ${u}`} selected={sel} onSelect={pick} /> : <Btn v="soft" onClick={() => openWeight(today)}>Log weight</Btn>}
              {wPts.some((p) => p.v !== null) && <Btn v="quiet" size="sm" className="mt-1 px-0!" onClick={() => openWeight(sel ?? today)}>{weighInOn(diary, sel ?? today) ? 'Edit' : 'Add'} weight for {relDay(sel ?? today, today).toLowerCase()}</Btn>}
            </ChartCard>
          )}
          <ChartCard title="Calories" value={<span className="tnum">{comp.kcal === null ? 'No complete days' : num(comp.kcal)}</span>} sub={comp.days ? `Daily average, ${comp.days} complete ${comp.days === 1 ? 'day' : 'days'}` : 'Mark a food day complete to see averages'} cols={['Day', 'kcal']} rows={days.map((d, i) => [dateMed(d), totals[i].count ? num(totals[i].kcal) : 'No food'])}>
            <Chart data={days.map((d, i) => ({ key: d, label: lab(d), v: totals[i].count ? Math.round(totals[i].kcal) : null, note: diary.completeDays.includes(d) ? 'Complete' : 'Not marked complete' }))} kind="bar" name="Calories" fmt={(v) => `${num(v)} kcal`} selected={sel} onSelect={pick} target={diary.profile.kcalTarget ? { v: diary.profile.kcalTarget, label: `Target ${num(diary.profile.kcalTarget)}` } : null} />
          </ChartCard>
          <ChartCard title="Protein" value={<span className="tnum">{comp.protein === null ? 'No complete days' : `${num(comp.protein)} g`}</span>} sub={comp.days ? `Daily average, ${comp.days} complete ${comp.days === 1 ? 'day' : 'days'}` : 'Mark a food day complete to see averages'} cols={['Day', 'Protein, g']} rows={days.map((d, i) => [dateMed(d), totals[i].count ? num(totals[i].protein) : 'No food'])}>
            <Chart data={days.map((d, i) => ({ key: d, label: lab(d), v: totals[i].count ? Math.round(totals[i].protein) : null }))} kind="bar" color="var(--protein)" name="Protein" fmt={(v) => `${num(v)} g`} selected={sel} onSelect={pick} target={diary.profile.proteinTarget ? { v: diary.profile.proteinTarget, label: `Target ${num(diary.profile.proteinTarget)} g` } : null} />
          </ChartCard>
          <ChartCard title="Training volume" value={<span className="tnum">{num(toUnit(inRange.reduce((a, s) => a + volume(s), 0), u))} {u}</span>} sub={`${inRange.length} ${inRange.length === 1 ? 'workout' : 'workouts'}, working sets only`} cols={['Day', `Volume, ${u}`]} rows={vPts.filter((p) => p.v).map((p) => [dateMed(p.key), num(p.v!)])}>
            <Chart data={vPts} kind="bar" name="Volume" fmt={(v) => `${num(v)} ${u}`} selected={sel} onSelect={pick} />
          </ChartCard>
          {sel && <div className="lg:col-span-2"><DayDetail date={sel} /></div>}
          {ex && lastLift ? (
            <ChartCard className="lg:col-span-2" title="Strength" value={<span className="tnum">{exerciseName(diary, ex)}</span>} sub={<>First working set, all sessions. Latest: <b className="tnum text-ink">{setText(lastLift.f, u)}</b></>} cols={['Date', 'Set', 'Compared with previous']} rows={[...hist].reverse().map(({ s, x, f }) => [dateMed(s.date), setText(f, u), compareText(compareLift(diary, s, x), u).text])}
              control={<div className="mb-4 grid gap-2 sm:grid-cols-2"><select aria-label="Exercise" value={ex} onChange={(e) => setLift(e.target.value)} className="field font-semibold">{lifts.map((l) => <option key={l} value={l}>{exerciseName(diary, l)}</option>)}</select>{!noLoad && <Seg label="Measure" value={metric} onChange={setMetric} options={[{ id: 'e1rm', label: 'Est. 1RM' }, { id: 'load', label: 'Load' }, { id: 'reps', label: 'Reps' }]} />}</div>}>
              <Chart data={sPts} kind="line" name={shown === 'reps' ? 'Reps' : shown === 'load' ? 'Load' : 'Estimated 1RM'} fmt={(v) => (shown === 'reps' ? `${v} reps` : `${Number(v.toFixed(1))} ${u}`)} height={196} />
              {(() => { const c = compareText(compareLift(diary, lastLift.s, lastLift.x), u); return <p className={cx('mt-2 text-[14px]', c.up ? 'font-bold text-accent-ink' : 'text-mute')}>{relDay(lastLift.s.date, today)}: {c.text}</p>; })()}
              {shown === 'e1rm' && <p className="mt-1 text-[13px] text-mute">Epley estimate. Sets above 12 reps are left out because the estimate gets unreliable.</p>}
            </ChartCard>
          ) : null}
          <Card><Head sub="Last five weeks. Filled days have a finished workout">Consistency</Head>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] text-mute">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
              {cal.map((d, i) => { const s = sessionsOn(diary, d); return <motion.button key={d} type="button" disabled={d > today} aria-label={`${dateMed(d)}: ${s.length ? s.map((x) => x.name).join(', ') : 'no workout'}`} aria-pressed={d === date} onClick={() => { setDate(d); setRange('day'); }} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.012 }} className={cx('grid h-11 place-items-center rounded-xl text-[13px] font-bold tnum', s.length ? 'bg-accent text-on-accent' : 'bg-raised text-mute', d > today && 'opacity-30', d === today && 'ring-2 ring-ink')}>{Number(d.slice(8))}</motion.button>; })}</div></Card>
          <Card><Head sub="First entries are baselines, not records">Personal records</Head>
            {prs.length ? prs.slice(0, 6).map((p) => { const s = diary.sessions.find((x) => x.id === p.sessionId)!; return <button key={p.sessionId + p.exerciseId} type="button" onClick={() => openSession(s)} className="flex min-h-14 w-full items-center gap-3 border-t border-line text-left"><Trophy size={18} className="shrink-0 text-accent-ink" aria-hidden /><span className="flex-1"><b className="block leading-tight">{exerciseName(diary, p.exerciseId)}</b><span className="text-[13px] text-mute">{p.kind === 'load' ? 'Heaviest set' : 'Most reps at this load'} · {relDay(p.date, today)}</span></span><b className="tnum">{setText({ kg: p.kg, reps: p.reps, minutes: null }, u)}</b><ArrowRight size={15} className="text-mute" aria-hidden /></button>; }) : <p className="border-t border-line pt-3 text-[14px] text-mute">Repeat a lift and beat it to see a record here.</p>}</Card>
        </div>
      )}
    </div>
  );
};
