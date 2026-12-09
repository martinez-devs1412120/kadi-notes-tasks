import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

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
    <View style={styles.row}>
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
                backgroundColor: active ? t.accent : t.surface,
                borderColor: active ? t.ink : t.line,
                opacity: pressed && !active ? 0.72 : 1,
              },
            ]}>
            <AppText
              variant="micro"
              color={active ? t.onAccent : t.ink2}
              uppercase
              numberOfLines={1}
              style={[styles.label, active && { fontFamily: FONTS.bold }]}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 7 },
  option: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 10,
    minHeight: 42,
  },
  label: { fontSize: 10.5, letterSpacing: 0.6 },
});
