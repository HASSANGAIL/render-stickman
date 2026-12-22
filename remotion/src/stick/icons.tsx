// One ink drawing (icons-data.ts) in the stick-man palette: ink outline, paper fill, one yellow accent.
import React from 'react';
import {ICONS} from './icons-data.ts';
import type {IconName} from './icons-data.ts';
export {ICONS} from './icons-data.ts';
export type {IconName} from './icons-data.ts';

export type IconPalette = {ink: string; paper: string; accent: string; red: string; grey: string; green: string; font: string};
export const STICK_ICON: IconPalette = {ink: '#1d1d1f', paper: '#fffdf7', accent: '#FAEE00', red: '#d0342c', grey: '#cfcabd', green: '#2e9d4f', font: 'VoxInter'};

/** One icon centred on (x, y); `size` = full width in px. */
export const Icon: React.FC<{name: IconName; x?: number; y?: number; size?: number; stroke?: number; pal?: IconPalette; flip?: boolean}> = ({name, x = 0, y = 0, size = 160, stroke = 6, pal = STICK_ICON, flip = false}) => {
  const k = size / 200;
  const w = stroke / k;
  const line = {stroke: pal.ink, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const fills: Record<string, string> = {p: pal.paper, a: pal.accent, r: pal.red, g: pal.grey, o: '#f06b2a'};
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
      {ICONS[name].split('|').map((seg, i) => {
        const c = seg[0];
        const d = seg.slice(2);
        if (c === 't') {
          const [tx, ty, fs, ...rest] = d.split(',');
          return <text key={i} x={tx} y={ty} fontSize={Number(fs)} fontWeight={800} textAnchor="middle" fontFamily={pal.font} fill={pal.ink}>{rest.join(',')}</text>;
        }
        if (c === 'i') return <path key={i} d={d} fill={pal.ink} />;
        if (c === 'n') return <path key={i} d={d} fill="none" {...line} />;
        if (c === 'f') return <path key={i} d={d} fill="none" {...line} strokeWidth={w * 0.6} />;
        if (c === 'x') return <path key={i} d={d} fill="none" {...line} stroke={pal.red} strokeWidth={w * 3} />;
        if (c === 'v') return <path key={i} d={d} fill="none" {...line} stroke={pal.green} strokeWidth={w * 3} />;
        return <path key={i} d={d} fill={fills[c]} {...line} />;
      })}
    </g>
  );
};
