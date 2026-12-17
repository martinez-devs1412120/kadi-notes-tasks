import type { TextInputProps } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS, RADIUS } from '@/lib/theme';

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
            borderColor: t.line,
            color: t.ink,
            minHeight: multiline ? 96 : 52,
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
  field: { marginBottom: 16 },
  input: {
    marginTop: 7,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 16,
    fontFamily: FONTS.regular,
    lineHeight: 23,
  },
  hint: { marginTop: 6 },
});
