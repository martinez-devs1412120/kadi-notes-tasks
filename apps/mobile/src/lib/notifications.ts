/* eslint-disable import/namespace -- the resolver cannot see TS enums re-exported by expo-notifications */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

import { fmtTime12, timeStrFromDate } from './datetime';
import { planReminders, reminderTitle } from './reminder-plan';
import { isInstanceDone } from './tasks';
import type { Task } from './types';
import { useStore } from '@/store/useStore';

export const CHANNEL_ID = 'reminders';
export const SILENT_CHANNEL_ID = 'reminders-silent';
export const CATEGORY_ID = 'task-reminder';
export const ACTION_DONE = 'KADI_DONE';
export const ACTION_SNOOZE = 'KADI_SNOOZE';
export const NOTIFICATION_APP_TAG = 'kadi';

export interface PermissionState {
  granted: boolean;
  canAskAgain: boolean;
  /** e.g. granted, denied, undetermined */
  status: string;
  exactAlarms: boolean;
}

export interface PushRegistration {
  status: 'granted' | 'denied' | 'simulator' | 'no-project' | 'error';
  token?: string;
  message?: string;
}

let configured = false;
let appActive = AppState.currentState === 'active';

AppState.addEventListener('change', (state) => {
  appActive = state === 'active';
});

/**
 * Decide presentation behavior. Must be installed before the first
 * notification arrives (we call it at module scope in the root layout).
 */
export function installNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      if (appActive) {
        // Foreground: the app shows its own actionable toast instead.
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}

export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Task reminders',
      description: 'Upcoming and due task alarms',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#d7f35a',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
    await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
      name: 'Task reminders (silent)',
      description: 'Upcoming and due task alarms without sound',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#d7f35a',
      enableVibrate: true,
      showBadge: true,
    });
  }

  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    {
      identifier: ACTION_DONE,
      buttonTitle: 'Mark done',
      options: { opensAppToForeground: true },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: 'Snooze 5m',
      options: { opensAppToForeground: true },
    },
  ]);
}

export async function getPermissionState(): Promise<PermissionState> {
  const permissions = await Notifications.getPermissionsAsync();
  const granted =
    permissions.granted ||
    permissions.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    permissions.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL;
  let exactAlarms = true;
  if (Platform.OS === 'android') {
    try {
      exactAlarms = (await Notifications.getExactAlarmPermissionsAsync()).granted;
    } catch {
      exactAlarms = true;
    }
  }
  return {
    granted,
    canAskAgain: permissions.canAskAgain,
    status: permissions.status,
    exactAlarms,
  };
}

/**
 * Ask for notification permission (and Android exact-alarm access).
 * Only call this from an explicit user action.
 */
export async function requestPermission(): Promise<PermissionState> {
  await configureNotifications();
  let current = await Notifications.getPermissionsAsync();
  const isIosGranted =
    current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    current.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL;
  if (!current.granted && !isIosGranted && current.canAskAgain) {
    current = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
  }

  const notificationGranted =
    current.granted ||
    current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    current.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL;

  // Exact alarms only matter once notifications themselves are allowed.
  if (Platform.OS === 'android' && notificationGranted) {
    try {
      const exact = await Notifications.getExactAlarmPermissionsAsync();
      if (!exact.granted && exact.canAskAgain) {
        await Notifications.requestExactAlarmPermissionsAsync();
      }
    } catch {
      /* the OS may not expose the settings screen */
    }
  }

  return getPermissionState();
}

/** Open the Android exact-alarm screen and report the result. */
export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    await configureNotifications();
    const current = await Notifications.getExactAlarmPermissionsAsync();
    if (!current.granted && current.canAskAgain) {
      await Notifications.requestExactAlarmPermissionsAsync();
    }
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function registerForPushToken(): Promise<PushRegistration> {
  await configureNotifications();

  if (!Device.isDevice) {
    return { status: 'simulator', message: 'Push tokens require a physical device.' };
  }

  const permission = await getPermissionState();
  if (!permission.granted) {
    return { status: 'denied', message: 'Notification permission was not granted.' };
  }

  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  const projectId =
    extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

  if (!projectId) {
    return {
      status: 'no-project',
      message: 'No EAS project ID yet — run `eas init` once to enable remote push.',
    };
  }

  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return { status: 'granted', token: token.data };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Could not get a push token.',
    };
  }
}

/** Remove only KADI reminders, never other local notifications. */
export async function cancelReminders(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter(
          (item) =>
            item.content.data?.app === NOTIFICATION_APP_TAG && !item.content.data?.test,
        )
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
    );
  } catch {
    /* notification module may be unavailable (e.g. web) */
  }
}

