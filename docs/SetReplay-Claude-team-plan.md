# SetReplay | Multi-agent development plan for Claude

## Start the build

You are the lead developer responsible for delivering one working prototype. Read the SetReplay feature guide, prototype plan and any screen references attached to this project. Use the previous design prompt where available. Treat this document as your implementation brief. Make routine engineering decisions, build the app, verify it and hand it over. A written plan alone does not complete this task.

The central question is whether lifters can plan a changed gym day faster by reusing their routine and meals together. Support the ordinary workflow of choosing a workout and logging meals separately, too.

### Choose the execution mode once

- If named Claude Code subagents are available, use the roles below. If generic delegation is available, pass each worker its brief, the accepted interfaces, sample data and relevant design decisions. Do not assume workers can read chat attachments.
- If the host only supports one session or artifact, implement these responsibilities sequentially in one working app. Say which mode you used. Never imply a separate agent ran unless it actually did.
- Keep at most three specialists active at once. The lead owns integration and assigns corrections. Avoid nested delegation, duplicated builds and repeated reviews of the entire repository.

## Team ownership

The main Claude session is the **lead**. Own the project scaffold, dependencies, router, welcome flow, Today, settings, global wiring, release build and deployment notes. Keep one lockfile and one navigation shell. Lead-owned paths include src/app/, setup files and shared type declarations in src/contracts/.

| Specialist | Sole writing area | Deliverable |
| --- | --- | --- |
| sr-design | src/ui/, src/theme/ | Product design and motion |
| sr-diary | src/core/, src/fixtures/ | Shared diary and calculations |
| sr-food | src/features/food/ | Food and calorie tracking |
| sr-train | src/features/train/ | Workout logging |
| sr-replay | src/features/replay/ | Training Day Replay |
| sr-progress | src/features/progress/ | Body weight and progress |
| sr-qa | tests/e2e/, tests/acceptance/, reports/ | Independent QA and accessibility |

These paths are defaults for a new project. Map them onto existing conventions when needed. In a single artifact, give each role a separate component or module. A worker may read across boundaries. Only the owner changes its assigned area. Send shared contract changes back to the lead before changing consumers.

## Build order

### Phase 0 / Lead establishes the foundation

Inspect the existing project. Preserve working code and user changes. For a new project use React, TypeScript and a lightweight static build with a compatible motion and chart library. Reuse existing dependencies where possible. Use the preview host’s supported equivalents when needed.

Define exported types for meals, confirmed food entries, workout sessions, sets, weigh-ins, replay templates and scheduled items. Document the action signatures and one example of each record. Define props for the shared controls, the food picker, workout start and finish, date selection and the weight editor. Give every worker the same interface version.

**Exit check** — The shell opens, all four tabs route correctly and the interface definitions compile. When the host has no compiler, check the equivalent preview and report what was verified.

### Phase 1 / Run design, diary and QA together

1. **sr-design** delivers shared controls and the motion system.
2. **sr-diary** delivers local data, calculations and the two independent starting states.
3. **sr-qa** prepares acceptance cases from the walkthrough before the screens are implemented.

The lead connects onboarding, settings, date navigation and Today to the shared interfaces. Use four tabs named Today, Food, Train and Progress. Open Replay from Today, Train or an eligible historical session. Keep an active workout easy to resume from any tab.

**Exit check** — The sample Tuesday loads with 1,260 kcal and 72 g of protein. The empty diary has no sample entries. Resetting the demo preserves the empty-start workspace.

### Phase 2 / Run food, training and progress together

1. **sr-food** builds the diary and reusable meal picker.
2. **sr-train** builds the live set logger and completion flow.
3. **sr-progress** builds weigh-ins and charts from the same records.

The lead connects every feature to Today. Wire the ordinary workout and meal workflow before Replay. Run focused tests after each handoff and integrate compatible changes without rewriting unrelated work.

**Exit check** — A meal edit updates Today and Progress once. A workout survives switching to Food. A weigh-in changes the trend. A blank-start user can finish a workout and select a meal.

### Phase 3 / Integrate the signature feature

Assign **sr-replay** the integrated picker, training callbacks and stored history. The lead wires Replay entry points and ensures a saved plan appears in Food, Train and Today. Have **sr-design** review the real screens and fix only shared styling or motion issues. The lead resolves cross-screen defects.

**Exit check** — Complete the entire walkthrough below. Compare the original Tuesday with the saved copy. Only pending items move. The performance comparison uses actual completed sets.

### Phase 4 / Independent review and delivery

Have **sr-qa** run the integrated acceptance tests. Route each reproducible issue to one owner. The lead checks the production build, refresh behavior and preview, then reruns affected tests. Fix critical defects before sign-off. Report any remaining limitation and the exact verification still needed.

## Product and engineering rules

