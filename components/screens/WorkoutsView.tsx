'use client';

import { useState, type ReactNode } from 'react';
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
  Moon,
  Target,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { fmtDayMonth, fmtInt, fmtMediumDate, fmtWeekRange, fmtWeekday } from '@/lib/format';
import type { Tone } from '@/lib/status';
import {
  MOCK_STEP_DAYS,
  MOCK_STEP_GOAL,
  MOCK_WEEK,
  MOCK_WORKOUTS,
  stepStatus,
  summarizeMockWeek,
  type MockStepDay,
  type MockWorkout,
  type WorkoutIntensity,
  type WorkoutKind,
} from '@/lib/workoutMock';
import { WorkoutStepsChart } from '@/components/WorkoutStepsChart';
import {
  Badge,
  PageHeader,
  Panel,
  ProgressBar,
  btnSecondary,
  tableClass,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass,
  theadClass,
} from '@/components/ui';

interface KindMeta {
  label: string;
  icon: LucideIcon;
  tile: string;
  tone: Tone;
}

const KIND_META: Record<WorkoutKind, KindMeta> = {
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
  mobility: {
    label: 'Mobility',
    icon: Activity,
    tile: 'border-primary/30 bg-muted text-primary-text',
    tone: 'info',
  },
  rest: {
    label: 'Rest',
    icon: Moon,
    tile: 'border-border bg-muted text-muted-fg',
    tone: 'muted',
  },
};

const INTENSITY_TONE: Record<WorkoutIntensity, Tone> = {
  Low: 'muted',
  Moderate: 'info',
  High: 'warn',
};

const SUMMARY = summarizeMockWeek();

const LOGGED_WORKOUTS = MOCK_WORKOUTS.filter((w) => w.status === 'done');

const PLANNED_WORKOUTS = MOCK_WORKOUTS.filter((w) => w.status === 'planned');

const TODAY_WORKOUT = MOCK_WORKOUTS.find(
  (w) => w.status === 'done' && w.date === MOCK_WEEK.today,
);

const DEFAULT_WORKOUT_ID = TODAY_WORKOUT?.id ?? MOCK_WORKOUTS[0].id;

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

function StepRing({ pct }: { pct: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      className="relative size-20 shrink-0"
      role="img"
      aria-label={`${pct}% of the weekly step goal`}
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
        <span className="font-mono tnum text-lg font-semibold leading-none text-fg">{pct}%</span>
        <span className="mt-0.5 text-[10px] leading-none text-muted-fg">of goal</span>
      </div>
    </div>
  );
}

function StepDayRow({ day }: { day: MockStepDay }) {
  const status = stepStatus(day);
  const isToday = status === 'today';
  const pct = day.steps != null ? Math.min(100, (day.steps / MOCK_STEP_GOAL) * 100) : 0;
  const barColor =
    status === 'hit' ? 'bg-primary' : isToday ? 'bg-accent' : status === 'below' ? 'bg-accent/70' : 'bg-transparent';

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

function StepGoalPanel() {
  const { totalSteps, weeklyStepGoal, stepPct, stepsRemaining, remainingDays, requiredPerDay } = SUMMARY;
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-start gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
          <Target className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-fg">Weekly step goal</h2>
          <p className="text-[11px] text-muted-fg">
            Mon–Sun · {fmtInt(MOCK_STEP_GOAL)} steps a day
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
            <div className="text-xs text-muted-fg">of {fmtInt(weeklyStepGoal)} steps</div>
            <div className="mt-1.5">
              <Badge tone={stepPct >= 100 ? 'success' : 'warn'}>{stepPct}% complete</Badge>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed text-fg">
          {stepsRemaining > 0 ? (
            <>
              <span className="font-medium">{fmtInt(stepsRemaining)} steps to go</span>{' '}
              <span className="text-muted-fg">
                across {remainingDays} remaining {remainingDays === 1 ? 'day' : 'days'} — about{' '}
                {fmtInt(requiredPerDay)} a day to reach the weekly goal.
              </span>
            </>
          ) : (
            <span className="font-medium">Weekly step goal reached.</span>
          )}
        </div>

        <ul className="mt-3 space-y-0.5" aria-label="Daily steps against the goal">
          {MOCK_STEP_DAYS.map((day) => (
            <StepDayRow key={day.date} day={day} />
          ))}
        </ul>
      </div>
    </Panel>
  );
}

// ---------- Workout list ----------

