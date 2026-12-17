import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS, RADIUS } from '@/lib/theme';

import { AppText } from './Text';

/**
 * Equal-width option row. Unlike a horizontal chip scroller this always fits
 * the screen, which keeps Today / Tomorrow / All and the alarm options usable
 * on narrow phones.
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
    <View style={[styles.row, { backgroundColor: t.surface2 }]}>
      {options.map((option) => {
        const active = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.id)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: active ? t.btnBg : 'transparent',
                opacity: pressed && !active ? 0.6 : 1,
              },
            ]}>
            <AppText
              variant="small"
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
    gap: 3,
    borderRadius: RADIUS.pill,
    padding: 4,
  },
  option: {
    flex: 1,
    minWidth: 0,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 9,
    minHeight: 38,
  },
  label: { fontSize: 12.5, letterSpacing: -0.1 },
});
