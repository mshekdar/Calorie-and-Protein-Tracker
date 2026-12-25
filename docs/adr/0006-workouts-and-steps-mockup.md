# Preview workouts and steps as a sample-data mockup

The user wants to track workout details and daily steps. Before choosing a data source or adding writes, `/workouts` previews the layout using fixed sample data for one Monday–Sunday week (21–27 December 2026, with "today" as Friday 25 December).

## What the mockup shows

- Weekly summary tiles: steps against a 70,000 weekly goal (10,000 a day), strength sessions against the existing 3-per-week **Weekly Challenge**, workout time and estimated workout calories.
- A daily steps bar chart with the 10,000-step goal line, a weekly goal ring and per-day status rows.
- A seven-day session list (strength, cardio, mobility and planned rest days) with a selectable detail panel showing duration, calories, average heart rate, exercise sets/reps/load/rest and session notes.

## Considered Options

- **Read `Daily Summary` steps/cardio columns now** — deferred. Workout details (exercises, sets, reps, load) have no workbook columns, so a parsed-only view could not show the full page the user asked for.
- **Save logs in the browser** — rejected for the mockup; it would blur sample data with real tracking and conflict with the read-only design.
- **Keep the mockup behind the live snapshot** — rejected so the page is previewable even when the workbook cannot be fetched. `/workouts` renders from `lib/workoutMock.ts` without touching the Snapshot.

## Consequences

- The route, nav entry and data module are clearly labelled **Mockup · sample data**; no workbook parsing, writes or OAuth are added.
- The mockup is fixed to one sample week, so it stays deterministic and does not reflect real activity.
- Replacing the mock data with live tracking later means adding a source for steps and per-workout details and removing the mockup banner.
