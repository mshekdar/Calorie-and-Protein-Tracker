import { fmtBody, fmtInt } from './format';
import type { BodyMetric, ScaleMetricKey } from './types';

export type ScaleGroupId = 'composition' | 'muscle' | 'proteinWater' | 'metabolism';

export interface ScaleMetricDef {
  key: ScaleMetricKey;
  /** Plain label when the unit is shown separately (History table header). */
  label: string;
  /** Label including the unit, used in selectors. */
  longLabel: string;
  unit: string;
  group: ScaleGroupId;
  /** Workbook header aliases (normalised before matching). */
  aliases: string[];
  /** True when the source value is a whole-number quantity such as kcal. */
  integer?: boolean;
}

export const SCALE_METRIC_GROUPS: { id: ScaleGroupId; label: string }[] = [
  { id: 'composition', label: 'Body composition' },
  { id: 'muscle', label: 'Muscle & bone' },
  { id: 'proteinWater', label: 'Protein & water' },
  { id: 'metabolism', label: 'Metabolism & age' },
];

/**
 * Scale readings added to Daily Summary (columns AC:AS). Values are shown exactly
 * as recorded; they are optional so older workbook copies without these columns
 * still parse.
 */
export const SCALE_METRICS: ScaleMetricDef[] = [
  {
    key: 'bodyFatPct',
    label: 'Body fat',
    longLabel: 'Body fat (%)',
    unit: '%',
    group: 'composition',
    aliases: ['Scale body fat (%)', 'Scale body fat'],
  },
  {
    key: 'bmi',
    label: 'BMI',
    longLabel: 'BMI',
    unit: '',
    group: 'composition',
    aliases: ['Scale BMI', 'BMI'],
  },
  {
    key: 'fatMassKg',
    label: 'Fat mass',
    longLabel: 'Fat mass (kg)',
    unit: 'kg',
    group: 'composition',
    aliases: ['Scale fat mass (kg)', 'Scale fat mass'],
  },
  {
    key: 'fatFreeMassKg',
    label: 'Fat-free mass',
    longLabel: 'Fat-free body mass (kg)',
    unit: 'kg',
    group: 'composition',
    aliases: ['Scale fat-free body mass (kg)', 'Scale fat-free body mass'],
  },
  {
    key: 'subcutaneousFatPct',
    label: 'Subcutaneous fat',
    longLabel: 'Subcutaneous fat (%)',
    unit: '%',
    group: 'composition',
    aliases: ['Scale subcutaneous fat (%)', 'Scale subcutaneous fat'],
  },
  {
    key: 'visceralFat',
    label: 'Visceral fat',
    longLabel: 'Visceral fat',
    unit: '',
    group: 'composition',
    aliases: ['Scale visceral fat', 'Scale visceral fat level', 'Scale visceral fat rating'],
  },
  {
    key: 'idealBodyWeightKg',
    label: 'Ideal body weight',
    longLabel: 'Ideal body weight (kg)',
    unit: 'kg',
    group: 'composition',
    aliases: ['Scale ideal body weight (kg)', 'Scale ideal body weight'],
  },
  {
    key: 'muscleRatePct',
    label: 'Muscle rate',
    longLabel: 'Muscle rate (%)',
    unit: '%',
    group: 'muscle',
    aliases: ['Scale muscle rate (%)', 'Scale muscle rate'],
  },
  {
    key: 'muscleMassKg',
    label: 'Muscle mass',
    longLabel: 'Muscle mass (kg)',
    unit: 'kg',
    group: 'muscle',
    aliases: ['Scale muscle mass (kg)', 'Scale muscle mass'],
  },
  {
    key: 'skeletalMusclePct',
    label: 'Skeletal muscle',
    longLabel: 'Skeletal muscle (%)',
    unit: '%',
    group: 'muscle',
    aliases: ['Scale skeletal muscle (%)', 'Scale skeletal muscle'],
  },
  {
    key: 'boneMassKg',
    label: 'Bone mass',
    longLabel: 'Bone mass (kg)',
    unit: 'kg',
    group: 'muscle',
    aliases: ['Scale bone mass (kg)', 'Scale bone mass'],
  },
  {
    key: 'proteinPct',
    label: 'Protein',
    longLabel: 'Protein (%)',
    unit: '%',
    group: 'proteinWater',
    aliases: ['Scale protein (%)', 'Scale protein'],
  },
  {
    key: 'proteinMassKg',
    label: 'Protein mass',
    longLabel: 'Protein mass (kg)',
    unit: 'kg',
    group: 'proteinWater',
    aliases: ['Scale protein mass (kg)', 'Scale protein mass'],
  },
  {
    key: 'bodyWaterPct',
    label: 'Body water',
    longLabel: 'Body water (%)',
    unit: '%',
    group: 'proteinWater',
    aliases: ['Scale body water (%)', 'Scale body water'],
  },
  {
    key: 'waterWeightKg',
    label: 'Water weight',
    longLabel: 'Water weight (kg)',
    unit: 'kg',
    group: 'proteinWater',
    aliases: ['Scale water weight (kg)', 'Scale water weight'],
  },
  {
    key: 'scaleBmrKcal',
    label: 'Scale BMR',
    longLabel: 'Scale BMR (kcal)',
    unit: 'kcal',
    group: 'metabolism',
    aliases: ['Scale BMR (kcal)', 'Scale BMR'],
    integer: true,
  },
  {
    key: 'bodyAgeYears',
    label: 'Body age',
    longLabel: 'Body age (years)',
    unit: 'years',
    group: 'metabolism',
    aliases: ['Scale body age (years)', 'Scale body age'],
  },
];

export const SCALE_METRIC_BY_KEY = Object.fromEntries(
  SCALE_METRICS.map((m) => [m.key, m]),
) as Record<ScaleMetricKey, ScaleMetricDef>;

/** All scale columns ordered by display group. */
export const SCALE_METRIC_COLUMNS: ScaleMetricDef[] = SCALE_METRIC_GROUPS.flatMap((group) =>
  SCALE_METRICS.filter((m) => m.group === group.id),
);

/** Values on a BodyMetric, tolerating older cached snapshots that predate scale fields. */
export function scaleMetricValue(
  metric: BodyMetric | null | undefined,
  key: ScaleMetricKey,
): number | null {
  if (!metric) return null;
  const v = (metric as Partial<Record<ScaleMetricKey, unknown>>)[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function hasScaleMetrics(metric: BodyMetric | null | undefined): boolean {
  if (!metric) return false;
  return SCALE_METRICS.some((m) => scaleMetricValue(metric, m.key) != null);
}

export function hasAnyBodyMetric(metric: BodyMetric | null | undefined): boolean {
  if (!metric) return false;
  return metric.weightKg != null || metric.waistCm != null || hasScaleMetrics(metric);
}

export function formatScaleNumber(
  key: ScaleMetricKey,
  value: number | null | undefined,
): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return SCALE_METRIC_BY_KEY[key].integer ? fmtInt(value) : fmtBody(value);
}

/** Format a scale reading with its unit, e.g. "24.2%", "52.5 kg", "1,577 kcal". */
export function formatScaleValue(
  key: ScaleMetricKey,
  value: number | null | undefined,
): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const unit = SCALE_METRIC_BY_KEY[key].unit;
  const num = formatScaleNumber(key, value);
  if (!unit) return num;
  return unit === '%' ? `${num}%` : `${num} ${unit}`;
}
