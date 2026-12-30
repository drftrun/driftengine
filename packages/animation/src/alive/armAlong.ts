/**
 * An arm on a body that leans: its hand goes along with what it is at, and its elbow gives.
 *
 * Turned with the shoulder alone, a hand on a hip slides up and down it as the two come nearer to each other, and one that hangs is in the hip
 * that comes out beside it. So a hand near the hips goes with the pelvis, one near the chest with the chest, and one that is out in the room
 * a part of the way, since whoever holds something up holds it there. One that hangs lower than the hips is beside a thigh, which goes less and less
 * far the farther down it is: the feet stay, so under hips that go over to one leg the other thigh swings out.
 *
 * What it gives up is a hand that is near a hip by chance, on its way past: for that long it goes with the hip as well.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { apartOf, smooth } from './footing.ts';
import type { SideJoints } from './standing.ts';
import {
  joinInto,
  jointOf,
  ontoInto,
  places,
  turnInto,
  turnOfAxis,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** How near a hand is to be at something, in legs: from here on not at all, and from here on altogether. */
const [FREE, AT] = [0.6, 0.44];
/** How far up from the hips to the neck a hand still is on the hips, and from where on it is on the chest. A waist is held up by the hips under it. */
const [WAIST, RIBS] = [0.45, 0.55];
/** How far under the joint of its hip a hand is altogether beside the thigh, in legs. */
const THIGH = 0.12;
/** How much a hand in the room goes along with the chest. */
const CARRIED = 0.6;

const work = new Float64Array(12);
const goal = new Float64Array(3);
const spot = new Float64Array(3);
const by = new Float64Array(4);

/** What the pelvis or the chest did: where it was, where it is, and what it was turned by, as an axis as long as its angle. */
export interface Went {
  readonly was: Float64Array;
  readonly at: Float64Array;
  readonly by: Float64Array;
}
export const createWent = (): Went => ({
  was: new Float64Array(3),
  at: new Float64Array(3),
  by: new Float64Array(3),
});

/** One arm of a body that leans. */
export class ArmAlong {
  private readonly upper: number;
  private readonly fore: number;
  private readonly hand: number;
  private readonly above: number;
  private readonly thigh: number;
  /** Where the hand was and how it was turned, and how much it is at anything, and at the hips and not the chest. */
  private readonly place = new Float64Array(3);
  private readonly turn = new Float64Array(4);
  private near = 0;
  private low = 0;
  /** Where the joint of the hip beside it was, how much of it is beside that thigh, and how far down that it is, in legs. */
  private readonly hip = new Float64Array(3);
  private hung = 0;
  private down = 0;
  /** How far it was from the shoulder. */
  private own = 0;

  constructor(
    joints: readonly Joint[],
    side: SideJoints,
    private readonly hips: number,
    private readonly thighs: readonly [number, number],
    private readonly neck: number,
  ) {
    this.upper = jointOf(joints, side.upperArm);
    this.fore = jointOf(joints, side.forearm);
    this.hand = jointOf(joints, side.hand);
    this.above = (joints[this.upper] as Joint).parent;
    this.thigh = jointOf(joints, side.thigh);
  }

  /** Take the arm of the pose that was read, before anything of it leans. `long` is how long a leg of theirs is. */
  take(chest: number, long: number): void {
    const { hand, hips, thighs, neck, upper } = this;
    for (let c = 0; c < 3; c += 1) this.place[c] = places[hand * 3 + c] as number;
    for (let c = 0; c < 4; c += 1) this.turn[c] = turns[hand * 4 + c] as number;
    const low = Math.min(from(hand, hips, thighs[0]), from(hand, hips, thighs[1])) / long;
    const high = Math.min(from(hand, chest, neck), from(hand, neck, upper)) / long;
    this.near = smooth((FREE - Math.min(low, high)) / (FREE - AT));
    this.low = 1 - smooth((this.up() - WAIST) / (RIBS - WAIST));
    for (let c = 0; c < 3; c += 1) this.hip[c] = places[this.thigh * 3 + c] as number;
    this.own = from(hand, upper, upper);
    this.down = within(((this.hip[1] as number) - (this.place[1] as number)) / long, 0, 1);
    this.hung = smooth(this.down / THIGH);
  }

  /** How far up the hand is, from the hips at 0 to the neck at 1. */
  private up(): number {
    const h = this.hips * 3;
    const n = this.neck * 3;
    const a = this.hand * 3;
    let along = 0;
    let long = 0;
    for (let c = 0; c < 3; c += 1) {
      const way = (places[n + c] as number) - (places[h + c] as number);
      along += way * ((places[a + c] as number) - (places[h + c] as number));
      long += way * way;
    }
    return along / Math.max(1e-9, long);
  }

