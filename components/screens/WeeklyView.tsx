'use client';

import { CalendarRange } from 'lucide-react';
import { fmtBody, fmtGrams, fmtInt, fmtWeekRange } from '@/lib/format';
import { useTrackerData } from '@/components/SnapshotProvider';
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  tableClass,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass,
  theadClass,
} from '@/components/ui';

export function WeeklyView() {
  const { tracker } = useTrackerData();
  const weeks = [...tracker.weeks].reverse();

  return (
    <div>
      <PageHeader
        title="Weekly"
        subtitle={`Monday–Sunday weeks · ${weeks.length} ${weeks.length === 1 ? 'week' : 'weeks'} from the first logged week to the current week · newest first`}
      />
      {weeks.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No weeks yet">
          Log a meal in the workbook and refresh to see weekly averages.
        </EmptyState>
      ) : (
        <Panel className="overflow-hidden">
          <p className="border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-fg sm:hidden">
            Swipe the table sideways to see every column →
          </p>
          <div className="overflow-x-auto">
            <table className={`${tableClass} min-w-[820px] [&_td]:px-2 [&_th]:px-2`}>
              <thead className={theadClass}>
                <tr>
                  <th scope="col" className={thClass}>
                    Week
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Days logged</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg kcal</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">kcal</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg protein</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">g</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg fibre</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">g</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg carbs</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">g</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg fat</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">g</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg weight</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">kg</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Avg waist</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">cm</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Calorie target</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">days</span>
                  </th>
                  <th scope="col" className={thNumClass}>
                    <span className="block">Protein target</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">days</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {weeks.map((w) => {
                  const empty = w.daysLogged === 0;
                  const muted = empty ? 'text-muted-fg' : '';
                  return (
                    <tr key={w.start} className={w.isCurrentWeek ? 'bg-muted/40' : undefined}>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-fg">{fmtWeekRange(w.start, w.end)}</span>
                          {w.isCurrentWeek ? <Badge tone="info">This week</Badge> : null}
                        </div>
                      </td>
                      <td className={`${tdNumClass} ${muted}`}>{fmtInt(w.daysLogged)}</td>
                      <td className={`${tdNumClass} ${muted}`}>{empty ? '—' : fmtInt(w.avgKcal)}</td>
                      <td className={`${tdNumClass} ${muted}`}>{empty ? '—' : fmtGrams(w.avgProtein)}</td>
                      <td className={`${tdNumClass} ${muted}`}>{empty ? '—' : fmtGrams(w.avgFibre)}</td>
                      <td className={`${tdNumClass} ${muted}`}>{empty ? '—' : fmtGrams(w.avgCarbs)}</td>
                      <td className={`${tdNumClass} ${muted}`}>{empty ? '—' : fmtGrams(w.avgFat)}</td>
                      <td className={`${tdNumClass} ${w.avgWeightKg == null ? 'text-muted-fg' : ''}`}>
                        {w.avgWeightKg == null ? '—' : fmtBody(w.avgWeightKg)}
                      </td>
                      <td className={`${tdNumClass} ${w.avgWaistCm == null ? 'text-muted-fg' : ''}`}>
                        {w.avgWaistCm == null ? '—' : fmtBody(w.avgWaistCm)}
                      </td>
                      <td className={`${tdNumClass} ${w.calorieTargetDays === 0 ? 'text-muted-fg' : ''}`}>
                        {w.calorieTargetDays}
                      </td>
                      <td className={`${tdNumClass} ${w.proteinTargetDays === 0 ? 'text-muted-fg' : ''}`}>
                        {w.proteinTargetDays}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-3 py-2 text-[11px] leading-relaxed text-muted-fg">
            Averages use logged days only; weight and waist averages use whichever dates recorded them (even if no meals
            were logged). Target days count logged days with calorie status On target (completed days only) or protein
            status Target hit; a day still in progress is not counted for calories until the day is over.
          </p>
        </Panel>
      )}
    </div>
  );
}
