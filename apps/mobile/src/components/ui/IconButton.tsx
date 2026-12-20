import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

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
          borderColor: t.lineStrong,
          backgroundColor: pressed ? t.surface2 : 'transparent',
        },
      ]}>
      <Icon name={name} size={size} color={color ?? t.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
