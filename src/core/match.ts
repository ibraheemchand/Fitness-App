import type { Allergen, Diary, Food, FoodSnapshot, Profile } from '../contracts/types';
import { FOODS } from '../fixtures/foods';

export const allFoods = (d: Diary): Food[] => [...d.customFoods, ...FOODS];

const PATTERN: Record<Profile['diet'], Allergen[]> = {
  none: [],
  pescatarian: ['meat', 'poultry', 'pork', 'beef'],
  vegetarian: ['meat', 'poultry', 'pork', 'beef', 'fish'],
  vegan: ['meat', 'poultry', 'pork', 'beef', 'fish', 'dairy', 'egg'],
};
export const exclusions = (p: Pick<Profile, 'diet' | 'exclude'>) => new Set<Allergen>([...PATTERN[p.diet], ...p.exclude]);

export type DietCheck = 'ok' | 'excluded' | 'unknown';
export const dietCheck = (f: Pick<Food, 'contains'>, ex: Set<Allergen>): DietCheck =>
  !ex.size ? 'ok' : f.contains === null ? 'unknown' : f.contains.some((c) => ex.has(c)) ? 'excluded' : 'ok';

export const snapOf = (f: Food): FoodSnapshot => ({
  foodId: f.id, name: f.name, portionLabel: f.portion.label, grams: f.portion.grams,
  kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat,
});

/** How often each food was confirmed; favourites get a head start. */
export const familiarity = (d: Diary) => {
  const m = new Map<string, number>();
  for (const e of d.entries) if (e.snap.foodId) m.set(e.snap.foodId, (m.get(e.snap.foodId) ?? 0) + 1);
  for (const f of d.favourites) m.set(f, (m.get(f) ?? 0) + 3);
  return m;
};

export const KCAL_WINDOW = 50;
export const PROTEIN_WINDOW = 5;
export interface Swap { food: Food; dKcal: number; dProtein: number; uses: number }

/**
 * Pure matching rule: drop excluded foods first, keep anything within 50 kcal and 5 g protein
 * of the original portion, then put the foods this lifter actually eats on top.
 */
export const findSwaps = (
  original: { snap: FoodSnapshot; qty: number }, foods: Food[], ex: Set<Allergen>, uses: Map<string, number>, hideId?: string | null,
): Swap[] => {
  const k = original.snap.kcal * original.qty;
  const p = original.snap.protein * original.qty;
  return foods
    .filter((f) => f.id !== original.snap.foodId && f.id !== hideId && dietCheck(f, ex) === 'ok')
    .map((food) => ({ food, dKcal: food.kcal - k, dProtein: food.protein - p, uses: uses.get(food.id) ?? 0 }))
    .filter((s) => Math.abs(s.dKcal) <= KCAL_WINDOW && Math.abs(s.dProtein) <= PROTEIN_WINDOW)
    .sort((a, b) => b.uses - a.uses || (Math.abs(a.dKcal) + 4 * Math.abs(a.dProtein)) - (Math.abs(b.dKcal) + 4 * Math.abs(b.dProtein)));
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Local spellings collapse to one form so dal, daal and dhal all match. */
const SPELL: [RegExp, string][] = [[/\b(daal|dhal|dahl)\b/g, 'dal'], [/\b(chapatti|chapati|chappati|phulka)\b/g, 'roti'], [/\b(yoghurt|dahi)\b/g, 'yogurt'], [/\b(anda|anday)\b/g, 'egg'], [/\b(murgh|murghi)\b/g, 'chicken'], [/\bchawal\b/g, 'rice']];
export const canon = (s: string) => SPELL.reduce((x, [r, to]) => x.replace(r, to), norm(s));
export const searchFoods = (foods: Food[], q: string): Food[] => {
  const words = canon(q).split(' ').filter(Boolean);
  if (!words.length) return foods;
  return foods
    .map((f) => {
      const name = canon(f.name);
      const hay = [name, ...f.aliases.map(canon), f.region.toLowerCase()].join(' | ');
      const hit = words.every((w) => hay.includes(w));
      return { f, s: !hit ? -1 : name === words.join(' ') ? 3 : name.startsWith(words[0]) ? 2 : 1 };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.f.name.length - b.f.name.length)
    .map((x) => x.f);
};
