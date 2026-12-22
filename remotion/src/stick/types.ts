// Input contract of the stick-man story template (StickStory).
// video.json: kind "stick", lines[] with the spoken text and what is on screen while it is said.
import type {TimingData} from '../shared/types.ts';
import type {On} from './cue.ts';
import type {IconName as InkName} from './icons.tsx';
import type {PoseName} from './pose.ts';

export type PoseRef = PoseName | 'walk' | 'run';

export type PicItem = {icon: InkName; label?: string; on?: On; cross?: boolean; crossOn?: On; flip?: boolean};

/** Things drawn next to Pip. Each is a small, flat SVG drawing (props.tsx). */
export type Prop =
  | {kind: 'box'; color?: 'black' | 'orange' | 'flip'; sonar?: boolean; shelf?: boolean; tape?: boolean}
  | {kind: 'icon'; name: IconName; count?: number; /** Currency sign on the money note. */ sign?: string}
  /** 1-4 ink drawings of what is being said, each on its word; `arrow` = the first leads to the second. */
  | {kind: 'pic'; items: PicItem[]; arrow?: boolean}
  /** A flock, a queue, a pile: up to 40 of one drawing; `hot` of them picked out in red. */
  | {kind: 'many'; icon: InkName; n: number; hot?: number; /** The picked-out ones are the good ones: green. */ good?: boolean; label?: string; ring?: boolean}
  /** One big number that lands at once, with an optional drawing above it. */
  | {kind: 'num'; to: number; from?: number; prefix?: string; suffix?: string; label?: string; icon?: InkName; on?: On}
  | {kind: 'fire'; mode?: 'wall' | 'small' | 'shrink' | 'line'}
  | {kind: 'town'; fire?: boolean}
  | {kind: 'timer'; from: number; to: number; unit?: string}
  | {kind: 'bars'; a: {label: string; value: number}; b: {label: string; value: number}; unit?: string; /** Which bar is the bad one (red). Default b. */ red?: 'a' | 'b' | 'none'}
  | {kind: 'stamp'; text: string; strike?: string; on?: On; /** Good news: green. */ good?: boolean}
  | {kind: 'tower'; sold?: number; tags?: string[]}
  | {kind: 'car'; water?: [number, number]; /** Dry road car: brake lights on. */ brake?: boolean}
  | {kind: 'step'; n: number; text: string; icon?: InkName}
  | {kind: 'letters'; text: string}
  | {kind: 'crowd'; n?: number; pose?: PoseRef}
  | {kind: 'marshmallow'; count?: number}
  /** Two people side by side. `red` = whose label is the bad one (default b); 'none' when neither side is good or bad. */
  | {kind: 'split'; a: {label: string; pose: PoseRef}; b: {label: string; pose: PoseRef}; red?: 'a' | 'b' | 'none'};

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
  /** For a long line: the picture changes to `prop` on the word `on`. In spoken order. */
  then?: {on: On; prop: Prop}[];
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
