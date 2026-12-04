import { describe, expect, it } from 'vitest';

import {
  bestStreak,
  countOverdue,
  currentStreak,
  dayInfo,
  filterTasks,
  instancesOn,
  isInstanceDone,
  mergeById,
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

describe('mergeById', () => {
  it('keeps the newest record and compares real timestamps', () => {
    const local = [make({ id: 'a', title: 'local', updatedAt: '2026-12-03T12:00:00.000Z' })];
    const remote = [
      make({ id: 'a', title: 'remote', updatedAt: '2026-12-03T13:00:00+00:00' }),
      make({ id: 'b', title: 'new', updatedAt: '2026-12-03T09:00:00.000Z' }),
    ];
    const result = mergeById(local, remote);
    expect(result.changed).toBe(2);
    expect(result.items.find((item) => item.id === 'a')?.title).toBe('remote');
    expect(result.items.find((item) => item.id === 'b')?.title).toBe('new');
  });

  it('does not let an older remote record win through string ordering', () => {
    const local = [make({ id: 'a', title: 'local', updatedAt: '2026-12-03T12:00:00+02:00' })];
    const remote = [make({ id: 'a', title: 'older', updatedAt: '2026-12-03T09:00:00.000Z' })];
    const result = mergeById(local, remote);
    expect(result.changed).toBe(0);
    expect(result.items[0].title).toBe('local');
  });
});
