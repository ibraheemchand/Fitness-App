# SetReplay | Clickable prototype build plan

## 1. One gym day, four connected features

Build a mobile web prototype that lets a lifter repeat a familiar workout, adjust its meals, record what happened and see the whole day in one place.

### The day we want to demonstrate

- **Today** | Breakfast and lunch total 1,260 kcal and 72 g protein. Add a weigh-in and open last Tuesday’s Push A.
- **Replay** | Move training from 18:00 to 20:00. A linked meal shifts from 16:30 to 18:30. Swap the dish, then confirm what was eaten.
- **Progress** | After logging the meal and workout, show 1,700 kcal, 102 g protein, a seven-day weight average of 75.0 kg and one more bench rep at 60 kg.

### The decision this prototype should answer

Does linking meals to a routine make the next gym day easier to plan than opening a saved workout and saved meals separately? Keep both paths available so testers can compare them.

### Scope and format

Deliver a phone-sized, responsive web app that also works on a laptop. Use fictional data, editable forms, live totals, a working timer and linked charts. Include a guided sample day and a clean start. Keep the sample separate from the blank diary.

> **Prototype boundary** | Use local storage and a small food library. Leave accounts, cloud sync, live AI, payments, wearables and Play Store packaging for later. All food values and weights are fictional examples.

## 2. Screens and navigation

Use four persistent tabs. Open Replay from Today, a saved routine or a completed session. Keep the active workout accessible from every tab so the lifter can check food between sets.

| Screen | What the tester can do | What changes elsewhere |
| --- | --- | --- |
| Welcome | Choose Try sample day or Start empty. Pick kg or lb, an optional cut, bulk or maintenance goal, and optional calorie and protein targets. | Today uses their settings. Empty screens offer a first action, such as Add a meal or Create routine. |
| Today | Change day, see confirmed calories and protein, enter weight, open Replay or resume a workout. Show scheduled items below the totals. | Tapping a number opens its source entries. A quick entry uses the same form as the relevant tab. |
| Food | Search foods, choose recent meals, edit portions, save a custom meal and log, skip or undo. Show carbs and fat in details. | The food diary, Today and Progress read the same confirmed entries. A user can mark a diary day complete. |
| Train | Build a routine or start Push A. Add exercises, log warm-up or working sets, change kg and reps, run or skip rest, add cardio minutes and finish. | Today shows session status. Finishing updates lift history and offers Save with meals. Previous sets appear as editable hints. |
| Replay | Choose a completed session and linked meals. Preview a new date and time, swap dishes, change portions, remove items or cancel. | Save one draft day. Food shows planned meals and Train shows the scheduled routine. Only confirmed items affect history. |
| Progress | Switch between 7 and 30 days. Tap a date for its meals, sets and weight. Edit a weigh-in or compare the same lift across sessions. | A correction updates the trend and Today. Reopen a past session to create a new Replay without changing its history. |
| Settings | Change units or targets, hide weight, export the current diary or reset the demo after confirmation. | Unit changes preserve values. Reset restores the fictional day without clearing the separate blank-start diary. |

### Interaction design

Reuse the deep green and lime from the first Replay concept. Give Planned, Logged and Skipped distinct words and icons. Keep Save and Undo within thumb reach. Preserve unfinished work on Back, tab changes and reload.

> **First-use route** | From an empty diary, log a meal, create a routine, complete a set and finish. Choose Save with meals, select the meal and preview the next session. The feature must work without sample history.

## 3. Walkthrough and expected results

Use a fixed sample Tuesday and the preceding Tuesday. Let the tester complete the whole day in a few minutes without waiting for real clock times.

