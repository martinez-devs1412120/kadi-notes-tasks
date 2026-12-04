import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { countOverdue } from '@/lib/tasks';
import { FONTS, RADIUS, shadowLg } from '@/lib/theme';
import { useStore } from '@/store/useStore';

import { Icon, type IconName } from './ui/Icon';
import { AppText } from './ui/Text';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Today', icon: 'sun' },
  tasks: { label: 'Tasks', icon: 'check-square' },
  notes: { label: 'Notes', icon: 'file-text' },
  monitor: { label: 'Monitor', icon: 'bar-chart-2' },
  settings: { label: 'Settings', icon: 'settings' },
};

export function KadiTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tasks = useStore((s) => s.tasks);
  const now = useNow();
  const overdue = countOverdue(tasks, now);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View
        style={[
          styles.bar,
          { backgroundColor: t.surface, borderColor: t.line },
          shadowLg,
        ]}>
        {state.routes.map((route, index) => {
          const meta = TABS[route.name];
          if (!meta) return null;
          const focused = state.index === index;
          const badge = route.name === 'tasks' ? overdue : 0;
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
                focused && { backgroundColor: t.ink },
                pressed && !focused && { opacity: 0.6 },
              ]}>
              <View>
                <Icon
                  name={meta.icon}
                  size={18}
                  color={focused ? t.accent : t.ink3}
                />
                {badge > 0 ? (
                  <View style={[styles.badge, { backgroundColor: t.danger, borderColor: t.surface }]}>
                    <AppText variant="micro" color="#fff" style={styles.badgeText}>
                      {badge > 9 ? '9+' : badge}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText
                variant="micro"
                color={focused ? t.bg : t.ink3}
                style={[styles.label, { fontFamily: focused ? FONTS.bold : FONTS.medium }]}>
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
    paddingHorizontal: 14,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 26,
    borderWidth: 1,
    padding: 6,
    gap: 2,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  label: { fontSize: 9.5, letterSpacing: 0.2 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: { fontSize: 8, lineHeight: 10 },
});
