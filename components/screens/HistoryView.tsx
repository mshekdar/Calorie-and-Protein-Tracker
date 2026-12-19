'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { fmtBody, fmtGrams, fmtInt, fmtMediumDate } from '@/lib/format';
import { dayHref } from '@/lib/links';
import {
  CALORIE_STATUS_LABEL,
  PROTEIN_STATUS_LABEL,
  calorieStatusTone,
  proteinStatusTone,
} from '@/lib/status';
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
          Dates without meals keep any recorded weight or waist but are not logged days. Statuses are computed from the
          current goals ({tracker.snapshot.goals.calories != null ? `${fmtInt(tracker.snapshot.goals.calories)} kcal` : 'no calorie goal'} ceiling ·{' '}
          {tracker.snapshot.goals.protein != null ? `${fmtInt(tracker.snapshot.goals.protein)} g` : 'no protein goal'} protein floor).
        </p>
      </Panel>
    </div>
  );
}
