import type { HHMM, ISODate, Slot } from '../contracts/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** All date maths goes through UTC-noon so DST never shifts a calendar day. */
const toUTC = (d: ISODate) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day, 12));
};
const fromUTC = (d: Date): ISODate => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const localToday = (now = new Date()): ISODate =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const localTime = (now = new Date()): HHMM => `${pad(now.getHours())}:${pad(now.getMinutes())}`;

export const addDays = (d: ISODate, n: number): ISODate => {
  const x = toUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fromUTC(x);
};
export const diffDays = (a: ISODate, b: ISODate) => Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 864e5);
/** 0 = Monday … 6 = Sunday */
export const weekday = (d: ISODate) => (toUTC(d).getUTCDay() + 6) % 7;
export const startOfWeek = (d: ISODate) => addDays(d, -weekday(d));
export const rangeEnding = (end: ISODate, days: number): ISODate[] =>
  Array.from({ length: days }, (_, i) => addDays(end, i - days + 1));

export const toMin = (t: HHMM) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (m: number): HHMM => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
};

/** Shift a date and time together, rolling across midnight in either direction. */
export const shift = (date: ISODate, time: HHMM, min: number): { date: ISODate; time: HHMM } => {
  const total = toMin(time) + min;
  return { date: addDays(date, Math.floor(total / 1440)), time: fromMin(total) };
};
export const minutesBetween = (aDate: ISODate, aTime: HHMM, bDate: ISODate, bTime: HHMM) =>
  diffDays(bDate, aDate) * 1440 + toMin(bTime) - toMin(aTime);

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' });
  return (d: ISODate) => f.format(toUTC(d));
};
export const dayShort = fmt({ weekday: 'short' });
export const dayLong = fmt({ weekday: 'long' });
export const dayNum = (d: ISODate) => String(Number(d.slice(8)));
export const dateMed = fmt({ weekday: 'short', day: 'numeric', month: 'short' });
export const dateShort = fmt({ day: 'numeric', month: 'short' });
export const relDay = (d: ISODate, today: ISODate) => {
  const n = diffDays(d, today);
  return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : n === 1 ? 'Tomorrow' : dateMed(d);
};
export const isDate = (s: string): s is ISODate => /^\d{4}-\d{2}-\d{2}$/.test(s) && fromUTC(toUTC(s)) === s;
export const isTime = (s: string): s is HHMM => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export const slotFor = (t: HHMM): Slot => {
  const m = toMin(t);
  if (m >= 300 && m < 660) return 'breakfast';
  if (m >= 660 && m < 930) return 'lunch';
  if (m >= 1080 && m < 1380) return 'dinner';
  return 'snacks';
};
export const duration = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};
