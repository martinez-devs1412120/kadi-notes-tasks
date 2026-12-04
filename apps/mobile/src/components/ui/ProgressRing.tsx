import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { FONTS } from '@/lib/theme';

export function ProgressRing({
  pct,
  accent = '#d7f35a',
  ink = '#f2efe4',
  size = 60,
}: {
  pct: number;
  accent?: string;
  ink?: string;
  size?: number;
}) {
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={stroke}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={accent}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        fill="none"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
      <SvgText
        x="50%"
        y="55%"
        textAnchor="middle"
        fill={ink}
        fontSize={13}
        fontFamily={FONTS.bold}>
        {Math.round(pct)}%
      </SvgText>
    </Svg>
  );
}
