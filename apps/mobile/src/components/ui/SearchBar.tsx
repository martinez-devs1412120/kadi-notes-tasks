import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS, RADIUS } from '@/lib/theme';

import { Icon } from './Icon';

export function SearchBar({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  const t = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: t.surface, borderColor: t.lineStrong }]}>
      <Icon name="search" size={15} color={t.ink3} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.ink3}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: t.ink }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 15,
    marginTop: 8,
  },
  input: {
    flex: 1,
    minHeight: 42,
    fontSize: 13.5,
    fontFamily: FONTS.regular,
    paddingVertical: 8,
  },
});
