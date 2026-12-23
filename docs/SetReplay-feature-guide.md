# SetReplay | Calorie and strength tracking for gym-goers

Android product and feature guide · December 2026

## 1. Replay your gym day

**Keep the lifts. Adjust the meals.**

Save a workout with the meals you chose. Next time, move the start time, swap a dish and log what you actually did.

**Sample screen**

Push A moves from 18:00 to 20:00. Its planned chicken roti roll moves from 16:30 to 18:30. The meal is estimated at 420 kcal and 32 g protein. The last bench press set was 60 kg × 8. The user confirms each entry.

### Who it serves

Adult lifters who repeat routines, track calories and protein, and often change their gym time. Start with people who already keep a food diary and a gym log.

### What makes it different

Each routine remembers the meals a lifter links to it. Move Push A by two hours and its planned meals move too. If the usual meal is unavailable, choose a similar one.

### What to prove first

Can a lifter plan the next session faster than with saved meals and routines in separate lists? Watch whether they use Replay again without a prompt.

**First release decision**

Build one Android app with a food diary, a set logger, a weight trend and Training Day Replay. Pilot with two gym communities in Pakistan and India. Expand once lifters return for another session.

SetReplay is a working name. Sample meals, weights and timings illustrate the interface only. Lifters choose their own targets.

## 2. Where the app can stand out

Trackers already combine calories, workouts and coaching. The opportunity to test is how quickly a lifter can bring back a familiar day when plans change.

