import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

export type CloudStatus = 'local' | 'signed-out' | 'syncing' | 'synced' | 'error';

interface CloudState {
  ready: boolean;
  session: Session | null;
  status: CloudStatus;
  message: string | null;
  lastSyncedAt: string | null;
  setReady: (ready: boolean) => void;
  setSession: (session: Session | null) => void;
  setStatus: (status: CloudStatus, message?: string | null) => void;
  markSynced: () => void;
}

export const useCloud = create<CloudState>((set) => ({
  ready: false,
  session: null,
  status: 'local',
  message: null,
  lastSyncedAt: null,
  setReady: (ready) => set({ ready }),
  setSession: (session) =>
    set((state) => {
      // Token refreshes emit a new session for the same user. Keep the current
      // status instead of flashing "Syncing…" until the next real sync.
      if (session && state.session?.user.id === session.user.id) {
        return { session };
      }
      return {
        session,
        status: session ? 'syncing' : 'signed-out',
        message: null,
      };
    }),
  setStatus: (status, message = null) => set({ status, message }),
  markSynced: () => set({ status: 'synced', message: null, lastSyncedAt: new Date().toISOString() }),
}));
