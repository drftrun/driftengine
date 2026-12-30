/**
 * A movement put on a body it was not made on, all of it at once.
 *
 * What was recorded is a whole person, and every part of them was where it was because of the others. On somebody broader an arm is in a hip and a
 * belly in both thighs. Put right piece by piece, an arm, then its hand, then the palm, every step is right by its own rule and what comes out is a
 * wrist nobody has. So here **nothing is put anywhere**: every joint of both arms may give a little, all of them together and over the whole of the clip, and
 * what is looked for is the way in which they give least while nothing is in anything, what is held is held and no joint is past where it goes.
 *
 * **Arms alone, unless `gives` says all of them.** With a back that gives as well, every arm that has to go out takes a little of it along, and gives it back as it
 * comes in: a head that turned round three times in a second of walking did it five times, by a centimetre or two. No measure of how far anything went said so, and whoever
 * watched it did at once. What that gives up is a body folded into itself, a belly in both thighs, which no arm can mend: `after` says how deep it still is.
 *
 * **What is fixed is put where it belongs at last, whatever is still in the way** (`keeps`), since a hand that lands beside what it lands on is wrong for everybody, and one that
 * is a finger deep in a coat for whoever looks closely. What is left of that is said, for each of them: `held`.
 *
 * For a build, or once as a game loads: a second of a clip takes about a second. What it gives is a line through four places a second, so it cannot
 * tremble, and a push that is there and gone quicker than that is spread out. `settleClip` is what lays palms flat after it, and is called here for a clip that
 * says what rests; `BodyTouch` in a running game is for what no clip knows of.
 */
import type { AnimationClip, JointTrack } from '@driftengine/drft';

import type { JointRef, PersonJoints } from '../alive/standing.ts';
import { jointOf } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { checkTouch, settleClip } from '../touch/checkTouch.ts';
import type { TouchChecking } from '../touch/checkTouch.ts';
import { atItsPlaces } from './atItsPlaces.ts';
import { FixedPlaces } from './fixedPlaces.ts';
import type { Held, Measured, PastEnd } from './measured.ts';
import { measured } from './measured.ts';
import { turnedBy } from './pushes.ts';
import { oneGrip } from './oneGrip.ts';
import { Search, sampled } from './search.ts';
import { lineAt, smoothLine } from './smoothLine.ts';
import { momentsOf, withinEnds } from './spans.ts';

/**
 * A joint that stays where the movement has it, for a clip or a part of it: a hand that has hold of something, or one as it lands. It is there to a tenth of a millimetre in every
 * picture from `from` to `to`, and what is over it makes the room: shoulder, elbow and wrist. It comes there and goes again within a tenth of a second before and after.
 *
 * It is the place of that joint and of nothing that hangs from it. A hand's joint is its wrist: where knuckles are to stay, name a joint of the fingers too.
 */
export interface Kept {
  readonly joint: JointRef;
  /** In seconds. All of the clip unless said. */
  readonly from?: number;
  readonly to?: number;
}

