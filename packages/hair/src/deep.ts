/**
 * How deep in the rest of the hair each point of a card is: what lies under other hair has less light and more of hair's own colour, as every
 * hair drawn by itself has.
 *
 * A card is a picture of some dozens of hairs on a flat strip, and cards lit each by itself are strips: one is as light as the next whichever of
 * them is on top, and a head of them has no inside. What is over each point is counted once, when the cards are made, so a frame pays nothing.
 *
 * What it gives up is hair that swings away from what it lay under and stays as dark, and light from one side alone, which is what shadow maps are
 * for: this is how open a point is all round it.
 */
import type { MeshData } from '@driftengine/core';

/** Cards, as a mesh has them. Their normals are which way is out of the hair, and not which way a card faces where those are not one. */
export type DeepCards = Pick<MeshData, 'positions' | 'normals' | 'indices'>;

/** How much light the hair keeps, for cards that are thinner or a head that is darker than most. */
export interface DeepOptions {
  /** How much of the light one card keeps that falls on it squarely, 0 to 1. A thin picture keeps less. 0.5 where absent. */
  readonly keeps?: number;
  /** How much light is left where none comes from outside, handed on from hair to hair. 0.08 where absent. */
  readonly least?: number;
}

/**
 * The same mesh with how open each point is in the lane `hairModel` reads it from, the second of `channel`. For cards of any making: the
 * engine's own people have it already.
 */
export function withHairDepth(mesh: MeshData, options: DeepOptions = {}): MeshData {
  const open = hairDepth(mesh, options);
  const channel = new Float32Array(open.length * 4);
  for (let v = 0; v < open.length; v += 1) {
    channel.set(mesh.channel?.subarray(v * 4, v * 4 + 4) ?? [0, 1, 1, 1], v * 4);
    channel[v * 4 + 1] = open[v] as number;
  }
  return { ...mesh, channel };
}

/** How large a place is that hair is counted in, in metres, and how far out of a point it is looked for. */
const CELL = 0.004;
const FAR = 0.056;
/** No more places than this: hair many metres long is counted in larger ones. */
const MOST = 400_000;

/** To the sides and the corners of a cube, three numbers each: every way there is, near enough. */
const WAYS = (() => {
  const c = Math.sqrt(1 / 3);
  const sides = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1];
  const corners = [-c, c].flatMap((x) => [-c, c].flatMap((y) => [-c, c].flatMap((z) => [x, y, z])));
  return new Float64Array([...sides, ...corners]);
})();

/** How open each point is, from `least` to one. */
export function hairDepth(cards: DeepCards, options: DeepOptions = {}): Float32Array {
  const { positions, normals } = cards;
  const { keeps = 0.5, least = 0.08 } = options;
  const count = positions.length / 3;
  const out = new Float32Array(count).fill(1);
  const grid = counted(cards);
  if (grid === null) return out;
  const { low, cell, nx, ny, nz, layers } = grid;
  const per = -Math.log(1 - Math.min(0.99, Math.max(0, keeps)));
  const steps = Math.ceil(FAR / cell);
  /* A thousandth of the light is none. */
  const most = 7 / Math.max(per, 1e-3);
  for (let v = 0; v < count; v += 1) {
    const o = v * 3;
    const x = ((positions[o] as number) - (low[0] as number)) / cell;
    const y = ((positions[o + 1] as number) - (low[1] as number)) / cell;
    const z = ((positions[o + 2] as number) - (low[2] as number)) / cell;
    let light = 0;
    let all = 0;
    const ax = normals[o] as number;
    const ay = normals[o + 1] as number;
    const az = normals[o + 2] as number;
    for (let w = 0; w < WAYS.length; w += 3) {
      const dx = WAYS[w] as number;
      const dy = WAYS[w + 1] as number;
      const dz = WAYS[w + 2] as number;
      /* Out of the hair, and a little along it: from inside of the head there comes none. */
      const share = dx * ax + dy * ay + dz * az + 0.15;
      if (share <= 0) continue;
      all += share;
      let over = 0;
      /* Past the place it is in itself, which its own card is in. */
      for (let s = 1.5; s < steps && over < most; s += 1) {
        const px = x + dx * s;
        const py = y + dy * s;
        const pz = z + dz * s;
        if (px < 0 || py < 0 || pz < 0 || px >= nx || py >= ny || pz >= nz) break;
        over += layers[((pz | 0) * ny + (py | 0)) * nx + (px | 0)] as number;
      }
      light += share * Math.exp(-over * per);
    }
    if (all > 0) out[v] = least + (1 - least) * (light / all);
  }
  return out;
}

