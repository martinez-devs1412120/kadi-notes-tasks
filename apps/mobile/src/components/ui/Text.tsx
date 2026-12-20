import type { TextProps } from 'react-native';
import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

export type TextVariant =
  | 'display'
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
  | 'time'
  | 'mono'
  | 'monoSmall';

const variants: Record<
  TextVariant,
  {
    fontFamily: string;
    fontSize: number;
    letterSpacing?: number;
    lineHeight?: number;
    tabular?: boolean;
    uppercase?: boolean;
    weight?: '400' | '500' | '600' | '700';
  }
> = {
  display: {
    fontFamily: FONTS.monoBold,
    fontSize: 72,
    letterSpacing: -4,
    lineHeight: 72,
    tabular: true,
    weight: '700',
  },
  hero: { fontFamily: FONTS.extra, fontSize: 30, letterSpacing: -0.9, lineHeight: 35 },
  number: {
    fontFamily: FONTS.monoBold,
    fontSize: 54,
    letterSpacing: -3,
    lineHeight: 56,
    tabular: true,
    weight: '700',
  },
  title: { fontFamily: FONTS.extra, fontSize: 31, letterSpacing: -1.1, lineHeight: 35 },
  subtitle: { fontFamily: FONTS.bold, fontSize: 19, letterSpacing: -0.3, lineHeight: 24 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: FONTS.semi, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 19 },
  tiny: { fontFamily: FONTS.medium, fontSize: 12, lineHeight: 17 },
  label: {
    fontFamily: FONTS.semi,
    fontSize: 10.5,
    letterSpacing: 1.5,
    lineHeight: 14,
    uppercase: true,
  },
  micro: {
    fontFamily: FONTS.medium,
    fontSize: 9.5,
    letterSpacing: 1.1,
    lineHeight: 13,
    uppercase: true,
  },
  time: { fontFamily: FONTS.mono, fontSize: 13, lineHeight: 18, tabular: true },
  mono: { fontFamily: FONTS.mono, fontSize: 15, lineHeight: 21, tabular: true },
  monoSmall: { fontFamily: FONTS.mono, fontSize: 11, lineHeight: 15, tabular: true },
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
          fontWeight: v.weight,
          fontVariant: v.tabular ? ['tabular-nums'] : undefined,
          color: color ?? theme.ink,
          textTransform: uppercase || v.uppercase ? 'uppercase' : undefined,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {},
});
