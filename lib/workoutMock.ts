/**
 * Sample data for the Workouts mockup.
 *
 * Nothing here is read from or written to OneDrive. The week is fixed so the
 * preview is deterministic ("today" is Friday 25 December 2026).
 */

export type WorkoutKind = 'strength' | 'cardio' | 'mobility' | 'rest';

export type WorkoutIntensity = 'Low' | 'Moderate' | 'High';

export interface WorkoutExercise {
  name: string;
  /** Number of sets, or "—" for timed rows. */
  sets: string;
  /** Reps or time, e.g. "8", "30 min". */
  reps: string;
  /** Load or pace, e.g. "60 kg", "6:45 /km", or "—". */
  load: string;
  /** Rest between sets, e.g. "2 min", or "—". */
  rest: string;
  note?: string;
}

export interface MockWorkout {
  id: string;
  date: string;
  /** Planned start time, or null for planned/unlogged sessions. */
  time: string | null;
  kind: WorkoutKind;
  title: string;
  focus: string;
  durationMin: number | null;
  calories: number | null;
  intensity: WorkoutIntensity | null;
  avgHr: number | null;
  distanceKm: number | null;
  notes: string;
  exercises: WorkoutExercise[];
  /** Whether the session counts toward the 3-strength-workouts weekly challenge. */
  countsForChallenge: boolean;
  status: 'done' | 'planned';
}

export type StepStatus = 'hit' | 'below' | 'today' | 'upcoming';

export interface MockStepDay {
  date: string;
  /** null for upcoming days that have not happened yet. */
  steps: number | null;
  distanceKm: number | null;
  activeMin: number | null;
}

export const MOCK_STEP_GOAL = 10_000;

export const MOCK_STRENGTH_GOAL = 3;

export const MOCK_WEEK = {
  start: '2026-12-21',
  end: '2026-12-27',
  today: '2026-12-25',
} as const;

export const MOCK_STEP_DAYS: MockStepDay[] = [
  { date: '2026-12-21', steps: 10_240, distanceKm: 7.9, activeMin: 74 },
  { date: '2026-12-22', steps: 11_420, distanceKm: 9.1, activeMin: 64 },
  { date: '2026-12-23', steps: 8_760, distanceKm: 6.8, activeMin: 66 },
  { date: '2026-12-24', steps: 6_430, distanceKm: 4.9, activeMin: 35 },
  { date: '2026-12-25', steps: 7_280, distanceKm: 5.6, activeMin: 55 },
  { date: '2026-12-26', steps: null, distanceKm: null, activeMin: null },
  { date: '2026-12-27', steps: null, distanceKm: null, activeMin: null },
];