| Product | What the product advertises | Our design response |
| --- | --- | --- |
| [Hevy](https://play.google.com/store/apps/details?id=com.hevy) | Workout routines, rest timers, set history and progress charts. | Show the previous working set right beside today’s entry. Keep meals out of the way during a set. |
| [MyFitnessPal](https://play.google.com/store/apps/details?id=com.myfitnesspal.android) | Saved recipes and meals, workout logs, voice entry and meal scans. | Start with a named workout. Attach selected dishes to that workout so the user can replay both. |
| [BarbellFit](https://play.google.com/store/apps/details?id=com.appgenie.barbellfit) | Previous lifts, sets and reps alongside Indian food, calories and protein. | Demonstrate a late gym session and a meal swap in the first store screenshots. |
| [FitDost](https://play.google.com/store/apps/details?id=com.buzzcore.fitdost) | Pakistani food, Roman Urdu, workout plans and meal reminders. | Support local portions and names. Let people reuse their own recipe when a standard entry is a poor fit. |
| [MacroFactor](https://help.macrofactorapp.com/en/articles/381-how-does-macrofactor-workouts-integrate-with-macrofactor-nutrition) | Separate nutrition and workout apps share certain records such as body weight. | Keep the next workout and its meal plan editable in one place. |
| [FORM2](https://form2.fit/) | Training-day meals, familiar pre-workout foods and workout context. | Let the user pick a past session, move it and swap a meal. Explain every change before saving. |

Select a product name to open its listing or documentation. These are publisher descriptions. They cannot prove that a competing app lacks a feature.

### Why would someone switch?

A lifter who saves a meal and a workout separately still has to remember which went together and when. Replay keeps that context. Over time, each routine builds a shortlist of meals and swaps the lifter actually uses.

**If you already have an app on Google Play**

Compare your current app’s audience, first three screens and weekly use with Replay. If the same lifters would use both for the same task, add Replay to the current app. Google Play restricts [repetitive content](https://support.google.com/googleplay/android-developer/answer/9899034?hl=en).

## 3. How Training Day Replay works

A lifter trains chest, shoulders and triceps on “Push A.” Last Tuesday they ate a chicken roti roll at 16:30 and trained at 18:00. Today the gym slot is two hours later.

| Step | What the lifter does | What the app does |
| --- | --- | --- |
| 01  Save | Finish Push A. Choose one meal from the diary and tap “Save with routine.” | Store the selected meal 90 minutes before the session. Leave all other meals and weigh-ins unlinked. |
| 02  Replay | Pick Push A and change today’s workout to 20:00. | Move the proposed meal to 18:30. Keep the old diary intact. Leave today’s totals unchanged. |
| 03  Swap | The roll is unavailable. Choose another saved meal. | Show calories, protein and the difference from the roll. Let the lifter edit the portion or skip it. |
| 04  Log | Confirm the actual meal. At the gym, enter 60 kg for 9 reps. | Count each item once. Show 8 reps last time at the same weight. The extra rep is an observation. |

### The meal swap, in numbers

| Sample saved meal | Energy | Protein | Change from the roll |
| --- | --- | --- | --- |
| Chicken roti roll | 420 kcal | 32 g | Original meal |
| Paneer and dal bowl | 440 kcal | 30 g | +20 kcal, -2 g protein |
| Tuna sandwich | 405 kcal | 33 g | -15 kcal, +1 g protein |

Start with the lifter’s saved portions. Filter excluded foods first. For a pilot, offer meals within 50 kcal and 5 g protein of the original. Rank familiar matches first. If none fit, offer manual selection. Values depend on ingredients and portion size.

**What stays fixed**

If the user already ate, moving the workout leaves the meal alone. Canceling a workout removes only the selected plans. Keep actual entries and offer Undo. Never credit a meal for a stronger set.

## 4. What ships in version one

Organize the app around Today, Food, Train and Progress. Start with a usable diary and one repeatable gym day. Offer setup in small steps.

| Area | Build for the first beta | How to check it |
| --- | --- | --- |
| Today | Choose kg or lb, a routine and an optional goal such as a cut, bulk or maintenance. Let users set or skip calorie and protein targets. | A new user can try a sample Push A without signing up. Sample data stays separate from the real diary. |
| Food | Search, recent foods, custom recipes, servings and quick entry. Show calories and protein first, with carbs and fat in details. | Changing half a saved portion updates daily totals once. Missing nutrition values stay unknown. |
| Train | Custom exercises and routines. Log load, reps, warm-up or working set, optional effort, rest timer and cardio minutes. | Previous numbers appear as hints. A lifter can confirm a set in one tap and resume after closing the app. |
| Body weight | Optional dated weigh-ins, unit conversion and a seven-day mean of days with data. Display the measurement count. | A missed day never becomes zero. Editing a weight updates the trend. The user can hide weight entirely. |
| Replay | Link meals to a routine, move pending times, compare saved alternatives, then approve or skip each item. | Changing 18:00 to 20:00 shifts only pending meals. Reopening a replay creates no duplicate entries. |
| Progress | Show average protein on days marked complete, the weight trend and a chosen lift’s first working set. | Compare like movements, equipment and loads. Label missing context and keep exercise calories out of intake totals. |
| Privacy | Keep the diary on device, offer export and local deletion. Make reminders optional and hide sensitive lock-screen text. | Test on airplane mode. Check backup settings and exports. Erasing the diary clears plans, reminders and logs. |

A weekly recap might say, “Average weight moved from 75.4 to 75.0 kg. Bench press held at 60 kg × 8 reps. You marked four days complete, averaging 112 g of protein on those days.”

**Defer until testers ask**

Hold off on a social feed, coaching chatbot, wearable sync, exercise videos and photo calorie estimates. Prioritize a barcode reader if packaged-food entry is the main reason people abandon the diary.

## 5. What the first version could cost

The app can replay workouts and compare saved dishes on the phone. Consider AI later if typing unfamiliar meals takes too long.

**1. Keep the core offline**

Use Kotlin, Jetpack Compose and Room for one Android app. Store plans separately from confirmed diary entries. Calculate meal times and nutrition totals locally. A simple website can host the privacy notice. Skip accounts, paid APIs and a custom server for the pilot.

**2. Spend time checking portions**

Begin with 100 frequently used foods or recipes and 30 lifts chosen by testers. Source basic ingredients from [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/) (CC0). For mixed dishes, record ingredients, oil, cooked yield and serving size. Label estimates. Let lifters correct and reuse their own portions.

**3. Test one optional AI shortcut**

Try “2 roti, 1 bowl daal, 2 eggs.” First match known names locally. If needed, ask permission to send only the reviewed phrase to a parser. It returns names, amounts and units. The diary looks up nutrition and asks the user to resolve uncertain matches before saving.

### Example monthly AI bill

| Scenario for 1,000 users | Requests per month | Model cost |
| --- | --- | --- |
| Offline pilot | 0 | $0.00 |
| Eight text imports each | 8,000 | $2.00 |
| Three imports per day for 30 days | 90,000 | $22.50 |

Each request assumes 400 input tokens and 100 total output tokens. At $0.25 and $1.50 per million respectively, Gemini 3.1 Flash-Lite costs $0.00025 per request at standard global rates. See [Google Cloud pricing](https://cloud.google.com/model-garden/pricing). Excludes hosting, retries, taxes, images and support. Recheck prices before use.

For cloud parsing, keep API keys on a server, cap requests, remove raw text from logs and keep manual entry available. Never send the full diary or use generated calorie values.

**A planning estimate for one developer**

Allow 30 to 45 developer-days for an offline beta. At an illustrative $100/day, that is $3,000 to $4,500 in labor. The [Play registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) fee is US$25 once for a new account. Budget separately for food review, design, devices, translation, privacy review and ongoing fixes.

## 6. Start with two gym communities

Recruit one group in Pakistan and one in India if you can reach both. A shared English version with local food names is a manageable first test. Access to repeat testers matters more than launch order.

| Market | What to adapt | What to test in the gym |
| --- | --- | --- |
| Pakistan | Roman Urdu and English food search. Support roti by piece, daal by bowl, and a saved serving of chicken karahi. | Can a lifter enter a home meal and reuse a different portion without searching again? |
| India | Hinglish aliases, katori sizes, paneer, eggs, soy and dal. Keep dietary choices editable. | Can vegetarian and mixed-diet lifters each find a relevant swap among their saved dishes? |
| United States | Support lb, oz, cups and label servings alongside metric units. Include wraps, oats and saved shakes. | Do lifters need barcodes more than typed food shortcuts? Test common packages first. |
| United Kingdom | Offer kg, grams and optional stone/lb for body weight. Include pack sizes and common meal deals. | Does the same workout replay work for a meal from a shop and a dinner at home? |
| European Union | Select one country from actual tester demand. Localize the language, portions, decimal format and food labels there. | Can testers reuse their own foods? Check translations with local lifters before adding another country. |

### How to get the first repeat users

Ask two trainers to demonstrate a familiar routine and a changed gym time. Give each gym a sample Push A day that contains no member data. Record where lifters get stuck. Use a short screen recording of the same change for the store listing.

**What could people pay for?**

Keep food, weight, workouts, export and one active Replay template free. Test a one-time unlock for unlimited templates, longer comparisons and advanced swap filters. Test local prices separately. Only offer a subscription if recurring services prove valuable.

## 7. Will lifters replay a second day?

Test a real decision before building a large food library. Recruit 20 adult Android users who already record food and repeat one lifting routine at least weekly.

**1. First, watch five lifters plan a changed workout**

Use a sample day and ask them to move the gym session from 18:00 to 20:00, replace the meal, and record one set. Ask what has been counted so far. If people mistake plans for logs, fix the labels before the beta.

**2. Then build in three passes**

Allocate 10 to 15 developer-days to food, weight and workout logs. Use 8 to 12 for Replay, offline swaps and rescheduling. Reserve 12 to 18 for testing, accessibility, export, privacy controls and release preparation. These are estimates for an experienced Android developer.

**3. Run a 14-day product pilot**

Have each participant plan two similar days, once with independent saved routines and meals and once with Replay. Reverse the order for half. Time both tasks. Let users choose freely on the next occasion. Collect opt-in counts and timings without meal names or body weights.

### Decide using behavior

| Measure | Proposed threshold | If it misses |
| --- | --- | --- |
| Activation | At least 14 of 20 save a real routine and link a meal in week one. | Simplify setup. Offer “Save with routine” from the logged meal. |
| Speed | Median time saving of at least 25% per person against the separate lists. | Remove steps. If ordinary favorites are just as fast, reconsider Replay. |
| Voluntary return | At least 8 of 20 voluntarily reuse a saved day and confirm both a meal and a set in week two. | Ask why. If users only repeat meals, test a simpler food-first product. |
| Trust | Zero silent double counts or changes to previously confirmed history. | Block release until fixed. Retest edits, time shifts and app restarts. |

**When to expand**

These are proposed thresholds for this pilot. If it passes, repeat it with another gym. Add AI only if a timed comparison shows less work with no increase in uncorrected food entries.

## 8. Show the benefit in the listing

Use the first screenshots to demonstrate a changed workout, a meal swap and a confirmed set. Make clear which items are planned and which ones the lifter logged.

**Working title (28/30)**

SetReplay: Gym & Calorie Log

**Short description (74/80)**

Replay your workout and meals. Swap foods, log sets and track your weight.

Check brand availability and Google’s [listing limits](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en). Pair actual screens with captions such as “Move gym time”, “Swap today’s meal” and “Compare sets with last week”.

### Before submitting an Android phone app

**1. Check account and test access**

For a personal Play account created after November 13, 2023, Google requires at least 12 testers continuously opted in to a closed test for at least 14 days before applying for production access. Verify the [testing criteria](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). A product pilot alone does not grant access.

**2. Declare the health features**

Complete the [health declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en) for Activity and Fitness plus Nutrition and Weight Management. In the full description, include the [health policy](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en) disclaimer below. Remind users to seek professional medical advice in the app as well.

**3. Explain data use and deletion**

Link a public, non-editable, non-geofenced HTML privacy policy in Play Console and the app. Complete [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) for the actual build, including third-party libraries and any AI transfers. If users can create accounts in the app, support [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) in the app and online.

**4. Review the release build**

Verify the current [target API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en) in Play Console and complete the [app review](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en) forms. Test offline use, font scaling, unit conversion and undo. Check local privacy obligations in each market, including [UK guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/) and [EU guidance](https://commission.europa.eu/law/law-topic/data-protection/rules-business-and-organisations/legal-grounds-processing-data/sensitive-data_en) on health data, before expanding.

**Suggested disclaimer for the full store description**

SetReplay is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Consult a healthcare professional for medical advice, diagnosis or treatment. Nutrition values are estimates.
