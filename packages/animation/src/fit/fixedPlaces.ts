/**
 * How a few places of a body are moved all at once by turning what they hang from, and by the least of it: a wrist that is a finger's breadth from where it has to be, or a
 * wrist and the knuckles of the same hand.
 *
 * How far a place goes as each joint turns is read off `Pushes`, which knows that for everything else here: a push of one along each axis, brought up the joints. That is
 * three walks up a skeleton for each place, and is why this is for a build. In a running game `ArmReach` does it for one arm.
 */
import type { Joint } from '@driftengine/drft';

import { places } from '../alive/standing.ts';
import { Pushes } from './pushes.ts';

/** What keeps an arm that is all but straight from being thrown for the last hair of the way, in square metres a square radian. */
const CALM = 2e-6;

export class FixedPlaces {
  private readonly pushes: Pushes;
  private readonly wide: number;
  /** Three rows for each place that is asked for just now: how far it goes along each axis as each joint turns about each of its own. */
  private readonly rows: Float64Array;
  private readonly square: Float64Array;
  private readonly asked: Float64Array;
  private readonly unturned: Float64Array;

  /** `kept` are the joints whose places these are, `gives` those that may turn for it, what a radian of each costs, and the line each folds about if it is a hinge. */
  constructor(
    joints: readonly Joint[],
    readonly kept: readonly number[],
    private readonly gives: readonly number[],
    private readonly costs: readonly number[],
    private readonly lines: readonly (readonly number[] | null)[],
  ) {
    this.pushes = new Pushes(joints);
    this.wide = gives.length * 3;
    const most = kept.length * 3;
    this.rows = new Float64Array(most * this.wide);
    this.square = new Float64Array(most * most);
    this.asked = new Float64Array(most);
    this.unturned = new Float64Array(this.wide);
  }

  /**
   * The least turns that take every place as far as `way` says, three numbers each, of the pose `standIn` read last, into `out`: right for a short way, and nearer for a
   * long one. `much` says which are asked for at all.
   */
  turnsFor(way: Float64Array, much: ArrayLike<number>, out: Float64Array): void {
    const { asked, wide, rows, costs } = this;
    const count = this.look(way, much);
    this.solve(count);
    out.fill(0);
    for (let r = 0; r < count; r += 1)
      for (let i = 0; i < wide; i += 1)
        out[i] = (out[i] as number) + (asked[r] as number) * (rows[r * wide + i] as number);
    for (let i = 0; i < wide; i += 1) out[i] = (out[i] as number) / (costs[(i / 3) | 0] as number);
  }

  /** How each place that is asked for goes, and how far it is to. Answers how many rows that is. */
  private look(way: Float64Array, much: ArrayLike<number>): number {
    const { kept, gives, lines, pushes, rows, asked, wide, unturned } = this;
    let count = 0;
    rows.fill(0);
    for (let k = 0; k < kept.length; k += 1) {
      if (!((much[k] as number) > 0)) continue;
      const joint = kept[k] as number;
      const o = joint * 3;
      const [x, y, z] = [places[o] as number, places[o + 1] as number, places[o + 2] as number];
      for (let axis = 0; axis < 3; axis += 1) {
        const row = rows.subarray(count * wide, (count + 1) * wide);
        asked[count] = way[k * 3 + axis] as number;
        count += 1;
        pushes.clear();
        pushes.push(joint, x, y, z, axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0);
        pushes.gather();
        for (let g = 0; g < gives.length; g += 1) {
          pushes.turns(gives[g] as number, unturned, g * 3, row);
          const line = lines[g] ?? null;
          if (line === null) continue;
          const along = line.reduce((sum, v, c) => sum + v * (row[g * 3 + c] as number), 0);
          for (let c = 0; c < 3; c += 1) row[g * 3 + c] = along * (line[c] as number);
        }
      }
    }
    return count;
  }

  /** What each row has to be taken of for all of them together to come to `asked`, in its place: by Cholesky, since it is a square of its own rows. */
  private solve(count: number): void {
    const { rows, wide, costs, square: m, asked } = this;
    for (let a = 0; a < count; a += 1)
      for (let b = 0; b <= a; b += 1) {
        let sum = a === b ? CALM : 0;
        for (let i = 0; i < wide; i += 1)
          sum +=
            ((rows[a * wide + i] as number) * (rows[b * wide + i] as number)) /
            (costs[(i / 3) | 0] as number);
        for (let i = 0; i < b; i += 1)
          sum -= (m[a * count + i] as number) * (m[b * count + i] as number);
        m[a * count + b] =
          a === b ? Math.sqrt(Math.max(sum, CALM)) : sum / (m[b * count + b] as number);
      }
    for (let a = 0; a < count; a += 1) {
      let sum = asked[a] as number;
      for (let i = 0; i < a; i += 1) sum -= (m[a * count + i] as number) * (asked[i] as number);
      asked[a] = sum / (m[a * count + a] as number);
    }
    for (let a = count - 1; a >= 0; a -= 1) {
      let sum = asked[a] as number;
      for (let i = a + 1; i < count; i += 1)
        sum -= (m[i * count + a] as number) * (asked[i] as number);
      asked[a] = sum / (m[a * count + a] as number);
    }
  }
}
