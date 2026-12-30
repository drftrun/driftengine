/**
 * What of a body may not be in the rest of it, asked of a pose: arms of everything, the inside of an upper arm of the trunk, thighs of a belly, and a
 * leg of the other one. What is too deep pushes, on both of the two that meet, so that whichever gives more easily gives more.
 *
 * **The top of a thigh and of an upper arm is asked nothing.** The thighs of somebody heavy are built in each other from the hip down, and fold into the belly
 * they grow from. Asked for that, a walk had both legs turned by thirty degrees to put right what nobody sees.
 *
 * **Legs may be in each other as deep as they were recorded, up to `brush`**: thighs brush in everybody who walks. Pushed apart until nothing touched, feet
 * go on two tracks a foot from each other and the hips swing from one to the other. **And as deep as they are where both were built in one** (`builtAs`), which is who they are, and no turn of a leg is the cure.
 */
import type { AnimationClip } from '@driftengine/drft';
import { mat4, vec3 } from 'gl-matrix';

import type { PersonJoints } from '../alive/standing.ts';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { Skeleton } from '../skeleton.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { around, ask, fromSkin, groundOf, pointsOf } from '../touch/ground.ts';
import type { Ground, Points } from '../touch/ground.ts';
import { FAR, PART, farInto } from '../touch/solid.ts';
import type { Pushes } from './pushes.ts';

/** One lot of places that may not be in some parts. */
interface Asking {
  readonly points: Points;
  readonly parts: Uint8Array;
  /** How far in is nothing, in metres, and how much a metre more costs, squared. */
  readonly gives: number;
  readonly costs: number;
  /** The arm this is, or −1: one that is crossed is not asked. */
  readonly arm: number;
  /** For legs, which of the places a recording is asked for: where they begin among all of those. −1 for the rest. */
  readonly brushes: number;
  /** For legs, how deep each place may be for how they were built. */
  readonly built: Float32Array | null;

  /** The middle of these places at rest, the joint most of them go with, and how far any is from there. */
  readonly middle: vec3;
  readonly joint: number;
  readonly reach: number;
}

const AT = vec3.create();
const MIDDLE = vec3.create();
const HIT = new Float64Array(5);
const SEAM = new Float64Array(3);
/** So far to the front and to the back both legs are looked through where they meet, in metres, and in such steps. */
const THROUGH = 0.2;
const STEP = 0.01;
/** How many places of each: an arm below its elbow, an upper arm, a thigh for a belly, a leg for the other one. */
const ARM = 130;
const UPPER = 40;
const THIGH = 60;
const LEG = 150;
/** And of a palm, how many are brought to what it lies on, and how much of them at once: not all, since a palm is flat and a thigh is round. */
const PALM = 28;
const FLAT = 0.45;
/** What a palm that is a metre off costs, squared, and what each metre does on top of that, so that the last of the way is gone as well. */
const LAYS = 700;
const COMES_DOWN = 25;
/**
 * An upper arm and a thigh are asked from this share of the way down them. Above that it is the shoulder and the hip they grow from, whose own outside is open where
 * they do: the way out of there is to the front for one place and to the back for the next, and pushes that way hold each other up.
 */
const BELOW_SHOULDER = 0.5;
const BELOW_HIP = 0.35;

export class Contact {
  readonly ground: Ground;
  /** How many places of legs there are, which is how many numbers a recording's own depth is, a picture. */
  readonly brushing: number;
  /** How deep the left arm, the right one and all that is neither was at most when `ask` was last asked, past what it may be, in metres. */
  readonly deepest = new Float64Array(3);
  private readonly askings: readonly Asking[];
  private readonly arms: readonly (readonly [root: number, mid: number, tip: number])[];
  private readonly hands: readonly Points[];
  private readonly palms: readonly Points[];
  private readonly on = new Map<string, Uint8Array>();

