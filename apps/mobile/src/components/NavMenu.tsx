import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import type { NavOption } from '@/lib/nav';
import { FONTS, type Theme } from '@/lib/theme';
import { useStore } from '@/store/useStore';

import { Icon, type IconName } from './ui/Icon';
import { AppText } from './ui/Text';

type Tone = 'alert' | 'panel' | 'paper' | 'surface' | 'brown';

interface NavItem {
  id: NavOption;
  label: string;
  icon: IconName;
  tone: Tone;
}

const ITEMS: NavItem[] = [
  { id: 'alarm', label: 'Alarm', icon: 'bell', tone: 'alert' },
  { id: 'home', label: 'Home', icon: 'home', tone: 'panel' },
  { id: 'note', label: 'Note', icon: 'edit-3', tone: 'paper' },
  { id: 'monitor', label: 'Monitor', icon: 'activity', tone: 'surface' },
  { id: 'settings', label: 'Settings', icon: 'settings', tone: 'brown' },
];

function toneColors(tone: Tone, t: Theme): { bg: string; fg: string } {
  switch (tone) {
    case 'alert':
      return { bg: t.alert, fg: t.alertInk };
    case 'panel':
      return { bg: t.panel, fg: t.panelInk };
    case 'paper':
      return { bg: t.pop, fg: t.panel };
    case 'surface':
      return { bg: t.surface2, fg: t.ink };
    case 'brown':
      return { bg: t.brown, fg: t.mode === 'light' ? t.panelInk : t.panel };
  }
}

/**
 * Full-screen stack navigation: five flat edge-to-edge colour bands with the
 * destination name on the left and its icon on the right. Each layer slides in
 * from the right side of the screen with a staggered stack, replacing the old
 * spiral menu.
 */
export function NavMenu({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (option: NavOption) => void;
}) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const vibration = useStore((s) => s.settings.vibration);

  const bandHeight = height / ITEMS.length;
  const labelSize = Math.max(28, Math.min(42, width * 0.105, bandHeight * 0.3));
  const iconSize = Math.max(24, Math.min(32, width * 0.08));

  const [slides] = useState(() => ITEMS.map(() => new Animated.Value(width)));
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    if (!visible) {
      slides.forEach((slide) => slide.setValue(width));
      return;
    }
    closing.current = false;
    running.current?.stop();
    slides.forEach((slide) => slide.setValue(width));

    const enter = Animated.stagger(
      62,
      slides.map((slide) =>
        Animated.timing(slide, {
          toValue: 0,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    );
    running.current = enter;
    enter.start();

    return () => {
      enter.stop();
    };
  }, [slides, visible, width]);

  const close = useCallback(
    (next?: NavOption) => {
      if (closing.current) return;
      closing.current = true;
      running.current?.stop();

      const exit = Animated.parallel(
        slides.map((slide, index) =>
          Animated.timing(slide, {
            toValue: width,
            duration: 210,
            delay: (ITEMS.length - 1 - index) * 18,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ),
      );
      running.current = exit;
      exit.start(({ finished }) => {
        closing.current = false;
        if (!finished) return;
        if (next) onSelect(next);
        else onClose();
      });
    },
    [onClose, onSelect, slides, width],
  );

  return (
    <Modal
      visible={visible}
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}>
      <StatusBar style="light" />
      <View style={[styles.root, { backgroundColor: t.panel }]}>
        {ITEMS.map((item, index) => {
          const colors = toneColors(item.tone, t);
          return (
            <Animated.View
              key={item.id}
              style={[
                styles.layer,
                {
                  transform: [{ translateX: slides[index] }],
                },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => {
                  tapHaptic(vibration);
                  close(item.id);
                }}
                style={({ pressed }) => [
                  styles.band,
                  { backgroundColor: colors.bg, opacity: pressed ? 0.72 : 1 },
                ]}>
                <AppText
                  numberOfLines={1}
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: labelSize,
                    lineHeight: labelSize * 1.15,
                    letterSpacing: -labelSize * 0.035,
                    color: colors.fg,
                    includeFontPadding: false,
                  }}>
                  {item.label}
                </AppText>
                <Icon name={item.icon} size={iconSize} color={colors.fg} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  layer: { flex: 1 },
  band: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
});
