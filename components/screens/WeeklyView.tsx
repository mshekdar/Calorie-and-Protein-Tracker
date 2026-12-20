'use client';

import { CalendarRange } from 'lucide-react';
import { WEEKLY_STRENGTH_GOAL } from '@/lib/challenge';
import { fmtBody, fmtGrams, fmtInt, fmtMediumDate, fmtWeekRange } from '@/lib/format';
import { useTrackerData } from '@/components/SnapshotProvider';
import { ChallengeStatusBadge, WeeklyChallengePanel } from '@/components/WeeklyChallenge';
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
        subtitle={`Monday–Sunday weeks · Weekly challenge: ${WEEKLY_STRENGTH_GOAL} strength workouts per week · ${weeks.length} ${weeks.length === 1 ? 'week' : 'weeks'} from the first tracked week to the current week · newest first`}
      />
      <WeeklyChallengePanel week={tracker.currentWeek} today={tracker.today} />
      {weeks.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No weeks yet">
          Log a meal in the workbook and refresh to see weekly averages.
        </EmptyState>
      ) : (
        <Panel className="overflow-hidden">
          <p className="border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-fg min-[1440px]:hidden">
            Scroll the table sideways to see every column →
          </p>
          <div
            role="region"
            aria-label="Weekly summaries table, scroll sideways for every column"
            tabIndex={0}
            className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/50"
          >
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
                  <th scope="col" className={thNumClass}>
                    <span className="block">Challenge</span>
                    <span className="block text-[10px] font-normal normal-case tracking-normal">
                      of {WEEKLY_STRENGTH_GOAL} strength
                    </span>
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
                          <span className="font-medium text-fg">
                            {w.averageEnd == null
                              ? fmtMediumDate(w.start)
                              : fmtWeekRange(w.start, w.averageEnd)}
                          </span>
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
                      <td className={`${tdClass} whitespace-nowrap text-right`}>
                        <span className="inline-flex items-center justify-end gap-1.5">
                          <span
                            className={`font-mono tnum ${
                              w.strengthSessions.length >= WEEKLY_STRENGTH_GOAL
                                ? 'font-medium text-primary-text'
                                : w.strengthSessions.length === 0
                                  ? 'text-muted-fg'
                                  : ''
                            }`}
                          >
                            {w.strengthSessions.length}/{WEEKLY_STRENGTH_GOAL}
                          </span>
                          <ChallengeStatusBadge status={w.challengeStatus} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-3 py-2 text-[11px] leading-relaxed text-muted-fg">
            Averages use logged days only and exclude Today while it is still in progress, so they reflect completed past
            days; the current week's range ends yesterday (shown as its Monday until a day completes). Weight and waist
            averages use past dates that recorded them (even if no meals were logged). Target days count logged days with
            calorie status On target (completed days only) or protein status Target hit; a day still in progress is not
            counted for calories until the day is over. The weekly challenge still runs Monday–Sunday and counts one
            strength workout per date with Strength (min) above 0 in Daily Summary; 3 pass a week, weeks stay In progress
            through Sunday, and unfinished past weeks are Missed.
          </p>
        </Panel>
      )}
    </div>
  );
}
