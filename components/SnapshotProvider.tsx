'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { todayISO } from '@/lib/date';
import { buildTracker, type Tracker } from '@/lib/derive';
import type { Snapshot } from '@/lib/types';

export const CACHE_KEY = 'cpt:snapshot:v1';
export const FOCUS_REVALIDATE_MS = 5 * 60 * 1000;

interface SnapshotContextValue {
  snapshot: Snapshot | null;
  tracker: Tracker | null;
  today: string;
  /** True during the very first live fetch (no data to show yet). */
  loading: boolean;
  /** True while any fetch is in flight after data has been shown. */
  refreshing: boolean;
  /** True when the displayed Snapshot is the last good one because a live fetch failed. */
  isCached: boolean;
  error: string | null;
  refresh: () => void;
}

const SnapshotContext = createContext<SnapshotContextValue | null>(null);

export function useSnapshot(): SnapshotContextValue {
  const ctx = useContext(SnapshotContext);
  if (!ctx) throw new Error('useSnapshot must be used inside SnapshotProvider');
  return ctx;
}

/** For screens, which are only rendered once a Snapshot and Tracker exist. */
export function useTrackerData(): { snapshot: Snapshot; tracker: Tracker; today: string } {
  const { snapshot, tracker, today } = useSnapshot();
  if (!snapshot || !tracker) throw new Error('Tracker data is not loaded yet');
  return { snapshot, tracker, today };
}

function isSnapshot(v: unknown): v is Snapshot {
  if (!v || typeof v !== 'object') return false;
  const s = v as Partial<Snapshot>;
  return (
    typeof s.fetchedAt === 'string' &&
    !!s.goals &&
    typeof s.goals === 'object' &&
    Array.isArray(s.dishes) &&
    Array.isArray(s.logEntries) &&
    Array.isArray(s.bodyMetrics) &&
    Array.isArray(s.warnings) &&
    !!s.profile &&
    typeof s.profile === 'object' &&
    !!s.source &&
    typeof s.source === 'object'
  );
}

function readCache(): Snapshot | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(snapshot: Snapshot): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage might be full or disabled; live data still renders.
  }
}

function friendlyError(err: unknown): string {
  if (err instanceof TypeError) return 'Could not reach the server. Check your connection and try again.';
  if (err instanceof Error && err.message) return err.message;
  return 'Could not refresh the workbook.';
}

export function SnapshotProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [today, setToday] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isCached, setIsCached] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const snapshotRef = useRef<Snapshot | null>(null);
  const inFlight = useRef(false);
  const lastLiveFetchAt = useRef(0);

  const fetchSnapshot = useCallback(async (mode: 'initial' | 'manual' | 'focus') => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (mode === 'initial') setLoading(true);
    setRefreshing(true);
    setError(null);

    try {
      const res = await fetch('/api/snapshot', {
        cache: 'no-store',
        headers: { accept: 'application/json' },
      });
      let body: unknown = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      if (!res.ok) {
        const msg =
          body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string'
            ? (body as { error: string }).error
            : `Sync request failed (HTTP ${res.status}).`;
        throw new Error(msg);
      }
      const candidate = body && typeof body === 'object' ? (body as { snapshot?: unknown }).snapshot : null;
      if (!isSnapshot(candidate)) {
        throw new Error('The server returned an unexpected response.');
      }
      snapshotRef.current = candidate;
      setSnapshot(candidate);
      setIsCached(false);
      setError(null);
      lastLiveFetchAt.current = Date.now();
      writeCache(candidate);
    } catch (err) {
      // Never mix live and cached data: fall back to the latest good Snapshot, labelled as cached.
      const fallback = snapshotRef.current ?? readCache();
      if (fallback) {
        snapshotRef.current = fallback;
        setSnapshot(fallback);
        setIsCached(true);
        setError(friendlyError(err));
      } else {
        setSnapshot(null);
        setIsCached(false);
        setError(friendlyError(err));
      }
    } finally {
      inFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Live fetch on every load (the share link stays server-side).
  useEffect(() => {
    setToday(todayISO());
    void fetchSnapshot('initial');
  }, [fetchSnapshot]);

  // Revalidate on tab focus / visibility return when data is older than 5 minutes. No polling.
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return;
      setToday(todayISO());
      if (Date.now() - lastLiveFetchAt.current >= FOCUS_REVALIDATE_MS) {
        void fetchSnapshot('focus');
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [fetchSnapshot]);

  const refresh = useCallback(() => {
    setToday(todayISO());
    void fetchSnapshot('manual');
  }, [fetchSnapshot]);

  const tracker = useMemo(
    () => (snapshot && today ? buildTracker(snapshot, today) : null),
    [snapshot, today],
  );

  const value = useMemo<SnapshotContextValue>(
    () => ({ snapshot, tracker, today, loading, refreshing, isCached, error, refresh }),
    [snapshot, tracker, today, loading, refreshing, isCached, error, refresh],
  );

  return <SnapshotContext.Provider value={value}>{children}</SnapshotContext.Provider>;
}
