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
  /** Signal orange used for alerts, overdue panels and the add action. */
  alert: string;
  alertInk: string;
  alertMuted: string;
  alertSoft: string;
  /** Vertical hatch strokes drawn on the canvas. */
  hatch: string;
}

/**
 * Sage & Signal — the Kadi editorial system.
 *
 * The canvas is a muted grey-green, type is near-black olive, and a single
 * orange-red carries anything that needs attention. Rules and vertical hatch
 * blocks do the work that cards and shadows used to do.
 */
const palette = {
  bg: '#BEC1AF',
  bgSoft: '#B5B8A5',
  surface: '#C7C9B8',
  surface2: '#AEB19F',
  ink: '#1F221A',
  muted: '#565B4A',
  faint: '#7D816F',
  primary: '#1F221A',
  onPrimary: '#E9E7D8',
  paper: '#DDD6B8',
  alert: '#DC5A3A',
  alertInk: '#F7E9DC',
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
    ink3: palette.faint,
    line: 'rgba(31, 34, 26, 0.24)',
    lineStrong: 'rgba(31, 34, 26, 0.50)',
    accent: palette.primary,
    onAccent: palette.onPrimary,
    pop: palette.paper,
    brown: '#6B7058',
    btnBg: palette.primary,
    btnFg: palette.onPrimary,
    panel: palette.primary,
    panelInk: palette.onPrimary,
    panelMuted: 'rgba(233, 231, 216, 0.60)',
    danger: '#A8442D',
    dangerTint: '#D9C0B0',
    warn: '#6D5A1F',
    warnTint: '#D6D0B3',
    overlay: 'rgba(18, 20, 15, 0.56)',
    alert: palette.alert,
    alertInk: palette.alertInk,
    alertMuted: 'rgba(247, 233, 220, 0.74)',
    alertSoft: 'rgba(247, 233, 220, 0.20)',
    hatch: 'rgba(31, 34, 26, 0.44)',
  },
  dark: {
    mode: 'dark',
    bg: '#14160F',
    bgSoft: '#1B1E15',
    surface: '#20231A',
    surface2: '#2A2D22',
    ink: '#EDEBDD',
    ink2: '#B0B3A2',
    ink3: '#808473',
    line: 'rgba(237, 235, 221, 0.18)',
    lineStrong: 'rgba(237, 235, 221, 0.38)',
    accent: '#EDEBDD',
    onAccent: '#14160F',
    pop: '#D8CFA9',
    brown: '#B9B79F',
    btnBg: '#EDEBDD',
    btnFg: '#14160F',
    panel: '#0B0D08',
    panelInk: '#EDEBDD',
    panelMuted: 'rgba(237, 235, 221, 0.58)',
    danger: '#F08A6D',
    dangerTint: '#3B261E',
    warn: '#E1C987',
    warnTint: '#342D18',
    overlay: 'rgba(0, 0, 0, 0.66)',
    alert: '#D95C3D',
    alertInk: '#F8EADF',
    alertMuted: 'rgba(248, 234, 223, 0.74)',
    alertSoft: 'rgba(248, 234, 223, 0.20)',
    hatch: 'rgba(237, 235, 221, 0.42)',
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

/** Hardware geometry: almost no rounding, hairline edges, square marks. */
export const RADIUS = {
  sm: 2,
  md: 3,
  lg: 4,
  xl: 6,
  pill: 999,
} as const;

export const FONTS = {
  display: 'ArchivoBlack_400Regular',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extra: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  monoBold: Platform.OS === 'ios' ? 'Menlo-Bold' : 'monospace',
} as const;

/** Quiet surfaces: hairlines and hatch carry depth, not shadows. */
export const shadow = { elevation: 0 } as object;

export const shadowLg = { elevation: 0 } as object;

/** Content stays readable on tablets and foldables instead of stretching. */
export const MAX_CONTENT_WIDTH = 760;
