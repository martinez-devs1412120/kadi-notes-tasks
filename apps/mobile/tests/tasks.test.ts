import { describe, expect, it } from 'vitest';

import {
  alarmBuckets,
  bestStreak,
  countOverdue,
  currentStreak,
  dayInfo,
  filterTasks,
  instancesOn,
  isInstanceDone,
  rangeInfo,
  toggleInstance,
  weekInfo,
} from '@/lib/tasks';
import type { Task } from '@/lib/types';

const make = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Task',
  desc: '',
  date: '2026-12-03',
  time: '09:00',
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

describe('task instances', () => {
  it('lists one-time tasks only on their day, sorted by time', () => {
    const tasks = [
      make({ id: 'late', time: '15:00' }),
      make({ id: 'early', time: '08:00' }),
      make({ id: 'other', date: '2026-12-04' }),
      make({ id: 'gone', deletedAt: '2026-12-02T00:00:00.000Z' }),
    ];
    expect(instancesOn(tasks, '2026-12-03').map((i) => i.task.id)).toEqual(['early', 'late']);
  });

  it('repeats daily tasks from their start date', () => {
    const tasks = [
      make({ id: 'daily', repeat: 'daily', date: '2026-12-01' }),
      make({ id: 'future-daily', repeat: 'daily', date: '2026-12-05' }),
    ];
    expect(instancesOn(tasks, '2026-12-03').map((i) => i.task.id)).toEqual(['daily']);
  });

  it('toggles daily completion per day', () => {
    const task = make({ repeat: 'daily', completions: { '2026-12-02': '2026-12-02T09:00:00.000Z' } });
    const done = toggleInstance(task, '2026-12-03', '2026-12-03T09:00:00.000Z');
    expect(done.completions['2026-12-03']).toBe('2026-12-03T09:00:00.000Z');
    expect(done.completions['2026-12-02']).toBeTruthy();
    expect(done.updatedAt).toBe('2026-12-03T09:00:00.000Z');
    expect(isInstanceDone(done, '2026-12-03')).toBe(true);
    expect(isInstanceDone(done, '2026-12-04')).toBe(false);

    const undone = toggleInstance(done, '2026-12-03', '2026-12-03T10:00:00.000Z');
    expect(undone.completions['2026-12-03']).toBeUndefined();
  });

  it('toggles one-time tasks and stamps doneAt', () => {
    const done = toggleInstance(make(), '2026-12-03', '2026-12-03T09:30:00.000Z');
    expect(done.done).toBe(true);
    expect(done.doneAt).toBe('2026-12-03T09:30:00.000Z');

    const undone = toggleInstance(done, '2026-12-03', '2026-12-03T10:00:00.000Z');
    expect(undone.done).toBe(false);
    expect(undone.doneAt).toBeNull();
  });
});

describe('task aggregates', () => {
  const now = new Date(2026, 11, 3, 12, 0);

  it('counts overdue one-time and daily instances', () => {
    const tasks = [
      make({ id: 'late', time: '11:00' }),
      make({ id: 'done', time: '11:00', done: true }),
      make({ id: 'tomorrow', date: '2026-12-04', time: '11:00' }),
      make({ id: 'daily', repeat: 'daily', date: '2026-12-01', time: '11:00' }),
      make({
        id: 'daily-done',
        repeat: 'daily',
        date: '2026-12-01',
        time: '11:00',
        completions: { '2026-12-03': '2026-12-03T11:01:00.000Z' },
      }),
    ];
    expect(countOverdue(tasks, now)).toBe(2);
  });

  it('reports done/total for a day', () => {
    const tasks = [
      make({ id: 'a', done: true }),
      make({ id: 'b', repeat: 'daily', date: '2026-12-01' }),
    ];
    expect(dayInfo(tasks, '2026-12-03')).toEqual({ total: 2, done: 1 });
  });

  it('calculates streaks over fully completed days', () => {
    const tasks = [
      make({
        id: 'daily',
        repeat: 'daily',
        date: '2026-12-01',
        completions: {
          '2026-12-01': '2026-12-01T09:00:00.000Z',
          '2026-12-02': '2026-12-02T09:00:00.000Z',
          '2026-12-03': '2026-12-03T09:00:00.000Z',
        },
      }),
    ];
    expect(currentStreak(tasks, '2026-12-03')).toBe(3);
    expect(bestStreak(tasks, '2026-12-03')).toBe(3);

    const withoutToday = tasks.map((task) => ({
      ...task,
      completions: {
        '2026-12-01': '2026-12-01T09:00:00.000Z',
        '2026-12-02': '2026-12-02T09:00:00.000Z',
      },
    }));
    expect(currentStreak(withoutToday, '2026-12-03')).toBe(2);
    expect(bestStreak(withoutToday, '2026-12-03')).toBe(2);
  });

  it('limits the week summary to days already lived', () => {
    const tasks = [
      make({
        id: 'daily',
        repeat: 'daily',
        date: '2026-11-30',
        completions: {
          '2026-12-01': '2026-12-01T09:00:00.000Z',
          '2026-12-02': '2026-12-02T09:00:00.000Z',
        },
      }),
    ];
    expect(weekInfo(tasks, '2026-12-03', now)).toEqual({ total: 4, done: 2 });
  });
});

