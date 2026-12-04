import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_SETTINGS } from '@/lib/backup';
import { pruneSnoozes, snoozeKey } from '@/lib/reminder-plan';
import { mergeById, toggleInstance } from '@/lib/tasks';
import type { Note, Settings, Task } from '@/lib/types';
import { uid } from '@/lib/uid';

interface SyncedRef {
  id: string;
  updatedAt: string;
}

interface State {
  hydrated: boolean;
  tasks: Task[];
  notes: Note[];
  settings: Settings;
  snoozes: Record<string, string>;
  dirtyTaskIds: string[];
  dirtyNoteIds: string[];
  /** Newly created tasks that should push to the user's other devices. */
  notifyTaskIds: string[];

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
  upsertRemote: (tasks: Task[], notes: Note[]) => void;
  markTasksSynced: (refs: SyncedRef[]) => void;
  markNotesSynced: (refs: SyncedRef[]) => void;
  clearNotifyTasks: (ids: string[]) => void;
}

const nowIso = () => new Date().toISOString();
const addId = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      hydrated: false,
      tasks: [],
      notes: [],
      settings: { ...DEFAULT_SETTINGS },
      snoozes: {},
      dirtyTaskIds: [],
      dirtyNoteIds: [],
      notifyTaskIds: [],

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
          dirtyTaskIds: addId(state.dirtyTaskIds, next.id),
          notifyTaskIds: isNew ? addId(state.notifyTaskIds, next.id) : state.notifyTaskIds,
        });
      },

      deleteTask: (id) => {
        const state = get();
        const stamp = nowIso();
        set({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, deletedAt: stamp, updatedAt: stamp } : t,
          ),
          dirtyTaskIds: addId(state.dirtyTaskIds, id),
          notifyTaskIds: state.notifyTaskIds.filter((x) => x !== id),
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
          dirtyTaskIds: addId(state.dirtyTaskIds, id),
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
          dirtyNoteIds: addId(state.dirtyNoteIds, next.id),
        });
      },

      deleteNote: (id) => {
        const state = get();
        const stamp = nowIso();
        set({
          notes: state.notes.map((n) =>
            n.id === id ? { ...n, deletedAt: stamp, updatedAt: stamp } : n,
          ),
          dirtyNoteIds: addId(state.dirtyNoteIds, id),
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
          dirtyTaskIds: importedTasks.map((t) => t.id),
          dirtyNoteIds: importedNotes.map((n) => n.id),
          notifyTaskIds: [],
        });
      },

      upsertRemote: (tasks, notes) => {
        const state = get();
        const mergedTasks = mergeById(state.tasks, tasks);
        const mergedNotes = mergeById(state.notes, notes);
        if (!mergedTasks.changed && !mergedNotes.changed) return;
        set({
          tasks: mergedTasks.items,
          notes: mergedNotes.items,
        });
      },

      markTasksSynced: (refs) => {
        const state = get();
        const sent = new Map(refs.map((r) => [r.id, r.updatedAt]));
        set({
          dirtyTaskIds: state.dirtyTaskIds.filter((id) => {
            const task = state.tasks.find((t) => t.id === id);
            return !!task && sent.get(id) !== task.updatedAt;
          }),
        });
      },

      markNotesSynced: (refs) => {
        const state = get();
        const sent = new Map(refs.map((r) => [r.id, r.updatedAt]));
        set({
          dirtyNoteIds: state.dirtyNoteIds.filter((id) => {
            const note = state.notes.find((n) => n.id === id);
            return !!note && sent.get(id) !== note.updatedAt;
          }),
        });
      },

      clearNotifyTasks: (ids) =>
        set({ notifyTaskIds: get().notifyTaskIds.filter((id) => !ids.includes(id)) }),
    }),
    {
      name: 'kadi-mobile-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        notes: state.notes,
        settings: state.settings,
        snoozes: state.snoozes,
        dirtyTaskIds: state.dirtyTaskIds,
        dirtyNoteIds: state.dirtyNoteIds,
        notifyTaskIds: state.notifyTaskIds,
      }),
    },
  ),
);

export const newTaskId = () => uid();

export const selectLiveTasks = (state: State) => state.tasks.filter((t) => !t.deletedAt);
export const selectLiveNotes = (state: State) => state.notes.filter((n) => !n.deletedAt);
