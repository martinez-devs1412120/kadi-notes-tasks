import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import {
  dateToISO,
  defaultTaskTime,
  fmtTime12,
  todayStr,
} from '@/lib/datetime';
import { COLORS, autoColor, ON_CARD } from '@/lib/palette';
import { FONTS } from '@/lib/theme';
import type { ColorId, Repeat, Task } from '@/lib/types';
import { uid } from '@/lib/uid';
import { useStore } from '@/store/useStore';

import { WhenSheet } from './WhenSheet';
import { DisplayNumber, Rule } from './ui/Editorial';
import { Field } from './ui/Field';
import { Icon } from './ui/Icon';
import { SwitchRow } from './ui/SwitchRow';
import { AppText } from './ui/Text';

/**
 * The compact inline alarm form used by the alarm workspace. It deliberately
 * keeps only the clock, task/details, color and the two switches.
 */
export function AlarmComposer({
  onSaved,
  autoFocus = false,
}: {
  onSaved?: (task: Task) => void;
  autoFocus?: boolean;
}) {
  const t = useTheme();
  const saveTask = useStore((s) => s.saveTask);

  const [newId, setNewId] = useState(() => uid());
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState(() => todayStr());
  const [time, setTime] = useState(() => defaultTaskTime());
  const [alarm, setAlarm] = useState(true);
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [color, setColor] = useState<ColorId>(() => autoColor(newId));
  const [error, setError] = useState('');
  const [showWhen, setShowWhen] = useState(false);

  const [clock, meridiem] = fmtTime12(time).split(' ');
  const clockHead = clock.slice(0, -1);
  const clockTail = clock.slice(-1);

  const reset = () => {
    const next = uid();
    setNewId(next);
    setTitle('');
    setDesc('');
    setDate(todayStr());
    setTime(defaultTaskTime());
    setAlarm(true);
    setRepeat('none');
    setColor(autoColor(next));
    setError('');
  };

  const save = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give the alarm a title.');
      return;
    }
    if (!dateToISO(date, time)) {
      setError('That date or time is not valid.');
      return;
    }

    const task: Task = {
      id: newId,
      title: cleanTitle,
      desc: desc.trim(),
      date,
      time,
      priority: 'medium',
      remindBefore: 0,
      alarm,
      repeat,
      color,
      createdAt: new Date().toISOString(),
      done: false,
      doneAt: null,
      completions: {},
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    };
    saveTask(task);
    reset();
    onSaved?.(task);
  };

  return (
    <View>
      <View style={styles.head}>
        <AppText variant="label" color={t.ink2}>
          New alarm
        </AppText>
        <Rule style={styles.headRule} />
        <AppText variant="monoSmall" color={t.ink3}>
          01
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change alarm date and time"
        onPress={() => {
          Keyboard.dismiss();
          setShowWhen(true);
        }}
        style={({ pressed }) => [
          styles.when,
          {
            borderBottomColor: t.lineStrong,
            backgroundColor: pressed ? t.surface2 : 'transparent',
          },
        ]}>
        <View style={styles.whenCopy}>
          <View style={styles.clockRow}>
            <DisplayNumber value={clockHead} tail={clockTail} size={44} />
            <AppText variant="label" color={t.ink2} style={styles.meridiem}>
              {meridiem}
            </AppText>
          </View>
        </View>
        <View style={[styles.whenIcon, { borderColor: t.lineStrong }]}>
          <Icon name="clock" size={17} color={t.ink} />
        </View>
      </Pressable>

      <Field
        label="Task"
        value={title}
        onChangeText={(value) => {
          setTitle(value);
          if (error) setError('');
        }}
        placeholder="e.g. Take vitamins"
        maxLength={120}
        autoFocus={autoFocus}
      />

      <Field
        label="Details (optional)"
        value={desc}
        onChangeText={setDesc}
        placeholder="Any extra info…"
        multiline
        maxLength={500}
      />

      <View style={styles.colorSection}>
        <AppText variant="label" color={t.ink2}>
          Color
        </AppText>
        <View style={styles.swatches}>
          {COLORS.map((item) => {
            const active = color === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Color: ${item.id}`}
                accessibilityState={{ selected: active }}
                hitSlop={4}
                onPress={() => setColor(item.id)}
                style={[styles.swatchWrap, { borderColor: active ? t.ink : 'transparent' }]}>
                <View style={[styles.swatch, { backgroundColor: item.hex }]}>
                  {active ? <Icon name="check" size={14} color={ON_CARD} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.switchBlock, styles.switchTop, { borderColor: t.line }]}>
        <SwitchRow
          label="Alarm at task time"
          description="Full screen · rings until done"
          value={alarm}
          onChange={setAlarm}
        />
      </View>

      <View style={[styles.switchBlock, { borderColor: t.line }]}>
        <SwitchRow
          label="Repeat daily"
          description="New instance every day"
          value={repeat === 'daily'}
          onChange={(value) => setRepeat(value ? 'daily' : 'none')}
        />
      </View>

      {error ? (
        <AppText variant="small" color={t.danger} style={styles.error}>
          {error}
        </AppText>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save alarm"
        onPress={save}
        style={({ pressed }) => [
          styles.save,
          { backgroundColor: t.alert, opacity: pressed ? 0.82 : 1 },
        ]}>
        <AppText
          variant="label"
          color={t.alertInk}
          style={{ fontFamily: FONTS.monoBold, fontSize: 12, letterSpacing: 1.4 }}>
          Save alarm
        </AppText>
        <Icon name="arrow-right" size={17} color={t.alertInk} />
      </Pressable>

      <WhenSheet
        visible={showWhen}
        date={date}
        time={time}
        onChange={({ date: nextDate, time: nextTime }) => {
          setDate(nextDate);
          setTime(nextTime);
        }}
        onClose={() => setShowWhen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 2,
  },
  headRule: { flex: 1 },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  whenCopy: { flex: 1, minWidth: 0 },
  clockRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  meridiem: { marginBottom: 5 },
  whenIcon: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSection: { paddingHorizontal: 16, paddingTop: 18 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  swatchWrap: {
    width: 38,
    height: 38,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchBlock: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  switchTop: { borderTopWidth: 1, marginTop: 18 },
  error: { marginTop: 12, paddingHorizontal: 16 },
  save: {
    marginTop: 16,
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
