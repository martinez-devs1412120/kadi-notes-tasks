import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { rescheduleReminders } from '@/lib/notifications';
import { useStore } from '@/store/useStore';

/**
 * Keeps scheduled local notifications in sync with tasks, snoozes, the alarm
 * sound and vibration. Debounced so editing a task is cheap.
 */
export function useReminderScheduler(): void {
  const hydrated = useStore((s) => s.hydrated);
  const tasks = useStore((s) => s.tasks);
  const snoozes = useStore((s) => s.snoozes);
  const enabled = useStore((s) => s.settings.notifications);
  const sound = useStore((s) => s.settings.sound);
  const alarmSound = useStore((s) => s.settings.alarmSound);
  const vibration = useStore((s) => s.settings.vibration);
  const customAlarmUri = useStore((s) => s.settings.customAlarmUri);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void rescheduleReminders(
        tasks,
        snoozes,
        enabled,
        sound,
        alarmSound,
        vibration,
        customAlarmUri,
      );
    }, 500);
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [alarmSound, customAlarmUri, enabled, hydrated, snoozes, sound, tasks, vibration]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const current = useStore.getState();
      void rescheduleReminders(
        current.tasks,
        current.snoozes,
        current.settings.notifications,
        current.settings.sound,
        current.settings.alarmSound,
        current.settings.vibration,
        current.settings.customAlarmUri,
      );
    });
    return () => subscription.remove();
  }, []);

  // If the app is left open past midnight, extend the repeating horizon and
  // keep doing so for every following day.
  useEffect(() => {
    if (!hydrated) return;
    let timer: ReturnType<typeof setTimeout>;
    const reschedule = () => {
      const current = useStore.getState();
      void rescheduleReminders(
        current.tasks,
        current.snoozes,
        current.settings.notifications,
        current.settings.sound,
        current.settings.alarmSound,
        current.settings.vibration,
        current.settings.customAlarmUri,
      );
    };
    const scheduleMidnight = () => {
      const midnight = new Date();
      midnight.setHours(24, 0, 5, 0);
      timer = setTimeout(() => {
        reschedule();
        scheduleMidnight();
      }, Math.max(1_000, midnight.getTime() - Date.now()));
    };
    scheduleMidnight();
    return () => clearTimeout(timer);
  }, [hydrated]);
}
