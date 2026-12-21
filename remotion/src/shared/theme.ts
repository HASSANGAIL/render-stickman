export const COLORS = {
  land: '#e9e2cf',
  sea: '#cfd8d6',
  border: '#8a8170',
  coast: '#a79f8c',
  yellow: '#FAEE00',
  red: '#d0342c',
  grey: '#b7b09d',
  black: '#0b0b0b',
  white: '#ffffff',
  space: '#f1ecdf',
} as const;

export const W = 1080;
export const H = 1920;

/** Platform-safe zone for text and key map detail. */
export const SAFE = {x0: 90, x1: 990, y0: 220, y1: 1450} as const;

/** The plate's geographic frame is fitted into this box at zoom 1. */
export const FIT_BOX = {x0: 150, y0: 520, x1: 930, y1: 1110} as const;

/** Screen point the camera focus is held at. */
export const ANCHOR = {x: 540, y: 815} as const;

/** Pin labels stay inside this box (below the headline, above the counter). */
export const LABEL_ZONE = {x0: 90, y0: 470, x1: 990, y1: 1290} as const;

export const HEADLINE = {top: 260, maxWidth: 900, padX: 30, padY: 20} as const;
export const COUNTER_CY = 1195;
export const CAPTION_CY = 1380;

export const FONT_SANS = 'VoxInter';
export const FONT_MONO = 'VoxMono';

export const SFX_FILES = [
  'sub_hit',
  'pop',
  'tick',
  'whoosh',
  'paper_slide',
  'stamp',
  'riser',
  'map_ping',
  'card_drop',
  'paper_rustle',
] as const;

/** Names used in the script tables that map onto the shipped files. */
export const SFX_ALIASES: Record<string, string> = {
  hit: 'sub_hit',
  paper: 'paper_slide',
  swell: 'riser',
  ping: 'map_ping',
  card: 'card_drop',
};

export const resolveSfx = (name: string | null | undefined): string | null => {
  if (!name) return null;
  const key = SFX_ALIASES[name] ?? name;
  return (SFX_FILES as readonly string[]).includes(key) ? key : null;
};
