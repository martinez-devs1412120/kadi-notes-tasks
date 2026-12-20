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
          : { bg: 'transparent', border: t.lineStrong, fg: t.ink };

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
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText
        variant="tiny"
        color={palette.fg}
        style={{
          fontFamily: FONTS.semi,
          fontSize: compact ? 10.5 : 11.5,
          letterSpacing: 1.1,
          textTransform: 'uppercase',
        }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 46,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  compact: { minHeight: 36, paddingHorizontal: 12, paddingVertical: 8 },
  icon: { marginTop: -1 },
});
