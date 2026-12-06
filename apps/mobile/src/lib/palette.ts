import type { ColorId } from './types';

// Per-task earth-tone accents. Each task gets a thin rail and swatch in its
// color while the card itself stays on the ColrShade cream surface.
export const COLORS: { id: ColorId; hex: string }[] = [
  { id: 'violet', hex: '#7D6A7A' },
  { id: 'blue', hex: '#5F7280' },
  { id: 'cyan', hex: '#6C8887' },
  { id: 'green', hex: '#6F7A5B' },
  { id: 'lime', hex: '#93915E' },
  { id: 'amber', hex: '#C59A5B' },
  { id: 'orange', hex: '#D9793F' },
  { id: 'rose', hex: '#A56F68' },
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

/** Always-dark text that reads on every earth-tone fill. */
export const ON_CARD = '#171718';
export const ON_CARD_MUTED = 'rgba(23, 23, 24, 0.62)';
export const ON_CARD_STRONG = 'rgba(23, 23, 24, 0.84)';
