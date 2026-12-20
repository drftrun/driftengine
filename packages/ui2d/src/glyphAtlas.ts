/**
 * Letters, made into distance fields as they are asked for, on one page that every size reads.
 *
 * **Made while it runs and not baked**, so an interface in any alphabet needs no file: a piece of text is painted once by
 * a `GlyphPainter`, which on a page is the browser and its own fonts, and kept here as distances. A page of Latin is made
 * in a few milliseconds and a page of Chinese is made of the characters it has. What it gives up is a first frame with new
 * words in it that costs their painting, about a tenth of a millisecond a letter.
 *
 * **Two rasters of a letter and not one**: `SMALL` is enough for anything up to a few dozen pixels high, and a title drawn
 * from it has round corners, so above `LARGE_FROM` a letter is painted again larger. A letter with colours of its own, an
 * emoji, has no one edge to measure, and is kept as the picture it is on a second page.
 *
 * **A full page grows, and past its largest size it is begun again** with what is asked for next. Then `generation` goes
 * up, and whoever kept a letter from before has to ask for it again. A page at its largest holds over a thousand
 * characters, so this is for a game that shows more Chinese than that and not for one screen of it.
 */
import { distanceField } from './distanceField.ts';

/** How many texels either side of a letter's edge its distance is kept for: what a shadow or an outline can reach. */
export const GLYPH_REACH = 8;
const SMALL = 48;
const LARGE = 128;
/** Device pixels an em from which the larger raster is worth its room. */
const LARGE_FROM = 72;

/** A kind of letter: a CSS font family, or whatever name the painter knows, and how heavy. */
export interface GlyphFace {
  readonly family: string;
  readonly weight: number;
}

/** A piece of text as a painter made it: how much of each texel it covers, and where that stands from the pen. */
export interface PaintedGlyph {
  readonly width: number;
  readonly height: number;
  /** From the pen on the baseline to the raster's corner, in texels, y down. */
  readonly left: number;
  readonly top: number;
  readonly advance: number;
  /** A byte a texel, with `margin` empty texels on every side. */
  readonly coverage: Uint8Array;
  /** Four bytes a texel, straight, where the piece has colours of its own. */
  readonly color: Uint8Array | null;
}

/**
 * Whoever can paint letters. The seam between text and the platform: a page paints with its fonts (`createPagePainter`),
 * and where there is no page the pixel font does (`createPixelPainter`).
 */
export interface GlyphPainter {
  /** A piece of text: a letter, or a whole word of a script whose letters join. `size` is texels an em. */
  paint(piece: string, face: GlyphFace, size: number, margin: number): PaintedGlyph;
  /** How much nearer two letters stand than their widths say, in ems. Absent where a font has none to say. */
  kern?(left: string, right: string, face: GlyphFace): number;
  /** How far a line reaches over and under its baseline, in ems. */
  line(face: GlyphFace): { readonly ascent: number; readonly descent: number };
}

/** A letter on the page. Sizes are in ems from the pen on the baseline, y down; its place on the page is in texels. */
export interface AtlasGlyph {
  readonly advance: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  /** On the page of pictures, with colours of its own. */
  readonly colored: boolean;
  /** A space: it advances, and there is nothing to draw. */
  readonly empty: boolean;
}

/** One texture's worth of texels, what of it was written since it was last sent, and the room that is left on it. */
export class GlyphPage {
  side: number;
  texels: Uint8Array;
  /** What was written since `sent()`. Empty where `x1` is 0. */
  x0 = 0;
  y0 = 0;
  x1 = 0;
  y1 = 0;
  private readonly shelves: { y: number; readonly height: number; x: number }[] = [];
  private low = 0;

  constructor(
    side: number,
    private readonly most: number,
    readonly bytes: 1 | 4,
  ) {
    this.side = side;
    this.texels = new Uint8Array(side * side * bytes);
  }

  /** Room for a raster, or null where the page is as large as it gets and full. */
  room(width: number, height: number): readonly [number, number] | null {
    for (;;) {
      const found = this.shelf(width, height);
      if (found !== null) return found;
      if (this.side * 2 > this.most) return null;
      this.grow();
    }
  }

  private shelf(width: number, height: number): readonly [number, number] | null {
    if (width > this.side) return null;
    let best: (typeof this.shelves)[number] | undefined;
    for (const one of this.shelves) {
      if (one.height < height || one.x + width > this.side) continue;
      if (best === undefined || one.height < best.height) best = one;
    }
    /* A low letter on a tall shelf wastes the room over it, so it starts a shelf of its own while there is room for one. */
    const fits = best !== undefined && best.height <= height * 1.25 + 4;
    if (!fits && this.low + height <= this.side) {
      best = { y: this.low, height, x: 0 };
      this.shelves.push(best);
      this.low += height;
    }
    if (best === undefined) return null;
    const at = [best.x, best.y] as const;
    best.x += width;
    return at;
  }

  private grow(): void {
    const { side: was, texels: from, bytes } = this;
    this.side = was * 2;
    this.texels = new Uint8Array(this.side * this.side * bytes);
    for (let y = 0; y < was; y += 1)
      this.texels.set(from.subarray(y * was * bytes, (y + 1) * was * bytes), y * this.side * bytes);
    this.touch(0, 0, this.side, this.side);
  }

  write(x: number, y: number, width: number, height: number, from: Uint8Array): void {
    const { bytes, side } = this;
    for (let row = 0; row < height; row += 1)
      this.texels.set(
        from.subarray(row * width * bytes, (row + 1) * width * bytes),
        ((y + row) * side + x) * bytes,
      );
    this.touch(x, y, x + width, y + height);
  }

