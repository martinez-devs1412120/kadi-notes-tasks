import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { Fab } from '@/components/ui/Fab';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { EmptyState } from '@/components/ui/EmptyState';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SectionLabel } from '@/components/ui/Panel';
import { Chip } from '@/components/ui/Chip';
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
import { refreshPushRegistration } from '@/lib/sync';
import { countOverdue, instancesOn, isInstanceDone } from '@/lib/tasks';
import { FONTS, RADIUS, shadow } from '@/lib/theme';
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
        void refreshPushRegistration();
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
        <BrandHeader
          subtitle={now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          right={
            <IconButton
              name="sliders"
              label="Settings"
              onPress={() => router.push('/settings')}
            />
          }
        />

        <View style={[styles.hero, { backgroundColor: t.panel }]}>
          <View style={styles.heroLeft}>
            <AppText variant="bodyStrong" color={t.panelMuted}>
              {greeting(now)}
            </AppText>
            <View style={styles.heroDate}>
              <AppText
                variant="number"
                color={t.panelInk}
                style={{ fontSize: 58, lineHeight: 60 }}>
                {now.getDate()}
              </AppText>
              <AppText
                color={t.accent}
                style={styles.heroMonth}>
                {month}
              </AppText>
            </View>
            <View style={styles.heroSub}>
              <AppText variant="small" color={t.accent} style={{ fontFamily: FONTS.bold }}>
                {doneCount} of {inst.length}
              </AppText>
              <AppText variant="small" color={t.panelMuted}>
                {' done · '}
                {weekday}
              </AppText>
            </View>
          </View>
          {inst.length > 0 ? (
            <ProgressRing pct={pct} accent={t.accent} ink={t.panelInk} />
          ) : null}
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
              { backgroundColor: t.warnTint, opacity: pressed ? 0.8 : 1 },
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
              { backgroundColor: t.dangerTint, opacity: pressed ? 0.8 : 1 },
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
              { backgroundColor: t.surface, borderColor: t.line, opacity: pressed ? 0.85 : 1 },
              shadow,
            ]}>
            <View style={[styles.nextBar, { backgroundColor: t.accent }]} />
            <View style={{ flex: 1 }}>
              <AppText variant="label" color={t.ink3}>
                NEXT UP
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: 22,
    borderRadius: 22,
    marginTop: 4,
  },
  heroLeft: { flex: 1 },
  heroDate: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 6 },
  heroMonth: {
    fontFamily: FONTS.extra,
    fontSize: 17,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  heroSub: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  rangeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: RADIUS.sm,
    marginTop: 14,
  },
  reminderNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    marginTop: 14,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    paddingVertical: 14,
    paddingRight: 16,
    paddingLeft: 0,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  nextBar: { width: 4, alignSelf: 'stretch', borderTopLeftRadius: 4, borderBottomLeftRadius: 4, marginRight: 4 },
});
