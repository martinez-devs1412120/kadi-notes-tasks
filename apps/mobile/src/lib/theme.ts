import { Platform } from 'react-native';

export interface Theme {
  mode: 'light' | 'dark';
  bg: string;
  bgSoft: string;
  surface: string;
  surface2: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  lineStrong: string;
  accent: string;
  onAccent: string;
  pop: string;
  brown: string;
  btnBg: string;
  btnFg: string;
  panel: string;
  panelInk: string;
  panelMuted: string;
  danger: string;
  dangerTint: string;
  warn: string;
  warnTint: string;
  overlay: string;
}

/**
 * ColrShade palette. The mobile app is intentionally light-only so the
 * warm gray / cream / orange identity stays consistent on every device.
 */
const palette = {
  bg: '#DFDAD6',
  bgSoft: '#D2CDC7',
  surface: '#EDEAE4',
  surface2: '#CFC9BE',
  ink: '#171718',
  muted: '#5E5B54',
  primary: '#E0863B',
  onPrimary: '#1D1206',
  accent: '#8E6946',
  pop: '#E0A36B',
} as const;

export const themes: Record<'light' | 'dark', Theme> = {
  light: {
    mode: 'light',
    bg: palette.bg,
    bgSoft: palette.bgSoft,
    surface: palette.surface,
    surface2: palette.surface2,
    ink: palette.ink,
    ink2: palette.muted,
    ink3: '#837E75',
    line: '#C6C0B5',
    lineStrong: palette.ink,
    accent: palette.primary,
    onAccent: palette.onPrimary,
    pop: palette.pop,
    brown: palette.accent,
    btnBg: palette.primary,
    btnFg: palette.onPrimary,
    panel: palette.ink,
    panelInk: palette.surface,
    panelMuted: 'rgba(237, 234, 228, 0.62)',
    danger: '#A4472F',
    dangerTint: '#E3C8BF',
    warn: palette.accent,
    warnTint: '#E4D4C2',
    overlay: 'rgba(23, 23, 24, 0.42)',
  },
  dark: {
    mode: 'dark',
    bg: palette.bg,
    bgSoft: palette.bgSoft,
    surface: palette.surface,
    surface2: palette.surface2,
    ink: palette.ink,
    ink2: palette.muted,
    ink3: '#837E75',
    line: '#C6C0B5',
    lineStrong: palette.ink,
    accent: palette.primary,
    onAccent: palette.onPrimary,
    pop: palette.pop,
    brown: palette.accent,
    btnBg: palette.primary,
    btnFg: palette.onPrimary,
    panel: palette.ink,
    panelInk: palette.surface,
    panelMuted: 'rgba(237, 234, 228, 0.62)',
    danger: '#A4472F',
    dangerTint: '#E3C8BF',
    warn: palette.accent,
    warnTint: '#E4D4C2',
    overlay: 'rgba(23, 23, 24, 0.42)',
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
} as const;

/** Sharp rail geometry: no rounded corners anywhere in the chrome. */
export const RADIUS = {
  sm: 0,
  md: 0,
  lg: 0,
  pill: 0,
} as const;

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extra: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
} as const;

/** Flat surfaces with hairline borders instead of soft cards and shadows. */
export const shadow = { elevation: 0 } as object;

export const shadowLg = { elevation: 0 } as object;
