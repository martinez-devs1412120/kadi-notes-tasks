import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS, RADIUS } from '@/lib/theme';

import { AppText } from './Text';

export function Chip({
  label,
  active,
  onPress,
  dotColor,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  dotColor?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? t.ink : t.surface,
          borderColor: active ? t.ink : t.lineStrong,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      {dotColor ? <Pressable style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <AppText
        variant="small"
        color={active ? t.bg : t.ink2}
        style={{ fontFamily: FONTS.semi }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
