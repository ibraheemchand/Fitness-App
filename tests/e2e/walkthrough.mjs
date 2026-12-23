// Acceptance run against a served build. Usage: npm run build && npm run preview, then npm run test:e2e
// Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium` on a fresh machine).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL ?? 'http://localhost:4173/';
const browser = await chromium.launch();
const results = [];

const open = async (o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', ...o });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.problems = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && p.problems.push(m.text()));
  p.on('pageerror', (e) => p.problems.push(e.message));
  p.on('request', (r) => { if (!r.url().startsWith(URL_) && !/^(data|blob):/.test(r.url())) p.problems.push(`external request ${r.url()}`); });
  await p.goto(URL_);
  return p;
};
const btn = (p, name, exact = true) => p.getByRole('button', { name, exact });
const tab = (p, name) => p.getByRole('navigation').getByRole('button', { name, exact: true }).click();
const diary = (p, w = 'sample') => p.evaluate((k) => JSON.parse(localStorage.getItem(`setreplay:v1:${k}`)), w);
const totals = async (p, w) => { const d = await diary(p, w); const t = d.entries.filter((e) => e.date === '2026-12-22'); return [t.reduce((a, e) => a + e.snap.kcal * e.qty, 0), t.reduce((a, e) => a + e.snap.protein * e.qty, 0)]; };
const shows = (p, text) => p.getByText(text, { exact: false }).first().waitFor();
const sample = async (o) => { const p = await open(o); await btn(p, 'Try the sample day').click(); await shows(p, 'Hi, Sam'); return p; };
const planBowl = async (p) => {
  await btn(p, 'Replay Push A').click();
  await btn(p, '20:00').click();
  await btn(p, 'Swap Chicken roti roll').click();
  await p.getByRole('dialog').getByRole('button', { name: /Paneer and dal bowl/ }).click();
};
const test = async (name, fn) => {
  const t = Date.now();
  let p;
  try { p = await fn(); assert.deepEqual(p.problems, [], 'console, page or network problems'); results.push([true, name, Date.now() - t]); }
  catch (e) { results.push([false, name, Date.now() - t, e.message.split('\n').slice(0, 6).join('\n      ')]); }
  finally { await p?.context().close(); }
};

