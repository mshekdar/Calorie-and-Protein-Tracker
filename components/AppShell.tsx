'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarRange,
  Dumbbell,
  Flame,
  History,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  Sun,
  TrendingUp,
  TriangleAlert,
  UserRound,
  UtensilsCrossed,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { fmtDateTime, fmtTime } from '@/lib/format';
import { useSnapshot } from './SnapshotProvider';
import { btnPrimary, btnSecondary } from './ui';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: '/', label: 'Day View', shortLabel: 'Day', icon: LayoutDashboard },
  { href: '/history', label: 'History', shortLabel: 'History', icon: History },
  { href: '/day-cards', label: 'Day Cards', shortLabel: 'Cards', icon: LayoutGrid },
  { href: '/weekly', label: 'Weekly', shortLabel: 'Weekly', icon: CalendarRange },
  { href: '/workouts', label: 'Workouts', shortLabel: 'Workouts', icon: Dumbbell },
  { href: '/trends', label: 'Trends', shortLabel: 'Trends', icon: TrendingUp },
  { href: '/dishes', label: 'Dishes', shortLabel: 'Dishes', icon: UtensilsCrossed },
  { href: '/profile', label: 'Profile & Sync', shortLabel: 'Profile', icon: UserRound },
];

const THEME_KEY = 'cpt:theme';
type ThemePref = 'light' | 'dark' | 'system';

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-md" aria-label="Calorie & Protein Tracker — Day View">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
        <Flame className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold leading-tight text-fg">Calorie &amp; Protein</span>
        {!compact ? <span className="block text-[11px] leading-tight text-muted-fg">Tracker · read-only</span> : null}
      </span>
    </Link>
  );
}

function SyncPill() {
  const { snapshot, loading, refreshing, isCached } = useSnapshot();
  if (loading && !snapshot) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-fg" role="status">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Loading…
      </span>
    );
  }
  if (!snapshot) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-fg">
        <WifiOff className="size-3.5" aria-hidden="true" />
        Offline
      </span>
    );
  }
  const label = refreshing
    ? 'Syncing…'
    : isCached
      ? `Cached · ${fmtTime(snapshot.fetchedAt)}`
      : `Live · ${fmtTime(snapshot.fetchedAt)}`;
  const title = refreshing
    ? 'Refreshing from OneDrive…'
    : isCached
      ? `Showing cached data from ${fmtDateTime(snapshot.fetchedAt)}`
      : `Live data fetched ${fmtDateTime(snapshot.fetchedAt)}`;
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-fg sm:text-xs"
    >
      {refreshing ? (
        <Loader2 className="size-3 animate-spin text-muted-fg" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className={`inline-block size-2 rounded-full ${isCached ? 'bg-accent' : 'bg-primary'}`}
        />
      )}
      <span className="font-mono tnum">{label}</span>
    </span>
  );
}

function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>('system');
  const [resolved, setResolved] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') setPref(stored);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const next: 'light' | 'dark' = pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref;
      setResolved(next);
      document.documentElement.dataset.theme = next;
    };
    apply();
    if (pref !== 'system') return undefined;
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [pref]);

  const toggle = () => {
    const next: ThemePref = resolved === 'dark' ? 'light' : 'dark';
    setPref(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const label = `Switch to ${resolved === 'dark' ? 'light' : 'dark'} theme`;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-fg transition-colors hover:bg-muted"
    >
      {resolved === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
    </button>
  );
}

function RefreshButton({ withLabel = true }: { withLabel?: boolean }) {
  const { refresh, loading, refreshing } = useSnapshot();
  const disabled = (loading && !refreshing) || refreshing;
  return (
    <button
      type="button"
      onClick={refresh}
      disabled={disabled}
      aria-label="Refresh data from OneDrive"
      title="Fetch the live workbook from OneDrive again"
      className={btnSecondary}
    >
      <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
      {withLabel ? <span className="hidden sm:inline">{refreshing ? 'Refreshing…' : 'Refresh'}</span> : null}
    </button>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-sm text-muted-fg">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Fetching the live workbook from OneDrive…
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-lg border border-border bg-card" />
        <div className="h-28 animate-pulse rounded-lg border border-border bg-card" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg border border-border bg-card" />
        ))}
      </div>
      <div className="h-40 animate-pulse rounded-lg border border-border bg-card" />
    </div>
  );
}

