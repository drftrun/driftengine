/**
 * Who paints letters for a `GlyphAtlas`: the page with the fonts it has, or the engine's own pixel font where there is none.
 *
 * Neither brings a file. The page's fonts are whatever the player's system and the game's own stylesheet have, in every
 * script they cover, and the pixel font is bitmasks in the engine's source.
 */
import { GLYPH_WIDTH, glyphRows } from '@driftengine/core';
import type { GlyphFace, GlyphPainter, PaintedGlyph } from './glyphAtlas.ts';

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function contextOf(side: number): Context2D | null {
  const options = { willReadFrequently: true } as const;
  // platform: browser default — a page paints letters with its own fonts, and no page is the pixel font's case
  if (typeof document !== 'undefined') {
    // platform: browser default — as above
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [side, side];
    /* A host without a page may have a canvas that draws with the device and has no 2D. */
    return (canvas.getContext?.('2d', options) as CanvasRenderingContext2D | null) ?? null;
  }
  if (typeof OffscreenCanvas === 'undefined') return null;
  return new OffscreenCanvas(side, side).getContext(
    '2d',
    options,
  ) as OffscreenCanvasRenderingContext2D | null;
}

const fontOf = (face: GlyphFace, size: number): string => `${face.weight} ${size}px ${face.family}`;
/** Measured this large and divided, so that a browser that rounds a width rounds it to a thousandth of an em. */
const MEASURED = 100;

/** Paint with the page's fonts. Null where there is nothing that can: no page, or one whose canvas has no 2D. */
export function createPagePainter(): GlyphPainter | null {
  let side = 256;
  let context = contextOf(side);
  if (context === null) return null;
  const at = (face: GlyphFace, size: number): Context2D => {
    const now = context as Context2D;
    const font = fontOf(face, size);
    now.font = font;
    now.textBaseline = 'alphabetic';
    now.textAlign = 'left';
    now.fillStyle = '#ffffff';
    return now;
  };
  const wide = (text: string, face: GlyphFace): number =>
    at(face, MEASURED).measureText(text).width / MEASURED;
  return {
    paint(piece: string, face: GlyphFace, size: number, margin: number): PaintedGlyph {
      let now = at(face, size);
      const said = now.measureText(piece);
      const left = Math.ceil(Math.max(0, said.actualBoundingBoxLeft)) + margin;
      const up = Math.ceil(Math.max(0, said.actualBoundingBoxAscent)) + margin;
      const width = left + Math.ceil(Math.max(0, said.actualBoundingBoxRight)) + margin;
      const height = up + Math.ceil(Math.max(0, said.actualBoundingBoxDescent)) + margin;
      if (Math.max(width, height) > side) {
        side = Math.max(width, height);
        context = contextOf(side) ?? context;
        now = at(face, size);
      }
      now.clearRect(0, 0, width, height);
      now.fillText(piece, left, up);
      const { data } = now.getImageData(0, 0, width, height);
      const coverage = new Uint8Array(width * height);
      let colored = false;
      for (let i = 0; i < coverage.length; i += 1) {
        const alpha = data[i * 4 + 3] as number;
        coverage[i] = alpha;
        /* Painted in white: a texel well covered that is any other colour belongs to a letter with colours of its own. */
        if (
          alpha > 128 &&
          Math.min(data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0) < 230
        )
          colored = true;
      }
      return {
        width,
        height,
        left: -left,
        top: -up,
        advance: said.width,
        coverage,
        color: colored ? new Uint8Array(data.buffer.slice(0)) : null,
      };
    },
    kern: (left, right, face) => wide(left + right, face) - wide(left, face) - wide(right, face),
    line(face) {
      const said = at(face, MEASURED).measureText('Hg');
      /* A browser from before 2023 says nothing of a font's own line, and then it is an ordinary one's. */
      const ascent = said.fontBoundingBoxAscent ?? MEASURED * 0.93;
      const descent = said.fontBoundingBoxDescent ?? MEASURED * 0.24;
      return { ascent: ascent / MEASURED, descent: descent / MEASURED };
    },
  };
}

/** Cells of the pixel font to an em: its capitals are then as high as an ordinary font's. */
const CELLS = 10;

/** Paint with the engine's 5 by 7 pixel font, in capitals, whatever face is asked for. */
export function createPixelPainter(): GlyphPainter {
  return {
    paint(piece, face, size, margin) {
      const cell = Math.max(1, Math.round(size / CELLS));
      const advance = (GLYPH_WIDTH + 1) * cell;
      const letters = [...piece];
      const rows = letters.map((one) => (one.trim() === '' ? null : glyphRows(one)));
      const tall = 7;
      const width = letters.length * advance + margin * 2;
      const height = tall * cell + margin * 2;
      const coverage = new Uint8Array(width * height);
      rows.forEach((one, i) =>
        one?.forEach((bits, row) => {
          for (let x = 0; x < GLYPH_WIDTH; x += 1) {
            if ((bits & (1 << (GLYPH_WIDTH - 1 - x))) === 0) continue;
            const from = margin + i * advance + x * cell;
            for (let y = 0; y < cell; y += 1) {
              const start = (margin + row * cell + y) * width + from;
              coverage.fill(255, start, start + cell);
            }
          }
        }),
      );
      return {
        width,
        height,
        left: -margin,
        top: -tall * cell - margin,
        advance: letters.length * advance,
        coverage,
        color: null,
      };
    },
    line: () => ({ ascent: 0.9, descent: 0.25 }),
  };
}
