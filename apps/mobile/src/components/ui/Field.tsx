import type { TextInputProps } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

import { AppText } from './Text';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

export function Field({ label, hint, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="label" color={t.ink2} uppercase>
        {label}
      </AppText>
      <TextInput
        {...rest}
        multiline={multiline}
        placeholderTextColor={t.ink3}
        style={[
          styles.input,
          {
            backgroundColor: t.surface,
            borderColor: t.lineStrong,
            color: t.ink,
            minHeight: multiline ? 92 : 48,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
      {hint ? (
        <AppText variant="tiny" color={t.ink2} style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 15 },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: FONTS.regular,
    lineHeight: 21,
  },
  hint: { marginTop: 6 },
});
