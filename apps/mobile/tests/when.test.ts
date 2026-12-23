import { describe, expect, it } from 'vitest';

import { addDays } from '@/lib/datetime';
import {
  buildDateRoll,
  dialAngle,
  dialDragDirection,
  dialNeighbours,
  DIAL_RADIUS,
  DIAL_STEP_RADIANS,
  HOUR_ITEMS,
  joinTime,
  MINUTE_ITEMS,
  normalizeAngleDelta,
  shortDateLabel,
  splitTime,
  wrapIndex,
} from '@/lib/when';

describe('when roll helpers', () => {
  it('splits and joins 12-hour roller values', () => {
    expect(splitTime('00:05')).toEqual({ hour: '12', minute: '05', period: 'AM' });
    expect(splitTime('09:30')).toEqual({ hour: '9', minute: '30', period: 'AM' });
    expect(splitTime('12:00')).toEqual({ hour: '12', minute: '00', period: 'PM' });
    expect(splitTime('23:59')).toEqual({ hour: '11', minute: '59', period: 'PM' });

    expect(joinTime('12', '05', 'AM')).toBe('00:05');
    expect(joinTime('9', '30', 'AM')).toBe('09:30');
    expect(joinTime('12', '00', 'PM')).toBe('12:00');
    expect(joinTime('11', '59', 'PM')).toBe('23:59');
  });

  it('builds a date roll from today through a year ahead with quick labels', () => {
    const today = '2026-12-21';
    const items = buildDateRoll(today, today);
    expect(items[0]).toEqual({ value: '2026-12-21', label: 'Today · Dec 21' });
    expect(items[1]).toEqual({ value: '2026-12-22', label: 'Tomorrow · Dec 22' });
    expect(items[2].value).toBe('2026-12-23');
    expect(items[items.length - 1].value).toBe(addDays(today, 365));
  });

  it('keeps an older anchor date available when editing', () => {
    const today = '2026-12-21';
    const items = buildDateRoll('2025-01-02', today);
    expect(items[0].value).toBe('2025-01-02');
    expect(items[items.length - 1].value).toBe(addDays(today, 365));
  });

  it('labels ribbon dates as Today, Tomorrow or weekday · month day', () => {
    const today = '2026-12-23';
    expect(shortDateLabel(today, today)).toBe('Today');
    expect(shortDateLabel('2026-12-24', today)).toBe('Tomorrow');
    expect(shortDateLabel('2026-12-25', today)).toBe('Fri · Dec 25');
  });

  it('wraps dial indexes and angle deltas', () => {
    expect(wrapIndex(-1, 12)).toBe(11);
    expect(wrapIndex(12, 12)).toBe(0);
    expect(wrapIndex(60, 60)).toBe(0);
    expect(wrapIndex(61, 60)).toBe(1);

    expect(normalizeAngleDelta(Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
    expect(normalizeAngleDelta(-Math.PI * 1.5)).toBeCloseTo(Math.PI / 2);
    expect(normalizeAngleDelta(0.2)).toBeCloseTo(0.2);
  });

  it('keeps seven ring values around the selected hour and minute', () => {
    expect(DIAL_RADIUS * 2 + 1).toBe(7);
    expect(DIAL_STEP_RADIANS).toBeCloseTo((Math.PI * 2) / 7);

    const hours = dialNeighbours(HOUR_ITEMS, 8); // 09 selected
    expect(hours.map((item) => item.label)).toEqual(['06', '07', '08', '09', '10', '11', '12']);
    const minutes = dialNeighbours(MINUTE_ITEMS, 50); // 50 selected
    expect(minutes.map((item) => item.label)).toEqual(['47', '48', '49', '50', '51', '52', '53']);
  });

  it('places selected values at the inner edge of mirrored dials', () => {
    expect(dialAngle('left', 0)).toBe(0);
    expect(dialAngle('right', 0)).toBeCloseTo(Math.PI);
    // Values increase upward on both dials: the rings mirror each other.
    expect(dialAngle('left', 1)).toBeCloseTo(-DIAL_STEP_RADIANS);
    expect(dialAngle('right', 1)).toBeCloseTo(Math.PI + DIAL_STEP_RADIANS);
    expect(dialDragDirection('left')).toBe(-1);
    expect(dialDragDirection('right')).toBe(1);
  });
});
