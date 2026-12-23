import { router } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DotGrid } from '@/components/DotGrid';
import { MonthCalendar, StatusLegend } from '@/components/MonthCalendar';
import { TaskRow } from '@/components/TaskRow';
import { AlertPanel } from '@/components/ui/AlertPanel';
import { EmptyState } from '@/components/ui/EmptyState';
import { CloseButton, IconButton } from '@/components/ui/IconButton';
import { BrandBar, Screen, TopBar } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { fmtDate, todayStr } from '@/lib/datetime';
import {
  dueDateOf,
  instancesOn,
  isInstanceDone,
  rangeInfo,
  weekInfo,
} from '@/lib/tasks';
import { MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';

/**
 * Monitor keeps three things: the square brand bar with a calendar/list icon,
 * the dark weekly + 30-day summary panel, and the 18-week grid with its
 * color key. The month calendar and the selected day's task list open from the
 * top-right icon in a full-screen popup.
 */
export default function MonitorScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);

  const now = useNow();
  const today = todayStr(now);
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(today);
  const [popupOpen, setPopupOpen] = useState(false);

  const week = weekInfo(tasks, today, now);
  const month30 = rangeInfo(tasks, today, 30);
  const missed30 = Math.max(0, month30.total - month30.done);
  const selectedInstances = instancesOn(tasks, selected);

  const pickDate = (date: string) => {
    setSelected(date);
    const [y, m] = date.split('-').map(Number);
    setView({ y, m: m - 1 });
  };

  const shiftMonth = (delta: number) => {
    setView((current) => {
      const next = new Date(current.y, current.m + delta, 1);
      return { y: next.getFullYear(), m: next.getMonth() };
    });
  };

  return (
    <Screen>
      <BrandBar
        right={
          <IconButton
            name="calendar"
            label="Open calendar and task list"
            buttonSize={38}
            size={18}
            onPress={() => setPopupOpen(true)}
          />
        }
      />

      <AlertPanel
        tone="panel"
        showHatch={false}
        label={`${week.done}/${week.total} this week`}
        value={`${missed30}/${month30.total}`}
        caption="Missed / 30 days"
        onPress={() => router.push('/alarms')}
        accessibilityLabel={`${missed30} of ${month30.total} tasks missed in the last 30 days. ${week.done} of ${week.total} done this week. Open alarms.`}
      />

      <View style={styles.weekSection}>
        <AppText variant="label" color={t.ink2} style={styles.weekLabel}>
          18-week grid
        </AppText>
        <DotGrid
          tasks={tasks}
          weeks={18}
          onPick={(date) => {
            pickDate(date);
            setPopupOpen(true);
          }}
        />
        <StatusLegend style={styles.weekLegend} />
      </View>

      <Modal
        visible={popupOpen}
        animationType="slide"
        onRequestClose={() => setPopupOpen(false)}>
        <SafeAreaView
          style={[styles.modalSafe, { backgroundColor: t.bg }]}
          edges={['top', 'bottom']}>
          <View style={styles.modalInner}>
            <TopBar
              left={
                <CloseButton label="Close calendar" onPress={() => setPopupOpen(false)} />
              }
              title="Calendar"
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Jump to today"
                  hitSlop={8}
                  onPress={() => pickDate(today)}
                  style={({ pressed }) => [styles.todayBtn, { opacity: pressed ? 0.55 : 1 }]}>
                  <AppText variant="label" color={t.ink2}>
                    Today
                  </AppText>
                </Pressable>
              }
            />

            <ScrollView
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={styles.calendarWrap}>
                <MonthCalendar
                  tasks={tasks}
                  view={view}
                  selected={selected}
                  onSelect={setSelected}
                  onShift={shiftMonth}
                />
              </View>

              <View style={styles.dayHead}>
                <AppText variant="label" color={t.ink}>
                  {fmtDate(selected)}
                  {selected === today ? ' / Today' : ''}
                </AppText>
                <AppText variant="micro" color={t.ink2}>
                  {selectedInstances.length}{' '}
                  {selectedInstances.length === 1 ? 'task' : 'tasks'}
                </AppText>
              </View>

              {selectedInstances.length === 0 ? (
                <EmptyState message="No tasks were scheduled this day." />
              ) : (
                selectedInstances.map(({ task, date }) => (
                  <TaskRow
                    key={`${task.id}|${date}`}
                    task={task}
                    date={date}
                    statusChip={statusFor(task, date, today, now)}
                    onToggle={(item, day) => toggleTask(item.id, day)}
                    onEdit={(item) => {
                      setPopupOpen(false);
                      router.push(`/task/${item.id}`);
                    }}
                  />
                ))
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

function statusFor(task: Task, date: string, today: string, now: Date): string {
  if (isInstanceDone(task, date)) return 'done';
  const due = dueDateOf(task, date);
  if (due && due < now) return date === today ? 'late' : 'missed';
  return date === today ? 'pending' : 'upcoming';
}

const styles = StyleSheet.create({
  weekSection: {
    marginTop: 22,
    paddingHorizontal: 16,
  },
  weekLabel: { marginBottom: 10 },
  weekLegend: { marginTop: 12 },
  modalSafe: { flex: 1 },
  modalInner: { flex: 1, width: '100%', alignSelf: 'center', maxWidth: MAX_CONTENT_WIDTH },
  modalContent: { paddingBottom: 48 },
  calendarWrap: { paddingHorizontal: 16, paddingTop: 6 },
  dayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 22,
    marginBottom: 8,
  },
  todayBtn: {
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 2,
  },
});
