import { useColorScheme } from 'react-native';

import { themes, type Theme } from '@/lib/theme';
import { useStore } from '@/store/useStore';

/**
 * Resolve the user's appearance choice. "System" follows the phone and updates
 * live when Android or iOS changes scheme; explicit light/dark always wins.
 */
export function useTheme(): Theme {
  const preference = useStore((s) => s.settings.theme) || 'system';
  const system = useColorScheme();
  const mode = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return themes[mode];
}
