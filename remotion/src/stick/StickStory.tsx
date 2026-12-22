import React, {useMemo} from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CalculateMetadataFunction} from 'remotion';
import {Captions} from '../shared/Captions.tsx';
import {paginateTiming, realignWords} from '../shared/captions.ts';
import {useVoxFonts} from '../shared/fonts.ts';
import {FONT_SANS, resolveSfx} from '../shared/theme.ts';
import {blend, type Pose} from './pose.ts';
import {cueFrame} from './cue.ts';
import type {On} from './cue.ts';
import {INK, PAPER, PropView, YELLOW, resolvePose} from './props.tsx';
import {StickFigure} from './StickFigure.tsx';
import type {PoseRef, Prop, StickLine, StickStoryProps} from './types.ts';

const BG = '#f4efe4';
const GROUND = 1290;
const PIP_X = 300;
const PROP = {x: 745, y: 905, s: 0.82};

type Span = {i: number; from: number; to: number};

/** Frames each line owns: from its start to the next line's start (the last runs to the end). */
const spans = (starts: number[], total: number): Span[] =>
  starts.map((s, i) => ({i, from: s, to: i + 1 < starts.length ? starts[i + 1] : total}));

const posesOf = (p: PoseRef | PoseRef[] | undefined): PoseRef[] => (p === undefined ? [] : Array.isArray(p) ? p : [p]);

