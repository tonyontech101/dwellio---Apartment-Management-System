const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function formatPHP(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toLocaleString('en-PH');
  return rounded < 0 ? `-₱${abs}` : `₱${abs}`;
}

export function formatPHPCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs === 0) return '₱0';
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${sign}₱${val}M`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}₱${val}k`;
  }
  return `${sign}₱${Math.round(abs)}`;
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0.0%';
  return `${value.toFixed(1)}%`;
}

export function formatMonthLabel(yyyyMm: string): string {
  const [year, monthStr] = yyyyMm.split('-');
  const idx = Number(monthStr) - 1;
  if (!year || idx < 0 || idx > 11) return yyyyMm;
  return `${MONTH_SHORT[idx]} ${year}`;
}

export function formatMonthShort(yyyyMm: string): string {
  const [, monthStr] = yyyyMm.split('-');
  const idx = Number(monthStr) - 1;
  if (idx < 0 || idx > 11) return yyyyMm;
  return MONTH_SHORT[idx];
}

export function formatShortDate(isoDateOrTimestamp: string): string {
  const datePart = isoDateOrTimestamp.slice(0, 10);
  const [year, monthStr, dayStr] = datePart.split('-');
  const idx = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (!year || idx < 0 || idx > 11 || Number.isNaN(day)) return isoDateOrTimestamp;
  return `${MONTH_SHORT[idx]} ${day}`;
}

export function formatFullDate(isoDateOrTimestamp: string): string {
  const datePart = isoDateOrTimestamp.slice(0, 10);
  const [year, monthStr, dayStr] = datePart.split('-');
  const idx = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (!year || idx < 0 || idx > 11 || Number.isNaN(day)) return isoDateOrTimestamp;
  return `${MONTH_SHORT[idx]} ${day}, ${year}`;
}

export function formatTimeStamp(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return 'Just now';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function daysBetween(fromDate: string, toDate: string): number {
  const a = Date.parse(`${fromDate.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${toDate.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function formatDueCountdown(dueDate: string, referenceDate: string): string {
  const diff = daysBetween(referenceDate, dueDate);
  if (diff === 0) return 'Due today';
  if (diff > 0) return `Due in ${diff}d`;
  return `${Math.abs(diff)}d overdue`;
}

export function formatRelativeAge(isoTimestamp: string, referenceDate: string): string {
  const diff = daysBetween(isoTimestamp.slice(0, 10), referenceDate);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return `${diff}d ago`;
}
