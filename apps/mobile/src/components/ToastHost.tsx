import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { isInstanceDone } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import type { Toast } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useToasts } from '@/store/useToasts';

import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

export function ToastHost() {
  const toasts = useToasts((s) => s.toasts);
  if (!toasts.length) return null;
  return (
    <ToastStack toasts={toasts} />
  );
}

function ToastStack({ toasts }: { toasts: Toast[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 6 }]}>
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </View>
  );
}

const STAGE_LABEL: Record<Toast['stage'], string> = {
  upcoming: 'COMING UP',
  due: 'DUE NOW',
  snooze: 'SNOOZED',
};

function ToastCard({ toast }: { toast: Toast }) {
  const t = useTheme();
  const dismiss = useToasts((s) => s.dismiss);
  const toggleTask = useStore((s) => s.toggleTask);
  const setSnooze = useStore((s) => s.setSnooze);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), 12_000);
    return () => clearTimeout(timer);
  }, [dismiss, toast.id]);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: t.panel,
          borderColor: t.ink,
          borderTopWidth: 3,
          borderTopColor: t.accent,
        },
      ]}>
      <View style={styles.top}>
        <View style={styles.labelRow}>
          <Icon name={toast.stage === 'snooze' ? 'clock' : 'bell'} size={12} color={t.accent} />
          <AppText variant="label" color={t.accent}>
            {STAGE_LABEL[toast.stage]}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss reminder"
          hitSlop={10}
          onPress={() => dismiss(toast.id)}>
          <Icon name="x" size={15} color={t.panelMuted} />
        </Pressable>
      </View>
      <AppText variant="subtitle" color={t.panelInk} numberOfLines={2} style={styles.title}>
        {toast.title}
      </AppText>
      {toast.sub ? (
        <AppText variant="small" color={t.panelMuted} numberOfLines={2}>
          {toast.sub}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const task = useStore.getState().tasks.find((t) => t.id === toast.taskId);
            if (task && !isInstanceDone(task, toast.date)) {
              toggleTask(toast.taskId, toast.date);
            }
            dismiss(toast.id);
          }}
          style={({ pressed }) => [
            styles.action,
            styles.done,
            { backgroundColor: t.accent, opacity: pressed ? 0.8 : 1 },
          ]}>
          <Icon name="check" size={13} color={t.onAccent} />
          <AppText variant="tiny" color={t.onAccent} style={{ fontFamily: FONTS.bold }}>
            Done
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setSnooze(toast.taskId, toast.date, new Date(Date.now() + 5 * 60_000).toISOString());
            dismiss(toast.id);
          }}
          style={({ pressed }) => [
            styles.action,
            { borderColor: 'rgba(242,239,228,0.25)', opacity: pressed ? 0.7 : 1 },
          ]}>
          <Icon name="clock" size={13} color={t.panelInk} />
          <AppText variant="tiny" color={t.panelInk} style={{ fontFamily: FONTS.bold }}>
            Snooze 5m
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    gap: 10,
    zIndex: 100,
  },
  card: {
    borderRadius: 0,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 16, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  done: { borderWidth: 1, borderColor: 'transparent' },
});
