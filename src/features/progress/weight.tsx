import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ISODate } from '../../contracts/types';
import { deleteWeighIn, saveWeighIn } from '../../core/actions';
import { latestWeight, weighInOn } from '../../core/calc';
import { dateMed, isDate, isTime, relDay } from '../../core/dates';
import { act, clock, useStore } from '../../core/store';
import { body, fromUnit, parseNum, toUnit } from '../../core/units';
import { Btn, Field, NumField } from '../../ui/kit';
import { closeSheet, openSheet } from '../../ui/Sheet';

const WeightEditor = ({ date: d0 }: { date: ISODate }) => {
  const { diary, today } = useStore();
  const u = diary.settings.units;
  const [date, setDate] = useState(d0);
  const existing = weighInOn(diary, date);
  const opened = weighInOn(diary, d0);
  const [text, setText] = useState(existing ? body(existing.kg, u) : '');
  const [touched, setTouched] = useState(false);
  const [time, setTime] = useState(existing?.time ?? (useStore.getState().meta.workspace === 'own' && d0 === clock().date ? clock().time : '07:30'));
  const [tried, setTried] = useState(false);
  const last = latestWeight(diary, date);
  const n = parseNum(text);
  const kg = existing && !touched ? existing.kg : n === null ? null : fromUnit(n, u); // an untouched value keeps full precision
  const bad = kg === null || kg < 25 || kg > 350;
  const badDate = !isDate(date) || date > today;
  const replaces = existing && touched && date !== d0;
  const save = () => {
    setTried(true);
    if (bad || badDate || !isTime(time)) return;
    act((d) => saveWeighIn(d, { id: existing?.id, date, time, kg: kg! }), existing ? 'Weigh-in updated' : `${body(kg!, u)} ${u} logged`);
    closeSheet();
  };
  return (
    <form className="grid gap-4 pb-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={`Weight in ${u}`} error={tried && bad ? `Enter a weight between ${Math.round(toUnit(25, u))} and ${Math.round(toUnit(350, u))} ${u}` : null} hint={last && last.date !== date ? `Last reading: ${body(last.kg, u)} ${u}, ${relDay(last.date, today).toLowerCase()}` : undefined}>
        {(id) => <NumField id={id} value={text} onChange={(s) => { setText(s); setTouched(true); }} suffix={u} invalid={tried && bad} placeholder={last ? body(last.kg, u) : ''} className="h-18! text-[30px]! font-extrabold tracking-tight" />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" error={tried && badDate ? 'Choose today or earlier' : null}>{(id) => <input id={id} type="date" max={today} value={date} onChange={(e) => { setDate(e.target.value); const w = weighInOn(diary, e.target.value); if (!touched) setText(w ? body(w.kg, u) : ''); if (w) setTime(w.time); }} className="field" />}</Field>
        <Field label="Time" error={tried && !isTime(time) ? 'Choose a time' : null}>{(id) => <input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field" />}</Field>
      </div>
      {replaces && <p role="status" className="rounded-2xl border border-warn px-4 py-3 text-[14px]">This replaces the <b className="tnum">{body(existing.kg, u)} {u}</b> already logged for {dateMed(date)}.</p>}
      {date !== d0 && isDate(date) && opened && <p className="text-[13px] text-mute">Your {dateMed(d0)} reading stays as it is.</p>}
      <Btn size="lg" type="submit">{replaces ? 'Replace weight' : existing ? 'Update weight' : 'Save weight'}</Btn>
      {existing && <Btn v="danger" icon={Trash2} onClick={() => { closeSheet(); act((d) => deleteWeighIn(d, existing.id), 'Weigh-in deleted'); }}>Delete this weigh-in</Btn>}
      <p className="text-[13px] text-mute">Weighing in is optional. Missed days are left out of averages, never counted as zero.</p>
    </form>
  );
};
export const openWeight = (date: ISODate) => openSheet('Log weight', <WeightEditor date={date} />);