function WorkoutListPanel({
  selectedId,
  onSelect,
}: {
  selectedId: string;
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
            {SUMMARY.sessionCount} logged · {SUMMARY.workoutMinutes} min · {SUMMARY.strengthDone}/
            {SUMMARY.strengthGoal} strength
          </p>
        </div>
      </div>

      <ul className="divide-y divide-border">
        {LOGGED_WORKOUTS.map((workout) => {
          const meta = KIND_META[workout.kind];
          const Icon = meta.icon;
          const isToday = workout.date === MOCK_WEEK.today;
          const isSelected = workout.id === selectedId;

          return (
            <li key={workout.id}>
              <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-stretch gap-2 px-3 py-2">
                <div className="flex flex-col justify-center leading-tight">
                  <span className={`text-[11px] font-medium ${isToday ? 'text-primary-text' : 'text-fg'}`}>
                    {fmtWeekday(workout.date).slice(0, 3)}
                  </span>
                  <span className="mt-0.5 font-mono tnum text-[11px] text-muted-fg">
                    {fmtDayMonth(workout.date)}
                  </span>
                  {isToday ? (
                    <span className="mt-0.5 text-[10px] font-medium leading-none text-primary-text">Today</span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => onSelect(workout.id)}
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
                      <span className="truncate text-[13px] font-medium text-fg">{workout.title}</span>
                      {workout.countsForChallenge ? (
                        <Badge tone="success" className="hidden sm:inline-flex">
                          Challenge
                        </Badge>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate font-mono tnum text-[11px] text-muted-fg">
                      {workout.time} · {workout.durationMin} min · {fmtInt(workout.calories)} kcal
                      {workout.distanceKm != null ? ` · ${workout.distanceKm} km` : ''}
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

      <div className="border-t border-border px-4 py-2.5 text-[11px] leading-relaxed text-muted-fg">
        <p>
          Select a logged session to see its details. Strength sessions count toward the Weekly challenge (3 per
          Monday–Sunday week).
        </p>
        <p className="mt-1.5">
          <span className="font-medium text-fg">Still to come:</span>{' '}
          {PLANNED_WORKOUTS.map((workout, i) => (
            <span key={workout.id}>
              {i > 0 ? <span aria-hidden="true"> · </span> : null}
              <span className="whitespace-nowrap">
                {fmtWeekday(workout.date).slice(0, 3)} {fmtDayMonth(workout.date)} · {workout.title} (planned
                {workout.durationMin != null ? `, ${workout.durationMin} min` : ''})
              </span>
            </span>
          ))}
        </p>
      </div>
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

function WorkoutDetailPanel({ workout }: { workout: MockWorkout }) {
  const meta = KIND_META[workout.kind];
  const Icon = meta.icon;
  const stats: Array<{ label: string; value: string; unit: string }> = [
    { label: 'Duration', value: String(workout.durationMin), unit: 'min' },
    { label: 'Calories', value: fmtInt(workout.calories), unit: 'kcal' },
    { label: 'Avg HR', value: String(workout.avgHr), unit: 'bpm' },
    workout.kind === 'cardio' && workout.distanceKm != null
      ? { label: 'Distance', value: String(workout.distanceKm), unit: 'km' }
      : { label: 'Exercises', value: String(workout.exercises.length), unit: 'moves' },
  ];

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
                  {workout.title}
                </h2>
                <Badge tone={meta.tone}>{meta.label}</Badge>
                {workout.countsForChallenge ? <Badge tone="success">Counts to challenge</Badge> : null}
              </div>
              <p className="mt-1 text-xs text-muted-fg">
                {fmtMediumDate(workout.date)}
                {workout.time ? ` · ${workout.time}` : ''} · {workout.focus}
              </p>
            </div>
          </div>
          {workout.intensity ? (
            <Badge tone={INTENSITY_TONE[workout.intensity]}>{workout.intensity} intensity</Badge>
          ) : null}
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((stat) => (
              <StatTile key={stat.label} {...stat} />
            ))}
          </div>

          {workout.exercises.length > 0 ? (
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">
                  Exercise breakdown
                </h3>
                <span className="font-mono tnum text-[11px] text-muted-fg">
                  {workout.exercises.length} {workout.exercises.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted-fg sm:hidden">
                Scroll the table sideways to see every column →
              </p>
              <div className="mt-1.5 overflow-x-auto rounded-md border border-border">
                <table className={`${tableClass} min-w-[460px]`}>
                  <thead className={theadClass}>
                    <tr>
                      <th scope="col" className={thClass}>
                        Exercise
                      </th>
                      <th scope="col" className={thNumClass}>
                        Sets
                      </th>
                      <th scope="col" className={thNumClass}>
                        Reps / time
                      </th>
                      <th scope="col" className={thNumClass}>
                        Load / pace
                      </th>
                      <th scope="col" className={thNumClass}>
                        Rest
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {workout.exercises.map((exercise) => (
                      <tr key={exercise.name}>
                        <td className={tdClass}>
                          <div className="font-medium text-fg">{exercise.name}</div>
                          {exercise.note ? (
                            <div className="mt-0.5 text-[11px] text-muted-fg">{exercise.note}</div>
                          ) : null}
                        </td>
                        <td className={`${tdNumClass} ${exercise.sets === '—' ? 'text-muted-fg' : ''}`}>
                          {exercise.sets}
                        </td>
                        <td className={tdNumClass}>{exercise.reps}</td>
                        <td className={`${tdNumClass} ${exercise.load === '—' ? 'text-muted-fg' : ''}`}>
                          {exercise.load}
                        </td>
                        <td className={`${tdNumClass} ${exercise.rest === '—' ? 'text-muted-fg' : ''}`}>
                          {exercise.rest}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed">
            <span className="font-medium text-fg">Session note </span>
            <span className="text-muted-fg">{workout.notes}</span>
          </div>
        </div>
      </section>
    </Panel>
  );
}

// ---------- Screen ----------

export function WorkoutsView() {
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_WORKOUT_ID);
  const selected =
    MOCK_WORKOUTS.find((w) => w.id === selectedId && w.status === 'done') ?? MOCK_WORKOUTS[0];

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span>Workouts</span>
            <Badge tone="warn">Mockup · sample data</Badge>
          </span>
        }
        subtitle={`Strength, cardio and daily steps · ${fmtWeekRange(MOCK_WEEK.start, MOCK_WEEK.end)} · preview only, not read from the workbook yet`}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[13px] font-medium text-fg">
              <CalendarDays className="size-3.5 text-muted-fg" aria-hidden="true" />
              {fmtWeekRange(MOCK_WEEK.start, MOCK_WEEK.end)}
            </span>
            <Link href="/weekly" className={btnSecondary}>
              Weekly challenge
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      <div className="mb-3 flex items-start gap-2 rounded-lg border border-accent/50 bg-card px-3 py-2.5 text-xs leading-relaxed">
        <Info className="mt-0.5 size-4 shrink-0 text-warn-text" aria-hidden="true" />
        <p className="text-muted-fg">
          <span className="font-medium text-fg">Preview only.</span> Sample workouts and steps for one week.
          Nothing here is saved or read from OneDrive — it shows the layout before wiring up real workout and step
          tracking.
        </p>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile
          label="Steps this week"
          icon={Footprints}
          value={fmtInt(SUMMARY.totalSteps)}
          unit={`/ ${fmtInt(SUMMARY.weeklyStepGoal)}`}
          progress={{
            value: SUMMARY.totalSteps,
            max: SUMMARY.weeklyStepGoal,
            label: `Weekly steps progress: ${fmtInt(SUMMARY.totalSteps)} of ${fmtInt(SUMMARY.weeklyStepGoal)} steps`,
          }}
          footnote={`${fmtInt(SUMMARY.dailyAvg)} daily avg · ${SUMMARY.goalDays} of ${SUMMARY.trackedDays} days at goal`}
        />
        <KpiTile
          label="Strength workouts"
          icon={Dumbbell}
          value={`${SUMMARY.strengthDone} / ${SUMMARY.strengthGoal}`}
          badge={<Badge tone={SUMMARY.challengePassed ? 'success' : 'warn'}>{SUMMARY.challengePassed ? 'Passed' : 'In progress'}</Badge>}
          progress={{
            value: Math.min(SUMMARY.strengthDone, SUMMARY.strengthGoal),
            max: SUMMARY.strengthGoal,
            label: `Weekly challenge progress: ${SUMMARY.strengthDone} of ${SUMMARY.strengthGoal} strength workouts`,
            tone: SUMMARY.challengePassed ? 'primary' : 'accent',
          }}
          footnote={`${fmtInt(SUMMARY.strengthMinutes)} min across ${SUMMARY.strengthDone} strength sessions`}
        />
        <KpiTile
          label="Workout time"
          icon={Timer}
          value={fmtInt(SUMMARY.workoutMinutes)}
          unit="min"
          footnote={`${SUMMARY.sessionCount} sessions logged · ${TODAY_WORKOUT?.durationMin ?? 0} min today`}
        />
        <KpiTile
          label="Workout calories"
          icon={Flame}
          value={fmtInt(SUMMARY.workoutCalories)}
          unit="kcal"
          footnote={`${fmtInt(SUMMARY.todayCalories)} kcal today · estimate`}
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
                  Daily steps vs a {fmtInt(MOCK_STEP_GOAL)}-step goal · Sat &amp; Sun still to come
                </p>
              </div>
            </div>
            <span className="whitespace-nowrap text-right font-mono tnum text-xs text-muted-fg">
              <span className="block text-sm font-semibold text-fg">{fmtInt(SUMMARY.totalSteps)}</span>
              of {fmtInt(SUMMARY.weeklyStepGoal)} steps
            </span>
          </div>
          <div className="flex-1 px-2 pb-2 pt-3 sm:px-3">
            <WorkoutStepsChart />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border px-4 py-2.5 text-[11px] text-muted-fg">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0 w-5 border-t border-dashed border-muted-fg" aria-hidden="true" />
              Goal line · {fmtInt(MOCK_STEP_GOAL)} steps
            </span>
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

        <StepGoalPanel />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)] lg:items-start">
        <WorkoutListPanel selectedId={selectedId} onSelect={setSelectedId} />
        <WorkoutDetailPanel workout={selected} />
      </div>
    </div>
  );
}
