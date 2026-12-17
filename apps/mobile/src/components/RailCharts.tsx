import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Pattern,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import { FONTS } from '@/lib/theme';

export interface RailDay {
  label: string;
  done: number;
  total: number;
  today?: boolean;
}

const VB_W = 320;

/** Seven-day activity: solid done bars with a hatched remainder. */
export function RailBarChart({ data }: { data: RailDay[] }) {
  const t = useTheme();
  const h = 128;
  const baseline = 98;
  const top = 20;
  const span = baseline - top;
  const gap = 8;
  const barW = Math.max(12, (VB_W - gap * (data.length + 1)) / Math.max(1, data.length));
  const max = Math.max(1, ...data.map((d) => d.total));

  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${VB_W} ${h}`}>
      <Defs>
        <Pattern
          id="railHatch"
          patternUnits="userSpaceOnUse"
          width={5}
          height={5}
          patternTransform="rotate(45)">
          <Line x1={0} y1={0} x2={0} y2={5} stroke={t.ink} strokeWidth={0.8} opacity={0.38} />
        </Pattern>
      </Defs>

      {[0.25, 0.5, 0.75, 1].map((f) => (
        <Line
          key={f}
          x1={0}
          y1={baseline - span * f}
          x2={VB_W}
          y2={baseline - span * f}
          stroke={t.line}
          strokeWidth={0.7}
        />
      ))}

      {data.map((day, i) => {
        const x = gap + i * (barW + gap);
        const full = day.total > 0 ? Math.max(3, (day.total / max) * span) : 3;
        const doneH = day.total > 0 ? (day.done / day.total) * full : 0;
        return (
          <G key={day.label}>
            <Rect
              x={x}
              y={baseline - full}
              width={barW}
              height={full}
              rx={4}
              fill="url(#railHatch)"
              stroke={t.lineStrong}
              strokeWidth={0.8}
            />
            {doneH > 0 ? (
              <Rect
                x={x}
                y={baseline - doneH}
                width={barW}
                height={doneH}
                rx={4}
                fill={day.today ? t.accent : t.ink}
              />
            ) : null}
            <SvgText
              x={x + barW / 2}
              y={baseline + 15}
              textAnchor="middle"
              fill={day.today ? t.ink : t.ink2}
              fontSize={9.5}
              fontFamily={FONTS.medium}
              letterSpacing={0.4}>
              {day.label.toUpperCase()}
            </SvgText>
            <SvgText
              x={x + barW / 2}
              y={baseline - full - 6}
              textAnchor="middle"
              fill={t.ink2}
              fontSize={9}
              fontFamily={FONTS.medium}>
              {day.total > 0 ? `${day.done}/${day.total}` : '—'}
            </SvgText>
          </G>
        );
      })}

      <Line x1={0} y1={baseline} x2={VB_W} y2={baseline} stroke={t.lineStrong} strokeWidth={1} />
    </Svg>
  );
}

/** 30-day completion percentage line, with a soft area under the rail. */
export function RailLineChart({ values }: { values: number[] }) {
  const t = useTheme();
  const h = 118;
  const top = 18;
  const bottom = 90;
  const span = bottom - top;
  const max = 100;
  const n = Math.max(2, values.length);
  const inset = 8;
  const points = values.map((value, i) => {
    const x = inset + (i / (n - 1)) * (VB_W - inset * 2);
    const y = bottom - (Math.max(0, Math.min(max, value)) / max) * span;
    return { x, y };
  });
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${inset},${bottom} ${line} ${VB_W - inset},${bottom}`;
  const last = points[points.length - 1];

  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${VB_W} ${h}`}>
      {[0, 0.5, 1].map((f) => (
        <Line
          key={f}
          x1={0}
          y1={top + span * f}
          x2={VB_W}
          y2={top + span * f}
          stroke={t.line}
          strokeWidth={0.7}
        />
      ))}
      <Polygon points={area} fill={t.pop} opacity={0.32} />
      <Polyline
        points={line}
        fill="none"
        stroke={t.brown}
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {last ? (
        <Circle cx={last.x} cy={last.y} r={3.5} fill={t.accent} stroke={t.ink} strokeWidth={1} />
      ) : null}
      <SvgText x={inset} y={h - 4} fill={t.ink2} fontSize={9.5} fontFamily={FONTS.medium}>
        30D AGO
      </SvgText>
      <SvgText
        x={VB_W - inset}
        y={h - 4}
        textAnchor="end"
        fill={t.ink2}
        fontSize={9.5}
        fontFamily={FONTS.medium}>
        TODAY
      </SvgText>
      <SvgText x={2} y={top - 3} fill={t.ink2} fontSize={9} fontFamily={FONTS.medium}>
        100%
      </SvgText>
      <SvgText x={2} y={bottom + 9} fill={t.ink2} fontSize={9} fontFamily={FONTS.medium}>
        0%
      </SvgText>
    </Svg>
  );
}

/** Compact donut for a single percentage. */
export function RailDonut({
  pct,
  label,
  size = 118,
}: {
  pct: number | null;
  label: string;
  size?: number;
}) {
  const t = useTheme();
  const stroke = 13;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  const offset = circumference * (1 - value / 100);
  const fontSize = pct != null && Math.round(value) >= 100 ? 20 : 24;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={t.surface2}
        strokeWidth={stroke}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={t.accent}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        fill="none"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <SvgText
        x="50%"
        y="49%"
        textAnchor="middle"
        fill={t.ink}
        fontSize={fontSize}
        fontFamily={FONTS.black}>
        {pct == null ? '—' : `${Math.round(value)}%`}
      </SvgText>
      <SvgText
        x="50%"
        y="65%"
        textAnchor="middle"
        fill={t.ink2}
        fontSize={9}
        fontFamily={FONTS.medium}
        letterSpacing={0.8}>
        {label.toUpperCase()}
      </SvgText>
    </Svg>
  );
}
