import { displaySettings } from '../../core/state/display-settings';
import { DEFAULT_MONTH } from '../../core/constants/period';



const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad2 = (n: number) => String(n).padStart(2, '0');
const parts = (iso: string) => iso.split('-').map(Number);

/** '2026-06' -> 'June 2026' */
export function formatMonth(ym: string): string {
  const [y, m] = parts(ym);
  return `${MONTHS[m - 1]} ${y}`;
}

/** '2026-06' -> 'Jun' */
export function shortMonth(ym: string): string {
  return MONTHS[parts(ym)[1] - 1].slice(0, 3);
}

/** '2026-01' -> '2025-12' */
export function previousMonth(ym: string): string {
  let [y, m] = parts(ym);
  m -= 1;
  if (m === 0) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

/** '2026-06-08' -> 'Jun 08, 2026' (no Date object, so no timezone surprises) */
/** '2026-06-08' -> 'Jun 08, 2026' (or the format chosen in Settings). No Date object, so no timezone surprises. */
export function formatDay(iso: string): string {
  const [y, m, d] = parts(iso);
  switch (displaySettings().dateFormat) {
    case 'DD/MM/YYYY': return `${pad2(d)}/${pad2(m)}/${y}`;
    case 'MM/DD/YYYY': return `${pad2(m)}/${pad2(d)}/${y}`;
    case 'YYYY-MM-DD': return `${y}-${pad2(m)}-${pad2(d)}`;
    default: return `${MONTHS[m - 1].slice(0, 3)} ${pad2(d)}, ${y}`;
  }
}

/** '2026-06-08' -> 'Jun 08' (the same format as formatDay, without the year). */
export function formatShortDay(iso: string): string {
  const [, m, d] = parts(iso);
  switch (displaySettings().dateFormat) {
    case 'DD/MM/YYYY': return `${pad2(d)}/${pad2(m)}`;
    case 'MM/DD/YYYY': return `${pad2(m)}/${pad2(d)}`;
    case 'YYYY-MM-DD': return `${pad2(m)}-${pad2(d)}`;
    default: return `${MONTHS[m - 1].slice(0, 3)} ${pad2(d)}`;
  }
}

export function percentChange(current: number, previous: number): number {
  return previous === 0 ? 0 : ((current - previous) * 100) / previous;
}

/** 6.25 -> '+6.3%', -11.25 -> '−11.3%' */
export function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}


/** '2026-06' -> 'June' */
export function monthName(ym: string): string {
  return MONTHS[parts(ym)[1] - 1];
}

export function daysInMonth(ym: string): number {
  const [y, m] = parts(ym);
  return new Date(y, m, 0).getDate();
}

/** 1 -> '1st', 22 -> '22nd' */
export function ordinal(n: number): string {
  const suffix = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
}

/** '2026-06-01' -> '2026-07-01' (clamps to the end of shorter months) */
export function addOneMonth(iso: string): string {
  let [y, m, d] = parts(iso);
  m += 1;
  if (m === 13) { m = 1; y += 1; }
  d = Math.min(d, new Date(y, m, 0).getDate());
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** '2026-07-01' -> 'July 1, 2026' */
export function formatLongDay(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** Today's date as 'YYYY-MM-DD' in the user's local time. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** '2026-06-04' -> a Date at local midnight (what PrimeNG's DatePicker works with). */
export function isoToDate(iso: string): Date {
  const [y, m, d] = parts(iso);
  return new Date(y, m - 1, d);
}

export function dateToIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** The DatePicker format string that matches the date format chosen in Settings. */
export function datePickerFormat(): string {
  switch (displaySettings().dateFormat) {
    case 'DD/MM/YYYY': return 'dd/mm/yy';
    case 'MM/DD/YYYY': return 'mm/dd/yy';
    case 'YYYY-MM-DD': return 'yy-mm-dd';
    default: return 'M dd, yy';
  }
}

/**
 * Default date for a new entry. The mock data lives in DEFAULT_MONTH (June 2026), so today's day is
 * placed inside that month; otherwise a new entry would not show up in the dashboard totals.
 * Remove this once the app uses the real current month.
 */
export function defaultEntryDate(): string {
  const today = todayIso();
  if (today.startsWith(DEFAULT_MONTH)) return today;
  const day = Math.min(Number(today.slice(8)), daysInMonth(DEFAULT_MONTH));
  return `${DEFAULT_MONTH}-${pad2(day)}`;
}
