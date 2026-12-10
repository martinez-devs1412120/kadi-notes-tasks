/* eslint-disable import/namespace -- the resolver cannot see TS enums re-exported by expo-notifications */
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

import { alarmSoundFile, ALARM_SOUND_IDS, alarmTone } from './alarm-sounds';
import { fmtTime12, timeStrFromDate } from './datetime';
import { VIBRATION_IDS, VIBRATION_LABELS, vibrationPattern } from './haptics';
import {
  buildNativeAlarmSpec,
  canUseNativeFullScreenIntent,
  cancelNativeAlarms,
  isNativeAlarmAvailable,
  scheduleNativeAlarms,
  type NativeAlarmInput,
} from './native-alarm';
import { planReminders, reminderTitle, type PlannedReminder } from './reminder-plan';
import { isInstanceDone } from './tasks';
import type { AlarmSoundId, Task, VibrationMode } from './types';
import { useStore } from '@/store/useStore';

export const SILENT_CHANNEL_ID = 'kadi-alarms-silent-medium';
export const CATEGORY_ID = 'task-reminder';
export const ACTION_DONE = 'KADI_DONE';
export const ACTION_SNOOZE = 'KADI_SNOOZE';
export const NOTIFICATION_APP_TAG = 'kadi';
export const DEFAULT_ALARM_SOUND: AlarmSoundId = 'classic';
export const DEFAULT_VIBRATION: VibrationMode = 'medium';

export interface PermissionState {
  granted: boolean;
  canAskAgain: boolean;
  /** e.g. granted, denied, undetermined */
  status: string;
  exactAlarms: boolean;
  /** Android 14+: may Kadi show the alarm over the lock screen? */
  fullScreenIntent: boolean;
}

let configuredKey = '';
let appActive = AppState.currentState === 'active';

AppState.addEventListener('change', (state) => {
  appActive = state === 'active';
});

export function channelIdFor(
  sound: boolean,
  alarmSound: AlarmSoundId,
  vibration: VibrationMode,
): string {
  return `kadi-alarms-${sound ? alarmSound : 'silent'}-${vibration}`;
}

const ALL_CHANNEL_IDS = [
  ...VIBRATION_IDS.map((vibration) => channelIdFor(false, DEFAULT_ALARM_SOUND, vibration)),
  ...ALARM_SOUND_IDS.flatMap((sound) =>
    VIBRATION_IDS.map((vibration) => channelIdFor(true, sound, vibration)),
  ),
];

/**
 * Decide presentation behavior. Must be installed before the first
 * notification arrives (we call it at module scope in the root layout).
 */
