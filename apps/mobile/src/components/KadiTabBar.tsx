import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import { countOverdue } from '@/lib/tasks';
import { FONTS, RADIUS } from '@/lib/theme';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

import { Icon, type IconName } from './ui/Icon';
import { AppText } from './ui/Text';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Tasks', icon: 'check' },
  notes: { label: 'Notes', icon: 'file-text' },
  monitor: { label: 'Monitor', icon: 'activity' },
  settings: { label: 'Settings', icon: 'settings' },
};

/** Tasks · Notes · Add · Monitor · Settings, with Add as the center action. */
const SLOTS = ['index', 'notes', 'add', 'monitor', 'settings'] as const;

export function KadiTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tasks = useStore((s) => s.tasks);
  const vibration = useStore((s) => s.settings.vibration);
  const addDate = useUiStore((s) => s.addDate);
  const now = useNow();
  const overdue = countOverdue(tasks, now);
  const [adding, setAdding] = useState(false);

  const closeAdd = () => setAdding(false);
  // The dark theme flips the primary option to sage so it stays the loudest
  // thing in the sheet; charcoal-on-charcoal would sink into the background.
  const dark = t.mode === 'dark';
  const alarmBg = dark ? t.accent : t.panel;
  const alarmInk = dark ? t.onAccent : t.panelInk;
  const alarmMuted = dark ? t.onAccent : t.panelMuted;
  const alarmIconBg = dark ? t.panel : t.accent;
  const alarmIconColor = dark ? t.accent : t.onAccent;
  const openAlarm = () => {
    closeAdd();
    router.push({
      pathname: '/task/[id]',
      params: addDate ? { id: 'new', date: addDate } : { id: 'new' },
    });
  };
  const openNote = () => {
    closeAdd();
    router.push('/note/new');
  };

  return (
    <>
      <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View
          style={[
            styles.bar,
            { backgroundColor: t.surface, borderColor: t.line },
          ]}>
          {SLOTS.map((slot) => {
            if (slot === 'add') {
              return (
                <Pressable
                  key="add"
                  accessibilityRole="button"
                  accessibilityLabel="Add a task or note"
                  onPress={() => {
                    tapHaptic(vibration);
                    setAdding(true);
                  }}
                  style={({ pressed }) => [styles.addSlot, { opacity: pressed ? 0.82 : 1 }]}>
                  <View style={[styles.addButton, { backgroundColor: t.btnBg }]}>
                    <Icon name="plus" size={24} color={t.btnFg} />
                  </View>
                </Pressable>
              );
            }

            const route = state.routes.find((item) => item.name === slot);
            const meta = TABS[slot];
            if (!route || !meta) {
              return <View key={slot} style={styles.item} />;
            }
            const index = state.routes.indexOf(route);
            const focused = state.index === index;
            const badge = slot === 'index' ? overdue : 0;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={meta.label}
                onPress={() => {
                  if (!focused) {
                    tapHaptic(vibration);
                    navigateToTab(route.key);
                  }
                }}
                style={({ pressed }) => [
                  styles.item,
                  focused && { backgroundColor: t.surface2 },
                  pressed && !focused && { opacity: 0.6 },
                ]}>
                <View>
                  <Icon name={meta.icon} size={20} color={focused ? t.ink : t.ink3} />
                  {badge > 0 ? (
                    <View style={[styles.badge, { backgroundColor: t.accent }]}>
                      <AppText variant="micro" color={t.onAccent} style={styles.badgeText}>
                        {badge > 9 ? '9+' : badge}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <AppText
                  variant="micro"
                  color={focused ? t.ink : t.ink3}
                  style={[styles.label, focused && { fontFamily: FONTS.semi }]}>
                  {meta.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Modal
        visible={adding}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeAdd}>
        <View style={styles.modal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close add menu"
            onPress={closeAdd}
            style={[styles.backdrop, { backgroundColor: t.overlay }]}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: t.bg,
                borderColor: t.line,
                paddingBottom: Math.max(insets.bottom, 18) + 8,
              },
            ]}>
            <View style={[styles.grabber, { backgroundColor: t.lineStrong }]} />
            <View style={styles.sheetHead}>
              <AppText variant="label" color={t.ink2} uppercase>
                Add
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={10}
                onPress={closeAdd}
                style={[styles.sheetClose, { backgroundColor: t.bgSoft }]}>
                <Icon name="x" size={16} color={t.ink2} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New alarm: task, reminder and alarm"
              onPress={openAlarm}
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: alarmBg, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.optionIcon, { backgroundColor: alarmIconBg }]}>
                <Icon name="bell" size={20} color={alarmIconColor} />
              </View>
              <View style={styles.optionCopy}>
                <AppText variant="bodyStrong" color={alarmInk} style={styles.optionTitle}>
                  New alarm
                </AppText>
                <AppText variant="tiny" color={alarmMuted} style={dark ? { opacity: 0.66 } : undefined}>
                  Task, reminder and full-screen alarm
                </AppText>
              </View>
              <Icon name="arrow-up-right" size={18} color={alarmMuted} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New note"
              onPress={openNote}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: t.surface,
                  borderColor: t.line,
                  borderWidth: 1,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <View style={[styles.optionIcon, { backgroundColor: t.surface2 }]}>
                <Icon name="edit-3" size={20} color={t.ink} />
              </View>
              <View style={styles.optionCopy}>
                <AppText variant="bodyStrong" style={styles.optionTitle}>
                  New note
                </AppText>
                <AppText variant="tiny" color={t.ink2}>
                  Capture a thought instantly
                </AppText>
              </View>
              <Icon name="arrow-up-right" size={18} color={t.ink3} />
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 5,
    minHeight: 64,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 7,
    paddingBottom: 6,
    minHeight: 54,
    borderRadius: 20,
  },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    zIndex: 2,
  },
  addButton: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 10, letterSpacing: 0.2 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, lineHeight: 12, color: '#21241B' },
  modal: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 10,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderRadius: 22,
    padding: 15,
    minHeight: 80,
  },
  optionIcon: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: { flex: 1, gap: 1 },
  optionTitle: { fontSize: 16, letterSpacing: -0.2 },
});
