/**
 * Nothing of a body in the ground, by its flesh and what it wears and not by its joints.
 *
 * A movement may be made so, and then it is mixed with another, bent by a blow and put somewhere: a boot, a knee or a pack goes through the
 * floor for a dozen pictures, and a whole back does where somebody lies. So at the very end the body is looked at as it will be drawn, and
 * what is too low comes up **by what carries it**: a trunk or a knee with all of the body, the feet that stand staying where they are; a hand by
 * its own arm; toes by their ankle first, and only then by the leg. Lifted whole by its lowest finger, a body comes out of the arms of
 * whoever holds it.
 *
 * What it gives up is flesh that spreads: what lies on the ground presses in by `GIVES` and is not flattened. What would make it wrong is an
 * outline that was made of somebody else, or of a skeleton whose twist helpers are counted for themselves: `parts` is for those.
 */
import type { Joint } from '@driftengine/drft';

import { readTwoBone, solveTwoBone } from '../ik.ts';
import { sizeOf } from '../ikMath.ts';
import type { Weighted } from '../checkSkin.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { Settling, overBy, settle } from '../settling.ts';
import { centre, inWorld, size, spot, standAt } from './bodyPlace.ts';
import type { LegJoints } from './legBend.ts';
import { smooth } from './footing.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  moveInto,
  ontoInto,
  places,
  standIn,
  trunkOf,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';
import type { GroundAt } from './unevenGround.ts';

/** For each joint what sticks out farthest of what it holds, every way, three numbers each and told in the joint. Nothing for one that holds nothing. */
export type Outline = readonly ArrayLike<number>[];

/** Which joints are parts of the body whose outline is made. */
export interface OutlineOptions {
  /** The joints that are parts of a body; what any other holds goes with the one it hangs from. All of them unless said. */
  readonly parts?: readonly number[];
  /** What each joint hangs from, which `parts` is told by. */
  readonly parents?: ArrayLike<number>;
}

/** Ways to look at a body from, more or less evenly all round. */
const WAYS = Array.from({ length: 60 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 60;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r] as const;
});

/**
 * The outline of a body, out of the meshes it is dressed in as they are bound: each place goes with the part that holds most of it. Made
 * once, where a character is loaded, or beforehand.
 */
export function bodyOutline(
  meshes: readonly (Weighted & { readonly positions: ArrayLike<number> })[],
  inverseBind: ArrayLike<number>,
  { parts, parents }: OutlineOptions = {},
): Outline {
  const count = inverseBind.length / 16;
  const isPart = parts === undefined ? null : new Set(parts);
  const partOf = Array.from({ length: count }, (_, joint) => {
    for (let up = joint; up >= 0 && isPart !== null; up = parents?.[up] ?? -1)
      if (isPart.has(up)) return up;
    return joint;
  });
  const far = Array.from({ length: count }, () => new Float64Array(WAYS.length).fill(-Infinity));
  const found = Array.from({ length: count }, () => new Float64Array(WAYS.length * 3));
  const share = new Float64Array(count);
  for (const { positions, joints, weights, joints2, weights2 } of meshes) {
    if (joints === undefined || weights === undefined)
      throw new Error(
        'bodyOutline: a mesh of it is held by no joint, so no part of it goes with any',
      );
    for (let v = 0; v < positions.length / 3; v += 1) {
      share.fill(0);
      let most = 0;
      for (let lane = 0; lane < 8; lane += 1) {
        const j = (lane < 4 ? joints : joints2)?.[v * 4 + (lane % 4)] ?? 0;
        const w = (lane < 4 ? weights : weights2)?.[v * 4 + (lane % 4)] ?? 0;
        const part = partOf[j] as number;
        if (w > 0) share[part] = (share[part] as number) + w;
        if ((share[part] as number) > (share[most] as number)) most = part;
      }
      const m = most * 16;
      const [x, y, z] = [0, 1, 2].map((c) => positions[v * 3 + c] as number) as [
        number,
        number,
        number,
      ];
      const at = [0, 1, 2].map(
        (c) =>
          (inverseBind[m + c] as number) * x +
          (inverseBind[m + 4 + c] as number) * y +
          (inverseBind[m + 8 + c] as number) * z +
          (inverseBind[m + 12 + c] as number),
      ) as [number, number, number];
      WAYS.forEach((way, k) => {
        const out = at[0] * way[0] + at[1] * way[1] + at[2] * way[2];
        if (out <= (far[most]?.[k] as number)) return;
        (far[most] as Float64Array)[k] = out;
        found[most]?.set(at, k * 3);
      });
    }
  }
  return found.map((points, j) => {
    if (far[j]?.[0] === -Infinity) return new Float32Array(0);
    const once = new Map<string, readonly number[]>();
    for (let k = 0; k < WAYS.length; k += 1) {
      const p = [...points.subarray(k * 3, k * 3 + 3)];
      once.set(p.join(), p);
    }
    return new Float32Array([...once.values()].flat());
  });
}

