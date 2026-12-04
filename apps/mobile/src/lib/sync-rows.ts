// Mapping between the local camelCase model and Supabase snake_case rows.

import { COLOR_IDS } from './palette';
import { PRIORITIES, REMIND_OPTIONS } from './tasks';
import type { ColorId, Note, Priority, Repeat, Task } from './types';

export interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  due_date: string;
  due_time: string;
  priority: string;
  remind_before: number;
  repeat: string;
  color: string;
  done: boolean;
  done_at: string | null;
  completions: Record<string, string>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface NoteRow {
  id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

const priorityOk = (v: unknown): v is Priority =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(PRIORITIES, v);

export function taskToRow(task: Task, userId: string): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.desc,
    due_date: task.date,
    due_time: task.time,
    priority: task.priority,
    remind_before: task.remindBefore,
    repeat: task.repeat,
    color: task.color,
    done: task.done,
    done_at: task.doneAt,
    completions: task.completions || {},
    created_at: task.createdAt,
    updated_at: task.updatedAt,
    deleted_at: task.deletedAt,
  };
}

export function rowToTask(row: TaskRow): Task {
  const now = new Date().toISOString();
  return {
    id: row.id,
    title: row.title?.trim() || 'Untitled task',
    desc: (row.description || '').trim(),
    date: row.due_date,
    time: row.due_time?.slice(0, 5) || '09:00',
    priority: priorityOk(row.priority) ? row.priority : 'medium',
    remindBefore: REMIND_OPTIONS.includes(Number(row.remind_before))
      ? Number(row.remind_before)
      : 10,
    repeat: row.repeat === 'daily' ? ('daily' as Repeat) : ('none' as Repeat),
    color: COLOR_IDS.includes(row.color as ColorId) ? (row.color as ColorId) : 'violet',
    createdAt: row.created_at || now,
    done: !!row.done,
    doneAt: row.done_at || null,
    completions: row.completions && typeof row.completions === 'object' ? row.completions : {},
    updatedAt: row.updated_at || now,
    deletedAt: row.deleted_at || null,
  };
}

export function noteToRow(note: Note, userId: string): NoteRow {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    content: note.content,
    created_at: note.createdAt,
    updated_at: note.updatedAt,
    deleted_at: note.deletedAt,
  };
}

export function rowToNote(row: NoteRow): Note {
  const now = new Date().toISOString();
  return {
    id: row.id,
    title: row.title?.trim() || 'Untitled note',
    content: (row.content || '').trim(),
    createdAt: row.created_at || now,
    updatedAt: row.updated_at || now,
    deletedAt: row.deleted_at || null,
  };
}