  constructor(
    private readonly skeleton: Skeleton,
    private readonly touch: BodyTouch,
    person: PersonJoints,
  ) {
    const { solid } = touch;
    const { joints } = skeleton;
    this.ground = groundOf(solid, skeleton);
    const { hips, trunk } = trunkOf(joints, person);
    const sides = [person.left, person.right].map((side) => ({
      arm: [side.upperArm, side.forearm, side.hand].map((ref) => jointOf(joints, ref)) as [
        number,
        number,
        number,
      ],
      leg: [side.thigh, side.shin].map((ref) => jointOf(joints, ref)) as [number, number],
    }));
    this.arms = sides.map(({ arm }) => arm);
    const under = (joint: number, above: number): boolean => {
      for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) if (j === above) return true;
      return false;
    };
    const all = (is: (joint: number) => boolean): Set<number> => new Set(solid.joints.filter(is));
    const flags = (is: (joint: number) => boolean): Uint8Array =>
      Uint8Array.from(solid.joints, (joint) => (is(joint) ? 1 : 0));
    const askings: Asking[] = [];
    let brushing = 0;
    /* Halfway between both thighs, and from one to the other, as they were built. */
    const [one, two] = sides.map(({ leg: [thigh] }) => builtAt(skeleton, thigh)) as [vec3, vec3];
    const between = vec3.lerp(vec3.create(), one, two, 0.5);
    const across = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), one, two));
    const [
      {
        leg: [thigh, shin],
      },
    ] = sides as [(typeof sides)[number]];
    const down = vec3.subtract(vec3.create(), builtAt(skeleton, shin), builtAt(skeleton, thigh));
    const ahead = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), across, down));
    const add = (
      points: Points,
      parts: Uint8Array,
      gives: number,
      costs: number,
      arm: number,
      isLeg: boolean,
    ): void => {
      if (points.count === 0 || !parts.includes(1)) return;
      askings.push({
        points,
        parts,
        gives,
        costs,
        arm,
        brushes: isLeg ? brushing : -1,
        built: isLeg ? this.builtAs(points, between, across, ahead) : null,
        ...middleOf(points),
      });
      if (isLeg) brushing += points.count;
    };
    sides.forEach(({ arm: [root, mid], leg: [thigh, shin] }, k) => {
      const other = sides[1 - k] as (typeof sides)[number];
      /* A collar bone is its arm's own, and a chest that both arms hang from is not. */
      const above = joints[root]?.parent ?? -1;
      const own = above >= 0 && !under(other.arm[0], above) ? above : root;
      const isTrunk = (joint: number): boolean => joint === hips || trunk.includes(joint);
      add(
        pointsOf(
          solid,
          all((joint) => under(joint, mid)),
          ARM,
        ),
        flags((joint) => !under(joint, own)),
        0.002,
        900,
        k,
        false,
      );
      add(
        lower(pointsOf(solid, new Set([root]), UPPER * 2), skeleton, root, mid, BELOW_SHOULDER),
        flags(isTrunk),
        0.026,
        900,
        k,
        false,
      );
      add(
        lower(pointsOf(solid, new Set([thigh]), THIGH * 2), skeleton, thigh, shin, BELOW_HIP),
        flags((joint) => trunk.includes(joint)),
        0.006,
        500,
        -1,
        false,
      );
      add(
        lower(
          pointsOf(
            solid,
            all((joint) => under(joint, thigh)),
            LEG,
          ),
          skeleton,
          thigh,
          shin,
          BELOW_HIP,
        ),
        flags((joint) => joint === other.leg[0] || joint === other.leg[1]),
        0.004,
        350,
        -1,
        true,
      );
    });
    this.askings = askings;
    this.brushing = brushing;
    this.hands = sides.map(({ arm: [, , tip] }) =>
      pointsOf(
        solid,
        all((joint) => under(joint, tip)),
        26,
      ),
    );
    this.palms = sides.map(({ arm: [, , tip] }, k) => {
      const name = touch.names.find((one) => touch.jointsOf(one)[2] === tip);
      const palm = name === undefined ? null : touch.palmOf(name);
      return thinned(palm ?? (this.hands[k] as Points), PALM);
    });
  }

  /** Which arm a joint is of, 0 for the left one and 1 for the right, or −1. */
  armOf(joint: number): number {
    const { joints } = this.skeleton;
    for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) {
      const arm = this.arms.findIndex(([root]) => root === j);
      if (arm >= 0) return arm;
    }
    return -1;
  }

  /** Which arms are crossed with the other in a clip at a moment, and so are asked nothing. */
  crossed(clip: AnimationClip, seconds: number): readonly boolean[] {
    const { touch } = this;
    return this.arms.map(([, , tip]) => {
      const name = touch.names.find((one) => touch.jointsOf(one)[2] === tip);
      return name !== undefined && touch.areCrossed(clip, name, seconds);
    });
  }

  /** Have the body be where its skeleton is. */
  follow(): void {
    const { palette } = this.skeleton;
    this.ground.into.forEach((into, k) => {
      const o = (this.ground.solid.joints[k] ?? 0) * 16;
      for (let i = 0; i < 16; i += 1) into[i] = palette[o + i] ?? 0;
      mat4.invert(into, into);
    });
  }

  /**
   * How deep each place of a leg may be for how they were built: as deep as they are at the deepest halfway between both legs, at its own height. Of somebody whose legs are two that is air; of somebody heavy both thighs are one, and a place on the front of one that comes a little past the middle is as deep as all of that. `ahead` is from back to front through there.
   */
  private builtAs(places: Points, between: vec3, across: vec3, ahead: vec3): Float32Array {
    const { solid } = this.ground;
    return Float32Array.from({ length: places.count }, (_, i) => {
      let [off, on] = [0, 0];
      for (let c = 0; c < 3; c += 1) {
        const by = (places.at[i * 3 + c] as number) - between[c]!;
        off += by * across[c]!;
        on += by * ahead[c]!;
      }
      let most = 0;
      for (let k = -THROUGH; k <= THROUGH; k += STEP) {
        for (let c = 0; c < 3; c += 1)
          SEAM[c] = (places.at[i * 3 + c] as number) - across[c]! * off + ahead[c]! * (k - on);
        if (farInto(solid, SEAM, HIT)) most = Math.max(most, -(HIT[FAR] as number));
      }
      return most;
    });
  }

  /** How deep each place of a leg is in the other one, as it was recorded, up to `most` or as deep as it was built. */
  brushed(out: Float32Array, from: number, most: number): void {
    for (const asking of this.askings) {
      if (asking.brushes < 0) continue;
      const parts = this.partsNear(asking);
      for (let i = 0; i < asking.points.count; i += 1) {
        this.placeOf(asking.points, i);
        const deep = ask(this.ground, parts, AT, HIT) ? -(HIT[FAR] as number) : 0;
        const may = Math.max(most, asking.built?.[i] ?? 0);
        out[from + asking.brushes + i] = Math.max(0, Math.min(may, deep));
      }
    }
  }

  /**
   * What is too deep pushes, `firm` times as hard. Answers how deep the deepest of the arms and of a belly is past what it may be, in metres. `free` says which
   * arm is not asked, for one that is crossed with the other.
   */
  ask(
    pushes: Pushes | null,
    firm: number,
    brushed: Float32Array,
    from: number,
    free: readonly boolean[],
  ): number {
    const { ground, deepest } = this;
    deepest.fill(0);
    for (const asking of this.askings) {
      if (asking.arm >= 0 && free[asking.arm] === true) continue;
      const parts = this.partsNear(asking);
      const { points, gives, costs, brushes } = asking;
      const much = 2 * costs * firm;
      for (let i = 0; i < points.count; i += 1) {
        this.placeOf(points, i);
        if (!ask(ground, parts, AT, HIT)) continue;
        const may = gives + (brushes < 0 ? 0 : (brushed[from + brushes + i] as number));
        const past = -(HIT[FAR] as number) - may;
        if (past <= 0) continue;
        /* Legs are no fault of a clip's: what is left of those is flesh, and nobody's to put right by spreading them. */
        const of = asking.arm < 0 ? 2 : asking.arm;
        if (brushes < 0) deepest[of] = Math.max(deepest[of] as number, past);
        if (pushes === null) continue;
        const [x, y, z] = AT as unknown as [number, number, number];
        const by = much * past;
        const ox = by * (HIT[0] as number);
        const oy = by * (HIT[1] as number);
        const oz = by * (HIT[2] as number);
        pushes.push(points.joints[i] as number, x, y, z, -ox, -oy, -oz);
        pushes.push(HIT[PART] as number, x, y, z, ox, oy, oz);
      }
    }
    return Math.max(...deepest);
  }

  /** How far the hand of an arm is from anything that is not that arm, by the four places of it that are nearest, and which part of a body that is: −1 for none. */
  nearestTo(arm: number): { readonly far: number; readonly on: number } {
    const points = this.hands[arm];
    const others = this.askings.find((asking) => asking.arm === arm)?.parts;
    if (points === undefined || others === undefined || points.count === 0)
      return { far: Infinity, on: -1 };
    const all: (readonly [far: number, on: number])[] = [];
    for (let i = 0; i < points.count; i += 1) {
      this.placeOf(points, i);
      if (ask(this.ground, others, AT, HIT))
        all.push([Math.max(0, HIT[FAR] as number), HIT[PART] as number]);
      else if (fromSkin(this.ground, others, AT, HIT))
        all.push([HIT[FAR] as number, HIT[PART] as number]);
    }
    const nearest = all.sort((a, b) => a[0] - b[0]).slice(0, 4);
    if (nearest.length === 0) return { far: Infinity, on: -1 };
    return {
      far: nearest.reduce((sum, [far]) => sum + far, 0) / nearest.length,
      on: (nearest[0] as readonly [number, number])[1],
    };
  }

  /**
   * Bring the palm of an arm to some parts of the body, `much` of it: the near half of it, each place as far as it is off. By its nearest places alone a hand comes
   * down on its fingertips or on its edge, and stays there.
   */
  bring(pushes: Pushes, arm: number, on: readonly number[], much: number): void {
    const points = this.palms[arm];
    if (points === undefined || points.count === 0) return;
    const key = on.join();
    let parts = this.on.get(key);
    if (parts === undefined) {
      parts = Uint8Array.from(this.ground.solid.joints, (joint) => (on.includes(joint) ? 1 : 0));
      this.on.set(key, parts);
    }
    const pulls: {
      readonly far: number;
      readonly at: readonly number[];
      readonly out: readonly number[];
    }[] = [];
    for (let i = 0; i < points.count; i += 1) {
      this.placeOf(points, i);
      /* By the solid where it tells, since that knows in from out, and from wherever it is where that does not reach. */
      if (!ask(this.ground, parts, AT, HIT) && !fromSkin(this.ground, parts, AT, HIT)) return;
      pulls.push({ far: HIT[FAR] as number, at: [...AT], out: [...HIT.subarray(0, 3)] });
    }
    const count = Math.max(4, Math.round(points.count * FLAT));
    const nearest = pulls.sort((a, b) => Math.abs(a.far) - Math.abs(b.far)).slice(0, count);
    const hand = (this.arms[arm] as readonly number[])[2] as number;
    for (const { far, at, out } of nearest) {
      const by =
        (much * (2 * LAYS * Math.max(-0.4, Math.min(0.4, far)) + COMES_DOWN * Math.sign(far))) /
        nearest.length;
      const [x, y, z] = at as [number, number, number];
      const [ox, oy, oz] = out as [number, number, number];
      pushes.push(hand, x, y, z, by * ox, by * oy, by * oz);
    }
  }

  /** One of some places as the body is posed, into `AT`. */
  private placeOf({ at, joints }: Points, i: number): void {
    const { palette } = this.skeleton;
    const m = (joints[i] as number) * 16;
    const x = at[i * 3] as number;
    const y = at[i * 3 + 1] as number;
    const z = at[i * 3 + 2] as number;
    for (let c = 0; c < 3; c += 1)
      AT[c] =
        (palette[m + c] as number) * x +
        (palette[m + 4 + c] as number) * y +
        (palette[m + 8 + c] as number) * z +
        (palette[m + 12 + c] as number);
  }

  private partsNear({ parts, middle, joint, reach }: Asking): Uint8Array {
    const { palette } = this.skeleton;
    const m = joint * 16;
    for (let c = 0; c < 3; c += 1)
      MIDDLE[c] =
        (palette[m + c] as number) * middle[0] +
        (palette[m + 4 + c] as number) * middle[1] +
        (palette[m + 8 + c] as number) * middle[2] +
        (palette[m + 12 + c] as number);
    return around(this.ground, parts, MIDDLE, reach);
  }
}

