import { parseISODate } from './date';

const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function isNum(n: number | null | undefined): n is number {
  return n != null && Number.isFinite(n);
}

/** Whole number with thousands separators (calories, whole grams, counts). */
export function fmtInt(n: number | null | undefined): string {
  return isNum(n) ? nf0.format(Math.round(n)) : '—';
}

export function fmtKcal(n: number | null | undefined): string {
  return fmtInt(n);
}

/** Plain 1-decimal number (no unit). */
export function fmt1(n: number | null | undefined): string {
  return isNum(n) ? nf1.format(n) : '—';
}

/** Grams to 1 decimal, with unit: "73.8 g". */
export function fmtG(n: number | null | undefined): string {
  return isNum(n) ? `${nf1.format(n)} g` : '—';
}

/** Grams plain 1 decimal without unit. */
export function fmtGrams(n: number | null | undefined): string {
  return isNum(n) ? nf1.format(n) : '—';
}

/** Portions with trailing zeros trimmed: 0.5, 1, 3.5. */
export function fmtPortion(n: number | null | undefined): string {
  if (!isNum(n)) return '—';
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

/** Body measurements: up to 1 decimal, ".0" trimmed (74 kg, 73.6 kg). */
export function fmtBody(n: number | null | undefined): string {
  if (!isNum(n)) return '—';
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function fmtKg(n: number | null | undefined): string {
  return isNum(n) ? `${fmtBody(n)} kg` : '—';
}

export function fmtCm(n: number | null | undefined): string {
  return isNum(n) ? `${fmtBody(n)} cm` : '—';
}

/** File size: 210566 -> "206 KB". */
export function fmtBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fmtPercent(pct: number | null | undefined, digits = 0): string {
  if (!isNum(pct)) return '—';
  return `${pct.toFixed(digits)}%`;
}

// ---- Dates: all calendar dates are formatted from local-noon Dates so the day never shifts. ----

const longDateFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const mediumDateFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dayMonthFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });

/** "Wednesday, 16 December 2026" */
export function fmtLongDate(iso: string): string {
  return longDateFmt.format(parseISODate(iso));
}

/** "Wed, 16 Dec 2026" */
export function fmtMediumDate(iso: string): string {
  return mediumDateFmt.format(parseISODate(iso));
}

const shortDateFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** "Thu 17 Dec" */
export function fmtShortDate(iso: string): string {
  return shortDateFmt.format(parseISODate(iso));
}

/** "16 Dec" */
export function fmtDayMonth(iso: string): string {
  return dayMonthFmt.format(parseISODate(iso));
}

/** "Wednesday" */
export function fmtWeekday(iso: string): string {
  return weekdayFmt.format(parseISODate(iso));
}

const dayOnlyFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric' });
const dayMonthYearFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayMonthNoYearFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** "14–20 Dec 2026", "28 Dec – 3 Jan 2027", "29 Dec 2026 – 4 Jan 2027" */
export function fmtWeekRange(startIso: string, endIso: string): string {
  const s = parseISODate(startIso);
  const e = parseISODate(endIso);
  if (s.getFullYear() === e.getFullYear()) {
    if (s.getMonth() === e.getMonth()) {
      return `${dayOnlyFmt.format(s)}–${dayMonthYearFmt.format(e)}`;
    }
    return `${dayMonthNoYearFmt.format(s)} – ${dayMonthYearFmt.format(e)}`;
  }
  return `${dayMonthYearFmt.format(s)} – ${dayMonthYearFmt.format(e)}`;
}

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Sync time in the viewer's local timezone: "12:01". Accepts an ISO instant or ms timestamp. */
export function fmtTime(at: string | number): string {
  const d = typeof at === 'number' ? new Date(at) : new Date(at);
  if (Number.isNaN(d.getTime())) return '—';
  return timeFmt.format(d);
}

/** "19 Dec 2026, 12:01" in the viewer's local timezone. */
export function fmtDateTime(at: string | number): string {
  const d = typeof at === 'number' ? new Date(at) : new Date(at);
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

/** "−548 kcal/day" style energy balance. */
export function fmtEnergyBalance(n: number | null | undefined): string {
  if (!isNum(n)) return '—';
  const rounded = Math.round(n);
  if (rounded === 0) return '0 kcal/day';
  return `${rounded < 0 ? '−' : '+'}${fmtInt(Math.abs(rounded))} kcal/day`;
}

/** "327.5" -> "328 kcal left" / "123 kcal over". Difference of raw values, rounded only for display. */
export function fmtRemaining(goal: number | null | undefined, total: number): string {
  if (!isNum(goal)) return 'No goal set';
  const delta = goal - total;
  const rounded = Math.round(Math.abs(delta));
  if (delta >= 0) return `${fmtInt(rounded)} kcal left`;
  return `${fmtInt(rounded)} kcal over`;
}

export function fmtProteinRemaining(goal: number | null | undefined, total: number): string {
  if (!isNum(goal)) return 'No goal set';
  const delta = goal - total;
  if (delta > 0) return `${fmt1(delta)} g to go`;
  if (delta === 0) return 'Goal reached';
  return `${fmt1(Math.abs(delta))} g above goal`;
}
