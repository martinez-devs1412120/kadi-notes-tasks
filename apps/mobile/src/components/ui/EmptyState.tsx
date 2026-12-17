import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { RADIUS } from '@/lib/theme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function EmptyState({ icon = 'calendar', message }: { icon?: IconName; message: string }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.badge, { backgroundColor: t.bgSoft }]}>
        <Icon name={icon} size={22} color={t.ink2} />
      </View>
      <AppText variant="small" color={t.ink2} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  badge: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { textAlign: 'center', maxWidth: 270, lineHeight: 20 },
});
