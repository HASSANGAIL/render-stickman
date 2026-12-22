// Rules a daily video's data must pass before it is rendered. Each one is a mistake that really happened
// (stickman-issues-log.md). Pure: no React, so Node runs it directly.
import {realignWords} from '../shared/captions.ts';
import type {TimingData} from '../shared/types.ts';
import {wordFrame} from './cue.ts';
import type {On} from './cue.ts';
import {hasIcon} from './icons-data.ts';
import type {Prop, StickVideo} from './types.ts';

const UNITS: Record<string, number> = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i]));
const TENS: Record<string, number> = Object.fromEntries('twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, 20 + i * 10]));

/** Every number said or written in a text: "fifty thousand" -> 50000, "3,057" -> 3057, "eleven hundred" -> 1100. */
export const numbersIn = (text: string): Set<number> => {
  const out = new Set<number>();
  for (const m of text.matchAll(/(\d[\d,]*(?:\.\d+)?)(\s*(?:thousand|million|k)\b)?/gi)) {
    const v = Number(m[1].replace(/,/g, ''));
    out.add(v);
    if (m[2]) out.add(v * (/million/i.test(m[2]) ? 1e6 : 1000));
  }
  const ws = text.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/).filter(Boolean);
  let total = 0, cur = 0, open = false;
  const flush = () => { if (open) out.add(total + cur); total = 0; cur = 0; open = false; };
  for (const w of ws) {
    if (w in UNITS) { cur += UNITS[w]; open = true; } else if (w in TENS) { if (cur % 100) flush(); cur += TENS[w]; open = true; }
    else if (w === 'hundred' && open) cur *= 100;
    else if (w === 'thousand' && open) { total += cur * 1000; cur = 0; } else if (w === 'million' && open) { total += cur * 1e6; cur = 0; }
    else if (w === 'and' && open) continue;
    else flush();
  }
  flush();
  return out;
};

/** Same, for screen text: "318 MILLION" is one figure, not also 318. */
const onScreen = (x: string): number[] => {
  const ns = [...numbersIn(x)];
  return /\d\s*(thousand|million|k)\b/i.test(x) ? [Math.max(...ns)] : ns;
};

const textsOf = (p: Prop | undefined): string[] => {
  if (!p) return [];
  if (p.kind === 'pic') return p.items.map((i) => i.label ?? '');
  if (p.kind === 'many') return [p.label ?? ''];
  if (p.kind === 'num') return [p.label ?? '', `${p.prefix ?? ''}${p.to}${p.suffix ?? ''}`];
  if (p.kind === 'stamp') return [p.text, p.strike ?? ''];
  if (p.kind === 'step' || p.kind === 'letters') return [p.text];
  if (p.kind === 'bars') return [p.a.label, p.b.label];
  if (p.kind === 'split') return [p.a.label, p.b.label];
  return [];
};
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const GENERIC = new Set(['question', 'check', 'cross', 'bulb']);

