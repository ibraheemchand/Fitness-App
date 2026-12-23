const LB = 2.2046226218;
export type Unit = 'kg' | 'lb';
export const toUnit = (kg: number, u: Unit) => (u === 'lb' ? kg * LB : kg);
export const fromUnit = (v: number, u: Unit) => (u === 'lb' ? v / LB : v);
const trim = (n: number, dp: number) => String(Number(n.toFixed(dp)));
/** Lifts keep up to two decimals so 1.25 kg plates read correctly. */
export const load = (kg: number, u: Unit) => trim(toUnit(kg, u), u === 'lb' ? 1 : 2);
/** " at 60 kg", or nothing for a bodyweight set. */
export const atLoad = (kg: number, u: Unit) => (kg ? ` at ${load(kg, u)} ${u}` : '');
export const body = (kg: number, u: Unit) => toUnit(kg, u).toFixed(1);
export const step = (u: Unit) => (u === 'lb' ? 5 : 2.5);
export const sameLoad = (a: number | null, b: number | null) =>
  a === null || b === null ? a === b : Math.abs(a - b) < 0.05;
export const num = (n: number, dp = 0) =>
  n.toLocaleString('en-GB', { maximumFractionDigits: dp, minimumFractionDigits: 0 });
export const signed = (n: number, dp = 0) => {
  const r = Number(n.toFixed(dp));
  return r > 0 ? `+${num(r, dp)}` : r < 0 ? `-${num(-r, dp)}` : '0';
};
/** Portions as people say them: ½, 1, 1½, 2. */
export const portion = (q: number) => {
  const w = Math.floor(q);
  const f = Number((q - w).toFixed(2));
  const g = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[f];
  return f === 0 ? String(w) : g ? `${w || ''}${g}` : trim(q, 2);
};
export const portionText = (q: number, label: string) => (q === 1 ? label : `${portion(q)} × ${label}`);
export const parseNum = (s: string): number | null => {
  // "1,200" is a thousand and two hundred (the app writes numbers that way); "72,5" is a decimal.
  const raw = s.trim();
  const t = /^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(raw) ? raw.replace(/,/g, '') : raw.replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
