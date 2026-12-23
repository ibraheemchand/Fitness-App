import { ArrowLeft, PencilLine, Search, Sparkles, X, Zap } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import type { Allergen, Food, FoodSnapshot, Slot } from '../../contracts/types';
import { deleteCustomFood, saveCustomFood, uid } from '../../core/actions';
import { shortcuts } from '../../core/insights';
import { allFoods, familiarity, searchFoods, snapOf } from '../../core/match';
import { MAX_PORTIONS, parseFoodText, type ParsedItem } from '../../core/parser';
import { act, useStore } from '../../core/store';
import { num, parseNum, portion } from '../../core/units';
import { Btn, Chip, cx, Field, IconBtn, NumField, Seg, Stepper } from '../../ui/kit';
import { FoodRow, PortionEditor } from './parts';

export interface Picked { snap: FoodSnapshot; qty: number; time: string; slot: Slot }
type Mode = 'log' | 'plan';
type View = { v: 'list' } | { v: 'portion'; food: Food } | { v: 'food'; edit?: Food } | { v: 'meal' } | { v: 'quick' } | { v: 'type' };

/**
 * Shared picker. It returns a chosen portion and never writes a diary entry itself;
 * the caller decides whether that becomes a log or a plan.
 */
export const FoodPicker = ({ mode, time, slot, compare, onPick, start = 'list' }: {
  mode: Mode; time: string; slot: Slot; compare?: { snap: FoodSnapshot; qty: number }; onPick: (items: Picked[]) => void; start?: 'list' | 'type' | 'quick';
}) => {
  const diary = useStore((s) => s.diary);
  const [view, setView] = useState<View>({ v: start });
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [tab, setTab] = useState<'recent' | 'fav' | 'all' | 'mine'>(diary.entries.length ? 'recent' : 'all');
  const [region, setRegion] = useState<string>('All');
  const foods = useMemo(() => allFoods(diary), [diary]);
  const list = useMemo(() => {
    if (dq.trim()) return searchFoods(foods, dq);
    if (tab === 'mine') return diary.customFoods;
    if (tab === 'fav') return foods.filter((f) => diary.favourites.includes(f.id));
    if (tab === 'recent') {
      const last = new Map<string, string>();
      for (const e of diary.entries) if (e.snap.foodId && (last.get(e.snap.foodId) ?? '') < e.date + e.time) last.set(e.snap.foodId, e.date + e.time);
      return foods.filter((f) => last.has(f.id)).sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!)).slice(0, 25);
    }
    const use = familiarity(diary);
    return foods.filter((f) => region === 'All' || f.region === region).sort((a, b) => (use.get(b.id) ?? 0) - (use.get(a.id) ?? 0));
  }, [dq, tab, region, foods, diary]);
  const usual = useMemo(() => shortcuts(diary, time), [diary, time]);
  const back = () => setView({ v: 'list' });
  const Back = ({ t }: { t: string }) => <button type="button" onClick={back} className="-ml-1 mb-2 flex min-h-11 items-center gap-2 self-start font-semibold text-mute"><ArrowLeft size={18} aria-hidden />{t}</button>;

  if (view.v === 'portion') return <>
    <Back t="All foods" />
    <PortionEditor food={view.food} snap={snapOf(view.food)} compare={compare} time={mode === 'log' ? time : undefined} slot={mode === 'log' ? slot : undefined}
      label={mode === 'log' ? 'Log this' : 'Use in plan'} note={mode === 'plan' ? 'This changes the plan only. Nothing is counted until you log it.' : undefined}
      onConfirm={(v) => onPick([{ snap: snapOf(view.food), ...v }])} />
    {view.food.custom && <div className="mt-3 grid grid-cols-2 gap-2"><Btn v="ghost" onClick={() => setView({ v: 'food', edit: view.food })}>Edit food</Btn><Btn v="danger" onClick={() => { act((d) => deleteCustomFood(d, view.food.id), `${view.food.name} deleted`); back(); }}>Delete food</Btn></div>}
  </>;
  if (view.v === 'food') return <><Back t="All foods" /><FoodForm edit={view.edit} onDone={(food) => setView({ v: 'portion', food })} /></>;
  if (view.v === 'meal') return <><Back t="All foods" /><MealBuilder onDone={(food) => setView({ v: 'portion', food })} /></>;
  if (view.v === 'quick') return <><Back t="All foods" /><QuickAdd mode={mode} onDone={(snap) => onPick([{ snap, qty: 1, time, slot }])} /></>;
  if (view.v === 'type') return <><Back t="All foods" /><TypeIt onDone={(xs) => onPick(xs.map((x) => ({ ...x, time, slot })))} mode={mode} /></>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative">
        <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden />
        <input type="search" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roti, daal, oats…" className="field pl-11! [&::-webkit-search-cancel-button]:hidden" />
        {q && <IconBtn label="Clear search" icon={X} onClick={() => setQ('')} size={18} className="absolute right-0.5 top-0.5" />}
      </div>
      <div className="no-bar -mx-5 mt-3 flex shrink-0 gap-2 overflow-x-auto px-5">
        <Btn v="soft" size="sm" icon={Sparkles} onClick={() => setView({ v: 'type' })} className="shrink-0">Type a meal</Btn>
        <Btn v="soft" size="sm" icon={Zap} onClick={() => setView({ v: 'quick' })} className="shrink-0">Calories only</Btn>
        <Btn v="soft" size="sm" icon={PencilLine} onClick={() => setView({ v: 'food' })} className="shrink-0">New food</Btn>
        <Btn v="soft" size="sm" onClick={() => setView({ v: 'meal' })} className="shrink-0">Build a meal</Btn>
      </div>
      {!dq.trim() && <div className="mt-3"><Seg label="Food list" value={tab} onChange={setTab} options={[{ id: 'recent', label: 'Recent' }, { id: 'fav', label: 'Favourites' }, { id: 'all', label: 'All' }, { id: 'mine', label: 'Mine' }]} /></div>}
      {!dq.trim() && tab === 'all' && <div className="no-bar -mx-5 mt-3 flex shrink-0 gap-2 overflow-x-auto px-5">{['All', 'Pakistan', 'India', 'UK', 'US', 'Europe', 'Everyday'].map((r) => <Chip key={r} on={region === r} onClick={() => setRegion(r)}>{r}</Chip>)}</div>}
      {!dq.trim() && tab === 'recent' && mode === 'log' && usual.length > 2 && (
        <div className="mt-4"><h3 className="mb-2 text-[14px] font-semibold text-mute">You often log these around now</h3>
          <div className="flex flex-wrap gap-2">{usual.slice(0, 4).map((f) => <Chip key={f.id} onClick={() => setView({ v: 'portion', food: f })}>{f.name}</Chip>)}</div></div>
      )}
      <ul className="mt-2">
        {list.map((f) => <FoodRow key={f.id} f={f} onPick={() => setView({ v: 'portion', food: f })} onQuick={mode === 'log' ? () => onPick([{ snap: snapOf(f), qty: 1, time, slot }]) : undefined} />)}
      </ul>
      {!list.length && (
        <div className="hatch mt-2 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="font-bold">{dq.trim() ? `Nothing matches “${dq.trim()}”` : tab === 'mine' ? 'No foods of your own yet' : tab === 'fav' ? 'No favourites yet' : 'Nothing logged yet'}</p>
          <p className="mb-4 mt-1 text-[14px] text-mute">{dq.trim() ? 'Add it once and it stays in your list.' : tab === 'fav' ? 'Open any food and tap the heart.' : 'Add a food from its label, or build a meal from foods.'}</p>
          <Btn size="sm" onClick={() => setView({ v: 'food' })}>Add a food</Btn>
        </div>
      )}
      <p className="py-4 text-[12px] text-mute">Library values are rounded sample estimates, not a nutrition reference.</p>
    </div>
  );
};

