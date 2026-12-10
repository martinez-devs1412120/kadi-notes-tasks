import { create } from 'zustand';

export interface AlarmEvent {
  id: string;
  taskId?: string;
  date?: string;
  title: string;
  body: string;
  stage: 'due' | 'snooze' | 'test';
  /** True when the Android foreground service owns audio/vibration. */
  native?: boolean;
}

interface AlarmState {
  alarm: AlarmEvent | null;
  ring: (event: Omit<AlarmEvent, 'id'> & { id?: string }) => void;
  dismiss: () => void;
}

/**
 * A single full-screen alarm at a time. Foreground due/snooze notifications
 * open this instead of a passive toast; the OS notification still fires when
 * Kadi is backgrounded or closed.
 */
export const useAlarm = create<AlarmState>((set) => ({
  alarm: null,
  ring: (event) =>
    set({
      alarm: {
        ...event,
        id: event.id || `alarm-${Date.now()}`,
      },
    }),
  dismiss: () => set({ alarm: null }),
}));
