import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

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
      ? { bg: t.btnBg, border: t.ink, fg: t.btnFg }
      : variant === 'danger'
        ? { bg: 'transparent', border: t.danger, fg: t.danger }
        : variant === 'ghost'
          ? { bg: 'transparent', border: 'transparent', fg: t.ink2 }
          : { bg: t.surface, border: t.lineStrong, fg: t.ink };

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
        variant="tiny"
        color={palette.fg}
        uppercase
        style={{
          fontFamily: FONTS.mono,
          fontSize: compact ? 10.5 : 12,
          letterSpacing: 0.9,
        }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 0,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  compact: { minHeight: 38, paddingHorizontal: 12, paddingVertical: 6 },
  icon: { marginTop: -1 },
});
