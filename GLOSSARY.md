# Calorie & Protein Tracker

A read-only view of a personal nutrition workbook. It describes what the numbers mean, not how the dashboard is built.

## Logging

**Dish**:
An item in the **Dish Catalog** with nutrition values stated per **Serving**.
_Avoid_: Food, item, recipe

**Dish Catalog**:
The complete set of **Dishes** available to log, grouped by a category label taken verbatim from the workbook.
_Avoid_: Dish Master (in prose), master list

**Serving**:
The reference quantity a **Dish**'s calories and macros are stated for (for example "1 katori" or "1 piece"), with an optional weight in grams.
_Avoid_: Serving size (for the serving label itself)

**Portion**:
A multiple of a **Serving** eaten in one **Log Entry** (0.5 = half, 2 = double, 3.5 = three and a half). A logged nutrient amount equals **Portions** × the per-**Serving** value.
_Avoid_: Quantity, count, serving

**Meal**:
One of Breakfast, Lunch, Snack or Dinner, in that order. A meal label outside these four is kept and flagged with a **Data Warning**.
_Avoid_: Meal type

**Log Entry**:
One **Dish** eaten in one **Portion** at one **Meal** on one date.
_Avoid_: Row, food log item

**Daily Total**:
The sum of a date's **Log Entries** for each nutrient (calories, protein, fibre, carbs, fat).
_Avoid_: Day total, intake

**Logged Day**:
A date with at least one **Log Entry**. A date with only a **Tracked Body Metric** or **Strength Session** is not a **Logged Day**.
_Avoid_: Active day, tracked day

**Today**:
The viewer's current calendar date in their local timezone. Any other date is simply a date.
_Avoid_: Current day

## Weekly challenge

**Strength Session**:
A date whose `Daily Summary` row records **Strength (min)** above 0. At most one **Strength Session** is counted per date, even if a duplicate row exists; it has no weight, waist or scale reading requirement.
_Avoid_: Workout row, gym day

**Weekly Challenge**:
Three **Strength Sessions** in one **Week** (Monday to Sunday). Counted from `Daily Summary` rather than read from `Weekly Summary`. A week with 3 or more is **Passed**; below 3 is **In progress** through Sunday of the current week, then **Missed** after Sunday if the week had meals or strength logged, or **Not started** if it had no activity.
_Avoid_: Monthly challenge, streak

## Goals & status

**Calorie Goal**:
The current daily calorie ceiling in kcal, applied to every date in the view.
_Avoid_: Calorie target, budget

**Protein Goal**:
The current daily protein floor in grams, applied to every date in the view.
_Avoid_: Protein target

**Calorie Status**:
How a date's calories compare with the **Calorie Goal**: **On target** (at or below the goal), **Over** (above the goal), **In progress** (Today, at or below the goal), or **Not logged**.
_Avoid_: Calorie goal met (the sheet's wording is ambiguous)

**Protein Status**:
How a date's protein compares with the **Protein Goal**: **Target hit** (at or above the goal), **Short** (below the goal), **In progress** (Today, below the goal), or **Not logged**.
_Avoid_: Protein goal met

**Target day**:
A **Logged Day** whose past **Calorie Status** is On target or **Protein Status** is Target hit, counted per week.

**Energy Balance**:
The **Calorie Goal** minus **TDEE**, in kcal per day; negative means a deficit target.

**Week**:
A Monday-to-Sunday span, labelled by its Monday. Both weekly rollups and the **Weekly Challenge** use this boundary.

**Tracked Body Metrics**:
The body measurements shown for a date: **Weight** in kg and **Waist** in cm, plus any **Scale Readings** recorded for that date. Weight and waist drive their own charts and weekly averages; scale readings are shown as recorded without derived calculations.
_Avoid_: Wellness metrics (water, sleep and other unshown Daily Summary fields stay out of scope; `Strength (min)` feeds the **Weekly Challenge** and the **Workouts** screen, and activity columns feed **Workouts**)

**Activity Day**:
One date's optional `Daily Summary` activity row: strength minutes, cardio minutes, steps, total burned, active time, workout duration, workout calories, average heart rate and activity calories. A date with no recorded activity has no Activity Day.
_Avoid_: Workout row, exercise log

**Workout Session**:
A date whose `Daily Summary` row records `Strength (min)`, `Cardio (min)` or `Workout duration (min)` above 0. One session per date; a strength session is also a **Strength Session** for the **Weekly Challenge**.
_Avoid_: Workout log, exercise

**Weekly Step Goal**:
The steps-per-week target read from the `Cardio challenge: steps per week` cell on `Weekly Summary`. The daily goal shown on **Workouts** is the weekly goal divided by 7.
_Avoid_: Daily step target (derived, not stored separately)

**Scale Readings**:
The optional body measurements written by the scale to `Daily Summary` (columns `AC:AS`): body fat, BMI, fat mass, muscle rate and mass, skeletal muscle, bone mass, protein and protein mass, body water and water weight, subcutaneous fat, visceral fat, body age, scale BMR, fat-free mass and ideal body weight. A date with only a Scale Reading is tracked but is not a **Logged Day**.
_Avoid_: Body composition report, smart-scale data

**Daily Rollup**:
One date's **Daily Total**, statuses and **Tracked Body Metrics** combined.

**Logged Day average**:
The mean of a nutrient over the **Logged Days** in a **Week**. Weight and waist averages use only dates that recorded them, even if not a **Logged Day**.

## Profile & derivation

**Profile**:
Height, age, sex, activity factor and the latest recorded **Weight** that describe the person.

**BMR**:
Basal metabolic rate estimated with the Mifflin–St Jeor equation from the **Profile**.

**TDEE**:
Total daily energy expenditure, **BMR** × activity factor.

**Protein Density**:
Grams of protein per 100 kcal for a **Dish** or for a day.

**Macro Split**:
The share of a date's calories coming from protein, carbs and fat (4 kcal/g, 4 kcal/g, 9 kcal/g).

## Reading the workbook

**Snapshot**:
One successful live reading of the workbook at a known time; it is the only data the dashboard displays or caches.
_Avoid_: Data, payload, fetch result

**Data Warning**:
A non-fatal anomaly found while reading a **Snapshot** (for example a missing dish, duplicate dish name, unknown meal label, or a dish whose stated calories disagree with its macros).

**Sync Error**:
A failure to obtain or read a **Snapshot**. The dashboard shows the latest cached **Snapshot** labelled with its time, or an error screen when none exists.
