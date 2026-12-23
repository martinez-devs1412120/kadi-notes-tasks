import type { ReactNode, RefObject } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

import { AppText } from './Text';

export function Screen({
  children,
  scroll = true,
  contentStyle,
  scrollRef,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollRef?: RefObject<ScrollViewInstance | null>;
}) {
  const t = useTheme();
  const { maxWidth } = useResponsive();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { maxWidth }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, { maxWidth }, contentStyle]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

/**
 * Shared top-left brand lockup: a square K mark and the Kadi wordmark, with an
 * optional right-hand slot for page actions. Home, Monitor and Settings use it.
 */
export function BrandBar({ right }: { right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.brandBar}>
      <View style={styles.brandRow}>
        <View style={[styles.brandMark, { backgroundColor: t.ink }]}>
          <Text style={[styles.brandLetter, { color: t.bg }]}>K</Text>
        </View>
        <AppText variant="label" color={t.ink}>
          Kadi
        </AppText>
      </View>
      {right ? <View style={styles.brandRight}>{right}</View> : null}
    </View>
  );
}

/**
 * Centered title bar with equal side slots, used by the editor and list modals
 * so their close and list buttons line up.
 */
export function TopBar({
  title,
  left,
  right,
}: {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.topBar}>
      <View style={styles.topSide}>{left}</View>
      <AppText
        variant="label"
        color={t.ink}
        numberOfLines={1}
        style={styles.topTitle}>
        {title}
      </AppText>
      <View style={[styles.topSide, styles.topSideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 10,
    paddingBottom: 150,
  },
  fill: { flex: 1 },
  brandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLetter: {
    fontFamily: FONTS.display,
    fontSize: 20,
    lineHeight: 23,
  },
  brandRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  topSide: { width: 64, alignItems: 'flex-start' },
  topSideRight: { alignItems: 'flex-end' },
  topTitle: { flex: 1, textAlign: 'center' },
});
