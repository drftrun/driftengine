import { describe, expect, it } from 'vitest';
import { GlyphAtlas, GLYPH_REACH } from './glyphAtlas.ts';
import type { GlyphFace, GlyphPainter } from './glyphAtlas.ts';
import { createPixelPainter } from './glyphPainters.ts';
import { TextLines, piecesOf } from './textLines.ts';

const FACE: GlyphFace = { family: 'test', weight: 400 };

/** Every piece is as wide as it has letters, an em each, and says what it was asked to paint. */
function counting(): GlyphPainter & { readonly painted: string[] } {
  const painted: string[] = [];
  return {
    painted,
    paint(piece, _face, size, margin) {
      painted.push(piece);
      const width = size * piece.length + margin * 2;
      const height = size + margin * 2;
      const coverage = new Uint8Array(width * height);
      if (piece !== ' ')
        for (let y = margin; y < margin + size; y += 1)
          coverage.fill(255, y * width + margin, (y + 1) * width - margin);
      const advance = size * piece.length;
      return { width, height, left: -margin, top: -size - margin, advance, coverage, color: null };
    },
    line: () => ({ ascent: 1, descent: 0 }),
  };
}

const laid = (text: string, wrap = 0) => {
  const atlas = new GlyphAtlas(counting(), { side: 2048 });
  const lines = new TextLines();
  lines.set(atlas, text, { face: FACE, size: 10, wrap, density: 1 });
  return lines;
};

describe('piecesOf', () => {
  it('KEEPS AN ARABIC WORD WHOLE, a letter with its accent together, and cuts Latin by its letters', () => {
    expect(piecesOf('ab c')).toEqual(['a', 'b', ' ', 'c']);
    expect(piecesOf('باب 3')).toEqual(['باب', ' ', '3']);
    expect(piecesOf('e\u0301x')).toEqual(['e\u0301', 'x']);
    expect(piecesOf('👩‍🚀!')).toEqual(['👩‍🚀', '!']);
  });

  it('paints a Japanese comma with the character before it, whose font it is taken from', () => {
    expect(piecesOf('汲む、「火」。')).toEqual(['汲', 'む、', '「火」。']);
  });
});

describe('TextLines', () => {
  it('breaks a line at a space and leaves the space behind', () => {
    const lines = laid('aa bbb cc', 60);
    expect(lines.widths.slice(0, lines.lines)).toEqual([60, 20]);
    expect(lines.width).toBe(60);
  });

  it('cuts a word that is wider than the line, and never for ever', () => {
    expect(laid('aaaaa', 20).lines).toBe(3);
    expect(laid('aaa', 1).lines).toBe(3);
  });

  it('breaks between characters of a script with no spaces, and not before its comma', () => {
    const lines = laid('水水水、水', 30);
    expect(lines.widths.slice(0, lines.lines)).toEqual([20, 30]);
    expect(laid('水水水水', 30).lines).toBe(2);
  });

  it('has a line for a blank one and for the end of the text', () => {
    expect(laid('a\n\nb').lines).toBe(3);
    expect(laid('').lines).toBe(1);
  });

  it('READS HEBREW FROM THE RIGHT with the number in it the right way round', () => {
    const atlas = new GlyphAtlas(counting(), { side: 2048 });
    const lines = new TextLines();
    lines.set(atlas, 'אב 12', { face: FACE, size: 10, wrap: 0, density: 1 });
    expect(lines.rightToLeft).toBe(true);
    const at = (piece: string): number =>
      lines.pens[lines.glyphs.indexOf(atlas.glyph(piece, FACE, 10))] as number;
    /* From the left: 1, 2, the space, bet, alef. */
    expect([at('1'), at('2'), at('ב'), at('א')]).toEqual([0, 10, 30, 40]);
  });

  it('is laid out again only when something it says is different', () => {
    const painter = counting();
    const atlas = new GlyphAtlas(painter, { side: 2048 });
    const lines = new TextLines();
    const style = { face: FACE, size: 10, wrap: 0, density: 1 };
    expect(lines.set(atlas, 'ab', style)).toBe(true);
    expect(lines.set(atlas, 'ab', style)).toBe(false);
    expect(lines.set(atlas, 'ba', style)).toBe(true);
    expect(painter.painted).toEqual(['a', 'b']);
  });
});

describe('GlyphAtlas', () => {
  it('has the same words laid out again once the page they were on is another', () => {
    const atlas = new GlyphAtlas(counting(), { side: 128, most: 128 });
    const lines = new TextLines();
    const style = { face: FACE, size: 10, wrap: 0, density: 1 };
    lines.set(atlas, 'ab', style);
    for (const one of 'cdef') atlas.glyph(one, FACE, 10);
    expect(lines.set(atlas, 'ab', style)).toBe(true);
    expect(lines.glyphs[0]).toBe(atlas.glyph('a', FACE, 10));
  });

  it('BEGINS AGAIN WHERE IT IS FULL, and says so to whoever kept a letter', () => {
    const atlas = new GlyphAtlas(counting(), { side: 128, most: 128 });
    const cell = 48 + GLYPH_REACH * 2;
    expect(cell * 2).toBe(128);
    for (const one of 'abcd') atlas.glyph(one, FACE, 10);
    expect(atlas.generation).toBe(0);
    const fifth = atlas.glyph('e', FACE, 10);
    expect(atlas.generation).toBe(1);
    expect([fifth.x0, fifth.y0]).toEqual([0, 0]);
  });

  it('grows before that, and what was on it stays where it was', () => {
    const atlas = new GlyphAtlas(counting(), { side: 128, most: 256 });
    const first = atlas.glyph('a', FACE, 10);
    const middle = (first.y0 + 32) * 128 + first.x0 + 32;
    const before = atlas.distances.texels[middle];
    for (const one of 'bcde') atlas.glyph(one, FACE, 10);
    expect(atlas.distances.side).toBe(256);
    expect(atlas.distances.texels[(first.y0 + 32) * 256 + first.x0 + 32]).toBe(before);
    expect(atlas.generation).toBe(0);
  });
});

describe('createPixelPainter', () => {
  it('paints where there is no page, its capitals as high as an ordinary font has them', () => {
    const { coverage, width, top } = createPixelPainter().paint('I', FACE, 50, 2);
    /* The stem of an I is its middle column: cells of 5 texels, two of margin. */
    expect(coverage[(2 + 3 * 5) * width + 2 + 2 * 5]).toBe(255);
    expect(coverage[(2 + 3 * 5) * width + 2]).toBe(0);
    expect(top).toBe(-35 - 2);
  });
});
