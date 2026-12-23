# SetReplay QA report

Independent review of a frozen copy of `dist/` (bundle `index-nr9xdk02.js`), driven with Playwright Chromium. It covers what `tests/e2e/walkthrough.mjs` does not. The walkthrough itself was not re-run.

**Result: no critical defects, 11 major, 12 minor.** No console errors, page errors or external requests appeared in any completed run.

Setup note: Vite refused a second preview while the lead's was running on 4173, so the frozen copy was served on port 4199 by a plain static file server. The files are the same.

## What was checked

| Area | Checks | Outcome |
| --- | --- | --- |
| Replay | Several linked meals, including one after the workout; 00:00 and 23:45 | Offsets correct across midnight, no overflow |
| Replay | Dragged 900 px each way with a mouse | Moved to 03:15 and 23:45, saved in the draft |
| Replay | Meal logged or un-logged while a preview is open | **Fail: M1, M2** |
| Replay | Cancel plan, then un-log its meal | **Fail: M3** |
| Replay | Remove or add linked meals | Plan correct, comparison table **fails: M4** |
| Replay | Skipped meal in an edited plan; plan with no meals | Pass |
| Replay | Change plan date, second plan for the same day, past date | Pass: clash warning shown, past date blocked |
| Replay | Browser back/forward, Cancel then Undo | Pass, draft restored |
| Replay | Same source replayed twice; second unsaved draft | **Fail: m1, m2** |
| Workout | Skip, bring back, undo set, add set and warm-up, remove and undo exercise, exercise with no history | Pass |
| Workout | Rest shortened to zero; rest expiring on Food after a reload | Pass |
| Workout | Discard and Undo; finish with no sets; finish with a warm-up only | Pass; no sets offers discard only |
| Workout | Second workout at the same date and time | **Fail: M5** (records are correct, comparison is not) |
| Workout | Workout shifted past midnight, Save with meals | **Fail: M6** |
| Workout | lb: 132.3 lb retyped over 60 kg | Pass, still the same load, +1 rep |
| Workout | Cardio and bodyweight | Logging passes, wording **fails: m3, m4** |
| Food | Blank carbs/fat, "333,3", negative, text, too large in New food | Pass; blanks show as unspecified |
| Food | "1,200" as a number | **Fail: M7** |
| Food | Built meal (saved values), grams mode, swipe to delete and Undo | Pass; saving a built meal hits **M9** |
| Food | Delete a custom food already logged | Pass, entry and total kept |
| Food | 21 typed meals | **Fail: M8, m5** |
| Weight | Blank, negative, text, too large, "74,6", future date, delete and Undo, lb edit | Pass, except blank time (m7) |
| Weight | Change the date of a reading | **Fail: m6** |
| Weight | Hide weight on Today, Food, Train, Progress (7, 30, day), summary | No leak in the sample; one leftover (m8) |
| Totals | Today, Food, Progress day and sources after a custom food, planned meal logged, then removed | Always agree (1,593 / 1,680 / 1,260) |
| Totals | Weight average on Today, Progress card and table | Agree, 75.0 kg from 5 readings |
| Totals | Averages use complete days only | **Fail for an empty day: M10** |
| Accessibility | Text contrast, 14 states in each theme at 390px | Dark: no failures. Light: one (m9) |
| Accessibility | Keyboard: tabs, replay, slider, swap, save, log meal, workout, finish | All operable; focus handling **fails: M11** |
| Accessibility | Chart alternatives | Arrow keys with spoken values, plus a Table view |
| Accessibility | 320px | No sideways scroll; one tight row (m12) |
| Accessibility | Text doubled at 390px | Some clipping (m11) |
| Visual | Main screens in light theme at 390 and 1440, dark at 320 | Clean apart from m10, m12 |

## Major defects

### M1. A meal logged while its plan is being edited still shows as planned, and is counted twice
- **Steps:** Sample, Replay Push A, 20:00, Save plan, See the day, Edit plan, 21:00, Back. Food, Log meal, confirm. Train, Edit plan.
- **Expected:** Roll shown as "Logged, stays put" at 18:30. "If you log it all" is 1,680 kcal.
- **Actual:** Roll shown as Planned at 19:30 with Swap and Adjust. Counted 1,680, "If you log it all" 2,100. Saving does keep the real record.
- **Area:** Replay. The draft's meal statuses are never refreshed: `src/core/actions.ts:47` (`confirmMeal`), `src/features/replay/ReplayScreen.tsx:116` and `:142`.

### M2. Un-logging a meal while its plan is being edited deletes it from the plan
- **Steps:** Save a Push A plan, log the roll, Edit plan, 20:00, Back. Food, open the roll, "Remove from log (back to planned)". Train, Edit plan, Update plan.
- **Expected:** Roll is planned again.
- **Actual:** Preview shows it as logged, and after Update plan the plan has no meals. No warning.
- **Area:** Replay data. `src/core/actions.ts:245-249` drops draft meals marked logged; `deleteEntry` at `:40` updates plans but not the draft.

