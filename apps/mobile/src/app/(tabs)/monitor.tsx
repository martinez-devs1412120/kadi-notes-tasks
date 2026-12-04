import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DotGrid } from '@/components/DotGrid';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TaskRow } from '@/components/TaskRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { addDays, fmtDate, todayStr } from '@/lib/datetime';
import {
  bestStreak,
  currentStreak,
  dayInfo,
  dueDateOf,
  instancesOn,
  isInstanceDone,
  weekInfo,
} from '@/lib/tasks';
import { FONTS, RADIUS } from '@/lib/theme';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function MonitorScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);

  const now = useNow();
  const today = todayStr(now);
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(today);

  const stats = (() => {
    let total30 = 0;
    let done30 = 0;
    let totalDone = 0;
    for (let i = 0; i < 30; i++) {
      const info = dayInfo(tasks, addDays(today, -i));
      total30 += info.total;
      done30 += info.done;
    }
    for (const task of tasks) {
      if (task.deletedAt) continue;
      totalDone +=
        task.repeat === 'daily'
          ? Object.keys(task.completions || {}).length
          : task.done
            ? 1
            : 0;
    }
    return {
      streak: currentStreak(tasks, today),
      best: bestStreak(tasks, today),
      week: weekInfo(tasks, today, now),
      rate30: total30 ? Math.round((done30 / total30) * 100) : null,
      totalDone,
    };
  })();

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
      <BrandHeader />

      <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
        Monitor
      </AppText>

      <View style={[styles.figures, { backgroundColor: t.panel }]}>
        <Figure
          value={String(stats.streak)}
          unit={` day${stats.streak === 1 ? '' : 's'}`}
          label="Current streak"
          accent
        />
        <Figure value={String(stats.best)} label="Best streak, 1y" />
        <Figure value={stats.rate30 == null ? '—' : `${stats.rate30}%`} label="Completed, 30d" />
        <Figure value={String(stats.totalDone)} label="Total done" />
      </View>

      <SectionLabel>Consistency — last 18 weeks</SectionLabel>
      <Panel>
        <DotGrid tasks={tasks} weeks={18} onPick={pickDate} />
        <View style={styles.chips}>
          <View style={[styles.statChip, { backgroundColor: t.surface2 }]}>
            <AppText variant="small" color={t.ink2}>
              <AppText variant="small" color={t.ink} style={{ fontFamily: FONTS.bold }}>
                {stats.streak}
              </AppText>
              {' day streak'}
            </AppText>
          </View>
          <View style={[styles.statChip, { backgroundColor: t.surface2 }]}>
            <AppText variant="small" color={t.ink2}>
              <AppText variant="small" color={t.ink} style={{ fontFamily: FONTS.bold }}>
                {stats.week.done}
              </AppText>
              {` of ${stats.week.total} this week`}
            </AppText>
          </View>
        </View>
      </Panel>

      <SectionLabel>History</SectionLabel>
      <Panel>
        <MonthCalendar
          tasks={tasks}
          view={view}
          selected={selected}
          onSelect={setSelected}
          onShift={shiftMonth}
        />
      </Panel>

      <SectionLabel>
        {fmtDate(selected)}
        {selected === today ? ' — today' : ''}
      </SectionLabel>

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
            onPress={() => {
              /* history stays read-only except the checkbox */
            }}
          />
        ))
      )}
    </Screen>
  );
}

function statusFor(task: Task, date: string, today: string, now: Date): string {
  if (isInstanceDone(task, date)) return 'done';
  const due = dueDateOf(task, date);
  if (due && due < now) return date === today ? 'late' : 'missed';
  return date === today ? 'pending' : 'upcoming';
}

function Figure({
  value,
  unit,
  label,
  accent,
}: {
  value: string;
  unit?: string;
  label: string;
  accent?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={styles.figure}>
      <View style={styles.figureValueRow}>
        <AppText
          color={accent ? t.accent : t.panelInk}
          style={styles.figureValue}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="tiny" color={t.panelMuted}>
            {unit}
          </AppText>
        ) : null}
      </View>
      <AppText variant="micro" color={t.panelMuted} uppercase>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  figures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 22,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginTop: 16,
    marginBottom: 4,
  },
  figure: { width: '50%', paddingHorizontal: 12, paddingVertical: 12 },
  figureValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  figureValue: {
    fontFamily: FONTS.extra,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
});
