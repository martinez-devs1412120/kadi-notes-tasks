import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { FONTS } from '@/lib/theme';

export function ProgressRing({
  pct,
  accent = '#DDA826',
  ink = '#F0DCA9',
  track = 'rgba(240, 220, 169, 0.2)',
  size = 62,
}: {
  pct: number;
  accent?: string;
  ink?: string;
  track?: string;
  size?: number;
}) {
  const stroke = Math.max(6, Math.round(size * 0.11));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.max(0, Math.min(100, Math.round(pct)));
  const offset = circumference * (1 - value / 100);
  // 100% is three characters; shrink it so it never touches the ring.
  const fontSize =
    value >= 100
      ? Math.max(8.5, size * 0.14)
      : value >= 10
        ? Math.max(10, size * 0.17)
        : Math.max(11, size * 0.19);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={track}
        strokeWidth={stroke}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={accent}
        strokeWidth={stroke}
        strokeLinecap="butt"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        fill="none"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
      <SvgText
        x="50%"
        y="55.5%"
        textAnchor="middle"
        fill={ink}
        fontSize={fontSize}
        fontFamily={FONTS.mono}>
        {value}%
      </SvgText>
    </Svg>
  );
}