/** Whose movement it is that `fitClip` fits, what of it is kept as it was, and how long it tries. */
export interface Fitting {
  readonly person: PersonJoints;
  /** How they were built, for whatever a clip says nothing of. */
  readonly rest: Pose;
  /** What keeps their joints to how far those go, if anything does. */
  readonly limits?: JointLimits;
  readonly keeps?: readonly Kept[];
  /**
   * Whose places those of `keeps` are, where `clip` is not that movement any more: the one from before `carryCollars`, which takes a hand up with its shoulder. As long as
   * `clip` and of the same skeleton. `clip` itself unless said.
   */
  readonly original?: AnimationClip;
  /**
   * For a clip that goes over into others: in how many seconds from its first picture on, and before its last one, what is given comes and goes. Both of those pictures are
   * as they were, to the last bit, with whatever is in them. 0.12 is an arm that makes room about as quickly as one moves; nought, which is what is meant unless said, has the
   * mending be there all along, and a clip that goes round go round.
   */
  readonly ends?: number;
  /**
   * What may give: both `arms` from the collar bones on, which is what is meant where nothing is said, or `all` of them, back, head, hips and legs too. Ask for all
   * where somebody sits or bends into themselves, and look at it: what stood still may begin to sway.
   */
  readonly gives?: 'arms' | 'all';
  /** How deep one leg may be in the other where it was recorded so, in metres: cloth and flesh. 0.035 unless said. */
  readonly brush?: number;
  /** In how many places a second it may give. 4 unless said: more follows a quicker clip closer, and begins to tremble. */
  readonly places?: number;
  /** How often it is gone over. 200 unless said. */
  readonly rounds?: number;
  /** How many times a second what it gives is told. 60 unless said. */
  readonly rate?: number;
  /** Whether `settleClip` lays palms flat after it where the clip says what rests, which is some seconds a hand for each second of it. True unless said. */
  readonly settles?: boolean;
  /** Whether a grip that `rests` tells in pieces is laid in one place where that is no worse: `oneGrip`. True unless said. */
  readonly isOneGrip?: boolean;
}
/** What came of it. */
export interface Fitted {
  /** The clip that was given where nothing was wrong with it. */
  readonly clip: AnimationClip;
  /** How deep the deepest of the arms, or of a belly in a thigh, was in anything, past what flesh and cloth give, in metres: as it came, and as it is in any picture of `clip`. */
  readonly before: number;
  readonly after: number;
  /**
   * How far the worst of the joints that may give was past where it goes, in degrees, as it came and as it is, and which one is or was that: nought without `limits`. **An arm that is out of a belly with its elbow the wrong way is no better for it**, and `after` says nothing of that.
   */
  readonly past: { readonly before: number; readonly after: number; readonly joint: string };
  /** When `after` is, in seconds: at either end of a clip whose ends were kept, it is what those have in them. */
  readonly when: number;
  /** How it went with each of `keeps`, in their order. */
  readonly held: readonly Held[];
  /** What gave and how far at most, most first. */
  readonly gave: readonly {
    readonly joint: number;
    readonly name: string;
    readonly degrees: number;
  }[];
}

/** Less than this is flesh and cloth, in metres, and a joint this far past its end is at it, in degrees. */
const NOTHING = 0.006;
const AT_END = 1;
/** What gives less than this is left as it was, in degrees and in metres. */
const TOLD = 0.05;
const MOVED = 0.0004;
const DEG = 180 / Math.PI;

/** `clip` put on the body of `touch`, which it need not have been made on: all of it at once, its arms changed by as little as will do. */
export function fitClip(asked: AnimationClip, touch: BodyTouch, fitting: Fitting): Fitted {
  const { rest, rate = 60, rounds = 200, places = 4, settles = true, ends = 0 } = fitting;
  const { original = asked, isOneGrip = true } = fitting;
  const rests = isOneGrip ? oneGrip(asked, touch, { person: fitting.person, rest }) : asked.rests;
  /* The very clip that was given where its grips are one each already. */
  const clip =
    rests === undefined || rests === (asked.rests ?? rests) ? asked : { ...asked, rests };
  const { skeleton } = touch;
  const { joints } = skeleton;
  const keeps = (fitting.keeps ?? []).map(({ joint, from = -Infinity, to = Infinity }) => ({
    joint: jointOf(joints, joint),
    from,
    to,
  }));
  const search = new Search(clip, touch, { ...fitting, keeps, original, places });
  const { gives, hips, isRound, turnsAt, movesAt, contact } = search;
  const moments = momentsOf(clip.durationSec, rate);
  const { seconds, times } = moments;
  const count = times.length;
  const measure = (one: AnimationClip): Measured =>
    measured(one, seconds, {
      skeleton,
      contact,
      rest,
      keeps,
      original,
      gives,
      limits: fitting.limits,
    });
  const { deep: before, when, held, past: was } = measure(clip);
  if (
    before <= NOTHING &&
    search.furthest() <= AT_END &&
    (clip.rests ?? []).length === 0 &&
    held.every(({ off }) => off <= MOVED)
  )
    return { clip, before, after: before, past: told(was, was), when, held, gave: [] };
  for (let round = 0; round < rounds; round += 1) search.step(round / rounds);

  /*
   * What it gives, in every picture there is and not only in those it was looked for in. The search knows nothing of ends: told that there is little of it near them it gave twice
   * as much there, and an arm went out by a hand's breadth further than it had to and came back.
   */
  const line = smoothLine(
    seconds.map((at) => at / clip.durationSec),
    search.stretches,
    isRound,
  );
  const wide = gives.length * 3;
  const by = new Float64Array(wide);
  const move = new Float64Array(3);
  const most = new Float64Array(gives.length);
  let far = 0;
  const turned = gives.map(() => new Float32Array(count * 4));
  const moved = new Float32Array(count * 3);
  for (let f = 0; f < count; f += 1) {
    const pose = sampled(clip, seconds[f] as number, rest);
    lineAt(line, f, turnsAt, wide, by);
    lineAt(line, f, movesAt, 3, move);
    const much = withinEnds(seconds[f] as number, clip.durationSec, ends);
    for (let i = 0; i < wide; i += 1) by[i] = (by[i] as number) * much;
    for (let c = 0; c < 3; c += 1) move[c] = (move[c] as number) * much;
    gives.forEach((joint, k) => {
      turnedBy(pose.rotation, joint * 4, by, k * 3, turned[k] as Float32Array, f * 4);
      const degrees = Math.hypot(...by.subarray(k * 3, k * 3 + 3)) * DEG;
      most[k] = Math.max(most[k] as number, degrees);
    });
    far = Math.max(far, Math.hypot(...move));
    search.moveHips(pose, move);
    moved.set(pose.translation.subarray(hips * 3, hips * 3 + 3), f * 3);
  }
  const tracks: JointTrack[] = gives.flatMap((joint, k) =>
    (most[k] as number) > TOLD
      ? [{ joint, path: 'rotation', times, values: turned[k] as Float32Array }]
      : [],
  );
  if (far > MOVED) tracks.push({ joint: hips, path: 'translation', times, values: moved });
  const isNew = ({ joint, path }: JointTrack): boolean =>
    !tracks.some((one) => one.joint === joint && one.path === path);
  const given: AnimationClip = { ...clip, tracks: [...clip.tracks.filter(isNew), ...tracks] };
  const laid =
    settles && (clip.rests ?? []).length > 0 ? laidFlat(given, touch, { rest, rate }) : given;
  /* What was given comes and goes at the ends already, and a palm that was laid flat after it does not. */
  const eased = laid === given ? 0 : ends;
  const fitted =
    keeps.length > 0 || eased > 0
      ? atItsPlaces(laid, moments, {
          joints,
          rest,
          was: clip,
          original,
          gives,
          fixed: new FixedPlaces(
            joints,
            keeps.map(({ joint }) => joint),
            gives,
            search.costs,
            search.lines,
          ),
          keeps,
          ends: eased,
        })
      : laid;
  const { deep: after, past: is, ...how } = measure(fitted);
  return {
    clip: fitted,
    before,
    after,
    past: told(was, is),
    ...how,
    gave: gaveOf(clip, fitted, seconds, gives, touch, rest),
  };
}

