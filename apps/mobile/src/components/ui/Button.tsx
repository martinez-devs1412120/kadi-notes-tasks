import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS, RADIUS } from '@/lib/theme';

import { AppText } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'secondary',
  icon,
  disabled,
  compact,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: ReactNode;
  disabled?: boolean;
  compact?: boolean;
  style?: object;
}) {
  const t = useTheme();
  const palette =
    variant === 'primary'
      ? { bg: t.btnBg, border: t.btnBg, fg: t.btnFg }
      : variant === 'danger'
        ? { bg: 'transparent', border: t.danger, fg: t.danger }
        : variant === 'ghost'
          ? { bg: 'transparent', border: 'transparent', fg: t.ink2 }
          : { bg: t.surface, border: t.lineStrong, fg: t.ink2 };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
        style,
      ]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText
        variant={compact ? 'tiny' : 'bodyStrong'}
        color={palette.fg}
        style={{ fontFamily: FONTS.semi }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  compact: { minHeight: 32, paddingHorizontal: 12, paddingVertical: 4 },
  icon: { marginTop: -1 },
});
