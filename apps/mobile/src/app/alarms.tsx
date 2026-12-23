import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmComposer } from '@/components/AlarmComposer';
import { TaskRow } from '@/components/TaskRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { CloseButton, ListIconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { SearchBar } from '@/components/ui/SearchBar';
import { TopBar } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { alarmBuckets, type AlarmTab } from '@/lib/tasks';
import { MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

const TAB_OPTIONS: { id: AlarmTab; label: string }[] = [
  { id: 'incoming', label: 'Incoming' },
  { id: 'done', label: 'Done' },
];

/**
 * Alarm workspace: the inline new-alarm form opens by default. The list icon in
 * the top-right holds the total alarm count and opens the searchable list, split
 * into Incoming (default) and Done tabs.
 */
export default function AlarmsScreen() {
  const t = useTheme();
  const now = useNow(30_000);
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const highlight = useUiStore((s) => s.highlight);
  const clearHighlight = useUiStore((s) => s.clearHighlight);

  const [listOpen, setListOpen] = useState(false);
  const [tab, setTab] = useState<AlarmTab>('incoming');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const offsets = useRef<Record<string, number>>({});
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const alarmCount = tasks.filter((task) => !task.deletedAt).length;
  const buckets = alarmBuckets(tasks, query, now);
  const visible = buckets[tab];

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!highlight) return;
    // A notification tap reveals the highlighted row in its matching tab even
    // if a search was active.
    const current = alarmBuckets(useStore.getState().tasks, '', new Date());
    const targetTab = current.done.some((item) => item.task.id === highlight.taskId)
      ? 'done'
      : 'incoming';
    const openTimer = setTimeout(() => {
      setListOpen(true);
      setQuery('');
      setTab(targetTab);
    }, 0);
    const scrollTimer = setTimeout(() => {
      const exact = offsets.current[`${highlight.taskId}|${highlight.date}`];
      const fallback = Object.entries(offsets.current).find(([key]) =>
        key.startsWith(`${highlight.taskId}|`),
      )?.[1];
      const y = exact ?? fallback;
      if (y != null) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
      }
    }, 500);
    const clearTimer = setTimeout(clearHighlight, 9_000);
    return () => {
      clearTimeout(openTimer);
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [clearHighlight, highlight]);

  const flashSaved = () => {
    setSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 2_400);
  };

  const closeScreen = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const editTask = (task: Task) => {
    setListOpen(false);
    router.push(`/task/${task.id}`);
  };

  return (
    <KeyboardAvoidingView style={[styles.safe, { backgroundColor: t.bg }]} behavior="padding">
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <TopBar
          left={<CloseButton label="Close alarms" onPress={closeScreen} />}
          title="Alarms"
          right={
            <ListIconButton
              label="Open alarm list"
              count={alarmCount}
              onPress={() => setListOpen(true)}
            />
          }
        />

        <ScrollView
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
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={listOpen}
        animationType="slide"
        onRequestClose={() => setListOpen(false)}>
        <SafeAreaView style={[styles.modalSafe, { backgroundColor: t.bg }]} edges={['top', 'bottom']}>
          <View style={styles.modalInner}>
            <TopBar
              left={
                <CloseButton label="Close alarm list" onPress={() => setListOpen(false)} />
              }
              title="Alarm list"
              right={
                <AppText variant="monoSmall" color={t.ink3}>
                  {String(visible.length).padStart(2, '0')}
                </AppText>
              }
            />

            <View style={styles.tabs}>
              <Segmented options={TAB_OPTIONS} value={tab} onChange={setTab} />
            </View>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Search alarms" />

            <ScrollView
              ref={scrollRef}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {visible.length === 0 ? (
                <EmptyState
                  icon={tab === 'done' ? 'check' : 'bell'}
                  message={
                    query.trim()
                      ? `No alarms matching “${query.trim()}”.`
                      : tab === 'incoming'
                        ? 'No incoming alarms.'
                        : 'No completed alarms yet.'
                  }
                />
              ) : (
                visible.map(({ task, date }) => {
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
          </View>
        </SafeAreaView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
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
    marginTop: 8,
  },
  savedDot: { width: 5, height: 5, borderRadius: 3 },
  modalSafe: { flex: 1 },
  modalInner: { flex: 1, width: '100%', alignSelf: 'center', maxWidth: MAX_CONTENT_WIDTH },
  tabs: { paddingHorizontal: 16, marginTop: 12 },
  listContent: { paddingBottom: 48 },
});
