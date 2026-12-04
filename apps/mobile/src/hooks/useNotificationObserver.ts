import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  applyNotificationAction,
  notificationData,
} from '@/lib/notifications';
import type { Toast, ToastStage } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useToasts } from '@/store/useToasts';

function toastFromNotification(notification: Notifications.Notification): Toast | null {
  const data = notificationData(notification);
  if (data.app !== 'kadi' || !data.taskId || !data.date) return null;
  const task = useStore.getState().tasks.find((t) => t.id === data.taskId);
  if (!task) return null;
  const stage: ToastStage = data.snoozed
    ? 'snooze'
    : data.stage === 'upcoming'
      ? 'upcoming'
      : 'due';
  return {
    id: notification.request.identifier,
    stage,
    title: notification.request.content.title || task.title,
    sub: notification.request.content.body || '',
    taskId: task.id,
    date: data.date,
  };
}

/**
 * Foreground actionable toasts + tap/action deep links.
 * The notification handler suppresses the OS banner while active, so the
 * in-app toast is the single source of truth in the foreground.
 */
export function useNotificationObserver(): void {
  const handledInitial = useRef(false);

  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener((notification) => {
      if (AppState.currentState !== 'active') return;
      const toast = toastFromNotification(notification);
      if (toast) useToasts.getState().push(toast);
    });

    const respond = (response: Notifications.NotificationResponse) => {
      const result = applyNotificationAction(response);
      Notifications.clearLastNotificationResponse();
      if (result.type === 'open' && result.taskId) {
        setTimeout(() => {
          router.push({ pathname: '/task/[id]', params: { id: result.taskId as string } });
        }, 250);
      }
    };

    if (!handledInitial.current) {
      handledInitial.current = true;
      const last = Notifications.getLastNotificationResponse();
      if (last) respond(last);
    }

    const response = Notifications.addNotificationResponseReceivedListener(respond);
    return () => {
      received.remove();
      response.remove();
    };
  }, []);
}
