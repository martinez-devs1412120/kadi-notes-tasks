import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS, makeBackup, normalizeBackup } from '@/lib/backup';
import type { Task } from '@/lib/types';

const task: Task = {
  id: 'abc',
  title: '  Water plants  ',
  desc: 'Kitchen and balcony',
  date: '2026-12-03',
  time: '09:30',
  priority: 'high',
  remindBefore: 15,
  repeat: 'daily',
  color: 'lime',
  createdAt: '2026-12-01T00:00:00.000Z',
  done: false,
  doneAt: null,
  completions: { '2026-12-02': '2026-12-02T09:31:00.000Z' },
  updatedAt: '2026-12-02T09:31:00.000Z',
  deletedAt: null,
};

describe('normalizeBackup', () => {
  it('returns empty defaults for garbage input', () => {
    expect(normalizeBackup(null)).toMatchObject({ tasks: [], notes: [] });
    expect(normalizeBackup('nope')).toMatchObject({ tasks: [], notes: [] });
    expect(normalizeBackup([]).settings).toEqual(DEFAULT_SETTINGS);
  });

  it('accepts a web Kadi export and trims text', () => {
    const result = normalizeBackup({
      app: 'Kadi',
      version: 1,
      tasks: [task],
      notes: [
        {
          id: 'n1',
          title: '  Ideas ',
          content: '  Ship it  ',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      settings: { sound: false },
    });

    expect(result.tasks).toHaveLength(1);
    expect(result.tasks[0]).toMatchObject({
      id: 'abc',
      title: 'Water plants',
      desc: 'Kitchen and balcony',
      priority: 'high',
      remindBefore: 15,
      repeat: 'daily',
      color: 'lime',
    });
    expect(result.tasks[0].completions).toEqual(task.completions);
    expect(result.notes[0]).toMatchObject({ id: 'n1', title: 'Ideas', content: 'Ship it' });
    expect(result.settings).toEqual({
      sound: false,
      notifications: true,
      theme: 'system',
      vibration: 'medium',
      alarmSound: 'classic',
      customAlarmUri: null,
      customAlarmName: null,
    });
  });

  it('drops malformed records and coerces optional fields', () => {
    const result = normalizeBackup({
      tasks: [
        { ...task, id: '', title: 'No id' },
        { ...task, title: '   ' },
        { ...task, date: '2026-02-30' },
        { ...task, time: '9:00' },
        {
          ...task,
          id: 'fix',
          priority: 'urgent',
          color: 'teal',
          remindBefore: 7,
          repeat: 'weekly',
          completions: {
            '2026-02-30': '2026-12-02T09:31:00.000Z',
            '2026-12-03': 'not-a-date',
            '2026-12-04': '2026-12-04T09:31:00.000Z',
          },
        },
      ],
      notes: [
        { id: '', title: 'no id' },
        { id: 'n2', title: '   ', content: 42 },
      ],
    });

    expect(result.tasks).toHaveLength(1);
    expect(result.tasks[0]).toMatchObject({
      id: 'fix',
      priority: 'medium',
      color: 'violet',
      remindBefore: 10,
      alarm: true,
      repeat: 'none',
    });
    expect(result.tasks[0].completions).toEqual({
      '2026-12-04': '2026-12-04T09:31:00.000Z',
    });
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0]).toMatchObject({ id: 'n2', title: 'Untitled note', content: '' });
  });

  it('keeps soft-deleted records in backups', () => {
    const result = normalizeBackup({ tasks: [{ ...task, deletedAt: '2026-12-03T10:00:00.000Z' }] });
    expect(result.tasks[0].deletedAt).toBe('2026-12-03T10:00:00.000Z');
  });

  it('drops duplicate ids instead of creating two local copies', () => {
    const result = normalizeBackup({
      tasks: [task, { ...task, title: 'Duplicate' }],
      notes: [
        { id: 'n1', title: 'One', content: 'a' },
        { id: 'n1', title: 'Two', content: 'b' },
      ],
    });
    expect(result.tasks).toHaveLength(1);
    expect(result.tasks[0].title).toBe('Water plants');
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0].title).toBe('One');
  });

  it('keeps valid appearance and alarm preferences', () => {
    const result = normalizeBackup({
      settings: {
        sound: false,
        notifications: false,
        theme: 'dark',
        vibration: 'strong',
        alarmSound: 'pulse',
        customAlarmUri: 'file:///data/user/0/com.kadi.notes/files/kadi-alarm-1.mp3',
        customAlarmName: '  My tone  ',
      },
    });
    expect(result.settings).toEqual({
      sound: false,
      notifications: false,
      theme: 'dark',
      vibration: 'strong',
      alarmSound: 'pulse',
      customAlarmUri: 'file:///data/user/0/com.kadi.notes/files/kadi-alarm-1.mp3',
      customAlarmName: 'My tone',
    });
  });

  it('keeps a per-task alarm switch, defaulting older tasks to on', () => {
    const result = normalizeBackup({
      tasks: [
        { ...task, id: 'default', alarm: undefined },
        { ...task, id: 'off', alarm: false },
      ],
    });
    expect(result.tasks.find((item) => item.id === 'default')?.alarm).toBe(true);
    expect(result.tasks.find((item) => item.id === 'off')?.alarm).toBe(false);
  });

  it('falls back to defaults for unknown appearance and alarm values', () => {
    const result = normalizeBackup({
      settings: {
        theme: 'neon',
        vibration: 'earthquake',
        alarmSound: 'airhorn',
      },
    });
    expect(result.settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe('makeBackup', () => {
  it('wraps tasks, notes and settings in a versioned file', () => {
    const backup = makeBackup([task], [], DEFAULT_SETTINGS);
    expect(backup).toMatchObject({
      app: 'kadi',
      version: 1,
      tasks: [task],
      notes: [],
      settings: DEFAULT_SETTINGS,
    });
    expect(Number.isNaN(Date.parse(backup.exportedAt))).toBe(false);
  });
});
