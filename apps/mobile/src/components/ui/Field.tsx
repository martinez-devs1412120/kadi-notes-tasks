import type { TextInputProps } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

import { AppText } from './Text';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

/** Underlined editorial input that spans the full width of the screen. */
export function Field({ label, hint, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <View style={[styles.box, { borderBottomColor: t.lineStrong }]}>
        <AppText variant="label" color={t.ink2} style={styles.label}>
          {label}
        </AppText>
        <TextInput
          {...rest}
          multiline={multiline}
          placeholderTextColor={t.ink3}
          style={[
            styles.input,
            {
              color: t.ink,
              minHeight: multiline ? 96 : 48,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
        />
      </View>
      {hint ? (
        <AppText variant="tiny" color={t.ink2} style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 0 },
  box: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 2,
  },
  label: { marginBottom: 2 },
  input: {
    borderRadius: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
    fontSize: 17,
    fontFamily: FONTS.regular,
    lineHeight: 24,
  },
  hint: { marginTop: 6, paddingHorizontal: 16 },
});
