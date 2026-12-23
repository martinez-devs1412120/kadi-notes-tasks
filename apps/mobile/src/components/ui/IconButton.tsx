import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function IconButton({
  name,
  onPress,
  label,
  color,
  size = 17,
  buttonSize = 34,
}: {
  name: IconName;
  onPress?: () => void;
  label: string;
  color?: string;
  size?: number;
  buttonSize?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          width: buttonSize,
          height: buttonSize,
          borderColor: t.lineStrong,
          backgroundColor: pressed ? t.surface2 : 'transparent',
        },
      ]}>
      <Icon name={name} size={size} color={color ?? t.ink} />
    </Pressable>
  );
}

/** Square chevron-down button used in the top-left of modal screens. */
export function CloseButton({
  onPress,
  label = 'Close',
}: {
  onPress: () => void;
  label?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.close,
        {
          borderColor: t.lineStrong,
          backgroundColor: pressed ? t.surface2 : 'transparent',
        },
      ]}>
      <Icon name="chevron-down" size={20} color={t.ink} />
    </Pressable>
  );
}

/**
 * Top-right shortcut to a list view: a list icon with an optional mono count
 * numeral, matching the alarm form's list button.
 */
export function ListIconButton({
  onPress,
  label,
  count,
}: {
  onPress: () => void;
  label: string;
  count?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.list,
        {
          borderColor: t.lineStrong,
          backgroundColor: pressed ? t.surface2 : 'transparent',
        },
      ]}>
      <Icon name="list" size={16} color={t.ink} />
      {typeof count === 'number' ? (
        <AppText variant="monoSmall" color={t.ink2}>
          {String(count).padStart(2, '0')}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    minWidth: 54,
    height: 38,
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
