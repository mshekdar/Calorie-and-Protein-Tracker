'use client';

import Link from 'next/link';
import {
  Database,
  FileSpreadsheet,
  Gauge,
  HeartPulse,
  Loader2,
  Lock,
  RefreshCw,
  Scale,
  TriangleAlert,
} from 'lucide-react';
import { fmtBody, fmtBytes, fmtCm, fmtDateTime, fmtInt, fmtKg, fmtMediumDate } from '@/lib/format';
import { dayHref } from '@/lib/links';
import type { WarningCode } from '@/lib/types';
import { ScaleMetricGroups } from '@/components/BodyMetrics';
import { useSnapshot, useTrackerData } from '@/components/SnapshotProvider';
import { Badge, PageHeader, Panel, btnPrimary } from '@/components/ui';

const READ_TABS = ['Dish Master', 'Daily Tracker', 'Daily Summary', 'BMR'];

const WARNING_GROUPS: { code: WarningCode; label: string; blurb: string }[] = [
  {
    code: 'missing_dish',
    label: 'Missing dishes',
    blurb:
      'Logged rows whose dish is no longer in Dish Master. The calorie and macro values saved in Daily Tracker are used instead.',
  },
  {
    code: 'duplicate_dish',
    label: 'Duplicate dish names',
    blurb: 'Only the first matching row in Dish Master is used, as in the workbook\u2019s MATCH formula.',
  },
  {
    code: 'unknown_meal',
    label: 'Unknown meal labels',
    blurb: 'Meal labels outside Breakfast, Lunch, Snack and Dinner are kept and listed after Dinner.',
  },
  {
    code: 'macro_mismatch',
    label: 'Calories vs macros (more than 15% off)',
    blurb:
      'Dishes whose stated calories differ from 4 × protein + 4 × carbs + 9 × fat by more than 15%. The stated calories are still used.',
  },
  {
    code: 'broken_day_cards',
    label: 'Ignored tabs',
    blurb: 'Workbook tabs the dashboard does not read; these views are rebuilt from Daily Tracker instead.',
  },
];

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border py-1.5 last:border-b-0">
      <dt className="shrink-0 text-muted-fg">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-fg">{children}</dd>
    </div>
  );
}

function EnergyTile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/40 px-3 py-2.5">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">{label}</div>
      <div className="mt-1 font-mono tnum text-xl font-semibold leading-tight">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted-fg">{unit}</div>
    </div>
  );
}

function formatFactor(n: number | null): string {
  if (n == null) return '—';
  return String(Math.round(n * 100) / 100);
}

function balanceNumber(n: number | null): string {
  if (n == null) return '—';
  const rounded = Math.round(n);
  if (rounded === 0) return '0';
  return `${rounded < 0 ? '\u2212' : '+'}${fmtInt(Math.abs(rounded))}`;
}

