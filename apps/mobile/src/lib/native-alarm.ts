import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { customAlarmExists } from './custom-alarm';
import type { AlarmSoundId, VibrationMode } from './types';

export type NativeAlarmStage = 'due' | 'snooze' | 'test';

export interface NativeAlarmInput {
  id: string;
  taskId: string | null;
  date: string | null;
  stage: NativeAlarmStage;
  /** Epoch milliseconds. */
  fireAt: number;
  title: string;
  body: string;
  sound: boolean;
  soundUri: string | null;
  tone: AlarmSoundId;
  vibration: VibrationMode;
}

export interface NativeAlarmRecord extends NativeAlarmInput {
  /** Set by newer builds; informational only. */
  startedAt?: number;
}

export interface NativeAlarmAction {
  action: 'done' | 'snooze';
  taskId: string | null;
  date: string | null;
  stage: string | null;
  snoozeAt: number | null;
}

interface KadiAlarmModule {
  scheduleAlarms(specs: NativeAlarmInput[]): Promise<number>;
  scheduleAlarm(spec: NativeAlarmInput): Promise<boolean>;
  cancelAlarms(): Promise<void>;
  getActiveAlarm(): Promise<NativeAlarmRecord | null>;
  stopAlarm(): Promise<void>;
  previewAlarm(spec: NativeAlarmInput): Promise<void>;
  getPendingAction(): Promise<NativeAlarmAction | null>;
  canUseFullScreenIntent(): Promise<boolean>;
  openFullScreenIntentSettings(): Promise<boolean>;
  addListener(
    eventName: 'onAlarmStateChanged' | 'onAlarmAction',
    listener: (event?: { active?: NativeAlarmRecord | null }) => void,
  ): { remove(): void };
}

const nativeModule: KadiAlarmModule | null =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<KadiAlarmModule>('KadiAlarm')
    : null;

const emptySubscription = { remove() {} };

export function isNativeAlarmAvailable(): boolean {
  return nativeModule !== null;
}

export interface NativeAlarmSettings {
  sound: boolean;
  alarmSound: AlarmSoundId;
  vibration: VibrationMode;
  customAlarmUri?: string | null;
}

/**
 * Build the native alarm payload. The custom sound is only handed to Android
 * when the copied file still exists; otherwise the service falls back to the
 * chosen built-in tone.
 */
export function buildNativeAlarmSpec(args: {
  id: string;
  taskId?: string | null;
  date?: string | null;
  stage: NativeAlarmStage;
  fireAt: number;
  title: string;
  body: string;
  settings: NativeAlarmSettings;
}): NativeAlarmInput {
  const { settings } = args;
  const customUri =
    settings.sound &&
    settings.customAlarmUri &&
    customAlarmExists(settings.customAlarmUri)
      ? settings.customAlarmUri
      : null;

  return {
    id: args.id,
    taskId: args.taskId ?? null,
    date: args.date ?? null,
    stage: args.stage,
    fireAt: args.fireAt,
    title: args.title,
    body: args.body,
    sound: settings.sound,
    soundUri: customUri,
    tone: settings.alarmSound,
    vibration: settings.vibration,
  };
}

export async function scheduleNativeAlarms(specs: NativeAlarmInput[]): Promise<number> {
  if (!nativeModule) return 0;
  try {
    return await nativeModule.scheduleAlarms(specs);
  } catch {
    return 0;
  }
}

export async function scheduleNativeAlarm(spec: NativeAlarmInput): Promise<boolean> {
  if (!nativeModule) return false;
  try {
    return await nativeModule.scheduleAlarm(spec);
  } catch {
    return false;
  }
}

export async function cancelNativeAlarms(): Promise<void> {
  if (!nativeModule) return;
  try {
    await nativeModule.cancelAlarms();
  } catch {
    /* scheduling may be unavailable on a fresh install */
  }
}

export async function getActiveNativeAlarm(): Promise<NativeAlarmRecord | null> {
  if (!nativeModule) return null;
  try {
    return await nativeModule.getActiveAlarm();
  } catch {
    return null;
  }
}

export async function stopNativeAlarm(): Promise<void> {
  if (!nativeModule) return;
  try {
    await nativeModule.stopAlarm();
  } catch {
    /* the service may already be gone */
  }
}

export async function previewNativeAlarm(spec: NativeAlarmInput): Promise<boolean> {
  if (!nativeModule) return false;
  try {
    await nativeModule.previewAlarm(spec);
    return true;
  } catch {
    return false;
  }
}

export async function consumeNativeAlarmAction(): Promise<NativeAlarmAction | null> {
  if (!nativeModule) return null;
  try {
    return await nativeModule.getPendingAction();
  } catch {
    return null;
  }
}

export async function canUseNativeFullScreenIntent(): Promise<boolean> {
  if (!nativeModule) return true;
  try {
    return await nativeModule.canUseFullScreenIntent();
  } catch {
    return true;
  }
}

export async function openNativeFullScreenIntentSettings(): Promise<boolean> {
  if (!nativeModule) return false;
  try {
    return await nativeModule.openFullScreenIntentSettings();
  } catch {
    return false;
  }
}

export function subscribeNativeAlarmState(
  listener: (alarm: NativeAlarmRecord | null) => void,
): { remove(): void } {
  if (!nativeModule) return emptySubscription;
  try {
    return nativeModule.addListener('onAlarmStateChanged', (event) => {
      listener(event?.active ?? null);
    });
  } catch {
    return emptySubscription;
  }
}

export function subscribeNativeAlarmAction(listener: () => void): { remove(): void } {
  if (!nativeModule) return emptySubscription;
  try {
    return nativeModule.addListener('onAlarmAction', () => listener());
  } catch {
    return emptySubscription;
  }
}
