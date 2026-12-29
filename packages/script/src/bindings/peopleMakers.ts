/**
 * What makes somebody for a script: `animation.person`, `atEdge`, `uneven`, `limitsOf`, `figureWatch`, `pinch` and `fit`.
 *
 * **They are given to `bindModule` and not there by themselves, because they weigh something.** A whole person, with all that is done to them, is seventy thousand gzipped bytes, and a game whose scripts open doors has no use for them. So
 * a host that wants scripts to make people says so:
 *
 * ```ts
 * import { bindModule } from '@driftengine/script';
 * import { peopleMakers } from '@driftengine/script/people';
 * bindModule(module, { people: peopleMakers });
 * ```
 *
 * What it gives up is a call that works everywhere: without them a script that makes somebody is refused at that call, in words. Everything that is done with somebody who is there already costs a few lines and is always bound, so a host may as well make them in
 * TypeScript, where a coat to keep hands out of, eyes, tails and a ragdoll can be said too, and hand them over. What would make it wrong is a package this small that nobody could tell the difference.
 */
import {
  type AnimationClip,
  type BodyTouch,
  FigureWatch,
  type GroundAt,
  JointLimits,
  OnEdge,
  PersonBody,
  type PersonBodyOptions,
  type PersonJoints,
  type Pinch,
  type Pose,
  type Skeleton,
  UnevenGround,
  carryCollars,
  fitClip,
  personHands,
  personLimits,
  pinchOn,
} from '@driftengine/animation';

/** The skin a person is made with: what they are drawn with, as it is bound. */
export type PersonSkin = NonNullable<PersonBodyOptions['skin']>;

/** What a host gives for `HostServices.people`. `peopleMakers` is all of it. */
export interface PeopleMakers {
  person(
    skeleton: Skeleton,
    parts: PersonJoints,
    rest: Pose,
    skin: PersonSkin,
    seed: number,
  ): PersonBody;
  atEdge(skeleton: Skeleton, parts: PersonJoints, rest: Pose, limits: JointLimits): OnEdge;
  uneven(skeleton: Skeleton, parts: PersonJoints, rest: Pose): UnevenGround;
  limitsOf(skeleton: Skeleton, parts: PersonJoints, rest: Pose): JointLimits;
  figureWatch(
    skeleton: Skeleton,
    parts: PersonJoints,
    rest: Pose,
    ground: GroundAt,
    limits: JointLimits,
  ): FigureWatch;
  pinch(
    skeleton: Skeleton,
    parts: PersonJoints,
    rest: Pose,
    side: 'left' | 'right',
    thick: number,
    flesh: number,
  ): Pinch;
  fit(
    clip: AnimationClip,
    touch: BodyTouch,
    parts: PersonJoints,
    rest: Pose,
    limits: JointLimits,
  ): AnimationClip;
  fitKeeping(
    clip: AnimationClip,
    touch: BodyTouch,
    parts: PersonJoints,
    rest: Pose,
    limits: JointLimits,
    keeps: { readonly joint: number; readonly from: number; readonly to: number },
    ends: number,
  ): AnimationClip;
  carryCollars(
    clip: AnimationClip,
    skeleton: Skeleton,
    parts: PersonJoints,
    rest: Pose,
    share: number,
  ): AnimationClip;
}

/** Everything that makes somebody, for `bindModule(module, { people: peopleMakers })`. */
export const peopleMakers: PeopleMakers = {
  person: (skeleton, person, rest, skin, seed) =>
    new PersonBody(skeleton, { person, rest, skin, seed }),
  atEdge: (skeleton, parts, rest, limits) => new OnEdge(skeleton, parts, rest, limits),
  uneven: ({ joints }, parts, rest) => new UnevenGround(joints, parts, rest),
  limitsOf: ({ joints }, parts, rest) => {
    const limits = new JointLimits(joints, rest, personLimits(joints, rest, parts));
    limits.setMode('soft');
    return limits;
  },
  figureWatch: ({ joints }, parts, rest, ground, limits) =>
    new FigureWatch(joints, parts, rest, { ground, limits }),
  pinch: ({ joints }, parts, rest, side, thick, flesh) => {
    const { tip, palm, fingers } = personHands(joints, rest, parts)[side];
    if (palm === undefined || fingers === undefined)
      throw new Error(`animation.pinch: the ${side} hand of this skeleton has no fingers`);
    return pinchOn(joints, rest, { hand: tip, palm, fingers }, { thick, flesh });
  },
  fit: (clip, touch, person, rest, limits) => fitClip(clip, touch, { person, rest, limits }).clip,
  fitKeeping: (clip, touch, person, rest, limits, keeps, ends) =>
    fitClip(clip, touch, { person, rest, limits, keeps: [keeps], ends }).clip,
  carryCollars: (clip, { joints }, person, rest, share) =>
    carryCollars(clip, joints, { person, rest, share }),
};
