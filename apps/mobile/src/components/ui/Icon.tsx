import Feather from '@expo/vector-icons/Feather';

export type IconName = keyof typeof Feather.glyphMap;

export function Icon({
  name,
  size = 18,
  color = '#171718',
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <Feather name={name} size={size} color={color} />;
}
