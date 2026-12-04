import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { noteToRow, rowToNote, rowToTask, taskToRow, type NoteRow, type TaskRow } from './sync-rows';
import { uid } from './uid';
import { requireSupabase } from './supabase';
import { registerForPushToken } from './notifications';
import type { Note, Task } from './types';
import { useCloud } from '@/store/useCloud';
import { useStore } from '@/store/useStore';

const DEVICE_KEY = 'kadi.device-id';
const PAGE = 500;

let cachedDeviceId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  const existing = await AsyncStorage.getItem(DEVICE_KEY);
  if (existing) {
    cachedDeviceId = existing;
    return existing;
  }
  const generated = uid();
  await AsyncStorage.setItem(DEVICE_KEY, generated);
  cachedDeviceId = generated;
  return generated;
}

function chunks<T>(items: T[], size = PAGE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Pull every remote page and merge newest-wins into the local store. */
export async function pullRemote(userId: string): Promise<{ tasks: number; notes: number }> {
  const client = requireSupabase();
  const remoteTasks: Task[] = [];
  const remoteNotes: Note[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data || []) as TaskRow[];
    remoteTasks.push(...rows.map(rowToTask));
    if (rows.length < PAGE) break;
  }

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data || []) as NoteRow[];
    remoteNotes.push(...rows.map(rowToNote));
    if (rows.length < PAGE) break;
  }

  useStore.getState().upsertRemote(remoteTasks, remoteNotes);
  return { tasks: remoteTasks.length, notes: remoteNotes.length };
}

async function upsertTasks(userId: string, tasks: Task[]): Promise<void> {
  const client = requireSupabase();
  const rows = tasks.map((t) => taskToRow(t, userId));
  for (const part of chunks(rows)) {
    const { error } = await client.from('tasks').upsert(part, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
}

async function upsertNotes(userId: string, notes: Note[]): Promise<void> {
  const client = requireSupabase();
  const rows = notes.map((n) => noteToRow(n, userId));
  for (const part of chunks(rows)) {
    const { error } = await client.from('notes').upsert(part, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
}

/** Upload every local record once, used after sign-in / initial merge. */
export async function pushAll(userId: string): Promise<void> {
  const { tasks, notes } = useStore.getState();
  if (tasks.length) await upsertTasks(userId, tasks);
  if (notes.length) await upsertNotes(userId, notes);
  useStore.getState().markTasksSynced(tasks.map((t) => ({ id: t.id, updatedAt: t.updatedAt })));
  useStore.getState().markNotesSynced(notes.map((n) => ({ id: n.id, updatedAt: n.updatedAt })));
}

/** Upload only records touched since the last successful sync. */
export async function pushDirty(userId: string): Promise<{ tasks: number; notes: number }> {
  const state = useStore.getState();
  const tasks = state.tasks.filter((t) => state.dirtyTaskIds.includes(t.id));
  const notes = state.notes.filter((n) => state.dirtyNoteIds.includes(n.id));
  if (!tasks.length && !notes.length) return { tasks: 0, notes: 0 };

  if (tasks.length) {
    await upsertTasks(userId, tasks);
    state.markTasksSynced(tasks.map((t) => ({ id: t.id, updatedAt: t.updatedAt })));
  }
  if (notes.length) {
    await upsertNotes(userId, notes);
    state.markNotesSynced(notes.map((n) => ({ id: n.id, updatedAt: n.updatedAt })));
  }
  return { tasks: tasks.length, notes: notes.length };
}

export async function registerDevice(userId: string, expoPushToken: string): Promise<void> {
  const client = requireSupabase();
  const id = await getDeviceId();
  const { error } = await client.from('devices').upsert(
    {
      id,
      user_id: userId,
      expo_push_token: expoPushToken,
      platform: Platform.OS,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,id' },
  );
  if (error) throw error;
}

export async function unregisterDevice(userId: string): Promise<void> {
  const client = requireSupabase();
  const id = await getDeviceId();
  const { error } = await client.from('devices').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}

/**
 * Align the server-side push token with the current session/settings.
 * Best-effort: never blocks sync, and no-ops when signed out or unconfigured.
 */
export async function refreshPushRegistration(): Promise<void> {
  try {
    const { session } = useCloud.getState();
    if (!session) return;
    if (!useStore.getState().settings.notifications) {
      await unregisterDevice(session.user.id);
      return;
    }
    const registration = await registerForPushToken();
    if (registration.status === 'granted' && registration.token) {
      await registerDevice(session.user.id, registration.token);
    }
  } catch {
    /* device registration is best-effort */
  }
}

/**
 * Fire-and-forget push to the user's other devices when new tasks are
 * created. The edge function uses the service role and excludes this device.
 */
export async function notifyOtherDevices(titles: string[]): Promise<void> {
  if (!titles.length) return;
  try {
    const client = requireSupabase();
    const deviceId = await getDeviceId();
    await client.functions.invoke('notify-change', {
      body: { titles: titles.slice(0, 3), deviceId },
    });
  } catch {
    /* push is best-effort; never block sync on it */
  }
}