| Step | Tap or edit | Expected result |
| --- | --- | --- |
| 1. Check in | Choose Try sample day. Tap Log weight and enter 74.6 kg. | Today shows 74.6 kg. Progress shows a 75.0 kg average from five readings over seven days. |
| 2. Plan | Tap Replay Push A. Set today’s start to 20:00 instead of 18:00. Preview the changes. | The planned roll moves from 16:30 to 18:30. Today stays at 1,260 kcal and 72 g protein. Last Tuesday is unchanged. |
| 3. Swap | Choose Swap meal. Replace the roll (420 kcal, 32 g) with a paneer and dal bowl (440 kcal, 30 g). Tap Save plan. | Show +20 kcal and -2 g protein relative to the roll. The bowl is planned. No calories or completed sets have been added. |
| 4. Eat | In Food, tap Log meal and confirm one bowl. Edit it to half a portion, then undo that edit. | Full portion gives 1,700 kcal and 102 g protein. Half gives 1,480 kcal and 87 g. Undo restores the full portion. |
| 5. Lift | Start Push A. See last week’s 60 kg × 8 and log 60 kg × 9 today. Skip rest, record the remaining exercises and finish. | Today shows one finished workout. Progress shows one more rep at 60 kg. The workout leaves food totals unchanged. |
| 6. Review | Open Progress, tap Tuesday and inspect the meal, workout and weight. Select Save with meals on the finished session. | The next preview offers the bowl and today’s routine. It never copies a weigh-in or marks a future meal or set complete. |

### Reproducible sample data

- **Food** | Breakfast is 480 kcal and 28 g protein. Lunch is 780 kcal and 44 g. Include a tuna sandwich (405 kcal, 33 g) as a second swap.
- **Weight** | Use 75.4, 75.2, missing, 75.0, missing, 74.8 and 74.6 kg in date order. Average only the five measured days. Seed earlier history for the 30-day chart.
- **Training** | Use bench press, shoulder press and triceps pushdown. Seed one previous working set per exercise. Compare the first working set for the same movement, equipment and load.

> **Keep the comparison honest** | Show the meal and the extra rep together. Avoid attributing the performance change to the meal.

## 4. Build sequence and release checks

Estimate five to seven working days for one developer to build and test the browser prototype. Start with a shared diary so every screen reacts to the same actions.

| Stage | Implementation | Ready when |
| --- | --- | --- |
| Day 1 | Build the mobile shell, date selector, navigation, sample data, local persistence and reset. | A tester can switch dates and tabs, reload and return to the same day. |
| Day 2 | Connect Food and weight entry to Today. Add portion controls and the weight chart. | Edits, deletion and Undo update all totals and the seven-day mean immediately. |
| Day 3 | Add routine editing, previous sets, rest timer, workout resume and the completion screen. | Switching tabs during a set preserves the workout and the timer. |
| Day 4 | Connect Save with meals, Replay preview, rescheduling, swaps and confirmation. | The sample and blank-start paths both create a reusable training day. |
| Day 5 | Finish Progress, settings, export and empty states. Test on a phone and laptop. | Every visible action works. The sample can be reset and repeated without stale data. |
| Days 6-7 | Observe five gym-goers, repair confusing interactions and rerun the same tasks. | Deliver the runnable prototype, source files, test notes and a short demo script. |

### Rules that protect the diary

- **Shared diary** | Use HTML, CSS and JavaScript. Give each diary entry a stable ID. Link each plan item to at most one confirmed entry. Derive all totals from the same records.
- **Safe rescheduling** | Store each meal’s time relative to the workout. Shift only pending items, including across midnight. Canceling a plan preserves confirmed entries. Double taps, reloads and repeated saves must create no duplicates.
- **Meal matching** | Search a small saved library with aliases such as dal and daal. Respect exclusions, then offer meals within 50 kcal and 5 g protein of the original. Offer manual entry if nothing fits.

### Usability test

Give five lifters the same changed gym day. Alternate which route they try first. Time Replay and separate food and workout planning. Ask what has been counted before they confirm the meal.

> **Proposed pass criteria** | At least four of five finish without help and correctly distinguish planned from logged. Aim for a 25% median time saving with Replay. Require zero duplicate records or changes to prior history.
