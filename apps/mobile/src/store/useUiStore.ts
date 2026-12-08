import { create } from 'zustand';

export interface TaskHighlight {
  taskId: string;
  date: string;
  token: number;
}

interface UiState {
  highlight: TaskHighlight | null;
  /** Date preselected by the Tasks screen; the center Add tab uses it. */
  addDate: string | null;
  focusTask: (taskId: string, date: string) => void;
  clearHighlight: () => void;
  setAddDate: (date: string | null) => void;
}

/**
 * A notification tap should bring the task into view, not open its editor.
 * The Tasks screen reads this and selects the right day filter.
 */
export const useUiStore = create<UiState>((set) => ({
  highlight: null,
  addDate: null,
  focusTask: (taskId, date) =>
    set((state) => ({
      highlight: { taskId, date, token: (state.highlight?.token || 0) + 1 },
    })),
  clearHighlight: () => set({ highlight: null }),
  setAddDate: (addDate) => set({ addDate }),
}));
