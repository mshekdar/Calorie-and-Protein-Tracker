import { WEEKLY_STRENGTH_GOAL, weeklyChallengeStatus, type ChallengeStatus } from './challenge';
import { eachDate, endOfWeek, startOfWeek } from './date';
import type { DailyActivity, Snapshot } from './types';

export type StepStatus = 'hit' | 'below' | 'today' | 'upcoming' | 'logged' | 'no_data';

export type WorkoutSessionKind = 'strength' | 'cardio' | 'mixed' | 'workout';

export interface WorkoutWeekDay {
  date: string;
  /** Daily Summary activity row for the date, or null when the sheet has no activity recorded. */
  activity: DailyActivity | null;
  steps: number | null;
}

export interface WorkoutSession {
  /** Session date, YYYY-MM-DD (at most one session per date). */
  id: string;
  date: string;
  kind: WorkoutSessionKind;
  durationMin: number | null;
  strengthMin: number | null;
  cardioMin: number | null;
  calories: number | null;
  avgHr: number | null;
  activeMin: number | null;
  totalBurnedKcal: number | null;
  activityCaloriesKcal: number | null;
  steps: number | null;
  /** Strength minutes above 0 count toward the 3-per-week Weekly Challenge. */
  countsForChallenge: boolean;
}

export interface WorkoutWeekSummary {
  totalSteps: number;
  weeklyStepGoal: number | null;
  dailyStepGoal: number | null;
  stepPct: number | null;
  trackedStepDays: number;
  goalDays: number;
  dailyAvg: number | null;
  stepsRemaining: number | null;
  remainingDays: number;
  requiredPerDay: number | null;
  strengthDone: number;
  strengthGoal: number;
  strengthMinutes: number;
  challengeStatus: ChallengeStatus;
  workoutMinutes: number;
  sessionCount: number;
  workoutCalories: number;
  todayCalories: number;
  todaySteps: number | null;
}

export interface WorkoutWeek {
  start: string;
  end: string;
  today: string;
  days: WorkoutWeekDay[];
  sessions: WorkoutSession[];
  summary: WorkoutWeekSummary;
  hasAnyActivity: boolean;
}

function positive(n: number | null | undefined): number | null {
  return n != null && Number.isFinite(n) && n > 0 ? n : null;
}

function nonNegative(n: number | null | undefined): number | null {
  return n != null && Number.isFinite(n) && n >= 0 ? n : null;
}

function toSession(day: WorkoutWeekDay): WorkoutSession | null {
  const a = day.activity;
  if (!a) return null;

  const strengthMin = positive(a.strengthMin);
  const cardioMin = positive(a.cardioMin);
  const recordedDuration = positive(a.workoutDurationMin);
  const fallbackDuration =
    strengthMin != null || cardioMin != null ? (strengthMin ?? 0) + (cardioMin ?? 0) : null;
  const durationMin = recordedDuration ?? fallbackDuration;

  if (strengthMin == null && cardioMin == null && durationMin == null) return null;

  const kind: WorkoutSessionKind =
    strengthMin != null && cardioMin != null
      ? 'mixed'
      : strengthMin != null
        ? 'strength'
        : cardioMin != null
          ? 'cardio'
          : 'workout';

  return {
    id: day.date,
    date: day.date,
    kind,
    durationMin,
    strengthMin,
    cardioMin,
    calories: positive(a.workoutCaloriesKcal),
    avgHr: positive(a.avgHeartRateBpm),
    activeMin: positive(a.activeMin),
    totalBurnedKcal: positive(a.totalBurnedKcal),
    activityCaloriesKcal: positive(a.activityCaloriesKcal),
    steps: nonNegative(a.steps),
    countsForChallenge: strengthMin != null,
  };
}

/** Step status for one day of the displayed week. */
export function stepStatus(
  day: WorkoutWeekDay,
  today: string,
  dailyGoal: number | null,
): StepStatus {
  if (day.date > today) return 'upcoming';
  if (day.date === today) return 'today';
  if (day.steps == null) return 'no_data';
  if (dailyGoal != null && dailyGoal > 0) return day.steps >= dailyGoal ? 'hit' : 'below';
  return 'logged';
}

/**
 * Builds the Monday–Sunday Workouts view for the week containing `today` from the
 * Daily Summary activity columns and the Weekly Summary steps goal in the Snapshot.
 */
export function buildWorkoutWeek(snapshot: Snapshot, today: string): WorkoutWeek {
  const start = startOfWeek(today);
  const end = endOfWeek(today);
  const activityByDate = new Map<string, DailyActivity>();
  for (const day of snapshot.activityDays ?? []) activityByDate.set(day.date, day);

  const days: WorkoutWeekDay[] = eachDate(start, end).map((date) => {
    const activity = activityByDate.get(date) ?? null;
    return { date, activity, steps: nonNegative(activity?.steps) };
  });

  const sessions = days
    .map(toSession)
    .filter((session): session is WorkoutSession => session != null);

  const rawWeeklyGoal = snapshot.goals.stepsPerWeek;
  const weeklyStepGoal =
    rawWeeklyGoal != null && Number.isFinite(rawWeeklyGoal) && rawWeeklyGoal > 0
      ? rawWeeklyGoal
      : null;
  const dailyStepGoal = weeklyStepGoal != null ? weeklyStepGoal / 7 : null;

  const stepDays = days.filter((d): d is WorkoutWeekDay & { steps: number } => d.steps != null);
  const totalSteps = stepDays.reduce((sum, d) => sum + d.steps, 0);
  const goalDays =
    dailyStepGoal != null && dailyStepGoal > 0
      ? stepDays.filter((d) => d.steps >= dailyStepGoal).length
      : 0;
  const stepsRemaining =
    weeklyStepGoal != null ? Math.max(0, weeklyStepGoal - totalSteps) : null;
  const remainingDays = days.filter((d) => d.date > today).length;
  const requiredPerDay =
    stepsRemaining != null && remainingDays > 0 ? Math.ceil(stepsRemaining / remainingDays) : null;

  const strengthSessions = sessions.filter((s) => s.countsForChallenge);
  const strengthMinutes = strengthSessions.reduce((sum, s) => sum + (s.strengthMin ?? 0), 0);
  const hasAnyActivity = days.some((d) => d.activity != null);
  const todaySession = sessions.find((s) => s.date === today);
  const todaySteps = days.find((d) => d.date === today)?.steps ?? null;

  const summary: WorkoutWeekSummary = {
    totalSteps,
    weeklyStepGoal,
    dailyStepGoal,
    stepPct:
      weeklyStepGoal != null && weeklyStepGoal > 0
        ? Math.round((totalSteps / weeklyStepGoal) * 100)
        : null,
    trackedStepDays: stepDays.length,
    goalDays,
    dailyAvg: stepDays.length > 0 ? totalSteps / stepDays.length : null,
    stepsRemaining,
    remainingDays,
    requiredPerDay,
    strengthDone: strengthSessions.length,
    strengthGoal: WEEKLY_STRENGTH_GOAL,
    strengthMinutes,
    challengeStatus: weeklyChallengeStatus(
      strengthSessions.length,
      end,
      today,
      hasAnyActivity,
    ),
    workoutMinutes: sessions.reduce((sum, s) => sum + (s.durationMin ?? 0), 0),
    sessionCount: sessions.length,
    workoutCalories: sessions.reduce((sum, s) => sum + (s.calories ?? 0), 0),
    todayCalories: todaySession?.calories ?? 0,
    todaySteps,
  };

  return { start, end, today, days, sessions, summary, hasAnyActivity };
}
