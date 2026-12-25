import * as XLSX from 'xlsx';
import { SCALE_METRICS } from './bodyMetrics';
import { compareMeals, canonicalMeal } from './status';
import { SCALE_METRIC_KEYS } from './types';
import type {
  BodyMetric,
  DailyActivity,
  DataWarning,
  Dish,
  Goals,
  LogEntry,
  Profile,
  ScaleMetricKey,
  ScaleMetrics,
  Snapshot,
  StrengthSession,
} from './types';

export const REQUIRED_TABS = ['Dish Master', 'Daily Tracker', 'Daily Summary', 'BMR'] as const;

/** A fatal problem reading the workbook. The client shows a cached Snapshot or an error screen. */
export class SyncError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SyncError';
  }
}

type Cell = unknown;
type Row = Cell[];

const norm = (v: Cell): string =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

function sheetRows(wb: XLSX.WorkBook, name: string): Row[] {
  const ws = wb.Sheets[name];
  return XLSX.utils.sheet_to_json<Row>(ws, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: true,
  }) as Row[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function serialToISO(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) return null;
  const days = Math.floor(serial);
  const d = new Date(Date.UTC(1899, 11, 30) + days * 86_400_000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** Accepts Excel serial numbers, Date objects (if a sheet ever uses them) and ISO date strings. */
function toISODateCell(v: Cell): string | null {
  if (typeof v === 'number') return serialToISO(v);
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`;
  }
  if (typeof v === 'string') {
    const s = v.trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    if (/^\d{4,5}(\.\d+)?$/.test(s)) return serialToISO(Number(s));
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }
  }
  return null;
}

function toNum(v: Cell): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const s = v.replace(/,/g, '').trim();
    if (!s || /^#/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toText(v: Cell): string {
  if (v == null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

function headerIndex(row: Row, aliases: string[]): number {
  // Prefer earlier aliases (e.g. "Calories (kcal)" before "Calories").
  for (const alias of aliases) {
    const want = norm(alias);
    for (let i = 0; i < row.length; i += 1) {
      if (norm(row[i]) === want) return i;
    }
  }
  return -1;
}

type HeaderSpec = Record<string, string[]>;

function resolveColumns(
  rows: Row[],
  sheetName: string,
  spec: HeaderSpec,
): { headerRow: number; cols: Record<string, number> } {
  let best: { headerRow: number; cols: Record<string, number>; missing: string[] } | null = null;
  const scanLimit = Math.min(rows.length, 30);
  for (let r = 0; r < scanLimit; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const cols: Record<string, number> = {};
    const missing: string[] = [];
    for (const [field, aliases] of Object.entries(spec)) {
      const idx = headerIndex(row, aliases);
      if (idx >= 0) cols[field] = idx;
      else missing.push(aliases[0]);
    }
    if (missing.length === 0) return { headerRow: r, cols };
    if (!best || missing.length < best.missing.length) {
      best = { headerRow: r, cols, missing };
    }
  }
  const missing = best?.missing ?? Object.values(spec).map((a) => a[0]);
  throw new SyncError(
    `The "${sheetName}" tab is missing expected column${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}.`,
  );
}

function cell(row: Row, col: number | undefined): Cell {
  if (col == null) return null;
  return row[col];
}

/** Scans the top of a sheet for a label cell and returns the first number to its right. */
function findLabeledNumber(rows: Row[], label: RegExp, maxRows = 15): number | null {
  const limit = Math.min(rows.length, maxRows);
  for (let r = 0; r < limit; r += 1) {
    const row = rows[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c += 1) {
      const v = row[c];
      if (typeof v === 'string' && label.test(v.trim())) {
        for (let k = c + 1; k <= c + 3 && k < row.length; k += 1) {
          const n = toNum(row[k]);
          if (n != null) return n;
        }
      }
    }
  }
  return null;
}

const DISH_HEADERS: HeaderSpec = {
  name: ['dish'],
  category: ['category'],
  serving: ['serving'],
  grams: ['approx. grams', 'approx grams', 'grams (g)', 'grams'],
  kcal: ['calories (kcal)', 'calories'],
  protein: ['protein (g)', 'protein'],
  fibre: ['fibre (g)', 'fibre', 'fiber (g)', 'fiber'],
  carbs: ['carbs (g)', 'carbs'],
  fat: ['fat (g)', 'fat'],
};
const DISH_REQUIRED: HeaderSpec = {
  name: DISH_HEADERS.name,
  category: DISH_HEADERS.category,
  serving: DISH_HEADERS.serving,
  kcal: DISH_HEADERS.kcal,
  protein: DISH_HEADERS.protein,
  fibre: DISH_HEADERS.fibre,
  carbs: DISH_HEADERS.carbs,
  fat: DISH_HEADERS.fat,
};

const TRACKER_HEADERS: HeaderSpec = {
  date: ['date'],
  meal: ['meal'],
  dish: ['dish (select)', 'dish'],
  portions: ['portions'],
  serving: ['serving size', 'serving'],
  kcal: ['calories', 'calories (kcal)'],
  protein: ['protein (g)', 'protein'],
  fibre: ['fibre (g)', 'fibre', 'fiber (g)', 'fiber'],
  carbs: ['carbs (g)', 'carbs'],
  fat: ['fat (g)', 'fat'],
};

const SUMMARY_HEADERS: HeaderSpec = {
  date: ['date'],
  weight: ['weight (kg)', 'weight'],
  waist: ['waist (cm)', 'waist'],
};

/** Activity columns are optional so older workbooks without them still parse. */
const ACTIVITY_HEADERS = {
  strengthMin: ['strength (min)', 'strength', 'strength training (min)'],
  cardioMin: ['cardio (min)', 'cardio', 'cardio training (min)'],
  steps: ['steps', 'daily steps', 'step count'],
  totalBurnedKcal: ['total burned (kcal)', 'total burned', 'total calories burned (kcal)'],
  activeMin: ['active time (min)', 'active time', 'active minutes (min)'],
  workoutDurationMin: ['workout duration (min)', 'workout duration', 'workout time (min)'],
  workoutCaloriesKcal: ['workout calories (kcal)', 'workout calories'],
  avgHeartRateBpm: ['avg heart rate (bpm)', 'avg heart rate', 'average heart rate (bpm)'],
  activityCaloriesKcal: ['activity calories (kcal)', 'activity calories'],
} satisfies HeaderSpec;

type ActivityField = keyof typeof ACTIVITY_HEADERS;
const ACTIVITY_FIELDS = Object.keys(ACTIVITY_HEADERS) as ActivityField[];

function pick(row: Row, col: number | undefined): Cell {
  return cell(row, col);
}

function parseDishes(rows: Row[], warnings: DataWarning[]): Dish[] {
  const { headerRow, cols } = resolveColumns(rows, 'Dish Master', DISH_REQUIRED);
  const gramsCol = headerIndex(rows[headerRow] ?? [], DISH_HEADERS.grams);

  const dishes: Dish[] = [];
  const seen = new Map<string, number>(); // name -> first row (1-based)
  const duplicates = new Map<string, number[]>();

  for (let r = headerRow + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const name = toText(pick(row, cols.name));
    if (!name) continue;
    const excelRow = r + 1;

    const firstRow = seen.get(name);
    if (firstRow != null) {
      const list = duplicates.get(name) ?? [firstRow];
      list.push(excelRow);
      duplicates.set(name, list);
      continue; // first occurrence wins, matching the sheet's MATCH()
    }
    seen.set(name, excelRow);

    const kcal = toNum(pick(row, cols.kcal));
    const protein = toNum(pick(row, cols.protein));
    dishes.push({
      name,
      category: toText(pick(row, cols.category)) || 'Uncategorised',
      serving: toText(pick(row, cols.serving)),
      grams: toNum(pick(row, gramsCol)),
      kcal,
      protein,
      fibre: toNum(pick(row, cols.fibre)),
      carbs: toNum(pick(row, cols.carbs)),
      fat: toNum(pick(row, cols.fat)),
      proteinPer100Kcal: kcal != null && kcal > 0 && protein != null ? (protein / kcal) * 100 : null,
    });
  }

  for (const [name, rowNumbers] of duplicates) {
    warnings.push({
      code: 'duplicate_dish',
      title: `Duplicate dish name: "${name}"`,
      detail: `Found on rows ${rowNumbers.join(', ')} of Dish Master — the first entry (row ${rowNumbers[0]}) is used for matching.`,
      dish: name,
      row: rowNumbers[1],
    });
  }

  // Calories stated vs energy implied by macros (4/4/9 rule), flagged above 15%.
  for (const d of dishes) {
    if (d.kcal == null || d.kcal <= 0) continue;
    if (d.protein == null && d.carbs == null && d.fat == null) continue;
    const macroKcal = 4 * (d.protein ?? 0) + 4 * (d.carbs ?? 0) + 9 * (d.fat ?? 0);
    const diff = Math.abs(macroKcal - d.kcal) / d.kcal;
    if (diff > 0.15) {
      warnings.push({
        code: 'macro_mismatch',
        title: `Macros don't match calories: ${d.name}`,
        detail: `Stated ${Math.round(d.kcal)} kcal, but 4P + 4C + 9F = ${macroKcal.toFixed(1)} kcal (${Math.round(diff * 100)}% off).`,
        dish: d.name,
      });
    }
  }

  return dishes;
}

