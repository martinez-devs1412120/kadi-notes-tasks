import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { RADIUS } from '@/lib/theme';

import { Icon, type IconName } from './Icon';

export function IconButton({
  name,
  onPress,
  label,
  color,
  size = 17,
}: {
  name: IconName;
  onPress?: () => void;
  label: string;
  color?: string;
  size?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          borderColor: pressed ? t.lineStrong : 'transparent',
          backgroundColor: pressed ? t.surface : 'transparent',
        },
      ]}>
      <Icon name={name} size={size} color={color ?? t.ink2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
