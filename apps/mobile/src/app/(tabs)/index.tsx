import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TaskRow } from '@/components/TaskRow';
import { Rule } from '@/components/ui/Editorial';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { todayStr } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { filterTasks } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

/**
 * Tasks home: one full-width add block, the underline search, and the task
 * list. The add block expands a circular menu for a new alarm or note.
 */
export default function TasksScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const now = useNow();
  const today = todayStr(now);
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const vibration = useStore((s) => s.settings.vibration);
  const highlight = useUiStore((s) => s.highlight);
  const clearHighlight = useUiStore((s) => s.clearHighlight);
  const setAddDate = useUiStore((s) => s.setAddDate);

  const [query, setQuery] = useState('');
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const offsets = useRef<Record<string, number>>({});
  const addRef = useRef<ViewInstance>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuReady, setMenuReady] = useState(false);
  const [scale] = useState(() => new Animated.Value(0));
  const [contentOpacity] = useState(() => new Animated.Value(0));

  // Keep the shared Add action dated to today while this tab is focused.
  useFocusEffect(
    useCallback(() => {
      setAddDate(today);
      return () => setAddDate(null);
    }, [setAddDate, today]),
  );

  const list = filterTasks(tasks, 'all', query, now);

  // A notification tap clears the search and scrolls its task into view.
  useEffect(() => {
    if (!highlight) return;
    // Synchronizes the search field with an incoming notification highlight.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery('');
    const scrollTimer = setTimeout(() => {
      const y = offsets.current[`${highlight.taskId}|${highlight.date}`];
      if (y != null) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 110), animated: true });
      }
    }, 450);
    const clearTimer = setTimeout(clearHighlight, 9_000);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [clearHighlight, highlight]);

  const center = origin ?? { x: width / 2, y: height * 0.4 };
  const radius = Math.max(
    Math.hypot(center.x, center.y),
    Math.hypot(width - center.x, center.y),
    Math.hypot(center.x, height - center.y),
    Math.hypot(width - center.x, height - center.y),
  );
  const diameter = radius * 2 + 32;

  useEffect(() => {
    if (!menuOpen) return;
    scale.setValue(0);
    contentOpacity.setValue(0);
    // Do not let a fast double-tap on the add block hit an option that is still
    // fading in.
    const readyTimer = setTimeout(() => setMenuReady(true), 460);
    const animation = Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 240,
        delay: 170,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => {
      clearTimeout(readyTimer);
      animation.stop();
    };
  }, [contentOpacity, menuOpen, scale]);

  const closeMenu = useCallback(() => {
    setMenuReady(false);
    const animation = Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start(({ finished }) => {
      if (finished) setMenuOpen(false);
    });
  }, [contentOpacity, scale]);

  const openMenu = () => {
    tapHaptic(vibration);
    setMenuReady(false);
    const node = addRef.current;
    if (!node) {
      setOrigin({ x: width / 2, y: height * 0.4 });
      setMenuOpen(true);
      return;
    }
    node.measureInWindow((x, y, w, h) => {
      setOrigin({ x: x + w / 2, y: y + h / 2 });
      setMenuOpen(true);
    });
  };

  const addAlarm = () => {
    setMenuOpen(false);
    router.push({
      pathname: '/task/[id]',
      params: { id: 'new', date: today },
    });
  };

  const addNote = () => {
    setMenuOpen(false);
    router.push('/note/new');
  };

  const editTask = (task: Task) => router.push(`/task/${task.id}`);

  return (
    <Screen scrollRef={scrollRef}>
      <Pressable
        ref={addRef}
        accessibilityRole="button"
        accessibilityLabel="Add"
        onPress={openMenu}
        style={({ pressed }) => [
          styles.addBlock,
          { backgroundColor: t.alert, opacity: pressed ? 0.9 : 1 },
        ]}>
        <View style={styles.plus}>
          <View style={[styles.plusBar, styles.plusHorizontal, { backgroundColor: t.alertInk }]} />
          <View style={[styles.plusBar, styles.plusVertical, { backgroundColor: t.alertInk }]} />
        </View>
      </Pressable>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search tasks" />

      {list.length === 0 ? (
        <EmptyState
          icon="calendar"
          message={
            query.trim() ? `No tasks matching “${query.trim()}”.` : 'No tasks yet.'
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

      <Modal
        visible={menuOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeMenu}>
        <StatusBar style="light" />
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: t.overlay,
              opacity: scale.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }),
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close add menu"
          onPress={closeMenu}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View
          pointerEvents="none"
          style={[
            styles.circle,
            {
              left: center.x - diameter / 2,
              top: center.y - diameter / 2,
              width: diameter,
              height: diameter,
              borderRadius: diameter / 2,
              backgroundColor: t.panel,
              transform: [{ scale }],
            },
          ]}
        />

        <Animated.View
          pointerEvents={menuReady ? 'box-none' : 'none'}
          accessibilityElementsHidden={!menuReady}
          importantForAccessibility={menuReady ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.menu,
            {
              paddingTop: insets.top + 18,
              paddingBottom: insets.bottom + 24,
              opacity: contentOpacity,
            },
          ]}>
          <View style={[styles.menuHead, styles.menuGutter]}>
            <AppText variant="label" color={t.panelMuted}>
              Add
            </AppText>
            <Rule color={t.panelMuted} style={styles.headRule} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close add menu"
              hitSlop={12}
              onPress={closeMenu}>
              <AppText variant="micro" color={t.panelMuted}>
                Close
              </AppText>
            </Pressable>
          </View>

          <View pointerEvents="box-none" style={styles.menuBody}>
            <View pointerEvents="box-none" style={styles.menuStack}>
              <AppText
                variant="micro"
                color={t.panelMuted}
                style={[styles.kicker, styles.menuGutter]}>
                What are we adding?
              </AppText>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="New alarm: task and full-screen alarm"
                onPress={addAlarm}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: t.alert, opacity: pressed ? 0.9 : 1 },
                ]}>
                <View style={styles.optionCopy}>
                  <AppText variant="monoSmall" color={t.alertMuted}>
                    01
                  </AppText>
                  <AppText variant="subtitle" color={t.alertInk} style={styles.optionTitle}>
                    New alarm
                  </AppText>
                  <AppText variant="micro" color={t.alertMuted} style={styles.optionMeta}>
                    Task · full-screen alarm
                  </AppText>
                </View>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="New note"
                onPress={addNote}
                style={({ pressed }) => [
                  styles.option,
                  styles.noteOption,
                  { borderColor: t.panelMuted, opacity: pressed ? 0.72 : 1 },
                ]}>
                <View style={styles.optionCopy}>
                  <AppText variant="monoSmall" color={t.panelMuted}>
                    02
                  </AppText>
                  <AppText variant="subtitle" color={t.panelInk} style={styles.optionTitle}>
                    New note
                  </AppText>
                  <AppText variant="micro" color={t.panelMuted} style={styles.optionMeta}>
                    Capture a thought
                  </AppText>
                </View>
              </Pressable>
            </View>
          </View>

          <AppText variant="micro" color={t.panelMuted} style={styles.footer}>
            Kadi / add
          </AppText>
        </Animated.View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBlock: {
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBar: { position: 'absolute' },
  plusHorizontal: { width: 52, height: 2 },
  plusVertical: { width: 2, height: 52 },
  circle: { position: 'absolute' },
  menu: {
    flex: 1,
  },
  menuGutter: { paddingHorizontal: 16 },
  menuHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headRule: { flex: 1, opacity: 0.35 },
  menuBody: {
    flex: 1,
    justifyContent: 'center',
  },
  menuStack: { gap: 10 },
  kicker: { marginBottom: 4 },
  option: {
    minHeight: 104,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  noteOption: { borderTopWidth: 1, borderBottomWidth: 1 },
  optionCopy: { gap: 2 },
  optionTitle: { fontSize: 22, marginTop: 1 },
  optionMeta: { marginTop: 1 },
  footer: { textAlign: 'center' },
});
