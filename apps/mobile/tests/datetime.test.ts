import { describe, expect, it } from 'vitest';

import {
  addDays,
  dateToISO,
  fmtDate,
  fmtTime12,
  isDateStr,
  isTimeStr,
  relativeDay,
  todayStr,
} from '@/lib/datetime';

describe('datetime', () => {
  it('formats a local date string without UTC drift', () => {
    expect(todayStr(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
    expect(todayStr(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });

  it('rejects impossible dates and times', () => {
    expect(dateToISO('2026-02-30', '09:00')).toBeNull();
    expect(dateToISO('2026-13-01', '09:00')).toBeNull();
    expect(dateToISO('2026-01-01', '24:00')).toBeNull();
    expect(dateToISO('', '09:00')).toBeNull();
    expect(dateToISO('2026-01-01', '09:00')?.getHours()).toBe(9);
  });

  it('validates date and time strings', () => {
    expect(isDateStr('2024-02-29')).toBe(true);
    expect(isDateStr('2026-02-29')).toBe(false);
    expect(isDateStr('2026-2-01')).toBe(false);
    expect(isTimeStr('00:00')).toBe(true);
    expect(isTimeStr('23:59')).toBe(true);
    expect(isTimeStr('24:00')).toBe(false);
    expect(isTimeStr('9:00')).toBe(false);
  });

  it('formats dates and times for the UI', () => {
    expect(fmtDate('2026-12-03')).toBe('Thu, Dec 3, 2026');
    expect(fmtTime12('00:05')).toBe('12:05 AM');
    expect(fmtTime12('12:00')).toBe('12:00 PM');
    expect(fmtTime12('13:07')).toBe('1:07 PM');
  });

  it('describes relative days', () => {
    expect(relativeDay('2026-12-03', '2026-12-03')).toBe('Today');
    expect(relativeDay('2026-12-04', '2026-12-03')).toBe('Tomorrow');
    expect(relativeDay('2026-12-02', '2026-12-03')).toBe('Yesterday');
    expect(relativeDay('2026-12-09', '2026-12-03')).toBe('Wed, Dec 9, 2026');
  });
});
