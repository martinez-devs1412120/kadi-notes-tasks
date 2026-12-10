// Pure reminder planner. Keeps notifications.ts native-code-free and testable.
//
// We schedule "upcoming" (lead time before) and "due" (at the time) for each
// instance. Overdue warnings stay in-app so the phone doesn't nag repeatedly.
// The plan is capped because iOS allows at most 64 pending local notifications.

import { addDays, dateToISO, todayStr } from './datetime';
import { isInstanceDone } from './tasks';
import type { Task } from './types';

export interface PlannedReminder {
  key: string;
  task: Task;
  date: string;
  stage: 'upcoming' | 'due';
  fireAt: number;
  snoozed: boolean;
}

export interface PlanOptions {
  now?: Date;
  /** Days ahead to schedule for repeating tasks. */
  horizonDays?: number;
  /** Hard cap across all tasks (leave headroom under iOS's 64). */
  maxReminders?: number;
  /** taskId|date -> ISO timestamp, persisted in the store. */
  snoozes?: Record<string, string>;
}

export const MAX_LOCAL_REMINDERS = 48;
export const DAILY_HORIZON_DAYS = 7;

export function planReminders(
  tasks: Task[],
  {
    now = new Date(),
    horizonDays = DAILY_HORIZON_DAYS,
    maxReminders = MAX_LOCAL_REMINDERS,
    snoozes = {},
  }: PlanOptions = {},
): PlannedReminder[] {
  const nowMs = now.getTime();
  const today = todayStr(now);
  const groups: PlannedReminder[][] = [];
  const earliest = (g: PlannedReminder[]) => Math.min(...g.map((r) => r.fireAt));

  for (const task of tasks) {
    if (task.deletedAt) continue;

    const dates: string[] = [];
    if (task.repeat === 'daily') {
      // Include yesterday so a snooze that crosses midnight survives the
      // midnight reschedule. Past dates without an active snooze are dropped
      // by the due-time check below.
      for (let i = -1; i <= horizonDays; i++) {
        const date = addDays(today, i);
        if (date < task.date) continue;
        if (isInstanceDone(task, date)) continue;
        dates.push(date);
      }
    } else {
      if (task.done) continue;
      // Keep a past one-time task only when it is still snoozed; otherwise the
      // due-time check below drops it.
      if (task.date < today) {
        const key = `${task.id}|${task.date}`;
        const snoozeMs = Date.parse(snoozes[key] || '');
        if (!(Number.isFinite(snoozeMs) && snoozeMs > nowMs)) continue;
      }
      dates.push(task.date);
    }

    for (const date of dates) {
      const due = dateToISO(date, task.time);
      if (!due) continue;

      const key = `${task.id}|${date}`;
      const snoozeMs = Date.parse(snoozes[key] || '');
      const group: PlannedReminder[] = [];

      // An active snooze outranks the original due moment. This is the normal
      // case when the user snoozes a ringing alarm: the due time is already in
      // the past, but the alarm must ring again at the snooze time.
      if (Number.isFinite(snoozeMs) && snoozeMs > nowMs) {
        group.push({
          key: `${key}|due`,
          task,
          date,
          stage: 'due',
          fireAt: snoozeMs,
          snoozed: true,
        });
      } else {
        if (due.getTime() <= nowMs) continue;
        if (task.remindBefore > 0) {
          const leadAt = due.getTime() - task.remindBefore * 60_000;
          if (leadAt > nowMs + 5_000) {
            group.push({
              key: `${key}|upcoming`,
              task,
              date,
              stage: 'upcoming',
              fireAt: leadAt,
              snoozed: false,
            });
          }
        }
        group.push({
          key: `${key}|due`,
          task,
          date,
          stage: 'due',
          fireAt: due.getTime(),
          snoozed: false,
        });
      }

      if (group.length) groups.push(group);
    }
  }

  groups.sort((a, b) => earliest(a) - earliest(b));

  const plan: PlannedReminder[] = [];
  for (const group of groups) {
    if (plan.length + group.length > maxReminders) break;
    plan.push(...group);
  }
  return plan;
}

export function snoozeKey(taskId: string, date: string): string {
  return `${taskId}|${date}`;
}

/** Drop all snoozes that belong to one task (used when rescheduling it). */
export function pruneSnoozes(
  snoozes: Record<string, string>,
  taskId: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  let changed = false;
  for (const [key, value] of Object.entries(snoozes)) {
    if (key.startsWith(`${taskId}|`)) {
      changed = true;
      continue;
    }
    out[key] = value;
  }
  return changed ? out : snoozes;
}

export function reminderTitle(task: Task, stage: 'upcoming' | 'due' | 'snooze'): string {
  if (stage === 'upcoming') return `Coming up: ${task.title}`;
  if (stage === 'snooze') return `Snoozed: ${task.title}`;
  return `Time: ${task.title}`;
}
