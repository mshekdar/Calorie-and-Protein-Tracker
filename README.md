# Calorie & Protein Tracker

A read-only Next.js dashboard for a personal nutrition workbook stored in OneDrive. Every visit fetches the current `.xlsx` server-side, parses it, and builds the views from the log entries — it never writes to OneDrive and has no login of its own.

## Screens

| Route | What it shows |
| --- | --- |
| `/` | **Day View** — calories vs goal, protein vs goal, macro tiles and split, meals with portions/servings, weight & waist, grouped scale readings for that date, and (within the current week) a compact **Weekly challenge** strip. Strength minutes recorded for the date are shown too. Navigate by date with `?date=YYYY-MM-DD`. |
| `/history` | Every date in the tracked range, newest first, with totals, statuses and recorded weight/waist, plus a dated **Scale measurements** section with the readings grouped by body system. |
| `/day-cards` | One rebuilt card per logged day — the broken `Day Cards` tab is never read; body metrics include weight/waist and body fat & muscle mass when recorded. |
| `/weekly` | Monday–Sunday rollups: logged days, averages and target-day counts, plus the **Weekly challenge**: 3 strength workouts per week with progress, status, logged sessions and every week's result. |
| `/workouts` | **Workouts** — the current Monday–Sunday week's activity from `Daily Summary`: daily steps chart and weekly step goal (from `Weekly Summary`), strength/cardio sessions with recorded duration, calories, heart rate and activity totals, plus the weekly strength challenge. Read-only from the workbook. |
| `/trends` | Weight, calories vs goal, protein vs goal, and waist line charts, plus a selectable body-measurement chart for every scale reading. |
| `/dishes` | The Dish Catalog with search, category filter, sorting, protein density and warnings. |
| `/profile` | BMR/TDEE/energy balance, latest scale reading, sync status, workbook source, and Data Health warnings. |

## Read-only and private by design

- **No writes, no OAuth.** The server only downloads the workbook through its existing OneDrive share link.
- **Share link stays server-side.** It lives only in the server's `SHARE_URL` environment variable (and a git-ignored `.env.local` for local development). It is never sent to the browser or committed to the repository.
- **No workbook data in the repository.** Everything on screen is parsed at request time from the live file.
- **Browser cache is a fallback only.** The last good Snapshot is kept in `localStorage` and shown, clearly labelled `Cached from …`, only when a live refresh fails. If there is no cache, an error screen with Retry is shown.

## How it works

1. `GET /api/snapshot` (Node.js runtime, `no-store`) downloads the workbook server-side. It follows the OneDrive share redirect chain, derives the `download.aspx` URL and returns the `.xlsx` bytes; it retries transient failures.
2. `lib/parseWorkbook.ts` reads four tabs with SheetJS — `Dish Master`, `Daily Tracker`, `Daily Summary`, `BMR` — and emits a **Snapshot**. Log entries are recomputed from the current Dish Catalog, so edited dish rows flow through automatically. On `Daily Summary`, scale readings in columns `AC:AS` are read as optional body metrics, and the activity columns (strength, cardio, steps, total burned, active time, workout duration/calories, average heart rate, activity calories) are read by header into per-date activity rows. The optional `Weekly Summary` tab supplies the steps-per-week goal from its “Cardio challenge: steps per week” cell. Older workbooks without those columns still parse.
3. `lib/derive.ts` builds the read model in the browser from the Snapshot and the current goals: days, statuses, weekly rollups, chart series and warning indexes.
4. `components/SnapshotProvider.tsx` fetches once on load, re-checks on tab focus/visibility only when the last live fetch is older than 5 minutes, and offers manual Refresh. It does not poll.

### Data rules at a glance

