'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { fmtBody, fmt1, fmtInt } from '@/lib/format';
import type { Dish } from '@/lib/types';
import { useTrackerData } from '@/components/SnapshotProvider';
import {
  EmptyState,
  PageHeader,
  Panel,
  WarningMarker,
  btnSecondary,
  inputBase,
  tableClass,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass,
  theadClass,
} from '@/components/ui';

type SortKey = 'name' | 'category' | 'kcal' | 'protein' | 'density' | 'logged';
type SortDir = 'asc' | 'desc';

function sortValue(dish: Dish, key: SortKey, logCounts: Map<string, number>): string | number | null {
  switch (key) {
    case 'name':
      return dish.name.toLowerCase();
    case 'category':
      return dish.category.toLowerCase();
    case 'kcal':
      return dish.kcal;
    case 'protein':
      return dish.protein;
    case 'density':
      return dish.proteinPer100Kcal;
    case 'logged':
      return logCounts.get(dish.name) ?? 0;
  }
}

function defaultDir(key: SortKey): SortDir {
  return key === 'name' || key === 'category' ? 'asc' : 'desc';
}

export function DishesView() {
  const { snapshot, tracker } = useTrackerData();
  const dishes = snapshot.dishes;

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const categories = useMemo(() => {
    const order: string[] = [];
    const seen = new Set<string>();
    for (const d of dishes) {
      if (!seen.has(d.category)) {
        seen.add(d.category);
        order.push(d.category);
      }
    }
    return order;
  }, [dishes]);

  const categoryCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of dishes) m.set(d.category, (m.get(d.category) ?? 0) + 1);
    return m;
  }, [dishes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = dishes.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.serving.toLowerCase().includes(q)
      );
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return list.slice().sort((a, b) => {
      const va = sortValue(a, sortKey, tracker.dishLogCounts);
      const vb = sortValue(b, sortKey, tracker.dishLogCounts);
      if (va == null && vb == null) return a.name.localeCompare(b.name);
      if (va == null) return 1;
      if (vb == null) return -1;
      const cmp = typeof va === 'string' && typeof vb === 'string' ? va.localeCompare(vb) : Number(va) - Number(vb);
      if (cmp !== 0) return cmp * dir;
      return a.name.localeCompare(b.name);
    });
  }, [dishes, query, category, sortKey, sortDir, tracker.dishLogCounts]);

  const onSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(defaultDir(key));
    }
  };

  const filtersActive = query.trim() !== '' || category !== 'All';
  const clearFilters = () => {
    setQuery('');
    setCategory('All');
  };

  const SortTh = ({
    label,
    k,
    align = 'left',
  }: {
    label: string;
    k: SortKey;
    align?: 'left' | 'right';
  }) => {
    const active = sortKey === k;
    return (
      <th
        scope="col"
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={`${align === 'right' ? thNumClass : thClass} p-0`}
      >
        <button
          type="button"
          onClick={() => onSort(k)}
          className={`flex w-full items-start gap-1 px-0 py-2 text-[11px] font-medium uppercase leading-tight tracking-wider transition-colors hover:text-fg ${
            align === 'right' ? 'justify-end text-right' : 'text-left'
          } ${active ? 'text-fg' : 'text-muted-fg'}`}
          title={`Sort by ${label}`}
          aria-label={`Sort by ${label}`}
        >
          {label}
          {active ? (
            sortDir === 'asc' ? (
              <ArrowUp className="size-3 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown className="size-3 shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="size-3 shrink-0 opacity-40" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div>
      <PageHeader
        title="Dishes"
        subtitle={`Dish Catalog · ${dishes.length} dishes in ${categories.length} categories · categories and serving labels are shown exactly as in the workbook`}
      />

      <Panel className="mb-3 p-3">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-fg"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dish, category or serving…"
                aria-label="Search dishes"
                className={`${inputBase} w-full pl-8`}
              />
            </div>
            <p className="text-xs text-muted-fg" role="status" aria-live="polite">
              Showing <span className="font-mono tnum text-fg">{filtered.length}</span> of{' '}
              <span className="font-mono tnum text-fg">{dishes.length}</span> dishes
              {filtersActive ? (
                <button type="button" onClick={clearFilters} className="ml-2 font-medium text-primary-text hover:underline">
                  Clear filters
                </button>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
            <button
              type="button"
              aria-pressed={category === 'All'}
              onClick={() => setCategory('All')}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                category === 'All'
                  ? 'border-primary bg-primary/10 text-primary-text'
                  : 'border-border bg-card text-muted-fg hover:bg-muted hover:text-fg'
              }`}
            >
              All
              <span className="font-mono tnum text-[11px] opacity-70">{dishes.length}</span>
            </button>
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(cat)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary/10 text-primary-text'
                      : 'border-border bg-card text-muted-fg hover:bg-muted hover:text-fg'
                  }`}
                >
                  {cat}
                  <span className="font-mono tnum text-[11px] opacity-70">{categoryCounts.get(cat) ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Panel>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dishes match these filters"
          action={
            <button type="button" onClick={clearFilters} className={btnSecondary}>
              Clear filters
            </button>
          }
        >
          Try a different search term or choose another category. Categories are not regrouped by the app.
        </EmptyState>
      ) : (
        <Panel className="overflow-hidden">
          <p className="border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-fg sm:hidden">
            Swipe the table sideways to see every column →
          </p>
          <div className="overflow-x-auto">
            <table className={`${tableClass} table-fixed min-w-[1040px] [&_td]:px-2 [&_th]:whitespace-normal [&_th]:px-2`}>
              <colgroup>
                <col />
                <col className="w-[126px]" />
                <col className="w-[232px]" />
                <col className="w-[80px]" />
                <col className="w-[68px]" />
                <col className="w-[60px]" />
                <col className="w-[60px]" />
                <col className="w-[54px]" />
                <col className="w-[104px]" />
                <col className="w-[60px]" />
              </colgroup>
              <thead className={theadClass}>
                <tr>
                  <SortTh label="Dish" k="name" />
                  <SortTh label="Category" k="category" />
                  <th scope="col" className={thClass}>
                    Serving
                  </th>
                  <SortTh label="Calories (kcal)" k="kcal" align="right" />
                  <SortTh label="Protein (g)" k="protein" align="right" />
                  <th scope="col" className={thNumClass}>
                    Fibre (g)
                  </th>
                  <th scope="col" className={thNumClass}>
                    Carbs (g)
                  </th>
                  <th scope="col" className={thNumClass}>
                    Fat (g)
                  </th>
                  <SortTh label="Protein / 100 kcal" k="density" align="right" />
                  <SortTh label="Logged" k="logged" align="right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((d) => {
                  const logged = tracker.dishLogCounts.get(d.name) ?? 0;
                  const warns = tracker.dishWarnings.get(d.name) ?? [];
                  return (
                    <tr key={d.name} className="transition-colors hover:bg-muted/50">
                      <td className={`${tdClass} font-medium text-fg`}>
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {d.name}
                          <WarningMarker warnings={warns} />
                        </span>
                      </td>
                      <td className={`${tdClass} text-muted-fg`}>{d.category}</td>
                      <td className={`${tdClass} text-[12px] leading-snug text-muted-fg`} title={d.serving}>
                        {d.serving || '—'}
                        {d.grams != null ? (
                          <span className="whitespace-nowrap font-mono tnum"> · {fmtBody(d.grams)} g</span>
                        ) : null}
                      </td>
                      <td className={tdNumClass}>{d.kcal != null ? fmtInt(d.kcal) : <span className="text-muted-fg">—</span>}</td>
                      <td className={tdNumClass}>
                        {d.protein != null ? fmt1(d.protein) : <span className="text-muted-fg">—</span>}
                      </td>
                      <td className={`${tdNumClass} text-muted-fg`}>
                        {d.fibre != null ? fmt1(d.fibre) : '—'}
                      </td>
                      <td className={`${tdNumClass} text-muted-fg`}>
                        {d.carbs != null ? fmt1(d.carbs) : '—'}
                      </td>
                      <td className={`${tdNumClass} text-muted-fg`}>{d.fat != null ? fmt1(d.fat) : '—'}</td>
                      <td className={`${tdNumClass} font-medium`}>
                        {d.proteinPer100Kcal != null ? fmt1(d.proteinPer100Kcal) : <span className="font-normal text-muted-fg">—</span>}
                      </td>
                      <td className={`${tdNumClass} ${logged === 0 ? 'text-muted-fg' : ''}`}>{logged}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-3 py-2 text-[11px] leading-relaxed text-muted-fg">
            <span className="font-medium text-fg">Protein density</span> is grams of protein per 100 kcal (protein ÷
            calories × 100), shown only when calories are above zero.{' '}
            <span className="font-medium text-fg">Logged</span> counts log entries across {tracker.loggedDays.length}{' '}
            {tracker.loggedDays.length === 1 ? 'logged day' : 'logged days'}; a ⚠ marks dishes whose stated calories
            disagree with 4P + 4C + 9F by more than 15%.
          </p>
        </Panel>
      )}
    </div>
  );
}
