/**
 * The CPU side of an interface: boxes with round corners, letters and pictures, packed in the order they are drawn.
 *
 * **One batch for all three, and not a batch of each**, because an interface is layered: a menu over a label has to cover
 * its letters, and letters drawn by another pass after every box would show through it. `SpriteBatch` is the same idea for
 * quads that are only ever a texture, and stays half the size an instance for a game that draws thousands of them.
 *
 * Places are pixels of a plane, y down, and the plane is put on the screen or in the world by `setUiPlane`: three vectors
 * a batch carries along, so a sign on a wall and a menu are packed and drawn the same way.
 *
 * **It grows, where the sprite batch counts what it drops.** A game's layer of sprites is planned for; how many letters a
 * menu comes to is whoever writes it, and a menu with its last line missing is not a better answer than one allocation.
 */
import type { AtlasGlyph } from './glyphAtlas.ts';
import type { TextLines } from './textLines.ts';

/** Floats an instance: eight `vec4`s. See the attributes of `shaders/ui.ts`. */
export const UI_FLOATS = 32;

/** What an instance is. The shader reads these numbers. */
const BOX = 0;
const LETTER = 1;
const COLORED = 2;
const PICTURE = 3;

/** The picture slot of a run in which nothing reads a picture. */
export const NO_PICTURE = -1;
/** The picture slot of the atlas's own page of coloured letters. */
export const COLORED_LETTERS = -2;

/** Everything an interface draws in a frame, in the order it was drawn: made once, emptied and filled again each frame. */
export interface UiBatch {
  instances: Float32Array;
  count: number;
  /** Two entries a run: the picture slot it reads, and how many instances it has. */
  runs: Int32Array;
  runCount: number;
  /** Where a pixel of the plane is: its origin, and a step along x and along y. */
  readonly plane: Float32Array;
  /** What is drawn is cut to this, in pixels of the plane: left, top, right, bottom. */
  readonly clip: Float32Array;
}

const WIDE = 1e9;

/** A batch with room for so many quads to begin with. It grows past that, once, and keeps what it grew to. */
export function createUiBatch(capacity = 512): UiBatch {
  const made: UiBatch = {
    instances: new Float32Array(capacity * UI_FLOATS),
    count: 0,
    runs: new Int32Array(64),
    runCount: 0,
    plane: new Float32Array(9),
    clip: new Float32Array(4),
  };
  resetUiBatch(made);
  return made;
}

/** Begin a frame: nothing in it, on the screen's own plane, and cut by nothing. */
export function resetUiBatch(batch: UiBatch): void {
  batch.count = 0;
  batch.runCount = 0;
  setUiPlane(batch, 0, 0, 0, 1, 0, 0, 0, 1, 0);
  setUiClip(batch, -WIDE, -WIDE, WIDE, WIDE);
}

/** Put what follows on a plane: where its top left corner is, and where one pixel along x and one down y lead from there. */
export function setUiPlane(
  batch: UiBatch,
  ox: number,
  oy: number,
  oz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): void {
  const p = batch.plane;
  p[0] = ox;
  p[1] = oy;
  p[2] = oz;
  p[3] = ax;
  p[4] = ay;
  p[5] = az;
  p[6] = bx;
  p[7] = by;
  p[8] = bz;
}

/** Cut what is drawn after this to a box, in the units it is drawn in. Nothing is cut until one is said. */
export function setUiClip(
  batch: UiBatch,
  left: number,
  top: number,
  right: number,
  bottom: number,
): void {
  const c = batch.clip;
  c[0] = left;
  c[1] = top;
  c[2] = right;
  c[3] = bottom;
}

const CLEAR = [0, 0, 0, 0] as const;

/*
 * Where the instance being packed is: left, top, width, height. Handed to `place` here and not as arguments, because a
 * number with a fraction that crosses a call is an object to a JavaScript engine, and a page of words is a thousand a frame.
 */
const AT = new Float64Array(4);