describe('task filters', () => {
  const now = new Date(2026, 11, 3, 12, 0);
  const tasks = [
    make({ id: 'today', title: 'Team meeting', time: '10:00' }),
    make({ id: 'past', title: 'Old thing', date: '2026-12-02', time: '09:00' }),
    make({ id: 'future', title: 'Future plan', date: '2026-12-04', time: '09:00' }),
    make({ id: 'done', title: 'Finished', time: '09:00', done: true }),
    make({ id: 'daily', title: 'Daily walk', date: '2026-12-01', time: '08:00', repeat: 'daily' }),
    make({ id: 'gone', title: 'Deleted', deletedAt: '2026-12-02T00:00:00.000Z' }),
  ];

  it('filters today, upcoming, overdue, done and all', () => {
    expect(filterTasks(tasks, 'today', '', now).map((i) => i.task.id)).toEqual([
      'daily',
      'done',
      'today',
    ]);
    expect(filterTasks(tasks, 'upcoming', '', now).map((i) => i.task.id).sort()).toEqual([
      'daily',
      'future',
    ]);
    expect(filterTasks(tasks, 'overdue', '', now).map((i) => i.task.id).sort()).toEqual([
      'daily',
      'past',
      'today',
    ]);
    expect(filterTasks(tasks, 'done', '', now).map((i) => i.task.id)).toEqual(['done']);
    expect(filterTasks(tasks, 'all', '', now)).toHaveLength(5);
  });

  it('searches titles and descriptions', () => {
    expect(filterTasks(tasks, 'all', 'meeting', now).map((i) => i.task.id)).toEqual(['today']);
    expect(filterTasks(tasks, 'today', 'nothing', now)).toHaveLength(0);
  });
});

describe('alarm list buckets', () => {
  const now = new Date(2026, 11, 3, 12, 0);
  const tasks = [
    make({ id: 'today', title: 'Team meeting', time: '10:00', date: '2026-12-03' }),
    make({ id: 'done', title: 'Finished', time: '09:00', date: '2026-12-03', done: true }),
    make({ id: 'future', title: 'Future plan', date: '2026-12-04', time: '09:00' }),
    make({
      id: 'daily-today-done',
      title: 'Daily walk',
      date: '2026-12-01',
      time: '08:00',
      repeat: 'daily',
      completions: { '2026-12-03': '2026-12-03T08:05:00.000Z' },
    }),
    make({
      id: 'daily-pending',
      title: 'Daily read',
      date: '2026-12-01',
      time: '07:00',
      repeat: 'daily',
      completions: { '2026-12-02': '2026-12-02T07:05:00.000Z' },
    }),
    make({ id: 'gone', title: 'Deleted', deletedAt: '2026-12-02T00:00:00.000Z' }),
  ];

  it('puts unfinished alarms first and completed ones under done', () => {
    const buckets = alarmBuckets(tasks, '', now);
    expect(buckets.incoming.map((i) => i.task.id)).toEqual([
      'daily-pending',
      'today',
      'future',
    ]);
    expect(buckets.incoming.every((i) => i.date === '2026-12-03' || i.date === '2026-12-04')).toBe(
      true,
    );
    expect(buckets.done.map((i) => i.task.id)).toEqual(['daily-today-done', 'done']);
  });

  it('filters both buckets by the search query', () => {
    const buckets = alarmBuckets(tasks, 'meeting', now);
    expect(buckets.incoming.map((i) => i.task.id)).toEqual(['today']);
    expect(buckets.done).toEqual([]);
    expect(alarmBuckets(tasks, 'finished', now).done.map((i) => i.task.id)).toEqual(['done']);
  });
});

describe('range summaries', () => {
  it('sums done and total across the requested days ending today', () => {
    const tasks = [
      make({ id: 'a', date: '2026-12-03', done: true }),
      make({ id: 'b', date: '2026-12-02', done: false }),
      make({ id: 'c', date: '2026-11-30', done: true }),
    ];
    expect(rangeInfo(tasks, '2026-12-03', 3)).toEqual({ total: 2, done: 1 });
    expect(rangeInfo(tasks, '2026-12-03', 5)).toEqual({ total: 3, done: 2 });
    expect(rangeInfo([], '2026-12-03', 30)).toEqual({ total: 0, done: 0 });
  });
});
