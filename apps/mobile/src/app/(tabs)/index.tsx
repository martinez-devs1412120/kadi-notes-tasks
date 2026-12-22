import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrbitMenu } from '@/components/OrbitMenu';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { pad } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { goToOrbit } from '@/lib/orbit';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';

/**
 * Home is only three things: the live clock, the square add/navigation trigger
 * and the date. The task list and search live inside the alarm workspace now.
 */
export default function HomeScreen() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const now = useNow(1_000);
  const notes = useStore((s) => s.notes);
  const vibration = useStore((s) => s.settings.vibration);
  const [menuOpen, setMenuOpen] = useState(false);

  const liveNotes = notes.filter((note) => !note.deletedAt).length;
  const hours = now.getHours() % 12 || 12;
  const minutes = pad(now.getMinutes());
  const period = now.getHours() >= 12 ? 'PM' : 'AM';
  const weekday = now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const month = now.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const day = pad(now.getDate());
  const year = String(now.getFullYear());
  const clockSize = Math.min(104, (width - 80) / 3.15);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.brandMark, { backgroundColor: t.ink }]}>
            <Text style={[styles.brandLetter, { color: t.bg }]}>K</Text>
          </View>
          <View>
            <AppText variant="label" color={t.ink}>
              Kadi
            </AppText>
            <AppText variant="micro" color={t.ink3}>
              Local / offline
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open notes"
          onPress={() => router.navigate('/notes')}
          style={({ pressed }) => [
            styles.notesButton,
            {
              borderColor: t.lineStrong,
              backgroundColor: pressed ? t.surface2 : 'transparent',
            },
          ]}>
          <Icon name="file-text" size={16} color={t.ink} />
          <AppText variant="micro" color={t.ink2}>
            {liveNotes}
          </AppText>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.metaRow}>
          <View style={[styles.liveDot, { backgroundColor: t.alert }]} />
          <AppText variant="micro" color={t.ink2}>
            Local time
          </AppText>
          <View style={[styles.metaRule, { backgroundColor: t.lineStrong }]} />
          <AppText variant="micro" color={t.ink3}>
            Now
          </AppText>
        </View>

        <View style={styles.clockRow}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            style={[
              styles.clock,
              {
                color: t.ink,
                fontSize: clockSize,
                lineHeight: clockSize * 0.96,
                letterSpacing: -clockSize * 0.07,
              },
            ]}>
            {hours}:{minutes}
          </Text>
          <View style={styles.periodCol}>
            <AppText
              style={{
                fontFamily: FONTS.display,
                fontSize: Math.max(15, clockSize * 0.19),
                lineHeight: Math.max(18, clockSize * 0.22),
                color: t.ink,
              }}>
              {period}
            </AppText>
            <View style={[styles.periodRule, { backgroundColor: t.alert }]} />
          </View>
        </View>

        <View style={[styles.heroRule, { backgroundColor: t.lineStrong }]} />
      </View>

      <View style={styles.addArea}>
        <View style={[styles.addFrame, { borderColor: t.lineStrong }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open navigation"
          onPress={() => {
            tapHaptic(vibration);
            setMenuOpen(true);
          }}
          style={({ pressed }) => [
            styles.addWrap,
            pressed && { transform: [{ translateX: 3 }, { translateY: 3 }] },
          ]}>
          <View style={[styles.addShadow, { backgroundColor: t.ink }]} />
          <View style={[styles.addButton, { backgroundColor: t.alert, borderColor: t.ink }]}>
            <View style={styles.plus}>
              <View style={[styles.plusBar, styles.plusHorizontal, { backgroundColor: t.alertInk }]} />
              <View style={[styles.plusBar, styles.plusVertical, { backgroundColor: t.alertInk }]} />
            </View>
            <View style={[styles.corner, styles.cornerTop, { backgroundColor: t.alertInk }]} />
            <View style={[styles.corner, styles.cornerBottom, { backgroundColor: t.alertInk }]} />
          </View>
        </Pressable>
      </View>

      <View style={styles.dateArea}>
        <View style={[styles.dateStrip, { borderColor: t.lineStrong }]}>
          <View style={styles.dateCell}>
            <AppText variant="label" color={t.ink2}>
              {weekday}
            </AppText>
          </View>
          <View style={[styles.dateDivider, { backgroundColor: t.lineStrong }]} />
          <View style={styles.dateDayCell}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.dateDay,
                { color: t.ink, fontSize: clockSize * 0.38, lineHeight: clockSize * 0.42 },
              ]}>
              {day}
            </Text>
          </View>
          <View style={[styles.dateDivider, { backgroundColor: t.lineStrong }]} />
          <View style={styles.dateCell}>
            <AppText variant="label" color={t.ink}>
              {month}
            </AppText>
            <AppText variant="micro" color={t.ink3}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 8,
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
  notesButton: {
    minWidth: 48,
    height: 38,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 9,
  },
  hero: {
    flex: 1,
    justifyContent: 'flex-end',
    minHeight: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  metaRule: { flex: 1, height: 1, opacity: 0.7 },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    minHeight: 0,
  },
  clock: {
    fontFamily: FONTS.display,
    includeFontPadding: false,
    flexShrink: 1,
  },
  periodCol: { paddingBottom: 9, gap: 5 },
  periodRule: { width: 22, height: 2 },
  heroRule: { height: 1, marginTop: 12 },
  addArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
  },
  addFrame: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderWidth: 1,
    opacity: 0.55,
  },
  addWrap: {
    width: 116,
    height: 116,
  },
  addShadow: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 108,
    height: 108,
  },
  addButton: {
    width: 108,
    height: 108,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBar: { position: 'absolute' },
  plusHorizontal: { width: 46, height: 2 },
  plusVertical: { width: 2, height: 46 },
  corner: { position: 'absolute', width: 7, height: 2 },
  cornerTop: { top: 10, left: 10 },
  cornerBottom: { bottom: 10, right: 10 },
  dateArea: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 14,
  },
  dateStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    minHeight: 78,
  },
  dateCell: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 10,
  },
  dateDayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  dateDay: {
    fontFamily: FONTS.display,
    includeFontPadding: false,
  },
  dateDivider: { width: 1 },
});
