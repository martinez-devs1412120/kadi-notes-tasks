import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DotGrid } from '@/components/DotGrid';
import { MonthCalendar } from '@/components/MonthCalendar';
import { RailBarChart, RailDonut, RailLineChart } from '@/components/RailCharts';
import { TaskRow } from '@/components/TaskRow';
import { AlertPanel } from '@/components/ui/AlertPanel';
import { DisplayNumber, Hatch, Rule } from '@/components/ui/Editorial';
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
      total30,
      done30,
      missed30: Math.max(0, total30 - done30),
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

      <View style={styles.masthead}>
        <View style={styles.metaRow}>
          <AppText variant="micro" color={t.ink2}>
            Monitor / 30 days
          </AppText>
          <AppText variant="micro" color={t.ink2}>
            {stats.week.done}/{stats.week.total} this week
          </AppText>
        </View>

        <AppText variant="label" color={t.ink2} style={styles.eyebrow}>
          Completion rate
        </AppText>
        <DisplayNumber
          value={`${stats.rate30 ?? 0}.`}
          tail="0"
          size={78}
          style={styles.bigNumber}
        />

        <Rule style={{ marginTop: 8 }} />

        <View style={styles.statRow}>
          <View style={styles.statCol}>
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Streak
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${stats.streak}.`} tail="0" size={21} />
            </View>
            <Rule style={styles.statRule} />
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Best
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${stats.best}.`} tail="0" size={21} />
            </View>
          </View>
          <Hatch height={84} lines={19} style={styles.statHatch} />
        </View>
      </View>

      <AlertPanel
        label={stats.missed30 > 0 ? 'Missed / 30 days' : 'Perfect / 30 days'}
        value={`${stats.missed30 > 0 ? stats.missed30 : stats.done30}.`}
        tail="0"
        caption={
          stats.missed30 > 0 ? 'tasks not completed · open tasks' : 'tasks completed · open tasks'
        }
        onPress={() => router.push('/alarms')}
        accessibilityLabel={
          stats.missed30 > 0
            ? `${stats.missed30} tasks missed in the last 30 days. Open alarms.`
            : `No missed tasks in the last 30 days. Open alarms.`
        }
      />

      <SectionLabel>01 / Figures</SectionLabel>
      <View style={[styles.figures, { backgroundColor: t.panel }]}>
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

      <SectionLabel>02 / Last 7 days</SectionLabel>
      <Panel>
        <View style={styles.chartHead}>
          <AppText variant="bodyStrong">Tasks completed</AppText>
          <AppText variant="micro" color={t.ink2}>
            {stats.week.done}/{stats.week.total} this week
          </AppText>
        </View>
        <RailBarChart data={stats.weekBars} />
      </Panel>

      <SectionLabel>03 / 30-day rate</SectionLabel>
      <Panel>
        <View style={styles.rateRow}>
          <RailDonut pct={stats.rate30} label="30-day rate" />
          <View style={styles.rateCopy}>
            <AppText variant="bodyStrong">Done vs scheduled</AppText>
            <View style={styles.legendRow}>
              <View style={[styles.legendSquare, { backgroundColor: t.ink }]} />
              <AppText variant="micro" color={t.ink2}>
                done
              </AppText>
              <View
                style={[
                  styles.legendSquare,
                  { borderWidth: 1, borderColor: t.lineStrong },
                ]}
              />
              <AppText variant="micro" color={t.ink2}>
                remaining
              </AppText>
            </View>
          </View>
        </View>
        <RailLineChart values={stats.lineValues} />
      </Panel>

      <SectionLabel>04 / 18-week grid</SectionLabel>
      <Panel>
        <DotGrid tasks={tasks} weeks={18} onPick={pickDate} />
        <View style={styles.chips}>
          <View style={[styles.statChip, { borderColor: t.lineStrong }]}>
            <AppText variant="monoSmall" color={t.ink}>
              {String(stats.streak).padStart(2, '0')}
            </AppText>
            <AppText variant="micro" color={t.ink2}>
              day streak
            </AppText>
          </View>
          <View style={[styles.statChip, { borderColor: t.lineStrong }]}>
            <AppText variant="monoSmall" color={t.ink}>
              {String(stats.week.done).padStart(2, '0')}
            </AppText>
            <AppText variant="micro" color={t.ink2}>
              of {stats.week.total} this week
            </AppText>
          </View>
        </View>
      </Panel>

      <SectionLabel>05 / Calendar</SectionLabel>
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
        {selected === today ? ' / Today' : ''}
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
            onEdit={(item) => router.push(`/task/${item.id}`)}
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
  const divider = 'rgba(233, 231, 216, 0.16)';
  return (
    <View
      style={[
        styles.figure,
        index % 2 === 1 && { borderLeftWidth: 1, borderLeftColor: divider },
        index >= 2 && { borderTopWidth: 1, borderTopColor: divider },
      ]}>
      <View style={styles.figureValueRow}>
        <AppText
          color={accent ? t.alert : t.panelInk}
          style={styles.figureValue}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="micro" color={t.panelMuted}>
            {unit}
          </AppText>
        ) : null}
      </View>
      <AppText variant="micro" color={t.panelMuted}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  masthead: { marginTop: 14, paddingHorizontal: 16 },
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
  figures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'hidden',
  },
  figure: { width: '50%', paddingHorizontal: 16, paddingVertical: 16 },
  figureValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  figureValue: {
    fontFamily: FONTS.monoBold,
    fontWeight: '700',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  chartHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  rateCopy: { flex: 1 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  legendSquare: { width: 9, height: 9, marginLeft: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