- Use a dark forest-green base, restrained lime accents, readable type, clear spacing and consistent icons. Give Today a calm hierarchy, Train large one-handed controls and Replay a timeline. Keep the same visual language throughout. Provide a light theme and support reduced motion.
- Use short transitions for navigation, rings, rest timers, saving sets, chart updates and confirmations. Reserve the most noticeable motion for the linked meal moving when gym time changes. Never block input while an animation finishes. Use visible status labels even when color is unavailable.
- Store planned items separately from completed entries. A stable ID links a plan item to at most one confirmed record. A preview never modifies history. A copied routine starts without completed sets. Never copy weight or add exercise calories to food intake.
- Keep the demo private and inexpensive. Use local browser persistence, a small fictional food catalog and optional rule-based text entry. Explain that hosting the app does not sync private diaries between devices. Use no paid AI, credentials, accounts, external health services or real user data for the prototype.
- Cloud-ready means a runnable preview and portable source that can be hosted as a static web app. Use the available project preview. Do not publish publicly, create paid infrastructure or transmit personal data. If a live preview is unavailable, supply a runnable project with exact local and hosting steps.
- Every active control must work. Test the existing app before replacing anything. Avoid placeholders, fabricated results, dead buttons and decorative metrics that never change.

## Specialist briefs

### sr-design / Product design and motion

Create theme tokens, app navigation components, typography, fields, portions and rep steppers, accessible dialogs, toasts, rings, chart styles and reusable motion components. Provide a compact component example or test using realistic data. Keep global resets scoped to the app. The lead wires up the routes.

Deliver one distinct visual direction. Use near-black forest green, a restrained lime accent, off-white type, generous spacing and clear numerical hierarchy. Design the light theme as well. Favor a single dominant action over a wall of cards. Use tabular numerals. Give every status text and a shape or icon. Ensure focus visibility, contrast, error states, keyboard access and comfortable touch targets.

Build a reusable timeline transition that follows a stable item ID. Give Replay the integration example. Define reduced-motion behavior, including final values without counting animations. In the review pass, inspect the real integrated views if possible. Fix shared component problems only and give screen-specific findings to the lead with sizes and reproduction steps.

### sr-diary / Shared diary and calculations

Implement the agreed typed interfaces and selectors. Keep local dates explicit, stable IDs, units in a canonical representation and full precision until display. Separate sample from empty-start workspaces. Implement local persistence with a schema version, safe recovery, a visible memory-only fallback, export, clear and sample reset. A running timer uses an end time. Handle supported environments without browser storage.

Persist snapshots of confirmed foods and sets. Provide atomic plan confirmation, undo, time shifts across midnight, cancellation, restart recovery and template creation. Derive totals only from confirmed records. Never overwrite history on Replay. Give the features one API for all mutations. Keep domain logic testable without UI.

Seed a fixed Tuesday, the previous Tuesday and 30 days of coherent history, with holes in the weight series. Implement the exact demo math in the team plan. Include tests for duplicate submissions, edits, undo, null nutrient fields, missing days, kg/lb round trips and plan changes after logging. Publish a short data fixture example for the lead.

### sr-food / Food and calorie tracking

Build meal groups, food search and recents, custom foods and recipes, portion editing, quick add, logging a planned item, skip, delete, undo and completion of a food day. Show calorie and protein totals first. Include ingredient and serving detail and handle unspecified nutrients. Respect dietary exclusions.

Create a compact fictional food catalog covering Pakistani, Indian, UK, US and EU examples. Include the sample roll, bowl and sandwich with the exact plan values. Match local aliases such as dal and daal. Provide a typed-text shortcut for known foods using explicit local rules. Ask the user to confirm quantities and resolve unknowns. Describe the shortcut accurately.

Export a meal picker for Replay and a tested pure matching function. Offer matches within 50 kcal and 5 g protein of the original portion, after exclusions. Order by familiarity and show deltas. Let the user choose manually if no candidate fits. Return a selected portion without mutating the diary until the caller confirms. Verify that Today and Food use the same record when logging a planned meal.

### sr-train / Workout logging

Implement exercise search by muscle group, editable Push/Pull/Legs and custom routines, previous set hints, warm-ups, working sets, reps, load, cardio minutes and a rest timer. Keep the main log action within reach of one thumb. Support undo and skip. Persist the active session and restore the timer using the shared end timestamp on resume.

Seed Push A using the core fixture for bench press, shoulder press and triceps pushdown. Record 60 kg for nine reps today after eight previously. Identify comparable working sets using movement, equipment and load. Do not count suggested sets or classify a normal first entry as a personal record without a baseline.

Export Start, Resume, Finish and Save with meals callbacks. Pass the real session ID and selected date to Replay. Show any skipped items when finishing. Test a switch to Food mid-rest, resume after reload, double Finish, undo and the empty-start path.