/** An instance's place and what cuts it, and its run. Answers where its floats begin, or -1 where the clip leaves nothing. */
function place(batch: UiBatch, picture: number): number {
  const { clip, plane: p } = batch;
  const x = AT[0] as number;
  const y = AT[1] as number;
  const w = AT[2] as number;
  const h = AT[3] as number;
  const left = clip[0] as number;
  const top = clip[1] as number;
  const right = clip[2] as number;
  const bottom = clip[3] as number;
  if (x >= right || y >= bottom || x + w <= left || y + h <= top) return -1;
  const at = batch.count * UI_FLOATS;
  if (at + UI_FLOATS > batch.instances.length) {
    const more = new Float32Array(batch.instances.length * 2);
    more.set(batch.instances);
    batch.instances = more;
  }
  const f = batch.instances;
  for (let i = 0; i < 3; i += 1) {
    const a = p[3 + i] as number;
    const b = p[6 + i] as number;
    f[at + i] = (p[i] as number) + a * x + b * y;
    f[at + 4 + i] = a * w;
    f[at + 8 + i] = b * h;
  }
  f[at + 7] = w;
  f[at + 11] = h;
  f[at + 24] = left - x;
  f[at + 25] = top - y;
  f[at + 26] = right - x;
  f[at + 27] = bottom - y;

  /* A run ends where another picture is read. What reads none goes in whichever run is open. */
  const last = (batch.runCount - 1) * 2;
  const open = batch.runCount === 0 ? undefined : batch.runs[last];
  if (open !== undefined && (picture === NO_PICTURE || open === picture || open === NO_PICTURE)) {
    if (open === NO_PICTURE) batch.runs[last] = picture;
    batch.runs[last + 1] = (batch.runs[last + 1] as number) + 1;
  } else {
    if (last + 4 > batch.runs.length) {
      const more = new Int32Array(batch.runs.length * 2);
      more.set(batch.runs);
      batch.runs = more;
    }
    batch.runs[last + 2] = picture;
    batch.runs[last + 3] = 1;
    batch.runCount += 1;
  }
  batch.count += 1;
  return at;
}

/**
 * How much a colour covers: its fourth number, and all of what is under it where it has three, as `srgbColor` answers.
 * Read as it was, the missing one made the quad's coverage not a number, and the whole of it was silently not drawn.
 */
const coverOf = (color: ArrayLike<number>): number => color[3] ?? 1;

function paint(
  f: Float32Array,
  at: number,
  color: ArrayLike<number>,
  opacity: number,
  line: ArrayLike<number>,
): void {
  for (let i = 0; i < 3; i += 1) {
    f[at + 16 + i] = color[i] as number;
    f[at + 20 + i] = line[i] as number;
  }
  f[at + 19] = coverOf(color) * opacity;
  f[at + 23] = coverOf(line) * opacity;
}

/**
 * A box. Colours are linear light with straight coverage, or three numbers for one that covers. `soft` is how many pixels its edge takes to go, half in and half
 * out of it, which is what a shadow under something is; 0 is an edge.
 */
export function drawUiBox(
  batch: UiBatch,
  x: number,
  y: number,
  w: number,
  h: number,
  color: ArrayLike<number>,
  opacity = 1,
  radius = 0,
  line: ArrayLike<number> = CLEAR,
  lineWidth = 0,
  soft = 0,
): void {
  if (w <= 0 || h <= 0 || opacity <= 0) return;
  AT[0] = x - soft;
  AT[1] = y - soft;
  AT[2] = w + soft * 2;
  AT[3] = h + soft * 2;
  const at = place(batch, NO_PICTURE);
  if (at < 0) return;
  const f = batch.instances;
  f[at + 3] = Math.min(radius, w / 2, h / 2);
  f.fill(0, at + 12, at + 16);
  paint(f, at, color, opacity, line);
  f[at + 28] = BOX;
  f[at + 29] = lineWidth;
  f[at + 30] = soft;
  f[at + 31] = 0;
}

/** What every letter of a text is drawn with. Kept and written over, as a batch is, and not made for each. */
export interface UiTextInk {
  size: number;
  color: ArrayLike<number>;
  opacity: number;
  /** From 0 to 1, how far it is spread, as far as its distances reach: a shadow under it. */
  soft: number;
  /**
   * How much fatter it is all round, with an edge, in the units it is laid out in: an outline, drawn under the same words in their own colour. As far as its distances reach, a seventh of its size. The whole of a text is drawn
   * grown before any of it is drawn as it is, or each letter's outline is over the one before it.
   */
  grow?: number;
}

