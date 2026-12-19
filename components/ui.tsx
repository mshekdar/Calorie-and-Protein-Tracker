'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Info, TriangleAlert } from 'lucide-react';
import type { Tone } from '@/lib/status';
import type { DataWarning } from '@/lib/types';

// ---------- Surfaces ----------

export function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-lg border border-border bg-card ${className}`}>{children}</div>;
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-[13px] leading-snug text-muted-fg">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

// ---------- Status badges ----------

const TONE_BADGE: Record<Tone, string> = {
  success: 'border-primary/40 bg-card text-primary-text',
  warn: 'border-accent/50 bg-card text-warn-text',
  info: 'border-primary/30 bg-muted text-primary-text',
  muted: 'border-border bg-muted text-muted-fg',
  danger: 'border-destructive/40 bg-card text-destructive',
};

export function Badge({
  tone = 'muted',
  children,
  className = '',
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none ${TONE_BADGE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

// ---------- Progress bar ----------

export function ProgressBar({
  value,
  max,
  tone = 'primary',
  label,
}: {
  value: number;
  max: number | null;
  /** 'primary' | 'accent' | 'destructive' */
  tone?: 'primary' | 'accent' | 'destructive';
  label: string;
}) {
  const pct = max != null && max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const fill =
    tone === 'destructive' ? 'bg-destructive' : tone === 'accent' ? 'bg-accent' : 'bg-primary';
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max != null && max > 0 ? Math.round(max) : undefined}
      aria-valuenow={Math.round(value)}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <div className={`h-full rounded-full ${fill} transition-[width] duration-300`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ---------- Small pieces ----------

export function Dot({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${className}`} />;
}

export function MacroLegendDot({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block size-2.5 shrink-0 rounded-sm ${className}`} />;
}

/** Subtle inline warning marker used on affected Day View / Dishes rows. */
export function WarningMarker({ warnings, className = '' }: { warnings: DataWarning[]; className?: string }) {
  if (warnings.length === 0) return null;
  const title = warnings.map((w) => `${w.title} — ${w.detail}`).join('\n');
  return (
    <span
      title={title}
      role="img"
      aria-label={`Data warning: ${warnings.map((w) => w.title).join('; ')}`}
      className={`inline-flex shrink-0 items-center text-warn-text ${className}`}
    >
      <TriangleAlert className="size-3.5" aria-hidden="true" />
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
      {Icon ? <Icon className="size-5 text-muted-fg" aria-hidden="true" /> : <Info className="size-5 text-muted-fg" aria-hidden="true" />}
      <p className="text-sm font-medium text-fg">{title}</p>
      {children ? <div className="max-w-md text-[13px] leading-relaxed text-muted-fg">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

// ---------- Buttons (class helpers) ----------

export const btnBase =
  'inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55';

export const btnSecondary = `${btnBase} border-border bg-card text-fg hover:bg-muted`;

export const btnPrimary = `${btnBase} border-primary bg-primary text-on-primary hover:bg-primary/90`;

export const btnGhost = `${btnBase} border-transparent bg-transparent text-muted-fg hover:bg-muted hover:text-fg`;

export const inputBase =
  'h-9 rounded-md border border-border bg-card px-2.5 text-sm text-fg placeholder:text-muted-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg';

// ---------- Table class helpers (dense 8/10) ----------

export const tableClass = 'w-full border-collapse text-left text-[13px]';
export const theadClass = 'bg-muted/70 text-[11px] font-medium uppercase tracking-wider text-muted-fg';
export const thClass = 'whitespace-nowrap px-3 py-2 font-medium';
export const thNumClass = 'whitespace-nowrap px-3 py-2 text-right font-medium';
export const tdClass = 'px-3 py-2 align-middle';
export const tdNumClass = 'whitespace-nowrap px-3 py-2 text-right align-middle font-mono tnum';
