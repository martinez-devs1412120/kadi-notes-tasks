import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { countOverdue } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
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
      style={[
        styles.wrap,
        {
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: t.surface,
          borderTopColor: t.ink,
        },
      ]}>
      <View style={styles.bar}>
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
                index > 0 && { borderLeftWidth: 1, borderLeftColor: t.line },
                focused && { backgroundColor: t.accent },
                pressed && !focused && { backgroundColor: t.surface2 },
              ]}>
              <View>
                <Icon
                  name={meta.icon}
                  size={18}
                  color={focused ? t.onAccent : t.ink2}
                />
                {badge > 0 ? (
                  <View style={[styles.badge, { backgroundColor: t.danger, borderColor: t.surface }]}>
                    <AppText variant="micro" color={t.surface} style={styles.badgeText}>
                      {badge > 9 ? '9+' : badge}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText
                variant="micro"
                color={focused ? t.onAccent : t.ink2}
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
    alignItems: 'stretch',
    borderRadius: 0,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 8,
    paddingBottom: 7,
    borderRadius: 0,
  },
  label: { fontSize: 8.5, letterSpacing: 0.6 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    borderRadius: 0,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: { fontSize: 8, lineHeight: 10 },
});
