import { addDays, eachDate, endOfWeek, startOfWeek } from './date';
import { hasScaleMetrics } from './bodyMetrics';
import { weeklyChallengeStatus, type ChallengeStatus } from './challenge';
import { compareMeals, type CalorieStatus, type ProteinStatus } from './status';
import type {
  BodyMetric,
  DataWarning,
  Goals,
  LogEntry,
  Snapshot,
  StrengthSession,
} from './types';

export interface MacroTotals {
  kcal: number;
  protein: number;
  fibre: number;
  carbs: number;
  fat: number;
}

export const ZERO_TOTALS: MacroTotals = { kcal: 0, protein: 0, fibre: 0, carbs: 0, fat: 0 };

export function sumEntries(entries: LogEntry[]): MacroTotals {
  const t: MacroTotals = { kcal: 0, protein: 0, fibre: 0, carbs: 0, fat: 0 };
  for (const e of entries) {
    t.kcal += e.kcal;
    t.protein += e.protein;
    t.fibre += e.fibre;
    t.carbs += e.carbs;
    t.fat += e.fat;
  }
  return t;
}

export interface MacroSplit {
  /** Percent of energy from each macro (sums to 100 when energy > 0). */
  protein: number;
  carbs: number;
  fat: number;
}

/** Share of calories coming from protein, carbs and fat using the 4/4/9 factors. */
export function macroSplit(totals: MacroTotals): MacroSplit | null {
  const p = 4 * totals.protein;
  const c = 4 * totals.carbs;
  const f = 9 * totals.fat;
  const sum = p + c + f;
  if (!(sum > 0)) return null;
  return { protein: (p / sum) * 100, carbs: (c / sum) * 100, fat: (f / sum) * 100 };
}

export function proteinDensity(protein: number | null, kcal: number | null): number | null {
  if (protein == null || kcal == null || kcal <= 0) return null;
  return (protein / kcal) * 100;
}

export interface MealGroup {
  meal: string;
  entries: LogEntry[];
  totals: MacroTotals;
}

export interface DayRollup {
  date: string;
  logged: boolean;
  entries: LogEntry[];
  meals: MealGroup[];
  totals: MacroTotals;
  calorieStatus: CalorieStatus;
  proteinStatus: ProteinStatus;
  weightKg: number | null;
  waistCm: number | null;
  /** Full tracked body metric record for this date, including scale readings. */
  metric: BodyMetric | null;
  /** Strength (min) recorded for the date, if any. Does not make the day logged. */
  strengthMinutes: number | null;
  macroSplit: MacroSplit | null;
  warnings: DataWarning[];
}

export interface WeekRollup {
  start: string;
  end: string;
  /** Last date included in weekly averages: yesterday for the current week, null before any completed day. */
  averageEnd: string | null;
  daysLogged: number;
  avgKcal: number | null;
  avgProtein: number | null;
  avgFibre: number | null;
  avgCarbs: number | null;
  avgFat: number | null;
  avgWeightKg: number | null;
  avgWaistCm: number | null;
  calorieTargetDays: number;
  proteinTargetDays: number;
  /** Strength workouts inside this Monday–Sunday week, oldest first. */
  strengthSessions: StrengthSession[];
  strengthMinutes: number;
  challengeStatus: ChallengeStatus;
  isCurrentWeek: boolean;
}

export interface TrendPoint {
  date: string;
  kcal: number | null;
  protein: number | null;
  weightKg: number | null;
  waistCm: number | null;
}

export interface IntakePoint {
  date: string;
  kcal: number;
  protein: number;
}

export interface MetricPoint {
  date: string;
  value: number;
}

export interface Tracker {
  snapshot: Snapshot;
  today: string;
  rangeStart: string;
  rangeEnd: string;
  days: DayRollup[];
  dayByDate: Map<string, DayRollup>;
  loggedDays: DayRollup[];
  weeks: WeekRollup[];
  currentWeekStart: string;
  /** The Monday–Sunday week containing today. */
  currentWeek: WeekRollup;
  warningsByDate: Map<string, DataWarning[]>;
  warningsByEntry: Map<string, DataWarning[]>;
  dishWarnings: Map<string, DataWarning[]>;
  dishLogCounts: Map<string, number>;
  weights: MetricPoint[];
  waists: MetricPoint[];
  /** Dates with at least one scale reading, oldest first. */
  scaleMetrics: BodyMetric[];
  latestScale: BodyMetric | null;
  intake: IntakePoint[];
}

