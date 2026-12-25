export interface Dish {
  name: string;
  category: string;
  serving: string;
  grams: number | null;
  kcal: number | null;
  protein: number | null;
  fibre: number | null;
  carbs: number | null;
  fat: number | null;
  proteinPer100Kcal: number | null;
}

export type MacroSource = 'catalog' | 'logged';

export interface LogEntry {
  id: string;
  /** Calendar date, YYYY-MM-DD (no timezone attached). */
  date: string;
  meal: string;
  dish: string;
  portions: number;
  serving: string;
  kcal: number;
  protein: number;
  fibre: number;
  carbs: number;
  fat: number;
  /** 'catalog' = recomputed from the current Dish Catalog; 'logged' = saved row values used because the dish is missing. */
  macroSource: MacroSource;
}

export const SCALE_METRIC_KEYS = [
  'bodyFatPct',
  'bmi',
  'fatMassKg',
  'fatFreeMassKg',
  'subcutaneousFatPct',
  'visceralFat',
  'idealBodyWeightKg',
  'muscleRatePct',
  'muscleMassKg',
  'skeletalMusclePct',
  'boneMassKg',
  'proteinPct',
  'proteinMassKg',
  'bodyWaterPct',
  'waterWeightKg',
  'scaleBmrKcal',
  'bodyAgeYears',
] as const;

export type ScaleMetricKey = (typeof SCALE_METRIC_KEYS)[number];

export type ScaleMetrics = Record<ScaleMetricKey, number | null>;

export interface BodyMetric extends ScaleMetrics {
  date: string;
  weightKg: number | null;
  waistCm: number | null;
}

export interface Goals {
  calories: number | null;
  protein: number | null;
  /** Weekly steps challenge goal read from Weekly Summary, when present. */
  stepsPerWeek?: number | null;
}

/** One strength workout: a date whose Daily Summary row records Strength (min) above 0. */
export interface StrengthSession {
  /** Calendar date, YYYY-MM-DD. At most one session is counted per date. */
  date: string;
  /** Strength (min) recorded for the date, above 0. */
  minutes: number;
}

/** Activity columns recorded per date on Daily Summary. All are optional and read by header. */
export interface DailyActivity {
  date: string;
  strengthMin: number | null;
  cardioMin: number | null;
  steps: number | null;
  totalBurnedKcal: number | null;
  activeMin: number | null;
  workoutDurationMin: number | null;
  workoutCaloriesKcal: number | null;
  avgHeartRateBpm: number | null;
  activityCaloriesKcal: number | null;
}

export interface Profile {
  weightKg: number | null;
  weightDate: string | null;
  heightCm: number | null;
  ageYears: number | null;
  sex: string | null;
  activityFactor: number | null;
  bmr: number | null;
  tdee: number | null;
  energyBalance: number | null;
}

export type WarningCode =
  | 'missing_dish'
  | 'duplicate_dish'
  | 'unknown_meal'
  | 'macro_mismatch'
  | 'broken_day_cards';

export interface DataWarning {
  code: WarningCode;
  title: string;
  detail: string;
  date?: string;
  dish?: string;
  row?: number;
  /** Log Entry id, when the warning is about one logged row. */
  entryId?: string;
}

export interface SnapshotSource {
  fileName: string | null;
  fileSize: number;
  tabs: string[];
}

export interface Snapshot {
  fetchedAt: string;
  source: SnapshotSource;
  goals: Goals;
  dishes: Dish[];
  logEntries: LogEntry[];
  bodyMetrics: BodyMetric[];
  /**
   * Dates with Strength (min) above 0 in Daily Summary, oldest first.
   * Optional so cached snapshots from before the weekly challenge still render.
   */
  strengthSessions?: StrengthSession[];
  /**
   * Per-date Daily Summary activity fields (strength, cardio, steps, workout totals), oldest first.
   * Optional so cached snapshots from before the Workouts screen still render.
   */
  activityDays?: DailyActivity[];
  profile: Profile;
  warnings: DataWarning[];
}
