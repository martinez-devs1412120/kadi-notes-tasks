import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import { countOverdue } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';
import { useUiStore } from '@/store/useUiStore';

import { Icon, type IconName } from './ui/Icon';
import { AppText } from './ui/Text';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Tasks', icon: 'check-square' },
  notes: { label: 'Notes', icon: 'file-text' },
  monitor: { label: 'Monitor', icon: 'bar-chart-2' },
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

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: t.surface,
          borderTopColor: t.ink,
        },
      ]}>
      <View style={styles.bar}>
        {SLOTS.map((slot) => {
          if (slot === 'add') {
            return (
              <Pressable
                key="add"
                accessibilityRole="button"
                accessibilityLabel="Add a task"
                onPress={() => {
                  tapHaptic(vibration);
                  router.push({
                    pathname: '/task/[id]',
                    params: addDate ? { id: 'new', date: addDate } : { id: 'new' },
                  });
                }}
                style={({ pressed }) => [styles.addSlot, { opacity: pressed ? 0.82 : 1 }]}>
                <View
                  style={[
                    styles.addButton,
                    { backgroundColor: t.accent, borderColor: t.ink },
                  ]}>
                  <Icon name="plus" size={26} color={t.onAccent} />
                </View>
                <AppText
                  variant="micro"
                  color={t.ink}
                  uppercase
                  style={[styles.label, styles.addLabel]}>
                  Add
                </AppText>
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
                if (!focused) navigateToTab(route.key);
              }}
              style={({ pressed }) => [
                styles.item,
                focused && { backgroundColor: t.accent },
                pressed && !focused && { backgroundColor: t.surface2 },
              ]}>
              {focused ? (
                <View style={[styles.activeRail, { backgroundColor: t.ink }]} />
              ) : null}
              <View>
                <Icon
                  name={meta.icon}
                  size={21}
                  color={focused ? t.onAccent : t.ink2}
                />
                {badge > 0 ? (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: t.danger, borderColor: t.surface },
                    ]}>
                    <AppText variant="micro" color={t.surface} style={styles.badgeText}>
                      {badge > 9 ? '9+' : badge}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText
                variant="micro"
                color={focused ? t.onAccent : t.ink}
                uppercase
                style={[styles.label, { fontFamily: focused ? FONTS.bold : FONTS.mono }]}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingTop: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 0,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 10,
    paddingBottom: 8,
    minHeight: 60,
    borderRadius: 0,
  },
  activeRail: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: -20,
    paddingBottom: 8,
    zIndex: 2,
  },
  addButton: {
    width: 50,
    height: 50,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 10.5, letterSpacing: 0.6 },
  addLabel: { fontFamily: FONTS.bold },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 0,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: { fontSize: 9.5, lineHeight: 12 },
});
