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
 * Cassette Deck — the current Kadi mix.
 *
 * Light is the reference palette. Dark keeps the same warm tape-deck
 * character by shifting the paper to smoked brown and the ink to warm cream.
 */
const palette = {
  bg: '#F0DCA9',
  bgSoft: '#E7CFA0',
  surface: '#E59579',
  surface2: '#E9B244',
  ink: '#3A3220',
  muted: '#7A6E52',
  primary: '#35301F',
  onPrimary: '#F0DCA9',
  accent: '#DDA826',
  pop: '#8FA5C5',
} as const;

export const themes: Record<'light' | 'dark', Theme> = {
  light: {
    mode: 'light',
    bg: palette.bg,
    bgSoft: palette.bgSoft,
    surface: palette.surface,
    surface2: palette.surface2,
    ink: palette.ink,
    ink2: '#584E36',
    ink3: palette.muted,
    line: '#C6AF78',
    lineStrong: palette.ink,
    accent: palette.accent,
    onAccent: palette.ink,
    pop: palette.pop,
    brown: palette.accent,
    btnBg: palette.primary,
    btnFg: palette.onPrimary,
    panel: palette.primary,
    panelInk: palette.onPrimary,
    panelMuted: 'rgba(240, 220, 169, 0.64)',
    danger: '#9E3524',
    dangerTint: '#E7B5A2',
    warn: '#7E5700',
    warnTint: palette.bgSoft,
    overlay: 'rgba(58, 50, 32, 0.56)',
  },
  dark: {
    mode: 'dark',
    bg: '#17140F',
    bgSoft: '#211C13',
    surface: '#2B251A',
    surface2: '#3B3220',
    ink: '#F3E4B9',
    ink2: '#D0BE91',
    ink3: '#A2916A',
    line: '#4F4429',
    lineStrong: '#F3E4B9',
    accent: '#E9B244',
    onAccent: '#231B0B',
    pop: palette.pop,
    brown: palette.accent,
    btnBg: '#E9B244',
    btnFg: '#231B0B',
    panel: '#0F0D09',
    panelInk: '#F3E4B9',
    panelMuted: 'rgba(243, 228, 185, 0.62)',
    danger: '#E07A5F',
    dangerTint: '#4A2A22',
    warn: '#E9B244',
    warnTint: '#4A3C18',
    overlay: 'rgba(0, 0, 0, 0.64)',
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

/** Content stays readable on tablets and foldables instead of stretching. */
export const MAX_CONTENT_WIDTH = 760;