/** How many cards' worth of hair is in each place of a box round all of it. */
function counted({ positions, indices }: DeepCards): {
  readonly low: readonly number[];
  readonly cell: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly layers: Float32Array;
} | null {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let c = 0; c < indices.length; c += 1)
    for (let k = 0; k < 3; k += 1) {
      const at = positions[(indices[c] as number) * 3 + k] as number;
      low[k] = Math.min(low[k] as number, at);
      high[k] = Math.max(high[k] as number, at);
    }
  if (!low.every(Number.isFinite) || !high.every(Number.isFinite)) return null;
  const sizes = high.map((one, k) => one - (low[k] as number));
  const room = sizes.reduce((all, one) => all * (one + CELL * 2), 1);
  const cell = Math.max(CELL, Math.cbrt(room / MOST));
  const [nx, ny, nz] = sizes.map((one) => Math.floor(one / cell) + 1) as [number, number, number];
  const layers = new Float32Array(nx * ny * nz);
  const [lx, ly, lz] = low as [number, number, number];
  for (let t = 0; t < indices.length; t += 3) {
    const a = (indices[t] as number) * 3;
    const b = (indices[t + 1] as number) * 3;
    const c = (indices[t + 2] as number) * 3;
    const ax = ((positions[a] as number) - lx) / cell;
    const ay = ((positions[a + 1] as number) - ly) / cell;
    const az = ((positions[a + 2] as number) - lz) / cell;
    const ux = ((positions[b] as number) - lx) / cell - ax;
    const uy = ((positions[b + 1] as number) - ly) / cell - ay;
    const uz = ((positions[b + 2] as number) - lz) / cell - az;
    const vx = ((positions[c] as number) - lx) / cell - ax;
    const vy = ((positions[c + 1] as number) - ly) / cell - ay;
    const vz = ((positions[c + 2] as number) - lz) / cell - az;
    const nX = uy * vz - uz * vy;
    const nY = uz * vx - ux * vz;
    const nZ = ux * vy - uy * vx;
    /* Seen from every side it is half of itself, in places of one by one. */
    const area = Math.sqrt(nX * nX + nY * nY + nZ * nZ) / 4;
    const longest = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz));
    const cuts = Math.max(1, Math.ceil(longest));
    const each = area / (cuts * cuts);
    /* In as many parts as it has places, evenly over it. */
    for (let i = 0; i < cuts; i += 1)
      for (let j = 0; j < cuts; j += 1) {
        const flips = i + j >= cuts;
        const s = flips ? 1 - (i + 0.33) / cuts : (i + 0.33) / cuts;
        const w = flips ? 1 - (j + 0.33) / cuts : (j + 0.33) / cuts;
        const px = Math.min(nx - 1, Math.max(0, (ax + ux * s + vx * w) | 0));
        const py = Math.min(ny - 1, Math.max(0, (ay + uy * s + vy * w) | 0));
        const pz = Math.min(nz - 1, Math.max(0, (az + uz * s + vz * w) | 0));
        const at = (pz * ny + py) * nx + px;
        layers[at] = (layers[at] as number) + each;
      }
  }
  /* What is in one place is a little in those beside it, or two cards that cross are each dark right up to the other. */
  let from = layers;
  for (const step of [1, nx, nx * ny]) {
    const to = new Float32Array(from.length);
    for (let i = 0; i < to.length; i += 1) {
      const before = i >= step ? (from[i - step] as number) : 0;
      const after = i + step < to.length ? (from[i + step] as number) : 0;
      to[i] = (from[i] as number) * 0.5 + (before + after) * 0.25;
    }
    from = to;
  }
  return { low, cell, nx, ny, nz, layers: from };
}
