import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import type { OrbitOption } from '@/lib/orbit';
import { FONTS } from '@/lib/theme';
import { useStore } from '@/store/useStore';

import { Icon, type IconName } from './ui/Icon';
import { AppText } from './ui/Text';

type Tone = 'alert' | 'paper' | 'outline';

interface OrbitItem {
  id: OrbitOption;
  label: string;
  icon: IconName;
  /** Position on the circle as a fraction of its diameter. */
  x: number;
  y: number;
  /** Entry rotation so the tiles unwind instead of popping in a ring. */
  spin: number;
  tone: Tone;
}

const ITEMS: OrbitItem[] = [
  { id: 'alarm', label: 'Add alarm', icon: 'bell', x: 0, y: -0.25, spin: -48, tone: 'alert' },
  { id: 'note', label: 'Add note', icon: 'edit-3', x: 0.3, y: -0.04, spin: 26, tone: 'paper' },
  { id: 'monitor', label: 'Monitor', icon: 'activity', x: 0.09, y: 0.32, spin: 96, tone: 'outline' },
  { id: 'settings', label: 'Settings', icon: 'settings', x: -0.3, y: 0.12, spin: 158, tone: 'outline' },
];

/**
 * The full navigation surface: four destinations unspool along a spiral inside
 * a hard-edged circle. The menu replaces the old bottom tab bar, so it is the
 * only place navigation lives on the home screen.
 */
