'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Info,
  Target,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import {
  CHALLENGE_STATUS_LABEL,
  challengeStatusTone,
} from '@/lib/challenge';
import {
  fmtBody,
  fmtDayMonth,
  fmtInt,
  fmtMediumDate,
  fmtWeekRange,
  fmtWeekday,
} from '@/lib/format';
import type { Tone } from '@/lib/status';
import {
  buildWorkoutWeek,
  stepStatus,
  type WorkoutSession,
  type WorkoutSessionKind,
  type WorkoutWeekDay,
  type WorkoutWeekSummary,
} from '@/lib/workouts';
import { useTrackerData } from '@/components/SnapshotProvider';
import { WorkoutStepsChart } from '@/components/WorkoutStepsChart';
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  btnSecondary,
} from '@/components/ui';

interface KindMeta {
  label: string;
  icon: LucideIcon;
  tile: string;
  tone: Tone;
}

const KIND_META: Record<WorkoutSessionKind, KindMeta> = {
  strength: {
    label: 'Strength',
    icon: Dumbbell,
    tile: 'border-primary/40 bg-primary/10 text-primary-text',
    tone: 'success',
  },
  cardio: {
    label: 'Cardio',
    icon: HeartPulse,
    tile: 'border-accent/50 bg-accent/10 text-warn-text',
    tone: 'warn',
  },
  mixed: {
    label: 'Strength + Cardio',
    icon: Activity,
    tile: 'border-primary/40 bg-primary/10 text-primary-text',
    tone: 'info',
  },
  workout: {
    label: 'Workout',
    icon: Timer,
    tile: 'border-primary/30 bg-muted text-primary-text',
    tone: 'info',
  },
};

function shortDayLabel(date: string): string {
  return `${fmtWeekday(date).slice(0, 3)} ${fmtDayMonth(date).split(' ')[0]}`;
}

// ---------- Weekly summary tiles ----------

function KpiTile({
  label,
  icon: Icon,
  value,
  unit,
  badge,
  progress,
  footnote,
}: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  unit?: string;
  badge?: ReactNode;
  progress?: { value: number; max: number; label: string; tone?: 'primary' | 'accent' | 'destructive' };
  footnote: string;
}) {
  return (
    <Panel className="flex h-full flex-col p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">{label}</span>
        <Icon className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
      </div>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <span className="font-mono tnum text-2xl font-semibold leading-none text-fg">{value}</span>
        {unit ? <span className="text-xs text-muted-fg">{unit}</span> : null}
        {badge ? <span className="ml-auto">{badge}</span> : null}
      </div>
      {progress ? (
        <div className="mt-2.5">
          <ProgressBar
            value={progress.value}
            max={progress.max}
            tone={progress.tone ?? 'primary'}
            label={progress.label}
          />
        </div>
      ) : null}
      <p className="mt-auto pt-2 text-[11px] leading-snug text-muted-fg">{footnote}</p>
    </Panel>
  );
}

// ---------- Weekly step goal panel ----------

function StepRing({ pct }: { pct: number | null }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const clamped = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  return (
    <div
      className="relative size-20 shrink-0"
      role="img"
      aria-label={pct == null ? 'No weekly step goal set' : `${pct}% of the weekly step goal`}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgb(var(--c-muted))" strokeWidth="10" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgb(var(--c-primary))"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono tnum text-lg font-semibold leading-none text-fg">
          {pct == null ? '—' : `${pct}%`}
        </span>
        <span className="mt-0.5 text-[10px] leading-none text-muted-fg">
          {pct == null ? 'no goal' : 'of goal'}
        </span>
      </div>
    </div>
  );
}

