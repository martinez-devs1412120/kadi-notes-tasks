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
 * Linen & Olive — the minimal Kadi mix.
 *
 * Light is the reference palette: warm linen paper, pale sage and butter
 * accents, charcoal ink. Dark is the same room at night, not a different app.
 */
const palette = {
  bg: '#F3F0E4',
  bgSoft: '#E9E5D5',
  surface: '#FBFAF5',
  surface2: '#E2E7D2',
  ink: '#21241B',
  muted: '#5D6250',
  primary: '#21241B',
  onPrimary: '#F3F0E4',
  accent: '#CBD79E',
  pop: '#EFDF9F',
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
    ink3: '#878B78',
    line: '#DCD8C7',
    lineStrong: '#C4C0AE',
    accent: palette.accent,
    onAccent: palette.ink,
    pop: palette.pop,
    brown: '#8C7A4E',
    btnBg: palette.primary,
    btnFg: palette.onPrimary,
    panel: palette.primary,
    panelInk: '#F4F1E6',
    panelMuted: 'rgba(244, 241, 230, 0.62)',
    danger: '#9A4B37',
    dangerTint: '#F0DBD2',
    warn: '#77601E',
    warnTint: '#F4E9C5',
    overlay: 'rgba(33, 36, 27, 0.45)',
  },
  dark: {
    mode: 'dark',
    bg: '#14160F',
    bgSoft: '#1C1F16',
    surface: '#22251B',
    surface2: '#2C3022',
    ink: '#F1EEE2',
    ink2: '#B8BAA8',
    ink3: '#8E9180',
    line: '#353928',
    lineStrong: '#4A4F3B',
    accent: palette.accent,
    onAccent: '#1B1E14',
    pop: '#E4D18C',
    brown: '#C9B77F',
    btnBg: palette.accent,
    btnFg: '#1B1E14',
    panel: '#0E100A',
    panelInk: '#F1EEE2',
    panelMuted: 'rgba(241, 238, 226, 0.60)',
    danger: '#E79E86',
    dangerTint: '#3B2720',
    warn: '#E4CC8C',
    warnTint: '#3B3318',
    overlay: 'rgba(0, 0, 0, 0.60)',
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

/** Soft, rounded geometry. The UI reads as paper, not hardware. */
export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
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

/** Quiet surfaces: hairline borders and tint carry depth, not shadows. */
export const shadow = { elevation: 0 } as object;

export const shadowLg = { elevation: 0 } as object;

/** Content stays readable on tablets and foldables instead of stretching. */
export const MAX_CONTENT_WIDTH = 760;
