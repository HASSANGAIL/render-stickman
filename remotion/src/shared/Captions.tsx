import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {CaptionPage} from './captions.ts';
import {activeWordIndex, evenWidth, pageAt} from './captions.ts';
import {CAPTION_CY, COLORS, FONT_SANS, SAFE, W} from './theme.ts';

const SIZE = 50;
const LINE = 68;

/**
 * Word-level captions: white Inter, 1–2 lines, with a yellow chip on the word
 * being spoken. The map is pale, so the words sit on a black bar to stay readable.
 */
export const Captions: React.FC<{pages: CaptionPage[]}> = ({pages}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ms = (frame / fps) * 1000 + 0.5;
  const page = pageAt(pages, ms);
  if (!page) return null;
  const active = activeWordIndex(page, ms);
  // Inter 650 at 50 px: ~0.58 em a letter, plus each word's own padding
  const widths = page.words.map((w) => w.text.length * SIZE * 0.55 + 20);
  const row = evenWidth(widths, SAFE.x1 - SAFE.x0 - 28);
  let left = widths.reduce((a, b) => a + b, 0) > SAFE.x1 - SAFE.x0 - 28 ? row : Infinity;
  const brk = widths.findIndex((w) => (left -= w) < -0.5); // first word of the second row, -1 = one row
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: W,
        top: CAPTION_CY - 42,
        height: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
      }}
    >
      <div
        style={{
          maxWidth: SAFE.x1 - SAFE.x0,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          backgroundColor: 'rgba(11,11,11,0.9)',
          padding: '8px 14px',
          boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
          fontFamily: FONT_SANS,
          fontWeight: 650,
          fontSize: SIZE,
          lineHeight: `${LINE}px`,
          maxHeight: LINE * 2,
          overflow: 'hidden',
        }}
      >
        {page.words.map((w, i) => (
          <React.Fragment key={i}>
          {i === brk ? <span style={{width: '100%', height: 0}} /> : null}
          <span
            style={{
              padding: '0 9px',
              margin: '4px 1px',
              lineHeight: `${LINE - 8}px`,
              whiteSpace: 'nowrap',
              color: i === active ? COLORS.black : COLORS.white,
              backgroundColor: i === active ? COLORS.yellow : 'transparent',
              textShadow: i === active ? 'none' : '0 2px 6px rgba(0,0,0,0.45)',
            }}
          >
            {w.text}
          </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
