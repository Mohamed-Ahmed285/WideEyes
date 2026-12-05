const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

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
export function formatDay(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${MONTHS[m - 1].slice(0, 3)} ${String(d).padStart(2, '0')}, ${y}`;
}

export function percentChange(current: number, previous: number): number {
  return previous === 0 ? 0 : ((current - previous) * 100) / previous;
}

/** 6.25 -> '+6.3%', -11.25 -> '−11.3%' */
export function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}