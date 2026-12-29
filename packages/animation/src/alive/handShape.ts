/** What a hand is as it was built: where its joints are, which way its palm looks and each finger points, and which of those is the thumb. Leaves the skeleton as built read, by `standIn`. */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { GripHand } from './grip.ts';
import { jointOf, places, standIn } from './standing.ts';
import { dot, unit } from './threes.ts';

export interface HandShape {
  /** Its joint, and each finger's from the hand out. */
  readonly h: number;
  readonly rows: readonly (readonly number[])[];
  /** Where it is, which way its palm looks, and which way each finger points, all in the model. */
  readonly middle: Float64Array;
  readonly looks: Float64Array;
  readonly ways: readonly Float64Array[];
  readonly isThumb: readonly boolean[];
}

export function handShape(
  joints: readonly Joint[],
  rest: Pose,
  { hand, palm, fingers }: GripHand,
): HandShape {
  const h = jointOf(joints, hand);
  const rows = fingers.map((row) => row.map((ref) => jointOf(joints, ref)));
  standIn(joints, rest);
  const at = (j: number): Float64Array => places.slice(j * 3, j * 3 + 3);
  const looks = Float64Array.from([palm[0] as number, palm[1] as number, palm[2] as number]);
  unit(looks);
  const middle = at(h);
  /* The one that points farthest off from the rest is the thumb. */
  const ways = rows.map((row) => {
    /* One joint for all of them points on from the hand. */
    const from = row.length > 1 ? at(row[0] as number) : middle;
    const way = at(row.at(-1) as number).map((x, c) => x - (from[c] as number));
    unit(way);
    return way;
  });
  const mean = new Float64Array(3);
  for (const way of ways)
    for (let c = 0; c < 3; c += 1) mean[c] = (mean[c] as number) + (way[c] as number);
  unit(mean);
  const near = ways.map((way) => dot(way, mean));
  const least = Math.min(...near);
  const isThumb = rows.map((_, f) => rows.length > 1 && near[f] === least && least < 0.9);
  return { h, rows, middle, looks, ways, isThumb };
}