export function installNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      if (appActive) {
        // Foreground: Kadi raises its own full-screen alarm / toast.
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

function currentAlarmSettings(): {
  sound: boolean;
  alarmSound: AlarmSoundId;
  vibration: VibrationMode;
} {
  const settings = useStore.getState().settings;
  return {
    sound: settings.sound !== false,
    alarmSound: settings.alarmSound || DEFAULT_ALARM_SOUND,
    vibration: settings.vibration || DEFAULT_VIBRATION,
  };
}

/**
 * Android notification channels are immutable once created. The channel id
 * therefore includes the chosen tone and vibration pattern; when settings
 * change we delete the old Kadi channels and create the new active one.
 */
export async function configureNotifications(
  sound = true,
  alarmSound: AlarmSoundId = DEFAULT_ALARM_SOUND,
  vibration: VibrationMode = DEFAULT_VIBRATION,
): Promise<void> {
  const key = `${sound}|${alarmSound}|${vibration}`;
  if (configuredKey === key) return;
  configuredKey = key;

  if (Platform.OS === 'android') {
    const activeId = channelIdFor(sound, alarmSound, vibration);
    for (const id of ALL_CHANNEL_IDS) {
      if (id === activeId) continue;
      try {
        await Notifications.deleteNotificationChannelAsync(id);
      } catch {
        /* the channel may never have existed */
      }
    }
    const tone = alarmTone(alarmSound);
    await Notifications.setNotificationChannelAsync(activeId, {
      name: sound ? `Task alarms · ${tone.label}` : 'Task alarms · Silent',
      description: `Upcoming and due task alarms (${VIBRATION_LABELS[vibration]} vibration)`,
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: vibrationPattern(vibration),
      enableVibrate: vibration !== 'off',
      lightColor: '#DDA826',
      sound: sound ? tone.file : null,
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
  let fullScreenIntent = true;
  if (Platform.OS === 'android') {
    try {
      exactAlarms = (await Notifications.getExactAlarmPermissionsAsync()).granted;
    } catch {
      exactAlarms = true;
    }
    if (isNativeAlarmAvailable()) {
      fullScreenIntent = await canUseNativeFullScreenIntent();
    }
  }
  return {
    granted,
    canAskAgain: permissions.canAskAgain,
    status: permissions.status,
    exactAlarms,
    fullScreenIntent,
  };
}

/**
 * Ask for notification permission (and Android exact-alarm access).
 * Only call this from an explicit user action.
 */
export async function requestPermission(): Promise<PermissionState> {
  const alarm = currentAlarmSettings();
  await configureNotifications(alarm.sound, alarm.alarmSound, alarm.vibration);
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
    const alarm = currentAlarmSettings();
    await configureNotifications(alarm.sound, alarm.alarmSound, alarm.vibration);
    const current = await Notifications.getExactAlarmPermissionsAsync();
    if (!current.granted && current.canAskAgain) {
      await Notifications.requestExactAlarmPermissionsAsync();
    }
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Remove only KADI reminders, never other local notifications. */
export async function cancelReminders(): Promise<void> {
  await cancelNativeAlarms();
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
  alarmSound: AlarmSoundId = DEFAULT_ALARM_SOUND,
  vibration: VibrationMode = DEFAULT_VIBRATION,
  customAlarmUri: string | null = null,
): Promise<number> {
  return enqueueSchedule(() =>
    replaceReminders(
      tasks,
      snoozes,
      enabled,
      sound,
      alarmSound,
      vibration,
      customAlarmUri,
    ),
  );
}

function reminderContent(reminder: PlannedReminder): {
  isDue: boolean;
  alarmEnabled: boolean;
  title: string;
  body: string;
} {
  const task = reminder.task;
  const isDue = reminder.stage === 'due';
  const alarmEnabled = task.alarm !== false;
  const title = reminderTitle(task, reminder.snoozed ? 'snooze' : reminder.stage);
  const body = reminder.snoozed
    ? `Snoozed until ${fmtTime12(timeStrFromDate(new Date(reminder.fireAt)))} — still not done.`
    : isDue
      ? `Scheduled for ${fmtTime12(task.time)}${task.repeat === 'daily' ? ' (daily)' : ''}`
      : `Starts at ${fmtTime12(task.time)}`;
  return { isDue, alarmEnabled, title, body };
}

async function scheduleExpoReminder(
  reminder: PlannedReminder,
  content: ReturnType<typeof reminderContent>,
  soundFile: string | false,
  channelId: string,
  canUseAlarmClock: boolean,
): Promise<void> {
  const task = reminder.task;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: content.title,
      body: content.body,
      data: {
        app: NOTIFICATION_APP_TAG,
        taskId: task.id,
        date: reminder.date,
        stage: reminder.stage,
        snoozed: reminder.snoozed,
        alarm: content.alarmEnabled,
      },
      categoryIdentifier: CATEGORY_ID,
      color: '#DDA826',
      sound: soundFile,
      priority:
        content.isDue && content.alarmEnabled
          ? Notifications.AndroidNotificationPriority.MAX
          : Notifications.AndroidNotificationPriority.HIGH,
      interruptionLevel:
        content.isDue && content.alarmEnabled ? 'timeSensitive' : 'active',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(reminder.fireAt),
      channelId,
      delivery:
        content.isDue && content.alarmEnabled && canUseAlarmClock
          ? 'alarmClock'
          : 'bestEffort',
    },
  });
}

async function replaceReminders(
  tasks: Task[],
  snoozes: Record<string, string>,
  enabled: boolean,
  sound: boolean,
  alarmSound: AlarmSoundId,
  vibration: VibrationMode,
  customAlarmUri: string | null,
): Promise<number> {
  await configureNotifications(sound, alarmSound, vibration);
  await cancelReminders();
  if (!enabled) return 0;

  const permission = await getPermissionState();
  if (!permission.granted) return 0;

  const canUseAlarmClock = Platform.OS === 'android' && permission.exactAlarms;
  const nativeAvailable = Platform.OS === 'android' && isNativeAlarmAvailable();
  const channelId = channelIdFor(sound, alarmSound, vibration);
  const soundFile = sound ? alarmSoundFile(alarmSound) : false;
  const plan = planReminders(tasks, { snoozes });
  const nativeAlarms: NativeAlarmInput[] = [];
  let scheduled = 0;

  for (const reminder of plan) {
    try {
      const content = reminderContent(reminder);

      // Due alarms are handed to the native service on Android so they ring
      // full-screen even when Kadi has been swiped away or the phone is asleep.
      if (nativeAvailable && content.isDue && content.alarmEnabled) {
        nativeAlarms.push(
          buildNativeAlarmSpec({
            id: reminder.key,
            taskId: reminder.task.id,
            date: reminder.date,
            stage: reminder.snoozed ? 'snooze' : 'due',
            fireAt: reminder.fireAt,
            title: content.title,
            body: content.body,
            settings: {
              sound,
              alarmSound,
              vibration,
              customAlarmUri,
            },
          }),
        );
        scheduled++;
        continue;
      }

      await scheduleExpoReminder(
        reminder,
        content,
        soundFile,
        channelId,
        canUseAlarmClock,
      );
      scheduled++;
    } catch {
      /* skip a single bad reminder; keep scheduling the rest */
    }
  }

  if (nativeAlarms.length > 0) {
    const accepted = await scheduleNativeAlarms(nativeAlarms);
    if (accepted < nativeAlarms.length) {
      // Extremely unlikely once the module is linked, but never leave a due
      // alarm unscheduled: fall back to a normal local notification.
      for (const spec of nativeAlarms) {
        const reminder = plan.find((item) => item.key === spec.id);
        if (!reminder) continue;
        try {
          await scheduleExpoReminder(
            reminder,
            reminderContent(reminder),
            soundFile,
            channelId,
            canUseAlarmClock,
          );
        } catch {
          /* skip this fallback too */
        }
      }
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
  return rescheduleReminders(
    tasks,
    snoozes,
    settings.notifications,
    settings.sound,
    settings.alarmSound || DEFAULT_ALARM_SOUND,
    settings.vibration || DEFAULT_VIBRATION,
    settings.customAlarmUri,
  );
}

export async function scheduleTestNotification(
  sound = true,
  alarmSound: AlarmSoundId = DEFAULT_ALARM_SOUND,
  vibration: VibrationMode = DEFAULT_VIBRATION,
): Promise<void> {
  await configureNotifications(sound, alarmSound, vibration);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Kadi test alarm',
      body: 'Your alarm sound and vibration are working.',
      data: { app: NOTIFICATION_APP_TAG, test: true, alarm: true },
      sound: sound ? alarmSoundFile(alarmSound) : false,
      categoryIdentifier: CATEGORY_ID,
      color: '#DDA826',
      interruptionLevel: 'timeSensitive',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: channelIdFor(sound, alarmSound, vibration),
    },
  });
}

export interface NotificationData {
  app?: string;
  taskId?: string;
  date?: string;
  stage?: string;
  snoozed?: boolean;
  alarm?: boolean;
  test?: boolean;
}

/** Remove the delivered notification for one task instance after it is done. */
export async function dismissTaskNotifications(taskId: string, date: string): Promise<void> {
  try {
    const delivered = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(
      delivered
        .filter((item) => {
          const data = notificationData(item);
          return data.app === NOTIFICATION_APP_TAG && data.taskId === taskId && data.date === date;
        })
        .map((item) => Notifications.dismissNotificationAsync(item.request.identifier)),
    );
  } catch {
    /* the notification may already be gone */
  }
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
    void dismissTaskNotifications(data.taskId, data.date);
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