export const MOCK_WORKOUTS: MockWorkout[] = [
  {
    id: 'mon-push',
    date: '2026-12-21',
    time: '07:15',
    kind: 'strength',
    title: 'Push Day',
    focus: 'Chest · shoulders · triceps',
    durationMin: 52,
    calories: 410,
    intensity: 'High',
    avgHr: 128,
    distanceKm: null,
    notes:
      'Bench press felt strong — added 2.5 kg to the top set. Keep elbows tucked on the overhead press.',
    countsForChallenge: true,
    status: 'done',
    exercises: [
      { name: 'Barbell bench press', sets: '4', reps: '8', load: '60 kg', rest: '2 min', note: 'Top set 62.5 kg × 6' },
      { name: 'Seated dumbbell shoulder press', sets: '3', reps: '10', load: '20 kg', rest: '90 sec' },
      { name: 'Incline dumbbell press', sets: '3', reps: '12', load: '20 kg', rest: '90 sec' },
      { name: 'Cable lateral raise', sets: '3', reps: '15', load: '7.5 kg', rest: '60 sec' },
      { name: 'Rope triceps pushdown', sets: '3', reps: '12', load: '25 kg', rest: '60 sec' },
    ],
  },
  {
    id: 'tue-run',
    date: '2026-12-22',
    time: '06:40',
    kind: 'cardio',
    title: 'Zone 2 Run',
    focus: 'Easy aerobic base',
    durationMin: 38,
    calories: 372,
    intensity: 'Moderate',
    avgHr: 141,
    distanceKm: 4.8,
    notes: 'Kept the effort conversational; pace drifted slightly on the uphill kilometre.',
    countsForChallenge: false,
    status: 'done',
    exercises: [
      { name: 'Warm-up walk', sets: '1', reps: '5 min', load: '—', rest: '—' },
      { name: 'Zone 2 run', sets: '1', reps: '30 min', load: '6:45 /km', rest: '—' },
      { name: 'Cool-down walk', sets: '1', reps: '3 min', load: '—', rest: '—' },
    ],
  },
  {
    id: 'wed-pull',
    date: '2026-12-23',
    time: '07:05',
    kind: 'strength',
    title: 'Pull Day',
    focus: 'Back · biceps · rear delts',
    durationMin: 48,
    calories: 388,
    intensity: 'High',
    avgHr: 124,
    distanceKm: null,
    notes: 'Deadlift sets moved well. Add 5 kg next week if the back feels fresh.',
    countsForChallenge: true,
    status: 'done',
    exercises: [
      { name: 'Conventional deadlift', sets: '4', reps: '6', load: '90 kg', rest: '2 min' },
      { name: 'Lat pulldown', sets: '3', reps: '10', load: '45 kg', rest: '90 sec' },
      { name: 'Seated cable row', sets: '3', reps: '12', load: '40 kg', rest: '90 sec' },
      { name: 'Face pull', sets: '3', reps: '15', load: '15 kg', rest: '60 sec' },
      { name: 'Hammer curl', sets: '3', reps: '12', load: '12 kg', rest: '60 sec' },
    ],
  },
  {
    id: 'thu-mobility',
    date: '2026-12-24',
    time: '18:30',
    kind: 'mobility',
    title: 'Mobility Flow',
    focus: 'Hips · thoracic spine',
    durationMin: 20,
    calories: 95,
    intensity: 'Low',
    avgHr: 96,
    distanceKm: null,
    notes: 'Short evening reset after a long day at the desk. Hold each stretch without bouncing.',
    countsForChallenge: false,
    status: 'done',
    exercises: [
      { name: 'Cat–cow', sets: '2', reps: '10 reps', load: '—', rest: '30 sec' },
      { name: '90/90 hip switch', sets: '2', reps: '8 / side', load: '—', rest: '30 sec' },
      { name: 'Thoracic opener', sets: '2', reps: '8 / side', load: '—', rest: '30 sec' },
      { name: 'Standing hamstring stretch', sets: '2', reps: '45 sec / side', load: '—', rest: '—' },
    ],
  },
  {
    id: 'fri-legs',
    date: '2026-12-25',
    time: '07:20',
    kind: 'strength',
    title: 'Leg Day',
    focus: 'Quads · hamstrings · calves',
    durationMin: 55,
    calories: 445,
    intensity: 'High',
    avgHr: 132,
    distanceKm: null,
    notes:
      'Squat depth was consistent across all sets. Walking lunges were the hardest part — keep the same load next week.',
    countsForChallenge: true,
    status: 'done',
    exercises: [
      { name: 'Back squat', sets: '4', reps: '8', load: '75 kg', rest: '2 min', note: 'Last set 77.5 kg × 6' },
      { name: 'Romanian deadlift', sets: '3', reps: '10', load: '60 kg', rest: '90 sec' },
      { name: 'Leg press', sets: '3', reps: '12', load: '120 kg', rest: '90 sec' },
      { name: 'Walking lunge', sets: '3', reps: '10 / leg', load: '10 kg', rest: '60 sec' },
      { name: 'Standing calf raise', sets: '3', reps: '15', load: '40 kg', rest: '60 sec' },
    ],
  },
  {
    id: 'sat-walk',
    date: '2026-12-26',
    time: null,
    kind: 'cardio',
    title: 'Long Walk',
    focus: 'Outdoor easy pace',
    durationMin: 60,
    calories: null,
    intensity: null,
    avgHr: null,
    distanceKm: null,
    notes: 'Planned 60-minute easy walk. Not logged yet.',
    exercises: [],
    countsForChallenge: false,
    status: 'planned',
  },
  {
    id: 'sun-rest',
    date: '2026-12-27',
    time: null,
    kind: 'rest',
    title: 'Rest Day',
    focus: 'Recovery & stretch',
    durationMin: null,
    calories: null,
    intensity: null,
    avgHr: null,
    distanceKm: null,
    notes: 'Full rest day. Optional 10-minute stretch if legs feel tight.',
    exercises: [],
    countsForChallenge: false,
    status: 'planned',
  },
];

