export type Priority = 'high' | 'medium' | 'low';
export type Repeat = 'none' | 'daily';
export type ThemeMode = 'system' | 'light' | 'dark';
export type VibrationMode = 'off' | 'light' | 'medium' | 'strong';
export type AlarmSoundId = 'classic' | 'chime' | 'pulse';
export type ColorId =
  | 'violet'
  | 'blue'
  | 'cyan'
  | 'green'
  | 'lime'
  | 'amber'
  | 'orange'
  | 'rose';

export interface Task {
  id: string;
  title: string;
  desc: string;
  /** Local calendar date "YYYY-MM-DD". */
  date: string;
  /** Local wall-clock time "HH:MM". */
  time: string;
  priority: Priority;
  remindBefore: number;
  /** Ring the full-screen alarm at the task time. Older tasks default to on. */
  alarm?: boolean;
  repeat: Repeat;
  color: ColorId;
  createdAt: string;
  done: boolean;
  doneAt: string | null;
  /** For daily tasks: date -> completion timestamp. */
  completions: Record<string, string>;
  updatedAt: string;
  /** Soft delete keeps deleted rows recoverable in backups. */
  deletedAt: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Settings {
  sound: boolean;
  notifications: boolean;
  theme: ThemeMode;
  vibration: VibrationMode;
  alarmSound: AlarmSoundId;
  /** Copied into Kadi's document folder so it survives cache cleanup. */
  customAlarmUri: string | null;
  customAlarmName: string | null;
}

export interface DayInstance {
  task: Task;
  date: string;
}

export type TaskFilter = 'today' | 'upcoming' | 'overdue' | 'done' | 'all';

export interface BackupFile {
  app: 'kadi';
  version: 1;
  exportedAt: string;
  tasks: Task[];
  notes: Note[];
  settings: Settings;
}

export type ToastStage = 'upcoming' | 'due' | 'snooze';

export interface Toast {
  id: string;
  stage: ToastStage;
  title: string;
  sub: string;
  taskId: string;
  date: string;
}
