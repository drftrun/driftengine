/**
 * Air on film: a sheet of pictures of one cloud, each with its colour and opacity, with how bright every place of it is under a light from each of six sides, and with what it gives off itself. The three layers a `'puff'` draws.
 *
 * A light from a side goes straight through the cloud along the grid, so how much of it is left in a cell is a sum along a row. A quarter of it is let through as if the cloud were four times thinner, which is what light does that is
 * thrown about inside of smoke: without it a thick cloud is black on its far side, and no cloud is.
 */
import type { Air } from './air.ts';
import { Air as MadeAir } from './air.ts';
import { FX, lumps } from './kinds.ts';
import type { FxKind, FxRecipe } from './kinds.ts';

export interface Film {
  readonly kind: FxKind;
  readonly width: number;
  /** Of one layer; the picture has three of them, one under the other. */
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly cells: readonly [number, number];
  readonly seconds: number;
  readonly isLoop: boolean;
}
/** What one place of one picture is, before it is written: how much is seen, of what colour, under six lights, and its glow. */
const NUMBERS = 11;

export function film(
  kind: FxKind,
  {
    cell = 128,
    across = 6,
    seed = 1,
    grid = 56,
  }: {
    readonly cell?: number;
    readonly across?: number;
    readonly seed?: number;
    readonly grid?: number;
  } = {},
): Film {
  const recipe = FX[kind];
  const frames = across * across;
  /* One that goes round is filmed a third longer, and that is laid over its beginning. */
  const over = recipe.isLoop ? Math.floor(frames / 3) : 0;
  const every = recipe.seconds / frames;
  const steps = Math.max(1, Math.ceil(every / 0.022));
  const dt = every / steps;
  const air = new MadeAir(grid);
  let t = 0;
  const go = (count: number): void => {
    for (let k = 0; k < count; k += 1) {
      recipe.feed(air, t, dt, seed);
      air.step(dt, recipe.air);
      t += dt;
    }
  };
  go(Math.round(recipe.before / dt));
  const seen: Float32Array[] = [];
  for (let f = 0; f < frames + over; f += 1) {
    /* The first picture of one that is let go has something in it. */
    if (f > 0 || !recipe.isLoop) go(steps);
    seen.push(photographed(air, cell, recipe, t * recipe.climbs, seed));
  }
  for (let f = 0; f < over; f += 1) {
    const [begins, after] = [seen[f] as Float32Array, seen[frames + f] as Float32Array];
    const share = (f + 0.5) / over;
    for (let i = 0; i < begins.length; i += 1)
      begins[i] = (begins[i] as number) * share + (after[i] as number) * (1 - share);
  }
  const width = across * cell;
  const rgba = new Uint8Array(width * width * 3 * 4);
  for (let f = 0; f < frames; f += 1) {
    const [ox, oy] = [(f % across) * cell, Math.floor(f / across) * cell];
    const from = seen[f] as Float32Array;
    for (let y = 0; y < cell; y += 1)
      for (let x = 0; x < cell; x += 1) {
        const n = (y * cell + x) * NUMBERS;
        const alpha = from[n] as number;
        const at = (layer: number): number => ((layer * width + oy + y) * width + ox + x) * 4;
        const value = (k: number): number =>
          Math.round(
            255 * Math.max(0, Math.min(1, alpha > 1e-4 ? (from[n + k] as number) / alpha : 0)),
          );
        const shown = (k: number): number =>
          Math.round(
            255 *
              Math.max(0, Math.min(1, alpha > 1e-4 ? (from[n + k] as number) / alpha : 0)) **
                (1 / 2.2),
          );
        rgba.set([shown(1), shown(2), shown(3), Math.round(255 * Math.min(1, alpha))], at(0));
        /* Right, left, above, below; before, behind and its glow. */
        rgba.set([value(4), value(5), value(6), value(7)], at(1));
        rgba.set([value(8), value(9), value(10), 255], at(2));
      }
  }
  return {
    kind,
    width,
    height: width,
    rgba,
    cells: [across, across],
    seconds: recipe.seconds,
    isLoop: recipe.isLoop,
  };
}

