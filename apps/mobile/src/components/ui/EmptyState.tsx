import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function EmptyState({ icon = 'calendar', message }: { icon?: IconName; message: string }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <Icon name={icon} size={22} color={t.ink3} />
      <AppText variant="small" color={t.ink3} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 46, gap: 10 },
  text: { textAlign: 'center' },
});