/** The worst as it came and as it is: the joint that is past still, or the one that was. */
const told = (was: PastEnd, is: PastEnd): Fitted['past'] => ({
  before: was.far,
  after: is.far,
  joint: is.joint === '' ? was.joint : is.joint,
});

/** How far each joint is turned from how it was at most, those that are at all, most first. */
function gaveOf(
  was: AnimationClip,
  is: AnimationClip,
  seconds: Float64Array,
  gives: readonly number[],
  { skeleton }: BodyTouch,
  rest: Pose,
): Fitted['gave'] {
  const most = new Float64Array(gives.length);
  for (const at of seconds) {
    const [a, b] = [was, is].map((one) => sampled(one, at, rest).rotation) as [
      Float32Array,
      Float32Array,
    ];
    gives.forEach((joint, k) => {
      const [p, q] = [a, b].map((all) => all.subarray(joint * 4, joint * 4 + 4)) as [
        Float32Array,
        Float32Array,
      ];
      /* By how far apart they are and not by a cosine, which knows nothing of a tenth of a degree. */
      const side = p.reduce((sum, x, c) => sum + x * (q[c] as number), 0) < 0 ? -1 : 1;
      const apart = Math.hypot(...p.map((x, c) => x - side * (q[c] as number)));
      most[k] = Math.max(most[k] as number, 4 * Math.asin(Math.min(1, apart / 2)) * DEG);
    });
  }
  return gives
    .map((joint, k) => ({
      joint,
      name: skeleton.joints[joint]?.name ?? '',
      degrees: most[k] as number,
    }))
    .filter(({ degrees }) => degrees > TOLD)
    .sort((a, b) => b.degrees - a.degrees);
}
/** Hands laid flat where they are not yet, and only where that leaves less wrong than there was: a palm that lies well is not looked for a better place for. */
function laidFlat(clip: AnimationClip, touch: BodyTouch, checking: TouchChecking): AnimationClip {
  const wrong = checkTouch(clip, touch, checking).length;
  if (wrong === 0) return clip;
  const settled = settleClip(clip, touch, checking);
  return checkTouch(settled, touch, checking).length < wrong ? settled : clip;
}
