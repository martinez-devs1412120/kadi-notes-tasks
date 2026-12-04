import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { RADIUS, shadow } from '@/lib/theme';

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
        shadow,
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[styles.sectionLabel, style]}>
      <AppText variant="label" color={t.ink3} uppercase>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 16,
  },
  sectionLabel: { marginTop: 26, marginBottom: 10 },
});
