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

/** Seven positions ring each dial: the selected value plus three neighbours either side. */
export const DIAL_RADIUS = 3;
export const DIAL_STEP_RADIANS = (Math.PI * 2) / (DIAL_RADIUS * 2 + 1);

/** Wrap any integer index into 0..count-1. */
export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/** Wrap an angle delta in radians to (-PI, PI] for shortest rotation. */
export function normalizeAngleDelta(delta: number): number {
  let next = delta;
  while (next > Math.PI) next -= Math.PI * 2;
  while (next < -Math.PI) next += Math.PI * 2;
  return next;
}

/**
 * Angle (radians, 3 o'clock = 0, clockwise positive) for a value `offset`
 * around a dial. The selected value (offset 0) sits at the inner edge of each
 * ring: 3 o'clock on the left hour dial and 9 o'clock on the right minute dial.
 * Values increase upward on both dials so the two rings mirror each other.
 */
export function dialAngle(side: 'left' | 'right', offset: number, step = DIAL_STEP_RADIANS): number {
  if (side === 'left') return 0 - offset * step;
  return Math.PI + offset * step;
}

/** Rotation direction for drag gestures: left dial counter-clockwise, right clockwise. */
export function dialDragDirection(side: 'left' | 'right'): -1 | 1 {
  return side === 'left' ? -1 : 1;
}

/** Values currently visible around the selected item, nearest first. */
export function dialNeighbours(items: RollItem[], index: number, radius = DIAL_RADIUS): RollItem[] {
  if (items.length === 0) return [];
  const out: RollItem[] = [];
  for (let offset = -radius; offset <= radius; offset++) {
    out.push(items[wrapIndex(index + offset, items.length)]);
  }
  return out;
}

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

/** Short label for the horizontal date ribbon: Today, Tomorrow or Thu · Dec 25. */
export function shortDateLabel(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${weekday} · ${fmtDateShort(date)}`;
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
