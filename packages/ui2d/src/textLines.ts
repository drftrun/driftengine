/**
 * A string as letters in places: cut into the pieces that are painted whole, broken into lines, and put in the order it is
 * read in.
 *
 * **A piece is what a person calls a letter, and for a script that joins its letters it is the word**, so that the
 * platform's own text stack shapes it: an Arabic word cut into letters is four unconnected forms. Between pieces, words
 * that run from right to left are put in that order beside words that do not, by the two levels that a line of an
 * interface has: digits and Latin inside Hebrew, and Hebrew inside Latin. What it gives up is the rest of Unicode's
 * bidirectional algorithm, explicit embeddings above all, which a label does not hold.
 *
 * Filled again only when its words, its size or its width change. Asking with the same is a comparison and nothing made.
 */
import type { AtlasGlyph, GlyphAtlas, GlyphFace } from './glyphAtlas.ts';

/** Scripts whose letters join: a word of them is painted whole. */
const JOINED =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Mandaic}\p{Script=Adlam}]/u;
const RIGHT_TO_LEFT =
  /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Thaana}\p{Script=Mandaic}\p{Script=Adlam}]/u;
const LEFT_TO_RIGHT = /[\p{L}\p{N}]/u;
/** Scripts written without spaces: a line can end after any of their characters. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}　-〿！-～]/u;
/** What does not begin a line: a comma or a closing bracket stays with what it closes. */
const CLINGS = /^[,.:;!?)\]}%]/u;
/**
 * Marks of Chinese and Japanese, which belong to no script: alone, a browser takes one from whichever font has it first,
 * which is seldom the one its neighbours came from. So each is painted with the character it closes or opens, where that
 * font is the one that is asked, and neither begins a line nor ends one by itself.
 */
const CLOSES = /^[、。，．：；！？）」』】〕〉》ー々…・]$/u;
const OPENS = /^[（「『【〔〈《]$/u;
const IDEOGRAPHIC = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const MIRRORED: Readonly<Record<string, string>> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
  '«': '»',
  '»': '«',
};

let segmenter: { segment(text: string): Iterable<{ readonly segment: string }> } | null = null;

/** The pieces of a text, a space and a new line each one of its own. */
export function piecesOf(text: string): string[] {
  const out: string[] = [];
  if (isPlain(text)) {
    for (let i = 0; i < text.length; i += 1) out.push(text[i] as string);
    return out;
  }
  const letters: string[] = [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const { segment } of segmenter.segment(text)) letters.push(segment);
  } else letters.push(...text);
  for (const one of letters) {
    const before = out.at(-1) ?? '';
    const goesOn =
      (JOINED.test(one) && JOINED.test(before)) ||
      (CLOSES.test(one) && IDEOGRAPHIC.test(before)) ||
      (IDEOGRAPHIC.test(one) && OPENS.test(before));
    if (goesOn) out[out.length - 1] = before + one;
    else out.push(one === '\r\n' ? '\n' : one);
  }
  return out;
}

/** Nothing in it is more than one unit long or joins another: ASCII and Latin letters, which is nearly every label. */
function isPlain(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) > 0x2ff) return false;
  return true;
}

/** How a text is set: its face, its size, and how wide it may be before it goes on on the next line. */
export interface TextLinesStyle {
  readonly face: GlyphFace;
  /** In the units the interface is laid out in. */
  readonly size: number;
  /** Where a line is broken, or 0 for one that is broken only where the text says. */
  readonly wrap: number;
  /** Device pixels to one of those units, which chooses the raster. */
  readonly density: number;
}

/** A text broken into lines and laid out, kept until its words or its style are others: setting the same again costs nothing. */
export class TextLines {
  /** The letters there is something to draw for, and where the pen is for each: from the start of its line, and which line. */
  readonly glyphs: AtlasGlyph[] = [];
  readonly pens: number[] = [];
  readonly rows: number[] = [];
  /** How wide each line is. */
  readonly widths: number[] = [];
  count = 0;
  lines = 0;
  /** Of the widest line. */
  width = 0;
  /** How far a line reaches over and under its baseline, for putting it in a row of its height. */
  ascent = 0;
  descent = 0;
  /** It is read from right to left, so its lines begin at the right. */
  rightToLeft = false;

  private text = '\u0000';
  private family = '';
  private weight = 0;
  private size = 0;
  private wrap = 0;
  private large = false;
  private generation = -1;

  /** Lay a text out. Answers whether anything is different. */
  set(atlas: GlyphAtlas, text: string, style: TextLinesStyle): boolean {
    const { face, size, wrap } = style;
    const pixels = size * style.density;
    const large = pixels > 72;
    if (
      text === this.text &&
      size === this.size &&
      wrap === this.wrap &&
      large === this.large &&
      face.family === this.family &&
      face.weight === this.weight &&
      atlas.generation === this.generation
    )
      return false;
    [this.text, this.size, this.wrap, this.large] = [text, size, wrap, large];
    [this.family, this.weight] = [face.family, face.weight];
    this.lay(atlas, piecesOf(text), face, size, wrap, pixels);
    this.generation = atlas.generation;
    return true;
  }

