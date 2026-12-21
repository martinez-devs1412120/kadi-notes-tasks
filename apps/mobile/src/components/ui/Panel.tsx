import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { AppText } from './Text';

/** Flat ruled section. No cards, no fills — just rules and space. */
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
        { borderColor: t.line },
        style,
      ]}>
      {children}
    </View>
  );
}

/** Sparse section label: wide-tracked caps with a hairline to the right. */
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
      <AppText variant="label" color={t.ink2} style={styles.label}>
        {children}
      </AppText>
      <View style={[styles.rule, { backgroundColor: t.line }]} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 28,
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  label: { flexShrink: 0 },
  rule: { flex: 1, height: 1 },
});