const CONTAINS: { id: Allergen; label: string }[] = [{ id: 'meat', label: 'Meat' }, { id: 'poultry', label: 'Poultry' }, { id: 'beef', label: 'Beef' }, { id: 'pork', label: 'Pork' }, { id: 'fish', label: 'Fish' }, { id: 'dairy', label: 'Dairy' }, { id: 'egg', label: 'Egg' }, { id: 'gluten', label: 'Gluten' }, { id: 'nuts', label: 'Nuts' }, { id: 'soy', label: 'Soy' }];

const FoodForm = ({ edit, onDone }: { edit?: Food; onDone: (f: Food) => void }) => {
  const [v, setV] = useState({ name: edit?.name ?? '', label: edit?.portion.label ?? '1 serving', grams: String(edit?.portion.grams ?? ''), kcal: String(edit?.kcal ?? ''), protein: String(edit?.protein ?? ''), carbs: String(edit?.carbs ?? ''), fat: String(edit?.fat ?? '') });
  const [known, setKnown] = useState(edit ? edit.contains !== null : false);
  const [has, setHas] = useState<Allergen[]>(edit?.contains ?? []);
  const [tried, setTried] = useState(false);
  const up = (k: keyof typeof v) => (s: string) => setV({ ...v, [k]: s });
  const n = { grams: parseNum(v.grams), kcal: parseNum(v.kcal), protein: parseNum(v.protein), carbs: parseNum(v.carbs), fat: parseNum(v.fat) };
  const bad = (k: keyof typeof n, need: boolean, max: number) => (v[k].trim() ? n[k] === null || n[k]! > max : need);
  const err = { name: !v.name.trim(), label: !v.label.trim(), grams: bad('grams', false, 5000) || n.grams === 0, kcal: bad('kcal', true, 5000), protein: bad('protein', true, 500), carbs: bad('carbs', false, 1000), fat: bad('fat', false, 500) };
  const save = () => {
    setTried(true);
    if (Object.values(err).some(Boolean)) return;
    const f: Food = { id: edit?.id ?? uid('f'), name: v.name.trim(), region: 'Everyday', kind: edit?.kind ?? 'food', portion: { label: v.label.trim(), grams: n.grams }, kcal: n.kcal!, protein: n.protein!, carbs: n.carbs, fat: n.fat, aliases: edit?.aliases ?? [], contains: known ? has : null, ingredients: edit?.ingredients, custom: true };
    act((d) => saveCustomFood(d, f), edit ? 'Food updated. Past entries keep their old values' : `${f.name} saved to your foods`);
    onDone(f);
  };
  const N = (k: 'kcal' | 'protein' | 'carbs' | 'fat', label: string, suffix: string, need: boolean) => (
    <Field label={need ? label : `${label} (optional)`} error={tried && err[k] ? (need && !v[k].trim() ? 'Needed' : 'Enter a valid number') : null}>{(id) => <NumField id={id} value={v[k]} onChange={up(k)} suffix={suffix} invalid={tried && err[k]} />}</Field>
  );
  return (
    <div className="grid gap-4 pb-2">
      <h3 className="text-[22px] font-bold">{edit ? 'Edit food' : 'New food'}</h3>
      <Field label="Name" error={tried && err.name ? 'Give it a name' : null}>{(id) => <input id={id} value={v.name} maxLength={60} onChange={(e) => up('name')(e.target.value)} className="field" aria-invalid={tried && err.name} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Portion" error={tried && err.label ? 'Needed' : null}>{(id) => <input id={id} value={v.label} maxLength={30} onChange={(e) => up('label')(e.target.value)} className="field" />}</Field>
        <Field label="Weight (optional)" error={tried && err.grams ? 'Enter a valid number' : null}>{(id) => <NumField id={id} value={v.grams} onChange={up('grams')} suffix="g" />}</Field>
        {N('kcal', 'Calories', 'kcal', true)}{N('protein', 'Protein', 'g', true)}{N('carbs', 'Carbs', 'g', false)}{N('fat', 'Fat', 'g', false)}
      </div>
      <p className="text-[13px] text-mute">Leave carbs or fat blank if you don’t know them. They will show as unspecified, not zero.</p>
      <div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={known} onChange={(e) => setKnown(e.target.checked)} className="size-5 accent-(--accent-ink)" />I know what it contains</label>
        {known && <div className="mt-2 flex flex-wrap gap-2">{CONTAINS.map((c) => <Chip key={c.id} on={has.includes(c.id)} onClick={() => setHas(has.includes(c.id) ? has.filter((x) => x !== c.id) : [...has, c.id])}>{c.label}</Chip>)}</div>}
      </div>
      <Btn size="lg" onClick={save}>Save food</Btn>
    </div>
  );
};

const MealBuilder = ({ onDone }: { onDone: (f: Food) => void }) => {
  const foods = useStore((s) => s.diary);
  const all = useMemo(() => allFoods(foods), [foods]);
  const [name, setName] = useState('');
  const [parts, setParts] = useState<{ f: Food; qty: number }[]>([]);
  const [q, setQ] = useState('');
  const [tried, setTried] = useState(false);
  const sum = (k: 'kcal' | 'protein' | 'carbs' | 'fat') => (parts.some((p) => p.f[k] === null) ? null : Math.round(parts.reduce((a, p) => a + p.f[k]! * p.qty, 0)));
  const save = () => {
    setTried(true);
    if (!name.trim() || !parts.length) return;
    const known = parts.every((p) => p.f.contains !== null);
    const grams = parts.every((p) => p.f.portion.grams) ? Math.round(parts.reduce((a, p) => a + p.f.portion.grams! * p.qty, 0)) : null;
    const f: Food = { id: uid('f'), name: name.trim(), region: 'Everyday', kind: 'meal', portion: { label: '1 meal', grams }, kcal: sum('kcal')!, protein: sum('protein')!, carbs: sum('carbs'), fat: sum('fat'), aliases: [], contains: known ? [...new Set(parts.flatMap((p) => p.f.contains!))] : null, ingredients: parts.map((p) => `${portion(p.qty)} × ${p.f.name.toLowerCase()}`).join(', '), custom: true };
    act((d) => saveCustomFood(d, f), `${f.name} saved to your foods`);
    onDone(f);
  };
  return (
    <div className="grid gap-4 pb-2">
      <h3 className="text-[22px] font-bold">Build a meal</h3>
      <Field label="Meal name" error={tried && !name.trim() ? 'Give it a name' : null}>{(id) => <input id={id} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Post-gym plate" className="field" />}</Field>
      {parts.map((p, i) => (
        <div key={p.f.id} className="flex items-center gap-2">
          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.f.name}</span><span className="text-[13px] text-mute">{num(p.f.kcal * p.qty)} kcal</span></span>
          <div className="w-36"><Stepper label={`${p.f.name} portions`} step={0.25} min={0.25} max={20} value={p.qty} onChange={(n) => n !== null && setParts(parts.map((x, j) => (j === i ? { ...x, qty: n } : x)))} /></div>
          <IconBtn label={`Remove ${p.f.name}`} icon={X} size={18} onClick={() => setParts(parts.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Field label="Add ingredients" error={tried && !parts.length ? 'Add at least one food' : null}>{(id) => <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods" className="field" />}</Field>
      {q.trim() && <ul className="-mt-2">{searchFoods(all, q).filter((f) => !parts.some((p) => p.f.id === f.id)).slice(0, 5).map((f) => <FoodRow key={f.id} f={f} onPick={() => { setParts([...parts, { f, qty: 1 }]); setQ(''); }} />)}</ul>}
      {parts.length > 0 && <p className="tnum rounded-2xl bg-raised px-4 py-3"><b>{num(sum('kcal')!)} kcal, {num(sum('protein')!)} g protein</b> <span className="text-mute">per meal</span></p>}
      <Btn size="lg" onClick={save}>Save meal</Btn>
    </div>
  );
};

const QuickAdd = ({ onDone, mode }: { onDone: (s: FoodSnapshot) => void; mode: Mode }) => {
  const [name, setName] = useState('');
  const [k, setK] = useState('');
  const [p, setP] = useState('');
  const [tried, setTried] = useState(false);
  const kn = parseNum(k), pn = p.trim() ? parseNum(p) : 0;
  const badK = kn === null || kn <= 0 || kn > 5000, badP = pn === null || pn > 500;
  return (
    <div className="grid gap-4">
      <h3 className="text-[22px] font-bold">Calories only</h3>
      <Field label="What was it? (optional)">{(id) => <input id={id} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Quick entry" className="field" />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Calories" error={tried && badK ? 'Enter 1 to 5,000' : null}>{(id) => <NumField id={id} value={k} onChange={setK} suffix="kcal" invalid={tried && badK} />}</Field>
        <Field label="Protein" error={tried && badP ? 'Enter 0 to 500' : null}>{(id) => <NumField id={id} value={p} onChange={setP} suffix="g" invalid={tried && badP} />}</Field>
      </div>
      <p className="text-[13px] text-mute">Carbs and fat will show as unspecified.</p>
      <Btn size="lg" onClick={() => { setTried(true); if (!badK && !badP) onDone({ foodId: null, name: name.trim() || 'Quick entry', portionLabel: '1 entry', grams: null, kcal: kn!, protein: pn!, carbs: null, fat: null }); }}>{mode === 'log' ? 'Log it' : 'Use in plan'}</Btn>
    </div>
  );
};

const EXAMPLE = 'I ate 2 rotis, 150 grams of chicken and one bowl of daal';
const TypeIt = ({ onDone, mode }: { onDone: (xs: { snap: FoodSnapshot; qty: number }[]) => void; mode: Mode }) => {
  const diary = useStore((s) => s.diary);
  const foods = useMemo(() => allFoods(diary), [diary]);
  const [text, setText] = useState('');
  const [items, setItems] = useState<(ParsedItem & { key: string })[] | null>(null);
  const [fix, setFix] = useState<{ key: string; q: string } | null>(null);
  const read = (t: string) => { setItems(parseFoodText(t, foods).map((x) => ({ ...x, key: uid('i') }))); setFix(null); };
  const patch = (key: string, p: Partial<ParsedItem>) => setItems((xs) => xs!.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const ready = items?.length && items.every((x) => x.food && x.qty > 0 && x.qty <= MAX_PORTIONS);
  return (
    <div className="grid gap-4 pb-2">
      <div><h3 className="text-[22px] font-bold">Type what you ate</h3>
        <p className="mt-1 text-[14px] text-mute">Simulated AI: simple matching rules on this device. Nothing is sent anywhere, and you check every item before it counts.</p></div>
      <Field label="Your meal">{(id) => <textarea id={id} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} className="field py-3! leading-snug" />}</Field>
      <div className="flex gap-2"><Btn className="flex-1" disabled={!text.trim()} onClick={() => read(text)}>{items ? 'Read it again' : 'Read my meal'}</Btn>{!text && <Btn v="ghost" onClick={() => { setText(EXAMPLE); read(EXAMPLE); }}>Try an example</Btn>}</div>
      {items && !items.length && <p role="status" className="text-mute">No food found in that text. Try “2 eggs and a slice of toast”.</p>}
      {items?.map((x) => (
        <div key={x.key} className="rounded-2xl border border-line p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold">{x.food?.name ?? `“${x.raw}”`}</p>
              <p className="text-[13px] text-mute">{x.food ? `${num(x.food.kcal * x.qty)} kcal · ${num(x.food.protein * x.qty)} g protein · ${x.food.portion.label} each` : 'Choose a food or remove this line'}</p>
              {x.note && <p className={cx('mt-1 text-[13px] font-bold', x.status === 'unknown' ? 'text-danger' : 'text-warn')}>{x.status === 'unknown' ? 'Unknown: ' : 'Check: '}{x.note}</p>}
            </div>
            <IconBtn label={`Remove ${x.food?.name ?? x.raw}`} icon={X} size={18} onClick={() => setItems(items.filter((y) => y.key !== x.key))} className="-mr-1 -mt-1" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1"><Stepper label={`${x.food?.name ?? 'Item'} portions`} step={0.25} min={0.25} max={MAX_PORTIONS} value={x.qty} onChange={(n) => n !== null && patch(x.key, { qty: n, note: undefined, status: x.food ? 'matched' : 'unknown' })} /></div>
            <Btn v="ghost" size="sm" onClick={() => setFix(fix?.key === x.key ? null : { key: x.key, q: '' })}>{x.food ? 'Change' : 'Choose'}</Btn>
          </div>
          {fix?.key === x.key && <div className="mt-2"><input type="search" autoFocus aria-label="Find the right food" value={fix.q} onChange={(e) => setFix({ ...fix, q: e.target.value })} placeholder="Find the right food" className="field" /><ul>{searchFoods(foods, fix.q).slice(0, 4).map((f) => <FoodRow key={f.id} f={f} onPick={() => { patch(x.key, { food: f, status: 'matched', note: undefined }); setFix(null); }} />)}</ul></div>}
        </div>
      ))}
      {items && items.length > 0 && <Btn size="lg" disabled={!ready} onClick={() => onDone(items.map((x) => ({ snap: snapOf(x.food!), qty: x.qty })))}>{ready ? `${mode === 'log' ? 'Log' : 'Use'} ${items.length} ${items.length === 1 ? 'item' : 'items'}, ${num(items.reduce((a, x) => a + x.food!.kcal * x.qty, 0))} kcal` : items.some((x) => !x.food) ? 'Resolve the unknown items first' : 'Check the amounts first'}</Btn>}
    </div>
  );
};
