# Waykau

Previously called SetReplay, then briefly Wayro. The original plans in `docs/`, the QA report and the browser storage keys keep the SetReplay name.

A gym and calorie log that can replay a training day. Move the workout and the meals linked to it move too.

This is a clickable prototype: a static React app that keeps everything in the browser. There is no account, server, paid API or live AI. All sample foods, weights and lifts are fictional.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
```

```bash
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks and writes the static site to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173 |
| `npm run build:single` | Writes one self-contained HTML file to `dist-single/` |
| `npm test` | Domain tests |
| `npm run test:e2e` | Acceptance run against `npm run preview` (needs Playwright, see below) |

Playwright is not a dependency. To run the acceptance suite on a new machine: `npm i -D playwright && npx playwright install chromium`.

## Host it

`dist/` is a plain static site with relative paths and hash routing, so it needs no rewrite rules.

- **Netlify, Vercel, Cloudflare Pages**: build command `npm run build`, output directory `dist`.
- **GitHub Pages, S3 or any web server**: upload the contents of `dist/`. Sub-paths work.

Hosting shares the app, not the diary. Each visitor's data stays in their own browser and does not sync between devices.

## Build the Android app

`android/` is a Capacitor project that puts the same build inside an Android app (Android 8 and newer). It needs Node 24, JDK 21 and an Android SDK with platform 37 (`ANDROID_HOME` set).

```bash
npm run android
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`. It is a **debug build** for testing on your own phone. Google Play needs a signed release bundle, and the signing key must never be committed.

What differs from the browser (`src/app/native.ts`): Back closes an open sheet before leaving a screen, export opens the share sheet, and the status bar follows the theme. Cloud backup and device transfer are switched off because the diary is health information, so uninstalling the app deletes it.

The application id is `io.github.ibraheemchand.fitnessapp`. It does not contain the product name, so the name can still change. It cannot change after a first Play release.

## Two-minute walkthrough

1. **Try the sample day.** Today shows 1,260 kcal and 72 g of protein.
2. **Log weight**, enter 74.6. The seven-day average reads 75.0 kg from five readings.
3. **Replay Push A.** Drag the workout (or tap 20:00). The roll moves from 16:30 to 18:30. Nothing is counted.
4. **Swap meal** and choose the paneer and dal bowl: +20 kcal, -2 g protein. **Save plan.**
5. In Food, **Log meal**. The day becomes 1,700 kcal and 102 g. Set it to half a portion (1,480 and 87), then Undo.
6. In Train, **Start Push A**. Log the warm-up, then bench 60 kg × 9. Log the other two lifts and finish.
7. **Save with meals**, then preview next Tuesday. The bowl comes with it, as a plan.
8. Open **Progress**. Weight, food and strength have all updated.

Profile, then **Reset sample day** starts it again. Your own diary is stored separately and is not touched.

## Architecture

```
src/contracts/   Shared types. Every feature reads and writes these shapes
src/core/        actions (all mutations), calc (all totals), match, parser, insights, storage, store
src/fixtures/    Food and exercise lists, the frozen sample diary
src/ui/          Controls, sheet, charts, rings, motion
src/features/    food, train, replay, progress
src/app/         Shell, routing, onboarding, Today, settings
```

Rules the code holds to:

- **Plans and records are separate.** Totals come only from `entries`. A planned meal lives in `plans` until it is confirmed.
- **One plan item, one record.** The entry id is derived from the plan item id, so repeated taps update instead of adding.
- **Replay copies.** A draft gets fresh ids and never writes to the source session. Pending meals store an offset from the workout; logged meals store the time they were eaten.
- **One write path.** Screens call `act(recipe)`. That saves, and provides Undo.
- **Compare like with like.** Only the first working set, only at the same load. A first entry is a baseline, not a record.

To add Supabase or Firebase later, replace `src/core/storage.ts` (load, save, clear) and send `act` recipes through a sync queue. Ids are already unique strings. Conflict handling would be new work.

## Simulated or simplified

- "Type a meal", protein ideas, swaps and the weekly summary are local rules, not an AI model.
- Food values are rounded samples for about 70 foods. They have not been checked by a nutritionist.
- Reminders and rest alerts work only while the app is open. There are no push notifications.
- The sample diary is frozen on Tuesday 22 December 2026 so the walkthrough always gives the same numbers.

## Before a real release

- Test with real lifters. Whether Replay beats saved meals plus saved workouts is the open question, and nothing here answers it.
- A verified food database, and barcode lookup if testers ask for it.
- Accounts, encrypted sync, and backup. Browser storage can be cleared by the browser or the user.
- A signed Android release, background timers and real notifications.
- Privacy policy, Play health declaration and data safety forms, plus legal review for health data in each market.
- A check with screen reader users, and tests on physical phones.

Waykau is not a medical device. Nutrition values are estimates.
