/**
 * One place for a whole grip, however many pieces it was told in. What holds does not slide: a hand on somebody's own side that is told as on the ribs, then on the belly and then on the ribs again was given three places, and went from one to the next.
 *
 * Joints of a trunk that hang from each other are one part to a hand, and so are a thigh and its shin; an arm is asked joint by joint, since a hand on a wrist is not one on an elbow. Of every part that any piece names it is asked what it would cost each piece to be there, at its middle, and the cheapest way through all of them is taken, in which letting go costs as much as three centimetres of being
 * wrong and the way to the next place besides.
 *
 * All of it is told in metres of being wrong: a hand deeper in than flesh gives, one that is off, a wrist that is elsewhere than the clip has it, a palm turned past sixty degrees. What it gives up is a hand that lets go for less than that on purpose. What would make it wrong is a clip on another body than the one of `touch`.
 */
import type { AnimationClip, ClipRest, Joint } from '@driftengine/drft';

import type { PersonJoints } from '../alive/standing.ts';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { sampled } from './search.ts';

/** What each is worth in metres of being wrong, and from where on. */
const [DEEP, OFF, MOVED, TURNED] = [1.6, 1.3, 0.12, 0.012];
const [PRESSED, NEAR, TURNS] = [0.01, 0.006, Math.PI / 3];
/** A wrist is brought no farther than this from where its clip has it, in metres, and what is past that is worth so much. */
const [BROUGHT, TOO_FAR] = [0.32, 3];
/** What it costs to let go of one place for another, besides the way there. */
const LETS_GO = 0.03;
/** Pieces of one hand that are this near each other in time are one grip, in seconds: a rest comes and goes over a quarter of one. */
const APART = 0.35;

/** The rests of `clip` with every grip of a hand in one place where that is no worse than going from one to another. The very `rests` of the clip where nothing is told otherwise. */
export function oneGrip(
  clip: AnimationClip,
  touch: BodyTouch,
  { person, rest }: { readonly person: PersonJoints; readonly rest: Pose },
): readonly ClipRest[] {
  const rests = clip.rests ?? [];
  if (rests.length < 2) return rests;
  const { joints } = touch.skeleton;
  const partOf = partsIn(joints, person);
  const hands = [...new Set(rests.map(({ joint }) => joint))];
  const told = hands
    .flatMap((hand) => {
      const own = rests.filter(({ joint }) => joint === hand).sort((a, b) => a.from - b.from);
      const name = touch.names.find((one) => touch.jointsOf(one)[2] === hand);
      if (name === undefined || touch.palmOf(name) === null) return own;
      const grips: ClipRest[][] = [];
      for (const one of own) {
        const last = grips.at(-1);
        if (last !== undefined && one.from - (last.at(-1) as ClipRest).to <= APART) last.push(one);
        else grips.push([one]);
      }
      return grips.flatMap((pieces) =>
        pieces.length === 1 ? pieces : through(clip, touch, name, pieces, partOf, rest),
      );
    })
    .sort((a, b) => a.from - b.from);
  return told.length === rests.length && told.every((one) => rests.includes(one)) ? rests : told;
}

/** Which part of a body each joint is of, as a hand has it. */
function partsIn(joints: readonly Joint[], person: PersonJoints): (joint: number) => string {
  const { hips, trunk } = trunkOf(joints, person);
  const legs = [person.left, person.right].map((side) =>
    [side.thigh, side.shin].map((ref) => jointOf(joints, ref)),
  );
  return (joint) => {
    if (joint === hips || trunk.includes(joint)) return 'trunk';
    const leg = legs.findIndex((one) => one.includes(joint));
    return leg >= 0 ? `leg ${leg}` : `joint ${joint}`;
  };
}

