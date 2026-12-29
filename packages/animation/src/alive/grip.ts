/**
 * A hand shut round a thing: each finger closes by itself, joint after joint, until it touches.
 *
 * It is found once for each thing that is held, when a game loads, and laid over whatever the fingers do from then on. **A joint stops where what it moves touches**, and those after it go on: so a
 * finger lies along a thick handle and goes right round a thin one, and the little finger that is past the end of it shuts. With nothing in it a hand is a fist.
 *
 * What it gives up is the hand itself, which is where it is put: a thing that is not in a palm is not taken into it. What would make it wrong is one that fingers go into, a cup by its ear, whose grip is
 * better posed by hand and kept in the same way: `new Grip`.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { JointRef } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turns,
  within,
  withinInto,
} from './standing.ts';
import { cross, dot, unit } from './threes.ts';

/** How far a place is from the outside of a thing, in metres and less than nought in it, told in the hand: from its joint, as it was built. */
export type Thing = (x: number, y: number, z: number) => number;

/** A thing that is round about a line: a handle, a rail, a rope, and a ball where both ends are one. */
export function barOf(from: ArrayLike<number>, to: ArrayLike<number>, thick: number): Thing {
  const [ax, ay, az] = [from[0] as number, from[1] as number, from[2] as number];
  const [bx, by, bz] = [(to[0] as number) - ax, (to[1] as number) - ay, (to[2] as number) - az];
  const long = Math.max(bx * bx + by * by + bz * bz, 1e-12);
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / long));
    return Math.hypot(x - ax - bx * t, y - ay - by * t, z - az - bz * t) - thick;
  };
}

/** Which joints are a hand's: `personHands` has them, with `tip` for `hand`. */
export interface GripHand {
  readonly hand: JointRef;
  /** Which way its palm looks in the model as it was built. */
  readonly palm: ArrayLike<number>;
  /** Each finger's joints, from the hand out, and the thumb's among them. */
  readonly fingers: readonly (readonly JointRef[])[];
}
/** How thick the fingers are, and how far each joint of them closes where nothing stops it. */
export interface GripOptions {
  /** How thick a finger is about its bones, in metres. 0.008 unless said. */
  readonly thick?: number;
  /** How far each joint of a finger closes at most, in degrees, from the hand out, and each of a thumb. */
  readonly closes?: readonly number[];
  readonly thumb?: readonly number[];
}

/** A hand as it is round something: how each joint of its fingers is turned. */
export class Grip {
  /** `turned` has four numbers for each joint of each finger, one finger after the other. */
  constructor(
    readonly fingers: readonly (readonly number[])[],
    readonly turned: Float32Array,
  ) {}

  /** Lays it over a pose by `weight`, all of its fingers or the one that is named by its place among them. */
  apply({ rotation }: Pose, weight: number, finger = -1): void {
    const share = within(weight, 0, 1);
    if (share <= 0) return;
    let k = 0;
    for (let f = 0; f < this.fingers.length; f += 1) {
      const joints = this.fingers[f] as readonly number[];
      for (let i = 0; i < joints.length; i += 1, k += 4) {
        if (finger >= 0 && f !== finger) continue;
        const o = (joints[i] as number) * 4;
        let same = 0;
        for (let c = 0; c < 4; c += 1)
          same += (rotation[o + c] as number) * (this.turned[k + c] as number);
        const side = same < 0 ? -share : share;
        let long = 0;
        for (let c = 0; c < 4; c += 1) {
          const v =
            (rotation[o + c] as number) * (1 - share) + (this.turned[k + c] as number) * side;
          rotation[o + c] = v;
          long += v * v;
        }
        long = Math.sqrt(long) || 1;
        for (let c = 0; c < 4; c += 1) rotation[o + c] = (rotation[o + c] as number) / long;
      }
    }
  }
}

const CLOSES = [88, 105, 70];
const THUMB = [42, 48, 60];
/** By how much a finger closes at a time, in parts of all it does, and how far along each bone it is asked where it is. */
const STEPS = 90;
/** How far each joint of one opens at most that is in the thing as the hand was built, in degrees. */
const OPENS = 40;
const ALONG = [0.35, 0.7, 1];

