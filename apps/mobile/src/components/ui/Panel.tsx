import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { AppText } from './Text';

export function Panel({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: t.surface, borderColor: t.line },
        style,
      ]}>
      {children}
    </View>
  );
}

/** Sparse section label: wide-tracked caps with room to breathe. */
export function SectionLabel({
  children,
  right,
  style,
}: {
  children: ReactNode;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View style={[styles.sectionLabel, style]}>
      <AppText variant="label" color={t.ink2} uppercase style={styles.label}>
        {children}
      </AppText>
      <View style={[styles.rule, { backgroundColor: t.line }]} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 26,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  label: { flexShrink: 0 },
  rule: { flex: 1, height: 1, opacity: 0.8 },
});
