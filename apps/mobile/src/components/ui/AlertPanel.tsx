import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { DisplayNumber, Hatch } from './Editorial';
import { Icon } from './Icon';
import { AppText } from './Text';

/**
 * The orange-red panel from the reference: a tracked alert label, a large
 * mono figure with a faded final digit, a translucent circle arrow and a hatch
 * block. The whole panel is one large tap target.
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
}: {
  label: string;
  value: string;
  tail?: string;
  caption: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.panel,
        { backgroundColor: t.alert, opacity: pressed ? 0.9 : 1 },
        style,
      ]}>
      <View style={styles.top}>
        <View style={styles.labelRow}>
          {icon ?? (
            <View style={[styles.mark, { borderColor: t.alertInk }]}>
              <View style={[styles.markInner, { backgroundColor: t.alertInk }]} />
            </View>
          )}
          <AppText variant="label" color={t.alertInk}>
            {label}
          </AppText>
        </View>
        <View style={[styles.arrow, { backgroundColor: t.alertSoft }]}>
          <Icon name="arrow-up-right" size={18} color={t.alertInk} />
        </View>
      </View>

      <View style={styles.numberRow}>
        <DisplayNumber
          value={value}
          tail={tail}
          size={58}
          color={t.alertInk}
          fadedColor={t.alertMuted}
          style={styles.number}
        />
        <Hatch
          height={50}
          lines={20}
          color={t.alertMuted}
          style={styles.hatch}
        />
      </View>
      <AppText variant="micro" color={t.alertMuted} style={styles.caption}>
        {caption}
      </AppText>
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
