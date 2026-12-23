import type { Allergen, Food, Region } from '../contracts/types';

/**
 * Small fictional catalogue. Values are rounded, plausible samples for one portion.
 * They are not a nutrition reference.
 */
const f = (
  id: string, name: string, region: Region, label: string, grams: number | null,
  kcal: number, protein: number, carbs: number | null, fat: number | null,
  contains: Allergen[], aliases: string[] = [], ingredients?: string,
): Food => ({ id, name, region, kind: ingredients ? 'meal' : 'food', portion: { label, grams }, kcal, protein, carbs, fat, contains, aliases, ingredients });

export const FOODS: Food[] = [
  // The walkthrough foods. These numbers are fixed by the brief.
  f('oats-whey-bowl', 'Oats, whey and banana bowl', 'Everyday', '1 bowl', 340, 480, 28, 66, 11, ['dairy', 'gluten'], ['porridge', 'protein oats'], '60 g oats, 200 ml milk, ¾ scoop whey, 1 small banana'),
  f('chicken-biryani', 'Chicken biryani with raita', 'Pakistan', '1 plate', 450, 780, 44, 92, 26, ['poultry', 'meat', 'dairy'], ['biriyani', 'murgh biryani'], 'Basmati rice, 150 g chicken, onion, 1½ tbsp oil, 60 g raita'),
  f('chicken-roti-roll', 'Chicken roti roll', 'Pakistan', '1 roll', 230, 420, 32, 41, 14, ['poultry', 'meat', 'gluten', 'dairy'], ['chicken paratha roll', 'kati roll', 'frankie'], '1 roti, 110 g grilled chicken, onion, mint yogurt, 1 tsp oil'),
  f('paneer-dal-bowl', 'Paneer and dal bowl', 'India', '1 bowl', 340, 440, 30, 40, 18, ['dairy'], ['paneer daal bowl'], '80 g low-fat paneer, 1 cup moong dal, spinach, 80 g rice, 1 tsp oil'),
  f('tuna-sandwich', 'Tuna sandwich', 'UK', '1 sandwich', 210, 405, 33, 42, 11, ['fish', 'gluten', 'egg'], ['tuna mayo sandwich', 'tuna toastie'], '2 slices wholemeal, 1 tin tuna, 1 tbsp light mayo, cucumber'),

  // Pakistan
  f('roti', 'Roti', 'Pakistan', '1 piece', 45, 120, 4, 24, 1, ['gluten'], ['chapati', 'phulka']),
  f('paratha', 'Paratha', 'Pakistan', '1 piece', 80, 270, 5, 34, 13, ['gluten', 'dairy']),
  f('naan', 'Naan', 'Pakistan', '1 piece', 110, 310, 9, 55, 6, ['gluten', 'dairy']),
  f('chicken-karahi', 'Chicken karahi', 'Pakistan', '1 bowl', 250, 410, 38, 10, 24, ['poultry', 'meat'], ['kadai chicken', 'karahi'], '170 g chicken, tomato, ginger, green chilli, 1½ tbsp oil'),
  f('nihari', 'Beef nihari', 'Pakistan', '1 bowl', 280, 460, 34, 12, 30, ['beef', 'meat', 'gluten'], ['nehari'], '160 g beef shank, wheat flour, spices, 1½ tbsp ghee'),
  f('haleem', 'Haleem', 'Pakistan', '1 bowl', 280, 380, 27, 36, 14, ['beef', 'meat', 'gluten'], ['daleem'], 'Beef, wheat, barley, lentils, fried onion'),
  f('seekh-kebab', 'Seekh kebab', 'Pakistan', '2 pieces', 120, 260, 24, 5, 16, ['beef', 'meat'], ['kabab', 'seekh kabab']),
  f('chapli-kebab', 'Chapli kebab', 'Pakistan', '1 piece', 110, 280, 20, 8, 19, ['beef', 'meat', 'egg'], ['chapli kabab']),
  f('aloo-keema', 'Aloo keema', 'Pakistan', '1 bowl', 250, 410, 28, 22, 23, ['beef', 'meat'], ['qeema', 'keema'], '120 g beef mince, potato, onion, 1 tbsp oil'),
  f('chana-chaat', 'Chana chaat', 'Pakistan', '1 bowl', 220, 260, 11, 41, 5, [], ['chickpea salad', 'cholay']),

  // India
  f('dal', 'Dal', 'India', '1 bowl', 200, 180, 11, 26, 4, [], ['dal tadka', 'moong dal', 'lentils']),
  f('dal-makhani', 'Dal makhani', 'India', '1 bowl', 220, 310, 13, 33, 14, ['dairy'], ['black dal']),
  f('paneer', 'Paneer', 'India', '100 g', 100, 290, 19, 4, 22, ['dairy'], ['cottage cheese cubes']),
  f('paneer-tikka', 'Paneer tikka', 'India', '6 pieces', 180, 380, 25, 12, 26, ['dairy'], [], '140 g paneer, yogurt marinade, pepper, onion'),
  f('palak-paneer', 'Palak paneer', 'India', '1 bowl', 240, 340, 18, 13, 25, ['dairy'], ['saag paneer'], 'Spinach, 90 g paneer, onion, 1 tbsp oil'),
  f('rajma-chawal', 'Rajma chawal', 'India', '1 plate', 380, 520, 19, 90, 9, [], ['kidney beans and rice'], '1 cup rajma, 1 cup rice, 2 tsp oil'),
  f('chole', 'Chole', 'India', '1 bowl', 220, 280, 13, 40, 8, [], ['chana masala', 'chickpea curry']),
  f('butter-chicken', 'Butter chicken', 'India', '1 bowl', 260, 480, 33, 13, 33, ['poultry', 'meat', 'dairy', 'nuts'], ['murgh makhani'], '160 g chicken, tomato, cream, cashew, 1 tbsp butter'),
  f('masala-dosa', 'Masala dosa', 'India', '1 dosa', 200, 370, 8, 58, 12, [], ['dosa']),
  f('idli', 'Idli with sambar', 'India', '3 pieces', 280, 290, 11, 56, 3, [], ['idly']),
  f('soya-bhurji', 'Soya chunk bhurji', 'India', '1 bowl', 220, 310, 33, 22, 10, ['soy'], ['soy bhurji', 'soya chunks'], '55 g dry soya chunks, onion, tomato, 2 tsp oil'),
  f('egg-bhurji', 'Egg bhurji', 'India', '3 eggs', 190, 290, 20, 6, 21, ['egg'], ['masala scrambled eggs']),
  f('chicken-tikka-rice', 'Chicken tikka and rice', 'India', '1 plate', 400, 590, 46, 68, 14, ['poultry', 'meat', 'dairy'], [], '180 g chicken tikka, 1 cup basmati, salad'),
  f('lassi', 'Lassi', 'India', '1 glass', 250, 180, 7, 26, 5, ['dairy'], ['sweet lassi']),

  // UK
  f('jacket-potato', 'Jacket potato, beans and cheese', 'UK', '1 potato', 450, 510, 22, 82, 11, ['dairy'], ['baked potato'], '1 large potato, 200 g beans, 30 g cheddar'),
  f('chicken-wrap', 'Chicken salad wrap', 'UK', '1 wrap', 220, 430, 28, 45, 15, ['poultry', 'meat', 'gluten', 'egg'], ['meal deal wrap'], 'Tortilla, 90 g chicken, salad, light mayo'),
  f('beans-toast', 'Beans on toast', 'UK', '2 slices', 300, 360, 17, 62, 4, ['gluten'], []),
  f('cottage-pie', 'Cottage pie', 'UK', '1 portion', 400, 490, 29, 46, 20, ['beef', 'meat', 'dairy'], ['shepherds pie'], '130 g beef mince, mash, carrot, peas'),
  f('fish-chips', 'Fish and chips', 'UK', '1 portion', 420, 840, 34, 88, 39, ['fish', 'gluten'], ['cod and chips']),
  f('toast', 'Wholemeal toast', 'UK', '1 slice', 40, 95, 4, 16, 1, ['gluten'], ['bread', 'wholemeal bread']),

  // US
  f('burrito-bowl', 'Chicken burrito bowl', 'US', '1 bowl', 480, 640, 45, 66, 21, ['poultry', 'meat', 'dairy'], ['chipotle bowl'], '150 g chicken, rice, black beans, salsa, cheese'),
  f('turkey-sub', 'Turkey sub', 'US', '6 inch', 230, 390, 27, 48, 9, ['poultry', 'meat', 'gluten'], ['turkey sandwich', 'hoagie']),
  f('pbj', 'Peanut butter and jelly', 'US', '1 sandwich', 110, 380, 13, 48, 16, ['nuts', 'gluten'], ['pb&j', 'peanut butter sandwich']),
  f('protein-pancakes', 'Protein pancakes', 'US', '3 pancakes', 180, 410, 31, 46, 11, ['dairy', 'egg', 'gluten'], [], 'Oats, whey, 2 eggs, milk, 1 tbsp syrup'),
  f('beef-burger', 'Beef burger', 'US', '1 burger', 220, 540, 29, 40, 29, ['beef', 'meat', 'gluten', 'dairy'], ['cheeseburger', 'hamburger']),
  f('mac-cheese', 'Mac and cheese', 'US', '1 bowl', 250, 460, 18, 52, 20, ['dairy', 'gluten'], []),
  f('steak-potato', 'Steak and potatoes', 'US', '1 plate', 400, 620, 48, 44, 27, ['beef', 'meat', 'dairy'], ['sirloin'], '180 g sirloin, 200 g potato, green beans, butter'),

  // Europe
  f('greek-yogurt', 'Greek yogurt', 'Europe', '1 bowl', 200, 150, 20, 8, 4, ['dairy'], ['0% yogurt', 'yogurt', 'skyr']),
  f('skyr-berries', 'Skyr with berries', 'Europe', '1 bowl', 250, 190, 23, 21, 1, ['dairy'], []),
  f('salmon-potatoes', 'Salmon with new potatoes', 'Europe', '1 plate', 380, 560, 38, 40, 26, ['fish'], ['salmon'], '150 g salmon, 200 g potatoes, broccoli, olive oil'),
  f('spag-bol', 'Spaghetti bolognese', 'Europe', '1 plate', 420, 610, 36, 74, 18, ['beef', 'meat', 'gluten'], ['spaghetti', 'pasta bolognese'], '90 g dry pasta, 120 g beef mince, tomato'),
  f('tortilla-espanola', 'Spanish omelette', 'Europe', '1 slice', 180, 330, 14, 24, 20, ['egg'], ['tortilla española', 'potato omelette']),
  f('chicken-gyros', 'Chicken gyros', 'Europe', '1 pita', 280, 510, 35, 48, 20, ['poultry', 'meat', 'gluten', 'dairy'], ['gyro', 'souvlaki pita']),
  f('hummus-pitta', 'Hummus and pitta', 'Europe', '1 plate', 160, 340, 12, 44, 13, ['gluten'], ['houmous']),
  f('caprese', 'Mozzarella and tomato salad', 'Europe', '1 plate', 250, 320, 20, 9, 23, ['dairy'], ['caprese']),

  // Everyday basics
  f('chicken-breast', 'Chicken breast, cooked', 'Everyday', '100 g', 100, 165, 31, 0, 4, ['poultry', 'meat'], ['grilled chicken', 'chicken']),
  f('egg', 'Egg, boiled', 'Everyday', '1 large', 50, 75, 6, 1, 5, ['egg'], ['eggs', 'boiled egg']),
  f('omelette', 'Three-egg omelette', 'Everyday', '1 omelette', 170, 280, 19, 2, 21, ['egg'], ['omelet']),
  f('rice', 'Basmati rice, cooked', 'Everyday', '1 cup', 160, 205, 4, 45, 0, [], ['white rice', 'rice', 'boiled rice']),
  f('oats', 'Rolled oats', 'Everyday', '½ cup dry', 40, 150, 5, 27, 3, ['gluten'], ['oatmeal', 'porridge oats']),
  f('whey', 'Whey protein', 'Everyday', '1 scoop', 30, 120, 24, 3, 2, ['dairy'], ['protein shake', 'protein powder', 'whey shake']),
  f('milk', 'Semi-skimmed milk', 'Everyday', '1 glass', 250, 125, 9, 12, 5, ['dairy'], ['milk']),
  f('banana', 'Banana', 'Everyday', '1 medium', 120, 105, 1, 27, 0, [], []),
  f('apple', 'Apple', 'Everyday', '1 medium', 180, 95, 0, 25, 0, [], []),
  f('almonds', 'Almonds', 'Everyday', '1 handful', 30, 175, 6, 6, 15, ['nuts'], ['badam']),
  f('peanut-butter', 'Peanut butter', 'Everyday', '1 tbsp', 16, 95, 4, 3, 8, ['nuts'], []),
  f('tofu-stirfry', 'Tofu stir-fry and rice', 'Everyday', '1 bowl', 380, 450, 26, 54, 14, ['soy'], ['tofu'], '180 g firm tofu, mixed veg, 1 cup rice, soy sauce'),
  f('protein-bar', 'Protein bar', 'Everyday', '1 bar', 60, 210, 20, 20, 7, ['dairy', 'nuts', 'soy'], []),
  f('black-coffee', 'Black coffee', 'Everyday', '1 cup', 240, 2, 0, 0, 0, [], ['americano']),
  f('chai', 'Milky chai', 'Pakistan', '1 cup', 200, 95, 3, 13, 3, ['dairy'], ['tea', 'doodh patti']),
];