interface ParsedDailySummary {
  bodyMetrics: BodyMetric[];
  strengthSessions: StrengthSession[];
  activityDays: DailyActivity[];
}

function parseDailySummary(rows: Row[]): ParsedDailySummary {
  const { headerRow, cols } = resolveColumns(rows, 'Daily Summary', SUMMARY_HEADERS);
  const header = rows[headerRow] ?? [];
  const scaleCols: Partial<Record<ScaleMetricKey, number>> = {};
  for (const def of SCALE_METRICS) {
    const idx = headerIndex(header, def.aliases);
    if (idx >= 0) scaleCols[def.key] = idx;
  }
  const activityCols: Partial<Record<ActivityField, number>> = {};
  for (const field of ACTIVITY_FIELDS) {
    const idx = headerIndex(header, ACTIVITY_HEADERS[field]);
    if (idx >= 0) activityCols[field] = idx;
  }

  const byDate = new Map<string, BodyMetric>();
  const activityByDate = new Map<string, DailyActivity>();

  for (let r = headerRow + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const date = toISODateCell(pick(row, cols.date));
    if (!date) continue;

    const activity = { date } as DailyActivity;
    let hasActivity = false;
    for (const field of ACTIVITY_FIELDS) {
      const value = toNum(pick(row, activityCols[field]));
      activity[field] = value;
      if (value != null && value !== 0) hasActivity = true;
    }
    if (hasActivity) {
      const prev = activityByDate.get(date);
      if (!prev) {
        activityByDate.set(date, activity);
      } else {
        // A duplicate date row still counts as one day; keep the largest recorded value per field.
        for (const field of ACTIVITY_FIELDS) {
          const nextValue = activity[field];
          if (nextValue != null && (prev[field] == null || nextValue > (prev[field] as number))) {
            prev[field] = nextValue;
          }
        }
      }
    }

    const weightKg = toNum(pick(row, cols.weight));
    const waistCm = toNum(pick(row, cols.waist));

    const scale = {} as ScaleMetrics;
    let hasScale = false;
    for (const key of SCALE_METRIC_KEYS) {
      const value = toNum(pick(row, scaleCols[key]));
      scale[key] = value;
      if (value != null) hasScale = true;
    }

    if (weightKg == null && waistCm == null && !hasScale) continue;
    const next: BodyMetric = { date, weightKg, waistCm, ...scale };
    const prev = byDate.get(date);
    if (!prev) {
      byDate.set(date, next);
    } else {
      prev.weightKg = next.weightKg ?? prev.weightKg;
      prev.waistCm = next.waistCm ?? prev.waistCm;
      for (const key of SCALE_METRIC_KEYS) {
        prev[key] = next[key] ?? prev[key];
      }
    }
  }

  const bodyMetrics = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const activityDays = [...activityByDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const strengthSessions: StrengthSession[] = activityDays
    .filter((day) => day.strengthMin != null && day.strengthMin > 0)
    .map((day) => ({ date: day.date, minutes: day.strengthMin as number }));
  return { bodyMetrics, strengthSessions, activityDays };
}

interface ParsedEntry {
  entry: LogEntry;
  row: number;
}

function parseLogEntries(
  rows: Row[],
  catalog: Map<string, Dish>,
  warnings: DataWarning[],
): LogEntry[] {
  const { headerRow, cols } = resolveColumns(rows, 'Daily Tracker', TRACKER_HEADERS);
  const parsed: ParsedEntry[] = [];

  for (let r = headerRow + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const date = toISODateCell(pick(row, cols.date));
    if (!date) continue;
    const dishName = toText(pick(row, cols.dish));
    if (!dishName) continue;
    const portions = toNum(pick(row, cols.portions));
    // A row without a positive portion count is ignored by the sheet's SUMIFS too.
    if (portions == null || portions <= 0) continue;

    const excelRow = r + 1;
    const entryId = `row-${excelRow}`;

    const mealRaw = toText(pick(row, cols.meal));
    const canonical = canonicalMeal(mealRaw);
    const meal = canonical ?? (mealRaw || 'Unspecified');
    if (!canonical) {
      warnings.push({
        code: 'unknown_meal',
        title: `Unknown meal label: "${meal}"`,
        detail: `Logged on ${date} for ${dishName} (row ${excelRow}) — shown after Dinner.`,
        date,
        dish: dishName,
        row: excelRow,
        entryId,
      });
    }

    const dish = catalog.get(dishName);
    let kcal: number;
    let protein: number;
    let fibre: number;
    let carbs: number;
    let fat: number;
    let serving: string;
    let macroSource: LogEntry['macroSource'];

    if (dish) {
      kcal = (dish.kcal ?? 0) * portions;
      protein = (dish.protein ?? 0) * portions;
      fibre = (dish.fibre ?? 0) * portions;
      carbs = (dish.carbs ?? 0) * portions;
      fat = (dish.fat ?? 0) * portions;
      serving = dish.serving;
      macroSource = 'catalog';
    } else {
      // Fall back to the values the tracker row saved; they are already per-entry (portions applied).
      kcal = toNum(pick(row, cols.kcal)) ?? 0;
      protein = toNum(pick(row, cols.protein)) ?? 0;
      fibre = toNum(pick(row, cols.fibre)) ?? 0;
      carbs = toNum(pick(row, cols.carbs)) ?? 0;
      fat = toNum(pick(row, cols.fat)) ?? 0;
      serving = toText(pick(row, cols.serving));
      macroSource = 'logged';
      warnings.push({
        code: 'missing_dish',
        title: `Dish not in catalog: "${dishName}"`,
        detail: `Logged on ${date} (row ${excelRow}) — using the calorie and macro values saved in the tracker.`,
        date,
        dish: dishName,
        row: excelRow,
        entryId,
      });
    }

    parsed.push({
      row: excelRow,
      entry: {
        id: entryId,
        date,
        meal,
        dish: dishName,
        portions,
        serving,
        kcal,
        protein,
        fibre,
        carbs,
        fat,
        macroSource,
      },
    });
  }

  parsed.sort(
    (a, b) =>
      a.entry.date.localeCompare(b.entry.date) ||
      compareMeals(a.entry.meal, b.entry.meal) ||
      a.row - b.row,
  );
  return parsed.map((p) => p.entry);
}

interface BmrSheet {
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  sex: string | null;
  activityFactor: number | null;
}

function parseBmr(rows: Row[]): BmrSheet {
  const out: BmrSheet = {
    weightKg: null,
    heightCm: null,
    ageYears: null,
    sex: null,
    activityFactor: null,
  };
  for (const row of rows) {
    if (!row) continue;
    // The BMR sheet is label in column A, value in column B.
    const label = norm(row[0]);
    if (!label) continue;
    const rawVal = row[1];
    if (label.startsWith('weight')) out.weightKg = toNum(rawVal);
    else if (label.startsWith('height')) out.heightCm = toNum(rawVal);
    else if (label.startsWith('age')) out.ageYears = toNum(rawVal);
    else if (label.startsWith('activity factor')) out.activityFactor = toNum(rawVal);
    else if (label.startsWith('sex')) {
      const s = toText(rawVal);
      const lower = s.toLowerCase();
      out.sex = lower.startsWith('female') ? 'Female' : lower.startsWith('male') ? 'Male' : s || null;
    }
  }
  return out;
}

function parseGoals(trackerRows: Row[], weeklySummaryRows: Row[] | null): Goals {
  const stepsPerWeek = weeklySummaryRows
    ? findLabeledNumber(weeklySummaryRows, /steps per week/i, 10)
    : null;
  return {
    calories: findLabeledNumber(trackerRows, /^calorie goal\b/i),
    protein: findLabeledNumber(trackerRows, /^protein goal\b/i),
    stepsPerWeek: stepsPerWeek != null && stepsPerWeek > 0 ? stepsPerWeek : null,
  };
}

function countBrokenDayCards(wb: XLSX.WorkBook): number {
  const ws = wb.Sheets['Day Cards'];
  if (!ws) return 0;
  let count = 0;
  for (const addr of Object.keys(ws)) {
    if (addr[0] === '!') continue;
    const c = ws[addr] as XLSX.CellObject | undefined;
    if (!c) continue;
    const formula = (c as XLSX.CellObject & { f?: string }).f;
    if (c.t === 'e' || (typeof formula === 'string' && formula.includes('#REF!'))) count += 1;
  }
  return count;
}

function deriveProfile(bmrSheet: BmrSheet, bodyMetrics: BodyMetric[], goals: Goals): Profile {
  let latestWeight: BodyMetric | null = null;
  for (const m of bodyMetrics) {
    if (m.weightKg != null && (!latestWeight || m.date >= latestWeight.date)) latestWeight = m;
  }
  const weightKg = latestWeight?.weightKg ?? bmrSheet.weightKg;
  const weightDate = latestWeight?.date ?? null;
  const { heightCm, ageYears, sex, activityFactor } = bmrSheet;

  let bmr: number | null = null;
  if (weightKg != null && heightCm != null && ageYears != null && sex) {
    const sexTerm = sex === 'Male' ? 5 : sex === 'Female' ? -161 : null;
    if (sexTerm != null) {
      bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + sexTerm;
    }
  }
  const tdee = bmr != null && activityFactor != null ? bmr * activityFactor : null;
  const energyBalance = goals.calories != null && tdee != null ? goals.calories - tdee : null;

  return {
    weightKg,
    weightDate,
    heightCm,
    ageYears,
    sex,
    activityFactor,
    bmr,
    tdee,
    energyBalance,
  };
}

export interface ParseMeta {
  fetchedAt: string;
  fileName?: string | null;
}

/**
 * Reads an .xlsx buffer into the typed Snapshot the dashboard renders.
 * Fatal contract problems (missing tab/header, unreadable file) throw SyncError.
 * Non-fatal anomalies become DataWarnings and are kept in the Snapshot.
 */
export function parseWorkbook(buffer: Buffer, meta: ParseMeta): Snapshot {
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw new SyncError('The downloaded file is not an Excel workbook (.xlsx).');
  }

  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: 'buffer', cellDates: false, cellFormula: true });
  } catch {
    throw new SyncError('The downloaded workbook could not be read as an Excel file.');
  }

  const tabs = wb.SheetNames.slice();
  const missingTabs = REQUIRED_TABS.filter((t) => !wb.Sheets[t]);
  if (missingTabs.length > 0) {
    throw new SyncError(`The workbook is missing required tab${missingTabs.length === 1 ? '' : 's'}: ${missingTabs.join(', ')}.`);
  }

  const warnings: DataWarning[] = [];

  // 1. Dish catalog
  const dishRows = sheetRows(wb, 'Dish Master');
  const dishes = parseDishes(dishRows, warnings);
  const catalog = new Map<string, Dish>();
  for (const d of dishes) catalog.set(d.name, d);

  // 2. Log entries (macros recomputed from the current catalog)
  const trackerRows = sheetRows(wb, 'Daily Tracker');
  const weeklySummaryRows = wb.Sheets['Weekly Summary'] ? sheetRows(wb, 'Weekly Summary') : null;
  const goals = parseGoals(trackerRows, weeklySummaryRows);
  const logEntries = parseLogEntries(trackerRows, catalog, warnings);

  // 3. Tracked body metrics (Weight, Waist, scale readings) and optional activity columns
  const { bodyMetrics, strengthSessions, activityDays } = parseDailySummary(
    sheetRows(wb, 'Daily Summary'),
  );

  // 4. Profile & BMR inputs
  const bmrSheet = parseBmr(sheetRows(wb, 'BMR'));
  const profile = deriveProfile(bmrSheet, bodyMetrics, goals);

  // 5. Ignored broken Day Cards tab
  const brokenFormulas = countBrokenDayCards(wb);
  if (brokenFormulas > 0) {
    warnings.push({
      code: 'broken_day_cards',
      title: 'Day Cards tab ignored',
      detail: `The workbook's Day Cards tab has ${brokenFormulas} broken formula${brokenFormulas === 1 ? '' : 's'} (referencing #REF!). The dashboard rebuilds Day Cards from Daily Tracker instead.`,
    });
  }

  return {
    fetchedAt: meta.fetchedAt,
    source: {
      fileName: meta.fileName ?? null,
      fileSize: buffer.length,
      tabs,
    },
    goals,
    dishes,
    logEntries,
    bodyMetrics,
    strengthSessions,
    activityDays,
    profile,
    warnings,
  };
}
