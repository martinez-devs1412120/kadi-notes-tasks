import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { DisplayNumber, Hatch } from './Editorial';
import { Icon } from './Icon';
import { AppText } from './Text';

/**
 * The large summary panel used on Monitor: a tracked label, an oversized mono
 * figure with an optional faded tail, a circle arrow and an optional hatch
 * block. The whole panel is one large tap target. It can sit on the orange
 * signal fill or the dark panel fill.
 */
export function AlertPanel({
  label,
  value,
  tail,
  caption,
  onPress,
  accessibilityLabel,
  icon,
  style,
  tone = 'alert',
  showHatch = true,
}: {
  label: string;
  value: string;
  tail?: string;
  caption?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'alert' | 'panel';
  showHatch?: boolean;
}) {
  const t = useTheme();
  const fg = tone === 'alert' ? t.alertInk : t.panelInk;
  const muted = tone === 'alert' ? t.alertMuted : t.panelMuted;
  const bg = tone === 'alert' ? t.alert : t.panel;
  const soft = t.alertSoft;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.panel,
        { backgroundColor: bg, opacity: pressed ? 0.9 : 1 },
        style,
      ]}>
      <View style={styles.top}>
        <View style={styles.labelRow}>
          {icon ?? (
            <View style={[styles.mark, { borderColor: fg }]}>
              <View
                style={[
                  styles.markInner,
                  { backgroundColor: tone === 'alert' ? fg : t.alert },
                ]}
              />
            </View>
          )}
          <AppText variant="label" color={fg}>
            {label}
          </AppText>
        </View>
        <View style={[styles.arrow, { backgroundColor: soft }]}>
          <Icon name="arrow-up-right" size={18} color={fg} />
        </View>
      </View>

      <View style={styles.numberRow}>
        <DisplayNumber
          value={value}
          tail={tail}
          size={58}
          color={fg}
          fadedColor={muted}
          style={styles.number}
        />
        {showHatch ? (
          <Hatch height={50} lines={20} color={muted} style={styles.hatch} />
        ) : null}
      </View>
      {caption ? (
        <AppText variant="micro" color={muted} style={styles.caption}>
          {caption}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    marginTop: 18,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  mark: {
    width: 15,
    height: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markInner: { width: 5, height: 5 },
  arrow: {
    width: 42,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 28,
  },
  number: { flex: 1, minWidth: 0 },
  hatch: { marginLeft: 'auto' },
  caption: { marginTop: 6 },
});
