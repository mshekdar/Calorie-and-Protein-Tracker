'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtInt, fmtShortDate, fmtWeekday } from '@/lib/format';
import { MOCK_STEP_DAYS, MOCK_STEP_GOAL, stepStatus, type StepStatus } from '@/lib/workoutMock';

interface StepBarDatum {
  date: string;
  label: string;
  steps: number | null;
  status: StepStatus;
}

const CHART_DATA: StepBarDatum[] = MOCK_STEP_DAYS.map((day) => ({
  date: day.date,
  label: fmtWeekday(day.date).slice(0, 3),
  steps: day.steps,
  status: stepStatus(day),
}));

const Y_TICKS = [0, 3000, 6000, 9000, 12000];

function barColor(status: StepStatus): string {
  if (status === 'hit') return 'rgb(var(--c-primary))';
  if (status === 'below') return 'rgb(var(--c-accent))';
  if (status === 'today') return 'rgb(var(--c-accent))';
  return 'transparent';
}

interface StepTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: StepBarDatum }>;
}

function StepTooltip({ active, payload }: StepTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;
  const day = MOCK_STEP_DAYS.find((d) => d.date === datum.date);
  const pct = datum.steps != null ? Math.round((datum.steps / MOCK_STEP_GOAL) * 100) : null;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs">
      <div className="text-muted-fg">{fmtShortDate(datum.date)}</div>
      {datum.steps == null ? (
        <div className="mt-0.5 font-medium text-fg">Upcoming</div>
      ) : (
        <>
          <div className="mt-0.5 font-mono tnum text-[13px] font-medium text-fg">
            {fmtInt(datum.steps)} steps
          </div>
          <div className="text-[11px] text-muted-fg">
            {pct}% of goal
            {day?.distanceKm != null ? ` · ${day.distanceKm} km` : ''}
            {datum.status === 'today' ? ' · so far' : ''}
          </div>
        </>
      )}
    </div>
  );
}

/** Daily steps for the mock week with the 10,000-step goal line. */
export function WorkoutStepsChart() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-[280px] w-full sm:h-[320px]" aria-hidden="true" />;
  }

  return (
    <div
      role="img"
      aria-label="Bar chart of daily steps for Monday 21 to Sunday 27 December 2026, against a 10,000-step daily goal"
      className="h-[280px] w-full sm:h-[320px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={CHART_DATA} margin={{ top: 12, right: 12, bottom: 2, left: 0 }}>
          <CartesianGrid stroke="rgb(var(--c-border))" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'rgb(var(--c-muted-fg))', fontSize: 11, fontFamily: 'var(--font-fira-code)' }}
            tickLine={false}
            axisLine={{ stroke: 'rgb(var(--c-border))' }}
            tickMargin={8}
            padding={{ left: 6, right: 6 }}
          />
          <YAxis
            domain={[0, 12000]}
            ticks={Y_TICKS}
            tickFormatter={(v) => fmtInt(Number(v))}
            tick={{ fill: 'rgb(var(--c-muted-fg))', fontSize: 11, fontFamily: 'var(--font-fira-code)' }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            content={<StepTooltip />}
            cursor={{ fill: 'rgb(var(--c-muted))', fillOpacity: 0.6 }}
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
          />
          <ReferenceLine
            y={MOCK_STEP_GOAL}
            stroke="rgb(var(--c-muted-fg))"
            strokeDasharray="4 4"
            strokeWidth={1.2}
            ifOverflow="extendDomain"
          />
          <Bar dataKey="steps" name="Steps" radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false}>
            {CHART_DATA.map((d) => (
              <Cell key={d.date} fill={barColor(d.status)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <ul className="sr-only">
        {CHART_DATA.map((d) => (
          <li key={d.date}>
            {fmtShortDate(d.date)}: {d.steps == null ? 'upcoming' : `${fmtInt(d.steps)} steps`}
          </li>
        ))}
      </ul>
    </div>
  );
}
