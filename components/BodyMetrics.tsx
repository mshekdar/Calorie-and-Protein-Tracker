'use client';

import { Scale } from 'lucide-react';
import {
  SCALE_METRIC_GROUPS,
  SCALE_METRICS,
  formatScaleValue,
  hasScaleMetrics,
  scaleMetricValue,
} from '@/lib/bodyMetrics';
import { fmtCm, fmtKg } from '@/lib/format';
import type { BodyMetric } from '@/lib/types';
import { Panel } from './ui';

/** One bordered block per scale group with the readings recorded for a date. */
export function ScaleMetricGroups({
  metric,
  className = '',
}: {
  metric: BodyMetric;
  className?: string;
}) {
  const groups = SCALE_METRIC_GROUPS.map((group) => ({
    ...group,
    metrics: SCALE_METRICS.filter(
      (m) => m.group === group.id && scaleMetricValue(metric, m.key) != null,
    ),
  })).filter((group) => group.metrics.length > 0);

  if (groups.length === 0) return null;

  return (
    <div className={`grid items-start gap-2 sm:grid-cols-2 xl:grid-cols-4 ${className}`}>
      {groups.map((group) => (
        <section key={group.id} className="rounded-md border border-border bg-muted/40 px-3 py-2">
          <h4 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">
            {group.label}
          </h4>
          <dl className="mt-1 divide-y divide-border/70">
            {group.metrics.map((m) => (
              <div key={m.key} className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
                <dt className="text-muted-fg">{m.label}</dt>
                <dd className="whitespace-nowrap font-mono tnum font-medium text-fg">
                  {formatScaleValue(m.key, scaleMetricValue(metric, m.key))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/**
 * Weight and waist plus any scale readings recorded for one date.
 * Shown on Day View (logged days and dates with measurements only).
 */
export function BodyMetricsPanel({
  metric,
  subtitle = 'Recorded in Daily Summary',
  emptyText = 'No weight, waist or scale readings recorded for this date.',
}: {
  metric: BodyMetric | null;
  subtitle?: string;
  emptyText?: string;
}) {
  const weightKg = metric?.weightKg ?? null;
  const waistCm = metric?.waistCm ?? null;
  const hasScale = hasScaleMetrics(metric);
  const hasPrimary = weightKg != null || waistCm != null;
  const hasAny = hasPrimary || hasScale;
  const scaleCount = metric
    ? SCALE_METRICS.filter((m) => scaleMetricValue(metric, m.key) != null).length
    : 0;

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
        <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Scale className="size-4 text-muted-fg" aria-hidden="true" />
          Body metrics
        </h2>
        <span className="text-[11px] text-muted-fg">{subtitle}</span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
          <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Weight</dt>
          <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
            {weightKg != null ? fmtKg(weightKg) : <span className="text-muted-fg">—</span>}
          </dd>
        </div>
        <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
          <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Waist</dt>
          <dd className="mt-0.5 font-mono tnum text-lg font-semibold">
            {waistCm != null ? fmtCm(waistCm) : <span className="text-muted-fg">—</span>}
          </dd>
        </div>
      </dl>

      {hasScale && metric ? (
        <>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-border pt-3">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">
              Scale readings
            </h3>
            <span className="text-[11px] text-muted-fg">
              {scaleCount} {scaleCount === 1 ? 'value' : 'values'} · body composition, muscle, hydration
              &amp; metabolism
            </span>
          </div>
          <ScaleMetricGroups metric={metric} className="mt-2" />
        </>
      ) : hasPrimary ? (
        <p className="mt-2 text-xs text-muted-fg">No scale readings recorded for this date.</p>
      ) : (
        <p className="mt-2 text-xs text-muted-fg">{emptyText}</p>
      )}
    </Panel>
  );
}
