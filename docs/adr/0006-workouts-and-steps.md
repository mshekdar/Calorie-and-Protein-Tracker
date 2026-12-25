# Show workouts and steps from the workbook

The user wants to track workout activity and daily steps, and wants `/workouts` to show only data entered in their workbook — not sample or mockup data. The workbook already records daily activity on `Daily Summary`: `Strength (min)`, `Cardio (min)`, `Steps`, `Total burned (kcal)`, `Active time (min)`, `Workout duration (min)`, `Workout calories (kcal)`, `Avg heart rate (bpm)` and `Activity calories (kcal)`. `Weekly Summary` holds the steps-per-week goal (`Cardio challenge: steps per week`, currently 70,000).

The Workouts screen now reads those columns through the Snapshot and renders the current Monday–Sunday week. It is read-only; nothing is written back to OneDrive.

## What the screen shows

- Weekly summary tiles: steps against the weekly goal, strength sessions against the existing 3-per-week **Weekly Challenge**, workout time and workout calories.
- A daily steps bar chart with the goal line, a weekly goal ring and per-day status rows.
- A session list for dates with Strength (min), Cardio (min) or Workout duration (min) above 0, with a selectable detail panel showing only the activity fields recorded on that date.
- Empty states and column hints when a week or column has no data; no placeholder values.

## Considered Options

- **Keep sample data for layout preview** — rejected. The user asked that the page show only what is in the workbook.
- **Read formula cells from `Weekly Summary` for weekly totals** — rejected for activity totals, following ADR 0002: daily values come from the source `Daily Summary` columns and are recomputed by the dashboard. Only the steps-per-week goal is read from `Weekly Summary`, because it is configuration not present on another tab.
- **Invent exercise-level details (sets, reps, load, notes)** — rejected. The workbook has no such columns; the detail panel shows the recorded aggregate fields and explains that exercise-level details are not in the workbook.

## Consequences

- `Snapshot` gains optional `activityDays` (per-date Daily Summary activity fields) and `goals.stepsPerWeek` (from `Weekly Summary`). Older cached snapshots without them still render with empty states until refreshed.
- Strength sessions continue to be derived from `Strength (min)` above 0, matching the Weekly Challenge rule in ADR 0005.
- Missing activity columns, missing goal cells and duplicate date rows are handled gracefully; duplicate dates merge to one day keeping the largest value per field.
- The `/workouts` route now waits for the live Snapshot like every other screen; the previous sample-data mockup and its `lib/workoutMock.ts` module are removed.
