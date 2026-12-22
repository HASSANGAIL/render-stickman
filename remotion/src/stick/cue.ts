// When something appears inside a line: on its spoken word, or at a share of the line. No React.
import type {TimingWord} from '../shared/types.ts';

/** A spoken word or phrase of the line ("rubber", "machine guns", "the#2" = its second use), or a share of the line (0-1). */
export type On = string | number;

const norm = (w: string): string => w.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Frame (30 fps, from the line's start) at which `on` is said, a touch early; -1 when the voice never says it. */
export const wordFrame = (words: TimingWord[], start: number, on: string): number => {
  const m = on.match(/^(.*?)(?:#(\d+))?$/)!;
  const want = m[1].split(/[\s-]+/).map(norm).filter(Boolean);
  let left = Number(m[2] ?? 1);
  const ws = words.flatMap((w) => w.w.split(/[\s-]+/).map((x) => ({w: norm(x), start: w.start}))).filter((w) => w.w);
  for (let i = 0; want.length && i + want.length <= ws.length; i++) {
    if (want.every((w, j) => ws[i + j].w === w) && --left === 0) return Math.max(0, (ws[i].start - start) * 30 - 4);
  }
  return -1;
};

export const cueFrame = (words: TimingWord[], start: number, frames: number, on: On | undefined, dflt: number): number => {
  const cap = (f: number) => Math.max(0, Math.min(Math.max(0, frames - 10), f));
  if (typeof on === 'number') return cap(on * frames);
  if (typeof on === 'string') {
    const f = wordFrame(words, start, on);
    if (f >= 0) return cap(f);
  }
  return cap(dflt);
};

/** Fast start, long soft landing: numbers, clocks and bars reach their value at once (0.8 s) instead of a slow real count. */
export const LAND_FRAMES = 24;
export const land = (frame: number, at = 3, frames = LAND_FRAMES): number => {
  const u = Math.max(0, Math.min(1, (frame - at) / frames));
  return u >= 1 ? 1 : 1 - Math.pow(1 - u, 4);
};

/** 20112 -> "20,112"; a bare calendar year stays "1838". */
export const fmtNum = (v: number, bare = false): string => (bare ? String(v) : v.toLocaleString('en-US'));

/** Columns for a group of n: rows as even as possible, never one lonely drawing on the last row. */
export const manyCols = (n: number): number => {
  if (n <= 3) return n;
  const c0 = Math.ceil(Math.sqrt(n));
  const lastRow = (c: number) => (n % c === 0 ? 1 : (n % c) / c); // how full the last row is
  let best = c0;
  for (let c = c0; c <= Math.ceil(c0 * 1.4); c++) if (lastRow(c) > lastRow(best) + 0.05) best = c;
  return best;
};
