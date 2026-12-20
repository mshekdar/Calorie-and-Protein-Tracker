'use client';

import Link from 'next/link';
import { ArrowRight, Check, Circle, Dumbbell } from 'lucide-react';
import {
  CHALLENGE_STATUS_LABEL,
  WEEKLY_STRENGTH_GOAL,
  challengeStatusTone,
  weeklyChallengeRemaining,
  type ChallengeStatus,
} from '@/lib/challenge';
import type { WeekRollup } from '@/lib/derive';
import { fmtBody, fmtInt, fmtShortDate, fmtWeekRange } from '@/lib/format';
import { dayHref } from '@/lib/links';
import type { StrengthSession } from '@/lib/types';
import { Badge, Panel, ProgressBar } from './ui';

export function ChallengeStatusBadge({ status }: { status: ChallengeStatus }) {
  return <Badge tone={challengeStatusTone(status)}>{CHALLENGE_STATUS_LABEL[status]}</Badge>;
}

function challengePrompt(week: WeekRollup, today: string): string {
  const done = week.strengthSessions.length;
  const remaining = weeklyChallengeRemaining(done);
  if (week.challengeStatus === 'passed') {
    return `All ${WEEKLY_STRENGTH_GOAL} strength workouts done — challenge passed for this week.`;
  }
  if (week.challengeStatus === 'in_progress') {
    const noun = remaining === 1 ? 'workout' : 'workouts';
    if (week.end === today) {
      return `${remaining} more strength ${noun} needed — today (${fmtShortDate(week.end)}) is the last day of the week.`;
    }
    return `${remaining} more strength ${noun} needed by ${fmtShortDate(week.end)}.`;
  }
  if (week.challengeStatus === 'missed') {
    return `Week ended with ${done} of ${WEEKLY_STRENGTH_GOAL} strength workouts.`;
  }
  return 'No meals or strength sessions recorded for this week.';
}

