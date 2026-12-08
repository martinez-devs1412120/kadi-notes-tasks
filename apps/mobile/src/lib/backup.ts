// Backup import/export. Backup files are untrusted: shape-validate and coerce
// everything before it reaches state, so a malformed file can't crash the UI.

import { isDateStr, isTimeStr } from './datetime';
import { COLOR_IDS } from './palette';
import { PRIORITIES, REMIND_OPTIONS } from './tasks';
import type {
  AlarmSoundId,
  BackupFile,
  Note,
  Settings,
  Task,
  ThemeMode,
  VibrationMode,
} from './types';

const MAX_TASKS = 2000;
const MAX_NOTES = 1000;
const PRIORITY_IDS = Object.keys(PRIORITIES);
const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];
const VIBRATION_MODES: VibrationMode[] = ['off', 'light', 'medium', 'strong'];
const ALARM_SOUNDS: AlarmSoundId[] = ['classic', 'chime', 'pulse'];

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  notifications: true,
  theme: 'system',
  vibration: 'medium',
  alarmSound: 'classic',
  customAlarmUri: null,
  customAlarmName: null,
};

function str(value: unknown, max: number, fallback = ''): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

function isoOrNull(value: unknown): string | null {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;
}

function cleanCompletions(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (isDateStr(k) && typeof v === 'string' && !Number.isNaN(Date.parse(v))) out[k] = v;
  }
  return out;
}

export function normalizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_SETTINGS };
  const s = raw as Record<string, unknown>;
  const customAlarmUri =
    typeof s.customAlarmUri === 'string' && s.customAlarmUri.startsWith('file://')
      ? s.customAlarmUri.slice(0, 2048)
      : null;
  return {
    sound: s.sound !== false,
    notifications: s.notifications !== false,
    theme: THEME_MODES.includes(s.theme as ThemeMode)
      ? (s.theme as ThemeMode)
      : DEFAULT_SETTINGS.theme,
    vibration: VIBRATION_MODES.includes(s.vibration as VibrationMode)
      ? (s.vibration as VibrationMode)
      : DEFAULT_SETTINGS.vibration,
    alarmSound: ALARM_SOUNDS.includes(s.alarmSound as AlarmSoundId)
      ? (s.alarmSound as AlarmSoundId)
      : DEFAULT_SETTINGS.alarmSound,
    customAlarmUri,
    customAlarmName:
      customAlarmUri && typeof s.customAlarmName === 'string' && s.customAlarmName.trim()
        ? s.customAlarmName.trim().slice(0, 160)
        : null,
  };
}

export function normalizeBackup(data: unknown): {
  tasks: Task[];
  notes: Note[];
  settings: Settings;
} {
  const out = { tasks: [] as Task[], notes: [] as Note[], settings: { ...DEFAULT_SETTINGS } };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
  const root = data as Record<string, unknown>;
  const now = new Date().toISOString();
  const taskIds = new Set<string>();
  const noteIds = new Set<string>();

  if (Array.isArray(root.tasks)) {
    for (const raw of root.tasks) {
      if (out.tasks.length >= MAX_TASKS) break;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const t = raw as Record<string, unknown>;
      if (typeof t.id !== 'string' || !t.id) continue;
      const id = t.id.slice(0, 64);
      if (taskIds.has(id)) continue;
      if (typeof t.title !== 'string' || !t.title.trim()) continue;
      if (!isDateStr(str(t.date, 10)) || !isTimeStr(str(t.time, 5))) continue;
      taskIds.add(id);
      const priority = PRIORITY_IDS.includes(String(t.priority))
        ? (t.priority as Task['priority'])
        : 'medium';
      const remind = Number(t.remindBefore);
      const color = COLOR_IDS.includes(t.color as Task['color'])
        ? (t.color as Task['color'])
        : 'violet';
      out.tasks.push({
        id,
        title: t.title.trim().slice(0, 200),
        desc: str(t.desc, 2000).trim(),
        date: t.date as string,
        time: t.time as string,
        priority,
        remindBefore: REMIND_OPTIONS.includes(remind) ? remind : 10,
        alarm: t.alarm !== false,
        repeat: t.repeat === 'daily' ? 'daily' : 'none',
        color,
        createdAt: isoOrNull(t.createdAt) || now,
        done: !!t.done,
        doneAt: isoOrNull(t.doneAt),
        completions: cleanCompletions(t.completions),
        updatedAt: isoOrNull(t.updatedAt) || isoOrNull(t.createdAt) || now,
        deletedAt: isoOrNull(t.deletedAt),
      });
    }
  }

  if (Array.isArray(root.notes)) {
    for (const raw of root.notes) {
      if (out.notes.length >= MAX_NOTES) break;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const n = raw as Record<string, unknown>;
      if (typeof n.id !== 'string' || !n.id) continue;
      const id = n.id.slice(0, 64);
      if (noteIds.has(id)) continue;
      noteIds.add(id);
      out.notes.push({
        id,
        title: typeof n.title === 'string' && n.title.trim()
          ? n.title.trim().slice(0, 200)
          : 'Untitled note',
        content: str(n.content, 20000).trim(),
        createdAt: isoOrNull(n.createdAt) || now,
        updatedAt: isoOrNull(n.updatedAt) || isoOrNull(n.createdAt) || now,
        deletedAt: isoOrNull(n.deletedAt),
      });
    }
  }

  out.settings = normalizeSettings(root.settings);
  return out;
}

export function makeBackup(tasks: Task[], notes: Note[], settings: Settings): BackupFile {
  return {
    app: 'kadi',
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    notes,
    settings,
  };
}
