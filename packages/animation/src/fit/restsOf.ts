/**
 * Which hand of a clip rests on what, read off the clip on the body it was made on: near something, still against it, and for a while. What `fitClip` and
 * `settleClip` lay hands by is said in a clip's `rests` and never guessed while a game runs; this is for whoever makes the clip, once, to look over and keep.
 *
 * **An arm that hangs beside a leg rests on nothing**, however near it is. Taken for that, whoever stood or walked had both arms held to their sides, and nobody
 * walks like that. So a hand is on a leg where the leg lies, as it does when somebody sits, or where they are bent over it.
 *
 * What it does not find is a hand on a table or on somebody else: a clip knows of no such thing. What it takes for one that rests is a hand held still a
 * finger's breadth over a knee, and that is why it is to be looked over.
 */
import type { AnimationClip, ClipRest } from '@driftengine/drft';

import type { PersonJoints } from '../alive/standing.ts';
import { jointOf, places, standIn, trunkOf, turnInto, turns } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { Contact } from './contact.ts';
import { sampled } from './search.ts';

/** Whose clip `restsOf` reads, and what counts as being at rest on something. */
export interface RestsFrom {
  readonly person: PersonJoints;
  readonly rest: Pose;
  /** How near is on something, in metres. 0.022 unless said. */
  readonly near?: number;
  /** How slow against it is still, in metres a second. 0.12 unless said. */
  readonly still?: number;
  /** For how long at least, in seconds. 0.3 unless said. */
  readonly least?: number;
}

const LOOKS = 20;
/** How far from straight down an arm hangs at most, and a back is bent and a leg lies at least, as cosines. */
const HANGS = Math.cos((32 * Math.PI) / 180);
const BENT = Math.cos((34 * Math.PI) / 180);
const LIES = Math.cos((45 * Math.PI) / 180);
/** A hand that is off for less than this has not let go, in seconds, and a part that is under it for less than this share of a time is passed over. */
const BLINK = 0.15;
const SHARE = 0.2;

/** Which hand of `clip` rests on what, and from when to when, read on the body it was made on: for its `rests`, which `fitClip` lays hands by. */
export function restsOf(
  clip: AnimationClip,
  touch: BodyTouch,
  { person, rest, near = 0.022, still = 0.12, least = 0.3 }: RestsFrom,
): ClipRest[] {
  const { skeleton } = touch;
  const { joints } = skeleton;
  const contact = new Contact(skeleton, touch, person);
  const at = (ref: string | number): number => jointOf(joints, ref);
  const { hips } = trunkOf(joints, person);
  const neck = at(person.neck);
  const sides = [person.left, person.right];
  const legs = sides.map((side) => [at(side.thigh), at(side.shin), at(side.foot)] as const);
  const count = Math.max(2, Math.ceil(clip.durationSec * LOOKS) + 1);
  const secondsOf = (f: number): number => (f / (count - 1)) * clip.durationSec;
  /** How far down the way from one joint to another is, as a cosine: 1 is straight down. */
  const down = (from: number, to: number): number => {
    const d = [0, 1, 2].map(
      (c) => (places[to * 3 + c] as number) - (places[from * 3 + c] as number),
    );
    return -(d[1] as number) / (Math.hypot(...d) || 1);
  };
  const seen = sides.map(() => [] as { on: number; at: readonly number[] }[]);
  for (let f = 0; f < count; f += 1) {
    const pose = sampled(clip, secondsOf(f), rest);
    skeleton.applyPose(pose);
    contact.follow();
    standIn(joints, pose);
    const isBent = -down(hips, neck) < BENT;
    sides.forEach((side, arm) => {
      const [upper, fore, hand] = [side.upperArm, side.forearm, side.hand].map(at) as [
        number,
        number,
        number,
      ];
      const hangs = down(upper, fore) > HANGS && down(fore, hand) > HANGS;
      const { far, on } = contact.nearestTo(arm);
      const leg = legs.find((one) => one.includes(on));
      const bone = leg === undefined ? -1 : leg.indexOf(on);
      const lies =
        leg !== undefined && bone < 2 && down(leg[bone] as number, leg[bone + 1] as number) < LIES;
      const isOn = far < near && (leg === undefined ? !hangs : lies || (isBent && bone < 2));
      /* Where the hand is as whatever is under it sees it, which is what it is still against. */
      const d = [0, 1, 2].map(
        (c) => (places[hand * 3 + c] as number) - (places[Math.max(0, on) * 3 + c] as number),
      ) as [number, number, number];
      const back = new Float64Array(4);
      for (let c = 0; c < 4; c += 1)
        back[c] = (turns[Math.max(0, on) * 4 + c] as number) * (c < 3 ? -1 : 1);
      const own = new Float64Array(3);
      turnInto(own, 0, back, 0, ...d);
      (seen[arm] as { on: number; at: readonly number[] }[]).push({
        on: isOn ? on : -1,
        at: [...own],
      });
    });
  }
  const step = clip.durationSec / (count - 1);
  return seen.flatMap((pictures, arm) => {
    const holds = pictures.map((one, f) => {
      if (one.on < 0) return false;
      const beside = pictures[f > 0 ? f - 1 : 1];
      if (beside === undefined || beside.on !== one.on) return true;
      return Math.hypot(...one.at.map((x, c) => x - (beside.at[c] as number))) / step < still;
    });
    const spans: [number, number][] = [];
    holds.forEach((is, f) => {
      if (!is) return;
      const last = spans[spans.length - 1];
      if (last !== undefined && (f - last[1]) * step <= BLINK + step) last[1] = f;
      else spans.push([f, f]);
    });
    return spans
      .filter(([a, b]) => (b - a) * step >= least)
      .map(([a, b]) => {
        const under = new Map<number, number>();
        for (let f = a; f <= b; f += 1) {
          const { on } = pictures[f] as { on: number };
          if (on >= 0) under.set(on, (under.get(on) ?? 0) + 1);
        }
        const most = Math.max(...under.values());
        return {
          joint: at((sides[arm] as (typeof sides)[number]).hand),
          on: [...under]
            .filter(([, times]) => times >= most * SHARE)
            .sort((x, y) => y[1] - x[1])
            .map(([joint]) => joint),
          from: secondsOf(a),
          to: secondsOf(b),
        };
      });
  });
}
