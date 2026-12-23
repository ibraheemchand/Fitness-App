import { Heart, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { Food, FoodSnapshot, Slot } from '../../contracts/types';
import type { Totals } from '../../core/calc';
import { isTime } from '../../core/dates';
import { dietCheck, exclusions } from '../../core/match';
import { act, useStore } from '../../core/store';
import { toggleFavourite } from '../../core/actions';
import { num, portion, signed } from '../../core/units';
import { Btn, Chip, Count, cx, Field, IconBtn, Meter, Stepper } from '../../ui/kit';

export const SLOTS: { id: Slot; label: string; time: string }[] = [
  { id: 'breakfast', label: 'Breakfast', time: '08:00' }, { id: 'lunch', label: 'Lunch', time: '13:00' },
  { id: 'dinner', label: 'Dinner', time: '20:00' }, { id: 'snacks', label: 'Snacks', time: '16:30' },
];

export const macroLine = (s: { kcal: number; protein: number }, q = 1) => `${num(s.kcal * q)} kcal · ${num(s.protein * q)} g protein`;

export const Macros = ({ t, targets }: { t: Totals; targets?: { protein: number | null } }) => (
  <div className="grid w-full gap-3.5">
    {([['Protein', t.protein, 'var(--protein)', targets?.protein ?? null, 0], ['Carbs', t.carbs, 'var(--carbs)', null, t.unknownCarbs], ['Fat', t.fat, 'var(--fat)', null, t.unknownFat]] as const).map(([n, v, c, max, unk]) => (
      <div key={n}>
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[14px]">
          <span className="font-semibold text-mute">{n}</span>
          <span className="whitespace-nowrap font-bold"><Count v={v} />{max ? <span className="font-medium text-mute"> / {num(max)}</span> : ''} g</span>
        </div>
        <Meter v={max ? v : v * (n === 'Fat' ? 9 : 4)} max={max ?? Math.max(1, t.protein * 4 + t.carbs * 4 + t.fat * 9)} color={c} />
        {unk > 0 && <p className="mt-1 text-[12px] text-mute">{unk} {unk === 1 ? 'item has' : 'items have'} no {n.toLowerCase()} value</p>}
      </div>
    ))}
  </div>
);

/** Portion, time and live nutrition. Used for logging, editing and planning alike. */
export const PortionEditor = ({ snap, qty: q0 = 1, time: t0, slot: s0, onConfirm, label, compare, food, note }: {
  snap: FoodSnapshot; qty?: number; time?: string; slot?: Slot; label: string; compare?: { snap: FoodSnapshot; qty: number }; food?: Food; note?: string;
  onConfirm: (v: { qty: number; time: string; slot: Slot }) => void;
}) => {
  const [qty, setQty] = useState<number | null>(q0);
  const [time, setTime] = useState(t0 ?? '12:00');
  const [slot, setSlot] = useState<Slot | undefined>(s0);
  const [grams, setGrams] = useState(false);
  const fav = useStore((s) => (food ? s.diary.favourites.includes(food.id) : false));
  const q = qty ?? 0;
  const ok = q > 0 && q <= 50 && isTime(time);
  const row = (n: string, v: number | null, u: string) => (
    <div className="text-center"><div className="text-[20px] font-bold">{v === null ? '–' : <Count v={v * q} />}<span className="text-[13px] font-medium text-mute"> {u}</span></div><div className="text-[13px] text-mute">{n}</div></div>
  );
  return (
    <div className="flex flex-col gap-5 pb-1">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[22px] font-bold leading-tight">{snap.name}</h3>
          <p className="mt-0.5 text-[14px] text-mute">1 portion = {snap.portionLabel}{snap.grams ? ` (${snap.grams} g)` : ''}</p>
        </div>
        {food && <IconBtn label={fav ? 'Remove from favourites' : 'Add to favourites'} icon={Heart} onClick={() => act((d) => toggleFavourite(d, food.id))} className={fav ? 'bg-soft text-accent-ink [&_svg]:fill-current' : 'bg-raised'} />}
      </div>
      <div className="grid grid-cols-4 rounded-2xl border border-line py-3.5">{row('Energy', snap.kcal, 'kcal')}{row('Protein', snap.protein, 'g')}{row('Carbs', snap.carbs, 'g')}{row('Fat', snap.fat, 'g')}</div>
      {compare && <Delta from={compare} to={{ snap, qty: q }} />}
      <div>
        <div className="mb-1.5 flex min-h-11 items-center justify-between"><span className="text-[14px] font-semibold">{grams ? 'Weight' : 'Portions'}</span>
          {snap.grams && <button type="button" onClick={() => setGrams(!grams)} className="min-h-11 text-[14px] font-bold text-accent-ink underline underline-offset-4">{grams ? 'Use portions' : 'Use grams'}</button>}</div>
        {grams && snap.grams
          ? <Stepper label="Grams" unit="g" step={10} min={1} max={5000} value={qty === null ? null : Math.round(q * snap.grams)} onChange={(g) => setQty(g === null ? null : g / snap.grams!)} big />
          : <Stepper label="Portions" step={0.25} min={0.25} max={50} value={qty} onChange={setQty} big />}
        <div className="mt-2 grid grid-cols-4 gap-2">{[0.5, 1, 1.5, 2].map((n) => <Chip key={n} on={qty === n} onClick={() => setQty(n)} aria-label={`${n} portions`} className="px-0">{portion(n)}</Chip>)}</div>
      </div>
      {(t0 !== undefined || s0) && (
        <div className="grid grid-cols-2 gap-3">
          {t0 !== undefined && <Field label="Time eaten">{(id) => <input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field" />}</Field>}
          {slot && <Field label="Meal">{(id) => <select id={id} value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="field">{SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>}</Field>}
        </div>
      )}
      {food?.ingredients && <p className="text-[14px] text-mute"><b className="text-ink">Made with</b> {food.ingredients}</p>}
      {note && <p className="text-[14px] text-mute">{note}</p>}
      <Btn size="lg" disabled={!ok} onClick={() => onConfirm({ qty: q, time, slot: slot ?? 'snacks' })}>{label}</Btn>
    </div>
  );
};

export const Delta = ({ from, to }: { from: { snap: FoodSnapshot; qty: number }; to: { snap: FoodSnapshot; qty: number } }) => {
  const k = to.snap.kcal * to.qty - from.snap.kcal * from.qty;
  const p = to.snap.protein * to.qty - from.snap.protein * from.qty;
  return <p className="tnum rounded-2xl bg-raised px-4 py-3 text-[14px]"><b>{signed(k)} kcal, {signed(p)} g protein</b> <span className="text-mute">vs {from.snap.name.toLowerCase()}</span></p>;
};

export const FoodRow = ({ f, onPick, onQuick, right }: { f: Food; onPick: () => void; onQuick?: () => void; right?: string }) => {
  const ex = exclusions(useStore((s) => s.diary.profile));
  const c = dietCheck(f, ex);
  return (
    <motion.li layout="position" className="flex items-center gap-1 border-b border-line last:border-0">
      <button type="button" onClick={onPick} className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 py-2.5 text-left">
        <span className="min-w-0">
          <span className="block truncate font-semibold">{f.name}</span>
          <span className="block text-[13px] text-mute">{f.portion.label} · {num(f.protein)} g protein{c === 'excluded' && <b className="text-warn"> · Outside your diet</b>}{c === 'unknown' && <b className="text-warn"> · Ingredients not set</b>}</span>
        </span>
        <span className={cx('tnum shrink-0 text-right', right ? 'text-[14px] font-semibold' : 'font-bold')}>{right ?? <>{num(f.kcal)}<span className="text-[13px] font-medium text-mute"> kcal</span></>}</span>
      </button>
      {onQuick && <IconBtn label={`Log one ${f.name}`} icon={Plus} onClick={onQuick} className="-mr-1.5 text-accent-ink" />}
    </motion.li>
  );
};
