# Keep the tracker read-only and recompute days from the Dish Catalog

All logging stays in the workbook; the dashboard never writes back. Each **Snapshot** is parsed server-side with SheetJS, and every meal's nutrition is recomputed from the current **Dish Catalog**, so editing a dish updates history the same way the workbook's `INDEX/MATCH` formulas do. App scope is meals and macros plus body measurements: **Weight** and **Waist**, the scale readings later added to Daily Summary (see ADR 0004), and `Strength (min)` for the weekly challenge (see ADR 0005); other Daily Summary fields (water, sleep, cardio, steps) remain intentionally out of scope. The browser keeps only the latest Snapshot as a labelled fallback when a live fetch fails.

## Considered Options

- **Writing back to OneDrive via Microsoft Graph OAuth** — rejected because the user wanted a read-only display and registering a Microsoft app is heavy.
- **Trusting cached formula values in the log rows** — rejected because they go stale if the workbook is not recalculated, and they would disagree with the Dish Catalog after an edit.
- **Showing every wellness field (water, sleep, cardio, steps)** — dropped in scope review to keep the app focused.

## Consequences

- Editing a dish's calories or protein deliberately changes historical day totals; this matches the workbook.
- A **Log Entry** whose dish is no longer in the Dish Catalog keeps the values saved in the log row and raises a **Data Warning**.
- If a live fetch fails, the app may show a cached Snapshot, always labelled with its time; it never mixes live and cached data.
