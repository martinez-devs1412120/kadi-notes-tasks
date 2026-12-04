import { describe, expect, it } from 'vitest';

import {
  noteToRow,
  rowToNote,
  rowToTask,
  taskToRow,
  type NoteRow,
  type TaskRow,
} from '@/lib/sync-rows';
import type { Note, Task } from '@/lib/types';

const task: Task = {
  id: 't1',
  title: 'Read',
  desc: 'Ten pages',
  date: '2026-12-03',
  time: '09:30',
  priority: 'high',
  remindBefore: 15,
  repeat: 'daily',
  color: 'lime',
  createdAt: '2026-12-01T00:00:00.000Z',
  done: true,
  doneAt: '2026-12-03T09:31:00.000Z',
  completions: { '2026-12-02': '2026-12-02T09:31:00.000Z' },
  updatedAt: '2026-12-03T09:31:00.000Z',
  deletedAt: null,
};

const taskRow: TaskRow = {
  id: 't1',
  user_id: 'u1',
  title: 'Read',
  description: 'Ten pages',
  due_date: '2026-12-03',
  due_time: '09:30:00',
  priority: 'high',
  remind_before: 15,
  repeat: 'daily',
  color: 'lime',
  done: true,
  done_at: '2026-12-03T09:31:00.000Z',
  completions: { '2026-12-02': '2026-12-02T09:31:00.000Z' },
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-03T09:31:00.000Z',
  deleted_at: null,
};

describe('task row mapping', () => {
  it('maps the local model to snake_case', () => {
    const row = taskToRow(task, 'u1');
    expect(row).toMatchObject({
      id: 't1',
      user_id: 'u1',
      description: 'Ten pages',
      due_date: '2026-12-03',
      due_time: '09:30',
      remind_before: 15,
      done_at: '2026-12-03T09:31:00.000Z',
      deleted_at: null,
    });
  });

  it('round-trips a task through a database row', () => {
    expect(rowToTask(taskRow)).toEqual(task);
  });

  it('fixes up loose database values', () => {
    const loose: TaskRow = {
      ...taskRow,
      title: '',
      description: '  ',
      due_time: '07:05:59',
      priority: 'urgent',
      remind_before: 7,
      repeat: 'weekly',
      color: 'teal',
      completions: null as unknown as Record<string, string>,
      updated_at: '',
    };
    const result = rowToTask(loose);
    expect(result.title).toBe('Untitled task');
    expect(result.desc).toBe('');
    expect(result.time).toBe('07:05');
    expect(result.priority).toBe('medium');
    expect(result.remindBefore).toBe(10);
    expect(result.repeat).toBe('none');
    expect(result.color).toBe('violet');
    expect(result.completions).toEqual({});
    expect(Number.isNaN(Date.parse(result.updatedAt))).toBe(false);
  });
});

const note: Note = {
  id: 'n1',
  title: 'Ideas',
  content: 'Ship it',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
  deletedAt: null,
};

const noteRow: NoteRow = {
  id: 'n1',
  user_id: 'u1',
  title: 'Ideas',
  content: 'Ship it',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-02T00:00:00.000Z',
  deleted_at: null,
};

describe('note row mapping', () => {
  it('round-trips notes', () => {
    expect(noteToRow(note, 'u1')).toMatchObject({ user_id: 'u1', content: 'Ship it' });
    expect(rowToNote(noteRow)).toEqual(note);
  });

  it('falls back for blank remote notes', () => {
    const result = rowToNote({
      ...noteRow,
      title: '',
      content: null as unknown as string,
      updated_at: '',
    });
    expect(result.title).toBe('Untitled note');
    expect(result.content).toBe('');
    expect(Number.isNaN(Date.parse(result.updatedAt))).toBe(false);
  });
});
