'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Beef,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Scale,
  TriangleAlert,
} from 'lucide-react';
import { addDays, isValidISODate } from '@/lib/date';
import { getDay, proteinDensity } from '@/lib/derive';
import {
  fmtCm,
  fmtG,
  fmtGrams,
  fmtInt,
  fmtKg,
  fmtLongDate,
  fmtPercent,
  fmtPortion,
  fmtProteinRemaining,
  fmtRemaining,
} from '@/lib/format';
import { dayHref } from '@/lib/links';
import {
  CALORIE_STATUS_LABEL,
  PROTEIN_STATUS_LABEL,
  calorieStatusTone,
  proteinStatusTone,
} from '@/lib/status';
import type { LogEntry } from '@/lib/types';
import { useTrackerData } from '@/components/SnapshotProvider';
import {
  Badge,
  EmptyState,
  MacroLegendDot,
  PageHeader,
  Panel,
  ProgressBar,
  WarningMarker,
  btnPrimary,
  btnSecondary,
  inputBase,
} from '@/components/ui';

function MacroTile({ label, value }: { label: string; value: string }) {
  return (
    <Panel className="px-3 py-2.5">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">{label}</div>
      <div className="mt-0.5 font-mono tnum text-lg font-semibold leading-tight">
        {value}
        <span className="ml-1 text-xs font-normal text-muted-fg">g</span>
      </div>
    </Panel>
  );
}

