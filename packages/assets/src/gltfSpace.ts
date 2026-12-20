/**
 * The three loops over every vertex that reading a glTF comes to, each a function of its own.
 *
 * **Apart from the reader, and the reason is when they are fast.** A model is read once, so most of these
 * loops' lives are spent before a compiler has looked at them, and one inside a function of five hundred
 * lines waits for all five hundred. Out here a character of 300,000 vertices opens in two thirds of the
 * time, the first time, which is the time a player waits.
 */

/** `positions` through a matrix, in place. */
export function placePoints(positions: Float32Array, world: readonly number[]): void {
  const m = Float64Array.from(world);
  const [a, b, c] = [m[0] as number, m[1] as number, m[2] as number];
  const [d, e, f] = [m[4] as number, m[5] as number, m[6] as number];
  const [g, h, i] = [m[8] as number, m[9] as number, m[10] as number];
  const [tx, ty, tz] = [m[12] as number, m[13] as number, m[14] as number];
  for (let at = 0; at + 2 < positions.length; at += 3) {
    const x = positions[at] as number;
    const y = positions[at + 1] as number;
    const z = positions[at + 2] as number;
    positions[at] = a * x + d * y + g * z + tx;
    positions[at + 1] = b * x + e * y + h * z + ty;
    positions[at + 2] = c * x + f * y + i * z + tz;
  }
}

/** Directions through a nine-number matrix and back to length one, in place: `width` numbers apart, three of them turned. */
export function placeDirections(values: Float32Array, width: number, nm: readonly number[]): void {
  const m = Float64Array.from(nm);
  const [a, b, c] = [m[0] as number, m[1] as number, m[2] as number];
  const [d, e, f] = [m[3] as number, m[4] as number, m[5] as number];
  const [g, h, i] = [m[6] as number, m[7] as number, m[8] as number];
  for (let at = 0; at + 2 < values.length; at += width) {
    const x = values[at] as number;
    const y = values[at + 1] as number;
    const z = values[at + 2] as number;
    const tx = a * x + d * y + g * z;
    const ty = b * x + e * y + h * z;
    const tz = c * x + f * y + i * z;
    const length = Math.hypot(tx, ty, tz);
    if (length <= 1e-8) continue;
    values[at] = tx / length;
    values[at + 1] = ty / length;
    values[at + 2] = tz / length;
  }
}

/** One shape's moves laid among the others, every shape of a vertex side by side. */
export function interleave(
  deltas: Float32Array,
  out: Float32Array,
  shape: number,
  shapes: number,
): void {
  for (let from = 0, to = shape * 3; from + 2 < deltas.length; from += 3, to += shapes * 3) {
    out[to] = deltas[from] as number;
    out[to + 1] = deltas[from + 1] as number;
    out[to + 2] = deltas[from + 2] as number;
  }
}
