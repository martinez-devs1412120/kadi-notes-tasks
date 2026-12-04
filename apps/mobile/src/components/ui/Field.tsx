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
      <AppText variant="label" color={t.ink3} uppercase>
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
            minHeight: multiline ? 78 : undefined,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
      {hint ? (
        <AppText variant="tiny" color={t.ink3} style={styles.hint}>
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
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: FONTS.regular,
    lineHeight: 20,
  },
  hint: { marginTop: 5 },
  radius: { borderRadius: RADIUS.sm },
});
