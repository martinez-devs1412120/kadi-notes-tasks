import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { DisplayNumber, Hatch, Rule } from '@/components/ui/Editorial';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import {
  dateFromStr,
  dateToISO,
  defaultTaskTime,
  fmtDate,
  fmtTime12,
  isDateStr,
  timeStrFromDate,
  todayStr,
} from '@/lib/datetime';
import { COLORS, autoColor, colorHex, ON_CARD } from '@/lib/palette';
import { PRIORITIES, PRIORITY_IDS, REMIND_OPTIONS } from '@/lib/tasks';
import { FONTS, MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { ColorId, Priority, Repeat } from '@/lib/types';
import { uid } from '@/lib/uid';
import { useStore } from '@/store/useStore';

const REMIND_LABEL: Record<number, string> = {
  0: 'At time',
  5: '5 min',
  10: '10 min',
  15: '15 min',
  30: '30 min',
  60: '1 hour',
};

export default function TaskEditorScreen() {
  const t = useTheme();
  const { id, date: dateParam } = useLocalSearchParams<{ id: string; date?: string }>();
  const isNew = id === 'new';
  const task = useStore((s) => s.tasks.find((item) => item.id === id && !item.deletedAt));
  const saveTask = useStore((s) => s.saveTask);
  const deleteTask = useStore((s) => s.deleteTask);
  const pruneTaskSnoozes = useStore((s) => s.pruneTaskSnoozes);

  const [newId] = useState(() => uid());
  const [form, setForm] = useState(() => ({
    title: task?.title || '',
    desc: task?.desc || '',
    date: task?.date || (dateParam && isDateStr(dateParam) ? dateParam : todayStr()),
    time: task?.time || defaultTaskTime(),
    priority: (task?.priority || 'medium') as Priority,
    remindBefore: task?.remindBefore ?? 10,
    alarm: task?.alarm ?? true,
    repeat: (task?.repeat || 'none') as Repeat,
    color: (task?.color || autoColor(task?.id || newId)) as ColorId,
  }));
  const [error, setError] = useState('');
  const [showDate, setShowDate] = useState(false);
  const [showTime, setShowTime] = useState(false);

  if (!isNew && !task) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
        <View style={styles.missing}>
          <AppText variant="subtitle">Task not found</AppText>
          <Button label="Go back" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const save = () => {
    const title = form.title.trim();
    if (!title) {
      setError('Give the task a title.');
      return;
    }
    if (!dateToISO(form.date, form.time)) {
      setError('That date or time is not valid.');
      return;
    }

    const scheduleChanged =
      !!task &&
      (task.date !== form.date ||
        task.time !== form.time ||
        task.repeat !== form.repeat ||
        task.remindBefore !== form.remindBefore ||
        (task.alarm ?? true) !== form.alarm);
    if (scheduleChanged && task) {
      pruneTaskSnoozes(task.id);
    }

    saveTask({
      ...(task || {
        id: newId,
        createdAt: new Date().toISOString(),
        done: false,
        doneAt: null,
        completions: {},
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      }),
      title,
      desc: form.desc.trim(),
      date: form.date,
      time: form.time,
      priority: form.priority,
      remindBefore: form.remindBefore,
      alarm: form.alarm,
      repeat: form.repeat,
      color: form.color,
    });
    router.back();
  };

  const confirmDelete = () => {
    if (!task) return;
    Alert.alert('Delete task?', `“${task.title}” will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTask(task.id);
          router.back();
        },
      },
    ]);
  };

  const [clock, meridiem] = fmtTime12(form.time).split(' ');
  const clockHead = clock.slice(0, -1);
  const clockTail = clock.slice(-1);

  return (
    // Outermost KAV so its frame matches the window; Android is edge-to-edge
    // and needs `padding` on both platforms or the keyboard covers the form.
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: t.bg }]}
      behavior="padding">
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.close,
              { borderColor: t.lineStrong, backgroundColor: pressed ? t.surface2 : 'transparent' },
            ]}>
            <Icon name="chevron-down" size={20} color={t.ink} />
          </Pressable>
          <AppText variant="label" color={t.ink2}>
            {isNew ? 'New alarm' : 'Task'}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save task"
            onPress={save}
            style={({ pressed }) => [
              styles.save,
              { backgroundColor: t.btnBg, opacity: pressed ? 0.78 : 1 },
            ]}>
            <AppText variant="tiny" color={t.btnFg} style={styles.saveText}>
              Save
            </AppText>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.heroMain}>
              <AppText variant="micro" color={t.ink2}>
                {isNew ? 'Alarm setup' : 'Edit alarm'}
              </AppText>
              <AppText variant="label" color={t.ink2} style={{ marginTop: 16 }}>
                Alarm time
              </AppText>
              <View style={styles.clockRow}>
                <DisplayNumber value={clockHead} tail={clockTail} size={46} />
                <AppText variant="label" color={t.ink2} style={{ marginBottom: 6 }}>
                  {meridiem}
                </AppText>
              </View>
            </View>
            <Hatch height={58} lines={15} style={styles.heroHatch} />
          </View>
          <Rule style={{ marginBottom: 18 }} />

          <Field
            label="Task"
            value={form.title}
            onChangeText={(title) => setForm((f) => ({ ...f, title }))}
            placeholder="e.g. Take vitamins"
            maxLength={120}
            autoFocus={isNew}
          />

          <Field
            label="Details (optional)"
            value={form.desc}
            onChangeText={(desc) => setForm((f) => ({ ...f, desc }))}
            placeholder="Any extra info…"
            multiline
            maxLength={500}
          />

          <View style={styles.twoCols}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowDate((value) => !value);
                setShowTime(false);
              }}
              style={[styles.pickerBox, { borderColor: t.lineStrong }]}>
              <AppText variant="label" color={t.ink2}>
                Date
              </AppText>
              <AppText variant="mono" style={{ marginTop: 5 }}>
                {fmtDate(form.date)}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowTime((value) => !value);
                setShowDate(false);
              }}
              style={[styles.pickerBox, { borderColor: t.lineStrong }]}>
              <AppText variant="label" color={t.ink2}>
                Time
              </AppText>
              <AppText variant="mono" style={{ marginTop: 5 }}>
                {fmtTime12(form.time)}
              </AppText>
            </Pressable>
          </View>

          {showDate ? (
            <View style={[styles.pickerWrap, { borderColor: t.line }]}>
              <DateTimePicker
                value={dateFromStr(form.date)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => {
                  if (Platform.OS !== 'ios') setShowDate(false);
                  if (event.type === 'set' && date) {
                    setForm((f) => ({ ...f, date: todayStr(date) }));
                  }
                }}
              />
              {Platform.OS === 'ios' ? (
                <Button label="Done" compact onPress={() => setShowDate(false)} />
              ) : null}
            </View>
          ) : null}

          {showTime ? (
            <View style={[styles.pickerWrap, { borderColor: t.line }]}>
              <DateTimePicker
                value={new Date(`2000-01-01T${form.time}`)}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => {
                  if (Platform.OS !== 'ios') setShowTime(false);
                  if (event.type === 'set' && date) {
                    setForm((f) => ({ ...f, time: timeStrFromDate(date) }));
                  }
                }}
              />
              {Platform.OS === 'ios' ? (
                <Button label="Done" compact onPress={() => setShowTime(false)} />
              ) : null}
            </View>
          ) : null}

          <AppText variant="label" color={t.ink2} style={styles.label}>
            Priority
          </AppText>
          <View style={styles.wrapRow}>
            {PRIORITY_IDS.map((priority) => {
              const active = form.priority === priority;
              const meta = PRIORITIES[priority];
              return (
                <Pressable
                  key={priority}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setForm((f) => ({ ...f, priority }))}
                  style={[
                    styles.priority,
                    {
                      backgroundColor: active ? t.btnBg : 'transparent',
                      borderColor: active ? t.btnBg : t.lineStrong,
                    },
                  ]}>
                  <View style={[styles.dot, { backgroundColor: meta.color }]} />
                  <AppText
                    variant="micro"
                    color={active ? t.btnFg : t.ink2}
                    style={{ fontFamily: FONTS.semi }}>
                    {meta.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText variant="label" color={t.ink2} style={styles.label}>
            Color
          </AppText>
          <View style={styles.swatches}>
            {COLORS.map((color) => {
              const active = form.color === color.id;
              return (
                <Pressable
                  key={color.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Color: ${color.id}`}
                  accessibilityState={{ selected: active }}
                  hitSlop={4}
                  onPress={() => setForm((f) => ({ ...f, color: color.id }))}
                  style={[
                    styles.swatchWrap,
                    { borderColor: active ? t.ink : 'transparent' },
                  ]}>
                  <View style={[styles.swatch, { backgroundColor: color.hex }]}>
                    {active ? <Icon name="check" size={14} color={ON_CARD} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.colorPreview, { borderColor: t.line }]}>
            <View style={[styles.previewRail, { backgroundColor: colorHex(form.color) }]} />
            <View style={styles.previewBody}>
              <AppText variant="micro" color={t.ink2}>
                Preview / {fmtTime12(form.time)}
              </AppText>
              <AppText variant="bodyStrong" color={t.ink} numberOfLines={1}>
                {form.title.trim() || 'Task preview'}
              </AppText>
            </View>
          </View>

          <AppText variant="label" color={t.ink2} style={styles.label}>
            Reminder
          </AppText>
          <View style={styles.wrapRow}>
            {REMIND_OPTIONS.map((minutes) => {
              const active = form.remindBefore === minutes;
              return (
                <Pressable
                  key={minutes}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setForm((f) => ({ ...f, remindBefore: minutes }))}
                  style={[
                    styles.remind,
                    {
                      backgroundColor: active ? t.alert : 'transparent',
                      borderColor: active ? t.alert : t.lineStrong,
                    },
                  ]}>
                  <AppText
                    variant="micro"
                    color={active ? t.alertInk : t.ink2}
                    style={{ fontFamily: FONTS.semi }}>
                    {REMIND_LABEL[minutes] || `${minutes} min`}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.alarmBox,
              {
                borderColor: form.alarm ? t.ink : t.line,
              },
            ]}>
            <SwitchRow
              label="Alarm at task time"
              description="Full screen · rings until done"
              value={form.alarm}
              onChange={(alarm) => setForm((f) => ({ ...f, alarm }))}
            />
          </View>

          <View style={[styles.repeatRow, { borderColor: t.line }]}>
            <SwitchRow
              label="Repeat daily"
              description="New instance every day"
              value={form.repeat === 'daily'}
              onChange={(value) =>
                setForm((f) => ({ ...f, repeat: value ? 'daily' : 'none' }))
              }
            />
          </View>

          {error ? (
            <AppText variant="small" color={t.danger} style={styles.error}>
              {error}
            </AppText>
          ) : null}

          {task ? (
            <Button
              label="Delete task"
              variant="danger"
              style={{ marginTop: 22 }}
              onPress={confirmDelete}
            />
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  close: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: {
    minWidth: 64,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 1,
  },
  saveText: { fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase' },
  content: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 48,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 14,
  },
  heroMain: { flex: 1, minWidth: 0 },
  clockRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  heroHatch: { marginBottom: 4 },
  twoCols: { flexDirection: 'row', gap: 10 },
  pickerBox: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    minHeight: 64,
    justifyContent: 'center',
  },
  pickerWrap: {
    borderWidth: 1,
    padding: 12,
    marginTop: 10,
    alignItems: 'center',
    gap: 8,
  },
  label: { marginTop: 20, marginBottom: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  priority: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 999 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  swatchWrap: {
    width: 36,
    height: 36,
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
  colorPreview: {
    marginTop: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  previewRail: { width: 4 },
  previewBody: { flex: 1, paddingVertical: 11, paddingHorizontal: 12, gap: 3 },
  remind: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  alarmBox: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingHorizontal: 0,
    marginTop: 16,
  },
  repeatRow: {
    marginTop: 16,
    borderTopWidth: 1,
    paddingTop: 2,
  },
  error: { marginTop: 14 },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
});
