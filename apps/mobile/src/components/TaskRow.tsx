import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { fmtTime12, isPast, relativeDay } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { autoColor, colorHex } from '@/lib/palette';
import { PRIORITIES, isInstanceDone } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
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
  const prio = PRIORITIES[task.priority] || PRIORITIES.medium;
  const cardColor = colorHex(task.color || autoColor(task.id));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: highlighted ? t.bgSoft : t.surface,
          borderColor: highlighted ? t.accent : past ? t.danger : t.ink,
          opacity: done ? 0.62 : 1,
        },
      ]}>
      <View style={[styles.colorRail, { backgroundColor: cardColor }]} />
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
              borderColor: done ? t.ink : t.ink2,
              backgroundColor: done ? t.accent : 'transparent',
            },
          ]}>
          {done ? <Icon name="check" size={13} color={t.onAccent} /> : null}
        </Pressable>

        <View style={styles.main}>
          <View style={styles.topRow}>
            <View style={styles.tags}>
              <AppText variant="time" color={t.ink2}>
                {fmtTime12(task.time)}
              </AppText>
              {showDate ? (
                <AppText variant="micro" color={t.ink3} uppercase>
                  {relativeDay(date)}
                </AppText>
              ) : null}
              <View style={[styles.tag, { borderColor: t.line }]}>
                <View style={[styles.prioDot, { backgroundColor: prio.color }]} />
                <AppText variant="micro" color={t.ink2} uppercase>
                  {prio.label}
                </AppText>
              </View>
              {task.repeat === 'daily' ? (
                <View style={[styles.tag, { borderColor: t.ink }]}>
                  <Icon name="repeat" size={9} color={t.ink} />
                  <AppText variant="micro" color={t.ink} uppercase>
                    daily
                  </AppText>
                </View>
              ) : null}
              {statusChip ? (
                <View style={[styles.tag, { borderColor: t.line }]}>
                  <AppText variant="micro" color={t.ink2} uppercase>
                    {statusChip}
                  </AppText>
                </View>
              ) : null}
              {highlighted ? (
                <View style={[styles.tag, { borderColor: t.accent, backgroundColor: t.accent }]}>
                  <Icon name="bell" size={9} color={t.onAccent} />
                  <AppText variant="micro" color={t.onAccent} uppercase>
                    reminder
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
                {
                  borderColor: t.line,
                  backgroundColor: pressed ? t.surface2 : 'transparent',
                },
              ]}>
              <Icon name="edit-2" size={13} color={t.ink2} />
            </Pressable>
          </View>

          <AppText
            variant="bodyStrong"
            color={done ? t.ink3 : t.ink}
            numberOfLines={2}
            style={[
              styles.title,
              done && { textDecorationLine: 'line-through' },
            ]}>
            {task.title}
          </AppText>
          {task.desc ? (
            <AppText variant="small" color={t.ink3} numberOfLines={1}>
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
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 0,
    marginBottom: 10,
    overflow: 'hidden',
  },
  colorRail: { width: 4 },
  body: {
    flex: 1,
    flexDirection: 'row',
    gap: 11,
    padding: 12,
    alignItems: 'flex-start',
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 0,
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
    gap: 7,
    flexWrap: 'wrap',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  prioDot: { width: 5, height: 5, borderRadius: 0 },
  edit: {
    width: 27,
    height: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -2,
    marginRight: -2,
  },
  title: { marginTop: 5, letterSpacing: -0.1, fontFamily: FONTS.semi },
});
