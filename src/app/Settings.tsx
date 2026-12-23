import { Copy, Download, RefreshCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Profile } from '../contracts/types';
import { patchProfile, patchSettings } from '../core/actions';
import { latestWeight } from '../core/calc';
import { suggestTargets } from '../core/insights';
import { act, eraseOwn, hasOwn, leaveWorkspace, openWorkspace, resetSample, setReduceMotion, setTheme, toast, useStore } from '../core/store';
import { num, parseNum } from '../core/units';
import { Btn, Card, Chip, Field, Head, NumField, Seg, Switch } from '../ui/kit';
import { confirmSheet, openSheet } from '../ui/Sheet';
import { ACTIVITY, AVOID, DIETS, GOALS, LEVELS } from './Onboarding';
import { go } from './nav';
import { beep } from './alerts';
import { isNative, shareFile } from './native';

declare global { interface Window { claude?: { use?: (n: string) => Promise<{ save: (f: { filename: string; data: string }) => Promise<unknown> } | null> } } }

const exportText = () => JSON.stringify({ app: 'Waykau', exportedAt: new Date().toISOString(), diary: useStore.getState().diary }, null, 2);
const ExportSheet = () => {
  const text = exportText();
  const name = `waykau-${useStore.getState().meta.workspace ?? 'diary'}.json`;
  const [note, setNote] = useState('');
  const save = async () => {
    try {
      if (window.claude?.use) {
        const d = await Promise.race([window.claude.use('downloads'), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
        if (!d) { setNote('This preview can’t save files. Copy the text instead.'); return; }
        await d.save({ filename: name, data: text });
      } else if (isNative) {
        await shareFile(name, text);
      } else {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
      setNote('Export ready.');
    } catch { setNote('The file wasn’t saved. You can copy the text instead.'); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setNote('Copied.'); } catch { setNote('Copying is blocked here. Select the text below instead.'); } };
  return (
    <div className="grid gap-3 pb-2">
      <p className="text-[14px] text-mute">Everything in this diary as JSON: food, workouts, weigh-ins, plans and settings. Treat it as private health information.</p>
      <div className="grid grid-cols-2 gap-2"><Btn icon={Download} onClick={save}>Save file</Btn><Btn v="soft" icon={Copy} onClick={copy}>Copy</Btn></div>
      <p role="status" className="min-h-5 text-[14px] font-semibold">{note}</p>
      <textarea readOnly aria-label="Exported data" value={text} rows={9} className="field py-3! font-mono text-[12px]!" />
    </div>
  );
};

export const Settings = () => {
  const { diary, meta, today } = useStore();
  const { profile: p, settings: s } = diary;
  const up = (x: Partial<Profile>) => act((d) => patchProfile(d, x));
  const [t, setT] = useState({ k: p.kcalTarget?.toString() ?? '', g: p.proteinTarget?.toString() ?? '', age: p.age?.toString() ?? '', h: p.heightCm?.toString() ?? '' });
  const n = (v: string, lo: number, hi: number) => { const x = parseNum(v); return v.trim() === '' ? { v: null, bad: false } : { v: x, bad: x === null || x < lo || x > hi }; };
  const k = n(t.k, 1000, 8000), g = n(t.g, 20, 400), a = n(t.age, 18, 100), h = n(t.h, 100, 240);
  const set = (key: keyof typeof t, field: keyof Profile, lo: number, hi: number) => (v: string) => { setT({ ...t, [key]: v }); const r = n(v, lo, hi); if (!r.bad) up({ [field]: r.v } as Partial<Profile>); };
  const sug = suggestTargets(p, latestWeight(diary, today)?.kg ?? null);
  const own = meta.workspace === 'own';
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <h1 className="text-[34px] big lg:col-span-2">Profile and settings</h1>
      <div className="grid gap-5">
        <Card>
          <Head>Profile</Head>
          <div className="grid gap-4">
            <Field label="Name">{(id) => <input id={id} value={p.name} maxLength={24} onChange={(e) => up({ name: e.target.value })} className="field" />}</Field>
            <div className="grid grid-cols-2 gap-3"><Field label="Age" error={a.bad ? 'Enter 18 to 100' : null}>{(id) => <NumField id={id} value={t.age} onChange={set('age', 'age', 18, 100)} invalid={a.bad} />}</Field><Field label="Height" error={h.bad ? 'Enter 100 to 240' : null}>{(id) => <NumField id={id} value={t.h} onChange={set('h', 'heightCm', 100, 240)} suffix="cm" invalid={h.bad} />}</Field></div>
            <Field label="Weekly activity">{(id) => <select id={id} value={p.activity} onChange={(e) => up({ activity: e.target.value as Profile['activity'] })} className="field">{ACTIVITY.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}</Field>
            <Field label="Training experience">{(id) => <select id={id} value={p.experience} onChange={(e) => up({ experience: e.target.value as Profile['experience'] })} className="field">{LEVELS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}</Field>
          </div>
        </Card>
        <Card>
          <Head>Goal and targets</Head>
          <div className="grid gap-4">
            <Seg label="Goal" value={p.goal} onChange={(goal) => up({ goal })} options={GOALS.map((x) => ({ id: x.id, label: x.id === 'strength' ? 'Strength' : x.label }))} />
            <div className="grid grid-cols-2 gap-3"><Field label="Calories" error={k.bad ? 'Enter 1,000 to 8,000' : null}>{(id) => <NumField id={id} value={t.k} onChange={set('k', 'kcalTarget', 1000, 8000)} suffix="kcal" invalid={k.bad} />}</Field><Field label="Protein" error={g.bad ? 'Enter 20 to 400' : null}>{(id) => <NumField id={id} value={t.g} onChange={set('g', 'proteinTarget', 20, 400)} suffix="g" invalid={g.bad} />}</Field></div>
            <p className="text-[13px] text-mute">Leave a target blank to track without one.</p>
            {sug && (sug.kcal !== p.kcalTarget || sug.protein !== p.proteinTarget) && <Btn v="soft" onClick={() => { up({ kcalTarget: sug.kcal, proteinTarget: sug.protein }); setT({ ...t, k: String(sug.kcal), g: String(sug.protein) }); }}>Use estimate: {num(sug.kcal)} kcal, {sug.protein} g</Btn>}
          </div>
        </Card>
        <Card>
          <Head sub="Meal swaps and ideas leave these out">Food preferences</Head>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Diet">{DIETS.map((d) => <Chip key={d.id} on={p.diet === d.id} onClick={() => up({ diet: d.id })}>{d.label}</Chip>)}</div>
          <p className="mb-2 text-[14px] font-semibold">Avoid</p>
          <div className="flex flex-wrap gap-2">{AVOID.map((x) => <Chip key={x.id} on={p.exclude.includes(x.id)} onClick={() => up({ exclude: p.exclude.includes(x.id) ? p.exclude.filter((y) => y !== x.id) : [...p.exclude, x.id] })}>{x.label}</Chip>)}</div>
        </Card>
      </div>
      <div className="grid gap-5">
        <Card>
          <Head>Display</Head>
          <div className="grid gap-3">
            <Seg label="Units" value={s.units} onChange={(units) => act((d) => patchSettings(d, { units }))} options={[{ id: 'kg', label: 'Kilograms' }, { id: 'lb', label: 'Pounds' }]} />
            <Seg label="Theme" value={meta.theme} onChange={setTheme} options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'System' }]} />
            <Switch on={meta.reduceMotion} onChange={setReduceMotion} label="Reduce motion" hint="Your device setting is always respected" />
            <Switch on={s.hideWeight} onChange={(hideWeight) => act((d) => patchSettings(d, { hideWeight }))} label="Hide body weight" hint="Removes it everywhere. Your readings are kept" />
          </div>
        </Card>
        <Card>
          <Head sub="These work while Waykau is open. This prototype sends no push notifications.">Notifications</Head>
          <Switch on={s.restVibrate} onChange={(restVibrate) => { act((d) => patchSettings(d, { restVibrate })); if (restVibrate) navigator.vibrate?.(80); }} label="Vibrate when rest ends" hint="On phones that support it" />
          <Switch on={s.restSound} onChange={(restSound) => { act((d) => patchSettings(d, { restSound })); if (restSound) beep(); }} label="Sound when rest ends" />
          <Switch on={s.mealNudges} onChange={(mealNudges) => act((d) => patchSettings(d, { mealNudges }))} label="Planned meal reminders" hint="A reminder in the app when a planned meal is due" />
        </Card>
        <Card>
          <Head sub={own ? 'You’re in your own diary' : 'You’re in the fictional sample diary'}>Your data</Head>
          <div className="grid gap-2">
            <Btn v="soft" icon={Download} onClick={() => openSheet('Export diary', <ExportSheet />)}>Export this diary</Btn>
            {own ? <Btn v="soft" onClick={() => { openWorkspace('sample'); go('today'); }}>Switch to the sample day</Btn> : <Btn v="soft" onClick={() => { if (hasOwn()) { openWorkspace('own'); go('today'); } else leaveWorkspace(); }}>{hasOwn() ? 'Switch to my diary' : 'Start my own diary'}</Btn>}
            <Btn v="ghost" icon={RefreshCcw} onClick={() => confirmSheet('Reset the sample day?', 'The fictional sample goes back to its starting point. Your own diary is stored separately and is not touched.', 'Reset sample', () => { resetSample(); if (!own) go('today'); toast('Sample day reset'); })}>Reset sample day</Btn>
            {own && <Btn v="danger" icon={Trash2} onClick={() => confirmSheet('Erase your diary?', 'All food, workouts, weigh-ins, plans and settings in your diary will be deleted from this browser. This can’t be undone. Export first if you want a copy.', 'Erase my diary', () => { eraseOwn(); go('today', true); })}>Erase my diary</Btn>}
          </div>
          <p className="mt-4 text-[13px] text-mute">Your diary lives in this browser only. It is not synced to other devices, and clearing site data removes it.</p>
        </Card>
        <p className="px-1 text-[13px] text-mute">Waykau is not a medical device and does not diagnose, treat, cure or prevent any condition. Nutrition values are estimates. Speak to a healthcare professional for medical advice.</p>
      </div>
    </div>
  );
};
