'use client';

import { fmtBody, fmtInt } from '@/lib/format';
import { useTrackerData } from '@/components/SnapshotProvider';
import { PageHeader, Panel } from '@/components/ui';
import { TrendChart } from '@/components/charts';

function LegendLine({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block h-[3px] w-4 rounded-full ${className}`} />;
}

function LegendDashed() {
  return <span aria-hidden="true" className="inline-block h-0 w-4 border-t-2 border-dashed border-muted-fg" />;
}

export function TrendsView() {
  const { snapshot, tracker } = useTrackerData();

  const weightData = tracker.weights.map((p) => ({ date: p.date, value: p.value }));
  const waistData = tracker.waists.map((p) => ({ date: p.date, value: p.value }));
  const kcalData = tracker.intake.map((p) => ({ date: p.date, value: p.kcal }));
  const proteinData = tracker.intake.map((p) => ({ date: p.date, value: p.protein }));

  const goalKcal = snapshot.goals.calories;
  const goalProtein = snapshot.goals.protein;

  return (
    <div>
      <PageHeader
        title="Trends"
        subtitle={`Weight, calories, protein and waist across the tracked range · ${tracker.loggedDays.length} logged ${tracker.loggedDays.length === 1 ? 'day' : 'days'} · values are plotted only where recorded`}
      />
      <div className="grid gap-3 xl:grid-cols-2">
        {/* Weight */}
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Weight</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Recorded weight in kg · {weightData.length} {weightData.length === 1 ? 'reading' : 'readings'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-fg">
              <LegendLine className="bg-primary" />
              Weight (kg)
            </span>
          </div>
          <div className="mt-3">
            <TrendChart
              data={weightData}
              color="rgb(var(--c-primary))"
              unit="kg"
              digits={1}
              emptyMessage="No weight recorded yet. Add a weight to Daily Summary in the workbook."
              ariaLabel="Weight trend in kilograms by date"
            />
          </div>
        </Panel>

        {/* Calories vs goal */}
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Calories vs goal</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Daily calories on logged days against the current calorie goal
                {goalKcal != null ? ` (${fmtInt(goalKcal)} kcal ceiling)` : ' (no goal set)'}
              </p>
            </div>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-fg">
              <span className="inline-flex items-center gap-1.5">
                <LegendLine className="bg-accent" />
                Calories
              </span>
              {goalKcal != null ? (
                <span className="inline-flex items-center gap-1.5">
                  <LegendDashed />
                  Goal {fmtInt(goalKcal)}
                </span>
              ) : null}
            </span>
          </div>
          <div className="mt-3">
            <TrendChart
              data={kcalData}
              color="rgb(var(--c-accent))"
              unit="kcal"
              digits={0}
              zeroBased
              goal={goalKcal}
              emptyMessage="No logged days yet. Log a meal in the workbook and refresh."
              ariaLabel="Daily calories on logged days versus the calorie goal"
            />
          </div>
        </Panel>

        {/* Protein vs goal */}
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Protein vs goal</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Daily protein on logged days against the current protein goal
                {goalProtein != null ? ` (${fmtBody(goalProtein)} g floor)` : ' (no goal set)'}
              </p>
            </div>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-fg">
              <span className="inline-flex items-center gap-1.5">
                <LegendLine className="bg-primary" />
                Protein
              </span>
              {goalProtein != null ? (
                <span className="inline-flex items-center gap-1.5">
                  <LegendDashed />
                  Goal {fmtBody(goalProtein)} g
                </span>
              ) : null}
            </span>
          </div>
          <div className="mt-3">
            <TrendChart
              data={proteinData}
              color="rgb(var(--c-primary))"
              unit="g"
              digits={1}
              zeroBased
              goal={goalProtein}
              emptyMessage="No logged days yet. Log a meal in the workbook and refresh."
              ariaLabel="Daily protein on logged days versus the protein goal"
            />
          </div>
        </Panel>

        {/* Waist */}
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Waist</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Recorded waist in cm · {waistData.length} {waistData.length === 1 ? 'reading' : 'readings'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-fg">
              <LegendLine className="bg-chart-waist" />
              Waist (cm)
            </span>
          </div>
          <div className="mt-3">
            <TrendChart
              data={waistData}
              color="rgb(var(--c-chart-waist))"
              unit="cm"
              digits={1}
              emptyMessage="No waist measurements recorded yet. Add a waist to Daily Summary in the workbook."
              ariaLabel="Waist trend in centimetres by date"
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}
