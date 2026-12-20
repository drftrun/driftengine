/**
 * Numbers rounded to what a picture can tell apart, and arranged so that they pack: the writing side of
 * the filters `decodeMeshopt` undoes.
 *
 * **A number is a whole count of steps, and a step is a power of two.** A 24-bit count and an 8-bit power
 * come back as a 32-bit float that is exactly the one counted, so the only error is the rounding, half a
 * step, and nothing about it depends on the range of the mesh. glTF's other way, sixteen bits over each
 * mesh's own range with the rest of the number in a node's matrix, moves the edge two meshes share by
 * different amounts and opens a hairline between them, and for a skinned mesh hides the range in the
 * skeleton's inverse bind matrices, where a game that reads its joints' places off them finds another
 * skeleton. What steps give up is memory while a file is read: four bytes a number and not two.
 *
 * **A direction is two numbers on a folded square**, `ANGLE` worked out from how many bits they have.
 */

/** Counts of steps fit in 24 bits, one of them the sign. */
const MOST_STEPS = 2 ** 23 - 1;

/** The power of two to count in so that `error` is never passed: half a step is the furthest a number moves. */
export function stepPower(error: number): number {
  return Math.floor(Math.log2(error * 2));
}

/**
 * The finest power `values` can be counted in from `power` on: the one asked for, unless something is so
 * large that its count would not fit.
 */
export function fittingPower(values: Float32Array, power: number): number {
  let most = 0;
  for (let i = 0; i < values.length; i++) {
    const size = Math.abs(values[i] as number);
    if (size > most) most = size;
  }
  let up = power;
  while (most / 2 ** up > MOST_STEPS) up += 1;
  return Math.max(up, -127);
}

/** `values` in whole steps of `2 ** power`. */
export function inSteps(values: Float32Array, power: number): Int32Array {
  const each = 2 ** -power;
  const out = new Int32Array(values.length);
  for (let i = 0; i < values.length; i++) out[i] = Math.round((values[i] as number) * each);
  return out;
}

/** Counts of steps as the extension's `EXPONENTIAL` filter reads them: the power above, the count below. */
export function stepWord(steps: number, power: number): number {
  return (steps & 0xffffff) | (power << 24);
}

/**
 * The furthest a direction can turn when each of its two numbers has `bits`, in radians.
 *
 * Each number is off by at most half a step `h`. On the folded square the third moves by both of them at
 * once, so the point moves `h√(1 + 1 + 4)`, and it is never nearer the middle than 1/√3, where that is
 * seen at its widest: `h√18`. The last rounding is to sixteen bits a component, √3 halves of one.
 */
export function directionError(bits: number): number {
  const half = 0.5 / (2 ** (bits - 1) - 1);
  return half * Math.sqrt(18) + (Math.sqrt(3) * 0.5) / 32767;
}

/** A unit direction as the `OCTAHEDRAL` filter reads it: two numbers of `bits`, and what one is in them. */
export function foldDirection(
  x: number,
  y: number,
  z: number,
  bits: number,
  out: Int32Array,
  at: number,
): void {
  const one = 2 ** (bits - 1) - 1;
  const size = Math.abs(x) + Math.abs(y) + Math.abs(z);
  let u = size === 0 ? 0 : x / size;
  let v = size === 0 ? 0 : y / size;
  if (z < 0) {
    const pu = u;
    u = (1 - Math.abs(v)) * (pu >= 0 ? 1 : -1);
    v = (1 - Math.abs(pu)) * (v >= 0 ? 1 : -1);
  }
  out[at] = Math.round(u * one);
  out[at + 1] = Math.round(v * one);
}

/**
 * Whether every one of these that `used` marks is a direction of length one, near enough for a file's own
 * rounding. Only those, since a vertex no triangle names is often all zeroes and would speak for the rest.
 */
export function allUnit(values: Float32Array, width: number, used: Uint8Array): boolean {
  for (let i = 0; i < values.length; i += width) {
    if (used[i / width] === 0) continue;
    const x = values[i] as number;
    const y = values[i + 1] as number;
    const z = values[i + 2] as number;
    if (!(Math.abs(Math.sqrt(x * x + y * y + z * z) - 1) <= 1e-3)) return false;
  }
  return true;
}

/**
 * The furthest a rotation's component can move when three of them have `bits`.
 *
 * Three are stored, each off by half a step `h` of a number that is at most √½. The fourth is the largest,
 * at least a half, and is worked out from the three, whose sizes sum to 3/2 at the most: it moves by
 * `h · 3/2 ÷ 1/2`. A hundredth over for what is left out by taking the slope at one end.
 */
export function rotationError(bits: number): number {
  const half = (Math.SQRT1_2 * 0.5) / (2 ** (bits - 1) - 1);
  return half * 3.03 + 0.5 / 32767;
}

/** A unit rotation as the `QUATERNION` filter reads it: its three smaller components, and which was left out. */
export function foldRotation(
  x: number,
  y: number,
  z: number,
  w: number,
  bits: number,
  out: Int16Array,
  at: number,
): void {
  const q = [x, y, z, w];
  let largest = 0;
  for (let k = 1; k < 4; k++) {
    if (Math.abs(q[k] as number) > Math.abs(q[largest] as number)) largest = k;
  }
  const one = 2 ** (bits - 1) - 1;
  const size = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  /* A rotation and its negation are one: turned so that the one left out is above zero. */
  const scale = ((q[largest] as number) < 0 ? -1 : 1) * Math.SQRT2 * (one / size);
  for (let k = 0; k < 3; k++) {
    out[at + k] = Math.round((q[(largest + 1 + k) & 3] as number) * scale);
  }
  out[at + 3] = (one & ~3) | largest;
}

/**
 * Weights that sum to one, in whole steps of `1 / one` that still do.
 *
 * Each is rounded down and what is left over goes to the ones that lost most, so none moves by a whole step
 * and a surface is neither drawn in toward the origin nor blown out from it.
 */
export function shareSteps(weights: Float64Array, one: number, out: Int32Array, at: number): void {
  let sum = 0;
  for (let k = 0; k < weights.length; k++) sum += Math.max(0, weights[k] as number);
  if (!(sum > 0)) {
    out.fill(0, at, at + weights.length);
    return;
  }
  let left = one;
  for (let k = 0; k < weights.length; k++) {
    const exact = (Math.max(0, weights[k] as number) / sum) * one;
    const whole = Math.floor(exact);
    out[at + k] = whole;
    weights[k] = exact - whole;
    left -= whole;
  }
  for (; left > 0; left--) {
    let most = 0;
    for (let k = 1; k < weights.length; k++) {
      if ((weights[k] as number) > (weights[most] as number)) most = k;
    }
    out[at + most] = (out[at + most] as number) + 1;
    weights[most] = -1;
  }
}
