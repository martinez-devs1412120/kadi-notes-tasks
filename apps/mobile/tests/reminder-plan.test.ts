import { describe, expect, it } from 'vitest';

import {
  planReminders,
  pruneSnoozes,
  reminderTitle,
  snoozeKey,
} from '@/lib/reminder-plan';
import type { Task } from '@/lib/types';

const make = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Stretch',
  desc: '',
  date: '2026-12-03',
  time: '10:00',
  priority: 'medium',
  remindBefore: 10,
  repeat: 'none',
  color: 'violet',
  createdAt: '2026-12-01T00:00:00.000Z',
  done: false,
  doneAt: null,
  completions: {},
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
  ...over,
});

const now = new Date(2026, 11, 3, 8, 0);
const at = (hours: number, minutes = 0) => new Date(2026, 11, 3, hours, minutes).getTime();

describe('planReminders', () => {
  it('schedules lead-time and due reminders for a one-time task', () => {
    const plan = planReminders([make()], { now });
    expect(plan).toHaveLength(2);
    expect(plan[0]).toMatchObject({ stage: 'upcoming', fireAt: at(9, 50), snoozed: false });
    expect(plan[1]).toMatchObject({ stage: 'due', fireAt: at(10, 0), snoozed: false });
  });

  it('skips the lead reminder when the task reminds at the exact time', () => {
    const plan = planReminders([make({ remindBefore: 0 })], { now });
    expect(plan.map((item) => item.stage)).toEqual(['due']);
  });

  it('skips past, done and deleted tasks', () => {
    expect(planReminders([make()], { now: new Date(2026, 11, 3, 11, 0) })).toHaveLength(0);
    expect(planReminders([make({ done: true })], { now })).toHaveLength(0);
    expect(planReminders([make({ deletedAt: '2026-12-02T00:00:00.000Z' })], { now })).toHaveLength(0);
  });

  it('expands daily tasks over the horizon, never before their start', () => {
    const plan = planReminders([make({ repeat: 'daily', date: '2026-12-04', remindBefore: 0 })], {
      now,
      horizonDays: 2,
    });
    expect(plan).toHaveLength(2);
    expect(plan.map((item) => item.date)).toEqual(['2026-12-04', '2026-12-05']);
    expect(plan.every((item) => item.fireAt > now.getTime())).toBe(true);
  });

  it('respects the cap without splitting a reminder group', () => {
    const tasks = [
      make({ id: 'a' }),
      make({ id: 'b', time: '11:00' }),
      make({ id: 'c', time: '12:00' }),
    ];
    expect(planReminders(tasks, { now, maxReminders: 3 })).toHaveLength(2);
    expect(planReminders(tasks, { now, maxReminders: 4 })).toHaveLength(4);
  });

  it('moves the due reminder when a snooze is active', () => {
    const snoozes = {
      [snoozeKey('t1', '2026-12-03')]: new Date(2026, 11, 3, 10, 30).toISOString(),
    };
    const plan = planReminders([make()], { now, snoozes });
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({ stage: 'due', snoozed: true, fireAt: at(10, 30) });
  });

  it('keeps an active snooze after the original due time', () => {
    // Tapping Snooze happens at/after the due time; the snooze must still be
    // scheduled instead of being dropped with the past due moment.
    const snoozes = {
      [snoozeKey('t1', '2026-12-03')]: new Date(2026, 11, 3, 10, 15).toISOString(),
    };
    const plan = planReminders([make()], { now: new Date(2026, 11, 3, 10, 5), snoozes });
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({ stage: 'due', snoozed: true, fireAt: at(10, 15) });
  });

  it('drops an expired snooze after the due time', () => {
    const snoozes = {
      [snoozeKey('t1', '2026-12-03')]: new Date(2026, 11, 3, 10, 5).toISOString(),
    };
    const plan = planReminders([make()], { now: new Date(2026, 11, 3, 10, 10), snoozes });
    expect(plan).toHaveLength(0);
  });

  it('keeps a snooze that crosses midnight', () => {
    const snoozes = {
      [snoozeKey('t1', '2026-12-03')]: new Date(2026, 11, 4, 0, 3).toISOString(),
    };
    const plan = planReminders([make({ time: '23:58' })], {
      now: new Date(2026, 11, 4, 0, 1),
      snoozes,
    });
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({
      date: '2026-12-03',
      stage: 'due',
      snoozed: true,
      fireAt: new Date(2026, 11, 4, 0, 3).getTime(),
    });
  });

  it('ignores expired snoozes', () => {
    const snoozes = {
      [snoozeKey('t1', '2026-12-03')]: new Date(2026, 11, 3, 7, 0).toISOString(),
    };
    const plan = planReminders([make()], { now, snoozes });
    expect(plan.map((item) => item.stage)).toEqual(['upcoming', 'due']);
  });

  it('prunes snoozes for one task only', () => {
    const snoozes = {
      't1|2026-12-03': 'a',
      't1|2026-12-04': 'b',
      't2|2026-12-03': 'c',
    };
    expect(pruneSnoozes(snoozes, 't1')).toEqual({ 't2|2026-12-03': 'c' });
    expect(pruneSnoozes(snoozes, 'nope')).toBe(snoozes);
  });

  it('labels reminders by stage', () => {
    const task = make({ title: 'Read' });
    expect(reminderTitle(task, 'upcoming')).toBe('Coming up: Read');
    expect(reminderTitle(task, 'due')).toBe('Time: Read');
    expect(reminderTitle(task, 'snooze')).toBe('Snoozed: Read');
  });
});