### sr-replay / Training Day Replay

Own the interaction that makes SetReplay distinctive. Allow choosing a completed routine and actual meals, saving a template and previewing it for another time or date. Offer an ordinary start without meal links as a baseline. Keep unsaved changes local to the preview. Use the shared food picker, session callbacks, motion primitives and diary actions.

Show before and after times. Move pending items when the workout changes. Animate their old and new positions, preserve keyboard focus and announce the final time. Each meal can be edited, swapped or removed. Display nutrition differences and a clear Save plan action. Make the distinction between planned and logged unmistakable.

Confirming a meal creates or updates one diary entry. Rescheduling never rewrites already logged times or weights. Ensure reopening a plan edits it, and a new copy for a different date receives fresh IDs. Test with the primary Tuesday example, a midnight crossover, partial completion and undo. Return the callback and route map to the lead.

### sr-progress / Body weight and progress

Provide one reusable weigh-in editor for Today and Progress. Permit optional tracking, dated entries, unit switching, edits and deletion. Graph 7 and 30 days from actual records. Average one reading per measured day, show the count and keep missing days distinct from zero. Include a readable data summary.

Show nutrition totals by day, averages on days marked complete, training volume, consistency and comparable strength changes. Make the selected day open its diary, workout and weight details and allow replaying a completed session. Keep edits connected to shared selectors. Distinguish correlations from causes.

Animate value updates without losing the selected date. Test the 75.0 kg five-reading average, hidden weight, empty history, half-portion changes, a same-load extra rep, a changed exercise and a changed load. Avoid claiming progress for incomparable sets.

### sr-qa / Independent QA and accessibility

First write a compact acceptance checklist from the team plan. Use stable role and accessible-name locators where possible. Work independently of production implementations. Run the agreed end-to-end checks after integration. Add tests or reports within your own paths only. Request any new testing dependency from the lead.

Inspect the actual application at narrow and wide widths with keyboard and reduced motion. Look for clipped controls, stale sums, missing transitions, incorrect focus, invalid unit conversions, unwanted external requests, exceptions and refresh failures. Exercise both seeded and empty paths, the changed gym time, repeated saves, midnight, cancellation, a meal logged before a move and restoring a session during rest.

For each failure include exact steps, expected and actual values, affected area and severity. Report blocked checks explicitly. Do not alter tests merely to pass or invent screenshots, timings, user feedback or deployment status. Rerun fixes and report remaining issues.

## One end-to-end test for the whole team

Use the same fixed Tuesday for every test. The following numbers are fictional fixtures. They are not nutritional or training recommendations.

| User action | Required result |
| --- | --- |
| Load the sample | Breakfast 480 kcal and 28 g protein plus lunch 780 kcal and 44 g gives 1,260 kcal and 72 g. |
| Log 74.6 kg | With 75.4, 75.2, missing, 75.0, missing, 74.8 and 74.6 kg, the seven-day average is 75.0 kg across five measured days. |
| Replay last Tuesday’s Push A at 20:00 instead of 18:00 | The linked meal moves from 16:30 to 18:30. Today's totals and historical records stay unchanged. |
| Swap a chicken roti roll for a paneer and dal bowl | Preview 420 kcal and 32 g becoming 440 kcal and 30 g. Show +20 kcal and -2 g. A tuna sandwich at 405 kcal and 33 g is another option. |
| Save twice, then confirm the bowl once | Only one plan and one food record exist for that item. Totals become 1,700 kcal and 102 g. |
| Change the bowl to half a portion and undo | Totals become 1,480 kcal and 87 g, then return to 1,700 kcal and 102 g. |
| Move training again after eating | The confirmed meal keeps its actual time. Only pending items shift. |
| Bench 60 kg for 9 reps after 8 previously | Show +1 rep for the same first working set. Switching tabs during rest and reloading preserve the session. |
| Complete Push A, review Progress and save with meals | One completed workout appears. The next preview can reuse the bowl and routine. The historical workout, weigh-in and food totals are unchanged. |

Also exercise a new diary from scratch, no matching swaps, cancellation, an overnight shift, skipped sets, kg/lb conversion, export and reset. Test at 320, 390, 768 and 1440 CSS pixels where supported. Check keyboard navigation, focus after dialogs, motion preferences and readable chart alternatives.

## Handoff and final response

Each specialist returns a short report listing changed paths, exported interfaces, checks run with real outcomes, and blockers needing the lead. Only the lead integrates the project, installs packages, resolves conflicts and prepares the final response.

Deliver a working preview or runnable source, build and hosting instructions, a two-minute walkthrough, results for the table above and a list of anything unverified. Separate simulated features from working ones. If testers have not actually used the app, describe usability results as pending.

**Begin implementation now.** Start with the shared contracts, then run the phases in order. Continue through integration and verification without stopping for routine design decisions.