function DayViewInner() {
  const { snapshot, tracker, today } = useTrackerData();
  const router = useRouter();
  const params = useSearchParams();
  const rawDate = params.get('date');
  const selected = rawDate && isValidISODate(rawDate) ? rawDate : today;
  const day = getDay(tracker, selected);

  const canPrev = selected > tracker.rangeStart;
  const canNext = selected < tracker.rangeEnd;
  const go = (date: string) => router.push(dayHref(date), { scroll: false });

  const goalKcal = snapshot.goals.calories;
  const goalProtein = snapshot.goals.protein;
  const totals = day.totals;
  const kcalOver = goalKcal != null && totals.kcal > goalKcal;
  const split = day.macroSplit;

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span>{fmtLongDate(selected)}</span>
            {selected === today ? <Badge tone="info">Today</Badge> : null}
            {!day.logged ? <Badge tone="muted">Not logged</Badge> : null}
          </span>
        }
        subtitle={
          day.logged
            ? `${day.entries.length} ${day.entries.length === 1 ? 'item' : 'items'} across ${day.meals.length} ${day.meals.length === 1 ? 'meal' : 'meals'}`
            : 'No meals logged on this date in the workbook'
        }
        actions={
          <>
            <div className="flex items-center gap-1.5">
              {canPrev ? (
                <Link href={dayHref(addDays(selected, -1))} scroll={false} aria-label="Previous day" className={`${btnSecondary} px-2`}>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span aria-disabled="true" className={`${btnSecondary} pointer-events-none px-2 opacity-40`}>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </span>
              )}
              <label className="sr-only" htmlFor="day-date">
                Choose date
              </label>
              <input
                id="day-date"
                type="date"
                value={selected}
                min={tracker.rangeStart}
                max={tracker.rangeEnd}
                onChange={(e) => {
                  if (isValidISODate(e.target.value)) go(e.target.value);
                }}
                className={`${inputBase} font-mono text-[13px] tnum`}
              />
              {canNext ? (
                <Link href={dayHref(addDays(selected, 1))} scroll={false} aria-label="Next day" className={`${btnSecondary} px-2`}>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span aria-disabled="true" className={`${btnSecondary} pointer-events-none px-2 opacity-40`}>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              )}
            </div>
            {selected !== today ? (
              <button type="button" onClick={() => go(today)} className={btnSecondary}>
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Today
              </button>
            ) : null}
          </>
        }
      />

      {day.logged ? (
        <div className="space-y-3">
          {day.warnings.length > 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-fg">
              <TriangleAlert className="size-3.5 shrink-0 text-warn-text" aria-hidden="true" />
              <span>
                {day.warnings.length} data {day.warnings.length === 1 ? 'warning' : 'warnings'} on this date — affected rows are
                marked below.
              </span>
              <Link href="/profile" className="ml-auto shrink-0 font-medium text-primary-text hover:underline">
                Data Health
              </Link>
            </div>
          ) : null}

          {/* Goal cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-[13px] font-medium text-muted-fg">
                  <Flame className="size-4 text-warn-text" aria-hidden="true" />
                  Calories
                </h2>
                <Badge tone={calorieStatusTone(day.calorieStatus)}>{CALORIE_STATUS_LABEL[day.calorieStatus]}</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="font-mono tnum text-3xl font-semibold tracking-tight">{fmtInt(totals.kcal)}</span>
                <span className="text-sm text-muted-fg">
                  kcal · {goalKcal != null ? `of ${fmtInt(goalKcal)} goal` : 'no goal set'}
                </span>
              </div>
              <div className="mt-2.5">
                <ProgressBar
                  value={totals.kcal}
                  max={goalKcal}
                  tone={kcalOver ? 'destructive' : 'accent'}
                  label="Calories versus calorie goal"
                />
              </div>
              <p className="mt-1.5 font-mono tnum text-xs text-muted-fg">{fmtRemaining(goalKcal, totals.kcal)}</p>
            </Panel>

            <Panel className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-[13px] font-medium text-muted-fg">
                  <Beef className="size-4 text-primary-text" aria-hidden="true" />
                  Protein
                </h2>
                <Badge tone={proteinStatusTone(day.proteinStatus)}>{PROTEIN_STATUS_LABEL[day.proteinStatus]}</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="font-mono tnum text-3xl font-semibold tracking-tight">{fmtGrams(totals.protein)}</span>
                <span className="text-sm text-muted-fg">
                  g · {goalProtein != null ? `of ${fmtInt(goalProtein)} g goal` : 'no goal set'}
                </span>
              </div>
              <div className="mt-2.5">
                <ProgressBar value={totals.protein} max={goalProtein} tone="primary" label="Protein versus protein goal" />
              </div>
              <p className="mt-1.5 font-mono tnum text-xs text-muted-fg">{fmtProteinRemaining(goalProtein, totals.protein)}</p>
            </Panel>
          </div>

          {/* Macro tiles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MacroTile label="Protein" value={fmtGrams(totals.protein)} />
            <MacroTile label="Fibre" value={fmtGrams(totals.fibre)} />
            <MacroTile label="Carbs" value={fmtGrams(totals.carbs)} />
            <MacroTile label="Fat" value={fmtGrams(totals.fat)} />
          </div>

          {/* Macro split */}
          <Panel className="p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <h2 className="text-[13px] font-semibold">Macro split</h2>
              <span className="text-[11px] text-muted-fg">Share of energy from protein, carbs and fat (4 / 4 / 9)</span>
            </div>
            {split ? (
              <>
                <div
                  className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Energy split: protein ${fmtPercent(split.protein, 1)}, carbs ${fmtPercent(split.carbs, 1)}, fat ${fmtPercent(split.fat, 1)}`}
                >
                  {split.protein > 0 ? (
                    <div className="h-full bg-primary" style={{ width: `${split.protein}%` }} />
                  ) : null}
                  {split.carbs > 0 ? <div className="h-full bg-accent" style={{ width: `${split.carbs}%` }} /> : null}
                  {split.fat > 0 ? <div className="h-full bg-chart-waist" style={{ width: `${split.fat}%` }} /> : null}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <li className="flex items-center gap-1.5">
                    <MacroLegendDot className="bg-primary" />
                    <span className="text-fg">Protein</span>
                    <span className="font-mono tnum text-muted-fg">
                      {fmtPercent(split.protein, 1)} · {fmtGrams(totals.protein)} g
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MacroLegendDot className="bg-accent" />
                    <span className="text-fg">Carbs</span>
                    <span className="font-mono tnum text-muted-fg">
                      {fmtPercent(split.carbs, 1)} · {fmtGrams(totals.carbs)} g
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MacroLegendDot className="bg-chart-waist" />
                    <span className="text-fg">Fat</span>
                    <span className="font-mono tnum text-muted-fg">
                      {fmtPercent(split.fat, 1)} · {fmtGrams(totals.fat)} g
                    </span>
                  </li>
                </ul>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted-fg">No energy-bearing macros logged on this date.</p>
            )}
            {proteinDensity(totals.protein, totals.kcal) != null ? (
              <p className="mt-2 text-[11px] text-muted-fg">
                Day protein density:{' '}
                <span className="font-mono tnum text-fg">{fmtGrams(proteinDensity(totals.protein, totals.kcal))} g</span> per
                100 kcal
              </p>
            ) : null}
          </Panel>

          {/* Meals */}
          <div className="space-y-3">
            {day.meals.map((group) => (
              <Panel key={group.meal} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-b border-border bg-muted/50 px-4 py-2">
                  <h2 className="text-[13px] font-semibold">{group.meal}</h2>
                  <span className="font-mono tnum text-xs text-muted-fg">
                    {fmtInt(group.totals.kcal)} kcal · {fmtGrams(group.totals.protein)} g protein
                  </span>
                </div>
                <div className="hidden border-b border-border px-4 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-fg sm:grid sm:grid-cols-[minmax(0,1.8fr)_4.5rem_minmax(0,1fr)_4rem_5rem] sm:gap-3">
                  <span>Dish</span>
                  <span>Portions</span>
                  <span>Serving</span>
                  <span className="text-right">kcal</span>
                  <span className="text-right">Protein</span>
                </div>
                <ul className="divide-y divide-border">
                  {group.entries.map((entry: LogEntry) => {
                    const warns = tracker.warningsByEntry.get(entry.id) ?? [];
                    return (
                      <li
                        key={entry.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 gap-y-0.5 px-4 py-2 sm:grid-cols-[minmax(0,1.8fr)_4.5rem_minmax(0,1fr)_4rem_5rem] sm:items-center sm:gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-fg">
                            <span className="break-words">{entry.dish}</span>
                            {entry.macroSource === 'logged' ? (
                              <span className="rounded border border-border bg-muted px-1 py-px text-[10px] font-normal text-muted-fg">
                                saved values
                              </span>
                            ) : null}
                            <WarningMarker warnings={warns} />
                          </div>
                          <div className="text-[11px] text-muted-fg sm:hidden">
                            {fmtPortion(entry.portions)} × {entry.serving || '—'}
                          </div>
                        </div>
                        <div className="hidden font-mono tnum text-[13px] sm:block">{fmtPortion(entry.portions)}×</div>
                        <div className="hidden truncate text-xs text-muted-fg sm:block" title={entry.serving}>
                          {entry.serving || '—'}
                        </div>
                        <div className="text-right font-mono tnum text-[13px]">{fmtInt(entry.kcal)}</div>
                        <div className="text-right font-mono tnum text-[13px] sm:w-20">{fmtG(entry.protein)}</div>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            ))}
          </div>

          {/* Body metrics */}
          <Panel className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
                <Scale className="size-4 text-muted-fg" aria-hidden="true" />
                Body metrics
              </h2>
              <span className="text-[11px] text-muted-fg">Recorded in Daily Summary</span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Weight</dt>
                <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
                  {day.weightKg != null ? fmtKg(day.weightKg) : <span className="text-muted-fg">—</span>}
                </dd>
              </div>
              <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Waist</dt>
                <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
                  {day.waistCm != null ? fmtCm(day.waistCm) : <span className="text-muted-fg">—</span>}
                </dd>
              </div>
            </dl>
            {day.weightKg == null && day.waistCm == null ? (
              <p className="mt-2 text-xs text-muted-fg">No weight or waist recorded for this date.</p>
            ) : null}
          </Panel>
        </div>
      ) : (
        <div className="space-y-3">
          <EmptyState
            icon={CalendarDays}
            title="Nothing logged on this date"
            action={
              selected !== today ? (
                <button type="button" onClick={() => go(today)} className={btnPrimary}>
                  Go to today
                </button>
              ) : undefined
            }
          >
            <p>
              Log meals in the workbook, then press Refresh. This dashboard only reads the workbook and never writes to it.
            </p>
          </EmptyState>
          {day.weightKg != null || day.waistCm != null ? (
            <Panel className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <Scale className="size-4 text-muted-fg" aria-hidden="true" />
                  Body metrics
                </h2>
                <span className="text-[11px] text-muted-fg">Recorded without any meals — not counted as a logged day</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Weight</dt>
                  <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
                    {day.weightKg != null ? fmtKg(day.weightKg) : <span className="text-muted-fg">—</span>}
                  </dd>
                </div>
                <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Waist</dt>
                  <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
                    {day.waistCm != null ? fmtCm(day.waistCm) : <span className="text-muted-fg">—</span>}
                  </dd>
                </div>
              </dl>
            </Panel>
          ) : null}
          {day.warnings.length > 0 ? (
            <div className="flex items-center gap-2 text-xs text-muted-fg">
              <TriangleAlert className="size-3.5 shrink-0 text-warn-text" aria-hidden="true" />
              {day.warnings.length} data {day.warnings.length === 1 ? 'warning' : 'warnings'} reference this date.
              <Link href="/profile" className="font-medium text-primary-text hover:underline">
                Data Health
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function DayView() {
  return (
    <Suspense fallback={null}>
      <DayViewInner />
    </Suspense>
  );
}