/** How far something may press into the ground, in metres for legs of 0.8: flesh and leather give. */
const GIVES = 0.012;
/** So little is not worth another look. */
const LITTLE = 5e-4;
/** A leg that comes up can take its own knee down a little, and that is seen the second time. */
const ROUNDS = 3;
/** How far toes are pulled up in one look, and from how far ahead of the ankle that is worth doing, in metres. */
const TIPS = 0.3;
const TOES = 0.05;
/** In so many looks along a sole the ground goes up by a step where it is so much higher in one than in the one before, in metres: no slope anybody walks does. */
const LOOKS = 5;
const RISES = 0.05;
/** From how far to every side of them it is told how the ground lies. */
const ABOUT = 0.3;
/** So much may any place be off that line, in metres, and from there to twice as much it is a slope less and less. */
const EVEN = 0.012;
/** How soon a foot is out of what it was in, in radians a second. */
const OUT = 24;
/** So little is nothing, in metres. */
const NOTHING = 1e-6;
/** How many numbers its ends are, and from where on those of the hands. */
const [HANDS, ENDS] = [12, 18];
/** A knee that is higher than this over the ground, in metres, is not on it. */
const KNEELS = 0.2;
/** And over so much to either side of that it is so less and less. */
const FADES = 0.05;
const FLAT: GroundAt = () => 0;

interface Leg extends LegJoints {
  readonly knee: readonly number[];
  readonly sole: readonly number[];
}
interface Arm {
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  readonly hand: readonly number[];
}

const turned = new Float64Array(4);
const place = new Float64Array(3);
const goal = new Float64Array(3);
const pole = new Float64Array(3);
const tilt = new Float64Array(4);

