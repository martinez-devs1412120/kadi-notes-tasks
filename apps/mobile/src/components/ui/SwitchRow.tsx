import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { RADIUS } from '@/lib/theme';

import { AppText } from './Text';

export function SwitchRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{label}</AppText>
        {description ? (
          <AppText variant="tiny" color={t.ink2} style={{ marginTop: 3 }}>
            {description}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.track,
          { backgroundColor: value ? t.accent : t.surface2 },
        ]}>
        <View
          style={[
            styles.knob,
            {
              left: value ? 23 : 3,
              backgroundColor: value ? t.onAccent : t.ink3,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 11,
  },
  text: { flex: 1 },
  track: {
    width: 48,
    height: 28,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: RADIUS.pill,
    top: 3,
  },
});
