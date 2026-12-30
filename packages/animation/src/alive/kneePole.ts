/**
 * Where a knee or an elbow points, for a limb that is sent somewhere: where it is in the pose there is now, and of what its first bone faces only as much as the limb is straight.
 *
 * **One source.** Told from the pose while a movement goes on and from straight ahead of the body while a foot is sent, a knee is in two places, and in the picture where the one takes over from the other it goes a hand's breadth. So it is always read off the pose, whatever was mixed into that. A limb that is all but straight has its middle on the line between its ends, which says nothing, and over the last seven centimetres to there what its first bone faces comes in, more and more and without a corner at either end.
 *
 * What it gives up is a knee that is put right: one that is posed turned in stays turned in. For one to point somewhere else, say where with a pole of your own.
 */
import type { Skeleton } from '../skeleton.ts';
import { smooth } from './footing.ts';

/** So far off the line between its ends, for each metre of the limb, its middle says all of it: seven centimetres of a leg of 0.8. */
const SAYS = 0.0875;
const ON = new Float64Array(3);
const FACES = new Float64Array(3);

/**
 * Where the middle of a limb is to point, in the model, into `out`: as far out as the limb is long. `fold` is which way it folds, told in its first bone, as a knee does ahead of its thigh. The skeleton is in the pose that is asked about.
 */
export function kneePole(
  { world }: Pick<Skeleton, 'world'>,
  root: number,
  mid: number,
  tip: number,
  fold: ArrayLike<number>,
  out: Float64Array | Float32Array,
): void {
  const [r, m, t] = [root * 16 + 12, mid * 16 + 12, tip * 16 + 12];
  let long2 = 0;
  let along = 0;
  let upper = 0;
  let lower = 0;
  for (let c = 0; c < 3; c += 1) {
    const way = (world[t + c] as number) - (world[r + c] as number);
    const to = (world[m + c] as number) - (world[r + c] as number);
    const on = (world[t + c] as number) - (world[m + c] as number);
    long2 += way * way;
    along += way * to;
    upper += to * to;
    lower += on * on;
  }
  const long = Math.sqrt(upper) + Math.sqrt(lower);
  const share = along / Math.max(1e-12, long2);
  let off2 = 0;
  let across = 0;
  for (let c = 0; c < 3; c += 1) {
    const way = (world[t + c] as number) - (world[r + c] as number);
    ON[c] = (world[m + c] as number) - (world[r + c] as number) - way * share;
    off2 += (ON[c] as number) ** 2;
    const o = root * 16 + c;
    FACES[c] =
      (world[o] as number) * (fold[0] as number) +
      (world[o + 4] as number) * (fold[1] as number) +
      (world[o + 8] as number) * (fold[2] as number);
    across += (FACES[c] as number) * way;
  }
  let faces2 = 0;
  for (let c = 0; c < 3; c += 1) {
    const way = (world[t + c] as number) - (world[r + c] as number);
    FACES[c] = (FACES[c] as number) - (way * across) / Math.max(1e-12, long2);
    faces2 += (FACES[c] as number) ** 2;
  }
  const off = Math.sqrt(off2);
  const faces = Math.sqrt(faces2);
  const says = smooth(off / (SAYS * long));
  for (let c = 0; c < 3; c += 1) {
    const way = (world[t + c] as number) - (world[r + c] as number);
    out[c] =
      (world[r + c] as number) +
      way * 0.5 +
      long *
        ((off > 1e-9 ? ((ON[c] as number) / off) * says : 0) +
          (faces > 1e-9 ? ((FACES[c] as number) / faces) * (1 - says) : 0));
  }
}
