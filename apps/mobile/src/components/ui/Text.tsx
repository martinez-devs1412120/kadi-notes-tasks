import type { TextProps } from 'react-native';
import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

export type TextVariant =
  | 'hero'
  | 'number'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'bodyStrong'
  | 'small'
  | 'tiny'
  | 'label'
  | 'micro'
  | 'time';

const variants: Record<
  TextVariant,
  { fontFamily: string; fontSize: number; letterSpacing?: number; lineHeight?: number; tabular?: boolean }
> = {
  hero: { fontFamily: FONTS.extra, fontSize: 26, letterSpacing: -0.6, lineHeight: 31 },
  number: { fontFamily: FONTS.extra, fontSize: 58, letterSpacing: -2.4, lineHeight: 58, tabular: true },
  title: { fontFamily: FONTS.bold, fontSize: 24, letterSpacing: -0.5, lineHeight: 29 },
  subtitle: { fontFamily: FONTS.bold, fontSize: 18, letterSpacing: -0.3, lineHeight: 23 },
  body: { fontFamily: FONTS.regular, fontSize: 14, lineHeight: 21 },
  bodyStrong: { fontFamily: FONTS.semi, fontSize: 14, lineHeight: 21 },
  small: { fontFamily: FONTS.regular, fontSize: 12.5, lineHeight: 18 },
  tiny: { fontFamily: FONTS.medium, fontSize: 11, lineHeight: 15 },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1,
    lineHeight: 14,
  },
  micro: {
    fontFamily: FONTS.bold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    lineHeight: 13,
  },
  time: { fontFamily: FONTS.bold, fontSize: 12.5, lineHeight: 17, tabular: true },
};

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
  uppercase?: boolean;
}

export function AppText({
  variant = 'body',
  color,
  uppercase,
  style,
  ...rest
}: Props) {
  const theme = useTheme();
  const v = variants[variant];
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        {
          fontFamily: v.fontFamily,
          fontSize: v.fontSize,
          lineHeight: v.lineHeight,
          letterSpacing: v.letterSpacing,
          fontVariant: v.tabular ? ['tabular-nums'] : undefined,
          color: color ?? theme.ink,
          textTransform: uppercase ? 'uppercase' : undefined,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {},
});