const suite = [
  ['full sample walkthrough', async () => {
    const p = await sample();
    const history = JSON.stringify((await diary(p)).sessions);
    const oldFood = JSON.stringify((await diary(p)).entries);
    assert.deepEqual(await totals(p), [1260, 72]);
    await btn(p, 'Log weight').first().click();
    await p.getByLabel('Weight in kg').fill('74.6');
    await btn(p, 'Save weight').click();
    await shows(p, '5 readings in 7 days');
    await shows(p, '75.0 kg');
    // replay, move, swap
    await btn(p, 'Replay Push A').click();
    await btn(p, '20:00').click();
    await p.locator('[data-meal="Chicken roti roll"]').getByText('18:30').waitFor();
    assert.deepEqual(await totals(p), [1260, 72]);
    await btn(p, 'Swap Chicken roti roll').click();
    await p.getByRole('dialog').getByText('-15 kcal').waitFor();
    await p.getByRole('dialog').getByRole('button', { name: /Paneer and dal bowl/ }).click();
    await shows(p, '+20 kcal, -2 g protein');
    await btn(p, 'Save plan').dblclick();
    await shows(p, 'Plan saved');
    let d = await diary(p);
    assert.equal(d.plans.length, 1);
    assert.equal(JSON.stringify(d.entries), oldFood);
    assert.equal(JSON.stringify(d.sessions), history);
    // save a second time through edit
    await btn(p, 'See the day').click();
    await btn(p, 'Edit plan').click();
    await btn(p, 'Update plan').click();
    assert.equal((await diary(p)).plans.length, 1);
    // eat, halve, undo
    await btn(p, 'See the day').click();
    await tab(p, 'Food');
    // The outgoing screen is still fading and has its own Log meal button.
    await p.locator('main[data-route=food]').getByRole('button', { name: 'Log meal', exact: true }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Log meal' }).dblclick();
    assert.deepEqual(await totals(p), [1700, 102]);
    await p.getByRole('button', { name: /Paneer and dal bowl/ }).first().click();
    await btn(p, '0.5 portions').click();
    await btn(p, 'Save changes').click();
    assert.deepEqual(await totals(p), [1480, 87]);
    await btn(p, 'Undo').last().click();
    assert.deepEqual(await totals(p), [1700, 102]);
    // move again after eating
    await tab(p, 'Train');
    await btn(p, 'Edit plan').click();
    await btn(p, '21:00').click();
    await p.locator('[data-meal="Paneer and dal bowl"]').getByText('18:30').waitFor();
    await btn(p, 'Update plan').click();
    assert.equal((await diary(p)).entries.find((e) => e.planMealId).time, '18:30');
    // lift
    await btn(p, 'Start Push A now').click();
    await btn(p, 'Log 40 kg × 10').click();
    await shows(p, 'Last time');
    await btn(p, 'Increase reps').click();
    await btn(p, 'Log 60 kg × 9').click();
    const ends = (await diary(p)).sessions.at(-1).rest.endsAt;
    await btn(p, 'Minimise workout').click();
    await tab(p, 'Food');
    await p.reload();
    assert.equal((await diary(p)).sessions.at(-1).rest.endsAt, ends);
    await btn(p, 'Resume Push A').click();
    await btn(p, 'Skip rest').click();
    await btn(p, 'Log 35 kg × 10').click();
    await btn(p, 'Log 25 kg × 12').click();
    await btn(p, 'Finish workout').dblclick();
    await shows(p, 'Push A finished');
    await shows(p, '+1 rep at 60 kg');
    d = await diary(p);
    assert.equal(d.sessions.filter((s) => s.date === '2026-12-22').length, 1);
    assert.deepEqual(await totals(p), [1700, 102]);
    // save and preview the next one
    await p.waitForTimeout(500);
    await btn(p, 'Save with meals').click();
    await btn(p, 'Save and preview next Tuesday').click();
    await p.locator('[data-meal="Paneer and dal bowl"]').getByText('19:30').waitFor({ timeout: 500 }).catch(() => {});
    const draft = (await diary(p)).draft;
    assert.equal(draft.date, '2026-12-29');
    assert.deepEqual(draft.meals.map((m) => [m.snap.name, m.status]), [['Paneer and dal bowl', 'pending']]);
    assert.equal(JSON.stringify((await diary(p)).sessions.slice(0, -1)), history);
    await btn(p, 'Cancel').click();
    await tab(p, 'Progress');
    await shows(p, 'Average weight moved from 75.4 to 75.0 kg.');
    await shows(p, 'Bench press went from 8 to 9 reps at 60 kg.');
    return p;
  }],
  ['drag moves training and tows the meal', async () => {
    const p = await sample({ reducedMotion: 'no-preference' });
    await btn(p, 'Replay Push A').click();
    await p.waitForTimeout(900);
    const h = p.getByRole('slider');
    const b = await h.boundingBox();
    await p.mouse.move(b.x + 40, b.y + 30);
    await p.mouse.down();
    await p.mouse.move(b.x + 40, b.y + 95, { steps: 6 });
    await p.mouse.up();
    const d = (await diary(p)).draft;
    assert.notEqual(d.time, '18:00');
    await h.press('ArrowDown');
    await p.waitForTimeout(900);
    const now = (await diary(p)).draft.time;
    assert.equal(await h.getAttribute('aria-valuetext'), now);
    assert.equal(await h.evaluate((e) => document.activeElement === e), true);
    const mins = (t) => { const [a, c] = t.split(':').map(Number); return a * 60 + c; };
    const shown = await p.locator('[data-meal] b').first().textContent();
    assert.equal(mins(now) - mins(shown), 90);
    await p.reload(); // unsaved preview survives
    assert.equal(await p.getByRole('slider').getAttribute('aria-valuetext'), now);
    return p;
  }],
  ['midnight crossover and cancellation keep logged food', async () => {
    const p = await sample();
    await planBowl(p);
    await p.getByLabel('Workout start time', { exact: true }).fill('00:45');
    await p.locator('[data-meal]').first().getByText('23:15').waitFor();
    await shows(p, 'Mon 21 Dec');
    await p.getByLabel('Workout start time', { exact: true }).fill('20:00');
    await btn(p, 'Save plan').click();
    await btn(p, 'See the day').click();
    await btn(p, 'Log meal').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Log meal' }).click();
    await btn(p, 'Cancel plan').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Cancel plan' }).click();
    assert.deepEqual(await totals(p), [1700, 102]);
    await btn(p, 'Undo').last().click();
    assert.equal((await diary(p)).plans[0].status, 'planned');
    return p;
  }],
  ['empty diary: onboard, log, lift, save with meals, replay', async () => {
    const p = await open();
    await btn(p, 'Start my own diary').click();
    await p.getByLabel('First name (optional)').fill('Noor');
    await btn(p, 'Continue').click();
    await p.getByLabel('Age').fill('12');
    await btn(p, 'Continue').click();
    await shows(p, 'adults aged 18');
    await p.getByLabel('Age').fill('30');
    await p.getByLabel('Height').fill('170');
    await p.getByLabel('Weight').fill('70');
    for (let i = 0; i < 3; i++) await btn(p, 'Continue').click();
    await btn(p, 'Vegetarian').click();
    await btn(p, 'Continue').click();
    assert.match(await p.getByLabel('Calories').inputValue(), /^\d{4}$/);
    await btn(p, 'Open my diary').click();
    await shows(p, 'Noor');
    let d = await diary(p, 'own');
    assert.deepEqual([d.entries.length, d.sessions.length, d.weighIns.length], [0, 0, 1]);
    // typed meal
    await btn(p, 'Type meal').click();
    await p.getByLabel('Your meal').fill('2 rotis, one bowl of daal and 1 zorblax');
    await btn(p, 'Read my meal').click();
    await shows(p, 'Resolve the unknown items first');
    await btn(p, 'Remove 1 zorblax').click();
    await btn(p, 'Log 2 items, 420 kcal').click();
    // first workout
    await tab(p, 'Train');
    await btn(p, 'New routine').click();
    await p.getByLabel('Routine name').fill('Upper');
    await btn(p, 'Add exercise').click();
    await p.getByRole('dialog').getByRole('button', { name: /^Bench press/ }).click();
    await btn(p, 'Save routine').click();
    await btn(p, 'Start now: Upper, without meals').click();
    await shows(p, 'Enter a weight');
    await p.getByLabel('Weight', { exact: true }).last().fill('50');
    await btn(p, 'Log 50 kg × 8').click();
    await btn(p, 'Finish').click();
    await btn(p, 'Finish workout').click();
    await shows(p, 'This sets your baseline');
    await shows(p, '2 sets skipped');
    assert.equal(await p.getByText('Personal record').count(), 0);
    await p.waitForTimeout(500);
    await btn(p, 'Save with meals').click();
    await p.getByRole('button', { name: /Save and preview next/ }).click();
    d = await diary(p, 'own');
    assert.ok(d.draft.meals.length === 2 && d.draft.meals.every((m) => m.status === 'pending'));
    await p.getByRole('button', { name: /^Save plan/ }).click();
    d = await diary(p, 'own');
    assert.equal(d.plans.length, 1);
    assert.equal(d.entries.length, 2);
    // sample stays separate, and resetting it leaves this diary alone
    await btn(p, 'See the day').click();
    await btn(p, 'Profile and settings').click();
    await btn(p, 'Reset sample day').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Reset sample' }).click();
    assert.equal((await diary(p, 'own')).entries.length, 2);
    return p;
  }],
  ['no swap fits: manual choice is offered', async () => {
    const p = await sample();
    await btn(p, 'Profile and settings').click();
    await btn(p, 'Vegan').click();
    await btn(p, 'Soy').click();
    await btn(p, 'Gluten').click();
    await tab(p, 'Today');
    await btn(p, 'Replay Push A').click();
    await btn(p, 'Swap Chicken roti roll').click();
    await shows(p, 'No close match');
    await btn(p, 'Choose any other food').click();
    await p.getByLabel('Search foods').fill('chole');
    await p.getByRole('button', { name: /^Chole/ }).click();
    await btn(p, 'Use in plan').click();
    await shows(p, 'vs chicken roti roll');
    return p;
  }],
  ['kg and lb round trip, reset, export', async () => {
    const p = await sample();
    const before = JSON.stringify((await diary(p)).weighIns);
    await btn(p, 'Profile and settings').click();
    await btn(p, 'Pounds').click();
    await tab(p, 'Today');
    await shows(p, '164.9');
    await btn(p, 'Profile and settings').click();
    await btn(p, 'Kilograms').click();
    assert.equal(JSON.stringify((await diary(p)).weighIns), before);
    await btn(p, 'Export this diary').click();
    assert.equal(JSON.parse(await p.getByLabel('Exported data').inputValue()).diary.kind, 'sample');
    const [dl] = await Promise.all([p.waitForEvent('download'), btn(p, 'Save file').click()]);
    assert.match(dl.suggestedFilename(), /waykau-sample\.json/);
    await btn(p, 'Close').click();
    await tab(p, 'Food');
    await btn(p, 'Log Whey protein').click();
    assert.notDeepEqual(await totals(p), [1260, 72]);
    await btn(p, 'Profile and settings').click();
    await btn(p, 'Reset sample day').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Reset sample' }).click();
    assert.deepEqual(await totals(p), [1260, 72]);
    return p;
  }],
  ['unreadable and blocked storage', async () => {
    const p = await open();
    await p.evaluate(() => { localStorage.setItem('setreplay:v1:meta', '{"workspace":"own"}'); localStorage.setItem('setreplay:v1:own', '{oops'); });
    await p.reload();
    await shows(p, 'Started fresh.');
    assert.equal(await p.evaluate(() => localStorage.getItem('setreplay:v1:own:unreadable')), '{oops');
    const q = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await q.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    const r = await q.newPage();
    await r.goto(URL_);
    await btn(r, 'Try the sample day').click();
    await shows(r, 'Not saving.');
    await q.close();
    return p;
  }],
  ['sheet focus: trap, Escape, return', async () => {
    const p = await sample({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    const opener = btn(p, 'Add food');
    await opener.focus();
    await p.keyboard.press('Enter');
    await p.getByRole('dialog').waitFor();
    for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); assert.ok(await p.evaluate(() => document.activeElement.closest('[role=dialog]') !== null), `focus left the dialog at tab ${i}`); }
    await p.keyboard.press('Escape');
    await p.getByRole('dialog').waitFor({ state: 'detached' });
    await p.waitForTimeout(50);
    assert.equal(await opener.evaluate((e) => e === document.activeElement), true);
    return p;
  }],
  ['QA: a plan stays true while meals are logged and removed around it', async () => {
    const p = await sample();
    await btn(p, 'Replay Push A').click();
    await btn(p, '20:00').click();
    await btn(p, 'Save plan').click();
    await btn(p, 'See the day').click();
    await btn(p, 'Edit plan').click();
    await btn(p, '21:00').click();
    await btn(p, 'Back, keep this preview').click();
    await shows(p, 'Unsaved changes to Push A');
    await btn(p, 'Log meal').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Log meal' }).click();
    await p.getByRole('button', { name: /Unsaved changes to Push A/ }).click();
    await shows(p, 'Logged, stays put');
    assert.match(await p.getByText('If you log it all').locator('..').innerText(), /1,680 kcal/); // M1
    await btn(p, 'Back, keep this preview').click();
    await p.getByRole('button', { name: /Chicken roti roll/ }).first().click();
    await btn(p, 'Remove from log (back to planned)').click();
    await btn(p, 'Edit plan').click();
    await btn(p, 'Update plan').click();
    let d = await diary(p);
    assert.deepEqual(d.plans[0].meals.map((m) => m.status), ['pending']); // M2
    await btn(p, 'See the day').click();
    await btn(p, 'Log meal').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Log meal' }).click();
    await btn(p, 'Cancel plan').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Cancel plan' }).click();
    await p.getByRole('button', { name: /Chicken roti roll/ }).first().click();
    await btn(p, 'Delete entry').click(); // M3
    await p.waitForTimeout(300);
    assert.equal(await p.getByText('Planned, not counted yet').count(), 0);
    assert.deepEqual(await totals(p), [1260, 72]);
    // M4: "Last time" is history, so adding and removing meals shows up as change
    await btn(p, 'Replay Push A').click();
    await btn(p, 'Link a meal').click();
    await btn(p, 'Choose any food').click();
    await p.getByLabel('Search foods').fill('whey protein');
    await p.getByRole('button', { name: /^Whey protein/ }).click();
    await btn(p, 'Use in plan').click();
    await btn(p, 'Remove Chicken roti roll').click();
    await p.waitForTimeout(300);
    assert.match((await p.getByRole('row', { name: /Calories/ }).innerText()).replace(/\s+/g, ' '), /420 .*-300/);
    return p;
  }],
  ['QA: numbers, portions, weigh-in dates and empty days', async () => {
    const p = await sample();
    await tab(p, 'Food');
    await btn(p, 'Search foods').click();
    await btn(p, 'Calories only').click();
    await p.getByLabel('Calories', { exact: true }).fill('1,200');
    await btn(p, 'Log it').click();
    assert.deepEqual(await totals(p), [2460, 72]); // M7
    await btn(p, 'Search foods').click();
    await btn(p, 'Build a meal').click();
    await p.getByLabel('Meal name').fill('Plate');
    await p.getByLabel('Add ingredients').fill('roti');
    await p.getByRole('dialog').locator('ul button').first().click();
    await btn(p, 'Save meal').click();
    await p.waitForTimeout(300);
    const clear = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return [0.1, 0.5, 0.9].every((f) => e.contains(document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2))); });
    assert.equal(await clear(btn(p, 'Log this')), true); // M9
    assert.equal(await clear(btn(p, 'Close')), true);
    await p.getByLabel('Portions', { exact: true }).last().fill('-2');
    assert.equal(await btn(p, 'Log this').isDisabled(), true); // m7
    await btn(p, 'Close').click();
    await btn(p, 'Type a meal').click();
    await p.getByLabel('Your meal').fill('1000000 eggs');
    await btn(p, 'Read my meal').click();
    assert.equal(await btn(p, 'Check the amounts first').isDisabled(), true); // m5
    await btn(p, 'Close').click();
    await btn(p, 'Next week').click();
    assert.equal(await btn(p, /Mark this day complete/).isDisabled(), true); // M10
    await tab(p, 'Today');
    await btn(p, 'Go to today').click();
    await btn(p, 'Log weight').first().click();
    await p.getByLabel('Weight in kg').fill('74.1');
    await p.getByLabel('Time', { exact: true }).fill('');
    await btn(p, 'Save weight').click();
    await shows(p, 'Choose a time');
    await p.getByLabel('Date', { exact: true }).fill('2026-12-19');
    await shows(p, 'This replaces the 75.0 kg'); // m6
    await btn(p, 'Replace weight').waitFor();
    return p;
  }],
  ['QA: focus, titles and messages follow the keyboard', async () => {
    const p = await sample({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    const at = () => p.evaluate(() => document.activeElement.textContent);
    const press = async (l) => { await l.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); };
    await press(btn(p, 'Replay Push A'));
    assert.equal(await at(), 'Replay Push A');
    assert.equal(await p.title(), 'Replay · Waykau');
    await press(btn(p, 'Save plan'));
    assert.equal(await at(), 'Plan saved');
    await press(btn(p, 'See the day'));
    assert.equal(await at(), 'Hi, Sam');
    await press(btn(p, 'Log meal'));
    await press(p.getByRole('dialog').getByRole('button', { name: 'Log meal' }));
    await p.waitForTimeout(1000);
    assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'BODY');
    await press(btn(p, 'Start Push A'));
    assert.equal(await at(), 'Push A');
    const [a, b] = await p.evaluate(() => [document.querySelector('main[data-route=workout] > div'), document.querySelector('[aria-label="Weight"]').closest('.fixed')].map((e) => e.getBoundingClientRect().x));
    assert.ok(Math.abs(a - b) <= 1, `log panel at ${b}, content at ${a}`); // m10
    await press(p.getByRole('navigation').getByRole('button', { name: 'Food', exact: true }));
    assert.equal(await at(), 'Food');
    assert.equal(await p.getByRole('heading', { level: 1, name: 'Food' }).count(), 1);
    return p;
  }],
  ...[320, 390, 768, 1440].map((width) => [`no overflow, named controls and 24px+ targets at ${width}px`, async () => {
    const p = await sample({ viewport: { width, height: 800 } });
    await planBowl(p);
    const check = async (r) => {
      await p.waitForTimeout(300); // let the outgoing screen finish fading
      const bad = await p.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}`);
        for (const b of document.querySelectorAll('button,[role=slider],a')) {
          const c = b.getBoundingClientRect();
          if (!c.width) continue;
          if (!(b.getAttribute('aria-label') || b.textContent).trim()) out.push(`unnamed ${b.outerHTML.slice(0, 80)}`);
          if (c.height < 24 || c.width < 24) out.push(`small ${b.textContent || b.ariaLabel} ${c.width}x${c.height}`);
          const scroller = b.closest('.overflow-x-auto');
          if (!scroller && (c.right > innerWidth + 1 || c.left < -1) && !b.closest('[aria-hidden]')) out.push(`offscreen ${b.textContent}`);
        }
        return out;
      });
      assert.deepEqual(bad, [], r);
    };
    await check('replay');
    await btn(p, 'Save plan').click();
    await check('saved');
    await btn(p, 'See the day').click();
    await check('today');
    for (const t of ['Food', 'Train', 'Progress']) { await tab(p, t); await p.waitForTimeout(400); await check(t); }
    await btn(p, '30 days').click(); await check('30 days');
    await btn(p, 'Day').click(); await check('day');
    await p.goto(`${URL_}#profile`); await p.waitForTimeout(400); await check('profile');
    await tab(p, 'Train');
    await btn(p, 'Start Push A').click(); await p.waitForTimeout(400); await check('workout');
    await btn(p, 'Log 40 kg × 10').click(); await check('rest');
    return p;
  }]),
];
// Independent browser contexts, a few at a time.
const queue = [...suite];
await Promise.all(Array.from({ length: 4 }, async () => { for (let t; (t = queue.shift());) await test(...t); }));
await browser.close();
for (const [ok, n, ms, err] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${n} (${ms} ms)${err ? `\n      ${err}` : ''}`);
const failed = results.filter((r) => !r[0]).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
