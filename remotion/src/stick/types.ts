// Input contract of the stick-man story template (StickStory).
// video.json: kind "stick", lines[] with the spoken text and what is on screen while it is said.
import type {TimingData} from '../shared/types.ts';
import type {PoseName} from './pose.ts';

export type PoseRef = PoseName | 'walk' | 'run';

/** Things drawn next to Pip. Each is a small, flat SVG drawing (props.tsx). */
export type Prop =
  | {kind: 'box'; color?: 'black' | 'orange' | 'flip'; sonar?: boolean; shelf?: boolean; tape?: boolean}
  | {kind: 'icon'; name: IconName; count?: number}
  | {kind: 'fire'; mode?: 'wall' | 'small' | 'shrink' | 'line'}
  | {kind: 'town'; fire?: boolean}
  | {kind: 'timer'; from: number; to: number; unit?: string}
  | {kind: 'bars'; a: {label: string; value: number}; b: {label: string; value: number}; unit?: string}
  | {kind: 'stamp'; text: string; strike?: string}
  | {kind: 'tower'; sold?: number}
  | {kind: 'car'; water?: [number, number]}
  | {kind: 'step'; n: number; text: string}
  | {kind: 'letters'; text: string}
  | {kind: 'crowd'; n?: number; pose?: PoseRef}
  | {kind: 'marshmallow'; count?: number}
  | {kind: 'split'; a: {label: string; pose: PoseRef}; b: {label: string; pose: PoseRef}};

export type IconName =
  | 'plane'
  | 'question'
  | 'bulb'
  | 'phone'
  | 'money'
  | 'newspaper'
  | 'hat'
  | 'map'
  | 'cross'
  | 'check'
  | 'bars-jail'
  | 'boat'
  | 'crayons'
  | 'radar'
  | 'wind'
  | 'kids'
  | 'cloud';

export type StickLine = {
  text: string;
  /** Pip's pose(s) while the line is said, spread evenly over it. Omit to hide Pip (e.g. a split scene). */
  pose?: PoseRef | PoseRef[];
  prop?: Prop;
  /** Short headline at the top, e.g. "1953 · MELBOURNE". */
  label?: string;
  sfx?: string | null;
};

export type StickVideo = {
  id: string;
  kind: 'stick';
  title?: string;
  fps?: number;
  width?: number;
  height?: number;
  voice?: unknown;
  /** Series videos show a "PART n/m" badge, and their last line shows the next-part card. */
  series?: {part: number; of: number; next?: string} | null;
  lines: StickLine[];
};

export type StickStoryProps = {video: StickVideo; timing: TimingData; voiceFile?: string | null};
