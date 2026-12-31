/**
 * The legs of two people, each asked how deep it is in the other: a knee in a belly, a boot in a chest, a shin through a shin.
 *
 * A leg is asked from the middle of its thigh down, on its skin: above that it is a hip, and hips lean on each other where two are close. **All of the other is asked**, their legs and their arms as well.
 *
 * What it gives up is flesh: a knee that lands goes in by a centimetre or three, and that is told as well. What would make it wrong is a coat that hangs between the two, which is as solid as they are.
 */
import { jointOf } from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { Skeleton } from '../skeleton.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { groundOf, pointsOf } from '../touch/ground.ts';
import type { Ground, Points } from '../touch/ground.ts';
import { MANY, farsOf, follows } from './inOther.ts';
import { lowerHalf } from './pairHold.ts';

/** A leg of one of the two, and how deep it is in the other one at most, before anything was done and after, in metres: three centimetres are a knee that landed. */
export interface PairLeg {
  /** Whose: 0 is the first of the two. */
  readonly by: 0 | 1;
  readonly leg: 'left' | 'right';
  readonly before: number;
  readonly after: number;
  /** The joint whose part of the leg is the deepest after, and when, in seconds of the clip. */
  readonly joint: string;
  readonly when: number;
}

/** One of the two, posed for each picture by whoever asks. */
interface Legged {
  readonly skeleton: Skeleton;
  readonly touch: BodyTouch;
  readonly person: PersonJoints;
  readonly at: Float32Array;
}
interface Leg {
  readonly by: 0 | 1;
  readonly leg: 'left' | 'right';
  readonly points: readonly Points[];
}
/** How deep a leg is at most, where and when. */
interface Deepest {
  much: number;
  joint: number;
  picture: number;
}

const FARS = new Float64Array(MANY);

export class PairLegs {
  readonly legs: readonly Leg[];
  private readonly grounds: readonly Ground[];
  private readonly parts: readonly Uint8Array[];
  private readonly trunks: readonly Uint8Array[];
  private readonly under: readonly Uint8Array[];

  constructor(private readonly both: readonly [Legged, Legged]) {
    this.grounds = both.map(({ touch, skeleton }) => groundOf(touch.solid, skeleton));
    this.parts = both.map(({ touch }) => new Uint8Array(touch.solid.joints.length).fill(1));
    /* What of each hangs from one of some joints, or from none of them. */
    const hangs = (from: readonly ('upperArm' | 'thigh')[], is: 0 | 1): readonly Uint8Array[] =>
      both.map(({ touch, skeleton: { joints }, person }) => {
        const tops = [person.left, person.right].flatMap((side) =>
          from.map((name) => jointOf(joints, side[name])),
        );
        return Uint8Array.from(touch.solid.joints, (joint) => {
          for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) if (tops.includes(j)) return is;
          return 1 - is;
        });
      });
    this.trunks = hangs(['upperArm', 'thigh'], 0);
    this.under = hangs(['thigh'], 1);
    this.legs = both.flatMap(({ touch: { solid }, skeleton, person }, by) =>
      (['left', 'right'] as const).map((leg): Leg => {
        const { joints } = skeleton;
        const [thigh, shin, foot] = [person[leg].thigh, person[leg].shin, person[leg].foot].map(
          (ref) => jointOf(joints, ref),
        ) as [number, number, number];
        const below = (top: number, but = -1): Set<number> =>
          new Set(
            solid.joints.filter((joint) => {
              for (let j = joint; j >= 0 && j !== but; j = joints[j]?.parent ?? -1)
                if (j === top) return true;
              return false;
            }),
          );
        return {
          by: by as 0 | 1,
          leg,
          points: [
            lowerHalf(pointsOf(solid, below(thigh, shin), 100), skeleton, thigh, shin),
            pointsOf(solid, below(shin, foot), 90),
            pointsOf(solid, below(foot), 60),
          ],
        };
      }),
    );
  }

  /** Have both be where they are posed now, before their legs are asked. */
  follow(): void {
    this.grounds.forEach((ground, i) => follows(ground, (this.both[i] as Legged).skeleton));
  }

  /** How deep a leg is in the other one now, in metres and less than nought where it is off them, and the joint whose part that is into `where`. */
  deep({ by, points }: Leg, where?: { joint: number }, parts = this.parts): number {
    const other = by === 0 ? 1 : 0;
    let most = -Infinity;
    for (const some of points) {
      farsOf(
        some,
        this.both[by] as Legged,
        this.both[other] as Legged,
        this.grounds[other] as Ground,
        parts[other] as Uint8Array,
        FARS,
      );
      for (let i = 0; i < some.count; i += 1)
        if (-(FARS[i] as number) > most) {
          most = -(FARS[i] as number);
          if (where !== undefined) where.joint = some.joints[i] as number;
        }
    }
    return most;
  }

  /** How deep any leg of the two is in the trunk of the other now. */
  inTrunk(): number {
    return Math.max(...this.legs.map((leg) => this.deepInTrunk(leg)));
  }
  deepInTrunk(leg: Leg): number {
    return this.deep(leg, undefined, this.trunks);
  }
  /** And in a leg of theirs: an arm makes way for a leg by itself. */
  deepInLeg(leg: Leg): number {
    return this.deep(leg, undefined, this.under);
  }

  /** Each leg at its deepest in all of so many pictures, `poseAt` posing both. */
  deepest(count: number, poseAt: (picture: number) => void): readonly Deepest[] {
    const found = this.legs.map((): Deepest => ({ much: 0, joint: -1, picture: 0 }));
    const where = { joint: -1 };
    for (let f = 0; f < count; f += 1) {
      poseAt(f);
      this.follow();
      this.legs.forEach((leg, i) => {
        const much = this.deep(leg, where);
        const one = found[i] as Deepest;
        if (much > one.much) Object.assign(one, { much, joint: where.joint, picture: f });
      });
    }
    return found;
  }

  /** What is told of them, from how deep each was before and is after. */
  told(before: readonly Deepest[], after: readonly Deepest[], rate: number): readonly PairLeg[] {
    return this.legs.map(({ by, leg }, i) => {
      const [was, is] = [before[i] as Deepest, after[i] as Deepest];
      const { joint, picture } = is.much > 0 ? is : was;
      return {
        by,
        leg,
        before: was.much,
        after: is.much,
        joint: (this.both[by] as Legged).skeleton.joints[joint]?.name ?? '',
        when: picture / rate,
      };
    });
  }
}
