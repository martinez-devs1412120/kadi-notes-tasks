import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DotGrid } from '@/components/DotGrid';
import { MonthCalendar } from '@/components/MonthCalendar';
import { RailBarChart, RailDonut, RailLineChart } from '@/components/RailCharts';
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
import { FONTS } from '@/lib/theme';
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

    let previousRate = 0;
    const lineValues: number[] = [];
    for (let i = 29; i >= 0; i--) {
      const info = dayInfo(tasks, addDays(today, -i));
      const rate = info.total ? Math.round((info.done / info.total) * 100) : previousRate;
      previousRate = rate;
      lineValues.push(rate);
    }

    const weekBars = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6);
      const info = dayInfo(tasks, date);
      return {
        label: new Date(`${date}T00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
        done: info.done,
        total: info.total,
        today: date === today,
      };
    });

    return {
      streak: currentStreak(tasks, today),
      best: bestStreak(tasks, today),
      week: weekInfo(tasks, today, now),
      rate30: total30 ? Math.round((done30 / total30) * 100) : null,
      totalDone,
      lineValues,
      weekBars,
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

      <View style={styles.pageHead}>
        <View>
          <AppText variant="micro" color={t.ink3} uppercase>
            Metrics / local
          </AppText>
          <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
            Monitor
          </AppText>
        </View>
        <View style={[styles.periodTag, { borderColor: t.line }]}>
          <AppText variant="micro" color={t.ink2} uppercase>
            30 days
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.figures,
          {
            backgroundColor: t.panel,
            borderColor: t.ink,
            borderTopColor: t.accent,
          },
        ]}>
        <Figure
          index={0}
          value={String(stats.streak)}
          unit={` day${stats.streak === 1 ? '' : 's'}`}
          label="Current streak"
          accent
        />
        <Figure index={1} value={String(stats.best)} label="Best streak, 1y" />
        <Figure
          index={2}
          value={stats.rate30 == null ? '—' : `${stats.rate30}%`}
          label="Completed, 30d"
        />
        <Figure index={3} value={String(stats.totalDone)} label="Total done" />
      </View>

      <SectionLabel>Activity — last 7 days</SectionLabel>
      <Panel>
        <View style={styles.chartHead}>
          <AppText variant="bodyStrong">Tasks completed</AppText>
          <AppText variant="micro" color={t.ink3} uppercase>
            {stats.week.done}/{stats.week.total} this week
          </AppText>
        </View>
        <RailBarChart data={stats.weekBars} />
      </Panel>

      <SectionLabel>Completion — 30 days</SectionLabel>
      <Panel>
        <View style={styles.rateRow}>
          <RailDonut pct={stats.rate30} label="30-day rate" />
          <View style={styles.rateCopy}>
            <AppText variant="bodyStrong">Consistency rail</AppText>
            <AppText variant="small" color={t.ink2} style={{ marginTop: 4 }}>
              Solid bars are finished tasks. Hatched space is everything still on the
              schedule.
            </AppText>
            <View style={styles.legendRow}>
              <View style={[styles.legendSquare, { backgroundColor: t.accent }]} />
              <AppText variant="micro" color={t.ink2} uppercase>
                done
              </AppText>
              <View style={[styles.legendSquare, { backgroundColor: t.surface2 }]} />
              <AppText variant="micro" color={t.ink2} uppercase>
                remaining
              </AppText>
            </View>
          </View>
        </View>
        <RailLineChart values={stats.lineValues} />
      </Panel>

      <SectionLabel>Consistency — last 18 weeks</SectionLabel>
      <Panel>
        <DotGrid tasks={tasks} weeks={18} onPick={pickDate} />
        <View style={styles.chips}>
          <View style={[styles.statChip, { backgroundColor: t.surface2, borderColor: t.line }]}>
            <AppText variant="small" color={t.ink2}>
              <AppText variant="small" color={t.ink} style={{ fontFamily: FONTS.bold }}>
                {stats.streak}
              </AppText>
              {' day streak'}
            </AppText>
          </View>
          <View style={[styles.statChip, { backgroundColor: t.surface2, borderColor: t.line }]}>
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
  index,
}: {
  value: string;
  unit?: string;
  label: string;
  accent?: boolean;
  index: number;
}) {
  const t = useTheme();
  const divider = 'rgba(237, 234, 228, 0.18)';
  return (
    <View
      style={[
        styles.figure,
        index % 2 === 1 && { borderLeftWidth: 1, borderLeftColor: divider },
        index >= 2 && { borderTopWidth: 1, borderTopColor: divider },
      ]}>
      <View style={styles.figureValueRow}>
        <AppText
          color={accent ? t.accent : t.panelInk}
          style={styles.figureValue}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="micro" color={t.panelMuted}>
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
  pageHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  periodTag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 3,
  },
  figures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 0,
    borderWidth: 1,
    borderTopWidth: 3,
    overflow: 'hidden',
  },
  figure: { width: '50%', paddingHorizontal: 13, paddingVertical: 13 },
  figureValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  figureValue: {
    fontFamily: FONTS.extra,
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  chartHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 },
  rateCopy: { flex: 1 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  legendSquare: { width: 8, height: 8, marginLeft: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 0,
    borderWidth: 1,
  },
});