  private touch(x0: number, y0: number, x1: number, y1: number): void {
    const fresh = this.x1 === 0;
    this.x0 = fresh ? x0 : Math.min(this.x0, x0);
    this.y0 = fresh ? y0 : Math.min(this.y0, y0);
    this.x1 = Math.max(this.x1, x1);
    this.y1 = Math.max(this.y1, y1);
  }

  /** What was written is on the device now. */
  sent(): void {
    this.x0 = this.y0 = this.x1 = this.y1 = 0;
  }

  clear(): void {
    this.shelves.length = 0;
    this.low = 0;
    this.texels.fill(0);
    this.touch(0, 0, this.side, this.side);
  }
}

interface Face {
  readonly face: GlyphFace;
  readonly small: Map<string, AtlasGlyph>;
  readonly large: Map<string, AtlasGlyph>;
  readonly kerned: Map<string, number>;
  readonly line: { readonly ascent: number; readonly descent: number };
}

/** A colour of a display as the light it is, and back: what a coloured letter is multiplied through in. */
const light = (byte: number): number => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const shown = (c: number): number =>
  Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));

/** Letters as distance fields, each made the first time it is asked for and packed on pages that are sent as they change. */
export class GlyphAtlas {
  /** Distances: a byte a texel. */
  readonly distances: GlyphPage;
  /** Letters with colours of their own: four bytes a texel, the colour multiplied by what it covers. */
  readonly colors: GlyphPage;
  /** Goes up when the page was begun again, and every letter from before is gone from it. */
  generation = 0;
  private readonly faces = new Map<string, Face>();
  private field = new Uint8Array(0);

  constructor(
    private readonly painter: GlyphPainter,
    options: { readonly side?: number; readonly most?: number } = {},
  ) {
    const most = options.most ?? 2048;
    this.distances = new GlyphPage(options.side ?? 512, most, 1);
    this.colors = new GlyphPage(Math.min(256, options.side ?? 256), most, 4);
  }

  private faceOf(face: GlyphFace): Face {
    const key = `${face.weight} ${face.family}`;
    let known = this.faces.get(key);
    if (known === undefined) {
      known = {
        face,
        small: new Map(),
        large: new Map(),
        kerned: new Map(),
        line: this.painter.line(face),
      };
      this.faces.set(key, known);
    }
    return known;
  }

  line(face: GlyphFace): { readonly ascent: number; readonly descent: number } {
    return this.faceOf(face).line;
  }

  kern(left: string, right: string, face: GlyphFace): number {
    if (this.painter.kern === undefined) return 0;
    const { kerned } = this.faceOf(face);
    const key = `${left}\u0000${right}`;
    let known = kerned.get(key);
    if (known === undefined) kerned.set(key, (known = this.painter.kern(left, right, face)));
    return known;
  }

  /** A piece of text as it is on the page, put there where it is not. `pixels` is how large it is drawn, an em. */
  glyph(piece: string, face: GlyphFace, pixels: number): AtlasGlyph {
    const held = this.faceOf(face);
    const large = pixels > LARGE_FROM;
    const known = (large ? held.large : held.small).get(piece);
    if (known !== undefined) return known;
    const size = large ? LARGE : SMALL;
    const made = this.put(this.painter.paint(piece, face, size, GLYPH_REACH), size);
    (large ? held.large : held.small).set(piece, made);
    return made;
  }

  private put(painted: PaintedGlyph, size: number): AtlasGlyph {
    const { width, height, left, top, coverage, color } = painted;
    const empty = !coverage.some((one) => one > 0);
    const about = {
      advance: painted.advance / size,
      left: left / size,
      top: top / size,
      right: (left + width) / size,
      bottom: (top + height) / size,
      colored: color !== null,
      empty,
    };
    if (empty) return { ...about, x0: 0, y0: 0, x1: 0, y1: 0 };
    const page = color === null ? this.distances : this.colors;
    let at = page.room(width, height);
    if (at === null) {
      this.begin();
      at = page.room(width, height);
      /* Wider than the largest page: a word of hundreds of joined letters. It keeps its room on the line. */
      if (at === null) return { ...about, empty: true, x0: 0, y0: 0, x1: 0, y1: 0 };
    }
    if (color === null) {
      if (this.field.length < width * height) this.field = new Uint8Array(width * height);
      distanceField(coverage, width, height, GLYPH_REACH, this.field);
      page.write(at[0], at[1], width, height, this.field);
    } else page.write(at[0], at[1], width, height, multiplied(color));
    return { ...about, x0: at[0], y0: at[1], x1: at[0] + width, y1: at[1] + height };
  }

  /** Begin again with empty pages. What is still shown is asked for again and comes back. */
  private begin(): void {
    this.distances.clear();
    this.colors.clear();
    for (const one of this.faces.values()) {
      one.small.clear();
      one.large.clear();
    }
    this.generation += 1;
  }
}

/** Colours times what they cover, in light: what can be read between two texels without a dark edge. */
function multiplied(color: Uint8Array): Uint8Array {
  const out = new Uint8Array(color.length);
  for (let i = 0; i < color.length; i += 4) {
    const alpha = (color[i + 3] as number) / 255;
    for (let k = 0; k < 3; k += 1) out[i + k] = shown(light(color[i + k] as number) * alpha);
    out[i + 3] = color[i + 3] as number;
  }
  return out;
}
