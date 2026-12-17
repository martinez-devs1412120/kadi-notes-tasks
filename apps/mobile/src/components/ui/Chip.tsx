import { Pressable, StyleSheet, View } from 'react-native';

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
          backgroundColor: active ? t.btnBg : t.surface,
          borderColor: active ? t.btnBg : t.line,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <AppText
        variant="tiny"
        color={active ? t.btnFg : t.ink2}
        style={{ fontFamily: FONTS.medium, fontSize: 12 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: RADIUS.pill },
});
