import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import { countOverdue } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

import { Hatch } from './ui/Editorial';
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
        <View style={[styles.bar, { backgroundColor: t.panel }]}>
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
                  <View style={[styles.addButton, { backgroundColor: t.alert }]}>
                    <Icon name="plus" size={24} color={t.alertInk} />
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
                  pressed && !focused && { opacity: 0.55 },
                ]}>
                <View>
                  <Icon name={meta.icon} size={19} color={focused ? t.panelInk : t.panelMuted} />
                  {badge > 0 ? (
                    <View style={[styles.badge, { backgroundColor: t.alert }]}>
                      <AppText variant="micro" color={t.alertInk} style={styles.badgeText}>
                        {badge > 9 ? '9+' : badge}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <AppText
                  variant="micro"
                  color={focused ? t.panelInk : t.panelMuted}
                  style={[styles.label, focused && { fontFamily: FONTS.semi }]}>
                  {meta.label}
                </AppText>
                <View
                  style={[
                    styles.indicator,
                    { backgroundColor: focused ? t.alert : 'transparent' },
                  ]}
                />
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
                backgroundColor: t.panel,
                paddingBottom: Math.max(insets.bottom, 18) + 8,
              },
            ]}>
            <View style={[styles.grabber, { backgroundColor: t.panelMuted }]} />
            <View style={styles.sheetHead}>
              <View style={styles.sheetTitleRow}>
                <AppText variant="label" color={t.panelMuted}>
                  Add
                </AppText>
                <View style={[styles.sheetRule, { backgroundColor: t.panelMuted }]} />
                <AppText variant="micro" color={t.panelMuted}>
                  01
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={10}
                onPress={closeAdd}
                style={[styles.sheetClose, { borderColor: t.panelMuted }]}>
                <Icon name="x" size={16} color={t.panelInk} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New alarm: task, reminder and alarm"
              onPress={openAlarm}
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: t.alert, opacity: pressed ? 0.88 : 1 },
              ]}>
              <View style={styles.optionTop}>
                <View style={styles.alarmTitleRow}>
                  <View style={[styles.optionIcon, { backgroundColor: t.panel }]}>
                    <Icon name="bell" size={18} color={t.alertInk} />
                  </View>
                  <View style={styles.optionCopy}>
                    <AppText variant="bodyStrong" color={t.alertInk} style={styles.optionTitle}>
                      New alarm
                    </AppText>
                    <AppText variant="micro" color={t.alertMuted} style={{ marginTop: 2 }}>
                      Task · reminder · full-screen alarm
                    </AppText>
                  </View>
                </View>
                <View style={[styles.optionArrow, { backgroundColor: t.alertSoft }]}>
                  <Icon name="arrow-up-right" size={17} color={t.alertInk} />
                </View>
              </View>
              <Hatch height={34} lines={22} color={t.alertMuted} style={styles.optionHatch} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New note"
              onPress={openNote}
              style={({ pressed }) => [
                styles.option,
                styles.noteOption,
                { borderColor: t.panelMuted, opacity: pressed ? 0.75 : 1 },
              ]}>
              <View style={styles.optionTop}>
                <View style={styles.alarmTitleRow}>
                  <View style={[styles.optionIcon, { borderColor: t.panelMuted, borderWidth: 1 }]}>
                    <Icon name="edit-3" size={18} color={t.panelInk} />
                  </View>
                  <View style={styles.optionCopy}>
                    <AppText variant="bodyStrong" color={t.panelInk} style={styles.optionTitle}>
                      New note
                    </AppText>
                    <AppText variant="micro" color={t.panelMuted} style={{ marginTop: 2 }}>
                      Capture a thought instantly
                    </AppText>
                  </View>
                </View>
                <View style={[styles.optionArrow, { borderColor: t.panelMuted, borderWidth: 1 }]}>
                  <Icon name="arrow-up-right" size={17} color={t.panelInk} />
                </View>
              </View>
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
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 4,
    minHeight: 62,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 8,
    paddingBottom: 5,
    minHeight: 52,
  },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    zIndex: 2,
  },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1F221A',
  },
  label: { fontSize: 9, letterSpacing: 0.8 },
  indicator: { width: 14, height: 2, marginTop: 1 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -12,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 8, lineHeight: 11, color: '#F7E9DC', letterSpacing: 0 },
  modal: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 10,
  },
  grabber: {
    width: 38,
    height: 3,
    alignSelf: 'center',
    marginBottom: 4,
    opacity: 0.6,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 12,
  },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  sheetRule: { flex: 1, height: 1, opacity: 0.35 },
  sheetClose: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    padding: 15,
    minHeight: 82,
  },
  noteOption: {
    borderWidth: 1,
    marginBottom: 2,
  },
  optionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  alarmTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  optionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: { flex: 1 },
  optionTitle: { fontSize: 16, letterSpacing: -0.2 },
  optionArrow: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionHatch: { marginTop: 13 },
});