### M3. Removing a logged meal from a cancelled plan brings it back as planned
- **Steps:** Save a Push A plan, log the roll, Cancel plan. Open the roll, "Remove from log (back to planned)".
- **Expected:** The entry is deleted, because the plan is gone.
- **Actual:** A Planned roll "with Push A" and "Planned, not counted yet" return for a cancelled plan. It can only be skipped or logged.
- **Area:** Plans. `src/core/calc.ts:30-34` (`plannedOn`) does not exclude cancelled plans; `src/core/actions.ts:44`; label at `src/features/food/sheets.tsx:39`.

### M4. "Last time" in Before and after is not what was eaten last time
- **Steps:** Replay Push A. Link a meal, Choose any food, Whey protein. Then remove the chicken roti roll.
- **Expected:** Last time stays 420 kcal for the roll. Change reflects both edits.
- **Actual:** Adding whey raises "Last time" by 120 although it was not eaten that day. Removing the roll lowers "Last time" by 420. Change is always 0.
- **Area:** Replay. `src/features/replay/ReplayScreen.tsx:114` sums the current meals' `original`; `src/core/actions.ts:213` sets a new meal's `original` to itself.

### M5. A second workout at the same date and time is compared with the wrong session
- **Steps:** Train, Start Push A without meals, bench 60 × 9, finish. Start it again, bench 60 × 9, finish.
- **Expected:** "Last time 60 kg × 9" and "Matched 9 reps".
- **Actual:** "Last time 60 kg × 8", suggests × 8, and reports "+1 rep at 60 kg" a second time, in the summary, Progress and strength table.
- **Area:** Training. `src/core/calc.ts:61` (`before`) compares date and time only, so ties are ignored. Every sample start without a plan is at 18:00 (`src/features/replay/open.ts:39`).

### M6. Save with meals leaves out a linked meal that falls on the other side of midnight
- **Steps:** Replay Push A, start time 00:45, save, start. Log the roll on Mon 21 Dec at 23:15. Finish, Save with meals.
- **Expected:** The linked roll is offered and ticked.
- **Actual:** Only Tuesday's breakfast and lunch are offered, both unticked.
- **Area:** Replay. `src/core/actions.ts:217` (`nearbyMeals`) reads only the workout's own date.

### M7. "1,200" is read as 1.2
- **Steps:** Food, Search foods, Calories only, Calories `1,200`, Log it. Also New food, and a workout weight of `1,000`.
- **Expected:** 1,200, or an error. The app itself writes thousands this way.
- **Actual:** Logs 1.2 kcal with no warning; the custom food saves as 1.2; the workout offers "Log 1 kg × 10".
- **Area:** Number entry. `src/core/units.ts:26` (`parseNum`) treats every comma as a decimal point.

### M8. Typed "1½ rotis" and "1 1/2 rotis" become half a roti
- **Steps:** Food, Type a meal, `1½ rotis`, Read my meal.
- **Expected:** 1.5 portions, 180 kcal.
- **Actual:** 0.5 portion, 60 kcal, with no "Check" note. `1.5 rotis` is correct.
- **Area:** Food parser. `src/core/parser.ts:41` multiplies consecutive numbers.

### M9. The "saved to your foods" message covers the Log this button
- **Steps:** 390 × 844. Food, Search foods, Build a meal, name it, add roti, Save meal.
- **Expected:** Log this can be tapped.
- **Actual:** The message covers the middle of the button for up to 7 seconds, with Undo over its right side. After New food it covers Edit food instead. On other tabs it covers the running-workout bar and its Resume button.
- **Area:** Shared UI. `src/ui/bits.tsx:14` (position, z-60); triggered at `src/features/food/Picker.tsx:108` and `:147`. `src/ui/Sheet.tsx:15` only clears messages when a sheet opens.

