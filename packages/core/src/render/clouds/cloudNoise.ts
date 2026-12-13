/**
 * What clouds are carved from: two small volumes of noise and one tile of where clouds stand.
 *
 * - `shape`, the billows of a cloud's body. Red is Perlin noise folded into lumps and lifted into Worley's
 *   cells; green, blue and alpha are Worley's alone, each twice as fine as the last.
 * - `detail`, finer Worley cells, for what frays its edge.
 * - `ground`, over the plan of a sky. Red is where heaps stand, evened out so that a share `c` of the tile lies
 *   above `1 - c`, which makes a cover asked for the cover drawn; green is how tall each grows; blue thins and
 *   thickens them from one region to the next; alpha is the cells a sheet breaks into, evened out too.
 *
 * Each comes with its smaller levels, down to one texel: a far sample reads the average of what it stands for,
 * and nothing finer than a sample can hold is left to flicker. Every one repeats without a seam, and all come
 * from hashes of a lattice, so they are the same on every machine.
 */

export const SHAPE_SIZE = 64;
export const DETAIL_SIZE = 32;
export const GROUND_SIZE = 512;

/** The noise clouds are carved from, each texture as its levels, the full size first. Four bytes a texel. */
export interface CloudNoise {
  readonly shape: readonly Uint8Array<ArrayBuffer>[];
  readonly detail: readonly Uint8Array<ArrayBuffer>[];
  readonly ground: readonly Uint8Array<ArrayBuffer>[];
}

function hash(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x, 374_761_393) + Math.imul(y, 668_265_263);
  h = (h + Math.imul(z, 2_147_483_647) + Math.imul(seed, 1_442_695_041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
  h ^= h >>> 16;
  return (h >>> 0) / 4_294_967_296;
}

const unit = (value: number): number => Math.min(Math.max(value, 0), 1);

/** A volume of Worley noise, `cells` of them a side and `size` texels: 1 at a point, 0 a cell away from all. */
function worley(size: number, cells: number, seed: number): Float32Array {
  const points = new Float32Array(cells ** 3 * 3);
  for (let z = 0, at = 0; z < cells; z++) {
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++, at += 3) {
        points[at] = hash(x, y, z, seed);
        points[at + 1] = hash(x, y, z, seed + 1);
        points[at + 2] = hash(x, y, z, seed + 2);
      }
    }
  }
  const out = new Float32Array(size ** 3);
  const scale = cells / size;
  /* The 27 cells about a texel, found once for each cell the texels of a row cross. */
  const near = new Float32Array(27 * 3);
  for (let k = 0, at = 0; k < size; k++) {
    const fz = k * scale;
    const iz = Math.floor(fz);
    for (let j = 0; j < size; j++) {
      const fy = j * scale;
      const iy = Math.floor(fy);
      let held = -1;
      for (let i = 0; i < size; i++, at++) {
        const fx = i * scale;
        const ix = Math.floor(fx);
        if (ix !== held) {
          held = ix;
          let n = 0;
          for (let dz = -1; dz <= 1; dz++) {
            const cz = (iz + dz + cells) % cells;
            for (let dy = -1; dy <= 1; dy++) {
              const cy = (iy + dy + cells) % cells;
              for (let dx = -1; dx <= 1; dx++, n += 3) {
                const from = ((cz * cells + cy) * cells + ((ix + dx + cells) % cells)) * 3;
                near[n] = ix + dx + (points[from] as number);
                near[n + 1] = iy + dy + (points[from + 1] as number) - fy;
                near[n + 2] = iz + dz + (points[from + 2] as number) - fz;
              }
            }
          }
        }
        let best = 1;
        for (let n = 0; n < 81; n += 3) {
          const x = (near[n] as number) - fx;
          const y = near[n + 1] as number;
          const z = near[n + 2] as number;
          const d = x * x + y * y + z * z;
          if (d < best) best = d;
        }
        out[at] = 1 - Math.sqrt(best);
      }
    }
  }
  return out;
}

