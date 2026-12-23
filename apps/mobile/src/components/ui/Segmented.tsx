import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

import { AppText } from './Text';

/**
 * Equal-width option row with square geometry. Unlike a horizontal chip
 * scroller this always fits the screen, which keeps Today / Tomorrow / All and
 * the alarm options usable on narrow phones.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.row, { borderColor: t.lineStrong }]}>
      {options.map((option, index) => {
        const active = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={() => onChange(option.id)}
            style={({ pressed }) => [
              styles.option,
              index > 0 && { borderLeftWidth: 1, borderLeftColor: t.lineStrong },
              {
                backgroundColor: active ? t.btnBg : 'transparent',
                opacity: pressed && !active ? 0.55 : 1,
              },
            ]}>
            <AppText
              variant="micro"
              color={active ? t.btnFg : t.ink2}
              numberOfLines={1}
              style={[styles.label, active && { fontFamily: FONTS.semi }]}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 0,
  },
  option: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    paddingVertical: 9,
    minHeight: 38,
  },
  label: { fontSize: 10, letterSpacing: 1.1 },
});