### M10. An empty day marked complete is averaged as 0 kcal
- **Steps:** With no food on 20 Dec, open Food on that date, Mark this day complete, open Progress.
- **Expected:** Not possible, or left out of the average.
- **Actual:** Daily average falls from 2,277 to 1,708 kcal. (Test set-up: that day's entries were removed from storage first.) Future days can also be marked complete.
- **Area:** Averages. `src/core/calc.ts:117-121`; `src/features/food/FoodScreen.tsx:88`.

### M11. Keyboard focus is lost when the screen changes or the opener disappears
- **Steps:** With the keyboard, press Replay Push A, Save plan, See the day, Start Push A, or Finish workout. Also log or remove a planned meal.
- **Expected:** Focus moves to the new screen's heading, or a sensible neighbour, and the change is announced.
- **Actual:** Focus drops to the page body each time. "Plan saved" is not announced. The page title is always "SetReplay", and Food has no h1. Focus is correct after swaps, slider moves and logging sets.
- **Area:** Accessibility. `src/app/App.tsx:81`, `src/ui/Sheet.tsx:46`, `src/features/replay/ReplayScreen.tsx:149`.

## Minor defects

| ID | Steps | Expected | Actual | Likely cause |
| --- | --- | --- | --- | --- |
| m1 | Save a Push A plan for today, preview Pull A, Back | Unsaved preview easy to resume | Today and Train do not mention it. Replaying Push A then replaces it (Undo offered) | `src/app/Today.tsx:90` |
| m2 | Preview Push A, Back. In its history, Save with meals and add the salmon, then Replay this day | New meal choice used | Old preview opens with only the roll | `src/features/replay/open.ts:22` |
| m3 | Log 10 min treadmill, finish | Cardio shown as done | "10 min" beside "No working set logged" | `src/core/calc.ts:80`, `src/features/train/sheets.tsx:28` |
| m4 | Weighted push-up with no added load, 10 reps, then 11 another day | "+1 rep" | "Most reps at 0 kg", "0 kg × 11", "+1 rep at 0 kg"; strength chart defaults to a flat 0 estimate | `src/features/train/sheets.tsx:25`, `src/features/train/SummaryScreen.tsx:40` |
| m5 | Type `chicken 150g`, `eggs x2`, `2 rotis with dal`, `1,5 rotis`; `1000000 eggs`; `no breakfast`; `mac and cheese` | Common forms read, silly amounts refused | First four unknown. A million eggs can be logged as 75,000,000 kcal. "No breakfast" gives black coffee. "Mac and cheese" also adds paneer | `src/core/parser.ts:31`, `:39-45`, `:50`; no upper limit at `src/features/food/Picker.tsx:199` |
| m6 | Open 21 Dec's weigh-in, type 74.1, change the date to 19 Dec, Update | Reading moves, or a warning | 19 Dec's 75.0 is overwritten without warning and 21 Dec stays. Moving to an empty day adds a second reading | `src/features/progress/weight.tsx:16`, `:29` |
| m7 | Log weight, clear Time, Save | Error message | Nothing happens. Similarly, Portions and Weight steppers ignore `-2` or `abc` and use the previous value | `src/features/progress/weight.tsx:28`, `src/ui/kit.tsx:106` |
| m8 | New empty diary, Hide body weight, Progress | No weight prompts | "a weigh-in" text and a Log weight button remain | `src/features/progress/ProgressScreen.tsx:77` |
| m9 | Contrast and focus indicators | WCAG AA | Skipped meal name in light theme 4.46:1 (needs 4.5). Date picker shows no visible focus. Unchecked box outlines about 1.3:1 in both themes (needs 3:1, calculated from the CSS) | `src/features/food/FoodScreen.tsx:31`, `src/ui/bits.tsx:81-83`, `src/ui/kit.tsx:156` |
| m10 | 1440px, start a workout | Log panel lines up with the workout | Panel is 116px left of the content (384-1056 against 500-1172) | `src/features/train/WorkoutScreen.tsx:132` |
| m11 | Tab to Replay Push A at 390px; double all text at 390px | Focused control visible, no clipping | Bottom bar covers most of the button. At double text, Train and Profile scroll sideways (419 and 444px), and weekday names and the Progress tab are clipped | `src/theme/index.css` (no scroll padding), `src/ui/bits.tsx:99`, `src/app/App.tsx:62` |
| m12 | Preview at 00:00 with a long day; 320px preview | Midnight marked; icons inside the card | Midnight date marker missing when the scale uses 2-hour steps from an odd hour. Bin icon touches the card edge at 320px | `src/features/replay/Timeline.tsx:78-90`, `src/features/replay/ReplayScreen.tsx:78` |

## Not checked

- Real phones, Safari and Firefox, and real screen readers. Findings come from Chromium and its focus and role data.
- Vibration, sound, and planned-meal reminders in a personal diary.
- Native date and time pickers. Values were set directly.
- Text doubling was simulated by scaling font sizes, not with a browser text setting.
- Contrast of text over gradients and chart lines was not measured precisely. The red confirmation button was calculated from its colours only.
- Swipe with a real finger; it was simulated with a mouse. Drag-to-close on sheets was not tried.
- Two tabs open at once, and midnight rollover in a personal diary.
- Usability with lifters remains pending. Nobody has tested the app for this report.

## Resolution (added by the build lead after the review)

The findings above describe the frozen build and are left as written. Fixes were checked by the build lead, not by the independent reviewer.

| Finding | Status | How it was checked |
| --- | --- | --- |
| M1, M2, M3, M4 | Fixed | Unit tests and the browser suite |
| M5, M6, M8, m2 | Fixed | Unit tests; M5 also run in the browser |
| M7, M9, M10, M11 | Fixed | Browser suite; M7 and M10 also by unit test |
| m1, m5, m6, m7, m10 | Fixed. m6 warns before replacing a reading and says the original stays | Browser suite or unit tests |
| m3, m4, m8, m9, m12 | Fixed | Run in the browser and inspected. The new contrast values were not measured again |
| m11 | Partly fixed. The focused button is clear of the bottom bar, and Train no longer scrolls sideways with doubled text | Still open with text doubled at 390px: the Progress tab label is clipped, and Profile scrolls sideways by 25px (was 54px) |
