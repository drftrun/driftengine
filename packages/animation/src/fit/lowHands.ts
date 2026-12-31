/**
 * Arms that are kept out of somebody as an arm goes, over a whole movement. One responsibility: how much of being kept off each arm takes in each picture.
 *
 * `BodyTouch.keepOff` finds the way out for a picture from the one before it, as a game has to. **Pressed deep against somebody that is back to its own shoulder**, since that is out of everybody: in a throw both hands of whoever is
 * thrown were beside their head for a third of a second, which reads as giving up. **And from one picture to the next it is on the other side of them**, where the one it was on is gone: a hand that was ahead of a chest was
 * behind it a sixtieth of a second later. Whoever fits a movement knows all of it beforehand. So a hand goes up along its own trunk by no more than a hand's breadth over where it was recorded; and round a picture in which it would leap,
 * it goes over to where it was recorded and on from there.
 *
 * What it gives up is a sleeve that is in the other for some pictures. What would make it wrong is a hand that is put up on purpose, and there it was recorded so, or is said as a hold.
 */
import { jointOf } from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';

/** How far a hand goes up for it, in metres: up to the first all of it, and never past the second. */
const [FREE, MOST] = [0.06, 0.13];
/** By how much what a hand or an elbow is kept off by changes in a sixtieth of a second as an arm goes, in metres, and by how much more it is a leap. */
const [GOES, LEAPS] = [0.05, 0.06];
/** So many times a second all of it comes or goes at the most. */
const COMES = 8;
/** So many halves tell how much of it that is. */
const HALVES = 6;

type Arm = readonly [upper: number, fore: number, hand: number];

