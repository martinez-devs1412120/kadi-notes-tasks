import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Panel';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { addDays, dateToISO, fmtTime12, greeting, monthLabel, timeUntil, todayStr } from '@/lib/datetime';
import {
  getPermissionState,
  requestPermission,
  rescheduleFromStore,
  type PermissionState,
} from '@/lib/notifications';
import { countOverdue, instancesOn, isInstanceDone } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import type { DayInstance, Task } from '@/lib/types';
import { useStore } from '@/store/useStore';

type Range = 'today' | 'tomorrow' | 'all';

const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'all', label: 'All' },
];

export default function TodayScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const notifications = useStore((s) => s.settings.notifications);
  const [range, setRange] = useState<Range>('today');
  const [permission, setPermission] = useState<PermissionState | null>(null);

  const refreshPermission = useCallback(() => {
    getPermissionState()
      .then(setPermission)
      .catch(() => setPermission(null));
  }, []);

  useFocusEffect(refreshPermission);

  const enableReminders = async () => {
    try {
      const next = await requestPermission();
      setPermission(next);
      if (next.granted) {
        await rescheduleFromStore();
        return;
      }
      if (!next.canAskAgain) {
        Alert.alert(
          'Notifications are blocked',
          'Allow Kadi notifications in your device settings to get task reminders.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open settings', onPress: () => void Linking.openSettings() },
          ],
        );
      }
    } catch (error) {
      Alert.alert(
        'Could not enable reminders',
        error instanceof Error ? error.message : 'Try again from Settings.',
      );
    }
  };

  const now = useNow();
  const today = todayStr(now);
  const tomorrow = addDays(today, 1);

  const inst = instancesOn(tasks, today);
  const doneCount = inst.filter(({ task }) => isInstanceDone(task, today)).length;
  const pct = inst.length ? Math.round((doneCount / inst.length) * 100) : 0;
  const overdueTotal = countOverdue(tasks, now);

  const upcoming = inst.find(({ task }) => {
    if (isInstanceDone(task, today)) return false;
    const due = dateToISO(today, task.time);
    return !!due && due > now;
  });

  const list: DayInstance[] = (() => {
    if (range === 'today') return inst;
    if (range === 'tomorrow') return instancesOn(tasks, tomorrow);
    const later = tasks
      .filter((task) => !task.deletedAt && task.repeat !== 'daily' && task.date > tomorrow)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .map((task) => ({ task, date: task.date }));
    return [...inst, ...instancesOn(tasks, tomorrow), ...later];
  })();

  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
  const month = monthLabel(now.getFullYear(), now.getMonth()).split(' ')[0];

  const openTask = (task: Task) => router.push(`/task/${task.id}`);

  return (
    <View style={styles.root}>
      <Screen>
        <BrandHeader />

        <View
          style={[
            styles.hero,
            {
              backgroundColor: t.panel,
              borderColor: t.ink,
              borderTopColor: t.accent,
            },
          ]}>
          <View style={styles.heroTop}>
            <AppText variant="micro" color={t.panelMuted} uppercase>
              Local dashboard
            </AppText>
            <AppText variant="micro" color={t.accent} uppercase>
              {weekday.slice(0, 3)} · {month}
            </AppText>
          </View>

          <View style={styles.heroMain}>
            <View style={styles.heroLeft}>
              <AppText variant="small" color={t.panelMuted}>
                {greeting(now)}
              </AppText>
              <View style={styles.heroDate}>
                <AppText
                  variant="number"
                  color={t.panelInk}
                  style={{ fontSize: 56, lineHeight: 58 }}>
                  {now.getDate()}
                </AppText>
                <AppText color={t.accent} style={styles.heroMonth}>
                  {month}
                </AppText>
              </View>
              <AppText variant="tiny" color={t.panelMuted}>
                {doneCount} of {inst.length} completed
              </AppText>
            </View>
            <ProgressRing pct={pct} accent={t.accent} ink={t.panelInk} />
          </View>

          <View style={[styles.heroFoot, { borderTopColor: 'rgba(237, 234, 228, 0.22)' }]}>
            <View style={styles.mini}>
              <AppText variant="subtitle" color={t.panelInk}>
                {doneCount}
              </AppText>
              <AppText variant="micro" color={t.panelMuted} uppercase>
                Done
              </AppText>
            </View>
            <View style={[styles.mini, styles.miniDivider, { borderLeftColor: 'rgba(237, 234, 228, 0.22)' }]}>
              <AppText variant="subtitle" color={t.panelInk}>
                {Math.max(0, inst.length - doneCount)}
              </AppText>
              <AppText variant="micro" color={t.panelMuted} uppercase>
                Open
              </AppText>
            </View>
            <View style={[styles.mini, styles.miniDivider, { borderLeftColor: 'rgba(237, 234, 228, 0.22)' }]}>
              <AppText variant="subtitle" color={overdueTotal > 0 ? t.accent : t.panelInk}>
                {overdueTotal}
              </AppText>
              <AppText variant="micro" color={t.panelMuted} uppercase>
                Overdue
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.rangeRow}>
          {RANGES.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              active={range === item.id}
              onPress={() => setRange(item.id)}
            />
          ))}
        </View>

        {notifications && permission && !permission.granted ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void enableReminders()}
            style={({ pressed }) => [
              styles.reminderNotice,
              {
                backgroundColor: t.warnTint,
                borderColor: t.warn,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Icon name="bell-off" size={15} color={t.warn} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" color={t.warn}>
                Turn on task reminders
              </AppText>
              <AppText variant="tiny" color={t.warn} style={{ marginTop: 1 }}>
                Allow notifications so alarms can fire while the app is closed.
              </AppText>
            </View>
            <Icon name="chevron-right" size={15} color={t.warn} />
          </Pressable>
        ) : null}

        {overdueTotal > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/tasks')}
            style={({ pressed }) => [
              styles.notice,
              {
                backgroundColor: t.dangerTint,
                borderColor: t.danger,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Icon name="alert-circle" size={15} color={t.danger} />
            <AppText variant="bodyStrong" color={t.danger}>
              {overdueTotal} overdue task{overdueTotal > 1 ? 's' : ''} — review
            </AppText>
          </Pressable>
        ) : null}

        {upcoming && range !== 'tomorrow' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => openTask(upcoming.task)}
            style={({ pressed }) => [
              styles.next,
              {
                backgroundColor: t.surface,
                borderColor: t.ink,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View style={[styles.nextBar, { backgroundColor: t.accent }]} />
            <View style={{ flex: 1 }}>
              <AppText variant="label" color={t.ink2} uppercase>
                Next up
              </AppText>
              <AppText variant="subtitle" numberOfLines={1} style={{ marginTop: 2 }}>
                {upcoming.task.title}
              </AppText>
              <AppText variant="small" color={t.ink2} style={{ marginTop: 1 }}>
                {timeUntil(dateToISO(upcoming.date, upcoming.task.time) || now, now)} ·{' '}
                {fmtTime12(upcoming.task.time)}
              </AppText>
            </View>
            <AppText variant="time" color={t.ink3}>
              {upcoming.task.repeat === 'daily' ? 'daily' : ''}
            </AppText>
          </Pressable>
        ) : null}

        <SectionLabel>
          Schedule — {range === 'all' ? 'upcoming' : range}
        </SectionLabel>

        {list.length === 0 ? (
          <EmptyState
            message={
              range === 'today'
                ? 'No tasks scheduled today.'
                : range === 'tomorrow'
                  ? 'Nothing scheduled for tomorrow yet.'
                  : 'No upcoming tasks.'
            }
          />
        ) : (
          list.map(({ task, date }) => (
            <TaskRow
              key={`${task.id}|${date}`}
              task={task}
              date={date}
              showDate={range !== 'today'}
              onToggle={(item, day) => toggleTask(item.id, day)}
              onPress={openTask}
            />
          ))
        )}
      </Screen>

      <Fab onPress={() => router.push('/task/new')} label="New task" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    borderWidth: 1,
    borderTopWidth: 3,
    borderRadius: 0,
    padding: 16,
    marginTop: 2,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
  },
  heroMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  heroLeft: { flex: 1 },
  heroDate: { flexDirection: 'row', alignItems: 'baseline', gap: 9, marginTop: 2 },
  heroMonth: {
    fontFamily: FONTS.extra,
    fontSize: 16,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  heroFoot: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  mini: { flex: 1, gap: 1 },
  miniDivider: { borderLeftWidth: 1, paddingLeft: 12 },
  rangeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 0,
    borderWidth: 1,
    marginTop: 14,
  },
  reminderNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 0,
    borderWidth: 1,
    marginTop: 14,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    paddingVertical: 13,
    paddingRight: 14,
    paddingLeft: 0,
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
  },
  nextBar: { width: 4, alignSelf: 'stretch', marginRight: 2 },
});
