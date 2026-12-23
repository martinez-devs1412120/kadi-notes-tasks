import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrbitMenu } from '@/components/OrbitMenu';
import { BrandBar } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { pad } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { goToOrbit } from '@/lib/orbit';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';

/**
 * Home is three equal edge-to-edge bands: the live clock tucked top-right
 * below the brand bar, the full-width orange add/navigation trigger, and the
 * date anchored bottom-left on a dark panel.
 */
export default function HomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = useNow(1_000);
  const vibration = useStore((s) => s.settings.vibration);
  const [menuOpen, setMenuOpen] = useState(false);

  const hours = now.getHours() % 12 || 12;
  const minutes = pad(now.getMinutes());
  const clockHead = `${hours}:${minutes.slice(0, 1)}`;
  const clockTail = minutes.slice(-1);
  const period = now.getHours() >= 12 ? 'PM' : 'AM';
  const weekday = now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const month = now.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const day = pad(now.getDate());
  const year = String(now.getFullYear());
  const clockSize = Math.min(100, (width - 40) / 3.45);

  return (
    <View style={[styles.root, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <View style={styles.topSection}>
        <BrandBar />
        <View style={styles.clockArea}>
          <View style={styles.clockRow}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              style={[
                styles.clock,
                {
                  color: t.ink,
                  fontSize: clockSize,
                  lineHeight: clockSize,
                  letterSpacing: -clockSize * 0.055,
                },
              ]}>
              {clockHead}
              <Text style={{ color: t.ink3 }}>{clockTail}</Text>
            </Text>
            <Text
              style={[
                styles.period,
                {
                  color: t.ink,
                  fontSize: Math.max(16, clockSize * 0.21),
                  lineHeight: Math.max(20, clockSize * 0.24),
                },
              ]}>
              {period}
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open navigation"
        onPress={() => {
          tapHaptic(vibration);
          setMenuOpen(true);
        }}
        style={({ pressed }) => [
          styles.addSection,
          { backgroundColor: t.alert, opacity: pressed ? 0.86 : 1 },
        ]}>
        <View style={styles.plus}>
          <View style={[styles.plusBar, styles.plusHorizontal, { backgroundColor: t.alertInk }]} />
          <View style={[styles.plusBar, styles.plusVertical, { backgroundColor: t.alertInk }]} />
        </View>
      </Pressable>

      <View style={[styles.dateSection, { backgroundColor: t.panel }]}>
        <View style={[styles.dateInner, { paddingBottom: insets.bottom + 18 }]}>
          <AppText variant="label" color={t.panelMuted}>
            {weekday}
          </AppText>
          <View style={styles.dateRow}>
            <Text style={[styles.dateDay, { color: t.panelInk }]}>{day}</Text>
            <AppText variant="label" color={t.panelInk}>
              {month}
            </AppText>
            <AppText variant="micro" color={t.panelMuted}>
              {year}
            </AppText>
          </View>
        </View>
      </View>

      <OrbitMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onSelect={(option) => {
          setMenuOpen(false);
          goToOrbit(option);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topSection: { flex: 1, minHeight: 0 },
  clockArea: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: 8,
    maxWidth: '100%',
  },
  clock: {
    fontFamily: FONTS.display,
    includeFontPadding: false,
    flexShrink: 1,
  },
  period: {
    fontFamily: FONTS.display,
    includeFontPadding: false,
    marginBottom: 10,
  },
  addSection: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBar: { position: 'absolute' },
  plusHorizontal: { width: 56, height: 2.5 },
  plusVertical: { width: 2.5, height: 56 },
  dateSection: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    paddingHorizontal: 18,
  },
  dateInner: { paddingTop: 12 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 2,
  },
  dateDay: {
    fontFamily: FONTS.display,
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -2,
    includeFontPadding: false,
  },
});
