import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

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
          {
            borderColor: value ? t.btnBg : t.lineStrong,
            backgroundColor: value ? t.btnBg : 'transparent',
          },
        ]}>
        <View
          style={[
            styles.knob,
            {
              left: value ? 23 : 3,
              backgroundColor: value ? t.btnFg : t.ink2,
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
    width: 46,
    height: 24,
    borderRadius: 1,
    borderWidth: 1,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 1,
    top: 3,
  },
});
