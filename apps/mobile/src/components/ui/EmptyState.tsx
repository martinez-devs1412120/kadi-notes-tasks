import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function EmptyState({ icon = 'calendar', message }: { icon?: IconName; message: string }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.badge, { borderColor: t.line, backgroundColor: t.surface }]}>
        <Icon name={icon} size={22} color={t.ink2} />
      </View>
      <AppText variant="small" color={t.ink2} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 50, gap: 12 },
  badge: {
    width: 48,
    height: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { textAlign: 'center', maxWidth: 280 },
});