/** The cheapest way through the pieces of one grip. */
function through(
  clip: AnimationClip,
  touch: BodyTouch,
  name: string,
  pieces: readonly ClipRest[],
  partOf: (joint: number) => string,
  rest: Pose,
): readonly ClipRest[] {
  /* What there is to be on: each part by the joints any piece names of it, the first named first. */
  const parts = new Map<string, number[]>();
  for (const { on } of pieces)
    for (const joint of on) {
      const part = partOf(joint);
      const known = parts.get(part);
      if (known === undefined) parts.set(part, [joint]);
      else if (!known.includes(joint)) known.push(joint);
    }
  const places = [...parts.values()];
  const told = pieces.map(({ from, to, fingers }) => {
    const seconds = (from + to) / 2;
    return places.map((on) => laidOn(touch, name, sampled(clip, seconds, rest), on, fingers));
  });
  /* By which place before it each is reached for least. */
  let sums = (told[0] as readonly Laid[]).map(({ costs }) => costs);
  const from: number[][] = [];
  for (let i = 1; i < pieces.length; i += 1) {
    const [was, is] = [told[i - 1], told[i]] as [readonly Laid[], readonly Laid[]];
    const back: number[] = [];
    sums = is.map(({ at, clipAt, costs }, k) => {
      let [least, by] = [Infinity, 0];
      was.forEach((before, m) => {
        /* What the clip has the hand go by itself is no way for it. */
        const way = Math.hypot(...at.map((x, c) => x - (before.at[c] as number)));
        const own = Math.hypot(...clipAt.map((x, c) => x - (before.clipAt[c] as number)));
        const goes = m === k ? 0 : LETS_GO + Math.max(0, way - own);
        const sum = (sums[m] as number) + goes;
        if (sum < least) [least, by] = [sum, m];
      });
      back.push(by);
      return least + costs;
    });
    from.push(back);
  }
  let k = sums.indexOf(Math.min(...sums));
  const chosen = [k];
  for (const back of from.reverse()) chosen.unshift((k = back[k] as number));
  /* And what is next to the same is one with it. */
  const out: ClipRest[] = [];
  pieces.forEach((piece, i) => {
    const on = places[chosen[i] as number] as readonly number[];
    const last = out.at(-1);
    if (last !== undefined && chosen[i] === chosen[i - 1])
      out[out.length - 1] = { ...last, to: Math.max(last.to, piece.to) };
    else out.push(isSame(piece.on, on) ? piece : { ...piece, on: [...on] });
  });
  return out;
}

const isSame = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((x) => b.includes(x));

interface Laid {
  /** Where the wrist is then, in the model. */
  readonly at: readonly number[];
  /** And where the clip has it. */
  readonly clipAt: readonly number[];
  readonly costs: number;
}
/** A hand laid on that, in the pose of one moment, and how wrong it is there. */
function laidOn(
  touch: BodyTouch,
  name: string,
  pose: Pose,
  on: readonly number[],
  fingers: ClipRest['fingers'],
): Laid {
  const { skeleton } = touch;
  const tip = touch.jointsOf(name)[2];
  const read = (): { at: number[]; turn: number[] } => ({
    at: [0, 1, 2].map((c) => skeleton.world[tip * 16 + 12 + c] as number),
    turn: Array.from({ length: 12 }, (_, i) => skeleton.world[tip * 16 + i] as number),
  });
  skeleton.applyPose(pose);
  const was = read();
  touch.rest(name, { on, ...(fingers === undefined ? {} : { fingers }) });
  /* As long as it takes, and as of nothing before it. */
  touch.settle(pose, 10, true);
  skeleton.applyPose(pose);
  const is = read();
  const { depth } = touch.deepest(name);
  const gap = touch.farOf(tip, on);
  const same = [0, 1, 2, 4, 5, 6, 8, 9, 10].reduce(
    (sum, i) => sum + (was.turn[i] as number) * (is.turn[i] as number),
    0,
  );
  const turned = Math.acos(Math.max(-1, Math.min(1, (same - 1) / 2)));
  const moved = Math.hypot(...is.at.map((x, c) => x - (was.at[c] as number)));
  return {
    at: is.at,
    clipAt: was.at,
    costs:
      DEEP * Math.max(0, depth - PRESSED) +
      OFF * Math.max(0, Math.min(0.2, gap) - NEAR) +
      MOVED * moved +
      TOO_FAR * Math.max(0, moved - BROUGHT) +
      TURNED * Math.max(0, turned - TURNS),
  };
}