export type LintResult = {bad: string[]; warn: string[]};
/** `facts`: figures and names allowed on screen though the voice doesn't say them (each with a source), per video id. */
export const lintStick = (video: StickVideo, timing: TimingData, facts: string[] = []): LintResult => {
  const bad: string[] = [], warn: string[] = [];
  if (video.fps !== 60) bad.push(`fps is ${video.fps}, the approved quality is 60`);
  if (timing.lines.length !== video.lines.length) return {bad: ['timing.json has another number of lines'], warn};
  const all = numbersIn(video.lines.map((l) => l.text).join(' . '));
  const ok = new Set([...all, ...facts.flatMap((f) => [...numbersIn(f)])]);
  let generic = 0;
  const steps = new Set<number>();
  video.lines.forEach((l, i) => {
    const n = 's' + String(i + 1).padStart(2, '0'), t = timing.lines[i], words = t.words ?? [], dur = t.end - t.start, p = l.prop;
    if (!p) bad.push(`${n} has no picture`);
    if (!l.pose && p?.kind !== 'split') bad.push(`${n} nobody on screen`);
    if (realignWords(l.text, words).map((w) => w.w).join(' ') !== l.text.split(/\s+/).join(' ')) bad.push(`${n} captions would not match the script`);
    const cues: [On | undefined, string][] = [];
    const seen: number[] = []; // seconds into the line at which something new comes on
    const steps1 = l.then ?? [];
    steps1.reduce((before, step) => {
      const f = typeof step.on === 'string' ? wordFrame(words, t.start, step.on) : step.on * dur * 30;
      if (f <= before) bad.push(`${n} "then" pictures are not in spoken order ("${step.on}")`);
      cues.push([step.on, 'next picture']);
      return f;
    }, 0);
    for (const p of [l.prop, ...steps1.map((x) => x.prop)]) {
    if (p?.kind === 'pic') {
      if (!p.items.length || p.items.length > 4) bad.push(`${n} pic needs 1-4 drawings`);
      if (p.arrow && p.items.length !== 2) bad.push(`${n} an arrow needs exactly two drawings`);
      p.items.forEach((it, k) => {
        if (!hasIcon(it.icon)) bad.push(`${n} no drawing "${it.icon}"`);
        cues.push([it.on, it.icon], [it.crossOn, it.icon + ' cross']);
        if (k > 0 && it.on === undefined) bad.push(`${n} "${it.icon}" is not tied to a word`);
        if ((it.label ?? '').length > 26) bad.push(`${n} label too long: ${it.label}`);
      });
    }
    if ((p?.kind === 'many' || p?.kind === 'num') && p.icon && !hasIcon(p.icon)) bad.push(`${n} no drawing "${p.icon}"`);
    if (p?.kind === 'step' && p.icon && !hasIcon(p.icon)) bad.push(`${n} no drawing "${p.icon}"`);
    if (p?.kind === 'num') cues.push([p.on, 'number']);
    if (p?.kind === 'stamp') cues.push([p.on, 'stamp']);
    }
    // nothing but Pip for over a second at the start of a line
    const first = p?.kind === 'pic' ? p.items.map((it) => it.on) : p?.kind === 'num' && !p.icon ? [p.on] : p?.kind === 'stamp' && !p.strike ? [p.on] : [undefined];
    const wait = Math.min(...first.map((on) => (typeof on === 'string' ? Math.max(0, wordFrame(words, t.start, on)) : typeof on === 'number' ? on * dur * 30 : 0)));
    if (wait > 45) bad.push(`${n} empty for ${(wait / 30).toFixed(1)} s before its picture comes`);
    if (p?.kind === 'step') { if (steps.has(p.n)) bad.push(`${n} step ${p.n} is shown twice`); steps.add(p.n); }
    for (const [on, what] of cues) {
      if (typeof on === 'number') seen.push(on * dur);
      if (typeof on !== 'string') continue;
      const f = wordFrame(words, t.start, on);
      if (f >= 0) seen.push(f / 30);
      if (f < 0) bad.push(`${n} ${what}: "${on}" is not said in this line`);
      else if (dur * 30 - f < 9 && i + 1 < timing.lines.length && (timing.lines[i + 1].start - t.start) * 30 - f < 14) warn.push(`${n} ${what} ("${on}") comes on in the last moment`);
    }
    // the same picture for over 5 s reads as a board we talk over (Hassan, 22 Dec); a crowd or ring that keeps moving is exempt
    const until = (timing.lines[i + 1]?.start ?? timing.duration) - t.start, marks = [0, ...seen, until].sort((a, b) => a - b);
    const still = Math.max(...marks.slice(1).map((x, k) => x - marks[k]));
    if (still > 5 && !(p?.kind === 'many' && p.ring)) bad.push(`${n} nothing new on screen for ${still.toFixed(1)} s`);
    if (p?.kind === 'stamp' && p.text.length > 14) bad.push(`${n} stamp too long: ${p.text}`);
    if (p?.kind === 'icon' && GENERIC.has(p.name)) generic++;
    const label = l.label ?? '';
    if (label && label !== label.toUpperCase()) bad.push(`${n} headline casing: ${label}`);
    const texts = [l.prop, ...steps1.map((x) => x.prop)].flatMap(textsOf);
    for (const x of texts) if (x && label && plain(x) === plain(label)) bad.push(`${n} "${x}" is written twice`);
    // every figure on screen is one the voice says (or a listed, sourced fact)
    for (const x of [label, ...texts]) for (const v of onScreen(x.replace(/[A-Z]+/g, (w) => w.toLowerCase()))) if (!ok.has(v) && !(v === 1 || v === 0)) bad.push(`${n} "${x}": ${v} is not in the narration`);
    if (p?.kind === 'timer' && p.unit !== 'clock') for (const v of [p.from, p.to]) if (v !== 0 && !ok.has(v)) bad.push(`${n} timer shows ${v}, not in the narration`);
    if (p?.kind === 'bars') for (const v of [p.a.value, p.b.value]) if (!ok.has(v) && !ok.has(v * 1000)) bad.push(`${n} bar shows ${v}, not in the narration`);
    const prev = video.lines[i - 1];
    if (prev && p && JSON.stringify(prev.then?.length ? prev.then[prev.then.length - 1].prop : prev.prop) === JSON.stringify(p)) bad.push(`${n} same picture as the line before`);
    if (p?.kind === 'icon' && p.name === 'money' && !p.sign && /franc|paris/i.test(l.text)) warn.push(`${n} money in France shows $`);
  });
  if (generic > 3) bad.push(`${generic} lines show only a ?, tick, cross or bulb`);
  return {bad, warn};
};