/** One picture, its numbers as they add up along a line of sight and not yet shared out by how much is seen. */
export function photographed(
  air: Air,
  side: number,
  { thick, grain, burns, soot }: Pick<FxRecipe, 'thick' | 'grain' | 'burns' | 'soot'>,
  climbed: number,
  seed: number,
): Float32Array {
  const n = air.size;
  const { smoke, heat } = air;
  const cell = thick / n;
  /* What is left of a light from each side in each cell. */
  const six = Array.from({ length: 6 }, () => new Float32Array(n ** 3));
  const strides = [1, n, n * n] as const;
  for (let axis = 0; axis < 3; axis += 1) {
    const [s, a, b] = [
      strides[axis] as number,
      strides[(axis + 1) % 3] as number,
      strides[(axis + 2) % 3] as number,
    ];
    for (let p = 0; p < n; p += 1)
      for (let q = 0; q < n; q += 1)
        for (const isFar of [true, false]) {
          const to = six[axis * 2 + (isFar ? 0 : 1)] as Float32Array;
          let through = 0;
          for (let k = 0; k < n; k += 1) {
            const i = p * a + q * b + (isFar ? n - 1 - k : k) * s;
            const own = (smoke[i] as number) * cell;
            through += own * 0.5;
            to[i] = 0.72 * Math.exp(-through) + 0.28 * Math.exp(-through * 0.22);
            through += own * 0.5;
          }
        }
  }
  const out = new Float32Array(side * side * NUMBERS);
  const plane = n * n;
  for (let py = 0; py < side; py += 1)
    for (let px = 0; px < side; px += 1) {
      const [gx, gy] = [((px + 0.5) / side) * n - 0.5, (1 - (py + 0.5) / side) * n - 0.5];
      const [x, y] = [
        Math.max(0, Math.min(n - 2, Math.floor(gx))),
        Math.max(0, Math.min(n - 2, Math.floor(gy))),
      ];
      const [fx, fy] = [Math.max(0, Math.min(1, gx - x)), Math.max(0, Math.min(1, gy - y))];
      const [w0, w1, w2, w3] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
      const o = (py * side + px) * NUMBERS;
      let clear = 1;
      /* To nothing toward the edge of the picture, whatever has got that far. */
      const rim = Math.min(
        1,
        Math.min(px + 0.5, side - px - 0.5, py + 0.5, side - py - 0.5) / (side * 0.09),
      );
      for (let z = n - 1; z >= 0 && clear > 0.004; z -= 1) {
        const i = x + n * y + plane * z;
        const mixed = (list: Float32Array): number =>
          (list[i] as number) * w0 +
          (list[i + 1] as number) * w1 +
          (list[i + n] as number) * w2 +
          (list[i + n + 1] as number) * w3;
        let dense = mixed(smoke);
        let hot = burns ? mixed(heat) : 0;
        if (dense < 0.004 && hot < 0.05) continue;
        /* Finer than a cell: worn away in lumps that go up with it, most where it is thin. */
        const [a, b, c] = [gx / n, gy / n - climbed, z / n];
        const lump =
          lumps(a * 15, b * 15, c * 15, seed + 3) * 0.6 +
          lumps(a * 33, b * 33, c * 33, seed + 4) * 0.4;
        const kept = Math.max(
          0,
          Math.min(1, 1 + (lump * 2 - 1.25) * grain * (1.6 - Math.min(1, dense * 1.5))),
        );
        dense *= kept;
        hot *= 0.55 + 0.45 * kept;
        const flame = Math.max(0, Math.min(1, (hot - 0.16) / 0.75));
        const stops = 1 - Math.exp(-(dense * thick + flame * flame * 26) / n);
        const here = clear * stops * rim;
        clear *= 1 - stops;
        const share = flame / (flame + dense * 0.55 + 1e-4);
        const colour = burning(hot);
        out[o] = (out[o] as number) + here;
        for (let k = 0; k < 3; k += 1)
          out[o + 1 + k] =
            (out[o + 1 + k] as number) +
            here * (soot * (1 - share) + share * (colour[k] as number));
        for (let k = 0; k < 6; k += 1)
          out[o + 4 + k] = (out[o + 4 + k] as number) + here * mixed(six[k] as Float32Array);
        out[o + 10] = (out[o + 10] as number) + here * flame * share;
      }
    }
  return out;
}

const COLOUR = [0, 0, 0] as [number, number, number];
/** What something is seen as that burns: dark red, orange, and yellow where it is hottest. */
function burning(hot: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, (hot - 0.1) / 1));
  COLOUR[0] = Math.min(1, 0.35 + t * 1.3);
  COLOUR[1] = Math.max(0.03, Math.min(0.92, t * 1.25 - 0.18));
  COLOUR[2] = Math.max(0.01, Math.min(0.6, t * 1.3 - 0.72));
  return COLOUR;
}
