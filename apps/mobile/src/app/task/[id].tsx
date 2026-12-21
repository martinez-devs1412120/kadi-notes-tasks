import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WhenSheet } from '@/components/WhenSheet';
import { Button } from '@/components/ui/Button';
import { DisplayNumber } from '@/components/ui/Editorial';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import {
  dateToISO,
  defaultTaskTime,
  fmtTime12,
  isDateStr,
  todayStr,
} from '@/lib/datetime';
import { COLORS, autoColor, ON_CARD } from '@/lib/palette';
import { MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { ColorId, Repeat } from '@/lib/types';
import { uid } from '@/lib/uid';
import { useStore } from '@/store/useStore';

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
    alarm: task?.alarm ?? true,
    repeat: (task?.repeat || 'none') as Repeat,
    color: (task?.color || autoColor(task?.id || newId)) as ColorId,
  }));
  const [error, setError] = useState('');
  const [showWhen, setShowWhen] = useState(false);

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
      priority: task?.priority ?? 'medium',
      // Reminder lead-time is retired with the simplified form: the alarm
      // rings at its time, without an early nudge.
      remindBefore: 0,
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

  const openWhen = () => {
    Keyboard.dismiss();
    setShowWhen(true);
  };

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change alarm date and time"
            onPress={openWhen}
            style={({ pressed }) => [
              styles.when,
              {
                borderBottomColor: t.lineStrong,
                backgroundColor: pressed ? t.surface2 : 'transparent',
              },
            ]}>
            <View style={styles.whenCopy}>
              <View style={styles.clockRow}>
                <DisplayNumber value={clockHead} tail={clockTail} size={46} />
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

          <View style={styles.colorSection}>
            <AppText variant="label" color={t.ink2}>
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
          </View>

          <View
            style={[
              styles.switchBlock,
              styles.switchTop,
              { borderColor: t.line },
            ]}>
            <SwitchRow
              label="Alarm at task time"
              description="Full screen · rings until done"
              value={form.alarm}
              onChange={(alarm) => setForm((f) => ({ ...f, alarm }))}
            />
          </View>

          <View style={[styles.switchBlock, { borderColor: t.line }]}>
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
            <View style={styles.deleteWrap}>
              <Button label="Delete task" variant="danger" onPress={confirmDelete} />
            </View>
          ) : null}
        </ScrollView>

        <WhenSheet
          visible={showWhen}
          date={form.date}
          time={form.time}
          onChange={({ date, time }) => setForm((f) => ({ ...f, date, time }))}
          onClose={() => setShowWhen(false)}
        />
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
    paddingTop: 0,
    paddingBottom: 48,
  },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  whenCopy: { flex: 1, minWidth: 0 },
  clockRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  meridiem: { marginBottom: 6 },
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
  error: { marginTop: 14, paddingHorizontal: 16 },
  deleteWrap: { paddingHorizontal: 16, marginTop: 22 },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 16,
  },
});
