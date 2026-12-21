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
      <View style={styles.row}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: 1,
    marginTop: 12,
    marginBottom: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    fontFamily: FONTS.regular,
    paddingVertical: 8,
  },
});