function computeStatuses(
  logged: boolean,
  totals: MacroTotals,
  goals: Goals,
  date: string,
  today: string,
): { calorieStatus: CalorieStatus; proteinStatus: ProteinStatus } {
  if (!logged) return { calorieStatus: 'not_logged', proteinStatus: 'not_logged' };
  const isToday = date === today;

  let calorieStatus: CalorieStatus;
  if (goals.calories == null) calorieStatus = 'no_goal';
  else if (totals.kcal > goals.calories) calorieStatus = 'over';
  else calorieStatus = isToday ? 'in_progress' : 'on_target';

  let proteinStatus: ProteinStatus;
  if (goals.protein == null) proteinStatus = 'no_goal';
  else if (totals.protein >= goals.protein) proteinStatus = 'target_hit';
  else proteinStatus = isToday ? 'in_progress' : 'short';

  return { calorieStatus, proteinStatus };
}

function groupMeals(entries: LogEntry[]): MealGroup[] {
  const map = new Map<string, LogEntry[]>();
  for (const e of entries) {
    const list = map.get(e.meal);
    if (list) list.push(e);
    else map.set(e.meal, [e]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => compareMeals(a, b))
    .map(([meal, list]) => ({ meal, entries: list, totals: sumEntries(list) }));
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

export function emptyDay(date: string, goals: Goals, today: string): DayRollup {
  const { calorieStatus, proteinStatus } = computeStatuses(false, ZERO_TOTALS, goals, date, today);
  return {
    date,
    logged: false,
    entries: [],
    meals: [],
    totals: { ...ZERO_TOTALS },
    calorieStatus,
    proteinStatus,
    weightKg: null,
    waistCm: null,
    metric: null,
    strengthMinutes: null,
    macroSplit: null,
    warnings: [],
  };
}

/** Builds the whole read model (days, weeks, chart series, warning indexes) from one Snapshot. */
export function buildTracker(snapshot: Snapshot, today: string): Tracker {
  const { goals, logEntries, bodyMetrics, warnings } = snapshot;
  const strengthSessions = snapshot.strengthSessions ?? [];

  // ---- warning indexes ----
  const warningsByDate = new Map<string, DataWarning[]>();
  const warningsByEntry = new Map<string, DataWarning[]>();
  const dishWarnings = new Map<string, DataWarning[]>();
  for (const w of warnings) {
    if (w.date) pushTo(warningsByDate, w.date, w);
    if (w.entryId) pushTo(warningsByEntry, w.entryId, w);
    if (w.dish && (w.code === 'macro_mismatch' || w.code === 'duplicate_dish' || w.code === 'missing_dish')) {
      pushTo(dishWarnings, w.dish, w);
    }
  }

  // ---- entries by date ----
  const entriesByDate = new Map<string, LogEntry[]>();
  const dishLogCounts = new Map<string, number>();
  for (const e of logEntries) {
    pushTo(entriesByDate, e.date, e);
    dishLogCounts.set(e.dish, (dishLogCounts.get(e.dish) ?? 0) + 1);
  }

  // ---- metrics and strength by date ----
  const metricByDate = new Map<string, BodyMetric>();
  for (const m of bodyMetrics) metricByDate.set(m.date, m);
  const strengthByDate = new Map<string, StrengthSession>();
  for (const s of strengthSessions) strengthByDate.set(s.date, s);

  // ---- range ----
  const candidates: string[] = [today];
  for (const d of entriesByDate.keys()) candidates.push(d);
  for (const d of metricByDate.keys()) candidates.push(d);
  for (const d of strengthByDate.keys()) candidates.push(d);
  candidates.sort();
  const rangeStart = candidates[0];
  const rangeEnd = candidates[candidates.length - 1];

  // ---- every day in range ----
  const days: DayRollup[] = [];
  const dayByDate = new Map<string, DayRollup>();
  for (const date of eachDate(rangeStart, rangeEnd)) {
    const entries = (entriesByDate.get(date) ?? [])
      .slice()
      .sort((a, b) => compareMeals(a.meal, b.meal) || a.id.localeCompare(b.id));
    const logged = entries.length > 0;
    const totals = sumEntries(entries);
    const metric = metricByDate.get(date);
    const statuses = computeStatuses(logged, totals, goals, date, today);
    const day: DayRollup = {
      date,
      logged,
      entries,
      meals: groupMeals(entries),
      totals,
      calorieStatus: statuses.calorieStatus,
      proteinStatus: statuses.proteinStatus,
      weightKg: metric?.weightKg ?? null,
      waistCm: metric?.waistCm ?? null,
      metric: metric ?? null,
      strengthMinutes: strengthByDate.get(date)?.minutes ?? null,
      macroSplit: macroSplit(totals),
      warnings: warningsByDate.get(date) ?? [],
    };
    days.push(day);
    dayByDate.set(date, day);
  }

  const loggedDays = days.filter((d) => d.logged);

  // ---- weeks (Monday-Sunday) from the first week to the last week in range ----
  const weeks: WeekRollup[] = [];
  const currentWeekStart = startOfWeek(today);
  const lastWeekStart = startOfWeek(rangeEnd);
  let weekStart = startOfWeek(rangeStart);
  let guard = 0;
  while (weekStart <= lastWeekStart && guard < 600) {
    const weekEnd = endOfWeek(weekStart);
    const weekDays = days.filter((d) => d.date >= weekStart && d.date <= weekEnd);
    const weekLogged = weekDays.filter((d) => d.logged);
    // Averages only use completed past days; today is still in progress.
    const weekLoggedPast = weekLogged.filter((d) => d.date < today);
    const weekMetrics = [...metricByDate.values()].filter(
      (m) => m.date >= weekStart && m.date <= weekEnd && m.date < today,
    );
    const weights = weekMetrics.map((m) => m.weightKg).filter((v): v is number => v != null);
    const waists = weekMetrics.map((m) => m.waistCm).filter((v): v is number => v != null);
    const weekStrength = [...strengthByDate.values()]
      .filter((s) => s.date >= weekStart && s.date <= weekEnd)
      .sort((a, b) => a.date.localeCompare(b.date));
    const strengthMinutes = weekStrength.reduce((sum, s) => sum + s.minutes, 0);
    const challengeStatus = weeklyChallengeStatus(
      weekStrength.length,
      weekEnd,
      today,
      weekLogged.length > 0 || weekStrength.length > 0,
    );

    const isCurrentWeek = weekStart === currentWeekStart;
    const averageEnd = isCurrentWeek ? (today > weekStart ? addDays(today, -1) : null) : weekEnd;

    weeks.push({
      start: weekStart,
      end: weekEnd,
      averageEnd,
      daysLogged: weekLogged.length,
      avgKcal: average(weekLoggedPast.map((d) => d.totals.kcal)),
      avgProtein: average(weekLoggedPast.map((d) => d.totals.protein)),
      avgFibre: average(weekLoggedPast.map((d) => d.totals.fibre)),
      avgCarbs: average(weekLoggedPast.map((d) => d.totals.carbs)),
      avgFat: average(weekLoggedPast.map((d) => d.totals.fat)),
      avgWeightKg: average(weights),
      avgWaistCm: average(waists),
      calorieTargetDays: weekLogged.filter((d) => d.calorieStatus === 'on_target').length,
      proteinTargetDays: weekLogged.filter((d) => d.proteinStatus === 'target_hit').length,
      strengthSessions: weekStrength,
      strengthMinutes,
      challengeStatus,
      isCurrentWeek,
    });
    weekStart = addDays(weekStart, 7);
    guard += 1;
  }

  const currentWeek = weeks.find((w) => w.isCurrentWeek) ?? weeks[weeks.length - 1];

  // ---- chart series ----
  const sortedMetrics = [...metricByDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const weights: MetricPoint[] = [];
  const waists: MetricPoint[] = [];
  const scaleMetrics: BodyMetric[] = [];
  for (const m of sortedMetrics) {
    if (m.weightKg != null) weights.push({ date: m.date, value: m.weightKg });
    if (m.waistCm != null) waists.push({ date: m.date, value: m.waistCm });
    if (hasScaleMetrics(m)) scaleMetrics.push(m);
  }
  const latestScale = scaleMetrics.length > 0 ? scaleMetrics[scaleMetrics.length - 1] : null;
  const intake: IntakePoint[] = loggedDays.map((d) => ({
    date: d.date,
    kcal: d.totals.kcal,
    protein: d.totals.protein,
  }));

  return {
    snapshot,
    today,
    rangeStart,
    rangeEnd,
    days,
    dayByDate,
    loggedDays,
    weeks,
    currentWeekStart,
    currentWeek,
    warningsByDate,
    warningsByEntry,
    dishWarnings,
    dishLogCounts,
    weights,
    waists,
    scaleMetrics,
    latestScale,
    intake,
  };
}

/** Rollup for any date, including dates outside the tracked range (empty state). */
export function getDay(tracker: Tracker, date: string): DayRollup {
  return tracker.dayByDate.get(date) ?? emptyDay(date, tracker.snapshot.goals, tracker.today);
}
