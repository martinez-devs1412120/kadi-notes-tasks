import { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { dayInfo } from '@/lib/tasks';
import { pad, todayStr } from '@/lib/datetime';
import { FONTS } from '@/lib/theme';
import type { Task } from '@/lib/types';

import { IconButton } from './ui/IconButton';
import { AppText } from './ui/Text';

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function MonthCalendar({
  tasks,
  view,
  selected,
  onSelect,
  onShift,
}: {
  tasks: Task[];
  view: { y: number; m: number };
  selected: string;
  onSelect: (date: string) => void;
  onShift: (delta: number) => void;
}) {
  const t = useTheme();
  const today = todayStr();

  const cells = useMemo(() => {
    const blanks = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
    const days = new Date(view.y, view.m + 1, 0).getDate();
    const out: (string | null)[] = [];
    for (let i = 0; i < blanks; i++) out.push(null);
    for (let d = 1; d <= days; d++) out.push(`${view.y}-${pad(view.m + 1)}-${pad(d)}`);
    return out;
  }, [view]);

  return (
    <View>
      <View style={styles.head}>
        <AppText variant="subtitle">
          {MONTHS[view.m]} {view.y}
        </AppText>
        <View style={styles.nav}>
          <IconButton
            name="chevron-left"
            label="Previous month"
            size={15}
            onPress={() => onShift(-1)}
          />
          <IconButton
            name="chevron-right"
            label="Next month"
            size={15}
            onPress={() => onShift(1)}
          />
        </View>
      </View>

      <View style={styles.weekdays}>
        {WD.map((day) => (
          <View key={day} style={styles.wdCell}>
            <AppText variant="micro" color={t.ink2}>
              {day.slice(0, 1)}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((date, index) => {
          if (!date) return <View key={`b${index}`} style={styles.cellWrap} />;
          const { total, done } = dayInfo(tasks, date);
          const isToday = date === today;
          const isSelected = date === selected;
          const complete = total > 0 && done === total;
          const partial = total > 0 && done > 0 && done < total;
          const missed = total > 0 && done === 0 && date < today;

          let bg = 'transparent';
          let fg = t.ink2;
          if (total > 0) {
            fg = t.ink;
            if (complete) {
              bg = t.ink;
              fg = t.bg;
            } else if (partial) {
              bg = t.pop;
              fg = '#1F221A';
            } else if (missed) {
              bg = t.alert;
              fg = t.alertInk;
            } else {
              bg = t.surface2;
            }
          }
          if (isSelected) {
            bg = t.ink;
            fg = t.bg;
          }

          return (
            <View key={date} style={styles.cellWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${date}: ${done} of ${total} tasks done`}
                onPress={() => onSelect(date)}
                style={({ pressed }) => [
                  styles.cell,
                  {
                    backgroundColor: bg,
                    borderColor: isToday ? t.alert : total > 0 || isSelected ? t.line : 'transparent',
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}>
                <AppText
                  variant="monoSmall"
                  color={fg}
                  style={{
                    fontFamily: isToday || isSelected ? FONTS.monoBold : FONTS.mono,
                    fontWeight: isToday || isSelected ? '700' : '400',
                  }}>
                  {Number(date.slice(8))}
                </AppText>
                {total > 0 ? (
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor:
                          isSelected ? t.bg : complete ? t.bg : missed ? t.alertInk : fg,
                      },
                    ]}
                  />
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>

      <StatusLegend />
    </View>
  );
}

/** Shared All done / Partial / Missed key used by the calendar and week grid. */
export function StatusLegend({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[styles.legend, style]}>
      <Legend color={t.ink} label="All done" />
      <Legend color={t.pop} label="Partial" />
      <Legend color={t.alert} label="Missed" />
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const t = useTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="micro" color={t.ink2}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  nav: { flexDirection: 'row', gap: 6 },
  weekdays: { flexDirection: 'row' },
  wdCell: { width: '14.2857%', alignItems: 'center', paddingBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrap: { width: '14.2857%', padding: 1.5 },
  cell: {
    aspectRatio: 1,
    borderRadius: 0,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dot: { width: 3, height: 3 },
  legend: { flexDirection: 'row', gap: 14, flexWrap: 'wrap', marginTop: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8 },
});
