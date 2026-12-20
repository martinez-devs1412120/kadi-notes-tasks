import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

/** 3 × 3 dot mark used in the top-right of every screen. */
export function DotMatrix() {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open settings"
      hitSlop={12}
      onPress={() => router.push('/settings')}
      style={({ pressed }) => [styles.grid, { opacity: pressed ? 0.55 : 1 }]}>
      {Array.from({ length: 9 }, (_, index) => (
        <View key={index} style={[styles.dot, { backgroundColor: t.ink }]} />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'space-between',
    justifyContent: 'space-between',
  },
  dot: { width: 3, height: 3 },
});
