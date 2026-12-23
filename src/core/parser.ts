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

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, quarter: 0.25, couple: 2, ek: 1, do: 2, teen: 3, aadha: 0.5, '1/2': 0.5, '1/4': 0.25, '3/4': 0.75 };
const UNIT = /^(g|gm|gms|gram|grams|kg|ml|oz|ounce|ounces|bowl|bowls|katori|cup|cups|plate|plates|piece|pieces|pc|pcs|slice|slices|scoop|scoops|glass|glasses|tbsp|tablespoon|tablespoons|tsp|serving|servings|portion|portions|large|medium|small)$/;
const GRAMS: Record<string, number> = { g: 1, gm: 1, gms: 1, gram: 1, grams: 1, kg: 1000, ml: 1, oz: 28.35, ounce: 28.35, ounces: 28.35 };
const FILLER = /^(of|with|the|some|had|ate|i|for|breakfast|lunch|dinner|my|just|have|also|then|aur)$/;
/** Generic words resolve to the everyday version of the food. */
const PREFER: Record<string, string> = { chicken: 'chicken-breast', rice: 'rice', dal: 'dal', egg: 'egg', roti: 'roti', yogurt: 'greek-yogurt', milk: 'milk', oats: 'oats', whey: 'whey', paneer: 'paneer', bread: 'toast', banana: 'banana', 'protein shake': 'whey', shake: 'whey' };

const singular = (w: string) => (/(ss|us|oats|hummus|lentils|beans|almonds|fries|chips)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/([^aeiou]o|x|ch|sh)es$/, '$1').replace(/s$/, ''));

export const parseFoodText = (text: string, foods: Food[]): ParsedItem[] =>
  text
    .toLowerCase()
    .replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')
    .replace(/half an? /g, 'half ')
    .split(/,(?!\d)|;|\n|\+|&|\band\b|\baur\b|\.(?!\d)/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).some((w) => w && !FILLER.test(w)))
    .map((raw): ParsedItem => {
      const tokens = raw.replace(/(\d)(?=(g|gm|gms|grams?|kg|ml|oz)\b)/g, '$1 ').split(/\s+/).filter(Boolean);
      let qty: number | null = null;
      let unit: string | null = null;
      const rest: string[] = [];
      for (const t of tokens) {
        const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : WORDS[t];
        if (n !== undefined && !rest.length) { qty = qty === null ? n : qty * n; continue; }
        if (!unit && UNIT.test(t) && (qty !== null || !rest.length)) { unit = t; continue; }
        if (FILLER.test(t)) continue;
        rest.push(t);
      }
      const name = canon(rest.map(singular).join(' '));
      if (!name) return { raw, qty: qty ?? 1, food: null, status: 'unknown', note: 'No food name found' };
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
    });
