/**
 * Where cloth is drawn, whose steps are not a picture's.
 *
 * Between the ends of its last step, as anything of a fixed step is, it is up to a whole step behind, and the body it hangs on is drawn at its newest
 * pose: 5 cm apart at 3 m a second, with a step of a sixtieth at sixty pictures a second, so a shirt came through the coat over it in every quick
 * turn. So each particle is carried on by how far its skin has gone since the moment that is drawn.
 *
 * **As far as it went along with it in that step, and no farther.** A pinned one goes all the way and is on its body to the last bit; a hem that lies on
 * the floor lies there still, though whoever wears it falls on. What that gives up is the one step in which something is stopped, or in which
 * it comes to its max distance while it lies there, which may be drawn as if it was not held. **And no farther from its skin than its max distance**, which the solver keeps to at the end of a step and a picture at
 * every moment of it; but not where that step ended farther off, since what a garment is kept out of has the last word, and a floor holds a hem up.
 *
 * `clothPublish` in core's `clothSolve.wgsl.ts` is the same arithmetic for the device.
 */

/**
 * One over how much of its skin's way a particle has to have gone to be carried all of it: half. Steps take two pictures and three in turn at rates
 * that are no multiple of theirs, and cloth that is kept near its skin is a little behind in one and ahead in the next.
 */
const GOES_ALONG = 2;
/** So small a way of the skin's is none, in metres squared: a tenth of a millimetre. */
const STILL = 1e-8;

/** What a step leaves for it: where each particle and its skin were as it began and as it ended, three floats each. */
export interface ClothDrawn {
  readonly start: Float32Array;
  readonly end: Float32Array;
  readonly skinStart: Float32Array;
  readonly skinEnd: Float32Array;
}

/** Whether a step ended no farther from its skin than it may be, but for rounding. */
function isWithin(end: Float32Array, skinEnd: Float32Array, at: number, limit: number): boolean {
  const x = (end[at] as number) - (skinEnd[at] as number);
  const y = (end[at + 1] as number) - (skinEnd[at + 1] as number);
  const z = (end[at + 2] as number) - (skinEnd[at + 2] as number);
  return x * x + y * y + z * z <= limit * limit * 1.001 + STILL;
}

/** Every particle at `alpha` of the last step, carried on to where the skin is `now`, into `out`. */
export function drawCarried(
  { start, end, skinStart, skinEnd }: ClothDrawn,
  now: Float32Array,
  inverseMass: Float32Array,
  maxDistance: Float32Array | null,
  scale: number,
  alpha: number,
  out: Float32Array,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    const at = i * 3;
    const ax = start[at] as number;
    const ay = start[at + 1] as number;
    const az = start[at + 2] as number;
    const mx = (end[at] as number) - ax;
    const my = (end[at + 1] as number) - ay;
    const mz = (end[at + 2] as number) - az;
    const sx = skinStart[at] as number;
    const sy = skinStart[at + 1] as number;
    const sz = skinStart[at + 2] as number;
    const dx = (skinEnd[at] as number) - sx;
    const dy = (skinEnd[at + 1] as number) - sy;
    const dz = (skinEnd[at + 2] as number) - sz;
    let along = 1;
    if ((inverseMass[i] as number) !== 0) {
      const way =
        (GOES_ALONG * (mx * dx + my * dy + mz * dz)) / (dx * dx + dy * dy + dz * dz + STILL);
      along = way < 0 ? 0 : way > 1 ? 1 : way;
    }
    const nx = now[at] as number;
    const ny = now[at + 1] as number;
    const nz = now[at + 2] as number;
    /* From where its skin is. */
    let x = ax + mx * alpha + (nx - sx - dx * alpha) * along - nx;
    let y = ay + my * alpha + (ny - sy - dy * alpha) * along - ny;
    let z = az + mz * alpha + (nz - sz - dz * alpha) * along - nz;
    const limit = maxDistance === null ? Infinity : (maxDistance[i] as number) * scale;
    const far2 = x * x + y * y + z * z;
    if (far2 > limit * limit && isWithin(end, skinEnd, at, limit)) {
      const back = limit / Math.sqrt(far2);
      x *= back;
      y *= back;
      z *= back;
    }
    out[at] = nx + x;
    out[at + 1] = ny + y;
    out[at + 2] = nz + z;
  }
}