/** The grip of a hand on a thing that is in it, or a fist where that is null. `rest` is the skeleton as it was built, the hand open. */
export function gripOn(
  joints: readonly Joint[],
  rest: Pose,
  { hand, palm, fingers }: GripHand,
  thing: Thing | null,
  { thick = 0.008, closes = CLOSES, thumb = THUMB }: GripOptions = {},
): Grip {
  const h = jointOf(joints, hand);
  const rows = fingers.map((row) => row.map((ref) => jointOf(joints, ref)));
  standIn(joints, rest);
  const at = (j: number): Float64Array => places.slice(j * 3, j * 3 + 3);
  const looks = Float64Array.from([palm[0] as number, palm[1] as number, palm[2] as number]);
  unit(looks);
  const less = (a: Float64Array, b: Float64Array): Float64Array =>
    a.map((x, c) => x - (b[c] as number));
  const middle = at(h);
  /* The one that points farthest off from the rest is the thumb. */
  const ways = rows.map((row) => {
    /* One joint for all of them points on from the hand. */
    const way = less(at(row.at(-1) as number), row.length > 1 ? at(row[0] as number) : middle);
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
  /* Where a thumb comes to: before the palm, half way out to where the fingers begin. */
  const before = new Float64Array(3);
  const others = rows.filter((_, f) => !isThumb[f]);
  for (const row of others) {
    const begins = at(row[0] as number);
    for (let c = 0; c < 3; c += 1)
      before[c] =
        (before[c] as number) +
        ((begins[c] as number) * 0.75 + (middle[c] as number) * 0.25) / others.length;
  }
  for (let c = 0; c < 3; c += 1) before[c] = (before[c] as number) + (looks[c] as number) * 0.03;

  const turned = new Float32Array(rows.reduce((sum, row) => sum + row.length, 0) * 4);
  let k = 0;
  rows.forEach((row, f) => {
    const way = ways[f] as Float64Array;
    const to = isThumb[f] === true ? less(before, at(row[0] as number)) : looks;
    const axis = new Float64Array(3);
    cross(way, to, axis);
    unit(axis);
    const most = row.map(
      (_, i) => (((isThumb[f] === true ? thumb : closes)[Math.min(i, 2)] ?? 60) * Math.PI) / 180,
    );
    const shut = closed(row, axis, most, h, thing, thick);
    row.forEach((j) => {
      const { parent } = joints[j] as Joint;
      const up = shut.get(parent) ?? turns.slice(parent * 4, parent * 4 + 4);
      withinInto(turned, k, up, 0, shut.get(j) as Float64Array, 0);
      k += 4;
    });
  });
  return new Grip(rows, turned);
}

/** One finger closed about an axis of the model until it touches: how each of its joints is turned in the model then. */
function closed(
  row: readonly number[],
  axis: Float64Array,
  most: readonly number[],
  hand: number,
  thing: Thing | null,
  thick: number,
): ReadonlyMap<number, Float64Array> {
  const built = row.map((j) => places.slice(j * 3, j * 3 + 3));
  const own = row.map((j) => turns.slice(j * 4, j * 4 + 4));
  /* A last bone as long as the one before it, but for its nail. */
  const last = built.length - 1;
  const from = places.slice(hand * 3, hand * 3 + 3);
  const before = (last > 0 ? built[last - 1] : from) as Float64Array;
  const end = (built[last] as Float64Array).map((x, c) => x + (x - (before[c] as number)) * 0.8);
  const angles = row.map(() => 0);
  const stopped = row.map(() => false);
  const q = new Float64Array(4);
  const seen = [...built, end].map((p) => p.slice());
  /** Where every joint is with the angles there are. */
  const pose = (): void => {
    let sum = 0;
    for (let i = 0; i < row.length; i += 1) {
      sum += angles[i] as number;
      aboutInto(q, 0, axis[0] as number, axis[1] as number, axis[2] as number, sum);
      const [a, b] = [built[i] as Float64Array, (built[i + 1] ?? end) as Float64Array];
      const bone = b.map((x, c) => x - (a[c] as number));
      const [x, y, z, w] = q as unknown as [number, number, number, number];
      const t = [
        2 * (y * (bone[2] as number) - z * (bone[1] as number)),
        2 * (z * (bone[0] as number) - x * (bone[2] as number)),
        2 * (x * (bone[1] as number) - y * (bone[0] as number)),
      ] as [number, number, number];
      const to = [
        (bone[0] as number) + w * t[0] + y * t[2] - z * t[1],
        (bone[1] as number) + w * t[1] + z * t[0] - x * t[2],
        (bone[2] as number) + w * t[2] + x * t[1] - y * t[0],
      ];
      for (let c = 0; c < 3; c += 1)
        (seen[i + 1] as Float64Array)[c] =
          ((seen[i] as Float64Array)[c] as number) + (to[c] as number);
    }
  };
  /** The first bone that is in it, or −1. */
  const touches = (): number => {
    if (thing === null) return -1;
    for (let i = 0; i < row.length; i += 1)
      for (const t of ALONG) {
        const [a, b] = [seen[i] as Float64Array, seen[i + 1] as Float64Array];
        const p = [0, 1, 2].map(
          (c) => (a[c] as number) + ((b[c] as number) - (a[c] as number)) * t - (from[c] as number),
        ) as [number, number, number];
        if (thing(...p) < thick) return i;
      }
    return -1;
  };
  pose();
  /* One that is in it as the hand was built opens first. */
  for (let step = 1; step <= OPENS && touches() >= 0; step += 1) {
    angles.fill((-step * Math.PI) / 180);
    pose();
  }
  if (touches() < 0)
    for (let step = 0; step < STEPS; step += 1) {
      if (stopped.every((is) => is)) break;
      const was = angles.slice();
      for (let i = 0; i < row.length; i += 1)
        if (stopped[i] === false)
          angles[i] = Math.min(
            most[i] as number,
            (angles[i] as number) + (most[i] as number) / STEPS,
          );
      pose();
      const bone = touches();
      if (bone < 0) continue;
      /* What moves that bone goes no farther, and what comes after it does. */
      for (let i = 0; i <= bone; i += 1) {
        angles[i] = was[i] as number;
        stopped[i] = true;
      }
      pose();
    }
  const of = new Map<number, Float64Array>();
  let sum = 0;
  row.forEach((j, i) => {
    sum += angles[i] as number;
    aboutInto(q, 0, axis[0] as number, axis[1] as number, axis[2] as number, sum);
    const out = new Float64Array(4);
    joinInto(out, 0, q, 0, own[i] as Float64Array, 0);
    of.set(j, out);
  });
  return of;
}
