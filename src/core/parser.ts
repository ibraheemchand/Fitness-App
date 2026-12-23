import type { Food } from '../contracts/types';
import { canon, searchFoods } from './match';

/**
 * Rule-based reading of a typed phrase such as "2 rotis, 150 grams of chicken and one bowl of daal".
 * Runs on the device. It never guesses nutrition: every value comes from a food the user can change.
 */
export interface ParsedItem {
  raw: string;
  qty: number;
  food: Food | null;
  /** "check" = we matched something, but a quantity or name was ambiguous. */
  status: 'matched' | 'check' | 'unknown';
  note?: string;
}

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, dozen: 12, hundred: 100, half: 0.5, quarter: 0.25, couple: 2, ek: 1, do: 2, teen: 3, aadha: 0.5, '1/2': 0.5, '1/4': 0.25, '3/4': 0.75 };
const UNIT = /^(g|gm|gms|gram|grams|kg|ml|oz|ounce|ounces|bowl|bowls|katori|cup|cups|plate|plates|piece|pieces|pc|pcs|slice|slices|scoop|scoops|glass|glasses|tbsp|tablespoon|tablespoons|tsp|serving|servings|portion|portions|large|medium|small)$/;
const GRAMS: Record<string, number> = { g: 1, gm: 1, gms: 1, gram: 1, grams: 1, kg: 1000, ml: 1, oz: 28.35, ounce: 28.35, ounces: 28.35 };
const FILLER = /^(of|with|the|some|had|ate|i|for|breakfast|lunch|dinner|my|just|have|also|then|aur)$/;
/** Generic words resolve to the everyday version of the food. */
const PREFER: Record<string, string> = { chicken: 'chicken-breast', rice: 'rice', dal: 'dal', egg: 'egg', roti: 'roti', yogurt: 'greek-yogurt', milk: 'milk', oats: 'oats', whey: 'whey', paneer: 'paneer', bread: 'toast', banana: 'banana', 'protein shake': 'whey', shake: 'whey' };

const singular = (w: string) => (/(ss|us|oats|hummus|lentils|beans|almonds|fries|chips)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/([^aeiou]o|x|ch|sh)es$/, '$1').replace(/s$/, ''));

export const MAX_PORTIONS = 50;
const JOIN = '\u0001';
/** "Mac and cheese" is one food, so its own "and" or comma must not split it. */
const keepNames = (text: string, foods: Food[]) =>
  foods.flatMap((f) => [f.name, ...f.aliases]).map((n) => n.toLowerCase()).filter((n) => /,|\band\b/.test(n))
    .sort((a, b) => b.length - a.length)
    .reduce((t, n) => t.split(n).join(n.replace(/, | and /g, (x) => (x === ', ' ? `${JOIN}c ` : ` ${JOIN}a `))), text);
const restore = (s: string) => s.replaceAll(`${JOIN}c`, ',').replaceAll(`${JOIN}a`, 'and');

export const parseFoodText = (text: string, foods: Food[]): ParsedItem[] =>
  keepNames(text.toLowerCase(), foods)
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.')
    .replace(/\b(\d+|one|two|three|four|five|six)\s+and\s+(?:a\s+)?half\b/g, (_, n: string) => String((WORDS[n] ?? Number(n)) + 0.5))
    .replace(/(\d+(?:\.\d+)?)\s*[x×](?=\s|$)/g, '$1 ').replace(/(^|\s)[x×]\s*(?=\d)/g, '$1')
    .replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')
    .replace(/half an? /g, 'half ')
    .split(/,(?!\d)|;|\n|\+|&|\band\b|\baur\b|\.(?!\d)/)
    .map((s) => restore(s).trim())
    .filter((s) => s.split(/\s+/).some((w) => w && !FILLER.test(w)))
    .flatMap((raw) => {
      const whole = readItem(raw, foods);
      return !whole.food && /\bwith\b/.test(raw) ? raw.split(/\bwith\b/).map((s) => s.trim()).filter(Boolean).map((s) => readItem(s, foods)) : [whole];
    })
    .map((x) => (x.food && x.qty > MAX_PORTIONS ? { ...x, status: 'check', note: `${MAX_PORTIONS} portions is the most you can log at once, so check the amount` } : x));

const readItem = (raw: string, foods: Food[]): ParsedItem => {
  const tokens = raw.replace(/(\d)(?=(g|gm|gms|grams?|kg|ml|oz)\b)/g, '$1 ').split(/\s+/).filter(Boolean);
  let qty: number | null = null;
  let unit: string | null = null;
  let digit = false;
  const rest: string[] = [];
  for (const t of tokens) {
    const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : WORDS[t];
    // "1 ½" adds up; "half a dozen" multiplies; "chicken 150 g" puts the amount last.
    if (n !== undefined && !rest.length) { qty = qty === null ? n : digit && n < 1 ? qty + n : qty * n; digit = /^\d+$/.test(t); continue; }
    if (n !== undefined && qty === null && /^\d/.test(t)) { qty = n; continue; }
    if (!unit && UNIT.test(t) && (qty !== null || !rest.length)) { unit = t; continue; }
    if (FILLER.test(t)) continue;
    rest.push(t);
  }
  const name = canon(rest.map(singular).join(' '));
  if (!name || /^no\b/.test(raw)) return { raw, qty: qty ?? 1, food: null, status: 'unknown', note: 'No food name found' };
  const pref = PREFER[name];
  const hits = searchFoods(foods, name);
  const exact = hits.find((f) => [f.name, ...f.aliases].some((a) => canon(a) === name));
  const food = exact ?? foods.find((f) => f.id === pref) ?? hits[0] ?? null;
  if (!food) return { raw, qty: qty ?? 1, food: null, status: 'unknown', note: 'Not in the food list' };
  const sure = Boolean(exact || pref);
  const q = qty ?? 1;
  if (unit && GRAMS[unit]) {
    if (!food.portion.grams) return { raw, qty: 1, food, status: 'check', note: 'No weight on record, so check the portion' };
    return { raw, qty: Math.round(((q * GRAMS[unit]) / food.portion.grams) * 100) / 100, food, status: sure ? 'matched' : 'check', note: sure ? undefined : 'Closest match. Is this right?' };
  }
  const label = food.portion.label.toLowerCase();
  const u = unit ? singular(unit) : null;
  const odd = u && !['serving', 'portion', 'large', 'medium', 'small'].includes(u) && !label.includes(u) && !(u === 'katori' && label.includes('bowl')) && !(/^pcs?$/.test(u) && label.includes('piece'));
  if (odd) return { raw, qty: q, food, status: 'check', note: `Our portion is “${food.portion.label}”, so check the amount` };
  if (qty === null) return { raw, qty: 1, food, status: 'check', note: 'No amount given, so one portion assumed' };
  return { raw, qty: q, food, status: sure ? 'matched' : 'check', note: sure ? undefined : 'Closest match. Is this right?' };
};