function ErrorState() {
  const { error, refresh, refreshing } = useSnapshot();
  return (
    <div
      role="alert"
      className="mx-auto max-w-lg rounded-lg border border-border bg-card px-5 py-6 text-center"
    >
      <WifiOff className="mx-auto size-5 text-muted-fg" aria-hidden="true" />
      <h1 className="mt-2 text-base font-semibold text-fg">Couldn&apos;t load the workbook</h1>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-fg">
        {error ?? 'The server did not return a snapshot.'}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-fg">
        No cached copy is available in this browser yet. If the OneDrive share link changed, update{' '}
        <code className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[11px]">SHARE_URL</code>{' '}
        in the deployment settings.
      </p>
      <button type="button" onClick={refresh} disabled={refreshing} className={`${btnPrimary} mt-4`}>
        {refreshing ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden="true" />
        )}
        {refreshing ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}

function CachedBanner() {
  const { snapshot, isCached, error, refresh, refreshing } = useSnapshot();
  if (!snapshot || !isCached) return null;
  return (
    <div
      role="alert"
      className="mb-4 flex flex-col gap-2 rounded-lg border border-accent/50 bg-card px-3 py-2.5 text-[13px] sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn-text" aria-hidden="true" />
        <p className="leading-snug text-fg">
          <span className="font-medium">Cached from {fmtDateTime(snapshot.fetchedAt)}.</span>{' '}
          <span className="text-muted-fg">
            Couldn&apos;t refresh from OneDrive{error ? `: ${error}` : '.'}
          </span>
        </p>
      </div>
      <button type="button" onClick={refresh} disabled={refreshing} className={`${btnSecondary} shrink-0 self-start sm:self-auto`}>
        {refreshing ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden="true" />
        )}
        {refreshing ? 'Refreshing…' : 'Retry live'}
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const { snapshot, tracker, loading, error } = useSnapshot();
  // The Workouts mockup renders from sample data, so it should not wait for the workbook snapshot.
  const rendersWithoutSnapshot = isActive(pathname, '/workouts');

  return (
    <div className="flex min-h-dvh bg-bg text-fg">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="border-b border-border px-4 py-3.5">
          <Brand />
        </div>
        <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 py-3">
          <ul className="space-y-0.5">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                      active
                        ? 'bg-primary/10 font-medium text-primary-text'
                        : 'text-muted-fg hover:bg-muted hover:text-fg'
                    }`}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-border px-4 py-3 text-[11px] leading-relaxed text-muted-fg">
          <div className="flex items-center gap-1.5 font-medium text-fg">
            <Lock className="size-3 shrink-0" aria-hidden="true" />
            Read-only
          </div>
          <div>Live from OneDrive via the server. Nothing is written back.</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-bg">
          <div className="mx-auto flex h-12 w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6 xl:px-8">
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary-text">
                <Flame className="size-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-sm font-semibold">Calorie &amp; Protein</span>
            </div>
            <p className="hidden text-xs text-muted-fg lg:block">
              Read-only view of one OneDrive workbook · meals, macros, body measurements, workouts &amp; weekly
              challenge
            </p>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <SyncPill />
              <RefreshButton withLabel />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-5 lg:pb-8 xl:px-8">
          {rendersWithoutSnapshot ? (
            <>
              {snapshot && tracker ? <CachedBanner /> : null}
              {children}
            </>
          ) : snapshot && tracker ? (
            <>
              <CachedBanner />
              {children}
            </>
          ) : loading ? (
            <LoadingState />
          ) : (
            <ErrorState />
          )}
        </main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-8">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[10px] font-medium leading-none transition-colors ${
                    active ? 'text-primary-text' : 'text-muted-fg hover:text-fg'
                  }`}
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                  <span className="max-w-full truncate">{item.shortLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
