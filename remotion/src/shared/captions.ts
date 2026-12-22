import type {Caption} from '@remotion/captions';
import type {TimingData, TimingWord} from './types.ts';

/** Captions are kept in the `Caption` JSON shape of @remotion/captions. */
export type CaptionLike = Caption;

export type CaptionWord = {text: string; startMs: number; endMs: number};
export type CaptionPage = {line: number; startMs: number; endMs: number; words: CaptionWord[]};

const validWord = (w: TimingWord | undefined): w is TimingWord =>
  !!w &&
  typeof w.w === 'string' &&
  w.w.trim() !== '' &&
  Number.isFinite(w.start) &&
  Number.isFinite(w.end);

/**
 * The aligner writes bare words ("escape hatch", "seat belt", no commas). Puts the script's own spelling, hyphens and
 * punctuation back on the timed words, so captions read as sentences. Returns the words untouched if letters differ.
 */
export const realignWords = (text: string, words: TimingWord[]): TimingWord[] => {
  const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const toks = text.split(/\s+/).filter((x) => letters(x) !== '');
  if (letters(text) !== letters(words.map((w) => w.w).join(''))) return words;
  const out: TimingWord[] = [];
  let k = 0;
  let used = 0; // letters of words[k] already spoken for
  for (const tok of toks) {
    let need = letters(tok).length;
    const start = words[k].start;
    let end = words[k].end;
    while (need > 0 && k < words.length) {
      const have = letters(words[k].w).length - used;
      end = words[k].end;
      if (have <= need) { need -= have; k++; used = 0; } else { used += need; need = 0; }
    }
    out.push({w: tok, start, end});
  }
  return out;
};

/** timing.json -> Caption[] (leading space on each word, page break at line ends). */
export const timingToCaptions = (timing: TimingData): CaptionLike[] => {
  const out: CaptionLike[] = [];
  for (const line of timing?.lines ?? []) {
    const words = (line?.words ?? []).filter(validWord);
    words.forEach((w, k) => {
      const startMs = Math.round(w.start * 1000);
      const endMs = Math.max(startMs, Math.round(w.end * 1000));
      out.push({
        text: ' ' + w.w.trim(),
        startMs,
        endMs,
        timestampMs: Math.round((startMs + endMs) / 2),
        confidence: null,
        ...(k === words.length - 1 ? {pageBreakAfter: true} : {}),
      });
    });
  }
  return out;
};

const endsClause = (text: string): boolean => /[,.;:!?\u2026]["')\]]?$/.test(text.trim());

/** Split n words into the fewest chunks of at most `max`, as evenly as possible. */
export const evenChunks = (n: number, max: number): number[] => {
  if (n <= 0) return [];
  const m = Math.max(1, Math.floor(max));
  const pages = Math.ceil(n / m);
  const base = Math.floor(n / pages);
  const extra = n % pages;
  return Array.from({length: pages}, (_, i) => base + (i < extra ? 1 : 0));
};

/**
 * Pages of at most `maxWords` words for ONE narration line: breaks at
 * punctuation where it can and never leaves a lone word behind when it could
 * be shared out.
 */
export const paginateLine = (line: CaptionLike[], lineNo = 0, maxWords = 5): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  if (line.length === 0) return pages;
  // 1. clauses
  const clauses: CaptionLike[][] = [];
  let cur: CaptionLike[] = [];
  for (const c of line) {
    cur.push(c);
    if (endsClause(c.text)) {
      clauses.push(cur);
      cur = [];
    }
  }
  if (cur.length) clauses.push(cur);
  // 2. merge short clauses into a neighbour when the result still fits
  const merged: CaptionLike[][] = [];
  for (const cl of clauses) {
    const last = merged[merged.length - 1];
    if (last && (cl.length <= 2 || last.length <= 2) && last.length + cl.length <= maxWords) {
      last.push(...cl);
    } else {
      merged.push([...cl]);
    }
  }
  // 3. chunk
  for (const cl of merged) {
    let at = 0;
    for (const size of evenChunks(cl.length, maxWords)) {
      const words = cl.slice(at, at + size);
      at += size;
      pages.push({
        line: lineNo,
        startMs: words[0].startMs,
        endMs: words[words.length - 1].endMs,
        words: words.map((w) => ({text: w.text.trim(), startMs: w.startMs, endMs: w.endMs})),
      });
    }
  }
  return pages;
};

/**
 * Pages for a whole video. A page never crosses a narration line, so captions
 * cut with the scene. Lines in `skipLines` (e.g. the end card) get none.
 */
export const paginateTiming = (
  timing: TimingData,
  maxWords = 5,
  skipLines: ReadonlySet<number> = new Set(),
): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  (timing?.lines ?? []).forEach((line, i) => {
    if (skipLines.has(i)) return;
    const caps = timingToCaptions({duration: 0, lines: [line]});
    pages.push(...paginateLine(caps, i, maxWords));
  });
  return pages.sort((a, b) => a.startMs - b.startMs);
};

/** The page on screen at `ms`: held until the next page starts, at most `holdMs` after its last word. */
export const pageAt = (pages: CaptionPage[], ms: number, holdMs = 450): CaptionPage | null => {
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const next = pages[i + 1];
    const until = Math.min(next ? next.startMs : Infinity, p.endMs + holdMs);
    if (ms >= p.startMs && ms < until) return p;
  }
  return null;
};

/** Index of the word being spoken (held until the next word starts). */
export const activeWordIndex = (page: CaptionPage, ms: number): number => {
  let idx = 0;
  for (let i = 0; i < page.words.length; i++) {
    if (ms >= page.words[i].startMs) idx = i;
  }
  return idx;
};

/** Width that splits an over-long page into two even rows, so no word is left alone on the second one. */
export const evenWidth = (widths: number[], max: number): number => {
  const total = widths.reduce((a, b) => a + b, 0);
  if (total <= max) return max;
  let best = max;
  for (let i = 1, left = 0; i < widths.length; i++) {
    left += widths[i - 1];
    const w = Math.max(left, total - left);
    if (w <= max && w < best) best = w;
  }
  return best;
};
