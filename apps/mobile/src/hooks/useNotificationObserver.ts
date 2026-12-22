import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { fmtTime12, dateToISO, todayStr } from '@/lib/datetime';
import {
  consumeNativeAlarmAction,
  getActiveNativeAlarm,
  isNativeAlarmAvailable,
  subscribeNativeAlarmAction,
  subscribeNativeAlarmState,
  stopNativeAlarm,
  type NativeAlarmRecord,
} from '@/lib/native-alarm';
import {
  applyNotificationAction,
  dismissTaskNotifications,
  notificationData,
  rescheduleFromStore,
} from '@/lib/notifications';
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

function ringNativeAlarm(active: NativeAlarmRecord): void {
  if (active.taskId && active.date) {
    const task = useStore.getState().tasks.find((item) => item.id === active.taskId);
    if (task && isInstanceDone(task, active.date)) {
      void stopNativeAlarm();
      if (useAlarm.getState().alarm?.native) useAlarm.getState().dismiss();
      return;
    }
    rungThisSession.add(`${active.taskId}|${active.date}`);
  }

  const id = `native-${active.id}`;
  if (useAlarm.getState().alarm?.id === id) return;
  useAlarm.getState().ring({
    id,
    taskId: active.taskId ?? undefined,
    date: active.date ?? undefined,
    title: active.title || 'Task alarm',
    body: active.body || '',
    stage: active.stage === 'test' ? 'test' : active.stage === 'snooze' ? 'snooze' : 'due',
    native: true,
  });
}

/** Mirror the Android foreground service's alarm into the React alarm host. */
async function syncNativeAlarm(): Promise<boolean> {
  if (!isNativeAlarmAvailable()) return false;
  const active = await getActiveNativeAlarm();
  if (!active) {
    if (useAlarm.getState().alarm?.native) useAlarm.getState().dismiss();
    return false;
  }
  ringNativeAlarm(active);
  return true;
}

/** Apply a Done/Snooze tap made on the native ongoing notification. */
async function applyPendingNativeAction(): Promise<void> {
  const pending = await consumeNativeAlarmAction();
  if (!pending) return;

  if (pending.action === 'done') {
    if (pending.taskId && pending.date) {
      const task = useStore.getState().tasks.find((item) => item.id === pending.taskId);
      if (task && !isInstanceDone(task, pending.date)) {
        useStore.getState().toggleTask(pending.taskId, pending.date);
      }
      void dismissTaskNotifications(pending.taskId, pending.date);
      useUiStore.getState().focusTask(pending.taskId, pending.date);
      setTimeout(() => {
        router.navigate('/alarms');
      }, 300);
    }
    if (useAlarm.getState().alarm?.native) useAlarm.getState().dismiss();
  } else if (pending.action === 'snooze' && pending.taskId && pending.date) {
    const until =
      pending.snoozeAt && pending.snoozeAt > Date.now()
        ? new Date(pending.snoozeAt)
        : new Date(Date.now() + 5 * 60_000);
    useStore.getState().setSnooze(pending.taskId, pending.date, until.toISOString());
    useUiStore.getState().focusTask(pending.taskId, pending.date);
  }

  if (pending.taskId && pending.date) {
    await rescheduleFromStore();
  }
}

/**
 * Apply notification actions first, then mirror any ringing native alarm.
 * Doing it in this order prevents a Done tap from briefly re-ringing the task
 * through the in-app catch-up path before the store is marked done.
 */
async function refreshAlarms(): Promise<void> {
  await applyPendingNativeAction();
  const nativeRinging = await syncNativeAlarm();
  if (!nativeRinging) ringDueAlarm();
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
    if (Platform.OS === 'web') return;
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
          router.navigate('/alarms');
        }, 300);
      }

      // A due alarm tapped from the tray should resume ringing, not just
      // highlight the row. "Mark done" must never bring the alarm back.
      if (
        result.type === 'open' &&
        data.stage === 'due' &&
        data.alarm !== false &&
        result.taskId &&
        result.date &&
        !useAlarm.getState().alarm?.native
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

      if (result.type === 'done' && useAlarm.getState().alarm?.native) {
        void stopNativeAlarm();
        useAlarm.getState().dismiss();
      }
    };

    if (!handledInitial.current) {
      handledInitial.current = true;
      const last = Notifications.getLastNotificationResponse();
      if (last) respond(last);
    }

    const nativeState = subscribeNativeAlarmState((active) => {
      if (active) {
        ringNativeAlarm(active);
      } else if (useAlarm.getState().alarm?.native) {
        useAlarm.getState().dismiss();
      }
    });
    const nativeAction = subscribeNativeAlarmAction(() => {
      void applyPendingNativeAction();
    });

    const initialTimer = setTimeout(() => {
      void refreshAlarms();
    }, 900);

    // Notification permission can be denied, or an OEM may drop an exact
    // alarm. A lightweight poll while Kadi is open keeps task alarms reliable.
    let poller: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (poller) return;
      poller = setInterval(() => {
        void refreshAlarms();
      }, 10_000);
    };
    const stopPolling = () => {
      if (!poller) return;
      clearInterval(poller);
      poller = null;
    };
    if (AppState.currentState === 'active') startPolling();

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshAlarms();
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
      nativeState.remove();
      nativeAction.remove();
      appState.remove();
    };
  }, []);
}
