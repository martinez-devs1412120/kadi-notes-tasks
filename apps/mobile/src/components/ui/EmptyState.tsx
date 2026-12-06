import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function EmptyState({ icon = 'calendar', message }: { icon?: IconName; message: string }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.badge, { borderColor: t.line }]}>
        <Icon name={icon} size={20} color={t.ink2} />
      </View>
      <AppText variant="small" color={t.ink2} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 46, gap: 10 },
  badge: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { textAlign: 'center' },
});
