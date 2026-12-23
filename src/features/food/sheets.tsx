import { Heart, Search, Trash2 } from 'lucide-react';
import type { FoodSnapshot, ISODate, Slot } from '../../contracts/types';
import { addEntries, confirmMeal, deleteEntry, editEntry, entryIdFor, patchPlanMeal, setMealStatus } from '../../core/actions';
import { entriesOn, mealWhen, totalsOf } from '../../core/calc';
import { relDay, slotFor } from '../../core/dates';
import { allFoods, exclusions, familiarity, findSwaps, KCAL_WINDOW, PROTEIN_WINDOW, snapOf } from '../../core/match';
import { act, clock, useStore } from '../../core/store';
import { num, portion, signed, portionText } from '../../core/units';
import { Btn, Empty, Status } from '../../ui/kit';
import { closeSheet, openSheet } from '../../ui/Sheet';
import { FoodPicker } from './Picker';
import { macroLine, PortionEditor, SLOTS } from './parts';

/** Time suggested for a new entry: now if it falls in that meal, otherwise the meal's usual time. */
const timeFor = (date: ISODate, slot?: Slot) => {
  const c = clock();
  const isNow = date === c.date && (!slot || slotFor(c.time) === slot);
  return isNow ? c.time : SLOTS.find((s) => s.id === (slot ?? 'lunch'))!.time;
};
export const openAddFood = (date: ISODate, slot?: Slot, start: 'list' | 'type' | 'quick' = 'list') => {
  const time = timeFor(date, slot);
  const s = slot ?? slotFor(time);
  openSheet(`Add to ${SLOTS.find((x) => x.id === s)!.label.toLowerCase()}`, (
    <FoodPicker mode="log" time={time} slot={s} start={start} onPick={(xs) => {
      act((d) => addEntries(d, xs.map((x) => ({ date, time: x.time, slot: x.slot, snap: x.snap, qty: x.qty }))), xs.length === 1 ? `${xs[0].snap.name} logged` : `${xs.length} foods logged`);
      closeSheet();
    }} />
  ), { tall: true });
};

const EntryEditor = ({ id }: { id: string }) => {
  const e = useStore((s) => s.diary.entries.find((x) => x.id === id));
  const food = useStore((s) => allFoods(s.diary).find((f) => f.id === e?.snap.foodId));
  const live = useStore((s) => s.diary.plans.some((p) => p.status !== 'cancelled' && p.meals.some((m) => m.id === e?.planMealId)));
  if (!e) return <p className="pb-6 text-mute">This entry has been removed.</p>;
  return (
    <>
      <div className="mb-3"><Status s="logged" /></div>
      <PortionEditor food={food} snap={e.snap} qty={e.qty} time={e.time} slot={e.slot} label="Save changes" onConfirm={(v) => { closeSheet(); act((d) => editEntry(d, id, v), `${e.snap.name} set to ${portion(v.qty)} ${v.qty === 1 ? 'portion' : 'portions'}`); }} />
      <Btn v="danger" icon={Trash2} className="mt-3" onClick={() => { closeSheet(); removeEntry(id); }}>{e.planMealId && live ? 'Remove from log (back to planned)' : 'Delete entry'}</Btn>
    </>
  );
};
export const openEntry = (id: string) => openSheet('Edit entry', <EntryEditor id={id} />);
export const removeEntry = (id: string) => act((d) => deleteEntry(d, id), 'Entry removed');

/** Confirm a planned meal. This is the only route from planned to counted. */
const ConfirmMeal = ({ planId, mealId }: { planId: string; mealId: string }) => {
  const plan = useStore((s) => s.diary.plans.find((p) => p.id === planId));
  const meal = plan?.meals.find((m) => m.id === mealId);
  if (!plan || !meal) return <p className="pb-6 text-mute">This item is no longer planned.</p>;
  const when = mealWhen(plan, meal);
  const c = clock();
  // The sample day is frozen, so it logs at the planned time instead of the wall clock.
  const time = useStore.getState().meta.workspace === 'own' && c.date === when.date ? c.time : when.time;
  return (
    <>
      <div className="mb-3 flex items-center gap-2"><Status s={meal.status === 'pending' ? 'planned' : meal.status} /><span className="text-[14px] text-mute">for {when.time} with {plan.name}</span></div>
      <PortionEditor snap={meal.snap} qty={meal.qty} time={time} label="Log meal" onConfirm={(v) => { closeSheet(); act((d) => confirmMeal(d, planId, mealId, { date: when.date, time: v.time, qty: v.qty }), `${meal.snap.name} logged`); }} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Btn v="ghost" onClick={() => openSwap(meal.original, meal.snap.foodId, (snap, qty) => { act((d) => patchPlanMeal(d, planId, mealId, { snap, qty }), `Swapped to ${snap.name.toLowerCase()}`); openConfirmMeal(planId, mealId); })}>Swap meal</Btn>
        <Btn v="ghost" onClick={() => { closeSheet(); const next = meal.status === 'skipped' ? 'pending' : 'skipped'; act((d) => setMealStatus(d, planId, mealId, next), next === 'skipped' ? 'Meal skipped' : 'Meal is planned again'); }}>{meal.status === 'skipped' ? 'Plan it again' : 'Skip meal'}</Btn>
      </div>
    </>
  );
};
export const openConfirmMeal = (planId: string, mealId: string) => {
  const d = useStore.getState().diary;
  const id = entryIdFor(mealId);
  if (d.entries.some((e) => e.id === id)) openEntry(id); else openSheet('Log planned meal', <ConfirmMeal planId={planId} mealId={mealId} />);
};