function StepDayRow({
  day,
  today,
  dailyGoal,
}: {
  day: WorkoutWeekDay;
  today: string;
  dailyGoal: number | null;
}) {
  const status = stepStatus(day, today, dailyGoal);
  const isToday = status === 'today';
  const pct =
    day.steps != null && dailyGoal != null && dailyGoal > 0
      ? Math.min(100, (day.steps / dailyGoal) * 100)
      : day.steps != null
        ? 100
        : 0;
  const barColor =
    status === 'hit' || status === 'logged'
      ? 'bg-primary'
      : isToday
        ? 'bg-accent'
        : status === 'below'
          ? 'bg-accent/70'
          : 'bg-transparent';

  return (
    <li
      className={`grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-md py-1.5 ${
        isToday ? 'bg-muted/60 px-2' : ''
      }`}
    >
      <span className={`whitespace-nowrap text-[11px] ${isToday ? 'font-medium text-fg' : 'text-muted-fg'}`}>
        {shortDayLabel(day.date)}
      </span>
      <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className={`block h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="flex items-center justify-end gap-1.5">
        {day.steps == null ? (
          <span className="text-[11px] text-muted-fg">—</span>
        ) : (
          <span className="whitespace-nowrap font-mono tnum text-xs text-fg">{fmtInt(day.steps)}</span>
        )}
        {status === 'hit' ? (
          <Check className="size-3.5 shrink-0 text-primary-text" aria-label="Goal met" />
        ) : isToday ? (
          <Badge tone="info">Today</Badge>
        ) : status === 'below' ? (
          <Circle className="size-3 shrink-0 text-muted-fg/60" aria-label="Below goal" />
        ) : (
          <span className="size-3.5 shrink-0" aria-hidden="true" />
        )}
      </span>
    </li>
  );
}

function StepGoalPanel({
  summary,
  days,
  today,
}: {
  summary: WorkoutWeekSummary;
  days: WorkoutWeekDay[];
  today: string;
}) {
  const {
    totalSteps,
    weeklyStepGoal,
    dailyStepGoal,
    stepPct,
    stepsRemaining,
    remainingDays,
    requiredPerDay,
  } = summary;

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-start gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
          <Target className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-fg">Weekly step goal</h2>
          <p className="text-[11px] text-muted-fg">
            Mon–Sun ·{' '}
            {dailyStepGoal != null ? `${fmtInt(dailyStepGoal)} steps a day` : 'no steps goal in Weekly Summary'}
          </p>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-4">
          <StepRing pct={stepPct} />
          <div className="min-w-0">
            <div className="font-mono tnum text-xl font-semibold leading-tight text-fg">
              {fmtInt(totalSteps)}
            </div>
            <div className="text-xs text-muted-fg">
              {weeklyStepGoal != null ? `of ${fmtInt(weeklyStepGoal)} steps` : 'steps logged this week'}
            </div>
            {stepPct != null ? (
              <div className="mt-1.5">
                <Badge tone={stepPct >= 100 ? 'success' : 'warn'}>{stepPct}% complete</Badge>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed text-fg">
          {weeklyStepGoal == null ? (
            <span className="text-muted-fg">
              Add a &ldquo;Cardio challenge: steps per week&rdquo; value to the Weekly Summary tab to see goal
              progress.
            </span>
          ) : stepsRemaining != null && stepsRemaining > 0 ? (
            remainingDays > 0 && requiredPerDay != null ? (
              <>
                <span className="font-medium">{fmtInt(stepsRemaining)} steps to go</span>{' '}
                <span className="text-muted-fg">
                  across {remainingDays} remaining {remainingDays === 1 ? 'day' : 'days'} — about{' '}
                  {fmtInt(requiredPerDay)} a day to reach the weekly goal.
                </span>
              </>
            ) : (
              <span className="font-medium">{fmtInt(stepsRemaining)} steps short of the weekly goal.</span>
            )
          ) : (
            <span className="font-medium">Weekly step goal reached.</span>
          )}
        </div>

        <ul className="mt-3 space-y-0.5" aria-label="Daily steps against the goal">
          {days.map((day) => (
            <StepDayRow key={day.date} day={day} today={today} dailyGoal={dailyStepGoal} />
          ))}
        </ul>
      </div>
    </Panel>
  );
}

// ---------- Workout session list ----------

function sessionMeta(session: WorkoutSession): string {
  const parts: string[] = [];
  if (session.durationMin != null) parts.push(`${fmtBody(session.durationMin)} min`);
  if (session.strengthMin != null && session.cardioMin != null) {
    parts.push(`${fmtBody(session.strengthMin)} min strength`);
    parts.push(`${fmtBody(session.cardioMin)} min cardio`);
  }
  if (session.calories != null) parts.push(`${fmtInt(session.calories)} kcal`);
  if (session.avgHr != null) parts.push(`HR ${fmtBody(session.avgHr)} bpm`);
  if (parts.length === 0 && session.steps != null) parts.push(`${fmtInt(session.steps)} steps`);
  return parts.join(' · ');
}

function WorkoutListPanel({
  sessions,
  summary,
  today,
  selectedId,
  onSelect,
}: {
  sessions: WorkoutSession[];
  summary: WorkoutWeekSummary;
  today: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-start gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
          <Dumbbell className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-fg">Sessions this week</h2>
          <p className="text-[11px] text-muted-fg">
            {summary.sessionCount} logged · {fmtBody(summary.workoutMinutes)} min · {summary.strengthDone}/
            {summary.strengthGoal} strength
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <p className="px-4 py-5 text-xs leading-relaxed text-muted-fg">
          No workout sessions recorded this week. Add{' '}
          <span className="font-mono text-[11px] text-fg">Strength (min)</span>,{' '}
          <span className="font-mono text-[11px] text-fg">Cardio (min)</span> or{' '}
          <span className="font-mono text-[11px] text-fg">Workout duration (min)</span> to a Daily Summary row in
          the workbook, then refresh.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {sessions.map((session) => {
            const meta = KIND_META[session.kind];
            const Icon = meta.icon;
            const isToday = session.date === today;
            const isSelected = session.id === selectedId;

            return (
              <li key={session.id}>
                <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-stretch gap-2 px-3 py-2">
                  <div className="flex flex-col justify-center leading-tight">
                    <span className={`text-[11px] font-medium ${isToday ? 'text-primary-text' : 'text-fg'}`}>
                      {fmtWeekday(session.date).slice(0, 3)}
                    </span>
                    <span className="mt-0.5 font-mono tnum text-[11px] text-muted-fg">
                      {fmtDayMonth(session.date)}
                    </span>
                    {isToday ? (
                      <span className="mt-0.5 text-[10px] font-medium leading-none text-primary-text">Today</span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelect(session.id)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border bg-card hover:bg-muted/60'
                    }`}
                  >
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-md border ${meta.tile}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium text-fg">{meta.label}</span>
                        {session.countsForChallenge ? (
                          <Badge tone="success" className="hidden sm:inline-flex">
                            Challenge
                          </Badge>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block truncate font-mono tnum text-[11px] text-muted-fg">
                        {sessionMeta(session)}
                      </span>
                    </span>
                    {isSelected ? (
                      <Check className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-muted-fg" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="border-t border-border px-4 py-2.5 text-[11px] leading-relaxed text-muted-fg">
        Select a logged session to see its details. Strength sessions count toward the Weekly challenge (3 per
        Monday–Sunday week).
      </p>
    </Panel>
  );
}

// ---------- Selected workout detail ----------

function StatTile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/40 px-3 py-2.5">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-fg">{label}</div>
      <div className="mt-1 font-mono tnum text-base font-semibold leading-none text-fg">
        {value}{' '}
        <span className="font-sans text-[11px] font-normal text-muted-fg">{unit}</span>
      </div>
    </div>
  );
}

function WorkoutDetailPanel({ session }: { session: WorkoutSession }) {
  const meta = KIND_META[session.kind];
  const Icon = meta.icon;
  const stats: Array<{ label: string; value: string; unit: string }> = [];
  if (session.durationMin != null) {
    stats.push({ label: 'Workout duration', value: fmtBody(session.durationMin), unit: 'min' });
  }
  if (session.strengthMin != null) {
    stats.push({ label: 'Strength', value: fmtBody(session.strengthMin), unit: 'min' });
  }
  if (session.cardioMin != null) {
    stats.push({ label: 'Cardio', value: fmtBody(session.cardioMin), unit: 'min' });
  }
  if (session.calories != null) {
    stats.push({ label: 'Workout calories', value: fmtInt(session.calories), unit: 'kcal' });
  }
  if (session.avgHr != null) {
    stats.push({ label: 'Avg heart rate', value: fmtBody(session.avgHr), unit: 'bpm' });
  }
  if (session.activeMin != null) {
    stats.push({ label: 'Active time', value: fmtBody(session.activeMin), unit: 'min' });
  }
  if (session.totalBurnedKcal != null) {
    stats.push({ label: 'Total burned', value: fmtInt(session.totalBurnedKcal), unit: 'kcal' });
  }
  if (session.activityCaloriesKcal != null) {
    stats.push({ label: 'Activity calories', value: fmtInt(session.activityCaloriesKcal), unit: 'kcal' });
  }
  if (session.steps != null) {
    stats.push({ label: 'Steps', value: fmtInt(session.steps), unit: 'steps' });
  }

  return (
    <Panel className="overflow-hidden">
      <section aria-labelledby="workout-detail-title" aria-live="polite">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-md border ${meta.tile}`}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 id="workout-detail-title" className="text-base font-semibold leading-tight text-fg">
                  {meta.label}
                </h2>
                <Badge tone="muted">Daily Summary</Badge>
                {session.countsForChallenge ? <Badge tone="success">Counts to challenge</Badge> : null}
              </div>
              <p className="mt-1 text-xs text-muted-fg">{fmtMediumDate(session.date)}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((stat) => (
              <StatTile key={stat.label} {...stat} />
            ))}
          </div>

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed">
            <span className="font-medium text-fg">Read from the workbook. </span>
            <span className="text-muted-fg">
              These are the activity values recorded on this date&rsquo;s Daily Summary row. Individual exercises,
              sets, reps and session notes are not recorded in the workbook.
            </span>
          </div>
        </div>
      </section>
    </Panel>
  );
}

// ---------- Screen ----------

export function WorkoutsView() {
  const { snapshot, today } = useTrackerData();
  const week = useMemo(() => buildWorkoutWeek(snapshot, today), [snapshot, today]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected =
    week.sessions.find((s) => s.id === selectedId) ??
    week.sessions.find((s) => s.date === week.today) ??
    week.sessions[week.sessions.length - 1] ??
    null;
  const todaySession = week.sessions.find((s) => s.date === week.today);
  const { summary } = week;

  const stepsFootnote =
    summary.trackedStepDays > 0
      ? `${fmtInt(summary.dailyAvg)} daily avg · ${summary.goalDays} of ${summary.trackedStepDays} logged days at goal`
      : 'No steps logged this week yet';

  return (
    <div>
      <PageHeader
        title="Workouts"
        subtitle={`Strength, cardio and daily steps from Daily Summary · ${fmtWeekRange(week.start, week.end)}`}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[13px] font-medium text-fg">
              <CalendarDays className="size-3.5 text-muted-fg" aria-hidden="true" />
              {fmtWeekRange(week.start, week.end)}
            </span>
            <Link href="/weekly" className={btnSecondary}>
              Weekly challenge
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {!week.hasAnyActivity ? (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-accent/50 bg-card px-3 py-2.5 text-xs leading-relaxed">
          <Info className="mt-0.5 size-4 shrink-0 text-warn-text" aria-hidden="true" />
          <p className="text-muted-fg">
            <span className="font-medium text-fg">No activity recorded this week yet.</span> Add steps,
            strength minutes, cardio minutes or workout totals to the Daily Summary tab in the workbook, then
            refresh.
          </p>
        </div>
      ) : null}

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile
          label="Steps this week"
          icon={Footprints}
          value={fmtInt(summary.totalSteps)}
          unit={summary.weeklyStepGoal != null ? `/ ${fmtInt(summary.weeklyStepGoal)}` : undefined}
          progress={
            summary.weeklyStepGoal != null
              ? {
                  value: summary.totalSteps,
                  max: summary.weeklyStepGoal,
                  label: `Weekly steps progress: ${fmtInt(summary.totalSteps)} of ${fmtInt(summary.weeklyStepGoal)} steps`,
                }
              : undefined
          }
          footnote={stepsFootnote}
        />
        <KpiTile
          label="Strength workouts"
          icon={Dumbbell}
          value={`${summary.strengthDone} / ${summary.strengthGoal}`}
          badge={
            <Badge tone={challengeStatusTone(summary.challengeStatus)}>
              {CHALLENGE_STATUS_LABEL[summary.challengeStatus]}
            </Badge>
          }
          progress={{
            value: Math.min(summary.strengthDone, summary.strengthGoal),
            max: summary.strengthGoal,
            label: `Weekly challenge progress: ${summary.strengthDone} of ${summary.strengthGoal} strength workouts`,
            tone: summary.challengeStatus === 'passed' ? 'primary' : 'accent',
          }}
          footnote={`${fmtBody(summary.strengthMinutes)} min across ${summary.strengthDone} strength ${
            summary.strengthDone === 1 ? 'session' : 'sessions'
          }`}
        />
        <KpiTile
          label="Workout time"
          icon={Timer}
          value={fmtBody(summary.workoutMinutes)}
          unit="min"
          footnote={`${summary.sessionCount} ${summary.sessionCount === 1 ? 'session' : 'sessions'} logged · ${
            todaySession?.durationMin != null
              ? `${fmtBody(todaySession.durationMin)} min today`
              : 'no session today'
          }`}
        />
        <KpiTile
          label="Workout calories"
          icon={Flame}
          value={fmtInt(summary.workoutCalories)}
          unit="kcal"
          footnote={`${fmtInt(summary.todayCalories)} kcal today · from Daily Summary`}
        />
      </div>

      <div className="mb-3 grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-start gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
                <Footprints className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[13px] font-semibold text-fg">Steps this week</h2>
                <p className="text-[11px] text-muted-fg">
                  {summary.dailyStepGoal != null
                    ? `Daily steps vs a ${fmtInt(summary.dailyStepGoal)}-step goal · from Daily Summary`
                    : 'Daily steps from Daily Summary · no steps goal in Weekly Summary'}
                </p>
              </div>
            </div>
            <span className="whitespace-nowrap text-right font-mono tnum text-xs text-muted-fg">
              <span className="block text-sm font-semibold text-fg">{fmtInt(summary.totalSteps)}</span>
              {summary.weeklyStepGoal != null
                ? `of ${fmtInt(summary.weeklyStepGoal)} steps`
                : 'steps logged'}
            </span>
          </div>
          <div className="flex-1 px-2 pb-2 pt-3 sm:px-3">
            <WorkoutStepsChart
              days={week.days}
              today={week.today}
              dailyStepGoal={summary.dailyStepGoal}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border px-4 py-2.5 text-[11px] text-muted-fg">
            {summary.dailyStepGoal != null ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0 w-5 border-t border-dashed border-muted-fg" aria-hidden="true" />
                Goal line · {fmtInt(summary.dailyStepGoal)} steps
              </span>
            ) : (
              <span />
            )}
            <span className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-sm bg-primary" aria-hidden="true" />
                Goal met
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-sm bg-accent" aria-hidden="true" />
                Below goal / today so far
              </span>
            </span>
          </div>
        </Panel>

        <StepGoalPanel summary={summary} days={week.days} today={week.today} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)] lg:items-start">
        <WorkoutListPanel
          sessions={week.sessions}
          summary={summary}
          today={week.today}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
        />
        {selected ? (
          <WorkoutDetailPanel session={selected} />
        ) : (
          <Panel className="p-4">
            <EmptyState icon={Activity} title="No workout session to show">
              Training columns on the Daily Summary tab — Strength (min), Cardio (min), Workout duration (min),
              Workout calories (kcal) and Avg heart rate (bpm) — fill this panel when recorded.
            </EmptyState>
          </Panel>
        )}
      </div>
    </div>
  );
}
