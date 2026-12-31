/**
 * The fingers of a hand that holds somebody, laid on them one by one. One responsibility: how far each is closed in every picture of a hold.
 *
 * A hand is put where its palm lies, and as it was recorded its fingers are on somebody else: straight ones stand off a neck that is thin, and went into a shoulder that is broad. **Before this a hand was lifted until the
 * deepest of them was out**, which on a chest is the tip of a finger, and its palm was in the air by three centimetres while everything said that it held.
 *
 * What it gives up is the grip that was recorded, for as long as it holds. What would make it wrong is a hand that was meant to hold by its tips.
 */
import type { Pose } from '../pose.ts';
import type { Posed } from './pairHold.ts';

export class FingersOn {
  private readonly name: string | undefined;
  private readonly many: number;
  private readonly found: Float64Array;
  /** For each picture and finger how far it is closed, and NaN where that was not asked. */
  private readonly closed: Float64Array;

  constructor(
    private readonly mine: Posed,
    private readonly other: Posed,
    private readonly parts: Uint8Array,
    hand: number,
    private readonly count: number,
  ) {
    const { touch } = mine;
    this.name = touch.names.find((one) => touch.jointsOf(one)[2] === hand);
    this.many = this.name === undefined ? 0 : touch.fingersOf(this.name);
    this.found = new Float64Array(this.many);
    this.closed = new Float64Array(count * this.many).fill(NaN);
  }

  /** Lay them on whoever is held, as both are posed in this picture. Leaves the pose with them laid. */
  asks(picture: number): void {
    const { mine, other, name } = this;
    if (name === undefined || this.many === 0) return;
    const { touch, pose } = mine;
    touch.fingersOn(
      name,
      { touch: other.touch, model: other.at, mine: mine.at },
      pose,
      this.found,
      this.parts,
    );
    this.closed.set(this.found, picture * this.many);
  }

  /** Between the pictures that were asked, and evenly from one to the next: what is under a finger changes, and no finger jumps for it. */
  settles(wide: number): void {
    const { many, count, closed } = this;
    for (let i = 0; i < many; i += 1) {
      const asked = Array.from({ length: count }, (_, f) => f).filter(
        (f) => !Number.isNaN(closed[f * many + i]),
      );
      if (asked.length === 0) return;
      const at = (f: number): number => closed[f * many + i] as number;
      const filled = Float64Array.from({ length: count }, (_, f) => {
        const next = asked.find((one) => one >= f) ?? (asked.at(-1) as number);
        const last = asked.filter((one) => one <= f).at(-1) ?? (asked[0] as number);
        return next === last
          ? at(last)
          : at(last) + ((at(next) - at(last)) * (f - last)) / (next - last);
      });
      for (let f = 0; f < count; f += 1) {
        const [a, b] = [Math.max(0, f - wide), Math.min(count - 1, f + wide)];
        let sum = 0;
        for (let k = a; k <= b; k += 1) sum += filled[k] as number;
        closed[f * many + i] = sum / (b - a + 1);
      }
    }
  }

  /** The fingers in a picture `weight` of the way from how they were recorded to how they lie. */
  lays(pose: Pose, picture: number, weight: number): void {
    const { mine, name, many, closed } = this;
    if (name === undefined || many === 0 || weight <= 0 || Number.isNaN(closed[picture * many]))
      return;
    const joints = mine.touch.fingerJoints(name);
    const was = joints.flatMap((j) => [...pose.rotation.subarray(j * 4, j * 4 + 4)]);
    mine.touch.foldFingers(name, closed.subarray(picture * many, (picture + 1) * many), pose);
    if (weight >= 1) return;
    joints.forEach((j, k) => {
      const [o, w] = [j * 4, k * 4];
      let dot = 0;
      for (let c = 0; c < 4; c += 1)
        dot += (was[w + c] as number) * (pose.rotation[o + c] as number);
      let long = 0;
      for (let c = 0; c < 4; c += 1) {
        const x =
          (was[w + c] as number) * (1 - weight) +
          (pose.rotation[o + c] as number) * weight * (dot < 0 ? -1 : 1);
        pose.rotation[o + c] = x;
        long += x * x;
      }
      long = Math.sqrt(long) || 1;
      for (let c = 0; c < 4; c += 1) pose.rotation[o + c] = (pose.rotation[o + c] as number) / long;
    });
  }
}
