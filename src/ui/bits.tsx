import { ChevronLeft, ChevronRight, Trash2, Undo2 } from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { addDays, dayNum, dayShort, dateMed, isDate, relDay, startOfWeek } from '../core/dates';
import { activeSession, dayTotals, sessionsOn } from '../core/calc';
import { dismissToast, setDate, useStore } from '../core/store';
import { cx, IconBtn } from './kit';
import { spring, useStill } from './motion';
import { useSheetOpen } from './Sheet';

export const ToastHost = ({ at }: { at: 'tabs' | 'dock' | 'workout' }) => {
  const t = useStore((s) => s.toast);
  const running = useStore((s) => Boolean(activeSession(s.diary)));
  const sheet = useSheetOpen(); // stay clear of the sheet's own buttons
  useEffect(() => { if (!t) return; const h = setTimeout(() => dismissToast(t.id), t.undo ? 7000 : 3000); return () => clearTimeout(h); }, [t]);
  return (
    <div role="status" aria-live="polite" className={cx('pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4 lg:left-[232px]', sheet ? 'top-[max(4px,env(safe-area-inset-top))] lg:left-0!' : at === 'workout' ? 'bottom-[calc(262px+env(safe-area-inset-bottom))]' : at === 'dock' ? 'bottom-[calc(98px+env(safe-area-inset-bottom))]' : running ? 'bottom-[calc(162px+env(safe-area-inset-bottom))] lg:bottom-6' : 'bottom-[calc(92px+env(safe-area-inset-bottom))] lg:bottom-6')}>
      <AnimatePresence mode="popLayout">
        {t && (
          <motion.div key={t.id} initial={{ y: 30, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.1 } }} transition={spring}
            className="pointer-events-auto flex min-h-13 max-w-md items-center gap-3 rounded-2xl bg-ink py-1.5 pl-4 pr-2 font-semibold text-bg shadow-(--shadow)">
            <span className="py-1.5 pr-2 text-[14px]">{t.text}</span>
            {t.undo && <button type="button" onClick={t.undo} className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-extrabold underline underline-offset-4"><Undo2 size={16} strokeWidth={2.6} aria-hidden />Undo</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** Outer arc = calories, inner arc = protein. */
export const Rings = ({ kcal, kcalMax, protein, proteinMax, size = 216, children }: { kcal: number; kcalMax: number | null; protein: number; proteinMax: number | null; size?: number; children: ReactNode }) => {
  const arc = (r: number, v: number, w: number, color: string) => (
    <>
      <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeOpacity={0.15} strokeWidth={w} />
      <motion.circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" transform="rotate(-90 100 100)"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: Math.min(1, v), opacity: v > 0 ? 1 : 0 }} transition={{ type: 'spring', stiffness: 60, damping: 17 }} />
    </>
  );
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden>
        {arc(90, kcalMax ? kcal / kcalMax : 0, 13, 'var(--ring)')}
        {arc(73, proteinMax ? protein / proteinMax : 0, 7, 'var(--protein)')}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
};

/** Drag left to reveal an action, or keep dragging to run it. Every action also has a tap route. */
export const SwipeRow = ({ children, onDelete, label }: { children: ReactNode; onDelete: () => void; label: string }) => {
  const x = useMotionValue(0);
  const op = useTransform(x, [-70, -20], [1, 0]);
  const moved = useRef(false);
  return (
    <div className="relative overflow-hidden rounded-2xl">
      <motion.div style={{ opacity: op }} aria-hidden className="absolute inset-0 flex items-center justify-end gap-2 bg-danger pr-5 font-bold text-bg"><Trash2 size={18} />Delete</motion.div>
      <motion.div
        drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0.75, right: 0 }} style={{ x, touchAction: 'pan-y' }} aria-label={label}
        onDragStart={() => { moved.current = true; }}
        onDragEnd={(_, i) => { if (i.offset.x < -130) onDelete(); else animate(x, 0, spring); setTimeout(() => { moved.current = false; }, 60); }}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); } }}
        className="relative bg-surface"
      >{children}</motion.div>
    </div>
  );
};

