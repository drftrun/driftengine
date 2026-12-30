/**
 * BC7 blocks made from pixels: what a desktop's card samples, at one byte a texel where RGBA costs four.
 *
 * **In one of the format's eight modes, the sixth**: two colours with their alpha for the sixteen texels of a block and sixteen steps between them, which is the finest line the format has and holds colour, a cutout, a normal and a
 * roughness alike. What it gives up is a block with three far colours in it, a red letter on a blue and white sign, which the modes with two and three lines keep apart and this one lays on one: a little colour runs along such an
 * edge, for four texels, and so does one where two channels rise in two directions at once. What would make that wrong is a picture of small coloured print, and that is a picture to leave unpacked (`pack: false`).
 *
 * The line is the longest way through the block's colours, found by repeated multiplication with their covariance; its ends are fitted once to the steps that were chosen, which is where most of what a first guess loses comes back.
 * Texels past the edge of a level smaller than a block repeat the last row and column. Allocates the blocks it returns, once a level.
 */

/** How far along a line each of its sixteen steps is, in sixty-fourths. */
const STEPS = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64] as const;

const texels = new Float64Array(64);
const mean = new Float64Array(4);
const axis = new Float64Array(4);
const next = new Float64Array(4);
const spread = new Float64Array(16);
const ends = new Float64Array(8);
const line = new Int32Array(8);
const best = new Int32Array(8);
const chosen = new Uint8Array(16);
const bestChosen = new Uint8Array(16);
const palette = new Float64Array(64);

/** `rgba` at `width` by `height` as blocks of four by four, sixteen bytes each. */
export function encodeBc7(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const across = Math.ceil(width / 4);
  const down = Math.ceil(height / 4);
  const out = new Uint8Array(across * down * 16);
  for (let by = 0; by < down; by += 1)
    for (let bx = 0; bx < across; bx += 1) {
      for (let y = 0; y < 4; y += 1) {
        const row = Math.min(by * 4 + y, height - 1) * width;
        for (let x = 0; x < 4; x += 1) {
          const from = (row + Math.min(bx * 4 + x, width - 1)) * 4;
          const to = (y * 4 + x) * 4;
          for (let c = 0; c < 4; c += 1) texels[to + c] = rgba[from + c] as number;
        }
      }
      encodeBlock(out, (by * across + bx) * 16);
    }
  return out;
}

function encodeBlock(out: Uint8Array, at: number): void {
  longestWay();
  let error = fit();
  best.set(line);
  bestChosen.set(chosen);
  /* The ends that suit the steps as they were chosen, and the steps again for those. */
  if (error > 0 && refit()) {
    const again = fit();
    if (again < error) {
      error = again;
      best.set(line);
      bestChosen.set(chosen);
    }
  }
  write(out, at);
}

/** The two ends of the line through the block's colours, in `ends`. */
function longestWay(): void {
  mean.fill(0);
  for (let i = 0; i < 64; i += 1)
    mean[i & 3] = (mean[i & 3] as number) + (texels[i] as number) / 16;
  spread.fill(0);
  for (let t = 0; t < 16; t += 1)
    for (let a = 0; a < 4; a += 1) {
      const da = (texels[t * 4 + a] as number) - (mean[a] as number);
      for (let b = a; b < 4; b += 1)
        spread[a * 4 + b] =
          (spread[a * 4 + b] as number) +
          da * ((texels[t * 4 + b] as number) - (mean[b] as number));
    }
  for (let a = 1; a < 4; a += 1)
    for (let b = 0; b < a; b += 1) spread[a * 4 + b] = spread[b * 4 + a] as number;
  /* Begun from the row that has the most in it: a fixed start can stand square to the answer and find nothing. */
  let widest = 0;
  for (let a = 1; a < 4; a += 1)
    if ((spread[a * 5] as number) > (spread[widest * 5] as number)) widest = a;
  for (let a = 0; a < 4; a += 1) axis[a] = spread[widest * 4 + a] as number;
  for (let turn = 0; turn < 6; turn += 1) {
    let most = 0;
    for (let a = 0; a < 4; a += 1) {
      let sum = 0;
      for (let b = 0; b < 4; b += 1) sum += (spread[a * 4 + b] as number) * (axis[b] as number);
      next[a] = sum;
      most = Math.max(most, Math.abs(sum));
    }
    if (most < 1e-9) break;
    for (let a = 0; a < 4; a += 1) axis[a] = (next[a] as number) / most;
  }
  let long = 0;
  for (let a = 0; a < 4; a += 1) long += (axis[a] as number) ** 2;
  let low = 0;
  let high = 0;
  if (long > 1e-12)
    for (let t = 0; t < 16; t += 1) {
      let along = 0;
      for (let a = 0; a < 4; a += 1)
        along += ((texels[t * 4 + a] as number) - (mean[a] as number)) * (axis[a] as number);
      along /= long;
      low = Math.min(low, along);
      high = Math.max(high, along);
    }
  for (let a = 0; a < 4; a += 1) {
    ends[a] = (mean[a] as number) + (axis[a] as number) * low;
    ends[4 + a] = (mean[a] as number) + (axis[a] as number) * high;
  }
}

