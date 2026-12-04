import type { ColorId } from './types';

// Per-task pastel palette: each task owns a color used as its FULL CARD
// fill (color-block style) -- black text sits on every fill.
export const COLORS: { id: ColorId; hex: string }[] = [
  { id: 'violet', hex: '#c7c2f4' },
  { id: 'blue', hex: '#a9c7f5' },
  { id: 'cyan', hex: '#9ed9e6' },
  { id: 'green', hex: '#a8d9b4' },
  { id: 'lime', hex: '#d6ec9c' },
  { id: 'amber', hex: '#f6d389' },
  { id: 'orange', hex: '#f4ae8a' },
  { id: 'rose', hex: '#f0b9c8' },
];

export const COLOR_IDS = COLORS.map((c) => c.id);

export function colorHex(id: string | undefined): string {
  return (COLORS.find((c) => c.id === id) || COLORS[0]).hex;
}

/** Deterministic color from any string (task id). */
export function autoColor(id = ''): ColorId {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length].id;
}

/** Always-dark text that reads on every pastel fill. */
export const ON_CARD = '#191813';
export const ON_CARD_MUTED = 'rgba(25, 24, 19, 0.62)';
export const ON_CARD_STRONG = 'rgba(25, 24, 19, 0.84)';
