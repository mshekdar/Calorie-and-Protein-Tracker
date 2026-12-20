# Add a Monday–Sunday weekly challenge of three strength workouts

The user wants a weekly challenge: **3 strength workouts per week**, with weeks running **Monday to Sunday**. The workbook's `Daily Summary` already records `Strength (min)` per date, and its ignored `Weekly Summary` tab counts a week's strength sessions as the number of dates with `Strength (min)` above 0 (columns `L`, `Q`, `R`, with the goal `3` in `U1`). The dashboard now mirrors that rule read-only: each date with `Strength (min)` above 0 is one **Strength Session** (at most one per date), and a Monday–Sunday **Week** passes at 3 sessions. No workbook writes or OAuth are added.

## Considered Options

- **Read the challenge columns from `Weekly Summary`** — rejected because the app deliberately rebuilds its read model from source tabs (ADR 0002), and the summary tab contains separate formula state that can be stale or broken.
- **Count total strength minutes** — rejected because the user asked for three workouts, not a minutes target; minutes are still shown as context and to explain which dates counted.
- **Count multiple workouts on one date** — rejected to keep the rule simple and match "one row per date" in `Daily Summary`; a duplicate date row contributes the largest positive minutes value but still counts once.
- **Store completion state in the app/browser** — rejected because the app is read-only and everything must come from the workbook.

## Consequences

- `Strength (min)` is parsed as an optional `Daily Summary` column into `Snapshot.strengthSessions`; older workbooks and cached snapshots without it parse with zero sessions and show the challenge as `0 / 3`.
- A date with a strength session extends the tracked date range, but a strength-only date is still not a **Logged Day** (ADR 0002 / ADR 0004).
- Challenge states follow the workbook formula: `Passed` at 3 or more, `In progress` while the week end is today or later, `Missed` for an unfinished past week with activity, and `Not started` for an inactive past week.
- Surface: **Weekly** shows the current-week challenge panel (progress, session dates/minutes, remaining target) and a combined Challenge column (`n/3` plus status) for every week; **Day View** shows a compact current-week strip and, on a date with strength minutes, a Strength workout note. Other `Daily Summary` fields (water, sleep, cardio, steps) stay out of scope.
