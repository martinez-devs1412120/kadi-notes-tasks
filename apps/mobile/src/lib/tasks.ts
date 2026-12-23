// Task data model + instance helpers.
//
// A task with repeat === 'daily' re-occurs every day starting at its `date`;
// completion is tracked per-day in `completions` (date -> ISO timestamp).
// A one-time task is completed via `done` / `doneAt`.

import { addDays, dateToISO, isPast, todayStr } from './datetime';
import type { DayInstance, Priority, Task, TaskFilter } from './types';

export const PRIORITIES: Record<Priority, { label: string; color: string }> = {
  high: { label: 'High', color: '#A4472F' },
  medium: { label: 'Medium', color: '#E0863B' },
  low: { label: 'Low', color: '#6F7A5B' },
};

export const PRIORITY_IDS: Priority[] = ['high', 'medium', 'low'];
export const REMIND_OPTIONS = [0, 5, 10, 15, 30, 60];
export const MIN = 60_000;

const live = (task: Task) => !task.deletedAt;

/** All task instances scheduled on a given day, sorted by time. */
export function instancesOn(tasks: Task[], dateStr: string): DayInstance[] {
  return tasks
    .filter(live)
    .filter((t) => (t.repeat === 'daily' ? t.date <= dateStr : t.date === dateStr))
    .map((task) => ({ task, date: dateStr }))
    .sort((a, b) => (a.task.time || '').localeCompare(b.task.time || ''));
}

export function isInstanceDone(task: Task, date: string): boolean {
  if (task.repeat === 'daily') return !!task.completions?.[date];
  return !!task.done;
}

export function isTaskDoneAny(task: Task): boolean {
  return task.repeat === 'daily'
    ? Object.keys(task.completions || {}).length > 0
    : task.done;
}

/** Toggle completion for a specific day's instance; returns the updated task. */
export function toggleInstance(task: Task, date: string, now: string = new Date().toISOString()): Task {
  if (task.repeat === 'daily') {
    const completions = { ...(task.completions || {}) };
    if (completions[date]) delete completions[date];
    else completions[date] = now;
    return { ...task, completions, updatedAt: now };
  }
  return task.done
    ? { ...task, done: false, doneAt: null, updatedAt: now }
    : { ...task, done: true, doneAt: now, updatedAt: now };
}

/** Number of tasks past their time and not done (nav badge / overdue banner). */
export function countOverdue(tasks: Task[], now: Date = new Date()): number {
  const today = todayStr(now);
  let n = 0;
  for (const t of tasks) {
    if (!live(t)) continue;
    if (t.repeat === 'daily') {
      if (t.date <= today && !isInstanceDone(t, today) && isPast(today, t.time, now)) n++;
    } else if (!t.done && t.date && isPast(t.date, t.time, now)) {
      n++;
    }
  }
  return n;
}

export function dueDateOf(task: Task, date: string): Date | null {
  return dateToISO(date, task.time);
}

// --- Day & week aggregates (Monitor) ---

export function dayInfo(tasks: Task[], dateStr: string): { total: number; done: number } {
  const inst = instancesOn(tasks, dateStr);
  const done = inst.filter(({ task }) => isInstanceDone(task, dateStr)).length;
  return { total: inst.length, done };
}

