// Stick figure pose model.
// Every angle is in degrees. A limb angle of 0 points straight down, 90 points to screen-right,
// -90 to screen-left, 180 straight up. Forearm/shin angles are RELATIVE to the upper limb.
// The figure faces screen-right ("front" = +x) when `facing` is 1.

export type Eyes = "open" | "wide" | "closed" | "angry" | "sad" | "side";
export type Mouth = "smile" | "flat" | "open" | "frown" | "grin" | "o";

export type Pose = {
  lean: number; // torso tilt from vertical, + leans toward screen-right
  head: number; // head tilt
  lArm: number; // upper arm (back arm, drawn behind)
  lFore: number;
  rArm: number; // upper arm (front arm)
  rFore: number;
  lLeg: number; // thigh (back leg)
  lShin: number;
  rLeg: number; // thigh (front leg)
  rShin: number;
  lift: number; // height above the ground in px at scale 1 (jumps). The figure is auto-grounded: its lowest point (feet, knees, hips or head) sits on y = 0, then lift raises it.
  eyes: Eyes;
  mouth: Mouth;
};

const base: Pose = {
  lean: 0, head: 0,
  lArm: -12, lFore: 6, rArm: 12, rFore: -6,
  lLeg: -8, lShin: 2, rLeg: 8, rShin: -2,
  lift: 0, eyes: "open", mouth: "smile",
};

const p = (over: Partial<Pose>): Pose => ({ ...base, ...over });

// The pose library. Names are what scripts use in their scene tables (stickman/scripts/*.md).
export const POSES = {
  stand: p({}),
  wave: p({ rArm: 120, rFore: 40, head: 4, mouth: "grin" }),
  point: p({ rArm: 95, rFore: 0, lean: 4, mouth: "open" }),
  pointUp: p({ rArm: 132, rFore: 22, head: -6, eyes: "wide", mouth: "o" }),
  think: p({ rArm: 75, rFore: 158, lArm: 20, lFore: 85, head: 8, eyes: "side", mouth: "flat" }),
  explain: p({ rArm: 45, rFore: 55, lArm: -45, lFore: -55, mouth: "open" }),
  shrug: p({ rArm: 70, rFore: 95, lArm: -70, lFore: -95, head: -8, mouth: "flat" }),
  shocked: p({ rArm: 126, rFore: 30, lArm: -126, lFore: -30, lean: -6, eyes: "wide", mouth: "o", lift: 10 }),
  facepalm: p({ rArm: 110, rFore: 120, lArm: -15, head: 14, lean: 6, eyes: "closed", mouth: "frown" }),
  laugh: p({ rArm: 25, rFore: 120, lArm: -25, lFore: -120, lean: -8, head: -10, eyes: "closed", mouth: "grin" }),
  sad: p({ rArm: 4, lArm: -4, lean: 10, head: 18, eyes: "sad", mouth: "frown" }),
  angry: p({ rArm: 35, rFore: 110, lArm: -35, lFore: -110, lean: 6, eyes: "angry", mouth: "frown" }),
  cheer: p({ rArm: 128, rFore: 22, lArm: -128, lFore: -22, eyes: "closed", mouth: "grin", lift: 26 }),
  hold: p({ rArm: 70, rFore: 30, lArm: 55, lFore: 40, mouth: "smile" }), // both hands out front holding a prop
  crouch: p({ lLeg: 62, lShin: -92, rLeg: 78, rShin: -104, lean: 20, rArm: 60, rFore: 20, lArm: 40, lFore: 20, eyes: "side", mouth: "flat" }),
  sit: p({ lLeg: 85, lShin: -85, rLeg: 92, rShin: -92, lArm: 25, lFore: 30, rArm: 30, rFore: 35 }),
  fall: p({ lean: -70, rArm: 150, rFore: 30, lArm: 120, lFore: 40, lLeg: 30, rLeg: 60, rShin: -40, eyes: "wide", mouth: "o" }),
  run1: p({ lean: 14, rArm: -50, rFore: 90, lArm: 60, lFore: 90, rLeg: 55, rShin: -80, lLeg: -35, lShin: -60, mouth: "open" }),
  run2: p({ lean: 14, rArm: 60, rFore: 90, lArm: -50, lFore: 90, rLeg: -35, rShin: -60, lLeg: 55, lShin: -80, mouth: "open" }),
  walk1: p({ rArm: -22, rFore: 10, lArm: 22, lFore: 15, rLeg: 24, rShin: -6, lLeg: -22, lShin: -18 }),
  walk2: p({ rArm: 22, rFore: 15, lArm: -22, lFore: 10, rLeg: -22, rShin: -18, lLeg: 24, lShin: -6 }),
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;
export const POSE_NAMES = Object.keys(POSES) as PoseName[];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Blend two poses. Faces switch at the halfway point (they are discrete).
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
  lArm: lerp(a.lArm, b.lArm, t), lFore: lerp(a.lFore, b.lFore, t),
  rArm: lerp(a.rArm, b.rArm, t), rFore: lerp(a.rFore, b.rFore, t),
  lLeg: lerp(a.lLeg, b.lLeg, t), lShin: lerp(a.lShin, b.lShin, t),
  rLeg: lerp(a.rLeg, b.rLeg, t), rShin: lerp(a.rShin, b.rShin, t),
  lift: lerp(a.lift, b.lift, t),
  eyes: t < 0.5 ? a.eyes : b.eyes,
  mouth: t < 0.5 ? a.mouth : b.mouth,
});

// Walk / run cycles: phase in [0, 1) loops a full stride.
export const cycle = (kind: "walk" | "run", phase: number): Pose => {
  const a = POSES[kind === "walk" ? "walk1" : "run1"];
  const b = POSES[kind === "walk" ? "walk2" : "run2"];
  const t = (1 - Math.cos(phase * Math.PI * 2)) / 2; // 0 → 1 → 0
  const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * (kind === "run" ? 18 : 8);
  const pose = blend(a, b, t);
  return { ...pose, lift: pose.lift + bob };
};
