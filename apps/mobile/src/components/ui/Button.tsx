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
        ? { bg: 'transparent', border: t.dangerTint, fg: t.danger }
        : variant === 'ghost'
          ? { bg: 'transparent', border: 'transparent', fg: t.ink2 }
          : { bg: t.surface, border: t.line, fg: t.ink };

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
        style={{
          fontFamily: FONTS.semi,
          fontSize: compact ? 12 : 13.5,
          letterSpacing: -0.1,
        }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  compact: { minHeight: 38, paddingHorizontal: 14, paddingVertical: 7 },
  icon: { marginTop: -1 },
});
