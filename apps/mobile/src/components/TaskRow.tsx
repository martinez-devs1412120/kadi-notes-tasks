import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { fmtTime12, isPast, relativeDay } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { autoColor, colorHex } from '@/lib/palette';
import { PRIORITIES, isInstanceDone } from '@/lib/tasks';
import { FONTS, RADIUS } from '@/lib/theme';
import type { DayInstance, Task } from '@/lib/types';
import { useStore } from '@/store/useStore';

import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

export function TaskRow({
  task,
  date,
  onToggle,
  onEdit,
  showDate = false,
  statusChip,
  highlighted = false,
}: {
  task: Task;
  date: string;
  onToggle: (task: Task, date: string) => void;
  onEdit: (task: Task) => void;
  showDate?: boolean;
  statusChip?: string | null;
  highlighted?: boolean;
}) {
  const t = useTheme();
  const vibration = useStore((s) => s.settings.vibration);
  const done = isInstanceDone(task, date);
  const past = isPast(date, task.time) && !done;
  const showLate = past && !statusChip && !showDate;
  const prio = PRIORITIES[task.priority] || PRIORITIES.medium;
  const cardColor = colorHex(task.color || autoColor(task.id));
  const [clock, meridiem] = fmtTime12(task.time).split(' ');

  return (
    <View
      style={[
        styles.row,
        {
          borderTopColor: highlighted ? t.ink : t.line,
          backgroundColor: highlighted ? t.surface2 : 'transparent',
          opacity: done ? 0.55 : 1,
        },
      ]}>
      <View style={styles.body}>
        <View style={styles.timeCol}>
          <AppText
            style={[
              styles.clock,
              { color: showLate ? t.danger : t.ink },
            ]}>
            {clock}
          </AppText>
          <AppText variant="micro" color={t.ink3}>
            {meridiem}
          </AppText>
          <View style={[styles.colorTick, { backgroundColor: cardColor }]} />
        </View>

        <View style={styles.main}>
          <View style={styles.tags}>
            {showDate ? (
              <AppText variant="micro" color={t.ink2}>
                {relativeDay(date)}
              </AppText>
            ) : null}
            <View style={styles.tag}>
              <View style={[styles.tagDot, { backgroundColor: prio.color }]} />
              <AppText variant="micro" color={t.ink2}>
                {prio.label}
              </AppText>
            </View>
            {task.repeat === 'daily' ? (
              <View style={styles.tag}>
                <Icon name="repeat" size={10} color={t.ink2} />
                <AppText variant="micro" color={t.ink2}>
                  daily
                </AppText>
              </View>
            ) : null}
            {showLate ? (
              <AppText variant="micro" color={t.danger} style={{ fontFamily: FONTS.semi }}>
                late
              </AppText>
            ) : null}
            {statusChip ? (
              <AppText variant="micro" color={t.ink2}>
                {statusChip}
              </AppText>
            ) : null}
            {highlighted ? (
              <View style={styles.nowTag}>
                <View style={[styles.nowDot, { backgroundColor: t.alert }]} />
                <AppText variant="micro" color={t.ink}>
                  now
                </AppText>
              </View>
            ) : null}
          </View>

          <AppText
            variant="bodyStrong"
            color={done ? t.ink2 : t.ink}
            numberOfLines={2}
            style={[
              styles.title,
              done && { textDecorationLine: 'line-through' },
            ]}>
            {task.title}
          </AppText>
          {task.desc ? (
            <AppText variant="small" color={t.ink2} numberOfLines={1} style={styles.desc}>
              {task.desc}
            </AppText>
          ) : null}
        </View>

        <View style={styles.side}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={done ? 'Mark as not done' : 'Mark as done'}
            hitSlop={8}
            onPress={() => {
              tapHaptic(vibration);
              onToggle(task, date);
            }}
            style={[
              styles.check,
              {
                borderColor: done ? t.ink : t.lineStrong,
                backgroundColor: done ? t.ink : 'transparent',
              },
            ]}>
            {done ? <Icon name="check" size={14} color={t.bg} /> : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${task.title}`}
            hitSlop={8}
            onPress={() => {
              tapHaptic(vibration);
              onEdit(task);
            }}
            style={({ pressed }) => [
              styles.edit,
              { opacity: pressed ? 0.5 : 1 },
            ]}>
            <Icon name="edit-2" size={13} color={t.ink2} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function instanceKey(instance: DayInstance): string {
  return `${instance.task.id}|${instance.date}`;
}

const styles = StyleSheet.create({
  row: {
    borderTopWidth: 1,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    alignItems: 'flex-start',
  },
  timeCol: {
    width: 62,
    alignItems: 'flex-start',
    paddingTop: 1,
  },
  clock: {
    fontFamily: FONTS.monoBold,
    fontWeight: '700',
    fontSize: 20,
    lineHeight: 23,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  colorTick: {
    width: 18,
    height: 2,
    marginTop: 8,
  },
  main: { flex: 1, minWidth: 0 },
  tags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    minHeight: 14,
  },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tagDot: { width: 5, height: 5, borderRadius: RADIUS.pill },
  nowTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  nowDot: { width: 5, height: 5, borderRadius: RADIUS.pill },
  title: {
    marginTop: 5,
    letterSpacing: -0.2,
    fontFamily: FONTS.semi,
    fontSize: 16.5,
    lineHeight: 22,
  },
  desc: { marginTop: 3 },
  side: { alignItems: 'center', gap: 10, paddingTop: 1 },
  check: {
    width: 27,
    height: 27,
    borderRadius: 1,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edit: {
    width: 27,
    height: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
