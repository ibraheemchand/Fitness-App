import { Dumbbell, GripVertical, Lock, Utensils } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { FoodEntry, Plan } from '../../contracts/types';
import { dateShort, fromMin, minutesBetween, toMin } from '../../core/dates';
import { addDays } from '../../core/dates';
import { num } from '../../core/units';
import { cx } from '../../ui/kit';
import { spring, tow } from '../../ui/motion';

const SNAP = 15;
interface Win { lo: number; hi: number }
interface Item { id: string; kind: 'workout' | 'meal' | 'locked' | 'skipped'; m: number; h: number; name: string; sub: string; was?: number }

/**
 * The signature interaction. Minutes are measured from midnight on the plan's date, so a meal that
 * lands before midnight is simply negative. Rail dots always sit at the true time; cards are nudged
 * apart only when they would overlap.
 */
export const Timeline = ({ plan, locked, onTime }: { plan: Plan; locked: FoodEntry[]; onTime: (min: number) => void }) => {
  const w = toMin(plan.time);
  const src = toMin(plan.sourceTime);
  const [frozen, setFrozen] = useState<Win | null>(null);
  const drag = useRef<{ y: number; m: number; ppm: number } | null>(null);
  const rel = (date: string, time: string) => minutesBetween(plan.date, '00:00', date, time);

  const items: Item[] = [
    { id: 'workout', kind: 'workout', m: w, h: 66, name: plan.name, sub: `${plan.exercises.length} exercises`, was: src },
    ...plan.meals.map((x): Item => x.status === 'logged' && x.loggedAt
      ? { id: x.id, kind: 'locked', m: rel(x.loggedAt.date, x.loggedAt.time), h: 44, name: x.snap.name, sub: `${num(x.snap.kcal * x.qty)} kcal` }
      : { id: x.id, kind: x.status === 'skipped' ? 'skipped' : 'meal', m: w + x.offsetMin, h: 54, name: x.snap.name, sub: `${num(x.snap.kcal * x.qty)} kcal · ${num(x.snap.protein * x.qty)} g`, was: src + x.offsetMin }),
  ];
  const span = [w, src, ...items.flatMap((i) => (i.was === undefined ? [i.m] : [i.m, i.was]))];
  const fit: Win = { lo: Math.floor((Math.min(...span) - 60) / 60) * 60, hi: Math.ceil((Math.max(...span) + 75) / 60) * 60 };
  if (fit.hi - fit.lo < 420) fit.hi = fit.lo + 420;
  const win = frozen ?? fit;
  const H = 430;
  const ppm = H / (win.hi - win.lo);
  const y = (m: number) => (m - win.lo) * ppm;

  for (const e of locked) {
    const m = toMin(e.time);
    if (m >= win.lo && m <= win.hi) items.push({ id: e.id, kind: 'locked', m, h: 44, name: e.snap.name, sub: `${num(e.snap.kcal * e.qty)} kcal` });
  }
  const earlier = locked.filter((e) => toMin(e.time) < win.lo);

  // Keep the workout on its true position and push neighbours outward from it.
  const pos = new Map<string, number>([['workout', y(w) - 33]]);
  let edge = y(w) - 33;
  for (const i of items.filter((x) => x.kind !== 'workout' && x.m <= w).sort((a, b) => b.m - a.m)) { const t = Math.min(y(i.m) - i.h / 2, edge - i.h - 6); pos.set(i.id, t); edge = t; }
  edge = y(w) + 33;
  for (const i of items.filter((x) => x.kind !== 'workout' && x.m > w).sort((a, b) => a.m - b.m)) { const t = Math.max(y(i.m) - i.h / 2, edge + 6); pos.set(i.id, t); edge = t + i.h; }
  const pad = Math.max(8, 8 - Math.min(...pos.values()));
  const height = pad + Math.max(H, ...items.map((i) => pos.get(i.id)! + i.h)) + 8;

  const down = (e: PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Hold the scale still while dragging so the block stays under the finger, with room to move.
    const room: Win = { lo: win.lo, hi: win.hi };
    drag.current = { y: e.clientY, m: w, ppm };
    setFrozen(room);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const m = Math.round((d.m + (e.clientY - d.y) / d.ppm) / SNAP) * SNAP;
    const c = Math.min(1425, Math.max(0, m));
    if (c !== w) onTime(c);
  };
  const up = () => { drag.current = null; setFrozen(null); };
  const key = (e: KeyboardEvent) => {
    const by = ({ ArrowDown: SNAP, ArrowRight: SNAP, ArrowUp: -SNAP, ArrowLeft: -SNAP, PageDown: 60, PageUp: -60 } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault();
    onTime(Math.min(1425, Math.max(0, w + by)));
  };
  const step = win.hi - win.lo > 900 ? 120 : 60;
  const from = Math.ceil(win.lo / step) * step; // whole steps, so midnight always gets its line
  const hours = Array.from({ length: Math.floor((win.hi - from) / step) + 1 }, (_, i) => from + i * step);
  const pend = items.filter((i) => i.kind === 'workout' || i.kind === 'meal').map((i) => y(i.m));
  const moved = w !== src;

  return (
    <div>
      {earlier.length > 0 && <p className="mb-1 flex items-center gap-2 text-[13px] text-mute"><Lock size={13} aria-hidden />Earlier: {earlier.length} logged, {num(earlier.reduce((a, e) => a + e.snap.kcal * e.qty, 0))} kcal. These stay put.</p>}
      <motion.div className="relative select-none" animate={{ height }} initial={false} transition={spring}>
        {hours.map((h) => (
          <motion.div key={h} className="absolute inset-x-0 top-0 flex items-center" initial={{ opacity: 0, y: pad + y(h) - 8 }} animate={{ opacity: 1, y: pad + y(h) - 8 }} transition={spring}>
            <span className="tnum relative w-10 text-right text-[11px] font-semibold leading-4 text-mute">{fromMin(h)}{(h === 0 || h === 1440) && <span className="absolute right-0 top-3.5 whitespace-nowrap text-[10px] font-bold leading-4 text-ink">{dateShort(h ? addDays(plan.date, 1) : plan.date)}</span>}</span><span className="ml-6 h-px flex-1 bg-line" />
          </motion.div>
        ))}
        <span className="absolute bottom-0 left-[51px] top-0 w-0.5 rounded bg-line" />

        {/* Where things were last time */}
        <AnimatePresence>
          {moved && items.filter((i) => i.was !== undefined && i.kind !== 'skipped').map((i) => { const covered = items.some((c) => Math.abs(pos.get(c.id)! + c.h / 2 - y(i.was!)) < c.h / 2 + 9); return (
            <motion.div key={`g${i.id}`} className="absolute left-[45px] right-0 top-0 flex h-4 items-center" initial={{ opacity: 0, y: pad + y(i.was!) - 8 }} animate={{ opacity: 1, y: pad + y(i.was!) - 8 }} exit={{ opacity: 0 }} transition={spring}>
              <span className="size-3.5 rounded-full border-2 border-dashed border-mute bg-surface" /><span className="ml-1.5 flex-1 border-t border-dashed border-mute opacity-60" /><span className="tnum ml-2 text-[11px] font-semibold text-mute">{covered ? '' : `was ${fromMin(i.was!)}`}</span>
            </motion.div>
          ); })}
        </AnimatePresence>

        {/* The tow line between training and its linked meals */}
        {pend.length > 1 && <motion.span aria-hidden className="absolute left-[50px] top-0 w-1 rounded-full bg-ring" initial={false} animate={{ y: pad + Math.min(...pend), height: Math.max(...pend) - Math.min(...pend) }} transition={tow} />}

        {items.map((i) => {
          const top = pad + pos.get(i.id)!;
          const W = i.kind === 'workout';
          const t = W || i.kind === 'meal' ? (W ? spring : tow) : spring;
          const shifted = i.was !== undefined && i.was !== i.m && i.kind !== 'skipped';
          return (
            <div key={i.id}>
              <motion.span aria-hidden className={cx('absolute left-[45px] top-0 grid size-3.5 place-items-center rounded-full border-[3px]', W ? 'border-ring bg-ring' : i.kind === 'meal' ? 'border-ring bg-surface' : 'border-mute bg-mute')} initial={false} animate={{ y: pad + y(i.m) - 7 }} transition={t} />
              <motion.div initial={false} animate={{ y: top }} transition={t}
                {...(W ? { role: 'slider', tabIndex: 0, 'aria-label': `${plan.name} start time. Drag, or use arrow keys`, 'aria-orientation': 'vertical' as const, 'aria-valuemin': 0, 'aria-valuemax': 1425, 'aria-valuenow': w, 'aria-valuetext': plan.time, onKeyDown: key, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } : { 'data-meal': i.name })}
                className={cx('absolute left-[70px] right-0 top-0 flex items-center gap-2.5 overflow-hidden px-3',
                  W ? 'cursor-grab touch-none rounded-[20px] bg-accent text-on-accent shadow-(--shadow) active:cursor-grabbing' : i.kind === 'meal' ? 'rounded-2xl border border-dashed border-ring bg-surface' : 'rounded-2xl border border-line bg-raised',
                  i.kind === 'skipped' && 'line-through', W && frozen && 'z-10 ring-4 ring-soft')}
                style={{ height: i.h }}>
                {W ? <Dumbbell size={20} strokeWidth={2.4} className="shrink-0 max-[379px]:hidden" aria-hidden /> : i.kind === 'locked' ? <Lock size={15} className="text-mute" aria-hidden /> : <Utensils size={17} className="shrink-0 text-accent-ink max-[379px]:hidden" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.p key={i.name} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -60, opacity: 0 }} transition={spring} className={cx('truncate font-bold leading-tight', W ? 'text-[17px]' : 'text-[14px]')}>{i.name}</motion.p>
                  </AnimatePresence>
                  <p className={cx('truncate text-[12px] leading-tight', W ? 'opacity-80' : 'text-mute')}>{i.kind === 'locked' ? `Logged · ${i.sub}` : i.kind === 'skipped' ? 'Skipped' : i.kind === 'meal' ? `Planned · ${i.sub}` : i.sub}</p>
                </div>
                <span className="tnum shrink-0 text-right leading-tight">{shifted && <span className={cx('block text-[11px] line-through', W ? 'opacity-70' : 'text-mute')}>{fromMin(i.was!)}</span>}<b className={W ? 'text-[20px] tracking-tight' : 'text-[15px]'}>{fromMin(i.m)}</b></span>
                {W && <GripVertical size={18} className="-mr-1 shrink-0 opacity-60 max-[379px]:hidden" aria-hidden />}
              </motion.div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
};
