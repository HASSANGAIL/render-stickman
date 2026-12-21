import React from "react";
import type { Pose } from "./pose.ts";

// One stick figure, drawn from a pose with forward kinematics.
// (x, y) is the point between the feet when standing, scale 1 ≈ 520 px tall.
export type StickFigureProps = {
  pose: Pose;
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  color?: string;
  accent?: string; // the scarf colour: the character's fixed signature mark
  talking?: boolean; // mouth flaps while true
  frame?: number; // drives blink + mouth flap
  blink?: boolean;
};

const UPPER = 100, LOWER = 95, THIGH = 125, SHIN = 120, TORSO = 175, NECK = 18, HEAD_R = 52, STROKE = 13;
const rad = (d: number) => (d * Math.PI) / 180;
const dir = (deg: number) => ({ x: Math.sin(rad(deg)), y: Math.cos(rad(deg)) });

type Pt = { x: number; y: number };
const add = (a: Pt, deg: number, len: number): Pt => {
  const d = dir(deg);
  return { x: a.x + d.x * len, y: a.y + d.y * len };
};

export const StickFigure: React.FC<StickFigureProps> = ({
  pose, x, y, scale = 1, facing = 1, color = "#1d1d1f", accent = "#f06b2a",
  talking = false, frame = 0, blink = true,
}) => {
  // Build the body around a hip at (0,0), then drop it so the lowest point touches y = 0 (auto-ground),
  // then raise it by pose.lift for jumps. This keeps crouch / sit / fall on the floor with no hand-tuned offsets.
  const hip0: Pt = { x: 0, y: 0 };
  const sh0 = add(hip0, 180 - pose.lean, TORSO);
  const nk0 = add(sh0, 180 - pose.lean - pose.head * 0.3, NECK);
  const hc0 = add(nk0, 180 - pose.lean - pose.head, HEAD_R);
  const knees = [add(hip0, pose.lLeg, THIGH), add(hip0, pose.rLeg, THIGH)];
  const feet = [add(knees[0], pose.lLeg + pose.lShin, SHIN), add(knees[1], pose.rLeg + pose.rShin, SHIN)];
  const lowest = Math.max(hip0.y + STROKE / 2, hc0.y + HEAD_R + STROKE / 2, ...knees.map((k) => k.y + STROKE / 2), ...feet.map((f) => f.y + STROKE / 2));
  const dy = -lowest - pose.lift;
  const hip: Pt = { x: 0, y: dy };
  const shoulder = { x: sh0.x, y: sh0.y + dy };
  const neckTop = { x: nk0.x, y: nk0.y + dy };
  const headC = { x: hc0.x, y: hc0.y + dy };

  const limb = (from: Pt, a1: number, l1: number, a2: number, l2: number) => {
    const j = add(from, a1, l1);
    const e = add(j, a1 + a2, l2);
    return `M ${from.x} ${from.y} L ${j.x} ${j.y} L ${e.x} ${e.y}`;
  };
  const arm = (a: number, f: number) => limb(add(shoulder, 0, 4), a, UPPER, f, LOWER);
  const leg = (a: number, s: number) => limb(hip, a, THIGH, s, SHIN);

  // Blink: closed for 4 frames every ~3.3 s (offset so it is not on frame 0).
  const blinking = blink && (frame + 40) % 200 < 4;
  const eyes = blinking ? "closed" : pose.eyes;
  const flap = talking ? Math.floor(frame / 4) % 3 : -1; // 0,1,2 cycle
  const mouth = flap === 0 ? "open" : flap === 1 ? "o" : flap === 2 ? "flat" : pose.mouth;

  const tilt = -(pose.lean + pose.head) * 0.6;
  const ex = 14, ey = -8; // eye offsets in the head's frame (face looks to +x)

  const eyeShape = (cx: number) => {
    switch (eyes) {
      case "closed": return <path d={`M ${cx - 7} ${ey} Q ${cx} ${ey + 6} ${cx + 7} ${ey}`} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />;
      case "wide": return <circle cx={cx} cy={ey} r={8} fill={color} />;
      case "side": return <circle cx={cx + 4} cy={ey} r={5.5} fill={color} />;
      case "angry": return <g><circle cx={cx} cy={ey + 2} r={5.5} fill={color} /><path d={`M ${cx - 9} ${ey - 12} L ${cx + 8} ${ey - 6}`} stroke={color} strokeWidth={5} strokeLinecap="round" /></g>;
      case "sad": return <g><circle cx={cx} cy={ey + 2} r={5.5} fill={color} /><path d={`M ${cx - 8} ${ey - 7} L ${cx + 8} ${ey - 12}`} stroke={color} strokeWidth={5} strokeLinecap="round" /></g>;
      default: return <circle cx={cx} cy={ey} r={5.5} fill={color} />;
    }
  };
  const mouthShape = () => {
    const mx = 18, my = 18;
    switch (mouth) {
      case "grin": return <path d={`M ${mx - 16} ${my - 4} Q ${mx} ${my + 16} ${mx + 14} ${my - 4} Z`} fill={color} />;
      case "open": return <ellipse cx={mx} cy={my + 2} rx={10} ry={8} fill={color} />;
      case "o": return <ellipse cx={mx} cy={my + 2} rx={7} ry={10} fill={color} />;
      case "flat": return <path d={`M ${mx - 11} ${my} L ${mx + 11} ${my}`} stroke={color} strokeWidth={5} strokeLinecap="round" />;
      case "frown": return <path d={`M ${mx - 12} ${my + 6} Q ${mx} ${my - 6} ${mx + 12} ${my + 6}`} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />;
      default: return <path d={`M ${mx - 12} ${my - 2} Q ${mx} ${my + 10} ${mx + 12} ${my - 2}`} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />;
    }
  };

  const line = { stroke: color, strokeWidth: STROKE, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

  return (
    <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`}>
      {/* ground shadow shrinks when the figure is in the air */}
      <ellipse cx={0} cy={4} rx={Math.max(20, 70 - Math.max(0, pose.lift) * 0.6)} ry={10} fill={color} opacity={0.12} />
      <path d={arm(pose.lArm, pose.lFore)} {...line} opacity={0.55} />
      <path d={leg(pose.lLeg, pose.lShin)} {...line} opacity={0.55} />
      <path d={`M ${hip.x} ${hip.y} L ${shoulder.x} ${shoulder.y} L ${neckTop.x} ${neckTop.y}`} {...line} />
      <path d={leg(pose.rLeg, pose.rShin)} {...line} />
      <g transform={`translate(${headC.x} ${headC.y}) rotate(${tilt})`}>
        <circle r={HEAD_R} fill="#fffdf7" stroke={color} strokeWidth={STROKE} />
        {eyeShape(ex - 16)}
        {eyeShape(ex + 12)}
        {mouthShape()}
      </g>
      {/* signature scarf: the character's fixed mark, drawn over the neck */}
      <g transform={`translate(${(shoulder.x + neckTop.x) / 2} ${(shoulder.y + neckTop.y) / 2}) rotate(${pose.lean * 0.8})`}>
        <path d={`M -12 2 Q -30 26 -34 ${48 + Math.sin(frame / 6) * 4}`} stroke={accent} strokeWidth={14} strokeLinecap="round" fill="none" />
        <rect x={-30} y={-12} width={60} height={22} rx={11} fill={accent} />
      </g>
      <path d={arm(pose.rArm, pose.rFore)} {...line} />
    </g>
  );
};