/* ---------- swaps ---------- */
const SwapList = ({ original, current, onPick }: { original: { snap: FoodSnapshot; qty: number }; current: string | null; onPick: (s: FoodSnapshot, qty: number) => void }) => {
  const d = useStore((s) => s.diary);
  const swaps = findSwaps(original, allFoods(d), exclusions(d.profile), familiarity(d), current).slice(0, 8);
  const manual = () => openSheet('Choose any meal', <FoodPicker mode="plan" time="12:00" slot="snacks" compare={original} onPick={([x]) => { closeSheet(); onPick(x.snap, x.qty); }} />, { tall: true });
  return (
    <div className="pb-2">
      <p className="mb-3 text-[14px] text-mute">Replacing <b className="text-ink">{original.snap.name.toLowerCase()}</b>, {macroLine(original.snap, original.qty)}. These are within {KCAL_WINDOW} kcal and {PROTEIN_WINDOW} g protein, with foods you eat most first.</p>
      {swaps.length ? (
        <ul className="grid gap-2">
          {swaps.map((s) => (
            <li key={s.food.id}>
              <button type="button" onClick={() => { closeSheet(); onPick(snapOf(s.food), 1); }} className="flex min-h-18 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-raised px-4 py-3 text-left transition-colors hover:border-accent-ink">
                <span className="min-w-0"><span className="block font-bold">{s.food.name}</span><span className="block text-[13px] text-mute">{macroLine(s.food)}</span>
                  {s.uses > 0 && <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-accent-ink"><Heart size={11} className="fill-current" aria-hidden />{d.favourites.includes(s.food.id) ? 'One of your favourites' : 'You have logged this before'}</span>}</span>
                <span className="tnum shrink-0 text-right text-[14px] font-bold">{signed(s.dKcal)} kcal<br />{signed(s.dProtein)} g protein</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={Search} title="No close match" text="Nothing in your list fits within 50 kcal and 5 g protein after your diet settings. Pick any food instead." />
      )}
      <Btn v="ghost" className="mt-3 w-full" icon={Search} onClick={manual}>Choose any other food</Btn>
    </div>
  );
};
export const openSwap = (original: { snap: FoodSnapshot; qty: number }, current: string | null, onPick: (s: FoodSnapshot, qty: number) => void) =>
  openSheet('Swap meal', <SwapList original={original} current={current} onPick={onPick} />);

/** Opens from any total, so every number can be traced to its entries. */
const Sources = ({ date }: { date: ISODate }) => {
  const { diary, today } = useStore();
  const es = entriesOn(diary, date);
  const t = totalsOf(es);
  return (
    <div className="pb-2">
      <p className="mb-2 text-[14px] text-mute">{relDay(date, today)}. Only food you logged is counted. Planned meals are not.</p>
      {es.map((e) => (
        <button key={e.id} type="button" onClick={() => openEntry(e.id)} className="flex min-h-14 w-full items-center justify-between gap-3 border-b border-line py-2 text-left">
          <span className="min-w-0"><span className="block truncate font-semibold">{e.snap.name}</span><span className="text-[13px] text-mute">{e.time} · {portionText(e.qty, e.snap.portionLabel)}</span></span>
          <span className="tnum text-right text-[14px] font-semibold">{num(e.snap.kcal * e.qty)} kcal<br /><span className="font-medium text-mute">{num(e.snap.protein * e.qty)} g</span></span>
        </button>
      ))}
      <div className="tnum flex justify-between py-4 text-[17px] font-bold"><span>Total</span><span>{num(t.kcal)} kcal · {num(t.protein)} g</span></div>
    </div>
  );
};
export const openSources = (date: ISODate) => openSheet('What’s counted', <Sources date={date} />);