export function stepStatus(day: MockStepDay, today = MOCK_WEEK.today): StepStatus {
  if (day.date === today) return 'today';
  if (day.steps == null) return 'upcoming';
  return day.steps >= MOCK_STEP_GOAL ? 'hit' : 'below';
}

export interface MockWeekSummary {
  totalSteps: number;
  weeklyStepGoal: number;
  stepPct: number;
  trackedDays: number;
  goalDays: number;
  dailyAvg: number;
  bestDay: MockStepDay;
  stepsRemaining: number;
  remainingDays: number;
  requiredPerDay: number;
  strengthDone: number;
  strengthGoal: number;
  strengthMinutes: number;
  challengePassed: boolean;
  workoutMinutes: number;
  sessionCount: number;
  workoutCalories: number;
  todayCalories: number;
  todaySteps: MockStepDay | undefined;
}

/** Derived totals for the fixed mock week, so the tiles and charts never disagree with the rows. */
export function summarizeMockWeek(): MockWeekSummary {
  const tracked = MOCK_STEP_DAYS.filter((d): d is MockStepDay & { steps: number } => d.steps != null);
  const totalSteps = tracked.reduce((sum, d) => sum + d.steps, 0);
  const weeklyStepGoal = MOCK_STEP_GOAL * MOCK_STEP_DAYS.length;
  const done = MOCK_WORKOUTS.filter((w) => w.status === 'done');
  const strength = done.filter((w) => w.kind === 'strength');
  const stepsRemaining = Math.max(0, weeklyStepGoal - totalSteps);
  const remainingDays = MOCK_STEP_DAYS.filter((d) => d.date > MOCK_WEEK.today).length;
  const bestDay = tracked.reduce((best, d) => (d.steps > best.steps ? d : best), tracked[0]);
  const todayWorkout = done.find((w) => w.date === MOCK_WEEK.today);

  return {
    totalSteps,
    weeklyStepGoal,
    stepPct: Math.round((totalSteps / weeklyStepGoal) * 100),
    trackedDays: tracked.length,
    goalDays: tracked.filter((d) => d.steps >= MOCK_STEP_GOAL).length,
    dailyAvg: Math.round(totalSteps / Math.max(1, tracked.length)),
    bestDay,
    stepsRemaining,
    remainingDays,
    requiredPerDay: remainingDays > 0 ? Math.ceil(stepsRemaining / remainingDays) : 0,
    strengthDone: strength.length,
    strengthGoal: MOCK_STRENGTH_GOAL,
    strengthMinutes: strength.reduce((sum, w) => sum + (w.durationMin ?? 0), 0),
    challengePassed: strength.length >= MOCK_STRENGTH_GOAL,
    workoutMinutes: done.reduce((sum, w) => sum + (w.durationMin ?? 0), 0),
    sessionCount: done.length,
    workoutCalories: done.reduce((sum, w) => sum + (w.calories ?? 0), 0),
    todayCalories: todayWorkout?.calories ?? 0,
    todaySteps: MOCK_STEP_DAYS.find((d) => d.date === MOCK_WEEK.today),
  };
}
