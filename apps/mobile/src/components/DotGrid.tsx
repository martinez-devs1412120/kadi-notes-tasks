import { useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { addDays, todayStr } from '@/lib/datetime';
import { dayInfo } from '@/lib/tasks';
import type { Task } from '@/lib/types';

const CELL = 13;
const GAP = 4;

export function DotGrid({
  tasks,
  weeks = 18,
  onPick,
}: {
  tasks: Task[];
  weeks?: number;
  onPick: (date: string) => void;
}) {
  const t = useTheme();
  const scroll = useRef<ScrollViewInstance | null>(null);
  const today = todayStr();
  const todayDow = (new Date(`${today}T00:00`).getDay() + 6) % 7;
  // Anchor the grid on the current week so today is always the last column
  // (future days in that week stay blank).
  const gridStart = addDays(today, -((weeks - 1) * 7 + todayDow));

  const cols: (string | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: (string | null)[] = [];
    for (let d = 0; d < 7; d++) {
      const ds = addDays(gridStart, w * 7 + d);
      col.push(ds > today ? null : ds);
    }
    cols.push(col);
  }

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      contentContainerStyle={styles.row}>
      {cols.map((col, i) => (
        <View key={i} style={styles.col}>
          {col.map((ds, j) => {
            if (ds == null) {
              return <View key={j} style={[styles.cell, styles.future]} />;
            }
            const { total, done } = dayInfo(tasks, ds);
            const isToday = ds === today;
            const bg =
              total === 0
                ? t.surface2
                : done === total
                  ? t.accent
                  : done > 0
                    ? t.pop
                    : ds < today
                      ? t.dangerTint
                      : t.surface2;
            return (
              <Pressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={`${ds}${isToday ? ', today' : ''}: ${done} of ${total} tasks done`}
                onPress={() => onPick(ds)}
                style={({ pressed }) => [
                  styles.cell,
                  { backgroundColor: bg },
                  isToday && {
                    borderWidth: 2,
                    borderColor: t.ink,
                  },
                  pressed && { transform: [{ scale: 1.18 }] },
                ]}
              />
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: GAP, paddingVertical: 2 },
  col: { gap: GAP },
  cell: { width: CELL, height: CELL, borderRadius: 4 },
  future: { opacity: 0 },
});