- Dates use browser-local `YYYY-MM-DD`; weeks run Monday–Sunday.
- **Logged Day** = a date with at least one log entry. Weight, waist, scale readings or a strength workout alone do not make a day logged.
- **Weekly Challenge**: 3 **Strength Workouts** per Monday–Sunday week. One workout counts per date whose `Daily Summary` row has `Strength (min)` above 0 (matching the workbook's weekly formula); a duplicate date still counts once. Passed at 3 or more; In progress through Sunday of the current week; Missed for an unfinished past week with activity, or Not started for an inactive week. The dashboard recomputes it read-only rather than reading `Weekly Summary`.
- **Workouts & steps**: `/workouts` shows the current Monday–Sunday week built only from recorded `Daily Summary` activity rows. A session exists on a date with Strength (min), Cardio (min) or Workout duration (min) above 0; its detail tiles show only the activity fields actually recorded for that date. Steps use the `Steps` column, and the weekly goal is `Cardio challenge: steps per week` from `Weekly Summary` (daily goal = weekly goal ÷ 7). Missing columns or dates show empty states, never sample values.
- **Scale readings** (body fat %, BMI, fat mass, muscle rate/mass, skeletal muscle %, bone mass, protein %, protein mass, body water %, water weight, subcutaneous fat %, visceral fat, body age, scale BMR, fat-free mass, ideal body weight) are copied verbatim from optional Daily Summary columns and shown on Day View, History, Trends, Day Cards and Profile.
- **Calorie Status**: On target (at or below goal), Over, In progress (today, at or below goal), Not logged, No goal.
- **Protein Status**: Target hit (at or above goal), Short, In progress (today, below goal), Not logged, No goal.
- **Week target days** count logged days with Calorie Status On target (today not counted while in progress) or Protein Status Target hit.
- Missing dish → saved row values are kept with a warning; unknown meal labels are kept after Dinner with a warning; duplicate dish names use the first row with a warning; dishes whose stated calories differ from `4P + 4C + 9F` by more than 15% get a warning.
- `BMR` uses Mifflin–St Jeor with the most recent weight recorded in `Daily Summary` (even if no meals were logged that day); `TDEE = BMR × activity factor`; energy balance = calorie goal − TDEE.
- Source formulas and ignored tabs are documented in [`docs/adr/`](docs/adr/) and [`GLOSSARY.md`](GLOSSARY.md).

## Local development

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then set SHARE_URL to the OneDrive share link
npm run dev                  # http://localhost:3000
```

Never commit `.env.local`; it is ignored by Git.

### Checks

```bash
npm run typecheck
npm run verify -- --live     # download live workbook, assert parsed values, run synthetic parser tests
npm run build                # production build
npm run start                # serve the production build
```

`npm run verify -- <path-to-workbook.xlsx>` runs the workbook assertions against a local file instead of the live link; synthetic workbook tests always run.

## Deployment

The repository is linked to the Vercel project `calorie-and-protein-tracker` (Hobby). Pushes to `main` deploy automatically to production at <https://calorie-and-protein-tracker.vercel.app>.

- **`SHARE_URL`** is stored as a Vercel **Secret** environment variable for Production, Preview, and Development. Never add a `NEXT_PUBLIC_` prefix.
- **Deployment Protection** is **Vercel Authentication → All Deployments**, so the production URL, preview URLs, and `/api/snapshot` all require a Vercel account with access to the project. Unauthenticated requests redirect to Vercel login.
- Deploy local changes without pushing with `vercel deploy --prod`.
- When the OneDrive link changes, update `SHARE_URL` under **Project Settings → Environment Variables** (and in the git-ignored `.env.local` locally), then redeploy. No code changes are needed.

## Further reading

- [`GLOSSARY.md`](GLOSSARY.md) — domain terms
- [`docs/adr/0001-live-workbook-via-server-side-proxy.md`](docs/adr/0001-live-workbook-via-server-side-proxy.md) — why the server downloads the workbook
- [`docs/adr/0002-read-only-recompute-from-catalog.md`](docs/adr/0002-read-only-recompute-from-catalog.md) — why views are rebuilt instead of read from formula tabs
- [`docs/adr/0003-server-only-share-link-and-vercel-auth.md`](docs/adr/0003-server-only-share-link-and-vercel-auth.md) — link secrecy and deployment protection
- [`docs/adr/0004-show-scale-body-measurements.md`](docs/adr/0004-show-scale-body-measurements.md) — scale body measurements and where they appear
- [`docs/adr/0005-weekly-strength-challenge.md`](docs/adr/0005-weekly-strength-challenge.md) — Monday–Sunday weekly challenge of 3 strength workouts
- [`docs/adr/0006-workouts-and-steps.md`](docs/adr/0006-workouts-and-steps.md) — reading workouts and steps from the workbook at `/workouts`
