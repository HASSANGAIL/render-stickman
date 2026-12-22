import React from 'react';
import {interpolate, spring} from 'remotion';
import {POSES} from './pose.ts';
import {StickFigure} from './StickFigure.tsx';
import {fmtNum, land, manyCols} from './cue.ts';
import type {On} from './cue.ts';
import {Icon as Ink} from './icons.tsx';
import type {IconName, PoseRef, Prop} from './types.ts';
import {cycle} from './pose.ts';

// Flat, hand-made props. All share one look: 10 px ink outline, paper fill, one accent colour.
export const INK = '#1d1d1f';
export const PAPER = '#fffdf7';
export const ORANGE = '#f06b2a';
export const YELLOW = '#FAEE00';
export const RED = '#d0342c';
export const BLUE = '#3a7bd5';
const line = {stroke: INK, strokeWidth: 10, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

export const resolvePose = (p: PoseRef, frame: number) =>
  p === 'walk' || p === 'run' ? cycle(p, (frame / (p === 'run' ? 16 : 30)) % 1) : POSES[p];

const Icon: React.FC<{name: IconName; frame: number; sign?: string}> = ({name, frame, sign = '$'}) => {
  switch (name) {
    case 'plane':
      return (
        <g transform="rotate(-12)">
          <path d="M -170 0 Q -170 -30 -120 -30 L 140 -30 Q 190 -30 190 0 Q 190 30 140 30 L -120 30 Q -170 30 -170 0 Z" fill={PAPER} {...line} />
          <path d="M -10 -28 L -70 -120 L -20 -120 L 60 -28" fill={PAPER} {...line} />
          <path d="M -10 28 L -70 120 L -20 120 L 60 28" fill={PAPER} {...line} />
          <path d="M -150 -28 L -180 -85 L -145 -85 L -110 -28" fill={PAPER} {...line} />
          {[0, 40, 80].map((x) => <circle key={x} cx={x} cy={-4} r={9} fill={INK} />)}
        </g>
      );
    case 'question':
      return <text x={0} y={70} textAnchor="middle" fontSize={260} fontWeight={800} fill={INK} fontFamily="VoxInter">?</text>;
    case 'bulb': {
      const glow = 0.5 + 0.5 * Math.sin(frame / 5);
      return (
        <g>
          <circle cx={0} cy={-30} r={110} fill={YELLOW} opacity={0.35 * glow} />
          <path d="M -60 -30 A 60 60 0 1 1 60 -30 Q 40 10 35 50 L -35 50 Q -40 10 -60 -30 Z" fill={YELLOW} {...line} />
          <path d="M -30 70 L 30 70 M -24 92 L 24 92" {...line} />
        </g>
      );
    }
    case 'phone':
      return (
        <g>
          <rect x={-70} y={-130} width={140} height={260} rx={22} fill={PAPER} {...line} />
          <rect x={-48} y={-100} width={96} height={180} rx={8} fill="#cfe3f5" />
          <text x={0} y={-20} textAnchor="middle" fontSize={26} fontWeight={700} fill={INK} fontFamily="VoxInter">CALLING</text>
          <text x={0} y={20} textAnchor="middle" fontSize={40} fontWeight={800} fill={INK} fontFamily="VoxInter">{'.'.repeat(1 + (Math.floor(frame / 10) % 3))}</text>
        </g>
      );
    case 'money':
      return (
        <g>
          <rect x={-150} y={-80} width={300} height={160} rx={10} fill="#e8f3d9" {...line} />
          <circle cx={0} cy={0} r={45} fill="none" {...line} />
          <text x={0} y={22} textAnchor="middle" fontSize={64} fontWeight={800} fill={INK} fontFamily="VoxInter">{sign}</text>
        </g>
      );
    case 'newspaper':
      return (
        <g>
          <rect x={-170} y={-130} width={340} height={260} fill={PAPER} {...line} />
          <rect x={-140} y={-100} width={280} height={40} fill={INK} />
          {[-30, 10, 50, 90].map((y) => <path key={y} d={`M -140 ${y} L 140 ${y}`} stroke={INK} strokeWidth={8} opacity={0.35} />)}
        </g>
      );
    case 'hat':
      return (
        <g>
          <rect x={-70} y={-130} width={140} height={130} fill={INK} />
          <rect x={-120} y={-10} width={240} height={26} rx={13} fill={INK} />
          <rect x={-70} y={-40} width={140} height={20} fill={RED} />
        </g>
      );
    case 'map':
      return (
        <g>
          <path d="M -190 -130 L -60 -160 L 60 -130 L 190 -160 L 190 130 L 60 160 L -60 130 L -190 160 Z" fill="#e9e2cf" {...line} />
          <path
            d="M -150 60 Q -60 -40 40 20 T 160 -90"
            fill="none"
            stroke={RED}
            strokeWidth={10}
            strokeDasharray="22 16"
            strokeDashoffset={-frame * 2}
          />
          <circle cx={160} cy={-90} r={16} fill={RED} />
        </g>
      );
    case 'cross':
      return <path d="M -90 -90 L 90 90 M 90 -90 L -90 90" stroke={RED} strokeWidth={34} strokeLinecap="round" />;
    case 'check':
      return <path d="M -100 0 L -30 80 L 110 -90" stroke="#2e9d4f" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    case 'bars-jail':
      return (
        <g>
          <rect x={-180} y={-200} width={360} height={400} fill="none" {...line} />
          {[-120, -60, 0, 60, 120].map((x) => <path key={x} d={`M ${x} -200 L ${x} 200`} {...line} />)}
        </g>
      );
    case 'boat':
      return (
        <g transform={`translate(0 ${Math.sin(frame / 8) * 6})`}>
          <path d="M -170 0 L 170 0 L 120 70 L -120 70 Z" fill={PAPER} {...line} />
          <rect x={-60} y={-70} width={120} height={70} fill={PAPER} {...line} />
          <path d="M 20 -70 L 20 -120" {...line} />
          <path d="M -220 100 Q -160 80 -100 100 T 20 100 T 140 100 T 260 100" fill="none" stroke={BLUE} strokeWidth={10} />
        </g>
      );
    case 'crayons':
      return (
        <g>
          <rect x={-160} y={-90} width={320} height={180} fill={PAPER} {...line} />
          {[RED, BLUE, YELLOW, '#2e9d4f'].map((c, i) => (
            <path key={c} d={`M ${-110 + i * 70} 60 L ${-110 + i * 70} -40 L ${-95 + i * 70} -70 L ${-80 + i * 70} -40 L ${-80 + i * 70} 60 Z`} fill={c} stroke={INK} strokeWidth={6} />
          ))}
        </g>
      );
    case 'radar':
      return (
        <g>
          <rect x={-160} y={-130} width={320} height={260} rx={14} fill={INK} />
          <circle cx={0} cy={0} r={90} fill="#163a24" stroke="#4cd07d" strokeWidth={5} />
          <path d={`M 0 0 L ${90 * Math.cos(frame / 10)} ${90 * Math.sin(frame / 10)}`} stroke="#4cd07d" strokeWidth={6} />
        </g>
      );
    case 'wind': {
      const o = (frame * 6) % 120;
      return (
        <g>
          {[-60, 0, 60].map((y, i) => (
            <path key={y} d={`M ${-180 + o} ${y} Q ${-60 + o} ${y - 30} ${60 + o} ${y} T ${180 + o - i * 20} ${y}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" opacity={0.6} />
          ))}
        </g>
      );
    }
    case 'kids':
      return (
        <g>
          {Array.from({length: 30}, (_, i) => {
            const x = -200 + (i % 10) * 44;
            const y = -60 + Math.floor(i / 10) * 70;
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r={12} fill={PAPER} stroke={INK} strokeWidth={4} />
                <path d="M 0 12 L 0 40 M -12 24 L 12 24" stroke={INK} strokeWidth={4} />
              </g>
            );
          })}
        </g>
      );
    case 'cloud': {
      const s = 1 + 0.04 * Math.sin(frame / 9);
      return (
        <g transform={`scale(${s})`}>
          <path d="M -170 60 Q -200 -10 -130 -30 Q -120 -120 -30 -110 Q 20 -180 90 -120 Q 180 -120 170 -30 Q 230 20 170 70 Z" fill="#7d7468" {...line} />
          <path d="M -40 70 L -70 150 L -20 140 L -50 220" stroke={YELLOW} strokeWidth={12} fill="none" strokeLinejoin="round" />
        </g>
      );
    }
  }
};

const Flames: React.FC<{frame: number; w: number; h: number}> = ({frame, w, h}) => {
  const n = Math.max(2, Math.round(w / 60));
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const x = -w / 2 + (i + 0.5) * (w / n);
        const hh = h * (0.7 + 0.3 * Math.sin(frame / 4 + i * 1.7));
        const ww = w / n;
        return (
          <g key={i}>
            <path d={`M ${x - ww * 0.55} 0 Q ${x - ww * 0.5} ${-hh * 0.6} ${x} ${-hh} Q ${x + ww * 0.5} ${-hh * 0.6} ${x + ww * 0.55} 0 Z`} fill={ORANGE} stroke={INK} strokeWidth={6} />
            <path d={`M ${x - ww * 0.25} 0 Q ${x - ww * 0.2} ${-hh * 0.35} ${x} ${-hh * 0.55} Q ${x + ww * 0.2} ${-hh * 0.35} ${x + ww * 0.25} 0 Z`} fill={YELLOW} />
          </g>
        );
      })}
    </g>
  );
};

/** Pip's ground line in prop coordinates (StickStory draws props at y 905, scale 0.82; the floor is at 1290). */
const FLOOR = (1290 - 905) / 0.82;
const CROWD_SCALE = [1.02, 0.86, 0.72, 0.62, 0.54, 0.46];
const CROWD_GAP = [0, 230, 180, 145, 122, 104];

const House: React.FC<{x: number}> = ({x}) => (
  <g transform={`translate(${x} 0)`}>
    <rect x={-45} y={-80} width={90} height={80} fill={PAPER} {...line} strokeWidth={7} />
    <path d="M -60 -78 L 0 -130 L 60 -78 Z" fill={RED} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-12} y={-40} width={24} height={40} fill={INK} />
  </g>
);

export type Cue = (on: On | undefined, dflt: number) => number;

/** Bold label under a drawing; two lines when long. */
const Under: React.FC<{text: string; x: number; y: number; max: number; size?: number}> = ({text, x, y, max, size = 42}) => {
  const w = (s: string, fs: number) => s.length * fs * 0.64;
  let ls = [text];
  if (w(text, size) > max && text.includes(' ')) {
    const ws = text.split(' ');
    let best = Infinity;
    for (let i = 1; i < ws.length; i++) {
      const c = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')];
      const m = Math.max(c[0].length, c[1].length);
      if (m < best) { best = m; ls = c; }
    }
  }
  const fs = Math.min(size, Math.floor((size * max) / Math.max(1, ...ls.map((l) => w(l, size)))));
  return <>{ls.map((l, i) => <text key={i} x={x} y={y + i * fs * 1.12} textAnchor="middle" fontSize={fs} fontWeight={800} fill={INK} fontFamily="VoxInter">{l}</text>)}</>;
};

/** Where 1-4 drawings sit around (0, 0), and their size. */
const picSlots = (n: number, arrow: boolean, labelled: boolean): {size: number; at: [number, number][]} => {
  if (n <= 1) return {size: labelled ? 370 : 420, at: [[0, labelled ? -40 : 0]]};
  if (n === 2) return {size: arrow ? 245 : 290, at: [[-160, labelled ? -30 : 0], [160, labelled ? -30 : 0]]};
  if (n === 3) return {size: 212, at: [[-150, -190], [150, -190], [0, 150]]};
  return {size: 205, at: [[-150, -205], [150, -205], [-150, 145], [150, 145]]}; // room for a two-line label above the lower row
};

const Pic: React.FC<{prop: Extract<Prop, {kind: 'pic'}>; local: number; fps: number; cue: Cue}> = ({prop, local, fps, cue}) => {
  const items = prop.items.slice(0, 4);
  const {size, at} = picSlots(items.length, prop.arrow === true, items.some((i) => i.label));
  return (
    <g>
      {items.map((it, i) => {
        const f0 = i === 0 && it.on === undefined ? -20 : cue(it.on, 4 + i * 12);
        const s = i === 0 && it.on === undefined ? 1 : spring({frame: local - f0, fps, config: {damping: 13, stiffness: 180}});
        if (local < f0) return null;
        const [x, y] = at[i];
        const bob = Math.sin((local + i * 25) / 16) * 4;
        const c = it.cross ? Math.max(0, Math.min(1, (local - cue(it.crossOn, Math.max(0, f0) + 12)) / 7)) : 0;
        const r = size * 0.42;
        return (
          <g key={i}>
            {prop.arrow && i === 1 ? <path d={`M -30 ${y} L 24 ${y} M 6 ${y - 18} L 26 ${y} L 6 ${y + 18}`} fill="none" {...line} opacity={Math.min(1, s)} /> : null}
            <g transform={`translate(${x} ${(y + bob).toFixed(2)}) scale(${s.toFixed(4)})`}>
              <Ink name={it.icon} size={size} stroke={items.length > 1 ? 8 : 10} flip={it.flip} />
              {it.label ? <Under text={it.label} x={0} y={size * 0.5 + 46} max={items.length > 1 ? 308 : 560} size={items.length > 1 ? 46 : 58} /> : null}
            </g>
            {c > 0 ? <path d={`M ${x - r} ${y - r} L ${x - r + 2 * r * c} ${y - r + 2 * r * c} M ${x + r} ${y - r} L ${x + r - 2 * r * c} ${y - r + 2 * r * c}`} stroke={RED} strokeWidth={26} strokeLinecap="round" /> : null}
          </g>
        );
      })}
    </g>
  );
};

const Many: React.FC<{prop: Extract<Prop, {kind: 'many'}>; local: number}> = ({prop, local}) => {
  const n = Math.max(1, Math.min(40, prop.n));
  const cols = manyCols(n);
  const cell = Math.min(560 / cols, 430 / Math.ceil(n / cols));
  const rows = Math.ceil(n / cols);
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const a = Math.max(0, Math.min(1, (local - (i * 16) / n) / 4));
        if (a <= 0) return null;
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? n - cols * (rows - 1) : cols;
        const th = (i / n) * Math.PI * 2 + local / 90;
        const x = prop.ring ? Math.cos(th) * 235 : ((i % cols) - (inRow - 1) / 2) * cell;
        const y = prop.ring ? Math.sin(th) * 235 : (row - (rows - 1) / 2) * cell - 20;
        // on the ring the picked-out ones slip back through the row: a jam rolls backwards while every car drives on
        const slip = prop.ring && (prop.hot ?? 0) > 1 ? Math.floor(local / 9) : 0;
        const hot = (i + slip) % n < (prop.hot ?? 0);
        const size = prop.ring ? 70 : cell * 0.88;
        return (
          <g key={i} opacity={a} transform={prop.ring ? undefined : `translate(0 ${(Math.sin((local + i * 11) / 9) * 3).toFixed(2)})`}>
            {hot ? <circle cx={x} cy={y} r={size * 0.56} fill={prop.good ? '#2e9d4f' : RED} opacity={0.28} /> : null}
            <Ink name={prop.icon} x={x} y={y} size={size} stroke={Math.max(3.5, Math.min(8, size / 24))} flip={prop.ring && Math.sin(th) > 0} />
          </g>
        );
      })}
      {prop.label ? <Under text={prop.label} x={0} y={prop.ring ? 18 : 272} max={prop.ring ? 330 : 560} size={56} /> : null}
    </g>
  );
};

const Num: React.FC<{prop: Extract<Prop, {kind: 'num'}>; local: number; cue: Cue}> = ({prop, local, cue}) => {
  const at = cue(prop.on, 2);
  // small figures land whole: counting through 1, 2, 3 would show wrong ones ("1 MILES")
  const from = prop.from ?? (prop.to <= 20 ? prop.to : 0);
  const v = Math.round(from + (prop.to - from) * land(local, at));
  const full = `${prop.prefix ?? ''}${fmtNum(prop.to)}${prop.suffix ?? ''}`;
  const fs = Math.min(150, Math.floor(560 / (full.length * 0.62)));
  const y = prop.icon ? 150 : 10;
  const hit = 1 + 0.18 * Math.max(0, 1 - (local - at) / 6);
  const w = full.length * fs * 0.62 + 70;
  return (
    <g>
      {prop.icon ? <Ink name={prop.icon} y={-110} size={300} stroke={9} /> : null}
      <g opacity={local >= at ? 1 : 0} transform={`translate(0 ${y}) scale(${hit.toFixed(3)}) translate(0 ${-y})`}>
        <rect x={-w / 2} y={y - fs * 0.62 - 8} width={w} height={fs * 1.2 + 16} rx={16} fill={INK} />
        <text x={0} y={y + fs * 0.34} textAnchor="middle" fontSize={fs} fontWeight={800} fill={YELLOW} fontFamily="VoxMono">{`${prop.prefix ?? ''}${fmtNum(v)}${prop.suffix ?? ''}`}</text>
        {prop.label ? <Under text={prop.label} x={0} y={y + fs * 0.62 + 66} max={560} size={50} /> : null}
      </g>
    </g>
  );
};

/** Draws one prop centred on (0, 0), animated by `local` (frames since its line began) and `t` (0..1 of the line). */
export const PropView: React.FC<{prop: Prop; local: number; t: number; fps: number; cue?: Cue}> = ({prop, local, t, fps, cue = (_, d) => d}) => {
  switch (prop.kind) {
    case 'box': {
      const flip = prop.color === 'flip' ? interpolate(t, [0.35, 0.55], [0, 1], clamp) : prop.color === 'orange' ? 1 : 0;
      const sx = prop.color === 'flip' ? Math.abs(Math.cos(flip * Math.PI)) : 1;
      const col = flip > 0.5 ? ORANGE : INK;
      return (
        <g>
          {prop.shelf ? <path d="M -230 130 L 230 130" {...line} /> : null}
          {prop.sonar
            ? [0, 1, 2].map((i) => {
                const r = ((local * 3 + i * 60) % 180) + 120;
                return <circle key={i} r={r} fill="none" stroke={BLUE} strokeWidth={8} opacity={1 - (r - 120) / 180} />;
              })
            : null}
          <g transform={`scale(${sx} 1)`}>
            <rect x={-150} y={-110} width={300} height={220} rx={18} fill={col} {...line} />
            {prop.tape || flip > 0.5 ? (
              <g opacity={prop.tape ? 1 : 0.0}>
                <rect x={-150} y={-62} width={300} height={25} fill="#fffdf7" opacity={0.85 + 0.15 * Math.sin(local / 3)} />
                <rect x={-150} y={-11} width={300} height={25} fill="#fffdf7" opacity={0.85 + 0.15 * Math.sin(local / 3 + 1)} />
              </g>
            ) : null}
            <text x={0} y={80} textAnchor="middle" fontSize={30} fontWeight={800} fill={flip > 0.5 ? INK : PAPER} fontFamily="VoxInter">
              FLIGHT RECORDER
            </text>
          </g>
          {prop.shelf ? <rect x={-150} y={-110} width={300} height={220} rx={18} fill="#9a8f7a" opacity={interpolate(t, [0, 1], [0, 0.55], clamp)} /> : null}
        </g>
      );
    }
    case 'icon': {
      const n = prop.count ?? 1;
      if (n <= 1) return <Icon name={prop.name} frame={local} sign={prop.sign} />;
      return (
        <g>
          {Array.from({length: n}, (_, i) => (
            <g key={i} transform={`translate(${(i - (n - 1) / 2) * 230} 0) scale(0.6)`}>
              <Icon name={prop.name} frame={local} sign={prop.sign} />
            </g>
          ))}
        </g>
      );
    }
    case 'pic':
      return <Pic prop={prop} local={local} fps={fps} cue={cue} />;
    case 'many':
      return <Many prop={prop} local={local} />;
    case 'num':
      return <Num prop={prop} local={local} cue={cue} />;
    case 'fire': {
      const mode = prop.mode ?? 'wall';
      if (mode === 'line') {
        return (
          <g>
            <rect x={-240} y={60} width={480} height={30} fill="#6b5f50" />
            <g transform="translate(0 60)">
              <Flames frame={local} w={480 * interpolate(t, [0, 0.6], [0.2, 1], clamp)} h={70} />
            </g>
          </g>
        );
      }
      const scale = mode === 'shrink' ? interpolate(t, [0.2, 0.9], [1, 0.15], clamp) : mode === 'small' ? 0.45 : interpolate(t, [0, 0.5], [0.7, 1], clamp);
      return (
        <g transform="translate(0 120)">
          {mode === 'shrink' ? <rect x={-240} y={0} width={480} height={30} fill={INK} /> : null}
          <g transform={`scale(${scale})`}>
            <Flames frame={local} w={460} h={300} />
          </g>
        </g>
      );
    }
    case 'town':
      return (
        <g transform="translate(0 100)">
          {prop.fire ? (
            <g transform={`translate(${interpolate(t, [0, 1], [-300, -170], clamp)} 0) scale(0.5)`}>
              <Flames frame={local} w={260} h={260} />
            </g>
          ) : null}
          <House x={0} />
          <House x={110} />
          <House x={220} />
        </g>
      );
    case 'timer': {
      const g = land(local);
      const v = Math.round(prop.from + (prop.to - prop.from) * g);
      // a calendar year shows bare ("1838", not "1838 year")
      const unitShown = prop.unit === 'year' ? undefined : prop.unit;
      const num = fmtNum(v, unitShown === undefined);
      const label = prop.unit === 'clock' ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : `${num}${unitShown ? ' ' + (v === 1 && unitShown.endsWith('s') ? unitShown.slice(0, -1) : unitShown) : ''}`;
      // size the label box for the widest label the count reaches (mono, ~0.62 em per char)
      const longest = Math.max(label.length, fmtNum(prop.to, unitShown === undefined).length + (unitShown && unitShown !== 'clock' ? unitShown.length + 1 : 0));
      const boxW = Math.max(300, longest * 40 + 70);
      return (
        <g>
          <circle r={150} fill={PAPER} {...line} />
          <path d={`M 0 0 L ${120 * Math.sin(g * Math.PI * 2 + t * 0.35)} ${-120 * Math.cos(g * Math.PI * 2 + t * 0.35)}`} stroke={RED} strokeWidth={10} strokeLinecap="round" />
          <rect x={-boxW / 2} y={180} width={boxW} height={90} rx={14} fill={INK} />
          <text x={0} y={245} textAnchor="middle" fontSize={64} fontWeight={800} fill={YELLOW} fontFamily="VoxMono">{label}</text>
        </g>
      );
    }
    case 'bars': {
      const max = Math.max(prop.a.value, prop.b.value) || 1;
      const g = land(local);
      // value labels shrink so the two never touch (each gets ~210px, mono ~0.6 em per char)
      const unitTxt = prop.unit ? (/^[A-Za-z]{3,}/.test(prop.unit) ? ' ' : '') + prop.unit : '';
      const longestVal = Math.max(fmtNum(prop.a.value).length, fmtNum(prop.b.value).length) + unitTxt.length;
      const valueFs = Math.min(54, Math.floor(210 / (longestVal * 0.6)));
      const bar = (x: number, d: {label: string; value: number}, c: string) => {
        const h = (d.value / max) * 340 * g;
        return (
          <g transform={`translate(${x} 0)`}>
            <rect x={-70} y={170 - h} width={140} height={h} fill={c} {...line} strokeWidth={8} />
            <text x={0} y={150 - h} textAnchor="middle" fontSize={valueFs} fontWeight={800} fill={INK} fontFamily="VoxMono">
              {fmtNum(Math.round(d.value * g))}
              {/* a word unit gets a space ("35 people"); short ones stay attached ("45%", "15k lives") */}
              {unitTxt}
            </text>
            <text x={0} y={230} textAnchor="middle" fontSize={Math.min(40, Math.floor(210 / (d.label.length * 0.68)))} fontWeight={800} fill={INK} fontFamily="VoxInter">{d.label}</text>
          </g>
        );
      };
      return (
        <g>
          <path d="M -230 170 L 230 170" {...line} />
          {bar(-110, prop.a, prop.red === 'a' ? RED : prop.red === 'none' ? '#8a8170' : '#2e9d4f')}
          {bar(110, prop.b, prop.red === 'a' ? '#2e9d4f' : prop.red === 'none' ? YELLOW : RED)}
        </g>
      );
    }
    case 'stamp': {
      const s = spring({frame: local - cue(prop.on, 4), fps, config: {damping: 11, stiffness: 180}});
      const col = prop.good ? '#2e9d4f' : RED;
      const strike = prop.strike ? interpolate(local, [0, 10], [0, 1], clamp) : 0;
      // fit the word inside the stamp: ~0.7 em per bold capital
      const fs = Math.min(92, Math.floor(470 / (Math.max(1, prop.text.length) * 0.7)));
      const boxW = Math.max(300, Math.min(540, prop.text.length * fs * 0.7 + 90));
      return (
        <g>
          {prop.strike ? (
            <g transform="translate(0 -120)">
              <text x={0} y={20} textAnchor="middle" fontSize={78} fontWeight={800} fill={INK} opacity={0.55} fontFamily="VoxInter">{prop.strike}</text>
              <path d={`M -250 0 L ${-250 + 500 * strike} 0`} stroke={RED} strokeWidth={14} strokeLinecap="round" />
            </g>
          ) : null}
          <g transform={`translate(0 ${prop.strike ? 90 : 0}) rotate(-8) scale(${interpolate(s, [0, 1], [2.2, 1])})`} opacity={Math.min(1, s * 2)}>
            <rect x={-boxW / 2} y={-70} width={boxW} height={140} rx={10} fill="none" stroke={col} strokeWidth={14} />
            <text x={0} y={fs * 0.34} textAnchor="middle" fontSize={fs} fontWeight={900} fill={col} fontFamily="VoxInter">{prop.text}</text>
          </g>
        </g>
      );
    }
    case 'tower': {
      const sold = prop.sold ?? 0;
      return (
        <g transform="translate(0 40)">
          <path d="M -150 230 Q -60 60 -30 -230 L 30 -230 Q 60 60 150 230" fill="none" {...line} />
          <path d="M -105 120 L 105 120 M -62 -20 L 62 -20 M -40 -120 L 40 -120" {...line} />
          <path d="M -80 230 Q 0 140 80 230" fill="none" {...line} />
          <path d="M 0 -230 L 0 -290" {...line} />
          {Array.from({length: sold}, (_, i) => {
            const s = spring({frame: local - 6 - i * 14, fps, config: {damping: 12}});
            return (
              <g key={i} transform={`translate(${i === 0 ? -150 : 150} ${-40 + i * 120}) rotate(${i === 0 ? -14 : 12}) scale(${s})`}>
                <rect x={-110} y={-42} width={220} height={84} rx={10} fill={RED} />
                <text x={0} y={(prop.tags?.[i] ?? '').length > 5 ? 17 : 22} textAnchor="middle" fontSize={(prop.tags?.[i] ?? '').length > 5 ? 46 : 56} fontWeight={900} fill={PAPER} fontFamily="VoxInter">{prop.tags?.[i] ?? 'SOLD'}</text>
              </g>
            );
          })}
        </g>
      );
    }
    case 'car': {
      const [w0, w1] = prop.water ?? [0.15, 0.15];
      const lvl = interpolate(t, [0, 1], [w0, w1], clamp);
      const tilt = w0 <= 0.01 && w1 <= 0.01 ? 0 : 8 + Math.sin(local / 12) * 2; // a car on a dry road stands level
      return (
        <g>
          <defs>
            <clipPath id="carclip">
              <rect x={-260} y={-260} width={520} height={520} />
            </clipPath>
          </defs>
          <g transform={`rotate(${tilt})`}>
            <path d="M -200 40 L -200 -20 L -130 -20 L -80 -110 L 90 -110 L 150 -20 L 200 -20 L 200 40 Z" fill={PAPER} {...line} />
            <path d="M -70 -95 L 70 -95 L 115 -25 L -115 -25 Z" fill="#cfe3f5" {...line} strokeWidth={7} />
            {prop.brake ? <g><circle cx={-202} cy={0} r={34 + 6 * Math.sin(local / 3)} fill={RED} opacity={0.35} /><rect x={-212} y={-18} width={22} height={36} rx={6} fill={RED} /></g> : null}
            <circle cx={-120} cy={45} r={34} fill={INK} />
            <circle cx={120} cy={45} r={34} fill={INK} />
          </g>
          {lvl > 0.01 ? <rect x={-260} y={120 - lvl * 300} width={520} height={160 + lvl * 300} fill={BLUE} opacity={0.55} /> : <path d="M -260 82 L 260 82" stroke={INK} strokeWidth={8} opacity={0.4} />}
{lvl > 0.01 ?           <path d={`M -260 ${120 - lvl * 300} Q -195 ${105 - lvl * 300 + Math.sin(local / 5) * 8} -130 ${120 - lvl * 300} T 0 ${120 - lvl * 300} T 130 ${120 - lvl * 300} T 260 ${120 - lvl * 300}`} fill="none" stroke={BLUE} strokeWidth={8} /> : null}
        </g>
      );
    }
    case 'step':
      return (
        <g>
          <rect x={-230} y={-120} width={460} height={240} rx={22} fill={PAPER} {...line} />
          <circle cx={-150} cy={0} r={62} fill={YELLOW} {...line} strokeWidth={8} />
          <text x={-150} y={28} textAnchor="middle" fontSize={84} fontWeight={900} fill={INK} fontFamily="VoxMono">{prop.n}</text>
          {/* text sits right of the number circle and shrinks to fit (~0.68 em per bold capital) */}
          {prop.icon ? <Ink name={prop.icon} y={-250} size={230} stroke={9} /> : null}
          <text x={-68} y={20} textAnchor="start" fontSize={Math.min(60, Math.floor(280 / (Math.max(1, prop.text.length) * 0.68)))} fontWeight={800} fill={INK} fontFamily="VoxInter">{prop.text}</text>
        </g>
      );
    case 'letters': {
      const ch = prop.text.split('');
      return (
        <g>
          {ch.map((c, i) => {
            const s = spring({frame: local - i * 12, fps, config: {damping: 12}});
            return (
              <g key={i} transform={`translate(${(i - (ch.length - 1) / 2) * 120} 0) scale(${s})`}>
                <rect x={-52} y={-62} width={104} height={124} rx={14} fill={YELLOW} {...line} strokeWidth={8} />
                <text x={0} y={34} textAnchor="middle" fontSize={92} fontWeight={900} fill={INK} fontFamily="VoxInter">{c}</text>
              </g>
            );
          })}
        </g>
      );
    }
    case 'crowd': {
      const n = prop.n ?? 4;
      return (
        // people stand on the same floor as Pip (they used to float, tiny, in the middle of the frame)
        <g transform={`translate(0 ${FLOOR})`}>
          {Array.from({length: n}, (_, i) => (
            <StickFigure
              key={i}
              pose={resolvePose(prop.pose ?? 'laugh', local + i * 7)}
              x={(i - (n - 1) / 2) * CROWD_GAP[Math.min(n, 6) - 1]}
              y={0}
              scale={CROWD_SCALE[Math.min(n, 6) - 1]}
              facing={i % 2 === 0 ? -1 : 1}
              accent="#8a8170"
              frame={local + i * 23}
            />
          ))}
        </g>
      );
    }
    case 'marshmallow': {
      const n = prop.count ?? 1;
      return (
        <g transform="translate(0 60)">
          <path d="M -230 60 L 230 60" {...line} />
          <path d="M -200 60 L -200 160 M 200 60 L 200 160" {...line} />
          {Array.from({length: n}, (_, i) => {
            const s = spring({frame: local - 4 - i * 10, fps, config: {damping: 12}});
            return (
              <g key={i} transform={`translate(${(i - (n - 1) / 2) * 120} 18) scale(${s})`}>
                <rect x={-42} y={-38} width={84} height={76} rx={26} fill={PAPER} {...line} strokeWidth={8} />
              </g>
            );
          })}
        </g>
      );
    }
    case 'split':
      return null; // drawn by StickStory (it moves Pip)
  }
};
