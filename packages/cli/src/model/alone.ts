/**
 * An effect or a sound by itself, as a picture: what `driftengine view` shows of either.
 *
 * An effect is lit the way the engine lights it, its colour by the light of the side a lamp stands on and what it gives off over that, so
 * what is wrong with it is seen before it is in a game: a seam between two pictures, a cloud that is flat, a glow with no fire. A sound is
 * its own height along time, with what the packer would cut off darker.
 *
 * What it gives up is everything round them. An effect among others, in the light and the wind of a place, is what `driftengine shoot` is for,
 * and how a sound sits in the game is told by `driftengine listen`.
 */
import type { Texels } from '../pictures.ts';
import { blank } from '../game/sheet.ts';

/** What `driftengine fx` wrote: its colour, its light from six sides and its glow, one under the other. */
export interface EffectSheets extends Texels {
  readonly cells: readonly [number, number];
}

/** Where a lamp stands, as the sheets have it: which of them, and which of its numbers. */
const SIDES = {
  right: [1, 0],
  left: [1, 1],
  above: [1, 2],
  below: [1, 3],
  before: [2, 0],
  behind: [2, 1],
} as const;
export type EffectLight = keyof typeof SIDES | 'dark';
export const EFFECT_LIGHTS: readonly EffectLight[] = ['right', 'above', 'behind', 'dark'];

/** What is behind it: a wall that is neither light nor dark, so that smoke and fire both stand out of it. */
const WALL = 0.045;
/** What comes from everywhere where a lamp is on, and how strong what glows is. */
const ALL_ROUND = 0.12;
const GLOW = 5;

const toLight = (byte: number): number => (byte / 255) ** 2.2;
const toScreen = (light: number): number =>
  Math.round(255 * Math.min(1, Math.max(0, light)) ** (1 / 2.2));

/** One picture of an effect with a lamp on one side of it, or with none on. */
export function effectLit(
  { rgba, width, cells: [across, down], height }: EffectSheets,
  frame: number,
  light: EffectLight,
): Texels {
  const sheet = height / 3;
  const [w, h] = [Math.floor(width / across), Math.floor(sheet / down)];
  const [ox, oy] = [(frame % across) * w, Math.floor(frame / across) * h];
  const out = blank(w, h);
  const side = light === 'dark' ? null : SIDES[light];
  const wall = side === null ? WALL / 6 : WALL;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const at = (layer: number, k: number): number =>
        rgba[((layer * sheet + oy + y) * width + ox + x) * 4 + k] as number;
      const seen = at(0, 3) / 255;
      const lit = side === null ? 0 : ALL_ROUND + at(side[0], side[1]) / 255;
      const glow = (at(2, 2) / 255) * GLOW;
      for (let k = 0; k < 3; k++)
        out.rgba[(y * w + x) * 4 + k] = toScreen(
          toLight(at(0, k)) * (lit + glow) * seen + wall * (1 - seen),
        );
    }
  return out;
}

/** So many moments of so many pictures, the first and the last among them. */
export const momentsOf = (frames: number, many: number): number[] =>
  frames <= many
    ? Array.from({ length: frames }, (_, i) => i)
    : Array.from({ length: many }, (_, i) =>
        Math.round((i * (frames - 1)) / Math.max(1, many - 1)),
      );

const WAVE = [53, 224, 176] as const;
const LINE = [70, 70, 82] as const;

/** A sound along time, each channel in a row of its own, as high as it is loud. */
export function soundDrawn(
  channels: readonly Float32Array[],
  rate: number,
  { from, to }: { readonly from: number; readonly to: number },
  width = 960,
  height = 160,
): Texels {
  const rows = Math.max(1, channels.length);
  const out = blank(width, height * rows);
  const length = Math.max(1, channels[0]?.length ?? 1);
  const dot = (x: number, y: number, [r, g, b]: readonly [number, number, number]): void =>
    out.rgba.set([r, g, b], (y * width + x) * 4);
  channels.forEach((one, row) => {
    const middle = row * height + (height - 1) / 2;
    for (let x = 0; x < width; x++) {
      const [a, b] = [Math.floor((x * length) / width), Math.ceil(((x + 1) * length) / width)];
      const isKept = b > from && a < to;
      let [least, most] = [0, 0];
      for (let i = a; i < b; i++) {
        least = Math.min(least, one[i] ?? 0);
        most = Math.max(most, one[i] ?? 0);
      }
      for (let y = row * height; y < (row + 1) * height; y++) {
        const value = ((middle - y) / (height - 1)) * 2;
        const isWave = most > least && value <= most && value >= least;
        const tone = isKept ? 30 : 14;
        dot(x, y, isWave ? WAVE : [tone, tone, tone + 4]);
      }
      if (most <= least) dot(x, Math.round(middle), LINE);
    }
    /* A mark for every so much of it: tenths of a second, seconds or tens of them. */
    const seconds = length / rate;
    const step = seconds <= 2 ? 0.1 : seconds <= 20 ? 1 : 10;
    for (let t = step; t < seconds; t += step) {
      const x = Math.min(width - 1, Math.round((t / seconds) * width));
      for (let y = (row + 1) * height - 6; y < (row + 1) * height; y++) dot(x, y, LINE);
    }
  });
  return out;
}
