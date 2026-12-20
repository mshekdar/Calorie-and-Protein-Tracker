'use client';

import Link from 'next/link';
import { ArrowRight, LayoutGrid, Scale } from 'lucide-react';
import { hasAnyBodyMetric } from '@/lib/bodyMetrics';
import { fmtBody, fmtGrams, fmtInt, fmtMediumDate } from '@/lib/format';
import { dayHref } from '@/lib/links';
import {
  CALORIE_STATUS_LABEL,
  PROTEIN_STATUS_LABEL,
  calorieStatusTone,
  proteinStatusTone,
} from '@/lib/status';
import { useTrackerData } from '@/components/SnapshotProvider';
import { Badge, EmptyState, PageHeader, WarningMarker } from '@/components/ui';

export function DayCardsView() {
  const { tracker } = useTrackerData();
  const cards = [...tracker.loggedDays].reverse();
  const goalKcal = tracker.snapshot.goals.calories;
  const goalProtein = tracker.snapshot.goals.protein;

  return (
    <div>
      <PageHeader
        title="Day Cards"
        subtitle={`One card per logged day · ${cards.length} ${cards.length === 1 ? 'day' : 'days'} · newest first · select a card to open its Day View`}
      />
      {cards.length === 0 ? (
        <EmptyState icon={LayoutGrid} title="No logged days yet">
          Log meals in the workbook, then press Refresh to build cards here.
        </EmptyState>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((day) => {
            const metric = day.metric;
            const hasMetrics = hasAnyBodyMetric(metric);
            return (
              <Link
                key={day.date}
                href={dayHref(day.date)}
                className="group flex flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-fg">
                      <span className="text-primary-text group-hover:underline">{fmtMediumDate(day.date)}</span>
                      {day.date === tracker.today ? <Badge tone="info">Today</Badge> : null}
                    </h2>
                    <div className="mt-0.5 text-[11px] text-muted-fg">
                      {day.meals.length} {day.meals.length === 1 ? 'meal' : 'meals'} · {day.entries.length}{' '}
                      {day.entries.length === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                  <WarningMarker warnings={day.warnings} className="mt-0.5" />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge tone={calorieStatusTone(day.calorieStatus)}>
                    {CALORIE_STATUS_LABEL[day.calorieStatus]}
                  </Badge>
                  <Badge tone={proteinStatusTone(day.proteinStatus)}>
                    {PROTEIN_STATUS_LABEL[day.proteinStatus]}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Calories</div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1">
                      <span className="font-mono tnum text-2xl font-semibold leading-tight">
                        {fmtInt(day.totals.kcal)}
                      </span>
                      <span className="text-[11px] text-muted-fg">
                        {goalKcal != null ? `/ ${fmtInt(goalKcal)} kcal` : 'kcal'}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Protein</div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1">
                      <span className="font-mono tnum text-2xl font-semibold leading-tight">
                        {fmtGrams(day.totals.protein)}
                      </span>
                      <span className="text-[11px] text-muted-fg">
                        {goalProtein != null ? `/ ${fmtInt(goalProtein)} g` : 'g'}
                      </span>
                    </div>
                  </div>
                </div>

                <dl className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                  <div className="flex items-baseline justify-between gap-1 rounded-md border border-border px-2 py-1.5">
                    <dt className="text-muted-fg">Fibre</dt>
                    <dd className="font-mono tnum font-medium">{fmtGrams(day.totals.fibre)} g</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-1 rounded-md border border-border px-2 py-1.5">
                    <dt className="text-muted-fg">Carbs</dt>
                    <dd className="font-mono tnum font-medium">{fmtGrams(day.totals.carbs)} g</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-1 rounded-md border border-border px-2 py-1.5">
                    <dt className="text-muted-fg">Fat</dt>
                    <dd className="font-mono tnum font-medium">{fmtGrams(day.totals.fat)} g</dd>
                  </div>
                </dl>

                <ul className="mt-3 flex-1 divide-y divide-border border-y border-border">
                  {day.meals.map((meal) => (
                    <li key={meal.meal} className="flex items-baseline justify-between gap-2 py-1.5 text-xs">
                      <span className="font-medium text-fg">{meal.meal}</span>
                      <span className="font-mono tnum text-[11px] text-muted-fg">
                        {fmtInt(meal.totals.kcal)} kcal · {fmtGrams(meal.totals.protein)} g P
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                  {hasMetrics ? (
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-fg">
                      <Scale className="size-3.5 shrink-0" aria-hidden="true" />
                      {day.weightKg != null ? (
                        <span>
                          Weight <span className="font-mono tnum text-fg">{fmtBody(day.weightKg)} kg</span>
                        </span>
                      ) : null}
                      {day.waistCm != null ? (
                        <span>
                          Waist <span className="font-mono tnum text-fg">{fmtBody(day.waistCm)} cm</span>
                        </span>
                      ) : null}
                      {metric?.bodyFatPct != null ? (
                        <span>
                          Body fat <span className="font-mono tnum text-fg">{fmtBody(metric.bodyFatPct)}%</span>
                        </span>
                      ) : null}
                      {metric?.muscleMassKg != null ? (
                        <span>
                          Muscle <span className="font-mono tnum text-fg">{fmtBody(metric.muscleMassKg)} kg</span>
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-muted-fg">No body metrics</span>
                  )}
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-primary-text">
                    Open day
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
