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

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: highlighted ? t.surface2 : t.surface,
          borderColor: highlighted ? t.accent : t.line,
          opacity: done ? 0.62 : 1,
        },
      ]}>
      <View style={styles.body}>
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
              borderColor: done ? t.accent : t.lineStrong,
              backgroundColor: done ? t.accent : 'transparent',
            },
          ]}>
          {done ? <Icon name="check" size={15} color={t.onAccent} /> : null}
        </Pressable>

        <View style={styles.main}>
          <View style={styles.topRow}>
            <View style={styles.tags}>
              <View style={[styles.colorDot, { backgroundColor: cardColor }]} />
              <AppText variant="time" color={t.ink} style={styles.time}>
                {fmtTime12(task.time)}
              </AppText>
              {showDate ? (
                <AppText variant="tiny" color={t.ink2}>
                  {relativeDay(date)}
                </AppText>
              ) : null}
              <View style={styles.prio}>
                <View style={[styles.prioDot, { backgroundColor: prio.color }]} />
                <AppText variant="tiny" color={t.ink2}>
                  {prio.label}
                </AppText>
              </View>
              {task.repeat === 'daily' ? (
                <View style={styles.prio}>
                  <Icon name="repeat" size={10} color={t.ink2} />
                  <AppText variant="tiny" color={t.ink2}>
                    daily
                  </AppText>
                </View>
              ) : null}
              {showLate ? (
                <AppText
                  variant="micro"
                  color={t.danger}
                  uppercase
                  style={{ fontFamily: FONTS.semi }}>
                  late
                </AppText>
              ) : null}
              {statusChip ? (
                <AppText variant="micro" color={t.ink2} uppercase>
                  {statusChip}
                </AppText>
              ) : null}
              {highlighted ? (
                <View style={styles.reminder}>
                  <Icon name="bell" size={10} color={t.ink} />
                  <AppText variant="micro" color={t.ink} uppercase>
                    now
                  </AppText>
                </View>
              ) : null}
            </View>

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
                { backgroundColor: pressed ? t.surface2 : t.bgSoft },
              ]}>
              <Icon name="edit-2" size={13} color={t.ink2} />
            </Pressable>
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
            <AppText variant="small" color={t.ink2} numberOfLines={1}>
              {task.desc}
            </AppText>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function instanceKey(instance: DayInstance): string {
  return `${instance.task.id}|${instance.date}`;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 20,
    marginBottom: 10,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    alignItems: 'flex-start',
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  main: { flex: 1, minWidth: 0 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  tags: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  colorDot: { width: 7, height: 7, borderRadius: RADIUS.pill },
  time: { fontFamily: FONTS.semi, fontSize: 12.5, lineHeight: 16, letterSpacing: 0 },
  prio: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  prioDot: { width: 6, height: 6, borderRadius: RADIUS.pill },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  edit: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
    marginRight: -6,
  },
  title: {
    marginTop: 5,
    letterSpacing: -0.2,
    fontFamily: FONTS.semi,
    fontSize: 16,
    lineHeight: 21,
  },
});
