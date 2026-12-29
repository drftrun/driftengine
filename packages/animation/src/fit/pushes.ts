/**
 * What pushes on a body, brought up its joints: a push on a hand is a turn asked of the wrist, the elbow, the shoulder and the back, of each as far as it
 * is from where it pushes. It is how a hand that is in a hip comes to be answered by a whole body and not by an arm.
 *
 * All of it in the model, of the pose `standIn` read last. Pushes here are how much worse things get that way, so whoever goes by them goes against them.
 */
import type { Joint } from '@driftengine/drft';

import { places, turns } from '../alive/standing.ts';

/** What pushes on each joint of a body: the push, and what it turns about the middle of the model. */
export class Pushes {
  private readonly force: Float64Array;
  private readonly turn: Float64Array;

  constructor(private readonly joints: readonly Joint[]) {
    this.force = new Float64Array(joints.length * 3);
    this.turn = new Float64Array(joints.length * 3);
  }

  clear(): void {
    this.force.fill(0);
    this.turn.fill(0);
  }

  /** A push at a place that goes with a joint. */
  push(joint: number, px: number, py: number, pz: number, x: number, y: number, z: number): void {
    const { force, turn } = this;
    const o = joint * 3;
    force[o] = (force[o] as number) + x;
    force[o + 1] = (force[o + 1] as number) + y;
    force[o + 2] = (force[o + 2] as number) + z;
    turn[o] = (turn[o] as number) + py * z - pz * y;
    turn[o + 1] = (turn[o + 1] as number) + pz * x - px * z;
    turn[o + 2] = (turn[o + 2] as number) + px * y - py * x;
  }

  /** A turn that is asked of a joint and of whatever it hangs from. */
  twist(joint: number, x: number, y: number, z: number): void {
    const { turn } = this;
    const o = joint * 3;
    turn[o] = (turn[o] as number) + x;
    turn[o + 1] = (turn[o + 1] as number) + y;
    turn[o + 2] = (turn[o + 2] as number) + z;
  }

  /** Bring all of it up: after this each joint has what pushes on it and on everything that hangs from it. */
  gather(): void {
    const { joints, force, turn } = this;
    for (let j = joints.length - 1; j > 0; j -= 1) {
      const { parent } = joints[j] as Joint;
      if (parent < 0) continue;
      for (let c = 0; c < 3; c += 1) {
        force[parent * 3 + c] = (force[parent * 3 + c] as number) + (force[j * 3 + c] as number);
        turn[parent * 3 + c] = (turn[parent * 3 + c] as number) + (turn[j * 3 + c] as number);
      }
    }
  }

  /** What is asked of where a joint is, once it is gathered. */
  moves(joint: number, out: Float64Array, at: number): void {
    for (let c = 0; c < 3; c += 1) out[at + c] = this.force[joint * 3 + c] as number;
  }

  /**
   * What is asked of how a joint is turned, once it is gathered: as it is told, by a line and how far about it that is `by`, on top of how it was. Added to
   * `out`. A turn of a turn is not the sum of both, which is what the last lines are for.
   */
  turns(joint: number, by: Float64Array, at: number, out: Float64Array): void {
    const { force, turn } = this;
    const o = joint * 3;
    const px = places[o] as number;
    const py = places[o + 1] as number;
    const pz = places[o + 2] as number;
    const fx = force[o] as number;
    const fy = force[o + 1] as number;
    const fz = force[o + 2] as number;
    const tx = (turn[o] as number) - (py * fz - pz * fy);
    const ty = (turn[o + 1] as number) - (pz * fx - px * fz);
    const tz = (turn[o + 2] as number) - (px * fy - py * fx);
    /* Told in the joint itself: turned back by how it stands. */
    const qx = -(turns[joint * 4] as number);
    const qy = -(turns[joint * 4 + 1] as number);
    const qz = -(turns[joint * 4 + 2] as number);
    const qw = turns[joint * 4 + 3] as number;
    const ax = 2 * (qy * tz - qz * ty);
    const ay = 2 * (qz * tx - qx * tz);
    const az = 2 * (qx * ty - qy * tx);
    const lx = tx + qw * ax + qy * az - qz * ay;
    const ly = ty + qw * ay + qz * ax - qx * az;
    const lz = tz + qw * az + qx * ay - qy * ax;
    const dx = by[at] as number;
    const dy = by[at + 1] as number;
    const dz = by[at + 2] as number;
    const long2 = dx * dx + dy * dy + dz * dz;
    const long = Math.sqrt(long2);
    const a = long2 > 1e-8 ? (1 - Math.cos(long)) / long2 : 0.5;
    const b = long2 > 1e-8 ? (long - Math.sin(long)) / (long2 * long) : 1 / 6;
    const cx = dy * lz - dz * ly;
    const cy = dz * lx - dx * lz;
    const cz = dx * ly - dy * lx;
    out[at] = (out[at] as number) + lx + a * cx + b * (dy * cz - dz * cy);
    out[at + 1] = (out[at + 1] as number) + ly + a * cy + b * (dz * cx - dx * cz);
    out[at + 2] = (out[at + 2] as number) + lz + a * cz + b * (dx * cy - dy * cx);
  }
}

/** A turn told by a line and how far about it, on top of another, four numbers: `was · exp(by)`. */
export function turnedBy(
  was: ArrayLike<number>,
  from: number,
  by: Float64Array,
  at: number,
  out: Float32Array | Float64Array,
  to: number,
): void {
  const x = by[at] as number;
  const y = by[at + 1] as number;
  const z = by[at + 2] as number;
  const long = Math.sqrt(x * x + y * y + z * z);
  const s = long > 1e-6 ? Math.sin(long / 2) / long : 0.5;
  const bx = x * s;
  const by_ = y * s;
  const bz = z * s;
  const bw = Math.cos(long / 2);
  const ax = was[from] as number;
  const ay = was[from + 1] as number;
  const az = was[from + 2] as number;
  const aw = was[from + 3] as number;
  out[to] = aw * bx + ax * bw + ay * bz - az * by_;
  out[to + 1] = aw * by_ - ax * bz + ay * bw + az * bx;
  out[to + 2] = aw * bz + ax * by_ - ay * bx + az * bw;
  out[to + 3] = aw * bw - ax * bx - ay * by_ - az * bz;
}
