import NetInfo from '@react-native-community/netinfo';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  pullRemote,
  pushAll,
  pushDirty,
  notifyOtherDevices,
  refreshPushRegistration,
} from '@/lib/sync';
import { rowToNote, rowToTask, type NoteRow, type TaskRow } from '@/lib/sync-rows';
import { isCloudConfigured, supabase } from '@/lib/supabase';
import { useCloud } from '@/store/useCloud';
import { useStore } from '@/store/useStore';

/**
 * Auth bootstrap, initial merge, realtime subscription and a debounced
 * offline outbox flush. No-ops completely in local-only mode.
 */
export function useCloudSync(): void {
  const hydrated = useStore((s) => s.hydrated);
  const notificationsEnabled = useStore((s) => s.settings.notifications);
  const session = useCloud((s) => s.session);
  const sessionId = session?.user.id ?? null;
  const setSession = useCloud((s) => s.setSession);
  const setReady = useCloud((s) => s.setReady);
  const setStatus = useCloud((s) => s.setStatus);
  const markSynced = useCloud((s) => s.markSynced);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);
  const flushAgain = useRef(false);
  const syncedFor = useRef<string | null>(null);

  const flushNow = useCallback(
    async (userId: string) => {
      if (flushing.current) {
        flushAgain.current = true;
        return;
      }
      flushing.current = true;
      try {
        do {
          flushAgain.current = false;
          await pushDirty(userId);
          const state = useStore.getState();
          if (state.notifyTaskIds.length) {
            const ids = state.notifyTaskIds;
            if (state.settings.pushSync) {
              const titles = ids
                .map((id) => state.tasks.find((t) => t.id === id && !t.deletedAt)?.title)
                .filter((value): value is string => !!value);
              await notifyOtherDevices(titles);
            }
            // Drop the outbox either way: with push disabled these are opted
            // out, and notifyOtherDevices already treats delivery as best-effort.
            state.clearNotifyTasks(ids);
          }
          markSynced();
        } while (flushAgain.current);
      } catch (error) {
        setStatus('error', error instanceof Error ? error.message : 'Sync failed.');
      } finally {
        flushing.current = false;
      }
    },
    [markSynced, setStatus],
  );

  const scheduleFlush = useCallback(
    (userId: string) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        void flushNow(userId);
      }, 800);
    },
    [flushNow],
  );

  // Keep the Supabase session in our store (it persists itself in AsyncStorage).
  useEffect(() => {
    if (!supabase) {
      setReady(true);
      setStatus('local');
      return;
    }
    let alive = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        setSession(data.session);
        setReady(true);
      })
      .catch((error) => {
        if (!alive) return;
        setStatus('error', error instanceof Error ? error.message : 'Could not restore session.');
        setReady(true);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) {
        setStatus('signed-out');
      }
    });

    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [setReady, setSession, setStatus]);

  // Initial merge after sign-in (and after local hydration).
  useEffect(() => {
    if (!supabase || !hydrated || !sessionId) return;
    if (syncedFor.current === sessionId) return;
    syncedFor.current = sessionId;
    let cancelled = false;

    (async () => {
      setStatus('syncing');
      try {
        await pullRemote(sessionId);
        await pushAll(sessionId);
        await refreshPushRegistration();
        if (!cancelled) markSynced();
      } catch (error) {
        if (syncedFor.current === sessionId) syncedFor.current = null;
        if (!cancelled) {
          setStatus('error', error instanceof Error ? error.message : 'Initial sync failed.');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (syncedFor.current === sessionId) syncedFor.current = null;
    };
  }, [hydrated, markSynced, sessionId, setStatus]);

  // Realtime: merge other-device changes as they happen.
  useEffect(() => {
    if (!supabase || !sessionId) return;
    const client = supabase;
    const channel = client
      .channel(`kadi-sync:${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${sessionId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') return;
          const row = payload.new as TaskRow;
          if (row?.id) useStore.getState().upsertRemote([rowToTask(row)], []);
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes', filter: `user_id=eq.${sessionId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') return;
          const row = payload.new as NoteRow;
          if (row?.id) useStore.getState().upsertRemote([], [rowToNote(row)]);
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [sessionId]);

  // Local writes -> debounced outbox flush.
  useEffect(() => {
    if (!sessionId) return;
    const unsubscribe = useStore.subscribe((state, previous) => {
      const dirtyChanged =
        state.dirtyTaskIds !== previous.dirtyTaskIds ||
        state.dirtyNoteIds !== previous.dirtyNoteIds ||
        state.notifyTaskIds !== previous.notifyTaskIds;
      if (!dirtyChanged) return;
      const hasWork =
        state.dirtyTaskIds.length > 0 ||
        state.dirtyNoteIds.length > 0 ||
        state.notifyTaskIds.length > 0;
      if (hasWork) scheduleFlush(sessionId);
    });
    return () => {
      unsubscribe();
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [scheduleFlush, sessionId]);

  // Permission/settings changes -> (re)register or remove this device.
  useEffect(() => {
    if (!supabase || !sessionId) return;
    void refreshPushRegistration();
  }, [notificationsEnabled, sessionId]);

  // Token rollover can happen while the app is running.
  useEffect(() => {
    if (!supabase || !sessionId) return;
    const subscription = Notifications.addPushTokenListener(() => {
      void refreshPushRegistration();
    });
    return () => subscription.remove();
  }, [sessionId]);

  // Foreground / reconnect: pull changes and flush anything queued offline.
  useEffect(() => {
    if (!sessionId) return;
    const refresh = () => {
      void (async () => {
        try {
          await pullRemote(sessionId);
          await refreshPushRegistration();
          await flushNow(sessionId);
        } catch (error) {
          setStatus('error', error instanceof Error ? error.message : 'Sync failed.');
        }
      })();
    };
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const network = NetInfo.addEventListener((state) => {
      if (state.isConnected) refresh();
    });
    return () => {
      appState.remove();
      network();
    };
  }, [flushNow, sessionId, setStatus]);

  // Auto-refresh tokens only while foregrounded.
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isCloudConfigured) {
      setStatus('local');
    }
  }, [setStatus]);
}
