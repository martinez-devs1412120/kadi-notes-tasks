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
  hero: { fontFamily: FONTS.extra, fontSize: 30, letterSpacing: -0.9, lineHeight: 36 },
  number: { fontFamily: FONTS.black, fontSize: 64, letterSpacing: -3, lineHeight: 66, tabular: true },
  title: { fontFamily: FONTS.black, fontSize: 34, letterSpacing: -1.2, lineHeight: 38 },
  subtitle: { fontFamily: FONTS.bold, fontSize: 19, letterSpacing: -0.3, lineHeight: 24 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: FONTS.semi, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 19 },
  tiny: { fontFamily: FONTS.medium, fontSize: 12, lineHeight: 17 },
  label: {
    fontFamily: FONTS.semi,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 15,
  },
  micro: {
    fontFamily: FONTS.medium,
    fontSize: 10.5,
    letterSpacing: 0.9,
    lineHeight: 14.5,
  },
  time: { fontFamily: FONTS.mono, fontSize: 13, lineHeight: 18, tabular: true },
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
