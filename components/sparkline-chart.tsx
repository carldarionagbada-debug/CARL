'use client';

import React, {useId, useMemo} from 'react';
import {motion} from 'motion/react';

interface SparklineChartProps {
  data: number[];
  positive: boolean;
  height?: number;
}

export function SparklineChart({
  data,
  positive,
  height = 32,
}: SparklineChartProps) {
  const uid = useId().replace(/:/g, '');
  const width = 96;
  const padY = 4;

  const {pathD, areaD, lastX, lastY} = useMemo(() => {
    const safeData = data.length >= 2 ? data : [1, 1];
    const min = Math.min(...safeData);
    const max = Math.max(...safeData);
    const range = max - min || 1;
    const innerHeight = Math.max(8, height - padY * 2);

    const coords = safeData.map((val, idx) => {
      const x = (idx / (safeData.length - 1)) * (width - 6) + 2;
      const y = padY + (1 - (val - min) / range) * innerHeight;
      return {x, y};
    });

    const d = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const area = `${d} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;

    return {pathD: d, areaD: area, lastX: last.x, lastY: last.y};
  }, [data, height]);

  const stroke = positive ? '#A1A1AA' : '#52525B';
  const pulseColor = positive ? '#E4E4E7' : '#71717A';

  return (
    <div className="w-24 shrink-0" style={{height}}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`spark-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={areaD} fill={`url(#spark-fill-${uid})`} />

        <path
          d={pathD}
          fill="none"
          stroke={stroke}
          strokeWidth={1.65}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.75}
        />

        {/* Continuous subtle flowing highlight pulse along the curve */}
        <path
          d={pathD}
          fill="none"
          stroke={pulseColor}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.65}
          className="animate-dash-flow"
        />

        {/* Live continuous pulsing endpoint */}
        <motion.circle
          cx={lastX}
          cy={lastY}
          r={2.2}
          fill={pulseColor}
          animate={{scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85]}}
          transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
          style={{transformOrigin: `${lastX}px ${lastY}px`}}
        />
        <motion.circle
          cx={lastX}
          cy={lastY}
          r={4.5}
          fill="none"
          stroke={pulseColor}
          strokeWidth={1}
          animate={{scale: [0.6, 1.7], opacity: [0.6, 0]}}
          transition={{duration: 2.2, repeat: Infinity, ease: 'easeOut'}}
          style={{transformOrigin: `${lastX}px ${lastY}px`}}
        />
      </svg>
    </div>
  );
}