/** Round the ends to what a block can hold, choose each texel's step, and answer how far off it all is. */
function fit(): number {
  for (let end = 0; end < 2; end += 1) {
    /* Seven bits a channel and one below them that all four share: whichever of the two is nearer. */
    let nearest = Infinity;
    let shared = 0;
    for (let bit = 0; bit < 2; bit += 1) {
      let off = 0;
      for (let c = 0; c < 4; c += 1) {
        const value = ends[end * 4 + c] as number;
        off += (value - sevenBits(value, bit) * 2 - bit) ** 2;
      }
      if (off < nearest) {
        nearest = off;
        shared = bit;
      }
    }
    for (let c = 0; c < 4; c += 1)
      line[end * 4 + c] = sevenBits(ends[end * 4 + c] as number, shared) * 2 + shared;
  }
  let long = 0;
  for (let c = 0; c < 4; c += 1) long += ((line[4 + c] as number) - (line[c] as number)) ** 2;
  for (let s = 0; s < 16; s += 1)
    for (let c = 0; c < 4; c += 1)
      palette[s * 4 + c] =
        ((64 - (STEPS[s] as number)) * (line[c] as number) +
          (STEPS[s] as number) * (line[4 + c] as number) +
          32) >>
        6;
  let error = 0;
  for (let t = 0; t < 16; t += 1) {
    let along = 0;
    if (long > 0)
      for (let c = 0; c < 4; c += 1)
        along +=
          ((texels[t * 4 + c] as number) - (line[c] as number)) *
          ((line[4 + c] as number) - (line[c] as number));
    const guess = long > 0 ? Math.max(0, Math.min(15, Math.round((along / long) * 15))) : 0;
    let nearest = Infinity;
    for (let s = Math.max(0, guess - 1); s <= Math.min(15, guess + 1); s += 1) {
      let off = 0;
      for (let c = 0; c < 4; c += 1)
        off += ((texels[t * 4 + c] as number) - (palette[s * 4 + c] as number)) ** 2;
      if (off < nearest) {
        nearest = off;
        chosen[t] = s;
      }
    }
    error += nearest;
  }
  return error;
}

const sevenBits = (value: number, shared: number): number =>
  Math.max(0, Math.min(127, Math.round((value - shared) / 2)));

/** The ends that leave the least error for the steps in `chosen`. False where all took the same one, which says nothing of two ends. */
function refit(): boolean {
  let aa = 0;
  let ab = 0;
  let bb = 0;
  next.fill(0);
  axis.fill(0);
  for (let t = 0; t < 16; t += 1) {
    const b = (STEPS[chosen[t] as number] as number) / 64;
    const a = 1 - b;
    aa += a * a;
    ab += a * b;
    bb += b * b;
    for (let c = 0; c < 4; c += 1) {
      next[c] = (next[c] as number) + a * (texels[t * 4 + c] as number);
      axis[c] = (axis[c] as number) + b * (texels[t * 4 + c] as number);
    }
  }
  const whole = aa * bb - ab * ab;
  if (Math.abs(whole) < 1e-6) return false;
  for (let c = 0; c < 4; c += 1) {
    const [p, q] = [next[c] as number, axis[c] as number];
    ends[c] = Math.max(0, Math.min(255, (bb * p - ab * q) / whole));
    ends[4 + c] = Math.max(0, Math.min(255, (aa * q - ab * p) / whole));
  }
  return true;
}

let bitAt = 0;
function put(out: Uint8Array, at: number, value: number, bits: number): void {
  for (let i = 0; i < bits; i += 1, bitAt += 1)
    if ((value >> i) & 1)
      out[at + (bitAt >> 3)] = (out[at + (bitAt >> 3)] as number) | (1 << (bitAt & 7));
}

function write(out: Uint8Array, at: number): void {
  /* The first texel's step is written without its highest bit, so it has to be under eight: the ends change places where it is not. */
  const isTurned = (bestChosen[0] as number) > 7;
  const [from, to] = isTurned ? [4, 0] : [0, 4];
  bitAt = 0;
  put(out, at, 1 << 6, 7);
  for (let c = 0; c < 4; c += 1) {
    put(out, at, (best[from + c] as number) >> 1, 7);
    put(out, at, (best[to + c] as number) >> 1, 7);
  }
  put(out, at, (best[from] as number) & 1, 1);
  put(out, at, (best[to] as number) & 1, 1);
  for (let t = 0; t < 16; t += 1) {
    const step = bestChosen[t] as number;
    put(out, at, isTurned ? 15 - step : step, t === 0 ? 3 : 4);
  }
}