function SessionSlots({ week }: { week: WeekRollup }) {
  const slots = Array.from({ length: WEEKLY_STRENGTH_GOAL }, (_, i) => week.strengthSessions[i] ?? null);
  return (
    <ul className="grid grid-cols-3 gap-2" aria-label="Strength workouts this week">
      {slots.map((session, i) => (
        <li
          key={i}
          className={`rounded-md border px-2.5 py-2 ${
            session ? 'border-primary/40 bg-primary/5' : 'border-dashed border-border bg-muted/30'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="whitespace-nowrap text-[10px] font-medium uppercase tracking-wide text-muted-fg">
              Workout {i + 1}
            </span>
            {session ? (
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check className="size-3" strokeWidth={3} aria-hidden="true" />
              </span>
            ) : (
              <Circle className="size-4 shrink-0 text-muted-fg/60" aria-hidden="true" />
            )}
          </div>
          <div className={`mt-1 text-xs font-medium ${session ? 'text-fg' : 'text-muted-fg'}`}>
            {session ? fmtShortDate(session.date) : 'Not logged'}
          </div>
          <div className="font-mono tnum text-[11px] text-muted-fg">
            {session ? `${fmtBody(session.minutes)} min` : '—'}
          </div>
        </li>
      ))}
    </ul>
  );
}

function SessionList({ sessions }: { sessions: StrengthSession[] }) {
  if (sessions.length === 0) {
    return (
      <div className="mt-2 rounded-md border border-dashed border-border bg-muted/30 px-3 py-3 text-xs leading-relaxed text-muted-fg">
        No strength sessions recorded yet. Add minutes to{' '}
        <span className="font-mono text-[11px] text-fg">Strength (min)</span> on a Daily Summary row in the workbook,
        then refresh.
      </div>
    );
  }
  return (
    <ul className="mt-2 divide-y divide-border overflow-hidden rounded-md border border-border">
      {sessions.map((session) => (
        <li key={session.date}>
          <Link
            href={dayHref(session.date)}
            className="group flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors hover:bg-muted/50"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Dumbbell className="size-3.5 shrink-0 text-primary-text" aria-hidden="true" />
              <span className="truncate font-medium text-fg">{fmtShortDate(session.date)}</span>
              <span className="text-muted-fg">·</span>
              <span className="font-mono tnum text-fg">{fmtBody(session.minutes)} min</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary-text">
              Day
              <ArrowRight
                className="size-3 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Full weekly challenge card for the Weekly screen. */
export function WeeklyChallengePanel({ week, today }: { week: WeekRollup; today: string }) {
  const done = week.strengthSessions.length;
  return (
    <Panel className="mb-3 overflow-hidden">
      <section aria-labelledby="weekly-challenge-title">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-muted/40 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Dumbbell className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
            <h2 id="weekly-challenge-title" className="text-[13px] font-semibold text-fg">
              Weekly challenge
            </h2>
            <ChallengeStatusBadge status={week.challengeStatus} />
            <span className="text-[11px] text-muted-fg">Monday–Sunday</span>
          </div>
          <span className="font-mono tnum text-[11px] text-muted-fg">
            {week.isCurrentWeek ? 'This week · ' : ''}
            {fmtWeekRange(week.start, week.end)}
          </span>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Target</div>
                <h3 className="text-base font-semibold leading-tight text-fg">
                  {WEEKLY_STRENGTH_GOAL} strength workouts in a week
                </h3>
              </div>
              <div className="font-mono tnum text-2xl font-semibold leading-none text-fg">
                {fmtInt(done)}
                <span className="text-sm font-normal text-muted-fg"> / {WEEKLY_STRENGTH_GOAL}</span>
              </div>
            </div>
            <div className="mt-3">
              <ProgressBar
                value={Math.min(done, WEEKLY_STRENGTH_GOAL)}
                max={WEEKLY_STRENGTH_GOAL}
                tone={week.challengeStatus === 'passed' ? 'primary' : 'accent'}
                label={`Weekly challenge progress: ${done} of ${WEEKLY_STRENGTH_GOAL} strength workouts`}
              />
            </div>
            <p className="mt-2 text-xs leading-snug text-fg">{challengePrompt(week, today)}</p>
            <div className="mt-3">
              <SessionSlots week={week} />
            </div>
          </div>

          <div className="border-t border-border pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">
                Strength logged this week
              </h3>
              <span className="font-mono tnum text-[11px] text-muted-fg">
                {fmtBody(week.strengthMinutes)} min total
              </span>
            </div>
            <SessionList sessions={week.strengthSessions} />
            <p className="mt-2 text-[11px] leading-relaxed text-muted-fg">
              One workout counts per date with{' '}
              <span className="font-mono text-[10px]">Strength (min)</span> above 0 in Daily Summary; weeks run Monday
              to Sunday. This dashboard is read-only — log strength minutes in the workbook, then refresh.
            </p>
          </div>
        </div>
      </section>
    </Panel>
  );
}

/** Compact current-week challenge strip for Day View. */
export function WeeklyChallengeStrip({ week, today }: { week: WeekRollup; today: string }) {
  const done = week.strengthSessions.length;
  return (
    <Panel className="mb-3 px-4 py-3">
      <section aria-labelledby="day-weekly-challenge-title">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
              <Dumbbell className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1.5">
                <h2 id="day-weekly-challenge-title" className="text-[13px] font-semibold text-fg">
                  Weekly challenge
                </h2>
                <ChallengeStatusBadge status={week.challengeStatus} />
              </span>
              <span className="block text-[11px] text-muted-fg">
                {WEEKLY_STRENGTH_GOAL} strength workouts · Mon–Sun · {fmtWeekRange(week.start, week.end)}
              </span>
            </span>
          </span>
          <span className="ml-auto flex items-center gap-2.5">
            <span className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: WEEKLY_STRENGTH_GOAL }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 w-5 rounded-full ${
                    i < done ? 'bg-primary' : 'border border-border bg-muted'
                  }`}
                />
              ))}
            </span>
            <span className="font-mono tnum text-sm font-semibold text-fg">
              {fmtInt(done)}
              <span className="font-normal text-muted-fg"> / {WEEKLY_STRENGTH_GOAL}</span>
            </span>
            <Link
              href="/weekly"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
            >
              Weekly
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </span>
        </div>
        <p className="mt-2 text-xs leading-snug text-muted-fg">
          {challengePrompt(week, today)}
          {week.strengthMinutes > 0 ? ` ${fmtBody(week.strengthMinutes)} min logged so far.` : ''}
        </p>
      </section>
    </Panel>
  );
}

/** Strength minutes recorded on one date (shown on Day View). */
export function StrengthWorkoutNote({ minutes }: { minutes: number }) {
  return (
    <Panel className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Dumbbell className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
        <h2 className="text-[13px] font-semibold">Strength workout</h2>
        <Badge tone="info">Counts toward weekly challenge</Badge>
      </div>
      <span className="font-mono tnum text-sm font-semibold">{fmtBody(minutes)} min</span>
    </Panel>
  );
}
