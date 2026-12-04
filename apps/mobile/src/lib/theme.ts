import { Platform } from 'react-native';

export interface Theme {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surface2: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  lineStrong: string;
  accent: string;
  onAccent: string;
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

export const themes: Record<'light' | 'dark', Theme> = {
  light: {
    mode: 'light',
    bg: '#f3efe7',
    surface: '#fbf9f3',
    surface2: '#e9e4d8',
    ink: '#191813',
    ink2: '#55523f',
    ink3: '#8f8a76',
    line: '#e3decf',
    lineStrong: '#cfc9b4',
    accent: '#d7f35a',
    onAccent: '#191813',
    btnBg: '#191813',
    btnFg: '#f6f4ec',
    panel: '#1e1c18',
    panelInk: '#f2efe4',
    panelMuted: 'rgba(242, 239, 228, 0.6)',
    danger: '#c0392b',
    dangerTint: '#f4d2cc',
    warn: '#9c7a1e',
    warnTint: '#f2e3bb',
    overlay: 'rgba(25, 24, 19, 0.38)',
  },
  dark: {
    mode: 'dark',
    bg: '#121212',
    surface: '#1d1d1f',
    surface2: '#2a2a2d',
    ink: '#f2f0e9',
    ink2: '#b3b0a5',
    ink3: '#807d72',
    line: '#2b2b2e',
    lineStrong: '#3d3c40',
    accent: '#d7f35a',
    onAccent: '#191813',
    btnBg: '#f2f0e9',
    btnFg: '#121212',
    panel: '#1d1d1f',
    panelInk: '#f2f0e9',
    panelMuted: 'rgba(242, 240, 233, 0.55)',
    danger: '#e0705f',
    dangerTint: 'rgba(224, 112, 95, 0.14)',
    warn: '#c9a552',
    warnTint: 'rgba(201, 165, 82, 0.15)',
    overlay: 'rgba(0, 0, 0, 0.55)',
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

export const RADIUS = {
  sm: 12,
  md: 18,
  lg: 22,
  pill: 999,
} as const;

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extra: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
} as const;

export const shadow = Platform.select({
  ios: {
    shadowColor: '#1e1a10',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
  },
  default: { elevation: 3 },
}) as object;

export const shadowLg = Platform.select({
  ios: {
    shadowColor: '#1e1a10',
    shadowOpacity: 0.18,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
  },
  default: { elevation: 8 },
}) as object;
