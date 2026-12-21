import { describe, expect, it } from 'vitest';

import { addDays } from '@/lib/datetime';
import { buildDateRoll, joinTime, splitTime } from '@/lib/when';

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
});
