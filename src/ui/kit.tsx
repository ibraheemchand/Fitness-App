import { Check, CircleDashed, Lock, Minus, Plus, SkipForward, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { num, parseNum } from '../core/units';
import { spring, useCount } from './motion';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

const BTN = {
  primary: 'bg-accent text-on-accent font-bold',
  soft: 'bg-raised text-ink font-semibold',
  ghost: 'text-ink font-semibold border border-line',
  quiet: 'text-mute font-semibold',
  danger: 'text-danger font-semibold border border-line',
};
type BtnProps = HTMLMotionProps<'button'> & { v?: keyof typeof BTN; size?: 'sm' | 'md' | 'lg'; icon?: LucideIcon; children?: ReactNode };
export const Btn = ({ v = 'primary', size = 'md', icon: I, className, children, ...p }: BtnProps) => (
  <motion.button
    type="button" whileTap={{ scale: 0.955 }} transition={spring}
    className={cx('inline-flex items-center justify-center gap-2 whitespace-nowrap select-none disabled:opacity-40',
      size === 'lg' ? 'min-h-14 px-6 rounded-[18px] text-[17px]' : size === 'sm' ? 'min-h-11 px-3.5 rounded-xl text-[14px]' : 'min-h-12 px-5 rounded-2xl', BTN[v], className)}
    {...p}
  >
    {I && <I size={size === 'sm' ? 16 : 19} strokeWidth={2.3} aria-hidden />}{children}
  </motion.button>
);

export const IconBtn = ({ label, icon: I, className, size = 20, ...p }: HTMLMotionProps<'button'> & { label: string; icon: LucideIcon; size?: number }) => (
  <motion.button type="button" aria-label={label} title={label} whileTap={{ scale: 0.88 }} transition={spring}
    className={cx('grid size-11 shrink-0 place-items-center rounded-full text-ink disabled:opacity-35', className)} {...p}>
    <I size={size} strokeWidth={2.1} aria-hidden />
  </motion.button>
);

export const Chip = ({ on, children, className, ...p }: HTMLMotionProps<'button'> & { on?: boolean; children: ReactNode }) => (
  <motion.button type="button" aria-pressed={on} whileTap={{ scale: 0.94 }} transition={spring}
    className={cx('min-h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors', on ? 'bg-accent text-on-accent' : 'bg-raised text-ink', className)} {...p}>
    {children}
  </motion.button>
);

export const Seg = <T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) => {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap rounded-2xl bg-raised p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}
          className={cx('relative min-h-11 flex-1 rounded-xl px-2 text-[14px] font-semibold', o.id === value ? 'text-ink' : 'text-mute')}>
          {o.id === value && <motion.span layoutId={`seg${id}`} transition={spring} className="absolute inset-0 rounded-xl border border-line bg-surface" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
};

export const Switch = ({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left">
    <span><span className="block font-semibold">{label}</span>{hint && <span className="block text-[13px] text-mute">{hint}</span>}</span>
    <span className={cx('flex h-7 w-12 shrink-0 items-center rounded-full border border-line p-0.5 transition-colors', on ? 'justify-end bg-accent' : 'justify-start bg-raised')}>
      <motion.span layout transition={spring} className={cx('grid size-6 place-items-center rounded-full', on ? 'bg-on-accent text-accent' : 'bg-mute')}>{on && <Check size={14} strokeWidth={3} />}</motion.span>
    </span>
  </button>
);

export const Field = ({ label, hint, error, children, className }: { label: string; hint?: string; error?: string | null; children: (id: string) => ReactNode; className?: string }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-semibold">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="mt-1 text-[13px] text-danger">{error}</p> : hint ? <p className="mt-1 text-[13px] text-mute">{hint}</p> : null}
    </div>
  );
};

/** Text field for numbers. Accepts "72,5" and "72.5", and reports `null` for blank or invalid text. */
export const NumField = ({ value, onChange, id, label, suffix, className, invalid, placeholder }: {
  value: string; onChange: (s: string) => void; id?: string; label?: string; suffix?: string; className?: string; invalid?: boolean; placeholder?: string;
}) => (
  <span className="relative block">
    <input id={id} aria-label={label} inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()} className={cx('field tnum', suffix && 'pr-12', className)} />
    {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-[14px] text-mute">{suffix}</span>}
  </span>
);