/** Where a joint is as they were built. */
function builtAt({ inverseBind }: Skeleton, joint: number): vec3 {
  const bound = mat4.create();
  for (let i = 0; i < 16; i += 1) bound[i] = inverseBind[joint * 16 + i] as number;
  mat4.invert(bound, bound);
  return vec3.fromValues(bound[12], bound[13], bound[14]);
}

/** So many of some places, evenly out of all of them. */
function thinned({ at, joints, count }: Points, most: number): Points {
  if (count <= most) return { at, joints, count };
  const kept = Array.from({ length: most }, (_, i) => Math.floor((i * count) / most));
  return {
    at: Float32Array.from(kept.flatMap((i) => [...at.subarray(i * 3, i * 3 + 3)])),
    joints: Uint16Array.from(kept, (i) => joints[i] as number),
    count: most,
  };
}

/** Where some places are in the middle, which joint that goes with, and how far from there any can come to be, whatever is bent between. */
function middleOf({ at, joints, count }: Points): { middle: vec3; joint: number; reach: number } {
  const middle = vec3.create();
  for (let i = 0; i < count; i += 1)
    for (let c = 0; c < 3; c += 1) middle[c] = (middle[c] ?? 0) + (at[i * 3 + c] as number) / count;
  let [near, joint, reach] = [Infinity, 0, 0];
  for (let i = 0; i < count; i += 1) {
    const far = Math.hypot(...[0, 1, 2].map((c) => (at[i * 3 + c] as number) - (middle[c] ?? 0)));
    if (far < near) [near, joint] = [far, joints[i] as number];
    reach = Math.max(reach, far);
  }
  return { middle, joint, reach: reach * 1.6 };
}

