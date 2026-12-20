'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Scale } from 'lucide-react';
import { SCALE_METRICS, scaleMetricValue } from '@/lib/bodyMetrics';
import { fmtBody, fmtGrams, fmtInt, fmtMediumDate } from '@/lib/format';
import { dayHref } from '@/lib/links';
import {
  CALORIE_STATUS_LABEL,
  PROTEIN_STATUS_LABEL,
  calorieStatusTone,
  proteinStatusTone,
} from '@/lib/status';
import { ScaleMetricGroups } from '@/components/BodyMetrics';
import { useTrackerData } from '@/components/SnapshotProvider';
import {
  Badge,
  PageHeader,
  Panel,
  tableClass,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass,
  theadClass,
} from '@/components/ui';

export function HistoryView() {
  const { tracker } = useTrackerData();
  const router = useRouter();
  const rows = [...tracker.days].reverse();
  const scaleRows = [...tracker.scaleMetrics].reverse();

  return (
    <div>
      <PageHeader
        title="History"
        subtitle={`${fmtMediumDate(tracker.rangeStart)} → ${fmtMediumDate(tracker.rangeEnd)} · ${tracker.loggedDays.length} logged ${tracker.loggedDays.length === 1 ? 'day' : 'days'} · newest first · select a row to open its Day View`}
      />
      <Panel className="overflow-hidden">
        <p className="border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-fg sm:hidden">
          Swipe the table sideways to see every column →
        </p>
        <div className="overflow-x-auto">
          <table className={`${tableClass} min-w-[1040px]`}>
            <thead className={theadClass}>
              <tr>
                <th scope="col" className={thClass}>
                  Date
                </th>
                <th scope="col" className={`${thClass} text-center`}>
                  Logged
                </th>
                <th scope="col" className={thNumClass}>
                  Calories (kcal)
                </th>
                <th scope="col" className={thNumClass}>
                  Protein (g)
                </th>
                <th scope="col" className={thNumClass}>
                  Fibre (g)
                </th>
                <th scope="col" className={thNumClass}>
                  Carbs (g)
                </th>
                <th scope="col" className={thNumClass}>
                  Fat (g)
                </th>
                <th scope="col" className={thClass}>
                  Calorie status
                </th>
                <th scope="col" className={thClass}>
                  Protein status
                </th>
                <th scope="col" className={thNumClass}>
                  Weight (kg)
                </th>
                <th scope="col" className={thNumClass}>
                  Waist (cm)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((day) => {
                const href = dayHref(day.date);
                return (
                  <tr
                    key={day.date}
                    onClick={() => router.push(href)}
                    className="cursor-pointer transition-colors hover:bg-muted/60"
                  >
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <Link
                        href={href}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-primary-text hover:underline"
                      >
                        {fmtMediumDate(day.date)}
                      </Link>
                      {day.date === tracker.today ? (
                        <Badge tone="info" className="ml-1.5">
                          Today
                        </Badge>
                      ) : null}
                    </td>
                    <td className={`${tdClass} text-center`}>
                      {day.logged ? (
                        <>
                          <Check className="mx-auto size-4 text-primary-text" aria-hidden="true" />
                          <span className="sr-only">Logged</span>
                        </>
                      ) : (
                        <>
                          <span className="text-muted-fg" aria-hidden="true">
                            —
                          </span>
                          <span className="sr-only">Not logged</span>
                        </>
                      )}
                    </td>
                    <td className={`${tdNumClass} ${day.logged ? 'font-medium' : 'text-muted-fg'}`}>
                      {day.logged ? fmtInt(day.totals.kcal) : '—'}
                    </td>
                    <td className={`${tdNumClass} ${day.logged ? '' : 'text-muted-fg'}`}>
                      {day.logged ? fmtGrams(day.totals.protein) : '—'}
                    </td>
                    <td className={`${tdNumClass} ${day.logged ? '' : 'text-muted-fg'}`}>
                      {day.logged ? fmtGrams(day.totals.fibre) : '—'}
                    </td>
                    <td className={`${tdNumClass} ${day.logged ? '' : 'text-muted-fg'}`}>
                      {day.logged ? fmtGrams(day.totals.carbs) : '—'}
                    </td>
                    <td className={`${tdNumClass} ${day.logged ? '' : 'text-muted-fg'}`}>
                      {day.logged ? fmtGrams(day.totals.fat) : '—'}
                    </td>
                    <td className={tdClass}>
                      <Badge tone={calorieStatusTone(day.calorieStatus)}>
                        {CALORIE_STATUS_LABEL[day.calorieStatus]}
                      </Badge>
                    </td>
                    <td className={tdClass}>
                      <Badge tone={proteinStatusTone(day.proteinStatus)}>
                        {PROTEIN_STATUS_LABEL[day.proteinStatus]}
                      </Badge>
                    </td>
                    <td className={`${tdNumClass} ${day.weightKg == null ? 'text-muted-fg' : ''}`}>
                      {day.weightKg != null ? fmtBody(day.weightKg) : '—'}
                    </td>
                    <td className={`${tdNumClass} ${day.waistCm == null ? 'text-muted-fg' : ''}`}>
                      {day.waistCm != null ? fmtBody(day.waistCm) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border px-3 py-2 text-[11px] text-muted-fg">
          Dates without meals keep any recorded weight, waist or scale readings but are not logged days. Statuses are
          computed from the current goals ({tracker.snapshot.goals.calories != null ? `${fmtInt(tracker.snapshot.goals.calories)} kcal` : 'no calorie goal'} ceiling ·{' '}
          {tracker.snapshot.goals.protein != null ? `${fmtInt(tracker.snapshot.goals.protein)} g` : 'no protein goal'} protein floor).
        </p>
      </Panel>

      <Panel className="mt-3 overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <Scale className="size-4 text-muted-fg" aria-hidden="true" />
            Scale measurements
          </h2>
          <p className="mt-0.5 text-xs text-muted-fg">
            Body-composition readings from Daily Summary · {scaleRows.length} recorded{' '}
            {scaleRows.length === 1 ? 'date' : 'dates'} · newest first · select a date to open its Day View
          </p>
        </div>
        {scaleRows.length === 0 ? (
          <p className="px-4 py-5 text-xs text-muted-fg">
            No scale measurements recorded yet. Add the scale columns to Daily Summary in the workbook, then refresh.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {scaleRows.map((metric) => {
              const href = dayHref(metric.date);
              const count = SCALE_METRICS.filter((m) => scaleMetricValue(metric, m.key) != null).length;
              return (
                <section key={metric.date} className="px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <Link
                        href={href}
                        className="text-[13px] font-medium text-primary-text hover:underline"
                      >
                        {fmtMediumDate(metric.date)}
                      </Link>
                      {metric.date === tracker.today ? <Badge tone="info">Today</Badge> : null}
                      <span className="text-[11px] text-muted-fg">
                        {count} of {SCALE_METRICS.length} readings
                      </span>
                    </div>
                    <Link
                      href={href}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-text hover:underline"
                    >
                      Open day
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                  <ScaleMetricGroups metric={metric} className="mt-2.5" />
                </section>
              );
            })}
          </div>
        )}
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-fg">
          Readings are copied verbatim from the scale columns in Daily Summary (AC–AS); a dash or missing field means
          that value was not recorded on that date. Weight and waist are in the daily history above.
        </p>
      </Panel>
    </div>
  );
}