function Chip({ children, muted = false, title }: { children: React.ReactNode; muted?: boolean; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] ${
        muted ? 'border-dashed border-border bg-card text-muted-fg' : 'border-border bg-muted text-fg'
      }`}
    >
      {children}
    </span>
  );
}

export function ProfileView() {
  const { snapshot, tracker } = useTrackerData();
  const { refreshing, isCached, refresh } = useSnapshot();
  const profile = snapshot.profile;
  const goals = snapshot.goals;
  const latestScale = tracker.latestScale;
  const otherTabs = snapshot.source.tabs.filter((t) => !READ_TABS.includes(t));

  const groups = WARNING_GROUPS.map((g) => ({
    ...g,
    items: snapshot.warnings.filter((w) => w.code === g.code),
  })).filter((g) => g.items.length > 0);
  const warningCount = snapshot.warnings.length;

  return (
    <div>
      <PageHeader
        title="Profile & Sync"
        subtitle="Energy estimate from the BMR tab, latest scale reading, data health, and the live workbook connection"
      />

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Energy */}
        <Panel className="p-4">
          <div className="flex items-start gap-2">
            <Gauge className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Energy estimate</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Mifflin–St Jeor estimate from the BMR tab and the latest recorded weight
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <EnergyTile
              label="BMR"
              value={profile.bmr != null ? fmtInt(profile.bmr) : '—'}
              unit="kcal/day at rest"
            />
            <EnergyTile
              label="TDEE"
              value={profile.tdee != null ? fmtInt(profile.tdee) : '—'}
              unit="kcal/day maintenance"
            />
            <EnergyTile label="Energy balance" value={balanceNumber(profile.energyBalance)} unit="kcal/day · goal − TDEE" />
          </div>

          {profile.bmr == null ? (
            <p className="mt-3 rounded-md border border-accent/50 bg-card px-3 py-2 text-xs leading-relaxed text-fg">
              BMR needs weight, height, age, sex and activity factor in the workbook. Fill those in on the BMR tab or
              record a weight in Daily Summary, then refresh.
            </p>
          ) : null}

          <dl className="mt-4 text-[13px]">
            <InfoRow label="Latest weight">
              {profile.weightKg != null ? (
                <>
                  {fmtKg(profile.weightKg)}{' '}
                  <span className="text-[11px] font-normal text-muted-fg">
                    ({profile.weightDate ? fmtMediumDate(profile.weightDate) : 'BMR tab'})
                  </span>
                </>
              ) : (
                '—'
              )}
            </InfoRow>
            <InfoRow label="Height">{profile.heightCm != null ? fmtCm(profile.heightCm) : '—'}</InfoRow>
            <InfoRow label="Age">
              {profile.ageYears != null ? `${fmtBody(profile.ageYears)} years` : '—'}
            </InfoRow>
            <InfoRow label="Sex">{profile.sex ?? '—'}</InfoRow>
            <InfoRow label="Activity factor">{formatFactor(profile.activityFactor)}</InfoRow>
            <InfoRow label="Calorie goal">
              {goals.calories != null ? `${fmtInt(goals.calories)} kcal` : '—'}
            </InfoRow>
            <InfoRow label="Protein goal">
              {goals.protein != null ? `${fmtInt(goals.protein)} g` : '—'}
            </InfoRow>
          </dl>

          <p className="mt-3 text-[11px] leading-relaxed text-muted-fg">
            BMR = 10 × weight + 6.25 × height − 5 × age + 5 (male) or − 161 (female). TDEE = BMR × activity factor.
            Energy balance = calorie goal − TDEE; negative means the goal sits below estimated daily burn. BMR uses the
            most recent weight recorded in Daily Summary, even if no meals were logged that day.
          </p>
        </Panel>

        {/* Sync */}
        <Panel className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <RefreshCw className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Sync &amp; source</h2>
                <p className="mt-0.5 text-xs text-muted-fg">Live, read-only fetch of the OneDrive workbook through the server</p>
              </div>
            </div>
            <Badge tone={isCached ? 'warn' : 'success'}>{isCached ? 'Cached' : 'Live'}</Badge>
          </div>

          <dl className="mt-3 text-[13px]">
            <InfoRow label="Last fetched">
              <span className="font-mono tnum text-[12px]">{fmtDateTime(snapshot.fetchedAt)}</span>{' '}
              <span className="text-[11px] font-normal text-muted-fg">local time</span>
            </InfoRow>
            <InfoRow label="Source">OneDrive share · server-side proxy</InfoRow>
            <InfoRow label="File">
              <span className="inline-flex items-center gap-1.5">
                <FileSpreadsheet className="size-3.5 shrink-0 text-muted-fg" aria-hidden="true" />
                <span className="break-all">{snapshot.source.fileName ?? 'Indian_Calorie_Protein_Tracker.xlsx'}</span>
              </span>
            </InfoRow>
            <InfoRow label="Size">
              <span className="font-mono tnum">{fmtBytes(snapshot.source.fileSize)}</span>
            </InfoRow>
            <InfoRow label="Rows in Snapshot">
              <span className="font-mono tnum">
                {snapshot.dishes.length} dishes · {snapshot.logEntries.length} log entries
              </span>
            </InfoRow>
          </dl>

          <div className="mt-3">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">Tabs read</h3>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {READ_TABS.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </div>

          {otherTabs.length > 0 ? (
            <div className="mt-3">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-fg">
                Other tabs in workbook · not read
              </h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {otherTabs.map((t) => (
                  <Chip key={t} muted title="Ignored by the parser; this view is rebuilt from Daily Tracker">
                    {t}
                  </Chip>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-fg">
                Day Cards, Weekly Summary and Trend Charts are rebuilt in the app from Daily Tracker, Dish Master and
                Daily Summary, so formula errors in those tabs cannot leak into the dashboard.
              </p>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={refresh} disabled={refreshing} className={btnPrimary}>
              {refreshing ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              )}
              {refreshing ? 'Refreshing…' : 'Refresh now'}
            </button>
            <p className="text-[11px] text-muted-fg">Also re-checks on tab focus when older than 5 minutes. No polling.</p>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-fg">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-fg" aria-hidden="true" />
            <p>
              <span className="font-medium text-fg">Read-only and server-side.</span> The share link lives only in the
              server&apos;s <code className="rounded border border-border bg-card px-1 py-px font-mono text-[10px]">SHARE_URL</code>{' '}
              variable and is never sent to the browser. Nothing is written back to OneDrive. Every table and chart
              ({tracker.days.length} dates, {tracker.weeks.length} {tracker.weeks.length === 1 ? 'week' : 'weeks'},{' '}
              {snapshot.dishes.length} dishes) is computed from this Snapshot.
            </p>
          </div>
        </Panel>
      </div>

      {latestScale ? (
        <Panel className="mt-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Scale className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Latest scale reading</h2>
                <p className="mt-0.5 text-xs text-muted-fg">
                  Body measurements recorded in Daily Summary on {fmtMediumDate(latestScale.date)}
                </p>
              </div>
            </div>
            <Link
              href={dayHref(latestScale.date)}
              className="shrink-0 text-xs font-medium text-primary-text hover:underline"
            >
              Open day
            </Link>
          </div>
          <ScaleMetricGroups metric={latestScale} className="mt-3" />
        </Panel>
      ) : null}

      {/* Data health */}
      <Panel className="mt-3 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-start gap-2">
            <HeartPulse className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Data Health</h2>
              <p className="mt-0.5 text-xs text-muted-fg">
                Non-fatal issues found while reading this Snapshot. The dashboard still renders; affected Day View rows
                carry a small warning icon.
              </p>
            </div>
          </div>
          <Badge tone={warningCount > 0 ? 'warn' : 'success'}>
            {warningCount > 0 ? `${warningCount} ${warningCount === 1 ? 'warning' : 'warnings'}` : 'All clear'}
          </Badge>
        </div>

        {warningCount === 0 ? (
          <div className="flex items-center gap-2 px-4 py-4 text-sm text-fg">
            <Database className="size-4 text-muted-fg" aria-hidden="true" />
            No data issues found in this workbook.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {groups.map((group) => (
              <section key={group.code} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-fg">{group.label}</h3>
                  <span className="font-mono tnum text-xs text-muted-fg">{group.items.length}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-fg">{group.blurb}</p>
                <ul className="mt-2 space-y-1.5">
                  {group.items.map((w, i) => (
                    <li
                      key={`${w.code}-${w.dish ?? ''}-${w.row ?? ''}-${i}`}
                      className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs"
                    >
                      <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warn-text" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-fg">{w.title}</div>
                        <div className="mt-0.5 leading-relaxed text-muted-fg">{w.detail}</div>
                      </div>
                      {w.date ? (
                        <Link
                          href={dayHref(w.date)}
                          className="shrink-0 font-medium text-primary-text hover:underline"
                        >
                          Open day
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
