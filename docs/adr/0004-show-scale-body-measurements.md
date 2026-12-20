# Show scale body measurements from Daily Summary

The user's scale now writes 17 body measurements to `Daily Summary` columns `AC:AS` (body fat, BMI, fat mass, muscle rate/mass, skeletal muscle, bone mass, protein %, protein mass, body water %, water weight, subcutaneous fat, visceral fat, body age, scale BMR, fat-free mass, ideal body weight), alongside the existing Weight and Waist columns. These are read as optional fields on each **Body Metric** and surfaced across the dashboard: grouped readings on **Day View**, a dated **Scale measurements** section on **History**, a selectable trend chart on **Trends**, key figures on **Day Cards**, and the latest reading on **Profile & Sync**.

## Considered Options

- **Show only a few headline values (body fat, muscle mass)** — rejected because the user asked to show the new body measurements, not only a subset.
- **Add a separate Measurements screen** — rejected to keep the seven-screen navigation and mobile bottom bar unchanged; History is the natural chronological home.
- **Make the scale columns required headers** — rejected because older copies of the workbook (and cached snapshots) do not have them. Missing scale columns parse as `null` instead of failing the sync.

## Consequences

- Scale values are copied verbatim; the dashboard does not derive or normalise them. The separate **Scale BMR** reading is displayed as recorded and does not replace the BMR tab's Mifflin–St Jeor estimate in **Profile**.
- A date with only scale readings extends the tracked date range and keeps its metrics, but is still not a **Logged Day**.
- Weight remains the latest-weight input for the BMR estimate, and Weight/Waist continue to drive their existing weekly averages and charts.
- Other Daily Summary fields (water, sleep, cardio, steps) remain out of scope; `Strength (min)` is read only for the weekly challenge (see ADR 0005).