  /** Bend the arm of the pose that was read anew so that its hand is where what it is at has taken it, as much of that as `much`. */
  step(pose: Pose, pelvis: Went, chest: Went): void {
    const { near, low, place, upper, fore, hand } = this;
    const beside = near * low * this.hung;
    const p = near * low - beside;
    const q = near * (1 - low) + (1 - near) * CARRIED;
    goal.fill(0);
    carried(place, pelvis, p);
    carried(place, chest, q);
    const stays = (1 - near) * (1 - CARRIED);
    for (let c = 0; c < 3; c += 1) {
      const went = (places[this.thigh * 3 + c] as number) - (this.hip[c] as number);
      goal[c] =
        (goal[c] as number) +
        (place[c] as number) * (stays + beside) +
        went * (1 - this.down) * beside;
    }
    turnOfAxis(
      by,
      0,
      (pelvis.by[0] as number) * p + (chest.by[0] as number) * q,
      (pelvis.by[1] as number) * p + (chest.by[1] as number) * q,
      (pelvis.by[2] as number) * p + (chest.by[2] as number) * q,
    );
    joinInto(work, 8, by, 0, this.turn, 0);

    const s = upper * 3;
    const e = fore * 3;
    const h = hand * 3;
    const sx = places[s] as number;
    const sy = places[s + 1] as number;
    const sz = places[s + 2] as number;
    const ux = (places[e] as number) - sx;
    const uy = (places[e + 1] as number) - sy;
    const uz = (places[e + 2] as number) - sz;
    const fx = (places[h] as number) - (places[e] as number);
    const fy = (places[h + 1] as number) - (places[e + 1] as number);
    const fz = (places[h + 2] as number) - (places[e + 2] as number);
    const a = Math.sqrt(ux * ux + uy * uy + uz * uz);
    const b = Math.sqrt(fx * fx + fy * fy + fz * fz);
    let wx = (goal[0] as number) - sx;
    let wy = (goal[1] as number) - sy;
    let wz = (goal[2] as number) - sz;
    const far = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1;
    wx /= far;
    wy /= far;
    wz /= far;
    /*
     * An arm that hangs out straight has nothing to give, and is not bent the other way to find some. What it has left from how it was posed it gives slower and slower: at a corner there, an elbow went from nothing to a hand's breadth out as fast as a trunk leans.
     */
    const left = Math.max(1e-6, (a + b) * 0.9995 - this.own);
    const more = far - this.own;
    const d = Math.max(
      more > 0 ? this.own + left * (1 - Math.exp(-more / left)) : far,
      Math.abs(a - b) + 1e-6,
    );
    let px = ux - fx;
    let py = uy - fy;
    let pz = uz - fz;
    const along = px * wx + py * wy + pz * wz;
    px -= wx * along;
    py -= wy * along;
    pz -= wz * along;
    const wide = Math.sqrt(px * px + py * py + pz * pz) || 1;
    const up = (a * a + d * d - b * b) / (2 * d);
    const out = Math.sqrt(Math.max(0, a * a - up * up)) / wide;
    const ex = wx * up + px * out;
    const ey = wy * up + py * out;
    const ez = wz * up + pz * out;
    ontoInto(work, 0, ux, uy, uz, ex, ey, ez);
    joinInto(work, 0, work, 0, turns, upper * 4);
    ontoInto(work, 4, fx, fy, fz, wx * d - ex, wy * d - ey, wz * d - ez);
    joinInto(work, 4, work, 4, turns, fore * 4);
    if (this.above >= 0) withinInto(pose.rotation, upper * 4, turns, this.above * 4, work, 0);
    else for (let c = 0; c < 4; c += 1) pose.rotation[upper * 4 + c] = work[c] as number;
    withinInto(pose.rotation, fore * 4, work, 0, work, 4);
    withinInto(pose.rotation, hand * 4, work, 4, work, 8);
  }
}

/** Where a place is taken by what something did, added to `goal` as much as `share` says. */
function carried(place: Float64Array, { was, at, by: turned }: Went, share: number): void {
  if (share === 0) return;
  turnOfAxis(by, 0, turned[0] as number, turned[1] as number, turned[2] as number);
  turnInto(
    spot,
    0,
    by,
    0,
    (place[0] as number) - (was[0] as number),
    (place[1] as number) - (was[1] as number),
    (place[2] as number) - (was[2] as number),
  );
  for (let c = 0; c < 3; c += 1)
    goal[c] = (goal[c] as number) + ((spot[c] as number) + (at[c] as number)) * share;
}

/** How far a joint is from the line between two others, in the pose that was read. */
function from(joint: number, a: number, b: number): number {
  const long = apartOf(a, b);
  if (long < 1e-6) return apartOf(joint, a);
  let along = 0;
  for (let c = 0; c < 3; c += 1)
    along +=
      ((places[joint * 3 + c] as number) - (places[a * 3 + c] as number)) *
      ((places[b * 3 + c] as number) - (places[a * 3 + c] as number));
  const t = within(along / (long * long), 0, 1);
  let sum = 0;
  for (let c = 0; c < 3; c += 1) {
    const on =
      (places[a * 3 + c] as number) +
      ((places[b * 3 + c] as number) - (places[a * 3 + c] as number)) * t;
    sum += ((places[joint * 3 + c] as number) - on) ** 2;
  }
  return Math.sqrt(sum);
}