/** One body, held over whatever it is on. */
export class OverGround {
  private readonly joints: readonly Joint[];
  private readonly hips: number;
  private readonly trunk: readonly number[];
  private readonly legs: readonly Leg[];
  private readonly arms: readonly Arm[];
  /** Where the lowest place that was found is, from the body, and which joint has it. */
  private readonly low = new Float64Array(3);
  private ground: GroundAt = FLAT;
  private gives = GIVES;
  private acrossX = 0;
  private acrossZ = 0;
  private readonly feet = new Float64Array(12);
  /** Where its feet and hands were before anything was done, where they were put, and how far they are on the way there. How much all of it came up, in its own metres. And how its joints were turned. */
  private readonly were = new Float64Array(ENDS);
  private readonly now = new Float64Array(ENDS);
  private readonly out = new Settling(ENDS);
  private up = 0;
  private readonly was: Float32Array;
  private readonly ends: readonly number[];

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    private readonly outline: Outline,
  ) {
    const { joints } = skeleton;
    this.joints = joints;
    this.was = new Float32Array(joints.length * 4);
    this.hips = trunkOf(joints, person).hips;
    const holds = (joint: number): boolean => (outline[joint]?.length ?? 0) > 0;
    const under = (top: number): number[] =>
      joints.flatMap((_, j) => {
        for (let up = j; up >= 0; up = (joints[up] as Joint).parent) if (up === top) return [j];
        return [];
      });
    const sides = [person.left, person.right];
    this.legs = sides.map((side) => {
      const leg = legOf(joints, side);
      const sole = under(leg.foot);
      return {
        ...leg,
        knee: under(leg.shin).filter((j) => holds(j) && !sole.includes(j)),
        sole: sole.filter(holds),
      };
    });
    this.arms = sides.map(({ upperArm, forearm, hand }) => {
      const mid = jointOf(joints, forearm);
      return {
        root: jointOf(joints, upperArm),
        mid,
        tip: jointOf(joints, hand),
        hand: under(mid).filter(holds),
      };
    });
    this.ends = [
      ...this.legs.flatMap(({ toe, foot }) => [toe, foot]),
      ...this.arms.map(({ tip }) => tip),
    ];
    const own = new Set([
      ...this.legs.flatMap((l) => under(l.shin)),
      ...this.arms.flatMap((a) => under(a.mid)),
    ]);
    this.trunk = joints.flatMap((_, j) => (holds(j) && !own.has(j) ? [j] : []));
  }

  /**
   * Brings up whatever of a pose is in the ground: last of all, after `UnevenGround` where there is one. `at` is where the body is, as a
   * matrix of one size every way, and the ground is a floor at its place unless `ground` says otherwise. Answers whether it changed the
   * pose, which it leaves as it was to the last bit where nothing was.
   *
   * With `dtSec`, how long it is since the last picture, a foot or a hand comes out as something that has weight and not all at once. **A toe that is a centimetre past the edge of a step is a whole step under the stone over it**: brought up by all
   * of that it was a hand's breadth higher in the next picture. What that costs is a tip that is seen in a step for a twentieth of a second.
   */
  hold(pose: Pose, at: ArrayLike<number>, ground?: GroundAt, dtSec = Infinity): boolean {
    standAt(at);
    const floor = centre[1] as number;
    this.ground = ground ?? ((): number => floor);
    this.lies();
    standIn(this.joints, pose);
    this.gives = GIVES * size;
    const eases = dtSec < Infinity;
    if (eases) {
      this.reads(this.were);
      this.was.set(pose.rotation);
      this.up = 0;
    }
    let isAny = false;
    for (let round = 0; round < ROUNDS; round += 1) {
      if (!this.once(pose)) break;
      isAny = true;
    }
    if (eases) isAny = this.comes(pose, dtSec);
    if (isAny) this.skeleton.applyPose(pose);
    return isAny;
  }

  /** Nothing of it is on its way out of anything. */
  forget(): void {
    this.out.put(0);
  }

  /** Where both feet are, the ball and then the ankle of each, and both hands, of the pose that was read last. */
  private reads(into: Float64Array): void {
    let o = 0;
    for (const j of this.ends)
      for (let c = 0; c < 3; c += 1) into[o++] = places[j * 3 + c] as number;
  }

  /**
   * Each foot and each hand on its way to where it was put just now, from rest and never past it, beside what all of the body came up by, which it does at once. A limb is bent to where its end is by then out of the pose there was, so there is one way out and not one while it is on it and another once it is there. Whether anything is off where it was.
   */
  private comes(pose: Pose, dtSec: number): boolean {
    const { now, were, out } = this;
    standIn(this.joints, pose);
    this.reads(now);
    for (let k = 0; k < ENDS; k += 1) {
      if (k % 3 === 1) were[k] = (were[k] as number) + this.up;
      settle(out.is, out.goes, k, (now[k] as number) - (were[k] as number), OUT, dtSec);
    }
    pose.rotation.set(this.was);
    if (out.isAt(0, NOTHING)) return this.up > 0;
    standIn(this.joints, pose);
    for (let i = 0; i < 2; i += 1) {
      const b = i * 6;
      if (!this.isOff(b) && !this.isOff(b + 3)) continue;
      for (let c = 0; c < 3; c += 1) {
        ball[c] = (were[b + c] as number) + (out.is[b + c] as number);
        ankle[c] = (were[b + 3 + c] as number) + (out.is[b + 3 + c] as number);
      }
      /* Its sole laid over by as much as its ankle goes about its ball. */
      ontoInto(
        tilt,
        0,
        (were[b + 3] as number) - (were[b] as number),
        (were[b + 4] as number) - (were[b + 1] as number),
        (were[b + 5] as number) - (were[b + 2] as number),
        (ankle[0] as number) - (ball[0] as number),
        (ankle[1] as number) - (ball[1] as number),
        (ankle[2] as number) - (ball[2] as number),
      );
      bendLeg(this.legs[i] as Leg, pose, 0, tilt);
    }
    for (let i = 0; i < 2; i += 1) {
      const o = HANDS + i * 3;
      if (!this.isOff(o)) continue;
      const { root, mid, tip } = this.arms[i] as Arm;
      this.skeleton.applyPose(pose);
      readTwoBone(this.skeleton, root, mid, tip, goal, pole);
      for (let c = 0; c < 3; c += 1) goal[c] = (were[o + c] as number) + (out.is[o + c] as number);
      solveTwoBone(this.skeleton, pose, root, mid, tip, goal, pole);
    }
    standIn(this.joints, pose);
    return true;
  }

  /** Whether an end is on its way anywhere. */
  private isOff(o: number): boolean {
    const { is } = this.out;
    let far = 0;
    for (let c = 0; c < 3; c += 1) far += Math.abs(is[o + c] as number);
    return far > NOTHING;
  }

  /**
   * How much a leg may lie or kneel on what is under it, 0 to 1, by how high its knee is. **A shin that touches the edge of the step behind as they go down carries nobody**, and all of the body was up by a hand's breadth for it from one picture to the next. What that gives up is a calf that is seen to brush an edge.
   */
  private kneels({ shin }: Leg): number {
    const o = shin * 3;
    inWorld(places[o] as number, places[o + 1] as number, places[o + 2] as number);
    const y = spot[1] as number;
    const high = (y - this.ground(spot[0] as number, spot[2] as number, y + size)) / size;
    /* Where there is no ground under it nothing says that it does not. */
    return high === high ? smooth((KNEELS + FADES - high) / (2 * FADES)) : 1;
  }

  private once(pose: Pose): boolean {
    let isAny = false;
    let deep = this.under(this.trunk) - this.gives;
    for (const leg of this.legs) {
      const share = this.kneels(leg);
      if (share > 0) deep = Math.max(deep, (this.under(leg.knee) - this.gives) * share);
    }
    /* From a little before it presses in as far as it may, so that nobody is up by any of it all at once. */
    const up = overBy(deep, LITTLE * size);
    if (up > 0) {
      isAny = true;
      this.up += up / size;
      /* Feet that stand go on standing where they stood, and one that was in the ground does not go back into it. */
      this.legs.forEach((leg, i) => {
        const deep = Math.max(0, this.under(leg.sole) - this.gives) / size;
        for (let c = 0; c < 3; c += 1) {
          this.feet[i * 6 + c] = (places[leg.toe * 3 + c] as number) + (c === 1 ? deep : 0);
          this.feet[i * 6 + 3 + c] = (places[leg.foot * 3 + c] as number) + (c === 1 ? deep : 0);
        }
      });
      moveInto(pose, this.joints, this.hips, 0, up / size, 0);
      standIn(this.joints, pose);
      this.legs.forEach((leg, i) => {
        for (let c = 0; c < 3; c += 1) {
          ball[c] = this.feet[i * 6 + c] as number;
          ankle[c] = this.feet[i * 6 + 3 + c] as number;
        }
        bendLeg(leg, pose, 0);
      });
      standIn(this.joints, pose);
    }
    for (const leg of this.legs) {
      if (this.under(leg.sole) - this.gives <= LITTLE) continue;
      isAny = true;
      this.tipped(leg, pose);
      const deep = this.under(leg.sole) - this.gives;
      if (deep <= LITTLE) continue;
      for (let c = 0; c < 3; c += 1) {
        ball[c] = (places[leg.toe * 3 + c] as number) + (c === 1 ? deep / size : 0);
        ankle[c] = (places[leg.foot * 3 + c] as number) + (c === 1 ? deep / size : 0);
      }
      bendLeg(leg, pose, 0);
      standIn(this.joints, pose);
    }
    for (const arm of this.arms) {
      for (let k = 0; k < 4; k += 1) {
        const deep = this.under(arm.hand) - this.gives;
        if (deep <= LITTLE) break;
        isAny = true;
        this.skeleton.applyPose(pose);
        readTwoBone(this.skeleton, arm.root, arm.mid, arm.tip, goal, pole);
        /* A forearm that comes up at the wrist comes up less nearer the elbow. */
        goal[1] = (goal[1] as number) + (deep * 1.25) / size;
        solveTwoBone(this.skeleton, pose, arm.root, arm.mid, arm.tip, goal, pole);
        standIn(this.joints, pose);
      }
    }
    return isAny;
  }

  /** How the ground lies about them, from their left to their right and from behind them to ahead, where that is a slope. On a stair a sole lies level on a tread, and what goes up is only the edges of those. */
  private lies(): void {
    this.acrossX = this.steep(1, 0);
    this.acrossZ = this.steep(0, 1);
  }
  /** How steep it is one way, over a pace of it, where it goes up evenly: every place on that way is where the line from its one end to the other is. Nought where it does not, and where there is none. */
  private steep(x: number, z: number): number {
    const over = (by: number): number => {
      inWorld(x * by, 0, z * by);
      return this.ground(spot[0] as number, spot[2] as number, (spot[1] as number) + size);
    };
    const [first, last] = [over(-ABOUT), over(ABOUT)];
    let off = 0;
    for (let k = 1; k < 6; k += 1)
      off = Math.max(off, Math.abs(over(ABOUT * (k / 3 - 1)) - first - ((last - first) * k) / 6));
    const even = 1 - smooth((off / size - EVEN) / EVEN);
    return even > 0 ? even * within((last - first) / (2 * ABOUT * size), -1, 1) : 0;
  }

  /** How deep in the ground the lowest of what some joints hold is, in the world's metres. Less than nothing is over it. */
  private under(joints: readonly number[]): number {
    let deepest = -Infinity;
    for (const j of joints) {
      const points = this.outline[j] as ArrayLike<number>;
      let low = Infinity;
      for (let i = 0; i < points.length; i += 3) {
        turnInto(
          place,
          0,
          turns,
          j * 4,
          points[i] as number,
          points[i + 1] as number,
          points[i + 2] as number,
        );
        /* The lowest over the ground as it lies, and not the lowest: on a slope those are two places, and between a knee and a calf the one changed for the other with a hand's breadth of slope between them. */
        const y =
          (places[j * 3 + 1] as number) +
          (place[1] as number) -
          this.acrossX * ((places[j * 3] as number) + (place[0] as number)) -
          this.acrossZ * ((places[j * 3 + 2] as number) + (place[2] as number));
        if (y >= low) continue;
        low = y;
        for (let c = 0; c < 3; c += 1)
          goal[c] = (places[j * 3 + c] as number) + (place[c] as number);
      }
      if (low === Infinity) continue;
      inWorld(goal[0] as number, goal[1] as number, goal[2] as number);
      const x = spot[0] as number;
      const y = spot[1] as number;
      const z = spot[2] as number;
      const deep = this.ground(x, z, y + size) - y;
      /* Where there is no ground nothing is in it. */
      if (!(deep > deepest)) continue;
      deepest = deep;
      this.low.set(goal);
    }
    return deepest;
  }

  /** Whether the ground goes up in a step between an ankle and the place that was found deepest, and not evenly. Toes that hang down behind the edge of a stair go into its stone as they are tipped up, and only the leg brings those out. */
  private steps({ foot }: Leg): boolean {
    const { low } = this;
    const o = foot * 3;
    let was = Number.NaN;
    for (let k = 0; k <= LOOKS; k += 1) {
      const t = k / LOOKS;
      inWorld(
        (places[o] as number) + ((low[0] as number) - (places[o] as number)) * t,
        low[1] as number,
        (places[o + 2] as number) + ((low[2] as number) - (places[o + 2] as number)) * t,
      );
      const is = this.ground(spot[0] as number, spot[2] as number, (spot[1] as number) + size);
      if (is - was > RISES * size) return true;
      was = is;
    }
    return false;
  }

  /** Toes that point into the ground pulled up by their ankle. What is left after that is the leg's to do. */
  private tipped(leg: Leg, pose: Pose): void {
    for (let k = 0; k < 3; k += 1) {
      const deep = (this.under(leg.sole) - this.gives) / size;
      const x = (this.low[0] as number) - (places[leg.foot * 3] as number);
      const z = (this.low[2] as number) - (places[leg.foot * 3 + 2] as number);
      const far = sizeOf(x, 0, z);
      if (deep * size <= LITTLE || far < TOES || this.steps(leg)) return;
      /* About a line level with the ground, across the way the toes point. */
      aboutInto(turned, 0, -z / far, 0, x / far, Math.min(TIPS, deep / far));
      joinInto(turned, 0, turned, 0, turns, leg.foot * 4);
      withinInto(pose.rotation, leg.foot * 4, turns, leg.shin * 4, turned, 0);
      standIn(this.joints, pose);
    }
  }
}
