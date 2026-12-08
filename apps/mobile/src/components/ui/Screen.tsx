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

export function BrandHeader({ subtitle, right }: { subtitle?: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.header, { borderBottomColor: t.line }]}>
      <View style={styles.brand}>
        <View style={[styles.brandMark, { backgroundColor: t.accent, borderColor: t.ink }]}>
          <View style={[styles.brandCheck, { borderColor: t.onAccent }]} />
        </View>
        <View>
          <AppText variant="subtitle" style={[styles.brandName, { color: t.ink }]}>
            Kadi
          </AppText>
          {subtitle ? (
            <AppText variant="micro" color={t.ink3} uppercase>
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
    paddingBottom: 132,
  },
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 0,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCheck: {
    width: 12,
    height: 7,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
    marginLeft: 1,
  },
  brandName: {
    fontFamily: FONTS.black,
    fontSize: 18,
    lineHeight: 21,
    letterSpacing: 2.6,
    textTransform: 'uppercase',
  },
});