/** A volume of Perlin noise, about -1 to 1, added to `out` times `share`. */
function addPerlin(
  out: Float32Array,
  size: number,
  cells: number,
  seed: number,
  share: number,
): void {
  const slopes = new Float32Array(cells ** 3 * 3);
  for (let at = 0; at < slopes.length; at += 3) {
    const turn = hash(at, 0, 0, seed) * Math.PI * 2;
    const up = hash(at, 1, 0, seed) * 2 - 1;
    const across = Math.sqrt(1 - up * up);
    slopes[at] = Math.cos(turn) * across;
    slopes[at + 1] = Math.sin(turn) * across;
    slopes[at + 2] = up;
  }
  const scale = cells / size;
  /* How far each texel is eased across its cell, the same along every axis. */
  const eased = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const t = i * scale - Math.floor(i * scale);
    eased[i] = t * t * t * (t * (t * 6 - 15) + 10);
  }
  for (let k = 0, at = 0; k < size; k++) {
    const iz = Math.floor(k * scale);
    const rz = k * scale - iz;
    for (let j = 0; j < size; j++) {
      const iy = Math.floor(j * scale);
      const ry = j * scale - iy;
      for (let i = 0; i < size; i++, at++) {
        const ix = Math.floor(i * scale);
        const rx = i * scale - ix;
        let sum = 0;
        for (let corner = 0; corner < 8; corner++) {
          const dx = corner & 1;
          const dy = (corner >> 1) & 1;
          const dz = corner >> 2;
          const from =
            ((((iz + dz) % cells) * cells + ((iy + dy) % cells)) * cells + ((ix + dx) % cells)) * 3;
          const dot =
            (rx - dx) * (slopes[from] as number) +
            (ry - dy) * (slopes[from + 1] as number) +
            (rz - dz) * (slopes[from + 2] as number);
          sum +=
            dot *
            (dx === 1 ? (eased[i] as number) : 1 - (eased[i] as number)) *
            (dy === 1 ? (eased[j] as number) : 1 - (eased[j] as number)) *
            (dz === 1 ? (eased[k] as number) : 1 - (eased[k] as number));
        }
        out[at] = (out[at] as number) + sum * 1.6 * share;
      }
    }
  }
}

/**
 * `values` as one channel of bytes, spread to fill them between its hundredth from the bottom and from the top:
 * octaves bunch about their mean, and a cloud carved by what barely varies is a blob.
 */
function spread(values: Float32Array, out: Uint8Array, channel: number): void {
  const bins = new Uint32Array(1024);
  for (const value of values) {
    const bin = Math.min(Math.max(Math.floor(value * 1024), 0), 1023);
    bins[bin] = (bins[bin] as number) + 1;
  }
  let low = 0;
  let high = 1;
  for (let b = 0, sum = 0; b < 1024; b++) {
    sum += bins[b] as number;
    if (sum < values.length * 0.01) low = (b + 1) / 1024;
    if (sum <= values.length * 0.99) high = (b + 1) / 1024;
  }
  for (let i = 0; i < values.length; i++) {
    out[i * 4 + channel] = Math.round(unit(((values[i] as number) - low) / (high - low)) * 255);
  }
}

/** `values` as one channel of bytes, each the share of the others below it. */
function evenOut(values: Float32Array, out: Uint8Array, channel: number): void {
  const bins = 4096;
  const below = new Float64Array(bins);
  const binOf = (value: number): number => Math.min(Math.floor(unit(value) * bins), bins - 1);
  for (const value of values) below[binOf(value)] = (below[binOf(value)] as number) + 1;
  for (let b = 1; b < bins; b++) below[b] = (below[b] as number) + (below[b - 1] as number);
  for (let i = 0; i < values.length; i++) {
    const share = (below[binOf(values[i] as number)] as number) / values.length;
    out[i * 4 + channel] = Math.round(share * 255);
  }
}

const mix3 = (a: Float32Array, b: Float32Array, c: Float32Array, i: number): number =>
  (a[i] as number) * 0.625 + (b[i] as number) * 0.25 + (c[i] as number) * 0.125;

