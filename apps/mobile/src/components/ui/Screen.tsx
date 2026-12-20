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

import { DotMatrix } from './DotMatrix';
import { Rule } from './Editorial';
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

/** Ruled page heading kept for secondary screens. */
export function PageTitle({ title, right }: { title: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.pageTitle}>
      <AppText variant="label" color={t.ink2}>
        {title}
      </AppText>
      <Rule style={styles.pageRule} />
      {right}
    </View>
  );
}

/**
 * Reference-style header: a circular avatar mark on the left and the 3 × 3
 * dot grid on the right. The dot grid opens Settings from any tab.
 */
export function BrandHeader({ subtitle, right }: { subtitle?: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <View style={[styles.avatar, { backgroundColor: t.panel }]}>
          <AppText
            style={{
              fontFamily: FONTS.monoBold,
              fontWeight: '700',
              fontSize: 15,
              lineHeight: 18,
              color: t.panelInk,
            }}>
            K
          </AppText>
          <View style={[styles.avatarDot, { backgroundColor: t.alert, borderColor: t.bg }]} />
        </View>
        {subtitle ? (
          <AppText variant="micro" color={t.ink2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={styles.headerRight}>
        {right}
        <DotMatrix />
      </View>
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
  pageTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    marginBottom: 18,
  },
  pageRule: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 4,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarDot: {
    position: 'absolute',
    right: 1,
    bottom: 2,
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#BEC1AF',
  },
});