/** Of the places on a bone those that are far enough down it. */
function lower(
  points: Points,
  skeleton: Skeleton,
  from: number,
  to: number,
  below: number,
): Points {
  const placeOf = (joint: number): vec3 => {
    const m = mat4.create();
    for (let i = 0; i < 16; i += 1) m[i] = skeleton.inverseBind[joint * 16 + i] ?? 0;
    return mat4.getTranslation(vec3.create(), mat4.invert(m, m) ?? mat4.create());
  };
  const [a, b] = [placeOf(from), placeOf(to)];
  const way = vec3.subtract(vec3.create(), b, a);
  const long2 = vec3.squaredLength(way) || 1;
  const kept = Array.from({ length: points.count }, (_, i) => i).filter((i) => {
    const p = vec3.fromValues(
      (points.at[i * 3] ?? 0) - a[0],
      (points.at[i * 3 + 1] ?? 0) - a[1],
      (points.at[i * 3 + 2] ?? 0) - a[2],
    );
    return vec3.dot(p, way) / long2 > below;
  });
  return {
    at: Float32Array.from(kept.flatMap((i) => [...points.at.subarray(i * 3, i * 3 + 3)])),
    joints: Uint16Array.from(kept, (i) => points.joints[i] as number),
    count: kept.length,
  };
}
