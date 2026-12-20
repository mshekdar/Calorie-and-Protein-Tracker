'use client';

import { useState } from 'react';
import { Scale } from 'lucide-react';
import {
  SCALE_METRIC_BY_KEY,
  SCALE_METRIC_GROUPS,
  SCALE_METRICS,
  formatScaleValue,
  scaleMetricValue,
} from '@/lib/bodyMetrics';
import { fmtBody, fmtInt, fmtMediumDate } from '@/lib/format';
import type { ScaleMetricKey } from '@/lib/types';
import { useTrackerData } from '@/components/SnapshotProvider';
import { PageHeader, Panel, inputBase } from '@/components/ui';
import { TrendChart } from '@/components/charts';

function LegendLine({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block h-[3px] w-4 rounded-full ${className}`} />;
}

function LegendDashed() {
  return <span aria-hidden="true" className="inline-block h-0 w-4 border-t-2 border-dashed border-muted-fg" />;
}

export function TrendsView() {
  const { snapshot, tracker } = useTrackerData();
  const [scaleKey, setScaleKey] = useState<ScaleMetricKey>(() => {
    const first = SCALE_METRICS.find((m) =>
      tracker.scaleMetrics.some((metric) => scaleMetricValue(metric, m.key) != null),
    );
    return first?.key ?? 'bodyFatPct';
  });

  const weightData = tracker.weights.map((p) => ({ date: p.date, value: p.value }));
  const waistData = tracker.waists.map((p) => ({ date: p.date, value: p.value }));
  const kcalData = tracker.intake.map((p) => ({ date: p.date, value: p.kcal }));
  const proteinData = tracker.intake.map((p) => ({ date: p.date, value: p.protein }));

  const scaleDef = SCALE_METRIC_BY_KEY[scaleKey];
  const scaleData = tracker.scaleMetrics
    .map((m) => ({ date: m.date, value: scaleMetricValue(m, scaleKey) }))
    .filter((p): p is { date: string; value: number } => p.value != null);
  const latestScalePoint = scaleData.length > 0 ? scaleData[scaleData.length - 1] : null;

  const goalKcal = snapshot.goals.calories;
  const goalProtein = snapshot.goals.protein;

  return (
    <div>
      <PageHeader
        title="Trends"
        subtitle={`Weight, calories, protein, waist and scale readings across the tracked range · ${tracker.loggedDays.length} logged ${tracker.loggedDays.length === 1 ? 'day' : 'days'} · values are plotted only where recorded`}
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

      {/* Scale readings: one selectable metric charted across recorded dates */}
      <Panel className="mt-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <Scale className="size-4 text-muted-fg" aria-hidden="true" />
              Body measurements
            </h2>
            <p className="mt-0.5 text-xs text-muted-fg">
              Scale readings from Daily Summary · {tracker.scaleMetrics.length} recorded{' '}
              {tracker.scaleMetrics.length === 1 ? 'date' : 'dates'} · values are plotted only where recorded
            </p>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <label
              htmlFor="scale-metric"
              className="shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-fg"
            >
              Metric
            </label>
            <select
              id="scale-metric"
              value={scaleKey}
              onChange={(e) => setScaleKey(e.target.value as ScaleMetricKey)}
              className={`${inputBase} min-w-0 flex-1 text-[13px] sm:w-[240px] sm:flex-none`}
            >
              {SCALE_METRIC_GROUPS.map((group) => (
                <optgroup key={group.id} label={group.label}>
                  {SCALE_METRICS.filter((m) => m.group === group.id).map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.longLabel}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <TrendChart
            data={scaleData}
            color="rgb(var(--c-primary))"
            unit={scaleDef.unit}
            digits={scaleDef.integer ? 0 : 1}
            emptyMessage={
              tracker.scaleMetrics.length === 0
                ? 'No scale measurements recorded yet. Add body measurements to Daily Summary in the workbook.'
                : 'No readings recorded for this metric yet.'
            }
            ariaLabel={`${scaleDef.longLabel} trend by date from scale readings`}
          />
        </div>
        {latestScalePoint ? (
          <p className="mt-2 text-[11px] text-muted-fg">
            {scaleDef.label}: latest{' '}
            <span className="font-mono tnum font-medium text-fg">
              {formatScaleValue(scaleKey, latestScalePoint.value)}
            </span>{' '}
            on {fmtMediumDate(latestScalePoint.date)} · {scaleData.length}{' '}
            {scaleData.length === 1 ? 'reading' : 'readings'}
          </p>
        ) : null}
      </Panel>
    </div>
  );
}
