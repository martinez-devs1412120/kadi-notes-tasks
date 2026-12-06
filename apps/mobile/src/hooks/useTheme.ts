import { themes, type Theme } from '@/lib/theme';

/**
 * Kadi uses the fixed ColrShade palette. Returning the light theme regardless
 * of the OS scheme keeps the warm paper background and orange rail accents
 * consistent everywhere.
 */
export function useTheme(): Theme {
  return themes.light;
}
