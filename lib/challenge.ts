import type { Tone } from './status';

/** Weekly challenge: three strength workouts between Monday and Sunday. */
export const WEEKLY_STRENGTH_GOAL = 3;

export type ChallengeStatus = 'passed' | 'in_progress' | 'missed' | 'not_started';

export const CHALLENGE_STATUS_LABEL: Record<ChallengeStatus, string> = {
  passed: 'Passed',
  in_progress: 'In progress',
  missed: 'Missed',
  not_started: 'Not started',
};

export function challengeStatusTone(status: ChallengeStatus): Tone {
  switch (status) {
    case 'passed':
      return 'success';
    case 'in_progress':
      return 'info';
    case 'missed':
      return 'warn';
    default:
      return 'muted';
  }
}

/** Strength workouts still needed to reach the weekly goal (never negative). */
export function weeklyChallengeRemaining(done: number): number {
  return Math.max(0, WEEKLY_STRENGTH_GOAL - done);
}

/**
 * Mirrors the workbook's Weekly Summary challenge rule:
 * 3 sessions pass the week; below 3 stays in progress through Sunday, then is missed
 * (an inactive past week is left not started).
 */
export function weeklyChallengeStatus(
  sessions: number,
  weekEnd: string,
  today: string,
  hasActivity: boolean,
): ChallengeStatus {
  if (sessions >= WEEKLY_STRENGTH_GOAL) return 'passed';
  if (weekEnd >= today) return 'in_progress';
  return hasActivity ? 'missed' : 'not_started';
}