function letter(batch: UiBatch, glyph: AtlasGlyph, ink: UiTextInk): void {
  const at = place(batch, glyph.colored ? COLORED_LETTERS : NO_PICTURE);
  if (at < 0) return;
  const f = batch.instances;
  const { color } = ink;
  f[at + 3] = 0;
  /* In texels: the page may be larger by the time this is drawn. */
  f[at + 12] = glyph.x0;
  f[at + 13] = glyph.y0;
  f[at + 14] = glyph.x1;
  f[at + 15] = glyph.y1;
  f[at + 16] = color[0] as number;
  f[at + 17] = color[1] as number;
  f[at + 18] = color[2] as number;
  f[at + 19] = coverOf(color) * ink.opacity;
  f[at + 20] = f[at + 21] = f[at + 22] = f[at + 23] = 0;
  f[at + 28] = glyph.colored ? COLORED : LETTER;
  f[at + 29] = ink.soft > 0 ? 0 : Math.min(ink.grow ?? 0, ink.size / 7);
  f[at + 30] = ink.soft;
  f[at + 31] = 0;
}

/** A letter, with the pen at a place on its baseline. */
export function drawUiGlyph(
  batch: UiBatch,
  glyph: AtlasGlyph,
  pen: number,
  baseline: number,
  ink: UiTextInk,
): void {
  const { size } = ink;
  AT[0] = pen + glyph.left * size;
  AT[1] = baseline + glyph.top * size;
  AT[2] = (glyph.right - glyph.left) * size;
  AT[3] = (glyph.bottom - glyph.top) * size;
  letter(batch, glyph, ink);
}

/** Where a text that was laid out is drawn: its box, and how its lines stand in it. */
export interface UiTextBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** From one line to the next. The lines together stand in the middle of the box. */
  tall: number;
  /** 0 to the left, 0.5 in the middle, 1 to the right. What is read from the right begins there where this is 0. */
  align: number;
  /** Device pixels to one of the plane's, for a line to stand on one of them, where its letters are sharpest. 0 for none. */
  density: number;
  /** Drawn so much larger round the middle of its box. */
  swell: number;
  /** Moved down by, after that: a shadow. */
  down: number;
}

/** Every line of a text that `TextLines` laid out. `plain` leaves out letters with colours of their own, which cast no edge. */
export function drawUiText(
  batch: UiBatch,
  lines: TextLines,
  box: UiTextBox,
  ink: UiTextInk,
  plain = false,
): void {
  const { x, y, w, h, tall, density, swell, down } = box;
  const { size: own } = ink;
  const size = own * swell;
  const align = box.align === 0 && lines.rightToLeft ? 1 : box.align;
  const top =
    y + (h - lines.lines * tall) / 2 + (tall - lines.ascent - lines.descent) / 2 + lines.ascent;
  const cx = x + w / 2;
  const cy = y + h / 2;
  for (let i = 0; i < lines.count; i += 1) {
    const glyph = lines.glyphs[i] as AtlasGlyph;
    if (plain && glyph.colored) continue;
    const row = lines.rows[i] as number;
    let line = top + row * tall;
    if (density > 0) line = Math.round(line * density) / density;
    const pen = x + (w - (lines.widths[row] as number)) * align + (lines.pens[i] as number);
    AT[0] = cx + (pen - cx) * swell + glyph.left * size;
    AT[1] = cy + (line - cy) * swell + down + glyph.top * size;
    AT[2] = (glyph.right - glyph.left) * size;
    AT[3] = (glyph.bottom - glyph.top) * size;
    letter(batch, glyph, ink);
  }
}

/** A picture from a slot of the pass, or the part of it between two corners, from 0 to 1. `tint` multiplies it. */
export function drawUiPicture(
  batch: UiBatch,
  slot: number,
  x: number,
  y: number,
  w: number,
  h: number,
  tint: ArrayLike<number>,
  opacity = 1,
  radius = 0,
  u0 = 0,
  v0 = 0,
  u1 = 1,
  v1 = 1,
): void {
  if (w <= 0 || h <= 0 || opacity <= 0) return;
  AT[0] = x;
  AT[1] = y;
  AT[2] = w;
  AT[3] = h;
  const at = place(batch, slot);
  if (at < 0) return;
  const f = batch.instances;
  f[at + 3] = Math.min(radius, w / 2, h / 2);
  f[at + 12] = u0;
  f[at + 13] = v0;
  f[at + 14] = u1;
  f[at + 15] = v1;
  paint(f, at, tint, opacity, CLEAR);
  f[at + 28] = PICTURE;
  f[at + 29] = 0;
  f[at + 30] = 0;
  f[at + 31] = 0;
}
