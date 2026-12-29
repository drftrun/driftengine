/**
 * How suddenly each joint's turn changes from one picture to the next, in degrees: how far it is from where it would be had it gone on turning as it did.
 *
 * A knee that spins once about its own shin moves no joint and is on nobody's list of places, and it is what is seen first. A runner's knee does five or six degrees of this and a body at rest none; a joint that is told something else in one picture does
 * thirty and more.
 *
 * What it gives up is a joint that turns evenly the wrong way, which is what limits are for. What would make it wrong is a rate that changes from picture to picture by half: it goes by how long each was.
 */
const DEGREES = 180 / Math.PI;

export class TurnWatch {
  /** Of every joint, for the picture last seen. Nought until three were. */
  readonly jumps: Float64Array;
  private readonly was: Float64Array;
  /** The turn from the picture before, about each axis, in degrees. */
  private readonly spin: Float64Array;
  private seen = 0;
  private lastSec = 0;

  constructor(count: number) {
    this.jumps = new Float64Array(count);
    this.was = new Float64Array(count * 4);
    this.spin = new Float64Array(count * 3);
  }

  see(rotation: ArrayLike<number>, dtSec: number): void {
    const { jumps, was, spin } = this;
    for (let j = 0; j < jumps.length; j += 1) {
      const o = j * 4;
      const [x, y, z, w] = [rotation[o], rotation[o + 1], rotation[o + 2], rotation[o + 3]] as [
        number,
        number,
        number,
        number,
      ];
      if (this.seen > 0) {
        /* The one before undone, and then this one. */
        const [a, b, c, d] = [-was[o]!, -was[o + 1]!, -was[o + 2]!, was[o + 3]!];
        let vx = d * x + w * a + b * z - c * y;
        let vy = d * y + w * b + c * x - a * z;
        let vz = d * z + w * c + a * y - b * x;
        let half = d * w - a * x - b * y - c * z;
        if (half < 0) [vx, vy, vz, half] = [-vx, -vy, -vz, -half];
        const s = Math.sqrt(vx * vx + vy * vy + vz * vz);
        const by = s < 1e-12 ? 0 : (2 * Math.atan2(s, half) * DEGREES) / s;
        const on = dtSec / Math.max(this.lastSec, 1e-6);
        const [px, py, pz] = [spin[j * 3]! * on, spin[j * 3 + 1]! * on, spin[j * 3 + 2]! * on];
        spin[j * 3] = vx * by;
        spin[j * 3 + 1] = vy * by;
        spin[j * 3 + 2] = vz * by;
        jumps[j] = this.seen > 1 ? Math.hypot(vx * by - px, vy * by - py, vz * by - pz) : 0;
      }
      was[o] = x;
      was[o + 1] = y;
      was[o + 2] = z;
      was[o + 3] = w;
    }
    this.seen += 1;
    this.lastSec = dtSec;
  }

  clear(): void {
    this.seen = 0;
    this.jumps.fill(0);
  }
}