export class LowHands {
  private readonly arms: readonly Arm[];
  private readonly neck: number;
  /** The turns of both arms as they are kept off, for every picture; how much of that each takes; and by how much its elbow and its hand are off for it. */
  private readonly kept: Float32Array;
  private readonly share: readonly [Float32Array, Float32Array];
  private readonly found: readonly [Float32Array, Float32Array];
  private readonly off: Float32Array;
  private readonly up = new Float64Array(3);

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    private readonly hips: number,
    private readonly count: number,
  ) {
    const { joints } = skeleton;
    this.neck = jointOf(joints, person.neck);
    this.arms = [person.left, person.right].map(
      ({ upperArm, forearm, hand }) =>
        [upperArm, forearm, hand].map((ref) => jointOf(joints, ref)) as unknown as Arm,
    );
    this.kept = new Float32Array(count * 24);
    this.share = [new Float32Array(count), new Float32Array(count)];
    this.found = [new Float32Array(count), new Float32Array(count)];
    this.off = new Float32Array(count * 12);
  }

  /** `pose` has its arms kept off in picture `f`, and `told` holds the turns of all joints as they were, from `o` on. Leaves the arms as they were told. */
  sees(f: number, pose: Pose, told: Float32Array, o: number): void {
    const { skeleton, up } = this;
    const { rotation } = pose;
    skeleton.applyPose(pose);
    const w = skeleton.world;
    for (let c = 0; c < 3; c += 1)
      up[c] = w[this.neck * 16 + 12 + c]! - w[this.hips * 16 + 12 + c]!;
    const tall = Math.hypot(...up) || 1;
    const high = (hand: number): number =>
      (w[hand * 16 + 12]! * up[0]! + w[hand * 16 + 13]! * up[1]! + w[hand * 16 + 14]! * up[2]!) /
      tall;
    this.arms.forEach((arm, k) => {
      const [upper, fore, hand] = arm;
      const at = (f * 2 + k) * 12;
      const to = (f * 2 + k) * 6;
      let isSame = true;
      arm.forEach((j, i) => {
        for (let c = 0; c < 4; c += 1) {
          this.kept[at + i * 4 + c] = rotation[j * 4 + c]!;
          isSame &&= Math.abs(rotation[j * 4 + c]! - told[o + j * 4 + c]!) < 1e-6;
        }
      });
      this.share[k]![f] = 1;
      this.off.fill(0, to, to + 6);
      if (isSame) return;
      const is = high(hand);
      for (let c = 0; c < 3; c += 1) {
        this.off[to + c] = w[fore * 16 + 12 + c]!;
        this.off[to + 3 + c] = w[hand * 16 + 12 + c]!;
      }
      const set = (by: number): number => {
        this.between(f, k, rotation, 0, told, o, by);
        skeleton.applyPose(pose, upper);
        return high(hand);
      };
      const was = set(0);
      for (let c = 0; c < 3; c += 1) {
        this.off[to + c]! -= w[fore * 16 + 12 + c]!;
        this.off[to + 3 + c]! -= w[hand * 16 + 12 + c]!;
      }
      const rises = is - was;
      if (rises > FREE) {
        /* By and by to the most of it, or a hand that comes up would stop dead there. */
        const wants = FREE + (MOST - FREE) * (1 - Math.exp(-(rises - FREE) / (MOST - FREE)));
        let [little, much] = [0, 1];
        for (let n = 0; n < HALVES; n += 1) {
          const half = (little + much) / 2;
          if (set(half) - was > wants) much = half;
          else little = half;
        }
        this.share[k]![f] = little;
      }
      set(0);
    });
  }

  /** How much of it each arm takes once all pictures were seen: no more than was found for each, less where it leaps, and by and by to and from there. */
  settles(rate: number): void {
    const step = COMES / rate;
    this.share.forEach((share, k) => {
      this.found[k]!.set(share);
      for (let f = 1; f < this.count; f += 1) {
        let leaps = 0;
        for (const i of [0, 3]) {
          const [a, b] = [((f - 1) * 2 + k) * 6 + i, (f * 2 + k) * 6 + i];
          leaps = Math.max(
            leaps,
            Math.hypot(...[0, 1, 2].map((c) => this.off[b + c]! - this.off[a + c]!)),
          );
        }
        const lets = Math.max(0, 1 - Math.max(0, (leaps * rate) / 60 - GOES) / LEAPS);
        share[f - 1] = Math.min(share[f - 1]!, lets);
        share[f] = Math.min(share[f]!, lets);
      }
      for (let f = 1; f < this.count; f += 1) share[f] = Math.min(share[f]!, share[f - 1]! + step);
      for (let f = this.count - 2; f >= 0; f -= 1)
        share[f] = Math.min(share[f]!, share[f + 1]! + step);
    });
  }

  /** Both arms of picture `f` as much kept off as they are to be, into `turns` from `o` on, which holds how they were told. */
  writes(f: number, turns: Float32Array, o: number): void {
    for (const k of [0, 1]) {
      /* It sets out and comes to rest by and by, to no more of it than was found. */
      const most = this.found[k]![f]!;
      const s = most > 0 ? this.share[k]![f]! / most : 0;
      this.between(f, k, turns, o, turns, o, most * s * s * (3 - 2 * s));
    }
  }

  /** An arm so much of the way from how it was told to how it is kept off. */
  private between(
    f: number,
    k: number,
    out: Float32Array,
    p: number,
    told: Float32Array,
    o: number,
    by: number,
  ): void {
    const at = (f * 2 + k) * 12;
    this.arms[k]!.forEach((j, i) => {
      let dot = 0;
      for (let c = 0; c < 4; c += 1) dot += told[o + j * 4 + c]! * this.kept[at + i * 4 + c]!;
      const sign = dot < 0 ? -1 : 1;
      let long = 0;
      for (let c = 0; c < 4; c += 1) {
        const x = told[o + j * 4 + c]! * (1 - by) + this.kept[at + i * 4 + c]! * by * sign;
        out[p + j * 4 + c] = x;
        long += x * x;
      }
      long = Math.sqrt(long) || 1;
      for (let c = 0; c < 4; c += 1) out[p + j * 4 + c]! /= long;
    });
  }
}