/** Consecutive fully-completed days ending today (empty days do not break it). */
export function currentStreak(tasks: Task[], today: string): number {
  let streak = 0;
  for (let i = 0; i < 366; i++) {
    const d = addDays(today, -i);
    const { total, done } = dayInfo(tasks, d);
    if (total === 0) continue;
    if (done === total) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

/** Longest run of fully-completed days in the last year. */
export function bestStreak(tasks: Task[], today: string): number {
  let best = 0;
  let run = 0;
  for (let i = 365; i >= 0; i--) {
    const d = addDays(today, -i);
    const { total, done } = dayInfo(tasks, d);
    if (total > 0 && done === total) {
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

/** done/total for the Mon-Sun week containing refDate (only days up to today). */
export function weekInfo(
  tasks: Task[],
  refDate: string,
  now: Date = new Date(),
): { total: number; done: number } {
  const today = todayStr(now);
  const [y, m, d] = refDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7; // 0 = Monday
  let total = 0;
  let done = 0;
  for (let i = 0; i < 7; i++) {
    const ds = todayStr(new Date(y, m - 1, d - dow + i));
    if (ds > today) continue;
    const info = dayInfo(tasks, ds);
    total += info.total;
    done += info.done;
  }
  return { total, done };
}

// --- Lists for the Tasks screen ---

export function matchesTask(task: Task, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    task.title.toLowerCase().includes(q) ||
    (task.desc || '').toLowerCase().includes(q)
  );
}

const byDateTime = (a: DayInstance, b: DayInstance) =>
  (a.date + a.task.time).localeCompare(b.date + b.task.time);

export function filterTasks(
  tasks: Task[],
  filter: TaskFilter,
  query: string,
  now: Date = new Date(),
): DayInstance[] {
  const today = todayStr(now);
  const q = query.trim();
  const all = tasks.filter(live);

  if (filter === 'today') {
    return instancesOn(tasks, today).filter(({ task }) => matchesTask(task, q));
  }

  if (filter === 'upcoming') {
    return all
      .filter((t) => (t.repeat === 'daily' || t.date > today) && matchesTask(t, q))
      .map((task) => ({
        task,
        date: task.repeat === 'daily' ? today : task.date,
      }))
      .sort(byDateTime);
  }

  if (filter === 'overdue') {
    return all
      .filter((t) => {
        if (!matchesTask(t, q)) return false;
        const date = t.repeat === 'daily' ? today : t.date;
        return !isInstanceDone(t, date) && isPast(date, t.time, now);
      })
      .map((task) => ({
        task,
        date: task.repeat === 'daily' ? today : task.date,
      }))
      .sort(byDateTime);
  }

  if (filter === 'done') {
    return all
      .filter((t) => matchesTask(t, q) && isTaskDoneAny(t))
      .map((task) => {
        let date = today;
        if (task.repeat === 'daily') {
          const dates = Object.keys(task.completions || {}).sort();
          date = dates[dates.length - 1] || today;
        } else {
          date = task.date;
        }
        return { task, date };
      })
      .sort((a, b) => (b.task.updatedAt || '').localeCompare(a.task.updatedAt || ''));
  }

  return all
    .filter((t) => matchesTask(t, q))
    .map((task) => ({
      task,
      date: task.repeat === 'daily' ? today : task.date,
    }))
    .sort(byDateTime);
}

export type AlarmTab = 'incoming' | 'done';

export interface AlarmBuckets {
  incoming: DayInstance[];
  done: DayInstance[];
}

/**
 * Split every live alarm into what is still coming up and what is done for its
 * current instance. Daily alarms are judged on today's instance so they stay in
 * Incoming until today's checkmark is ticked.
 */
export function alarmBuckets(
  tasks: Task[],
  query = '',
  now: Date = new Date(),
): AlarmBuckets {
  const today = todayStr(now);
  const q = query.trim();
  const instances = tasks
    .filter(live)
    .filter((task) => matchesTask(task, q))
    .map((task) => ({
      task,
      date: task.repeat === 'daily' ? today : task.date,
    }));
  return {
    incoming: instances
      .filter(({ task, date }) => !isInstanceDone(task, date))
      .sort(byDateTime),
    done: instances
      .filter(({ task, date }) => isInstanceDone(task, date))
      .sort(byDateTime),
  };
}

/** done/total scheduled across `days` days ending at endDate (inclusive). */
export function rangeInfo(
  tasks: Task[],
  endDate: string,
  days: number,
): { total: number; done: number } {
  let total = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const info = dayInfo(tasks, addDays(endDate, -i));
    total += info.total;
    done += info.done;
  }
  return { total, done };
}
