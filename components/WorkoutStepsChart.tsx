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
import { fmtInt, fmtShortDate, fmtWeekday, fmtWeekRange } from '@/lib/format';
import { stepStatus, type StepStatus, type WorkoutWeekDay } from '@/lib/workouts';

interface StepBarDatum {
  date: string;
  label: string;
  steps: number | null;
  status: StepStatus;
}

function barColor(status: StepStatus, steps: number | null): string {
  if (steps == null) return 'transparent';
  if (status === 'hit' || status === 'logged') return 'rgb(var(--c-primary))';
  if (status === 'below' || status === 'today') return 'rgb(var(--c-accent))';
  return 'transparent';
}

interface StepTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: StepBarDatum }>;
  dailyGoal: number | null;
}

function StepTooltip({ active, payload, dailyGoal }: StepTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;
  const pct =
    datum.steps != null && dailyGoal != null && dailyGoal > 0
      ? Math.round((datum.steps / dailyGoal) * 100)
      : null;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs">
      <div className="text-muted-fg">{fmtShortDate(datum.date)}</div>
      {datum.steps == null ? (
        <div className="mt-0.5 font-medium text-fg">
          {datum.status === 'upcoming'
            ? 'Upcoming'
            : datum.status === 'today'
              ? 'Not logged yet'
              : 'No steps logged'}
        </div>
      ) : (
        <>
          <div className="mt-0.5 font-mono tnum text-[13px] font-medium text-fg">
            {fmtInt(datum.steps)} steps
          </div>
          <div className="text-[11px] text-muted-fg">
            {pct != null ? `${pct}% of goal` : 'Steps logged'}
            {datum.status === 'today' ? ' · so far' : ''}
          </div>
        </>
      )}
    </div>
  );
}

/** Daily steps for the current Monday–Sunday week against the daily step goal. */
export function WorkoutStepsChart({
  days,
  today,
  dailyStepGoal,
}: {
  days: WorkoutWeekDay[];
  today: string;
  dailyStepGoal: number | null;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-[280px] w-full sm:h-[320px]" aria-hidden="true" />;
  }

  const data: StepBarDatum[] = days.map((day) => ({
    date: day.date,
    label: fmtWeekday(day.date).slice(0, 3),
    steps: day.steps,
    status: stepStatus(day, today, dailyStepGoal),
  }));

  const maxValue = Math.max(
    ...days.map((d) => d.steps ?? 0),
    dailyStepGoal ?? 0,
    1000,
  );
  const yMax = Math.ceil((maxValue * 1.15) / 1000) * 1000;
  const yTicks = Array.from({ length: 5 }, (_, i) => Math.round((yMax * i) / 4));

  const weekLabel =
    days.length > 0 ? fmtWeekRange(days[0].date, days[days.length - 1].date) : 'this week';
  const goalLabel =
    dailyStepGoal != null ? ` against a ${fmtInt(dailyStepGoal)}-step daily goal` : '';

  return (
    <div
      role="img"
      aria-label={`Bar chart of daily steps for ${weekLabel}${goalLabel}`}
      className="h-[280px] w-full sm:h-[320px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 12, bottom: 2, left: 0 }}>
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
            domain={[0, yMax]}
            ticks={yTicks}
            tickFormatter={(v) => fmtInt(Number(v))}
            tick={{ fill: 'rgb(var(--c-muted-fg))', fontSize: 11, fontFamily: 'var(--font-fira-code)' }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            content={<StepTooltip dailyGoal={dailyStepGoal} />}
            cursor={{ fill: 'rgb(var(--c-muted))', fillOpacity: 0.6 }}
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
          />
          {dailyStepGoal != null ? (
            <ReferenceLine
              y={dailyStepGoal}
              stroke="rgb(var(--c-muted-fg))"
              strokeDasharray="4 4"
              strokeWidth={1.2}
              ifOverflow="extendDomain"
            />
          ) : null}
          <Bar dataKey="steps" name="Steps" radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.date} fill={barColor(d.status, d.steps)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <ul className="sr-only">
        {data.map((d) => (
          <li key={d.date}>
            {fmtShortDate(d.date)}:{' '}
            {d.steps == null
              ? d.status === 'upcoming'
                ? 'upcoming'
                : 'not logged'
              : `${fmtInt(d.steps)} steps`}
          </li>
        ))}
      </ul>
    </div>
  );
}
