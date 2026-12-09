import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Panel';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { BrandHeader, PageTitle, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { Segmented } from '@/components/ui/Segmented';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import {
  addDays,
  dateToISO,
  fmtTime12,
  greeting,
  monthLabel,
  timeUntil,
  todayStr,
} from '@/lib/datetime';
import {
  getPermissionState,
  requestPermission,
  rescheduleFromStore,
  type PermissionState,
} from '@/lib/notifications';
import { countOverdue, filterTasks, instancesOn, isInstanceDone } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

type Range = 'today' | 'tomorrow' | 'all';

const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'all', label: 'All' },
];

const EMPTY: Record<Range, string> = {
  today: 'No tasks scheduled today.',
  tomorrow: 'Nothing scheduled for tomorrow yet.',
  all: 'No tasks yet.',
};

export default function TasksScreen() {
  const t = useTheme();
  const { ringSize } = useResponsive();
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const notifications = useStore((s) => s.settings.notifications);
  const highlight = useUiStore((s) => s.highlight);
  const clearHighlight = useUiStore((s) => s.clearHighlight);
  const setAddDate = useUiStore((s) => s.setAddDate);
  const [range, setRange] = useState<Range>('today');
  const [query, setQuery] = useState('');
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<string, number>>({});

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

  // The Add tab is shared by every tab. While the Tasks screen is focused,
  // carrying its range means Add from Tomorrow starts a task dated tomorrow.
  useFocusEffect(
    useCallback(() => {
      setAddDate(range === 'today' ? today : range === 'tomorrow' ? tomorrow : null);
      return () => setAddDate(null);
    }, [range, setAddDate, today, tomorrow]),
  );

  const inst = instancesOn(tasks, today);
  const doneCount = inst.filter(({ task }) => isInstanceDone(task, today)).length;
  const pct = inst.length ? Math.round((doneCount / inst.length) * 100) : 0;
  const overdueTotal = countOverdue(tasks, now);

  const upcoming = inst.find(({ task }) => {
    if (isInstanceDone(task, today)) return false;
    const due = dateToISO(today, task.time);
    return !!due && due > now;
  });

  const q = query.trim().toLowerCase();
  const list = range === 'all'
    ? filterTasks(tasks, 'all', query, now)
    : instancesOn(tasks, range === 'today' ? today : tomorrow).filter(
        ({ task }) =>
          !q ||
          task.title.toLowerCase().includes(q) ||
          (task.desc || '').toLowerCase().includes(q),
      );

  // A notification tap selects the right range, scrolls the card into view and
  // keeps it highlighted briefly. It never opens the editor.
  useEffect(() => {
    if (!highlight) return;
    // This effect synchronizes the local filters with a notification tap.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery('');
    setRange(
      highlight.date === today ? 'today' : highlight.date === tomorrow ? 'tomorrow' : 'all',
    );
    const scrollTimer = setTimeout(() => {
      const y = offsets.current[`${highlight.taskId}|${highlight.date}`];
      if (y != null) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 110), animated: true });
      }
    }, 450);
    const clearTimer = setTimeout(clearHighlight, 9_000);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [clearHighlight, highlight, today, tomorrow]);

  const editTask = (task: Task) => router.push(`/task/${task.id}`);

  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
  const month = monthLabel(now.getFullYear(), now.getMonth()).split(' ')[0];

  return (
    <Screen scrollRef={scrollRef}>
      <BrandHeader />
      <PageTitle title="Tasks" />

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
          <AppText variant="micro" color={t.accent} uppercase>
            {weekday.slice(0, 3)} · {month}
          </AppText>
          <AppText variant="micro" color={t.panelMuted} uppercase>
            {inst.length} scheduled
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
          <ProgressRing
            pct={pct}
            accent={t.accent}
            ink={t.panelInk}
            size={ringSize}
          />
        </View>

        <View style={[styles.heroFoot, { borderTopColor: 'rgba(240, 220, 169, 0.22)' }]}>
          <View style={styles.mini}>
            <AppText variant="subtitle" color={t.panelInk}>
              {doneCount}
            </AppText>
            <AppText variant="micro" color={t.panelMuted} uppercase>
              Done
            </AppText>
          </View>
          <View style={[styles.mini, styles.miniDivider, { borderLeftColor: 'rgba(240, 220, 169, 0.22)' }]}>
            <AppText variant="subtitle" color={t.panelInk}>
              {Math.max(0, inst.length - doneCount)}
            </AppText>
            <AppText variant="micro" color={t.panelMuted} uppercase>
              Open
            </AppText>
          </View>
          <View style={[styles.mini, styles.miniDivider, { borderLeftColor: 'rgba(240, 220, 169, 0.22)' }]}>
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
        <Segmented options={RANGES} value={range} onChange={setRange} />
      </View>

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search tasks"
      />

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

      {overdueTotal > 0 && range !== 'all' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setRange('all')}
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

      {upcoming && range === 'today' && !query ? (
        <View
          style={[
            styles.next,
            {
              backgroundColor: t.surface,
              borderColor: t.ink,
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${upcoming.task.title}`}
            hitSlop={8}
            onPress={() => editTask(upcoming.task)}
            style={({ pressed }) => [
              styles.nextEdit,
              { borderColor: t.line, backgroundColor: pressed ? t.surface2 : 'transparent' },
            ]}>
            <Icon name="edit-2" size={13} color={t.ink2} />
          </Pressable>
        </View>
      ) : null}

      <SectionLabel
        right={
          <AppText variant="micro" color={t.ink2} uppercase>
            {list.length} {list.length === 1 ? 'task' : 'tasks'}
          </AppText>
        }>
        {query.trim()
          ? 'Results'
          : range === 'all'
            ? 'All tasks'
            : range === 'today'
              ? 'Today'
              : 'Tomorrow'}
      </SectionLabel>

      {list.length === 0 ? (
        <EmptyState
          message={
            query.trim()
              ? `No tasks matching “${query.trim()}”.`
              : EMPTY[range]
          }
        />
      ) : (
        list.map(({ task, date }) => {
          const key = `${task.id}|${date}`;
          return (
            <View
              key={key}
              onLayout={(event) => {
                offsets.current[key] = event.nativeEvent.layout.y;
              }}>
              <TaskRow
                task={task}
                date={date}
                showDate={range !== 'today'}
                onToggle={(item, day) => toggleTask(item.id, day)}
                onEdit={editTask}
                highlighted={
                  highlight?.taskId === task.id && highlight.date === date
                }
              />
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  heroLeft: { flex: 1, minWidth: 0 },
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
  rangeRow: { marginTop: 14 },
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
  nextEdit: {
    width: 27,
    height: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