/** Week strip: swipe or use the arrows to change week. */
export const DateBar = () => {
  const { diary, date, today } = useStore();
  const still = useStill();
  const week = startOfWeek(date);
  const [dir, setDir] = useState(0);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const jump = (n: number) => { setDir(n); setDate(addDays(date, n * 7)); };
  const target = diary.profile.kcalTarget;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <IconBtn label="Previous week" icon={ChevronLeft} onClick={() => jump(-1)} className="-ml-2.5 text-mute" />
        <div className="flex items-center gap-2">
          <label className="relative flex min-h-11 items-center rounded-xl px-2 font-bold has-focus-visible:outline-2 has-focus-visible:outline-accent-ink">
            {relDay(date, today)}{Math.abs(new Date(date).getTime() - new Date(today).getTime()) < 2 * 864e5 && <span className="ml-1.5 font-medium text-mute">{dateMed(date)}</span>}
            <input type="date" aria-label="Choose date" value={date} onChange={(e) => { if (isDate(e.target.value)) setDate(e.target.value); }} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* not supported */ } }} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
          {date !== today && <button type="button" onClick={() => setDate(today)} className="min-h-11 px-1 text-[14px] font-bold text-accent-ink underline underline-offset-4">Go to today</button>}
        </div>
        <IconBtn label="Next week" icon={ChevronRight} onClick={() => jump(1)} className="-mr-2.5 text-mute" />
      </div>
      <div className="overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={week} custom={dir} initial={still ? false : { x: dir * 180, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: dir * -180, opacity: 0 }} transition={spring}
            drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={0.35} style={{ touchAction: 'pan-y' }}
            onDragEnd={(_, i) => { if (i.offset.x < -50) jump(1); else if (i.offset.x > 50) jump(-1); }} className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const on = d === date;
              const t = dayTotals(diary, d).kcal;
              const trained = sessionsOn(diary, d).length > 0;
              return (
                <button key={d} type="button" aria-pressed={on} aria-label={`${dateMed(d)}${trained ? ', workout logged' : ''}${t ? ', food logged' : ''}`} onClick={() => setDate(d)} className="relative flex h-16 flex-col items-center justify-center rounded-2xl">
                  {on && <motion.span layoutId="day" transition={spring} className="absolute inset-0 rounded-2xl bg-raised ring-1 ring-line" />}
                  <span className={cx('relative text-[12px] font-semibold', on ? 'text-ink' : 'text-mute')}>{dayShort(d)}</span>
                  <span className={cx('relative text-[17px] font-bold tnum', d === today && 'text-accent-ink')}>{dayNum(d)}</span>
                  <span className="relative mt-1 flex h-1.5 items-center gap-1" aria-hidden>
                    <span className="h-1 w-4 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-ring" style={{ width: `${Math.min(100, target ? (t / target) * 100 : t ? 100 : 0)}%` }} /></span>
                    {trained && <span className="slash h-1.5 w-1 bg-ink" />}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

/** Celebration in the logo's own shape. Purely decorative and never blocks input. */
export const Burst = ({ n = 34 }: { n?: number }) => {
  const still = useStill();
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: (Math.random() - 0.5) * 420, y: -120 - Math.random() * 260, r: (Math.random() - 0.5) * 300, s: 0.6 + Math.random() * 0.9, d: Math.random() * 0.12, c: ['var(--ring)', 'var(--ink)', 'var(--protein)'][i % 3] })), [n]);
  if (still) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 z-10">
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute h-4 w-2 rounded-[2px]" style={{ background: b.c, skewX: -18 }} initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
          animate={{ x: [0, b.x * 0.8, b.x], y: [0, b.y, b.y + 420], scale: b.s, rotate: b.r, opacity: [1, 1, 0] }} transition={{ duration: 1.9, delay: b.d, times: [0, 0.35, 1], ease: ['easeOut', 'easeIn'] }} />
      ))}
    </div>
  );
};
