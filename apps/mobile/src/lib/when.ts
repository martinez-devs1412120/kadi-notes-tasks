// Roll-picker helpers for the single alarm date + time setter.

import { addDays, fmtDateShort, pad } from './datetime';

export interface RollItem {
  value: string;
  label: string;
}

export const HOUR_ITEMS: RollItem[] = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: pad(index + 1),
}));

export const MINUTE_ITEMS: RollItem[] = Array.from({ length: 60 }, (_, index) => ({
  value: pad(index),
  label: pad(index),
}));

export const PERIOD_ITEMS: RollItem[] = [
  { value: 'AM', label: 'AM' },
  { value: 'PM', label: 'PM' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Split "HH:MM" into the 12-hour roller values. */
export function splitTime(time: string): { hour: string; minute: string; period: 'AM' | 'PM' } {
  const [rawHour, rawMinute] = (time || '00:00').split(':').map(Number);
  const hour24 = Number.isFinite(rawHour) ? Math.max(0, Math.min(23, rawHour)) : 0;
  const minute = Number.isFinite(rawMinute) ? Math.max(0, Math.min(59, rawMinute)) : 0;
  return {
    hour: String(hour24 % 12 || 12),
    minute: pad(minute),
    period: hour24 >= 12 ? 'PM' : 'AM',
  };
}

/** Combine 12-hour roller values back into "HH:MM". */
export function joinTime(hour: string, minute: string, period: string): string {
  const raw = Math.trunc(Number(hour));
  const h12 = Number.isFinite(raw) ? ((raw % 12) + 12) % 12 : 0;
  const h24 = h12 + (period === 'PM' ? 12 : 0);
  const m = Number(minute);
  return `${pad(h24)}:${pad(Number.isFinite(m) ? Math.max(0, Math.min(59, m)) : 0)}`;
}

function rollLabel(date: string, today: string): string {
  if (date === today) return `Today · ${fmtDateShort(date)}`;
  if (date === addDays(today, 1)) return `Tomorrow · ${fmtDateShort(date)}`;
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return `${weekday} · ${fmtDateShort(date)}${sameYear ? '' : ` ${y}`}`;
}

/**
 * Build the date roller around today: includes an older anchor date when
 * editing a past alarm, and always reaches a year ahead.
 */
export function buildDateRoll(anchor: string, today: string): RollItem[] {
  const start = anchor && anchor < today ? anchor : today;
  const yearAhead = addDays(today, 365);
  const end = anchor && anchor > yearAhead ? anchor : yearAhead;
  const items: RollItem[] = [];
  let cursor = start;
  while (cursor <= end) {
    items.push({ value: cursor, label: rollLabel(cursor, today) });
    cursor = addDays(cursor, 1);
  }
  return items;
}
