import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { fmtTime12, dateToISO, todayStr } from '@/lib/datetime';
import { applyNotificationAction, notificationData } from '@/lib/notifications';
import { isInstanceDone } from '@/lib/tasks';
import type { Task, Toast, ToastStage } from '@/lib/types';
import { useAlarm } from '@/store/useAlarm';
import { useStore } from '@/store/useStore';
import { useToasts } from '@/store/useToasts';
import { useUiStore } from '@/store/useUiStore';

/** If Kadi was opened just after an alarm, still take over with the alarm. */
const CATCH_UP_WINDOW_MS = 15 * 60_000;

/** Prevent the same due instance from re-ringing every time the app focuses. */
const rungThisSession = new Set<string>();

function toastFromNotification(notification: Notifications.Notification): Toast | null {
  const data = notificationData(notification);
  if (data.app !== 'kadi' || !data.taskId || !data.date) return null;
  const task = useStore.getState().tasks.find((t) => t.id === data.taskId);
  if (!task) return null;
  const stage: ToastStage = data.snoozed
    ? 'snooze'
    : data.stage === 'upcoming'
      ? 'upcoming'
      : 'due';
  return {
    id: notification.request.identifier,
    stage,
    title: notification.request.content.title || task.title,
    sub: notification.request.content.body || '',
    taskId: task.id,
    date: data.date,
  };
}

function findDueInstance(task: Task, now: Date): { date: string; due: Date } | null {
  if (task.deletedAt || task.done || task.alarm === false) return null;
  const date = task.repeat === 'daily' ? todayStr(now) : task.date;
  if (task.repeat === 'daily' && date < task.date) return null;
  const due = dateToISO(date, task.time);
  if (!due) return null;
  const age = now.getTime() - due.getTime();
  if (age < 0 || age > CATCH_UP_WINDOW_MS) return null;
  if (isInstanceDone(task, date)) return null;
  return { date, due };
}

/**
 * Catch alarms that fired while Kadi was in the background or closed. When the
 * user opens the app within the window, show the same full-screen alarm.
 */
function ringDueAlarm(now: Date = new Date()): boolean {
  if (useAlarm.getState().alarm) return false;
  const { tasks, snoozes } = useStore.getState();

  const due = tasks
    .map((task) => ({ task, instance: findDueInstance(task, now) }))
    .filter((item): item is { task: Task; instance: { date: string; due: Date } } =>
      !!item.instance,
    )
    .sort((a, b) => b.instance.due.getTime() - a.instance.due.getTime());

  for (const { task, instance } of due) {
    const key = `${task.id}|${instance.date}`;
    if (rungThisSession.has(key)) continue;

    const snoozedUntil = Date.parse(snoozes[key] || '');
    if (Number.isFinite(snoozedUntil) && snoozedUntil > now.getTime()) continue;

    rungThisSession.add(key);
    useAlarm.getState().ring({
      taskId: task.id,
      date: instance.date,
      title: `Time: ${task.title}`,
      body: `Scheduled for ${fmtTime12(task.time)}${task.repeat === 'daily' ? ' (daily)' : ''}`,
      stage: 'due',
    });
    return true;
  }
  return false;
}

/**
 * Foreground alarms take over the screen; gentle "coming up" reminders stay
 * as toasts. Tapping any OS notification only opens Kadi and highlights the
 * task, never the task editor — but tapping a due alarm also resumes the
 * full-screen alarm so it keeps ringing until Done.
 */
export function useNotificationObserver(): void {
  const handledInitial = useRef(false);

  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener((notification) => {
      if (AppState.currentState !== 'active') return;
      const data = notificationData(notification);
      if (data.app !== 'kadi') return;

      if (
        data.test ||
        ((data.stage === 'due' || data.snoozed) && data.alarm !== false)
      ) {
        if (data.taskId && data.date) {
          rungThisSession.add(`${data.taskId}|${data.date}`);
        }
        useAlarm.getState().ring({
          taskId: data.taskId,
          date: data.date,
          title: notification.request.content.title || 'Task alarm',
          body: notification.request.content.body || '',
          stage: data.test ? 'test' : data.snoozed ? 'snooze' : 'due',
        });
        return;
      }

      const toast = toastFromNotification(notification);
      if (toast) useToasts.getState().push(toast);
    });

    const respond = (response: Notifications.NotificationResponse) => {
      const data = notificationData(response.notification);
      const result = applyNotificationAction(response);
      Notifications.clearLastNotificationResponse();
      if (result.taskId && result.date) {
        useUiStore.getState().focusTask(result.taskId, result.date);
        setTimeout(() => {
          router.navigate('/');
        }, 300);
      }

      // A due alarm tapped from the tray should resume ringing, not just
      // highlight the row. "Mark done" must never bring the alarm back.
      if (
        result.type === 'open' &&
        data.stage === 'due' &&
        data.alarm !== false &&
        result.taskId &&
        result.date
      ) {
        const task = useStore.getState().tasks.find((item) => item.id === result.taskId);
        if (task && !isInstanceDone(task, result.date)) {
          rungThisSession.add(`${result.taskId}|${result.date}`);
          useAlarm.getState().ring({
            taskId: result.taskId,
            date: result.date,
            title: response.notification.request.content.title || `Time: ${task.title}`,
            body: response.notification.request.content.body || '',
            stage: 'due',
          });
        }
      }
    };

    if (!handledInitial.current) {
      handledInitial.current = true;
      const last = Notifications.getLastNotificationResponse();
      if (last) respond(last);
    }

    const initialTimer = setTimeout(() => {
      ringDueAlarm();
    }, 900);

    // Notification permission can be denied, or an OEM may drop an exact
    // alarm. A lightweight poll while Kadi is open keeps task alarms reliable.
    let poller: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (poller) return;
      poller = setInterval(() => ringDueAlarm(), 10_000);
    };
    const stopPolling = () => {
      if (!poller) return;
      clearInterval(poller);
      poller = null;
    };
    if (AppState.currentState === 'active') startPolling();

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        ringDueAlarm();
        startPolling();
      } else {
        stopPolling();
      }
    });

    const response = Notifications.addNotificationResponseReceivedListener(respond);
    return () => {
      clearTimeout(initialTimer);
      stopPolling();
      received.remove();
      response.remove();
      appState.remove();
    };
  }, []);
}
