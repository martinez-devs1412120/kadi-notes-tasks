import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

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
    <View style={[styles.wrap, { borderBottomColor: t.lineStrong }]}>
      <Icon name="search" size={15} color={t.ink2} />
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
    gap: 9,
    borderBottomWidth: 1,
    paddingHorizontal: 0,
    marginTop: 16,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    fontFamily: FONTS.regular,
    paddingVertical: 8,
  },
});
