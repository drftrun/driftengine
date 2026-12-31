/**
 * A garment let fall once, in one pose, and its folds kept as a picture of which way it faces.
 *
 * Cut from the skin it lies as smooth as that. So it is sewn a little larger than it is, hung on the body, and that brought into a pose while the cloth is heavy, and what comes of it is how cloth of that kind lies on somebody who stands like that. What is drawn stays the garment that was cut, with as many corners as it had: the folds are a normal map in the surface's own space, so they go with it into any pose.
 *
 * What it gives up is that they are the folds of one pose, in all of them; a sleeve has the creases of an arm that hangs while it is raised. What swings is for `clothNet` in a game. **What would make it wrong** is cloth that falls farther than a normal can say: nothing of its outline moves.
 */
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { sheetOf } from './cut.ts';
import { fallen } from './fall.ts';
import type { Falls } from './fall.ts';
import { drawn, put } from './folds.ts';
import type { Drawing, Folds } from './folds.ts';
import { facing, finer } from './net.ts';

/** A garment that fell, and its folds. */
export interface Draped extends Folds {
  /** How far the cloth went from where it lay, at the middle of all of it and at most, in metres. */
  readonly went: readonly [half: number, most: number];
}

/** `body` is what it falls on, as it was built, and `skin` what holds the both of them. */
export function draped(
  mesh: MeshData,
  body: MeshData,
  skin: DrftSkin,
  how: Falls & Omit<Drawing, 'pose'>,
): Draped {
  const net = finer(sheetOf(mesh));
  const { positions, lay } = fallen(net, body, skin, how);
  const went = Float64Array.from({ length: net.count }, (_, v) =>
    Math.hypot(...[0, 1, 2].map((c) => positions[v * 3 + c]! - lay[v * 3 + c]!)),
  ).sort();
  return {
    ...drawn(mesh, net, facing(positions, net.indices), skin, how),
    went: [went[net.count >> 1]!, went.at(-1)!],
  };
}

/** A picture, four bytes a texel. */
export interface Texels {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/** A picture it had, on the coordinates it has now. One that repeats is drawn as often as it was seen. */
export function drawnAnew(
  folds: Pick<Folds, 'width' | 'height' | 'was'>,
  picture: Texels,
): Uint8Array {
  const { width, height, was } = folds;
  const out = new Uint8Array(width * height * 4);
  const own = new Float64Array(4);
  const seen = levelsOf(picture);
  for (let o = 0; o < width * height; o += 1) {
    if (Number.isNaN(was[o * 2]!)) continue;
    seenAt(seen, folds, o, own);
    for (let c = 0; c < 4; c += 1) out[o * 4 + c] = Math.round(own[c]!);
  }
  return out;
}

/** The folds with the weave it had on them: its slopes turned to how the coordinates run now, and both added. */
export function overWeave(folds: Folds, weave: Texels): Uint8Array {
  const { width, height, was, ran, normal } = folds;
  const out = normal.slice();
  const own = new Float64Array(4);
  const slope = (x: number, z: number): number => (x - 127.5) / Math.max(8, z - 127.5);
  const seen = levelsOf(weave);
  for (let o = 0; o < width * height; o += 1) {
    if (Number.isNaN(was[o * 2]!)) continue;
    seenAt(seen, folds, o, own);
    const [x, y] = [slope(own[0]!, own[2]!), slope(own[1]!, own[2]!)];
    const [fx, fy, fz] = [normal[o * 4]!, normal[o * 4 + 1]!, normal[o * 4 + 2]!];
    put(
      out,
      o,
      slope(fx, fz) + x * ran[o * 4]! + y * ran[o * 4 + 2]!,
      slope(fy, fz) + x * ran[o * 4 + 1]! + y * ran[o * 4 + 3]!,
    );
  }
  return out;
}

/**
 * A picture and all smaller ones of it, each texel of which is four of the last.
 *
 * **What is finer than a texel is its mean there and not one place of it.** A thread of a millimetre and a half on a picture with a millimetre to a texel was read once a texel, now on the thread and now beside it, and trousers had rings on them like
 * the grain of a plank.
 */
function levelsOf(picture: Texels): readonly Texels[] {
  const all = [picture];
  for (let last = picture; last.width > 1 && last.height > 1;) {
    const [width, height] = [last.width >> 1, last.height >> 1];
    const rgba = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1)
      for (let x = 0; x < width; x += 1)
        for (let c = 0; c < 4; c += 1) {
          const at = (dx: number, dy: number): number =>
            last.rgba[((y * 2 + dy) * last.width + x * 2 + dx) * 4 + c]!;
          rgba[(y * width + x) * 4 + c] = Math.round(
            (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 4,
          );
        }
    all.push((last = { rgba, width, height }));
  }
  return all;
}

const FINER = new Float64Array(4);
/** What of a picture is on a texel of the garment, by how much of it that texel covers. */
function seenAt(
  levels: readonly Texels[],
  { width, height, was }: Pick<Folds, 'width' | 'height' | 'was'>,
  o: number,
  out: Float64Array,
): void {
  const [u, v] = [was[o * 2]!, was[o * 2 + 1]!];
  const [{ width: wide, height: tall }] = levels as readonly [Texels];
  /* To the texel beside it and the one below, where those are of the same piece. */
  let covers = 1;
  for (const next of [
    o % width === width - 1 ? o - 1 : o + 1,
    o >= width * (height - 1) ? o - width : o + width,
  ]) {
    const [du, dv] = [was[next * 2]! - u, was[next * 2 + 1]! - v];
    const far = Math.hypot(du * wide, dv * tall);
    if (far < Math.max(wide, tall) / 4) covers = Math.max(covers, far);
  }
  const level = Math.min(levels.length - 1, covers <= 1 ? 0 : Math.log2(covers) + HALF_MORE);
  const [low, t] = [Math.floor(level), level - Math.floor(level)];
  texelAt(levels[low]!, u, v, out);
  if (t === 0 || low + 1 >= levels.length) return;
  texelAt(levels[low + 1]!, u, v, FINER);
  for (let c = 0; c < 4; c += 1) out[c] = out[c]! * (1 - t) + FINER[c]! * t;
}
/** So much of a level smaller than what a texel covers: what is just as fine as texels are still makes rings. */
const HALF_MORE = 0.6;

/** What a picture has at a place, between the four texels round it. It repeats. */
function texelAt({ rgba, width, height }: Texels, u: number, v: number, out: Float64Array): void {
  const [x, y] = [u * width - 0.5, v * height - 0.5];
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - x0, y - y0];
  out.fill(0);
  for (const [dx, dy, w] of [
    [0, 0, (1 - fx) * (1 - fy)],
    [1, 0, fx * (1 - fy)],
    [0, 1, (1 - fx) * fy],
    [1, 1, fx * fy],
  ] as const) {
    const at = (within(y0 + dy, height) * width + within(x0 + dx, width)) * 4;
    for (let c = 0; c < 4; c += 1) out[c]! += w * rgba[at + c]!;
  }
}
const within = (x: number, size: number): number => ((x % size) + size) % size;