/** Pip's pose at a frame: each line's poses are spread over its span, with a 7-frame ease between them. */
const pipPose = (lines: StickStoryProps['video']['lines'], sp: Span[], frame: number): Pose | null => {
  const keys: {at: number; pose: PoseRef}[] = [];
  sp.forEach((s) => {
    const ps = posesOf(lines[s.i]?.pose);
    ps.forEach((p, k) => keys.push({at: s.from + Math.round(((s.to - s.from) * k) / ps.length), pose: p}));
  });
  if (!keys.length) return null;
  let k = keys.length - 1;
  while (k > 0 && keys[k].at > frame) k--;
  const cur = keys[k];
  const now = resolvePose(cur.pose, frame);
  if (k === 0) return now;
  const prev = resolvePose(keys[k - 1].pose, cur.at);
  const t = interpolate(frame, [cur.at, cur.at + 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const e = 1 - Math.pow(1 - t, 3);
  return blend(prev, now, e);
};

const sway = (p: Pose, frame: number): Pose => ({
  ...p,
  lean: p.lean + Math.sin(frame / 22) * 1.2,
  rArm: p.rArm + Math.sin(frame / 18) * 1.5,
  lArm: p.lArm - Math.sin(frame / 20) * 1.5,
});

const BASE_FPS = 30;

/** What is on screen when a line ends: its last picture. */
const lastProp = (l: StickLine | undefined): string => JSON.stringify((l?.then?.length ? l.then[l.then.length - 1].prop : l?.prop) ?? null);

const Headline: React.FC<{text: string; local: number}> = ({text, local}) => {
  const s = spring({frame: local, fps: BASE_FPS, config: {damping: 14, stiffness: 160}});
  return (
    <div
      style={{
        position: 'absolute',
        top: 300,
        left: 0,
        width: 1080,
        display: 'flex',
        justifyContent: 'center',
        transform: `translateY(${(1 - s) * -30}px)`,
        opacity: s,
      }}
    >
      <div
        style={{
          maxWidth: 900,
          background: YELLOW,
          color: INK,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: 56,
          lineHeight: 1.15,
          padding: '18px 30px',
          textAlign: 'center',
          letterSpacing: 0.5,
          boxShadow: '0 8px 0 rgba(0,0,0,0.12)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const StickStory: React.FC<StickStoryProps> = ({video, timing, voiceFile}) => {
  // Motion is authored at 30 fps: at 60 fps every frame count below runs on 30-fps time (same pace, twice the frames).
  const {fps, durationInFrames: realDuration} = useVideoConfig();
  const frame = (useCurrentFrame() * BASE_FPS) / fps;
  const durationInFrames = (realDuration * BASE_FPS) / fps;
  const fontsReady = useVoxFonts();
  const lines = video.lines;
  const starts = useMemo(
    () => lines.map((_, i) => Math.round((timing.lines[i]?.start ?? (i * timing.duration) / lines.length) * BASE_FPS)),
    [lines, timing],
  );
  const sp = useMemo(() => spans(starts, durationInFrames), [starts, durationInFrames]);
  const pages = useMemo(
    () => paginateTiming({...timing, lines: timing.lines.map((l, i) => ({...l, words: realignWords(lines[i]?.text ?? '', l.words ?? [])}))}, 5),
    [timing, lines],
  );
  const cur = sp.find((s) => frame >= s.from && frame < s.to) ?? sp[sp.length - 1];
  const line = lines[cur.i];
  const local = frame - cur.from;
  const t = (frame - cur.from) / Math.max(1, cur.to - cur.from);

  // Is a word being spoken right now? (drives the mouth)
  const sec = frame / BASE_FPS;
  const tl = timing.lines[cur.i];
  const talking = !!tl?.words?.some((w) => sec >= w.start && sec < w.end);

  // Camera: a small punch-in at every line, then a slow drift (alternating direction).
  const punch = interpolate(local, [0, 6], [1.035, 1], {extrapolateRight: 'clamp'});
  const drift = 1 + (cur.i % 2 === 0 ? 0.025 * t : 0.025 * (1 - t));
  const cam = punch * drift;

  // things inside a prop appear on the word that names them
  const cueLine = (on: On | undefined, dflt: number) => cueFrame(tl?.words ?? [], tl?.start ?? 0, cur.to - cur.from, on, dflt);

  // `then`: a long line changes its picture on a word. The picture now, and the frame of the line it came on.
  let prop: Prop | undefined = line.prop;
  let since = 0;
  for (const step of line.then ?? []) {
    const f = cueLine(step.on, 0);
    if (local >= f) { prop = step.prop; since = f; }
  }
  const cue = (on: On | undefined, dflt: number) => (on === undefined ? dflt : cueLine(on, dflt) - since);

  // The prop pops in when it changes from the picture before it.
  const newProp = since > 0 || JSON.stringify(line.prop ?? null) !== (cur.i > 0 ? lastProp(lines[cur.i - 1]) : 'start');
  const age = local - since;
  const pop = newProp ? spring({frame: age, fps: BASE_FPS, config: {damping: 12, stiffness: 170}}) : 1;

  const split = prop?.kind === 'split' ? prop : null;
  const pose = pipPose(lines, sp, frame);
  const series = video.series ?? null;
  const lastLine = cur.i === lines.length - 1;
  const nextCard = series && series.part < series.of && lastLine;

  if (!fontsReady) return <AbsoluteFill style={{backgroundColor: BG}} />;

  return (
    <AbsoluteFill style={{backgroundColor: BG}}>
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: '540px 960px'}}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <defs>
            <radialGradient id="vig" cx="50%" cy="45%" r="75%">
              <stop offset="60%" stopColor={BG} stopOpacity={0} />
              <stop offset="100%" stopColor="#d9cfb8" stopOpacity={0.9} />
            </radialGradient>
          </defs>
          <rect width={1080} height={1920} fill="url(#vig)" />
          <path d={`M 40 ${GROUND} L 1040 ${GROUND}`} stroke={INK} strokeWidth={6} opacity={0.22} strokeLinecap="round" />
          {split ? (
            <g>
              {[split.a, split.b].map((side, k) => (
                <g key={k}>
                  <StickFigure
                    pose={sway(resolvePose(side.pose, frame), frame + k * 40)}
                    x={k === 0 ? 290 : 790}
                    y={GROUND}
                    scale={0.85}
                    facing={k === 0 ? 1 : -1}
                    frame={frame + k * 60}
                    accent={k === 0 ? '#f06b2a' : '#3a7bd5'}
                  />
                  <g transform={`translate(${k === 0 ? 290 : 790} 680) scale(${pop})`}>
                    <rect x={-170} y={-48} width={340} height={96} rx={14} fill={split.red === 'none' ? INK : (split.red ?? 'b') === (k === 0 ? 'a' : 'b') ? '#d0342c' : '#2e9d4f'} />
                    <text x={0} y={18} textAnchor="middle" fontSize={Math.min(50, Math.floor(300 / (side.label.length * 0.68)))} fontWeight={800} fill={PAPER} fontFamily={FONT_SANS}>
                      {side.label}
                    </text>
                  </g>
                </g>
              ))}
              {split.red === 'none' ? null : <text x={540} y={1000} textAnchor="middle" fontSize={70} fontWeight={900} fill={INK} fontFamily={FONT_SANS}>
                VS
              </text>}
            </g>
          ) : (
            <g>
              {prop ? (
                <g transform={`translate(${PROP.x} ${PROP.y}) scale(${PROP.s * pop})`}>
                  <PropView prop={prop} local={newProp ? age : age + 60} t={since ? age / Math.max(1, cur.to - cur.from - since) : t} fps={BASE_FPS} cue={cue} />
                </g>
              ) : null}
              {pose ? <StickFigure pose={sway(pose, frame)} x={PIP_X} y={GROUND} scale={0.95} frame={frame} talking={talking} /> : null}
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {line.label ? <Headline key={cur.i} text={line.label} local={local} /> : null}

      {series ? (
        <div
          style={{
            position: 'absolute',
            top: 200,
            left: 90,
            padding: '8px 18px',
            background: INK,
            color: PAPER,
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 36,
            letterSpacing: 1,
          }}
        >
          PART {series.part}/{series.of}
        </div>
      ) : null}

      {nextCard ? (
        <div
          style={{
            position: 'absolute',
            top: 1150,
            right: 70,
            padding: '14px 26px',
            background: YELLOW,
            color: INK,
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: 50,
            border: `6px solid ${INK}`,
            transform: `scale(${1 + 0.05 * Math.sin(frame / 5)}) translateX(${interpolate(local, [0, 10], [200, 0], {extrapolateRight: 'clamp'})}px)`,
          }}
        >
          {series?.next ?? `PART ${(series?.part ?? 0) + 1} →`}
        </div>
      ) : null}

      <Captions pages={pages} />

      {voiceFile ? <Html5Audio name="Voice" src={staticFile(voiceFile)} volume={1} /> : null}
      {sp.flatMap((s) =>
        (lines[s.i].then ?? []).map((step, k) => {
          const l = timing.lines[s.i];
          const at = s.from + cueFrame(l?.words ?? [], l?.start ?? 0, s.to - s.from, step.on, 0);
          return (
            <Sequence key={`then${s.i}-${k}`} name="sfx pop" from={Math.round((at * fps) / BASE_FPS)} layout="none">
              <Html5Audio src={staticFile('sfx/pop.wav')} volume={0.25} />
            </Sequence>
          );
        }),
      )}
      {sp.map((s) => {
        const l = lines[s.i];
        const changed = JSON.stringify(l.prop ?? null) !== (s.i > 0 ? lastProp(lines[s.i - 1]) : 'start');
        const sfx = resolveSfx(l.sfx === undefined ? (changed && l.prop ? 'pop' : null) : l.sfx);
        if (!sfx) return null;
        return (
          <Sequence key={'sfx' + s.i} name={`sfx ${sfx}`} from={Math.round((s.from * fps) / BASE_FPS)} layout="none">
            <Html5Audio src={staticFile(`sfx/${sfx}.wav`)} volume={0.25} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const calculateStickMetadata: CalculateMetadataFunction<StickStoryProps> = ({props}) => {
  const fps = props.video.fps && props.video.fps > 0 ? props.video.fps : 30;
  return {
    fps,
    width: props.video.width ?? 1080,
    height: props.video.height ?? 1920,
    durationInFrames: Math.max(1, Math.ceil((props.timing.duration ?? 1) * fps)),
  };
};
