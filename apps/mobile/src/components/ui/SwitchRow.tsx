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
          <AppText variant="tiny" color={t.ink3} style={{ marginTop: 2 }}>
            {description}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.track,
          { backgroundColor: value ? t.accent : t.lineStrong },
        ]}>
        <View
          style={[
            styles.knob,
            {
              left: value ? 20 : 3,
              backgroundColor: value ? t.onAccent : t.surface,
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
    paddingVertical: 10,
  },
  text: { flex: 1 },
  track: { width: 42, height: 24, borderRadius: 12, justifyContent: 'center' },
  knob: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    top: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