export function OrbitMenu({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (option: OrbitOption) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const vibration = useStore((s) => s.settings.vibration);

  const diameter = Math.max(220, Math.min(width - 32, height - 218, 380));
  const tile = Math.max(66, Math.min(86, diameter * 0.235));
  const iconSize = Math.max(18, tile * 0.28);

  const [progress] = useState(() => ITEMS.map(() => new Animated.Value(0)));
  const [shell] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const opening = useRef<Animated.CompositeAnimation | null>(null);
  const closing = useRef(false);

  const spiralDots = useMemo(() => {
    const count = 64;
    return Array.from({ length: count }, (_, index) => {
      const p = index / (count - 1);
      const angle = -Math.PI / 2 + p * Math.PI * 3.35;
      const radius = 12 + p * (diameter / 2 - 22);
      const size = p > 0.82 ? 3 : 2;
      return {
        key: index,
        left: diameter / 2 + Math.cos(angle) * radius - size / 2,
        top: diameter / 2 + Math.sin(angle) * radius - size / 2,
        size,
        opacity: 0.16 + p * 0.34,
      };
    });
  }, [diameter]);

  useEffect(() => {
    if (!visible) return;
    closing.current = false;
    progress.forEach((value) => value.setValue(0));
    shell.setValue(0);

    const enter = Animated.parallel([
      Animated.timing(shell, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.stagger(
        72,
        progress.map((value) =>
          Animated.spring(value, {
            toValue: 1,
            friction: 9,
            tension: 68,
            useNativeDriver: true,
          }),
        ),
      ),
    ]);
    opening.current = enter;
    enter.start();

    const orbit = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 16_000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    orbit.start();

    return () => {
      enter.stop();
      orbit.stop();
    };
  }, [progress, shell, spin, visible]);

  const close = useCallback(
    (next?: OrbitOption) => {
      if (closing.current) return;
      closing.current = true;
      opening.current?.stop();
      Animated.parallel([
        Animated.timing(shell, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        ...progress.map((value) =>
          Animated.timing(value, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }),
        ),
      ]).start(({ finished }) => {
        closing.current = false;
        if (!finished) return;
        if (next) onSelect(next);
        else onClose();
      });
    },
    [onClose, onSelect, progress, shell],
  );

  const ringRotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}>
      <StatusBar style="light" />
      <View style={[styles.root, { backgroundColor: t.panel }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close navigation"
          onPress={() => close()}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.shell,
            {
              opacity: shell,
              transform: [
                {
                  scale: shell.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.94, 1],
                  }),
                },
              ],
            },
          ]}>
          <View
            pointerEvents="box-none"
            style={[
              styles.topBar,
              { paddingTop: insets.top + 12, paddingHorizontal: 16 },
            ]}>
            <View style={styles.brandRow}>
              <View style={[styles.brandMark, { borderColor: t.panelMuted }]}>
                <AppText
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 15,
                    lineHeight: 18,
                    color: t.panelInk,
                  }}>
                  K
                </AppText>
              </View>
              <AppText variant="micro" color={t.panelMuted}>
                Kadi / Navigate
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close navigation"
              hitSlop={10}
              onPress={() => close()}
              style={({ pressed }) => [
                styles.close,
                {
                  borderColor: t.panelMuted,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}>
              <Icon name="x" size={17} color={t.panelInk} />
            </Pressable>
          </View>

          <View pointerEvents="box-none" style={styles.stage}>
            <View
              pointerEvents="box-none"
              style={[
                styles.circle,
                {
                  width: diameter,
                  height: diameter,
                  borderRadius: diameter / 2,
                  borderColor: t.panelMuted,
                },
              ]}>
              <View
                pointerEvents="none"
                style={[
                  styles.axis,
                  styles.axisVertical,
                  { backgroundColor: t.panelMuted, left: diameter / 2 },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.axis,
                  styles.axisHorizontal,
                  { backgroundColor: t.panelMuted, top: diameter / 2 },
                ]}
              />

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.ring,
                  {
                    width: diameter - 46,
                    height: diameter - 46,
                    borderRadius: (diameter - 46) / 2,
                    borderColor: t.panelMuted,
                    transform: [{ rotate: ringRotation }],
                  },
                ]}>
                <View style={[styles.ringTick, styles.ringTickTop, { backgroundColor: t.alert }]} />
                <View
                  style={[styles.ringTick, styles.ringTickBottom, { backgroundColor: t.panelMuted }]}
                />
              </Animated.View>

              {spiralDots.map((dot) => (
                <View
                  key={dot.key}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: dot.left,
                    top: dot.top,
                    width: dot.size,
                    height: dot.size,
                    borderRadius: dot.size / 2,
                    backgroundColor: t.panelMuted,
                    opacity: dot.opacity,
                  }}
                />
              ))}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Home"
                onPress={() => {
                  tapHaptic(vibration);
                  close('home');
                }}
                style={({ pressed }) => [
                  styles.hub,
                  {
                    borderColor: t.panelMuted,
                    backgroundColor: t.panel,
                    opacity: pressed ? 0.66 : 1,
                  },
                ]}>
                <Icon name="home" size={18} color={t.panelInk} />
                <AppText
                  style={{
                    marginTop: 5,
                    fontFamily: FONTS.monoBold,
                    fontWeight: '700',
                    fontSize: 8.5,
                    lineHeight: 11,
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                    color: t.panelInk,
                  }}>
                  Home
                </AppText>
                <View style={[styles.hubDot, { backgroundColor: t.alert }]} />
              </Pressable>

              {ITEMS.map((item, index) => {
                const value = progress[index];
                const tx = value.interpolate({
                  inputRange: [0, 0.55, 1],
                  outputRange: [0, item.x * diameter * 0.42 - item.y * diameter * 0.28, item.x * diameter],
                  extrapolate: 'clamp',
                });
                const ty = value.interpolate({
                  inputRange: [0, 0.55, 1],
                  outputRange: [0, item.y * diameter * 0.42 + item.x * diameter * 0.28, item.y * diameter],
                  extrapolate: 'clamp',
                });
                const rotate = value.interpolate({
                  inputRange: [0, 1],
                  outputRange: [`${item.spin}deg`, '0deg'],
                });
                const scale = value.interpolate({
                  inputRange: [0, 0.78, 1],
                  outputRange: [0.28, 1.06, 1],
                });
                const opacity = value.interpolate({
                  inputRange: [0, 0.18, 1],
                  outputRange: [0, 1, 1],
                });

                const fill =
                  item.tone === 'alert'
                    ? t.alert
                    : item.tone === 'paper'
                      ? t.panelInk
                      : t.panel;
                const border =
                  item.tone === 'alert'
                    ? t.alert
                    : item.tone === 'paper'
                      ? t.panelInk
                      : t.panelMuted;
                const ink =
                  item.tone === 'alert'
                    ? t.alertInk
                    : item.tone === 'paper'
                      ? t.panel
                      : t.panelInk;
                const shadow = item.tone === 'alert' ? t.panelInk : t.alert;

                return (
                  <Animated.View
                    key={item.id}
                    style={[
                      styles.tileWrap,
                      {
                        width: tile,
                        height: tile,
                        left: diameter / 2 - tile / 2,
                        top: diameter / 2 - tile / 2,
                        opacity,
                        transform: [{ translateX: tx }, { translateY: ty }, { rotate }, { scale }],
                      },
                    ]}>
                    <View
                      pointerEvents="none"
                      style={[
                        styles.tileShadow,
                        { width: tile, height: tile, backgroundColor: shadow },
                      ]}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={item.label}
                      onPress={() => {
                        tapHaptic(vibration);
                        close(item.id);
                      }}
                      style={({ pressed }) => [
                        styles.tile,
                        {
                          width: tile,
                          height: tile,
                          backgroundColor: fill,
                          borderColor: border,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}>
                      <Icon name={item.icon} size={iconSize} color={ink} />
                      <AppText
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                        style={{
                          marginTop: 6,
                          fontFamily: FONTS.monoBold,
                          fontWeight: '700',
                          fontSize: Math.max(8.5, Math.min(10, tile * 0.12)),
                          lineHeight: 12,
                          letterSpacing: 0.3,
                          textTransform: 'uppercase',
                          color: ink,
                        }}>
                        {item.label}
                      </AppText>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </View>

          <View style={{ height: Math.max(insets.bottom, 18) }} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  shell: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  circle: {
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  axis: { position: 'absolute', opacity: 0.16 },
  axisVertical: { top: 0, bottom: 0, width: 1, marginLeft: -0.5 },
  axisHorizontal: { left: 0, right: 0, height: 1, marginTop: -0.5 },
  ring: {
    position: 'absolute',
    left: 23,
    top: 23,
    borderWidth: 1,
    borderStyle: 'dashed',
    opacity: 0.5,
  },
  ringTick: { position: 'absolute', width: 7, height: 7, borderRadius: 4 },
  ringTickTop: { top: -4, left: '50%', marginLeft: -3.5 },
  ringTickBottom: { bottom: -4, left: '50%', marginLeft: -3.5 },
  hub: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 68,
    height: 68,
    marginLeft: -34,
    marginTop: -34,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    right: 10,
    bottom: 12,
  },
  tileWrap: { position: 'absolute' },
  tileShadow: { position: 'absolute', left: 4, top: 4 },
  tile: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