export const Stepper = ({ value, onChange, step, min = 0, max = 9999, label, unit, big, fmt }: {
  value: number | null; onChange: (v: number | null) => void; step: number; min?: number; max?: number; label: string; unit?: string; big?: boolean; fmt?: (n: number) => string;
}) => {
  const show = (n: number | null) => (n === null ? '' : fmt ? fmt(n) : String(Number(n.toFixed(2))));
  const [text, setText] = useState(show(value));
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (!edit) setText(show(value)); }, [value, edit]);
  const wrong = edit && text.trim() !== '' && parseNum(text) === null;
  const clamp = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(4))));
  const bump = (dir: 1 | -1) => onChange(clamp((value ?? 0) + dir * step));
  const B = big ? 'h-13 w-13 max-[379px]:w-10' : 'size-11';
  return (
    <div role="group" aria-label={label} className={cx('flex items-center justify-between rounded-[18px] bg-raised p-1', big && 'p-1.5 max-[379px]:p-1')}>
      <motion.button type="button" whileTap={{ scale: 0.86 }} aria-label={`Decrease ${label.toLowerCase()}`} disabled={(value ?? 0) <= min} onClick={() => bump(-1)} className={cx('grid shrink-0 place-items-center rounded-[14px] bg-surface disabled:opacity-35', B)}><Minus size={20} strokeWidth={2.6} /></motion.button>
      <span className="relative min-w-0 flex-1 text-center">
        <input inputMode="decimal" aria-label={label} value={edit ? text : show(value)} placeholder="–" autoComplete="off" aria-invalid={wrong || undefined}
          onFocus={(e) => { setText(show(value)); setEdit(true); const el = e.target; requestAnimationFrame(() => el.select()); }}
          onBlur={() => setEdit(false)}
          onChange={(e) => { setText(e.target.value); const n = parseNum(e.target.value); onChange(n === null ? null : clamp(n)); }}
          className={cx('tnum w-full bg-transparent text-center font-bold outline-none focus:underline focus:decoration-2 focus:underline-offset-4', wrong && 'text-danger', big ? 'text-[28px]! leading-8 tracking-tight max-[379px]:text-[20px]!' : 'text-[17px]!')} />
        {unit && <span className="block text-[12px] leading-3 text-mute">{unit}</span>}
      </span>
      <motion.button type="button" whileTap={{ scale: 0.86 }} aria-label={`Increase ${label.toLowerCase()}`} disabled={(value ?? 0) >= max} onClick={() => bump(1)} className={cx('grid shrink-0 place-items-center rounded-[14px] bg-surface disabled:opacity-35', B)}><Plus size={20} strokeWidth={2.6} /></motion.button>
    </div>
  );
};

export const Count = ({ v, dp = 0, className }: { v: number; dp?: number; className?: string }) => {
  const x = useCount(v);
  return <span className={cx('tnum', className)}><span aria-hidden>{num(x, dp)}</span><span className="sr-only">{num(v, dp)}</span></span>;
};

export const Card = ({ className, children, ...p }: HTMLMotionProps<'section'>) => (
  <motion.section className={cx('rounded-3xl border border-line bg-surface p-4 sm:p-5', className)} {...p}>{children}</motion.section>
);
export const Head = ({ children, right, sub }: { children: ReactNode; right?: ReactNode; sub?: ReactNode }) => (
  <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3">
    <div className="min-w-min flex-1"><h2 className="text-[18px] font-bold">{children}</h2>{sub && <p className="text-[13px] text-mute">{sub}</p>}</div>{right}
  </div>
);

/** Status always has a word, an icon and a shape. Colour only reinforces it. */
export const Status = ({ s }: { s: 'planned' | 'logged' | 'skipped' | 'locked' }) => {
  const m = {
    planned: { t: 'Planned', I: CircleDashed, c: 'border border-dashed border-current text-accent-ink' },
    logged: { t: 'Logged', I: Check, c: 'bg-accent text-on-accent' },
    skipped: { t: 'Skipped', I: SkipForward, c: 'bg-raised text-mute' },
    locked: { t: 'Logged, stays put', I: Lock, c: 'bg-raised text-ink' },
  }[s];
  return <span className={cx('inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-bold', m.c)}><m.I size={12} strokeWidth={2.8} aria-hidden />{m.t}</span>;
};

export const Empty = ({ icon: I, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) => (
  <div className="hatch flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-8 text-center">
    <I size={26} className="mb-3 text-accent-ink" aria-hidden />
    <h3 className="text-[17px] font-bold">{title}</h3>
    <p className="mt-1 max-w-[34ch] text-[14px] text-mute">{text}</p>
    {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
  </div>
);

export const Meter = ({ v, max, color, h = 6 }: { v: number; max: number | null; color: string; h?: number }) => (
  <div className="overflow-hidden rounded-full" style={{ height: h, background: `color-mix(in oklab, ${color} 22%, transparent)` }}>
    <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${max ? Math.min(100, (v / max) * 100) : v ? 100 : 0}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
  </div>
);

export const TickMark = ({ on }: { on: boolean }) => (
  <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border-2 transition-colors', on ? 'border-accent bg-accent text-on-accent' : 'border-mute')}>
    <AnimatePresence>
      {on && (
        <motion.svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" exit={{ opacity: 0 }}>
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28 }} />
        </motion.svg>
      )}
    </AnimatePresence>
  </span>
);

/** Bottom action area. Portalled so page transitions (transforms) never drag it around. */
export const Dock = ({ children, className }: { children: ReactNode; className?: string }) =>
  createPortal(<div className={cx('fixed inset-x-0 bottom-0 z-30', className)}>{children}</div>, document.body);