  private lay(
    atlas: GlyphAtlas,
    pieces: readonly string[],
    face: GlyphFace,
    size: number,
    wrap: number,
    pixels: number,
  ): void {
    const { ascent, descent } = atlas.line(face);
    [this.ascent, this.descent] = [ascent * size, descent * size];
    this.count = this.lines = this.width = 0;
    const first = pieces.find((one) => RIGHT_TO_LEFT.test(one) || LEFT_TO_RIGHT.test(one));
    this.rightToLeft = first !== undefined && RIGHT_TO_LEFT.test(first);
    const both = pieces.some((one) => RIGHT_TO_LEFT.test(one));
    const glyphs = pieces.map((one) => (one === '\n' ? null : atlas.glyph(one, face, pixels)));
    /* How far the pen goes for each piece, with what its neighbour takes off it. */
    const steps = pieces.map((one, i) => {
      const glyph = glyphs[i];
      if (glyph === null || glyph === undefined) return 0;
      const next = pieces[i + 1];
      const near =
        next !== undefined && one !== ' ' && next !== ' ' && next !== '\n' && isPlain(one + next)
          ? atlas.kern(one, next, face)
          : 0;
      return (glyph.advance + near) * size;
    });
    let from = 0;
    while (from <= pieces.length) {
      let to = from;
      let pen = 0;
      /* The last place the line can end: where it ends, and where the next one begins. */
      let [end, next] = [-1, -1];
      let broken = false;
      for (; to < pieces.length && pieces[to] !== '\n'; to += 1) {
        const one = pieces[to] as string;
        if (one === ' ') [end, next] = [to, to + 1];
        else if (
          to > from &&
          !CLINGS.test(one) &&
          (UNSPACED.test(one) || UNSPACED.test(pieces[to - 1] as string) || pieces[to - 1] === '-')
        )
          [end, next] = [to, to];
        pen += steps[to] as number;
        if (wrap <= 0 || one === ' ' || pen <= wrap + 0.01 || to === from) continue;
        /* A word wider than the line by itself is cut where the line ends. */
        if (end <= from) [end, next] = [to, to];
        broken = true;
        break;
      }
      const [last, begins] = broken ? [end, next] : [to, to + 1];
      this.put(pieces, glyphs, steps, from, trimmed(pieces, from, last), both, atlas, face, pixels);
      from = begins;
      if (!broken && to >= pieces.length) break;
    }
  }

  private put(
    pieces: readonly string[],
    glyphs: readonly (AtlasGlyph | null)[],
    steps: readonly number[],
    from: number,
    to: number,
    both: boolean,
    atlas: GlyphAtlas,
    face: GlyphFace,
    pixels: number,
  ): void {
    const order = both ? reading(pieces, from, to, this.rightToLeft) : null;
    let pen = 0;
    for (let i = from; i < to; i += 1) {
      const place = order === null ? i : (order[i - from] as number);
      const at = place < 0 ? -place - 1 : place;
      let glyph = glyphs[at];
      const swapped = place < 0 ? MIRRORED[pieces[at] as string] : undefined;
      if (swapped !== undefined) glyph = atlas.glyph(swapped, face, pixels);
      if (glyph !== null && glyph !== undefined && !glyph.empty) {
        this.glyphs[this.count] = glyph;
        this.pens[this.count] = pen;
        this.rows[this.count] = this.lines;
        this.count += 1;
      }
      pen += steps[at] as number;
    }
    this.widths[this.lines] = pen;
    this.width = Math.max(this.width, pen);
    this.lines += 1;
  }
}

/** Where a line ends without the spaces it was broken at. */
function trimmed(pieces: readonly string[], from: number, to: number): number {
  let end = to;
  while (end > from && pieces[end - 1] === ' ') end -= 1;
  return end;
}

/**
 * The order the pieces of a line stand in, from the left. One that is in a run read from the right is said as `-i - 1`, for
 * whoever has to turn a bracket round.
 */
function reading(
  pieces: readonly string[],
  from: number,
  to: number,
  rightToLeft: boolean,
): number[] {
  const base = rightToLeft ? 1 : 0;
  const levels: (number | null)[] = [];
  for (let i = from; i < to; i += 1) {
    const one = pieces[i] as string;
    levels.push(
      RIGHT_TO_LEFT.test(one) ? 1 : LEFT_TO_RIGHT.test(one) ? (base === 1 ? 2 : 0) : null,
    );
  }
  /* A space or a comma between two words of one direction goes their way, and between two directions the line's. */
  for (let i = 0; i < levels.length; i += 1) {
    if (levels[i] !== null) continue;
    let end = i;
    while (end < levels.length && levels[end] === null) end += 1;
    const [before, after] = [i === 0 ? base : levels[i - 1], levels[end] ?? base];
    levels.fill(before === after ? (before as number) : base, i, end);
    i = end - 1;
  }
  const order = levels.map((level, i) => (level === 1 ? -(from + i) - 1 : from + i));
  for (let level = 2; level >= 1; level -= 1)
    for (let i = 0; i < order.length; i += 1) {
      if ((levels[i] as number) < level) continue;
      let end = i;
      while (end < order.length && (levels[end] as number) >= level) end += 1;
      const run = order.slice(i, end).reverse();
      run.forEach((one, k) => (order[i + k] = one));
      i = end - 1;
    }
  return order;
}
