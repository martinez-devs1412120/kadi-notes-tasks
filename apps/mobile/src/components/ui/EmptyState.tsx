import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function EmptyState({ icon = 'calendar', message }: { icon?: IconName; message: string }) {
  const t = useTheme();
  return (
    <View style={[styles.wrap, { borderColor: t.line }]}>
      <View style={[styles.badge, { borderColor: t.lineStrong }]}>
        <Icon name={icon} size={20} color={t.ink2} />
      </View>
      <AppText variant="small" color={t.ink2} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 16,
    gap: 12,
    borderTopWidth: 1,
  },
  badge: {
    width: 46,
    height: 46,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { textAlign: 'center', maxWidth: 270, lineHeight: 20 },
});