/**
 * Serialize re-planning. Cancel-then-schedule is not atomic, so two overlapping
 * runs (app foreground + midnight + settings) could otherwise both survive and
 * fire duplicate alarms.
 */
let scheduling: Promise<unknown> = Promise.resolve();

function enqueueSchedule<T>(job: () => Promise<T>): Promise<T> {
  const next = scheduling.then(job, job);
  scheduling = next.catch(() => undefined);
  return next;
}

/**
 * Replace every scheduled KADI reminder with the current plan.
 * Returns the number scheduled (0 when permission is missing).
 */
export function rescheduleReminders(
  tasks: Task[],
  snoozes: Record<string, string>,
  enabled: boolean,
  sound = true,
): Promise<number> {
  return enqueueSchedule(() => replaceReminders(tasks, snoozes, enabled, sound));
}

async function replaceReminders(
  tasks: Task[],
  snoozes: Record<string, string>,
  enabled: boolean,
  sound: boolean,
): Promise<number> {
  await configureNotifications();
  await cancelReminders();
  if (!enabled) return 0;

  const permission = await getPermissionState();
  if (!permission.granted) return 0;

  const canUseAlarmClock = Platform.OS === 'android' && permission.exactAlarms;
  const channelId = sound ? CHANNEL_ID : SILENT_CHANNEL_ID;
  const plan = planReminders(tasks, { snoozes });
  let scheduled = 0;
  for (const reminder of plan) {
    try {
      const task = reminder.task;
      const isDue = reminder.stage === 'due';
      const title = reminderTitle(task, reminder.snoozed ? 'snooze' : reminder.stage);
      const body = reminder.snoozed
        ? `Snoozed until ${fmtTime12(timeStrFromDate(new Date(reminder.fireAt)))} — still not done.`
        : isDue
          ? `Scheduled for ${fmtTime12(task.time)}${task.repeat === 'daily' ? ' (daily)' : ''}`
          : `Starts at ${fmtTime12(task.time)}`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: {
            app: NOTIFICATION_APP_TAG,
            taskId: task.id,
            date: reminder.date,
            stage: reminder.stage,
            snoozed: reminder.snoozed,
          },
          categoryIdentifier: CATEGORY_ID,
          color: '#d7f35a',
          sound: sound ? 'default' : false,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(reminder.fireAt),
          channelId,
          delivery: isDue && canUseAlarmClock ? 'alarmClock' : 'bestEffort',
        },
      });
      scheduled++;
    } catch {
      /* skip a single bad reminder; keep scheduling the rest */
    }
  }
  return scheduled;
}

/**
 * Re-plan from the live store. Used after a permission change, which does not
 * change any scheduler dependency (settings were already enabled).
 */
export async function rescheduleFromStore(): Promise<number> {
  const { tasks, snoozes, settings } = useStore.getState();
  return rescheduleReminders(tasks, snoozes, settings.notifications, settings.sound);
}

export async function scheduleTestNotification(sound = true): Promise<void> {
  await configureNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Kadi test reminder',
      body: 'Notifications are working. This is what a task alarm looks like.',
      data: { app: NOTIFICATION_APP_TAG, test: true },
      sound: sound ? 'default' : false,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: sound ? CHANNEL_ID : SILENT_CHANNEL_ID,
    },
  });
}

export interface NotificationData {
  app?: string;
  taskId?: string;
  date?: string;
  stage?: string;
  snoozed?: boolean;
  test?: boolean;
}

export function notificationData(
  notification: Notifications.Notification,
): NotificationData {
  return (notification.request.content.data || {}) as NotificationData;
}

/**
 * Apply a notification action to local state.
 * Returns what the UI should do next (navigate / toast / nothing).
 */
export function applyNotificationAction(
  response: Notifications.NotificationResponse,
): { type: 'open' | 'done' | 'snooze' | 'none'; taskId?: string; date?: string } {
  const data = notificationData(response.notification);
  if (!data.taskId || !data.date) return { type: 'none' };

  if (response.actionIdentifier === ACTION_DONE) {
    const { tasks, toggleTask } = useStore.getState();
    const task = tasks.find((t) => t.id === data.taskId);
    if (task && !isInstanceDone(task, data.date)) toggleTask(data.taskId, data.date);
    return { type: 'done', taskId: data.taskId, date: data.date };
  }

  if (response.actionIdentifier === ACTION_SNOOZE) {
    useStore.getState().setSnooze(
      data.taskId,
      data.date,
      new Date(Date.now() + 5 * 60_000).toISOString(),
    );
    return { type: 'snooze', taskId: data.taskId, date: data.date };
  }

  return { type: 'open', taskId: data.taskId, date: data.date };
}
