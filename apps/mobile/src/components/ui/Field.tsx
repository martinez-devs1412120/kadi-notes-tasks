import type { TextInputProps } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

import { AppText } from './Text';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

/** Underlined editorial input instead of a rounded box. */
export function Field({ label, hint, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="label" color={t.ink2}>
        {label}
      </AppText>
      <TextInput
        {...rest}
        multiline={multiline}
        placeholderTextColor={t.ink3}
        style={[
          styles.input,
          {
            borderBottomColor: t.lineStrong,
            color: t.ink,
            minHeight: multiline ? 96 : 50,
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
  field: { marginBottom: 18 },
  input: {
    marginTop: 4,
    borderBottomWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 0,
    paddingVertical: 12,
    fontSize: 17,
    fontFamily: FONTS.regular,
    lineHeight: 24,
  },
  hint: { marginTop: 6 },
});
