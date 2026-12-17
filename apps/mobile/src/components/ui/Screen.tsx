import type { ReactNode, RefObject } from 'react';
import {
  ScrollView,
  StyleSheet,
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
  const { gutter, maxWidth } = useResponsive();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: gutter, maxWidth },
            contentStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.fill,
            { paddingHorizontal: gutter, maxWidth },
            contentStyle,
          ]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

/** Shared page title so every tab starts with the same type scale. */
export function PageTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.pageTitle}>
      <AppText variant="title">{title}</AppText>
      {right}
    </View>
  );
}

/** A quiet wordmark: no rules, no ornaments, just the name. */
export function BrandHeader({ subtitle, right }: { subtitle?: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <View style={[styles.brandMark, { backgroundColor: t.accent }]}>
          <View style={[styles.brandCheck, { borderColor: t.onAccent }]} />
        </View>
        <View style={styles.brandCopy}>
          <AppText style={styles.brandName}>Kadi</AppText>
          {subtitle ? (
            <AppText variant="micro" color={t.ink2} uppercase>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 8,
    paddingBottom: 150,
  },
  fill: { flex: 1 },
  pageTitle: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
    marginBottom: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 2,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCheck: {
    width: 11,
    height: 7,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
    marginLeft: 1,
  },
  brandCopy: { gap: 1 },
  brandName: {
    fontFamily: FONTS.black,
    fontSize: 20,
    lineHeight: 23,
    letterSpacing: -0.6,
  },
});
