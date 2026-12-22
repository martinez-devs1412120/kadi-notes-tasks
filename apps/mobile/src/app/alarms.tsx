import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmComposer } from '@/components/AlarmComposer';
import { TaskRow } from '@/components/TaskRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Panel';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { filterTasks } from '@/lib/tasks';
import { MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

/**
 * Alarm workspace: the inline new-alarm form first, then the searchable list of
 * every alarm. This is where the old home list/search moved.
 */
export default function AlarmsScreen() {
  const t = useTheme();
  const now = useNow(30_000);
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const highlight = useUiStore((s) => s.highlight);
  const clearHighlight = useUiStore((s) => s.clearHighlight);

  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const offsets = useRef<Record<string, number>>({});
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const list = filterTasks(tasks, 'all', query, now);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!highlight) return;
    // A notification tap should reveal its row even if a search was active.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery('');
    const scrollTimer = setTimeout(() => {
      const y = offsets.current[`${highlight.taskId}|${highlight.date}`];
      if (y != null) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
      }
    }, 450);
    const clearTimer = setTimeout(clearHighlight, 9_000);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [clearHighlight, highlight]);

  const flashSaved = () => {
    setSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 2_400);
  };

  const editTask = (task: Task) => router.push(`/task/${task.id}`);

  return (
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: t.bg }]}
      behavior="padding">
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close alarms"
            hitSlop={10}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
            style={({ pressed }) => [
              styles.close,
              {
                borderColor: t.lineStrong,
                backgroundColor: pressed ? t.surface2 : 'transparent',
              },
            ]}>
            <Icon name="chevron-down" size={20} color={t.ink} />
          </Pressable>
          <AppText variant="label" color={t.ink}>
            Alarms
          </AppText>
          <AppText variant="monoSmall" color={t.ink2}>
            {String(list.length).padStart(2, '0')}
          </AppText>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <AlarmComposer onSaved={flashSaved} />

          {saved ? (
            <View style={[styles.saved, { borderColor: t.alert }]}>
              <View style={[styles.savedDot, { backgroundColor: t.alert }]} />
              <AppText variant="micro" color={t.ink2}>
                Alarm saved
              </AppText>
            </View>
          ) : null}

          <SectionLabel
            right={
              <AppText variant="micro" color={t.ink2}>
                {list.length} shown
              </AppText>
            }>
            Alarm list
          </SectionLabel>

          <SearchBar value={query} onChangeText={setQuery} placeholder="Search alarms" />

          {list.length === 0 ? (
            <EmptyState
              icon="bell"
              message={
                query.trim()
                  ? `No alarms matching “${query.trim()}”.`
                  : 'No alarms yet. Add one above.'
              }
            />
          ) : (
            list.map(({ task, date }) => {
              const key = `${task.id}|${date}`;
              return (
                <View
                  key={key}
                  onLayout={(event) => {
                    offsets.current[key] = event.nativeEvent.layout.y;
                  }}>
                  <TaskRow
                    task={task}
                    date={date}
                    onToggle={(item, day) => toggleTask(item.id, day)}
                    onEdit={editTask}
                    highlighted={highlight?.taskId === task.id && highlight.date === date}
                  />
                </View>
              );
            })
          )}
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
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  close: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingBottom: 56,
  },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  savedDot: { width: 5, height: 5, borderRadius: 3 },
});
