import { useWindowDimensions } from 'react-native';

import { MAX_CONTENT_WIDTH } from '@/lib/theme';

/**
 * Small shared breakpoints. The rail layout is designed mobile-first, then
 * capped in width on tablets so panels and charts do not stretch forever.
 */
export function useResponsive() {
  const { width, height, scale, fontScale } = useWindowDimensions();
  const compact = width < 380;
  const tablet = width >= 720;
  return {
    width,
    height,
    scale,
    fontScale,
    compact,
    tablet,
    gutter: tablet ? 28 : compact ? 14 : 18,
    maxWidth: MAX_CONTENT_WIDTH,
    ringSize: tablet ? 82 : compact ? 58 : 68,
  };
}
