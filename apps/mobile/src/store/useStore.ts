import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_SETTINGS, normalizeSettings } from '@/lib/backup';
import { pruneSnoozes, snoozeKey } from '@/lib/reminder-plan';
import { toggleInstance } from '@/lib/tasks';
import type { Note, Settings, Task } from '@/lib/types';
import { uid } from '@/lib/uid';

interface State {
  hydrated: boolean;
  tasks: Task[];
  notes: Note[];
  settings: Settings;
  snoozes: Record<string, string>;

  setHydrated: (value: boolean) => void;
  saveTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string, date: string) => void;
  saveNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setSnooze: (taskId: string, date: string, untilIso: string) => void;
  clearSnooze: (taskId: string, date: string) => void;
  pruneTaskSnoozes: (taskId: string) => void;
  importData: (tasks: Task[], notes: Note[], settings: Settings) => void;
}

const nowIso = () => new Date().toISOString();

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      hydrated: false,
      tasks: [],
      notes: [],
      settings: { ...DEFAULT_SETTINGS },
      snoozes: {},

      setHydrated: (value) => set({ hydrated: value }),

      saveTask: (task) => {
        const state = get();
        const isNew = !state.tasks.some((t) => t.id === task.id);
        const stamp = nowIso();
        const next: Task = {
          ...task,
          createdAt: task.createdAt || stamp,
          updatedAt: stamp,
          deletedAt: null,
        };
        set({
          tasks: isNew
            ? [...state.tasks, next]
            : state.tasks.map((t) => (t.id === next.id ? next : t)),
        });
      },

      deleteTask: (id) => {
        const state = get();
        const stamp = nowIso();
        set({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, deletedAt: stamp, updatedAt: stamp } : t,
          ),
        });
      },

      toggleTask: (id, date) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === id);
        if (!task) return;
        const next = toggleInstance(task, date);
        const snoozes = { ...state.snoozes };
        if (next.repeat === 'daily' ? !!next.completions[date] : next.done) {
          delete snoozes[snoozeKey(id, date)];
        }
        set({
          tasks: state.tasks.map((t) => (t.id === id ? next : t)),
          snoozes,
        });
      },

      saveNote: (note) => {
        const state = get();
        const isNew = !state.notes.some((n) => n.id === note.id);
        const stamp = nowIso();
        const next: Note = {
          ...note,
          createdAt: note.createdAt || stamp,
          updatedAt: stamp,
          deletedAt: null,
        };
        set({
          notes: isNew
            ? [next, ...state.notes]
            : state.notes.map((n) => (n.id === next.id ? next : n)),
        });
      },

      deleteNote: (id) => {
        const state = get();
        const stamp = nowIso();
        set({
          notes: state.notes.map((n) =>
            n.id === id ? { ...n, deletedAt: stamp, updatedAt: stamp } : n,
          ),
        });
      },

      setSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),

      setSnooze: (taskId, date, untilIso) =>
        set({ snoozes: { ...get().snoozes, [snoozeKey(taskId, date)]: untilIso } }),

      clearSnooze: (taskId, date) => {
        const snoozes = { ...get().snoozes };
        delete snoozes[snoozeKey(taskId, date)];
        set({ snoozes });
      },

      pruneTaskSnoozes: (taskId) => {
        const next = pruneSnoozes(get().snoozes, taskId);
        if (next !== get().snoozes) set({ snoozes: next });
      },

      importData: (tasks, notes, settings) => {
        const stamp = nowIso();
        const importedTasks = tasks.map((t) => ({
          ...t,
          updatedAt: stamp,
          deletedAt: t.deletedAt || null,
        }));
        const importedNotes = notes.map((n) => ({
          ...n,
          updatedAt: stamp,
          deletedAt: n.deletedAt || null,
        }));
        set({
          tasks: importedTasks,
          notes: importedNotes,
          settings,
          snoozes: {},
        });
      },
    }),
    {
      name: 'kadi-mobile-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      // Older installs only stored sound/notifications. Fill in the newer
      // appearance and alarm preferences instead of leaving them undefined.
      migrate: (persisted) => {
        const state = (persisted || {}) as Partial<State>;
        return {
          ...state,
          settings: normalizeSettings(state.settings),
        } as State;
      },
      merge: (persisted, current) => {
        const state = (persisted || {}) as Partial<State>;
        return {
          ...current,
          ...state,
          settings: normalizeSettings(state.settings),
        };
      },
      partialize: (state) => ({
        tasks: state.tasks,
        notes: state.notes,
        settings: state.settings,
        snoozes: state.snoozes,
      }),
    },
  ),
);

export const newTaskId = () => uid();

export const selectLiveTasks = (state: State) => state.tasks.filter((t) => !t.deletedAt);
export const selectLiveNotes = (state: State) => state.notes.filter((n) => !n.deletedAt);
