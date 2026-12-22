import { usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { tapHaptic } from '@/lib/haptics';
import { goToOrbit } from '@/lib/orbit';
import { useStore } from '@/store/useStore';

import { OrbitMenu } from './OrbitMenu';
import { Icon } from './ui/Icon';

/**
 * Secondary tabs keep a small version of the same add/navigation trigger. The
 * old bottom bar is gone; this dock is the way back to the spiral menu.
 */
export function OrbitDock() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const vibration = useStore((s) => s.settings.vibration);
  const [open, setOpen] = useState(false);

  const route = (pathname || '').replace(/\/$/, '') || '/';
  const visible = /\/(notes|monitor|settings)$/.test(route);

  if (!visible) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open navigation"
        onPress={() => {
          tapHaptic(vibration);
          setOpen(true);
        }}
        style={({ pressed }) => [styles.buttonWrap, { opacity: pressed ? 0.78 : 1 }]}>
        <View style={[styles.shadow, { backgroundColor: t.alert }]} />
        <View style={[styles.button, { backgroundColor: t.panel, borderColor: t.panelInk }]}>
          <Icon name="plus" size={22} color={t.panelInk} />
          <View style={[styles.dot, { backgroundColor: t.alert }]} />
        </View>
      </Pressable>

      <OrbitMenu
        visible={open}
        onClose={() => setOpen(false)}
        onSelect={(option) => {
          setOpen(false);
          goToOrbit(option);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  buttonWrap: { width: 54, height: 54 },
  shadow: { position: 'absolute', left: 4, top: 4, width: 50, height: 50 },
  button: {
    width: 50,
    height: 50,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { position: 'absolute', width: 5, height: 5, borderRadius: 3, right: 7, top: 7 },
});