function shapeVolume(): Uint8Array<ArrayBuffer> {
  const n = SHAPE_SIZE;
  const [w4, w8, w16, w32] = [4, 8, 16, 32].map((cells, i) => worley(n, cells, 41 + i * 12)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const perlin = new Float32Array(n ** 3);
  addPerlin(perlin, n, 4, 3, 1 / 1.75);
  addPerlin(perlin, n, 8, 4, 0.5 / 1.75);
  addPerlin(perlin, n, 16, 5, 0.25 / 1.75);
  const out = new Uint8Array(n ** 3 * 4);
  const channel = new Float32Array(n ** 3);
  for (let i = 0; i < channel.length; i++) {
    const p = unit((perlin[i] as number) * 0.5 + 0.5);
    const cells = mix3(w4, w8, w16, i);
    /* The fold is what makes a round-topped lump of what would be a hill. */
    channel[i] = cells + (1 - Math.abs(p * 2 - 1)) * (1 - cells) * 0.5 + (p - 0.5) * 0.5;
  }
  spread(channel, out, 0);
  for (let i = 0; i < channel.length; i++) channel[i] = mix3(w4, w8, w16, i);
  spread(channel, out, 1);
  for (let i = 0; i < channel.length; i++) channel[i] = mix3(w8, w16, w32, i);
  spread(channel, out, 2);
  for (let i = 0; i < channel.length; i++) channel[i] = mix3(w16, w32, w32, i);
  spread(channel, out, 3);
  return out;
}

function detailVolume(): Uint8Array<ArrayBuffer> {
  const n = DETAIL_SIZE;
  const [w2, w4, w8, w16] = [2, 4, 8, 16].map((cells, i) => worley(n, cells, 101 + i * 12)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const out = new Uint8Array(n ** 3 * 4).fill(255);
  const channel = new Float32Array(n ** 3);
  for (const [c, a, b, d] of [
    [0, w2, w4, w8],
    [1, w4, w8, w16],
    [2, w8, w16, w16],
  ] as const) {
    for (let i = 0; i < channel.length; i++) channel[i] = mix3(a, b, d, i);
    spread(channel, out, c);
  }
  return out;
}

/** An image of smooth noise in octaves, `across` by `along` cells at the first, 0 to 1. */
function octaves(across: number, along: number, count: number, seed: number): Float32Array {
  const n = GROUND_SIZE;
  const out = new Float32Array(n * n);
  let weight = 0;
  for (let o = 0; o < count; o++) weight += 0.5 ** o;
  for (let o = 0; o < count; o++) {
    const px = across << o;
    const py = along << o;
    const share = 0.5 ** o / weight;
    const lattice = new Float32Array(px * py);
    for (let y = 0; y < py; y++) {
      for (let x = 0; x < px; x++) lattice[y * px + x] = hash(x, y, 0, seed + o * 13);
    }
    for (let j = 0, i = 0; j < n; j++) {
      const fy = ((j + 0.5) / n) * py;
      const iy = Math.floor(fy);
      const ty = fy - iy;
      const v = ty * ty * (3 - 2 * ty);
      const row = (iy % py) * px;
      const next = ((iy + 1) % py) * px;
      for (let k = 0; k < n; k++, i++) {
        const fx = ((k + 0.5) / n) * px;
        const ix = Math.floor(fx);
        const tx = fx - ix;
        const u = tx * tx * (3 - 2 * tx);
        const x0 = ix % px;
        const x1 = (ix + 1) % px;
        const here = (lattice[row + x0] as number) * (1 - u) + (lattice[row + x1] as number) * u;
        const past = (lattice[next + x0] as number) * (1 - u) + (lattice[next + x1] as number) * u;
        out[i] = (out[i] as number) + (here * (1 - v) + past * v) * share;
      }
    }
  }
  return out;
}

/** An image of Worley noise, `cells` of them a side, 0 to 1. */
function cellular(cells: number, seed: number): Float32Array {
  const n = GROUND_SIZE;
  const points = new Float32Array(cells * cells * 2);
  for (let y = 0, at = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++, at += 2) {
      points[at] = hash(x, y, 0, seed);
      points[at + 1] = hash(x, y, 1, seed);
    }
  }
  const out = new Float32Array(n * n);
  for (let j = 0, i = 0; j < n; j++) {
    const fy = ((j + 0.5) / n) * cells;
    const iy = Math.floor(fy);
    for (let k = 0; k < n; k++, i++) {
      const fx = ((k + 0.5) / n) * cells;
      const ix = Math.floor(fx);
      let best = 1;
      for (let dy = -1; dy <= 1; dy++) {
        const row = ((iy + dy + cells) % cells) * cells;
        for (let dx = -1; dx <= 1; dx++) {
          const from = (row + ((ix + dx + cells) % cells)) * 2;
          const px = ix + dx + (points[from] as number) - fx;
          const py = iy + dy + (points[from + 1] as number) - fy;
          const d = px * px + py * py;
          if (d < best) best = d;
        }
      }
      out[i] = 1 - Math.sqrt(best);
    }
  }
  return out;
}

function groundTile(): Uint8Array<ArrayBuffer> {
  const texels = GROUND_SIZE * GROUND_SIZE;
  const out = new Uint8Array(texels * 4);
  /* Drawn out along one way, as heaps line up in streets along a wind, and billowed by cells. */
  const heaps = octaves(5, 8, 5, 211);
  const lumps = cellular(32, 241);
  const small = cellular(64, 251);
  const sheet = octaves(8, 8, 4, 239);
  const broken = cellular(16, 233);
  const tall = octaves(4, 4, 3, 227);
  const region = octaves(3, 3, 3, 229);
  for (let i = 0; i < texels; i++) {
    heaps[i] =
      (heaps[i] as number) * 0.62 + (lumps[i] as number) * 0.23 + (small[i] as number) * 0.15;
    sheet[i] = ((sheet[i] as number) + (broken[i] as number)) / 2;
    out[i * 4 + 1] = Math.round(unit((tall[i] as number) * 1.5 - 0.25) * 255);
    out[i * 4 + 2] = Math.round(unit((region[i] as number) * 1.6 - 0.3) * 255);
  }
  evenOut(heaps, out, 0);
  evenOut(sheet, out, 3);
  return out;
}

/** `data` and its smaller levels, each texel the mean of those under it. `depth` is 1 for an image. */
export function levelsOf(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  depth: number,
): Uint8Array<ArrayBuffer>[] {
  const out = [data];
  let from = data;
  let [big, deep] = [size, depth];
  while (big > 1) {
    const [half, thin] = [big >> 1, Math.max(deep >> 1, 1)];
    const to = new Uint8Array(half * half * thin * 4);
    const layers = deep > 1 ? 2 : 1;
    for (let z = 0, at = 0; z < thin; z++) {
      for (let y = 0; y < half; y++) {
        for (let x = 0; x < half; x++) {
          for (let c = 0; c < 4; c++, at++) {
            let sum = 0;
            for (let dz = 0; dz < layers; dz++) {
              const row = ((z * layers + dz) * big + y * 2) * big + x * 2;
              sum +=
                (from[row * 4 + c] as number) +
                (from[row * 4 + 4 + c] as number) +
                (from[(row + big) * 4 + c] as number) +
                (from[(row + big) * 4 + 4 + c] as number);
            }
            to[at] = Math.round(sum / (4 * layers));
          }
        }
      }
    }
    out.push(to);
    from = to;
    [big, deep] = [half, thin];
  }
  return out;
}

/**
 * Build the noise: a few hundred milliseconds of arithmetic, the same every time, so once for a game and best
 * in a worker, which can hand its buffers back without a copy.
 */
export function buildCloudNoise(): CloudNoise {
  return {
    shape: levelsOf(shapeVolume(), SHAPE_SIZE, SHAPE_SIZE),
    detail: levelsOf(detailVolume(), DETAIL_SIZE, DETAIL_SIZE),
    ground: levelsOf(groundTile(), GROUND_SIZE, 1),
  };
}
