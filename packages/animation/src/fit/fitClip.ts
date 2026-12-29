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
import { lineAt, smoothLine } from './smoothLine.ts';
import { turnedBy } from './pushes.ts';
import { Search, sampled } from './search.ts';

/** A joint that stays where it was recorded, for a clip or a part of it: a hand that has hold of something, a fist as it lands. */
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
}
/** What came of it. */
export interface Fitted {
  /** The clip that was given where nothing was wrong with it. */
  readonly clip: AnimationClip;
  /** How deep the deepest of the arms, or of a belly in a thigh, was in anything, past what flesh and cloth give, in metres: as it came, and as it is. */
  readonly before: number;
  readonly after: number;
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
export function fitClip(clip: AnimationClip, touch: BodyTouch, fitting: Fitting): Fitted {
  const { rest, rate = 60, rounds = 200, places = 4, settles = true } = fitting;
  const { skeleton } = touch;
  const { joints } = skeleton;
  const keeps = (fitting.keeps ?? []).map(({ joint, from = -Infinity, to = Infinity }) => ({
    joint: jointOf(joints, joint),
    from,
    to,
  }));
  const search = new Search(clip, touch, { ...fitting, keeps, places });
  const before = search.deepest();
  if (before <= NOTHING && search.furthest() <= AT_END && (clip.rests ?? []).length === 0)
    return { clip, before, after: before, gave: [] };
  for (let round = 0; round < rounds; round += 1) search.step(round / rounds);

  /* What it gives, in every picture there is and not only in those it was looked for in. */
  const { gives, hips, isRound, turnsAt, movesAt } = search;
  const count = Math.max(2, Math.ceil(clip.durationSec * rate - 1e-4) + 1);
  const times = Float32Array.from({ length: count }, (_, f) =>
    f === count - 1 ? clip.durationSec : f / rate,
  );
  const line = smoothLine(
    Array.from({ length: count }, (_, f) => (f === count - 1 ? 1 : f / rate / clip.durationSec)),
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
    const pose = sampled(clip, times[f] as number, rest);
    lineAt(line, f, turnsAt, wide, by);
    lineAt(line, f, movesAt, 3, move);
    gives.forEach((joint, k) => {
      turnedBy(pose.rotation, joint * 4, by, k * 3, turned[k] as Float32Array, f * 4);
      const degrees = Math.hypot(...by.subarray(k * 3, k * 3 + 3)) * DEG;
      most[k] = Math.max(most[k] as number, degrees);
    });
    far = Math.max(far, Math.hypot(...move));
    search.moveHips(pose, move);
    moved.set(pose.translation.subarray(hips * 3, hips * 3 + 3), f * 3);
  }
  const gave = gives
    .map((joint, k) => ({
      joint,
      name: joints[joint]?.name ?? '',
      degrees: most[k] as number,
      values: turned[k] as Float32Array,
    }))
    .filter(({ degrees }) => degrees > TOLD)
    .sort((a, b) => b.degrees - a.degrees);
  const tracks: JointTrack[] = gave.map(({ joint, values }) => ({
    joint,
    path: 'rotation',
    times,
    values,
  }));
  if (far > MOVED) tracks.push({ joint: hips, path: 'translation', times, values: moved });
  const isNew = ({ joint, path }: JointTrack): boolean =>
    !tracks.some((one) => one.joint === joint && one.path === path);
  const told: AnimationClip = { ...clip, tracks: [...clip.tracks.filter(isNew), ...tracks] };
  return {
    clip: settles && (clip.rests ?? []).length > 0 ? laidFlat(told, touch, { rest, rate }) : told,
    before,
    after: search.deepest(),
    gave: gave.map(({ joint, name, degrees }) => ({ joint, name, degrees })),
  };
}

/** Hands laid flat where they are not yet, and only where that leaves less wrong than there was: a palm that lies well is not looked for a better place for. */
function laidFlat(clip: AnimationClip, touch: BodyTouch, checking: TouchChecking): AnimationClip {
  const wrong = checkTouch(clip, touch, checking).length;
  if (wrong === 0) return clip;
  const settled = settleClip(clip, touch, checking);
  return checkTouch(settled, touch, checking).length < wrong ? settled : clip;
}
