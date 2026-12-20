import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

/** One-pixel editorial rule. */
export function Rule({
  color,
  style,
}: {
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return <View style={[styles.rule, { backgroundColor: color ?? t.line }, style]} />;
}

/**
 * A dense vertical-line block. The reference uses these as visual ballast in
 * place of cards, shadows or decorative gradients.
 */
export function Hatch({
  height = 72,
  lines = 26,
  color,
  style,
}: {
  height?: number;
  lines?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View style={[styles.hatch, { height }, style]} pointerEvents="none">
      {Array.from({ length: lines }, (_, index) => (
        <View
          key={index}
          style={[styles.hatchLine, { backgroundColor: color ?? t.hatch }]}
        />
      ))}
    </View>
  );
}

/**
 * Oversized monospaced numeral. The last character is deliberately faded, the
 * single strongest motif in the reference.
 */
export function DisplayNumber({
  value,
  tail,
  size = 72,
  color,
  fadedColor,
  style,
}: {
  value: string;
  tail?: string;
  size?: number;
  color?: string;
  fadedColor?: string;
  style?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      style={[
        styles.display,
        {
          fontSize: size,
          lineHeight: size * 1.02,
          letterSpacing: -size * 0.055,
          color: color ?? t.ink,
        },
        style,
      ]}>
      {value}
      {tail ? (
        <Text style={{ color: fadedColor ?? t.ink3 }}>{tail}</Text>
      ) : null}
    </Text>
  );
}

const styles = StyleSheet.create({
  rule: { height: 1, width: '100%' },
  hatch: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  hatchLine: {
    width: 1,
    height: '100%',
    marginRight: 3,
  },
  display: {
    fontFamily: FONTS.monoBold,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
});
