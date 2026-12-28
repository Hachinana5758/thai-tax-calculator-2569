/**
 * Sanitize any numeric input into a finite non-negative number.
 */
export function safeNonNegative(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return num;
}

/**
 * Sanitize integer count inputs (e.g., children, parents, disabled care).
 */
export function safeNonNegativeInt(value: unknown, max?: number): number {
  const num = Math.floor(safeNonNegative(value));
  if (typeof max === 'number' && num > max) {
    return max;
  }
  return num;
}

/**
 * Clamp a number between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Parse a user-entered string (with commas, spaces, or currency symbol) safely.
 */
export function parseNumberInput(raw: string): number {
  const cleaned = raw.replace(/[฿,\s]/g, '');
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return safeNonNegative(parsed);
}

const thbWholeFormatter = new Intl.NumberFormat('th-TH', {
  maximumFractionDigits: 0,
});

const thbDecimalFormatter = new Intl.NumberFormat('th-TH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format THB currency with ฿ symbol (rounded to whole baht by default for display).
 */
export function formatThb(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const formatted = decimals > 0 ? thbDecimalFormatter.format(abs) : thbWholeFormatter.format(Math.round(abs));
  return `${safe < 0 ? '-' : ''}฿${formatted}`;
}

/**
 * Format THB currency showing 2 decimals when value has non-zero satang, or whole baht otherwise.
 */
export function formatThbSmart(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const hasFraction = Math.abs(safe - Math.round(safe)) >= 0.005;
  return formatThb(safe, hasFraction ? 2 : 0);
}

/**
 * Format numeric amount with Thai comma separators (no currency symbol).
 */
export function formatNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return decimals > 0 ? thbDecimalFormatter.format(safe) : thbWholeFormatter.format(Math.round(safe));
}

/**
 * Format percentage from a ratio (e.g. 0.153 -> "15.3%").
 */
export function formatPercent(ratio: number, decimals = 1): string {
  const safe = Number.isFinite(ratio) ? ratio : 0;
  return `${(safe * 100).toFixed(decimals)}%`;
}

/**
 * Format whole integer percentage from a ratio (e.g. 0.15 -> "15%").
 */
export function formatRate(ratio: number): string {
  const safe = Number.isFinite(ratio) ? ratio : 0;
  return `${Math.round(safe * 100)}%`;
}

/**
 * Compact THB formatter for chart axes (e.g., 1,200,000 -> "1.2M", 150,000 -> "150k").
 */
export function formatCompactThb(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(abs % 1_000 === 0 ? 0 : 0)}k`;
  }
  return `${sign}${Math.round(abs)}`;
}
