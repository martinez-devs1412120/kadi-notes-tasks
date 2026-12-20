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
import { AlertPanel } from '@/components/ui/AlertPanel';
import { DisplayNumber, Hatch, Rule } from '@/components/ui/Editorial';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Panel';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { Segmented } from '@/components/ui/Segmented';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import {
  addDays,
  dateToISO,
  fmtTime12,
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
  const openCount = Math.max(0, inst.length - doneCount);

  return (
    <Screen scrollRef={scrollRef}>
      <BrandHeader />

      <View style={styles.masthead}>
        <View style={styles.metaRow}>
          <AppText variant="micro" color={t.ink2}>
            {weekday} / {month} {now.getDate()}
          </AppText>
          <AppText variant="micro" color={t.ink2}>
            {now.getFullYear()} / {inst.length} scheduled
          </AppText>
        </View>

        <AppText variant="label" color={t.ink2} style={styles.eyebrow}>
          Today complete
        </AppText>
        <DisplayNumber
          value={`${pct}.`}
          tail="0"
          size={78}
          style={styles.bigNumber}
        />

        <Rule style={{ marginTop: 8 }} />

        <View style={styles.statRow}>
          <View style={styles.statCol}>
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Tasks
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${inst.length}.`} tail="0" size={21} />
            </View>
            <Rule style={styles.statRule} />
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Done
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${doneCount}.`} tail="0" size={21} />
            </View>
          </View>
          <Hatch height={84} lines={19} style={styles.statHatch} />
        </View>
      </View>

      <AlertPanel
        label={overdueTotal > 0 ? 'Overdue' : 'On track'}
        value={`${overdueTotal > 0 ? overdueTotal : doneCount}.`}
        tail="0"
        caption={
          overdueTotal > 0
            ? `${overdueTotal} task${overdueTotal > 1 ? 's' : ''} past due · review`
            : `${openCount} open · ${doneCount} done today`
        }
        onPress={() => setRange('all')}
        accessibilityLabel={
          overdueTotal > 0
            ? `${overdueTotal} overdue tasks. Show all tasks.`
            : 'No overdue tasks. Show all tasks.'
        }
      />

      <View style={styles.quickRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New alarm"
          onPress={() =>
            router.push({
              pathname: '/task/[id]',
              params: { id: 'new', date: range === 'tomorrow' ? tomorrow : today },
            })
          }
          style={({ pressed }) => [
            styles.quick,
            { backgroundColor: t.panel, opacity: pressed ? 0.86 : 1 },
          ]}>
          <View style={styles.quickTop}>
            <View style={[styles.quickIcon, { borderColor: t.panelMuted }]}>
              <Icon name="bell" size={17} color={t.panelInk} />
            </View>
            <View style={[styles.quickArrow, { backgroundColor: t.alert }]}>
              <Icon name="arrow-up-right" size={15} color={t.alertInk} />
            </View>
          </View>
          <View>
            <AppText variant="micro" color={t.panelMuted}>
              Alarm
            </AppText>
            <AppText variant="subtitle" color={t.panelInk} style={styles.quickTitle}>
              New alarm
            </AppText>
          </View>
          <Hatch height={22} lines={16} color={t.panelMuted} style={{ marginTop: 12 }} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New note"
          onPress={() => router.push('/note/new')}
          style={({ pressed }) => [
            styles.quick,
            styles.quickOutline,
            { borderColor: t.lineStrong, opacity: pressed ? 0.78 : 1 },
          ]}>
          <View style={styles.quickTop}>
            <View style={[styles.quickIcon, { borderColor: t.lineStrong }]}>
              <Icon name="edit-3" size={17} color={t.ink} />
            </View>
            <View style={[styles.quickArrow, { borderWidth: 1, borderColor: t.lineStrong }]}>
              <Icon name="arrow-up-right" size={15} color={t.ink} />
            </View>
          </View>
          <View>
            <AppText variant="micro" color={t.ink2}>
              Note
            </AppText>
            <AppText variant="subtitle" style={styles.quickTitle}>
              New note
            </AppText>
          </View>
          <Hatch height={22} lines={16} style={{ marginTop: 12 }} />
        </Pressable>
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
              borderColor: t.warn,
              backgroundColor: t.warnTint,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <Icon name="bell-off" size={15} color={t.warn} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" color={t.warn}>
              Turn on task reminders
            </AppText>
            <AppText variant="tiny" color={t.warn} style={{ marginTop: 2 }}>
              Allow notifications so alarms can fire while the app is closed.
            </AppText>
          </View>
          <Icon name="arrow-up-right" size={15} color={t.warn} />
        </Pressable>
      ) : null}

      {upcoming && range === 'today' && !query ? (
        <View style={[styles.next, { borderColor: t.line }]}>
          <View style={styles.nextTime}>
            <AppText variant="mono" style={{ fontFamily: FONTS.monoBold, fontWeight: '700' }}>
              {fmtTime12(upcoming.task.time).split(' ')[0]}
            </AppText>
            <AppText variant="micro" color={t.ink3}>
              NEXT UP
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" numberOfLines={1} style={{ fontSize: 16 }}>
              {upcoming.task.title}
            </AppText>
            <AppText variant="tiny" color={t.ink2} style={{ marginTop: 2 }}>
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
              { borderColor: t.lineStrong, opacity: pressed ? 0.5 : 1 },
            ]}>
            <Icon name="edit-2" size={14} color={t.ink} />
          </Pressable>
        </View>
      ) : null}

      <SectionLabel
        right={
          <AppText variant="micro" color={t.ink2}>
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
  masthead: { marginTop: 14 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: { marginTop: 26 },
  bigNumber: { marginTop: 2 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginTop: 12,
  },
  statCol: { flex: 1, minWidth: 0 },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 28,
  },
  spacer: { flex: 1 },
  statRule: { marginVertical: 7 },
  statHatch: { marginBottom: 2 },
  quickRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  quick: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    minHeight: 132,
    justifyContent: 'space-between',
  },
  quickOutline: { borderWidth: 1 },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickArrow: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: { fontSize: 17, marginTop: 2 },
  rangeRow: { marginTop: 20 },
  reminderNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    marginTop: 16,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  nextTime: { width: 62 },
  nextEdit: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
