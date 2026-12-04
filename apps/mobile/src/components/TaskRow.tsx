import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { fmtTime12, isPast, relativeDay } from '@/lib/datetime';
import { autoColor, colorHex, ON_CARD, ON_CARD_MUTED, ON_CARD_STRONG } from '@/lib/palette';
import { PRIORITIES, isInstanceDone } from '@/lib/tasks';
import { FONTS, RADIUS, shadow } from '@/lib/theme';
import type { DayInstance, Task } from '@/lib/types';

import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

export function TaskRow({
  task,
  date,
  onToggle,
  onPress,
  showDate = false,
  statusChip,
}: {
  task: Task;
  date: string;
  onToggle: (task: Task, date: string) => void;
  onPress: (task: Task) => void;
  showDate?: boolean;
  statusChip?: string | null;
}) {
  const t = useTheme();
  const done = isInstanceDone(task, date);
  const past = isPast(date, task.time) && !done;
  const prio = PRIORITIES[task.priority] || PRIORITIES.medium;
  const cardColor = colorHex(task.color || autoColor(task.id));

  return (
    <View
      style={[
        styles.card,
        shadow,
        {
          backgroundColor: cardColor,
          opacity: done ? 0.58 : 1,
          borderWidth: past ? 2 : 0,
          borderColor: past ? t.danger : 'transparent',
        },
      ]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? 'Mark as not done' : 'Mark as done'}
        hitSlop={8}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggle(task, date);
        }}
        style={[styles.check, done && styles.checkDone]}>
        {done ? <Icon name="check" size={12} color="#f6f4ec" /> : null}
      </Pressable>
      <Pressable style={styles.main} onPress={() => onPress(task)}>
        <View style={styles.top}>
          <AppText variant="time" color={ON_CARD_STRONG}>
            {fmtTime12(task.time)}
          </AppText>
          {showDate ? (
            <AppText variant="tiny" color={ON_CARD_MUTED} style={{ fontFamily: FONTS.semi }}>
              {relativeDay(date)}
            </AppText>
          ) : null}
          <View style={styles.prio}>
            <View style={[styles.prioDot, { backgroundColor: prio.color }]} />
            <AppText variant="tiny" color={ON_CARD} style={{ fontFamily: FONTS.bold }}>
              {prio.label}
            </AppText>
          </View>
          {task.repeat === 'daily' ? (
            <View style={[styles.tag, { backgroundColor: 'rgba(25,24,19,0.82)' }]}>
              <Icon name="repeat" size={10} color="#f2efe4" />
              <AppText variant="micro" color="#f2efe4">
                daily
              </AppText>
            </View>
          ) : null}
          {statusChip ? (
            <View style={styles.tag}>
              <AppText variant="micro" color={ON_CARD}>
                {statusChip}
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText
          variant="bodyStrong"
          color={ON_CARD}
          numberOfLines={2}
          style={[
            styles.title,
            done && { textDecorationLine: 'line-through', color: 'rgba(25,24,19,0.55)' },
          ]}>
          {task.title}
        </AppText>
        {task.desc ? (
          <AppText variant="small" color={ON_CARD_MUTED} numberOfLines={1}>
            {task.desc}
          </AppText>
        ) : null}
      </Pressable>
    </View>
  );
}

export function instanceKey(instance: DayInstance): string {
  return `${instance.task.id}|${instance.date}`;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    borderRadius: RADIUS.md,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'rgba(25,24,19,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkDone: { backgroundColor: ON_CARD, borderColor: ON_CARD },
  main: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  prio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  prioDot: { width: 6, height: 6, borderRadius: 3 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  title: { marginTop: 4, letterSpacing: -0.1 },
});
