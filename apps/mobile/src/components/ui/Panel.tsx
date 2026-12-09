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
        { backgroundColor: t.surface, borderColor: t.ink },
        style,
      ]}>
      {children}
    </View>
  );
}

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
      <View style={[styles.tick, { backgroundColor: t.accent }]} />
      <AppText variant="label" color={t.ink} uppercase style={styles.label}>
        {children}
      </AppText>
      <View style={[styles.rule, { backgroundColor: t.line }]} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 0,
    borderWidth: 1,
    padding: 16,
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 26,
    marginBottom: 12,
  },
  tick: { width: 4, height: 15 },
  label: { flexShrink: 0 },
  rule: { flex: 1, height: 1 },
});
