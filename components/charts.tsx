'use client';

import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmt1, fmtBody, fmtDayMonth, fmtInt, fmtMediumDate } from '@/lib/format';

export interface TrendDatum {
  date: string;
  value: number;
}

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  unit: string;
  digits: 0 | 1;
}

function TrendTooltip({ active, payload, label, unit, digits }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload.find((p) => p.dataKey === 'value') ?? payload[0];
  const value = typeof item?.value === 'number' ? item.value : Number(item?.value);
  if (!Number.isFinite(value)) return null;
  const text = digits === 0 ? fmtInt(value) : fmt1(value);
  const valueText = unit === '%' ? `${text}%` : unit ? `${text} ${unit}` : text;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs">
      <div className="text-muted-fg">{fmtMediumDate(String(label ?? ''))}</div>
      <div className="mt-0.5 font-mono tnum text-[13px] font-medium text-fg">{valueText}</div>
    </div>
  );
}

/** Round a raw tick interval up to a readable 1 / 2 / 2.5 / 5 / 10 step. */
function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const exp = Math.floor(Math.log10(raw));
  const base = 10 ** exp;
  const frac = raw / base;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10;
  return nice * base;
}

/** Non-zero axis framed around the recorded values with readable ticks. */
function rangeAxis(minValue: number, maxValue: number): { bottom: number; top: number; ticks: number[]; decimals: 1 | 2 } | null {
  const span = maxValue - minValue;
  if (!(span > 0)) return null;
  const step = niceStep(span / 3);
  const bottom = Number((Math.floor(minValue / step + 1e-9) * step).toFixed(6));
  const top = Number((Math.ceil(maxValue / step - 1e-9) * step).toFixed(6));
  const count = Math.round((top - bottom) / step);
  if (!(count > 0) || count > 8) return null;
  const ticks = Array.from({ length: count + 1 }, (_, i) => Number((bottom + i * step).toFixed(6)));
  return { bottom, top, ticks, decimals: step < 0.1 ? 2 : 1 };
}

/** Zero-based axis with a round top, the goal and the highest value both inside. */
function zeroAxis(maxValue: number): { top: number; ticks: number[] } {
  const target = Math.max(maxValue, 1) * 1.08;
  const step = niceStep(target / 5);
  const top = Math.ceil(target / step) * step;
  const count = Math.round(top / step);
  const ticks = Array.from({ length: count + 1 }, (_, i) => Number((i * step).toFixed(6)));
  return { top, ticks };
}

export interface TrendChartProps {
  data: TrendDatum[];
  /** Any CSS colour, e.g. rgb(var(--c-primary)). */
  color: string;
  unit: string;
  digits: 0 | 1;
  /** Start the y-axis at zero and include the goal in the domain (intake charts). */
  zeroBased?: boolean;
  /** Draw a dashed horizontal goal line at this value. */
  goal?: number | null;
  emptyMessage: string;
  ariaLabel: string;
}

/**
 * Single-series line chart. One principal stroke, light horizontal grid,
 * values are plotted only where recorded (no zero-fill).
 */
export function TrendChart({
  data,
  color,
  unit,
  digits,
  zeroBased = false,
  goal = null,
  emptyMessage,
  ariaLabel,
}: TrendChartProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-border bg-muted/30 px-4 text-center text-xs text-muted-fg">
        {emptyMessage}
      </div>
    );
  }

  if (!mounted) {
    return <div className="h-[240px] w-full" aria-hidden="true" />;
  }

  const maxValue = Math.max(...data.map((d) => d.value), goal ?? 0);
  const axis = zeroBased ? zeroAxis(maxValue) : null;
  const bounded = !zeroBased ? rangeAxis(Math.min(...data.map((d) => d.value)), Math.max(...data.map((d) => d.value))) : null;
  const yDomain = axis
    ? [0, axis.top]
    : bounded
      ? [bounded.bottom, bounded.top]
      : ['auto', 'auto'];
  const yTicks = axis ? axis.ticks : bounded ? bounded.ticks : undefined;

  return (
    <div role="img" aria-label={ariaLabel} className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 18, bottom: 2, left: 0 }}>
          <CartesianGrid stroke="rgb(var(--c-border))" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => fmtDayMonth(String(v))}
            tick={{ fill: 'rgb(var(--c-muted-fg))', fontSize: 11, fontFamily: 'var(--font-fira-code)' }}
            tickLine={false}
            axisLine={{ stroke: 'rgb(var(--c-border))' }}
            tickMargin={8}
            minTickGap={20}
            padding={{ left: 4, right: 4 }}
          />
          <YAxis
            domain={yDomain as [number | string, number | string]}
            ticks={yTicks}
            allowDecimals={digits === 1}
            tickFormatter={(v) =>
              bounded?.decimals === 2
                ? Number(v).toFixed(2)
                : digits === 0
                  ? fmtInt(Number(v))
                  : fmtBody(Number(v))
            }
            tick={{ fill: 'rgb(var(--c-muted-fg))', fontSize: 11, fontFamily: 'var(--font-fira-code)' }}
            tickLine={false}
            axisLine={false}
            width={50}
            tickCount={axis ? undefined : 4}
          />
          <Tooltip
            content={<TrendTooltip unit={unit} digits={digits} />}
            cursor={{ stroke: 'rgb(var(--c-border))', strokeWidth: 1 }}
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
          />
          {goal != null ? (
            <ReferenceLine
              y={goal}
              stroke="rgb(var(--c-muted-fg))"
              strokeDasharray="4 4"
              strokeWidth={1.2}
              ifOverflow="extendDomain"
            />
          ) : null}
          <Line
            type="monotone"
            dataKey="value"
            name={ariaLabel}
            stroke={color}
            strokeWidth={2.25}
            dot={{ r: 2.75, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 4.5, fill: color, strokeWidth: 0 }}
            isAnimationActive={false}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
