/**
 * Whether somebody who holds still does. One responsibility: how suddenly each joint goes at another speed.
 *
 * What is let by of somebody who moves hides all that is wrong with somebody who does not: a knee that goes to and fro by three millimetres with every breath is seen at once on whoever stands
 * before one, and is nothing in a walk.
 */

/** How much farther a joint of somebody who holds still goes in a sixtieth of a second than in the one before, in millimetres. */
export const STIRS = 1.5;

/** By how much farther each joint goes in a sixtieth of a second than it did in the picture before, in millimetres: how suddenly it goes at another speed, which is the same number at any rate. */
export class StirWatch {
  readonly by: Float64Array;
  private readonly was: Float64Array;
  private readonly fast: Float64Array;
  private seen = 0;

  constructor(joints: number) {
    this.by = new Float64Array(joints);
    this.was = new Float64Array(joints * 3);
    this.fast = new Float64Array(joints * 3);
  }
  see(now: Float64Array, dt: number): void {
    if (!(dt > 0)) return;
    const { by, was, fast } = this;
    for (let j = 0; j < by.length; j += 1) {
      let far = 0;
      for (let c = j * 3; c < j * 3 + 3; c += 1) {
        const goes = ((now[c] as number) - (was[c] as number)) / dt;
        far += (goes - (fast[c] as number)) ** 2;
        fast[c] = goes;
        was[c] = now[c] as number;
      }
      by[j] = this.seen > 1 ? (Math.sqrt(far) * 1000) / 60 : 0;
    }
    this.seen += 1;
  }
  clear(): void {
    this.seen = 0;
  }
}
