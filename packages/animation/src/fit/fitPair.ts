/**
 * Two people who have to do with each other, on whatever two bodies they are given to: a hand on a shoulder, somebody helped up, a dance.
 *
 * Two clips that were recorded together fit the two who were recorded. On anybody else the hand is in the shoulder or beside it, and one's belly is in the other's. So what is kept is **what they do and not where that was**. It is gone over from beginning to end three times, since each needs all of the one before:
 *
 * 1. Both are drawn out of each other as far as their trunks need. **How far is known beforehand and so it comes in time**: it sets out before they meet and not in the picture they do, and a foot that stands stays where it stands while its owner is drawn over it.
 * 2. For every hold a place on whom they hold and a way for the elbow are chosen once, for all of its time, by how deep hand and arm are in the other one (`HoldOn`).
 * 3. The hands go there, and a hand that holds nothing is kept off.
 *
 * What comes out are two clips again, that are played in step and need nothing more done.
 *
 * What it gives up is weight: whoever is lifted goes where they were recorded to and not where these arms have them. What would make it wrong is a hold that nobody of that size can reach, which is told: `off` says how far each stayed from where it was to be, and `inside` how deep its hand and its arm are in whom it holds. **A hand that arrived says nothing of its arm.**
 */
import type { AnimationClip, MeshData } from '@driftengine/drft';
import type { JointRef, PersonJoints } from '../alive/standing.ts';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { onGround } from '../take/footfalls.ts';
import type { OnGround } from '../take/footfalls.ts';
import type { Frames } from '../take/frames.ts';
import { clipOf, framesOf, placesIn } from '../take/frames.ts';
import { planted } from '../take/planted.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { legsRound } from './legsRound.ts';
import { armsRound } from './armsRound.ts';
import { evenElbows, evenHands } from './evenElbows.ts';
import { FingersOn } from './fingersOn.ts';
import { LowHands } from './lowHands.ts';
import { HoldOn } from './pairHold.ts';
import type { Chosen } from './pairHold.ts';
import { PairLegs } from './pairLegs.ts';
import type { PairLeg } from './pairLegs.ts';
import { PRESS, PairWays } from './pairWays.ts';
import type { Holding } from './pairWays.ts';
import { LandsOn } from './pairLands.ts';
import type { PairLand } from './pairLands.ts';

/** One of the two: their movement, and the body that does it. */
export interface PairSide {
  readonly clip: AnimationClip;
  readonly skeleton: Skeleton;
  readonly rest: Pose;
  readonly person: PersonJoints;
  readonly touch: BodyTouch;
  readonly limits?: JointLimits;
  /** What they are drawn with, skin and clothes and no hair: then a palm is laid on what is seen. By `touch` alone it may hover by as much as a shoulder changes when its arm comes down. */
  readonly drawn?: readonly MeshData[];
  /** How heavy they are beside the other, who goes the farther for it. 1 unless said, and 0 is not moved at all. */
  readonly weight?: number;
}
/** A hand of one of them on the other. */
export interface PairHold {
  /** Whose hand: 0 is the first of the two. */
  readonly by: 0 | 1;
  readonly hand: 'left' | 'right';
  /** The joint of the other whose part of the body it is on, and how far along the bone to the next: 0 is at the joint and 1 at its end. */
  readonly on: JointRef;
  readonly along?: number;
  /** From which side the hand comes, as the other stands built, looking along +z: `[0, 0, -1]` is on their back. */
  readonly from: readonly [number, number, number];
  /** Which way its fingers point, the same way told. On from the forearm along their skin unless said. */
  readonly fingers?: readonly [number, number, number];
  /** From when to when it is there, in seconds of the clip. It comes and goes over `ease` before and after. All the while unless said. */
  readonly starts?: number;
  readonly ends?: number;
}
/** Where the two stand to each other, and what one of them holds of the other. */
export interface PairOptions {
  /** Where the second stands as it begins, from the first: to their left, ahead, and how far turned to the left, in metres and radians. */
  readonly place: readonly [number, number, number];
  readonly holds?: readonly PairHold[];
  /** Blows of one that land on the other: each is on them at its moment where it was as they were recorded, two centimetres deep. */
  readonly lands?: readonly PairLand[];
  readonly ease?: number;
  readonly rate?: number;
}
/** Two clips that fit each other on these two bodies, and by how much they were off before. */
export interface PairFitted {
  readonly clips: readonly [AnimationClip, AnimationClip];
  /** How far each hold was from its place, or its palm from the skin there, at most while it was wholly there, in metres. */
  readonly off: readonly number[];
  /** How deep its hand and its forearm were in whom it holds then, at most, in metres: a centimetre is flesh, and three are a hand in somebody. */
  readonly inside: readonly { readonly hand: number; readonly arm: number }[];
  /** How far each blow of `lands` is from where it landed as it was recorded, in metres: NaN for one that did not land there either. */
  readonly landed: readonly number[];
  /** How deep each leg of the two is in the other one, before and after: the first's left and right, and then the second's. */
  readonly legs: readonly PairLeg[];
  /** How deep the two were in each other at most, before and after, in metres. */
  readonly before: number;
  readonly after: number;
  /** How far they were drawn apart at most. */
  readonly apart: number;
}

const ease3 = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
/** So long before and after they are in each other they are drawn apart, in seconds. */
const BEFORE = 0.2;
/** How far a palm is pressed in is evened over so long to either side, in seconds. */
const PRESSES = 0.1;
/** In so many pictures of a hold it is asked how it goes. */
const ASKED = 5;

/** A hold is off where its palm stays farther than this from its place, in metres. */
const HOLDS = 0.02;
/**
 * By how much farther than its arm is long somebody is let reach, in metres, and whether what they lean after it is counted beforehand. One after the other, and what came out best is taken:
 * they lean into it, and how far says no number beforehand.
 */
type Counts = 'nothing' | 'lean' | 'room';
const TRIES: readonly (readonly [reach: number, counts: Counts])[] = [
  [Infinity, 'nothing'],
  [Infinity, 'room'],
  [Infinity, 'lean'],
  [0.14, 'nothing'],
  [0.07, 'lean'],
  [0.07, 'room'],
  [0, 'nothing'],
];
/** A leg that is still so deep in the other one after its knee went round is stuck there, in metres. */
const STUCK = 0.02;
/** And for that they go no farther than whoever holds reaches with so much of a lean, in metres. */
const FOR_LEGS = 0.07;
/** So little is as good as nothing, in metres by seconds: then nothing more is tried. */
const HARDLY = 0.002;
/** What a metre in each other is beside one that a hand is off: at the deepest, and for a second. */
const IN_EACH_OTHER = 0.25;
const FOR_LONG = 2;
/** So many of the attempts are finished, with knees that go round, where legs are in each other in the best: which of them is best is known after that. */
const FINISHED = 2;
/** And one of a leg in the other one for a second. */
const LEGS = 1.2;
/** And one that a blow is off. Said as a hand that holds is, throws were had whose legs went clear and whose blow went past. */
const LANDED = 2.5;

/**
 * Bring two movements that were recorded together onto two other bodies, so that a hand is on the shoulder and not in it.
 *
 * As far out of each other as they need to be; and where a hand does not get to whom it holds for it, again and nearer, until all of them hold or it is of no more use. So a pair whose
 * hands hold at once is done once, and one that cannot, or whose legs go through each other, is done as often as there are ways to try (`TRIES`).
 */
export function fitPair(one: PairSide, two: PairSide, options: PairOptions): PairFitted {
  const both = pairOf(one, two, options);
  const tried: { readonly one: (typeof TRIES)[number]; readonly wrong: number }[] = [];
  const gone: (readonly [Float64Array, Float64Array])[] = [];
  /* Their legs are brought round each other once, in the attempt that is taken: that is half of the time one takes, and says nothing of which it is. */
  for (const one of TRIES) {
    /* An arm that is let reach farther than it has to is let go nowhere else: that is the attempt before once more. */
    const ways = waysFor(both, options, ...one);
    if (gone.some((was) => was.every((way, i) => way.every((x, k) => x === ways[i]![k])))) continue;
    gone.push(ways);
    const result = fitWithin(both, options, ...one, false, ways);
    tried.push({ one, wrong: wrongOf(result) });
    const { fitted, pressed } = result;
    if (beyond(fitted.off) + beyond(landedOf(fitted)) === 0 && pressed < HARDLY) break;
  }
  tried.sort((a, b) => a.wrong - b.wrong);
  let best = fitWithin(both, options, ...tried[0]!.one, true);
  for (const { one } of tried.slice(1, FINISHED)) {
    if (best.legs < HARDLY) break;
    const other = fitWithin(both, options, ...one, true);
    if (wrongOf(other) < wrongOf(best)) best = other;
  }
  return best.fitted;
}

type Tried = ReturnType<typeof fitWithin>;
const beyond = (all: readonly number[]): number =>
  all.reduce((sum, far) => sum + Math.max(0, far - HOLDS), 0);
const landedOf = ({ landed }: PairFitted): number[] => landed.filter((far) => !Number.isNaN(far));
/** What is wrong with an attempt, in metres of a hand that is off. */
const wrongOf = ({ fitted, pressed, legs }: Tried): number =>
  beyond(fitted.off) +
  LANDED * beyond(landedOf(fitted)) +
  IN_EACH_OTHER * fitted.after +
  FOR_LONG * pressed +
  LEGS * legs;

/** Every so many pictures the legs of an attempt are asked. */
const LEGS_ASKED = 3;
/** How deep all four legs are in whom they are not of and for how long, in metres by seconds: an attempt is not only its hands and trunks. */
function legsIn(
  legs: PairLegs,
  count: number,
  rate: number,
  poseBoth: (f: number) => void,
): number {
  let sum = 0;
  for (let f = 0; f < count; f += LEGS_ASKED) {
    poseBoth(f);
    legs.follow();
    for (const leg of legs.legs) sum += Math.max(0, legs.deep(leg) - STUCK / 2);
  }
  return (sum * LEGS_ASKED) / rate;
}
/** How deep their legs are in each other over all of it, beyond what is flesh. */
const inLegs = (deep: Float64Array): number =>
  deep.reduce((sum, one) => sum + Math.max(0, one - STUCK / 2), 0);

/** The two as they were recorded, and what is asked of them once and not for every reach. */
interface Pair {
  readonly both: readonly [Side, Side];
  readonly given: readonly { readonly turns: Float32Array; readonly moves: Float32Array }[];
  readonly count: number;
  readonly legs: PairLegs;
  readonly legsBefore: ReturnType<PairLegs['deepest']>;
  readonly ways: PairWays;
  readonly lands: readonly LandsOn[];
  /** What was best for each hold in the attempt before. */
  readonly chosen: Map<PairHold, Chosen>;
}

function pairOf(one: PairSide, two: PairSide, { place, lands = [], rate = 60 }: PairOptions): Pair {
  if (one.skeleton === two.skeleton || one.touch === two.touch)
    throw new Error(
      'fitPair: two people of one kind need a skeleton and a touch each, or each is posed as the other',
    );
  const both = [one, two].map((side, i) => {
    const { joints } = side.skeleton;
    return {
      ...side,
      joints,
      frames: framesOf(side.clip, side.rest, { rate }),
      base: i === 0 ? ([0, 0, 0] as const) : place,
      hips: trunkOf(joints, side.person).hips,
      pose: createPose(joints.length),
      at: new Float32Array(16),
    };
  }) as unknown as readonly [Side, Side];
  const [a, b] = both;
  const count = Math.min(a.frames.count, b.frames.count);
  for (const side of both) {
    side.frames.count = count;
    side.low = new LowHands(side.skeleton, side.person, side.hips, count);
  }
  const legs = new PairLegs(both);
  const poseBoth = (f: number): void => {
    for (const side of both) poses(side, f);
  };
  const landing = lands.map((land) => new LandsOn(land, both));
  for (const one of landing) one.finds(poseBoth, count, rate);
  for (const one of landing) one.makesWay(landing);
  return {
    both,
    lands: landing,
    chosen: new Map(),
    given: both.map(({ frames }) => ({ turns: frames.turns.slice(), moves: frames.moves.slice() })),
    count,
    legs,
    legsBefore: legs.deepest(count, poseBoth),
    ways: new PairWays(both, count, rate, legs, poseBoth),
  };
}

/** How far each of the two goes for their trunks, with arms that may be so much too short. */
function waysFor(
  { both, given, lands, ways }: Pair,
  { holds = [], ease = 0.18 }: PairOptions,
  reach: number,
  counts: Counts,
): readonly [Float64Array, Float64Array] {
  both.forEach(({ frames }, i) => {
    frames.turns.set(given[i]!.turns);
    frames.moves.set(given[i]!.moves);
  });
  const reaches = holds.map((hold) => new Reach(hold, both, ease));
  return ways.choose([...reaches, ...lands], reach, counts);
}

/** The same, with nobody drawn farther from whom they hold than their arm and `reach` go. */
function fitWithin(
  { both, given, count, legs, legsBefore, ways, lands, chosen }: Pair,
  { holds = [], ease = 0.18, rate = 60 }: PairOptions,
  reach: number,
  counts: Counts,
  withLegs: boolean,
  known?: readonly [Float64Array, Float64Array],
): { readonly fitted: PairFitted; readonly pressed: number; readonly legs: number } {
  const [a, b] = both;
  const asRecorded = (): void =>
    both.forEach(({ frames }, i) => {
      frames.turns.set((given[i] as { turns: Float32Array }).turns);
      frames.moves.set((given[i] as { moves: Float32Array }).moves);
    });
  asRecorded();
  /* What a body was kept off in the attempt before is nothing to this one. */
  for (const { touch } of both) touch.forget();
  const dt = 1 / rate;
  const poseBoth = (f: number): void => {
    for (const side of both) poses(side, f);
  };

  const stood = both.map(({ frames, joints, rest, person }) =>
    onGround(frames, placesIn(frames, joints, rest), joints, person),
  );
  const { before } = ways;
  const reaches = holds.map((hold) => new Reach(hold, both, ease));
  const apart = (stuck: ((picture: number) => boolean) | null): number =>
    drawnApart(
      both,
      count,
      (stuck === null ? known : undefined) ??
        ways.choose(
          [...reaches, ...lands],
          /* For a leg nobody lets go: here an arm counts, however far it was let reach for a trunk. */
          stuck === null ? reach : Math.min(reach, FOR_LEGS),
          counts,
          stuck,
        ),
      stood,
    );
  const round = (): Float64Array =>
    legsRound(
      both,
      legs,
      stood.map(({ down }) => down),
      count,
      Math.round(BEFORE * rate),
      poseBoth,
      rate,
      reaches,
    );
  let most = apart(null);
  if (withLegs) {
    /* A knee first, which moves nobody; and where that is not enough, a leg in a leg is as good a reason to stand farther apart as a knee in a belly. */
    const left = round();
    if (left.some((deep) => deep > STUCK)) {
      const kept = both.map(
        ({ frames: { turns, moves } }) => [turns.slice(), moves.slice()] as const,
      );
      const [was, wasMost] = [inLegs(left), most];
      asRecorded();
      most = apart((f) => (left[f] as number) > STUCK);
      /* Farther apart is not always farther out: a knee that went round from where they stood may find no way from where they stand now. */
      if (inLegs(round()) >= was) {
        kept.forEach(([turns, moves], i) => {
          (both[i] as Side).frames.turns.set(turns);
          (both[i] as Side).frames.moves.set(moves);
        });
        most = wasMost;
      }
    }
  }

  /* Asked of what comes out: an arm that reaches takes its trunk along, and into whom it was just drawn out of. */
  const told = (): void => {
    const deep = a.touch.overlaps({ touch: b.touch, model: b.at, mine: a.at });
    after = Math.max(after, deep);
    pressed += Math.max(0, deep - PRESS) * dt;
  };
  /* Hands off whom they are in, as they go. What holds is put where it holds after this. */
  const last = (count - 1) / rate;
  const grips = holds.map((hold) => ({
    on: new HoldOn(hold, both[hold.by], both[hold.by === 0 ? 1 : 0]),
    starts: hold.starts ?? -Infinity,
    ends: hold.ends ?? Infinity,
    ...easesOf(hold, holds, ease),
    isChosen: false,
  }));
  /*
   * An arm that is in the other one goes round them first, as it is bent. Pushed out by its hand alone it came out straight, and somebody who was
   * thrown held an arm out past whoever threw them for a third of it.
   */
  const isBusy = (by: 0 | 1, hand: 'left' | 'right', f: number): boolean =>
    holds.some(
      ({ by: whose, hand: which, on, starts = -Infinity, ends = Infinity }) =>
        f / rate > starts - ease &&
        f / rate < ends + ease &&
        (whose === by ? which === hand : armOf(both[by as 0 | 1] as Side, on) === hand),
    ) || lands.some((one) => one.isWith(by, hand, f / rate));
  armsRound(
    both,
    { count, ease: Math.round(BEFORE * rate), rate },
    (by, hand, f) => !isBusy(by, hand, f),
    poseBoth,
  );
  let after = 0;
  /** How deep and for how long, in metres by seconds, beyond what two who lean on each other are. */
  let pressed = 0;
  for (let f = 0; f < count; f += 1) {
    for (const side of both) poses(side, f);
    a.touch.keepOff(a.pose, { touch: b.touch, model: b.at, mine: a.at }, undefined, dt);
    b.touch.keepOff(b.pose, { touch: a.touch, model: a.at, mine: b.at }, undefined, dt);
    for (const { frames, joints, pose, low } of both) {
      const o = f * joints.length * 4;
      low.sees(f, pose, frames.turns, o);
      /* Its legs are kept off as they are found. */
      frames.turns.set(pose.rotation, o);
    }
  }

  for (const { low, frames, joints } of both) {
    low.settles(rate);
    for (let f = 0; f < count; f += 1) low.writes(f, frames.turns, f * joints.length * 4);
  }

  /** Whether somebody has hold of an arm of theirs in a picture: moved after that, it is drawn out of the hand that has it. */
  const isHeld = (by: number, arm: 'left' | 'right', f: number): boolean =>
    grips.some(
      ({ on, starts, ends }) =>
        on.hold.by !== by && on.onArm === arm && f / rate > starts - ease && f / rate < ends + ease,
    );
  /** Hands and elbows that leap, evened: of an arm that somebody has hold of before that hand is put there, and of the others after. */
  const evens = (isAfter: boolean): void =>
    both.forEach((side, i) => {
      const { turns } = given[i] as { turns: Float32Array };
      const stands = (f: number): void => poses(side, f);
      const stays = (arm: 'left' | 'right', f: number): boolean => isAfter && isHeld(i, arm, f);
      const holds = (hand: 'left' | 'right', f: number): boolean =>
        grips.some(
          ({ on: { hold }, starts, ends }) =>
            hold.by === i && hold.hand === hand && f / rate >= starts && f / rate <= ends,
        );
      evenHands(side, turns, count, rate, stands, (hand, f) => stays(hand, f) || holds(hand, f));
      evenElbows(side, turns, count, rate, stands, stays);
    });
  if (grips.some(({ on }) => on.onArm !== null)) {
    evens(false);
    /* And it goes round whoever has it before that, or it is through them in the hand that holds it. */
    armsRound(both, { count, ease: Math.round(BEFORE * rate), rate }, isHeld, poseBoth);
  }
  /* An arm that reaches takes the trunk along, and the other arm with it: where somebody holds with both, each is chosen once more with the other one where it is. */
  for (const grip of [
    ...grips,
    ...grips.filter(({ on }, i) => grips.some((o, k) => k !== i && o.on.hold.by === on.hold.by)),
  ]) {
    const { on, starts, ends } = grip;
    const [from, to] = [Math.max(0, starts), Math.min(last, ends)];
    if (to < from) continue;
    const pictures = Array.from({ length: ASKED }, (_, k) =>
      Math.round((from + ((to - from) * (k + 0.5)) / ASKED) * rate),
    );
    const best = on.choose(
      [...new Set(pictures)],
      (f) => {
        for (const side of both) poses(side, f);
        for (const other of grips) {
          const now = f / rate;
          if (other === grip || !other.isChosen || now < other.starts || now > other.ends) continue;
          other.on.follow();
          other.on.reach(1, dt, true);
        }
      },
      {
        /* What the quick ones had is where those go on from. The one that is taken looks for itself: begun from there it stopped at what was passable, and a forearm was four centimetres in a side. */
        known: withLegs ? undefined : chosen.get(on.hold),
        isRough: !withLegs,
        all: Array.from({ length: count }, (_, f) => f).filter(
          (f) => f / rate >= starts - grip.comes && f / rate <= ends + grip.goes,
        ),
        standAt: poseBoth,
      },
    );
    chosen.set(on.hold, best);
    grip.isChosen = true;
  }
  /*
   * Gone over three times to find how far each palm is to be pressed in and where its place has gone to, in every picture, and once more to put it there. Twice was not enough for a hand on a thigh that is drawn
   * up: what it was brought back by moved the arm, and that the place.
   */
  const wide = Math.max(1, Math.round(PRESSES * rate));
  for (const pass of grips.length > 0 ? [0, 1, 2, 3] : []) {
    const isLast = pass === 3;
    const needs = grips.map(() => new Float64Array(count).fill(NaN));
    grips.forEach(({ on, starts, ends }) => {
      on.begin();
      if (pass > 0) return;
      const middle = (Math.max(0, starts) + Math.min(last, ends)) / 2;
      for (const side of both)
        poses(side, Math.max(0, Math.min(count - 1, Math.round(middle * rate))));
      on.follow();
      on.reach(1, dt, true);
      on.sees();
      on.begin();
    });
    for (let f = 0; f < count; f += 1) {
      const now = f / rate;
      for (const side of both) poses(side, f);
      const there = grips.map((grip, i) => ({
        on: grip.on,
        needs: needs[i] as Float64Array,
        weight: weightOf(grip, now),
      }));
      const holding = there.filter(({ weight }) => weight > 0);
      /* Twice where both hands of somebody hold: the second takes the trunk along, and the first with it. */
      for (const trunk of [0.6, 0])
        for (const { on, weight } of holding) {
          on.follow();
          const short = on.reach(weight, trunk > 0 ? dt : 0, false, trunk, f);
          if (!isLast || trunk > 0 || weight < 1) continue;
          on.off = Math.max(on.off, short);
        }
      /* Asked some ten times a second: what is between is evened over more than that. */
      for (const { on, weight, needs: own } of f % wide === 0 ? holding : []) {
        if (weight < 1) continue;
        on.follow();
        if (isLast) on.off = Math.max(on.off, on.hovers());
        else {
          own[f] = on.wants();
          on.asksPlace(f);
        }
      }
      if (!isLast) continue;
      for (const { frames, joints, pose } of both) {
        frames.turns.set(pose.rotation, f * joints.length * 4);
        frames.moves.set(pose.translation, f * joints.length * 3);
      }
      for (const { skeleton, pose } of both) skeleton.applyPose(pose);
      told();
    }
    if (!isLast) grips.forEach(({ on }, i) => on.presses(needs[i] as Float64Array, wide));
  }
  laysFingers(both, grips, { count, rate, wide }, poseBoth);
  for (const one of lands) one.aims(poseBoth, rate);
  for (let f = 0; f < count && lands.length > 0; f += 1) {
    const now = f / rate;
    poseBoth(f);
    let isAny = false;
    for (const one of lands) isAny = one.lands(now) || isAny;
    for (const one of lands) one.told(now, rate);
    if (!isAny) continue;
    for (const { frames, joints, pose } of both)
      frames.turns.set(pose.rotation, f * joints.length * 4);
  }
  evens(true);
  /* An arm that holds nobody and strikes nobody goes round whom it would go through. The last of all: evened after it, it was back in them. */
  armsRound(
    both,
    { count, ease: Math.round(BEFORE * rate), rate },
    (by, hand, f) =>
      !grips.some(
        ({ on: { hold }, starts, ends }) =>
          hold.by === by &&
          hold.hand === hand &&
          f / rate > starts - ease &&
          f / rate < ends + ease,
      ) &&
      !isHeld(by, hand, f) &&
      !lands.some((one) => one.isWith(by, hand, f / rate)),
    poseBoth,
  );
  for (let f = 0; f < count && grips.length === 0; f += 1) {
    poseBoth(f);
    told();
  }
  /* How far off each hand is as it all came out, and not as it was when it was put there. */
  for (let f = 0; f < count; f += wide) {
    const holding = grips.filter(({ starts, ends }) => f / rate >= starts && f / rate <= ends);
    if (holding.length === 0) continue;
    poseBoth(f);
    for (const { on } of holding) {
      on.follow();
      on.off = Math.max(on.off, on.hovers());
    }
  }
  const clips = both.map(({ frames, clip, rest }) =>
    clipOf({ ...frames, count }, clip.name, rest),
  ) as unknown as readonly [AnimationClip, AnimationClip];
  const fitted = {
    clips,
    off: grips.map(({ on }) => on.off),
    landed: lands.map(({ off }) => off),
    inside: grips.map(({ on: { inside } }) => ({
      hand: Math.max(0, inside.hand),
      arm: Math.max(0, inside.arm),
    })),
    legs: legs.told(legsBefore, withLegs ? legs.deepest(count, poseBoth) : legsBefore, rate),
    before,
    after,
    apart: most,
  };
  return { fitted, pressed, legs: legsIn(legs, count, rate, poseBoth) };
}

interface Side extends PairSide {
  readonly joints: Skeleton['joints'];
  readonly frames: Frames;
  readonly base: readonly [number, number, number];
  readonly hips: number;
  readonly pose: Pose;
  readonly at: Float32Array;
  low: LowHands;
}

/** One of them as they are in a picture, from where they stand as it begins. */
function poses({ frames, joints, pose, rest, base, at, skeleton }: Side, f: number): void {
  const n = joints.length;
  pose.rotation.set(frames.turns.subarray(f * n * 4, (f + 1) * n * 4));
  pose.translation.set(frames.moves.subarray(f * n * 3, (f + 1) * n * 3));
  pose.scale.set(rest.scale);
  const [c, s] = [Math.cos(base[2]), Math.sin(base[2])];
  at.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, base[0], 0, base[1], 1]);
  skeleton.applyPose(pose);
}

/**
 * An arm that holds: how long it is, and how far it is to whom it holds.
 *
 * **What holds comes before a leg.** A knee that is in a belly is drawn out of it by both standing farther apart, and in a throw that was forty centimetres: every leg was free, and both hands
 * held on to nothing, a forearm's length from whom they threw. A hold is what makes it one, so an arm that is too short costs more than anything else does; what is left of a leg is told.
 */
class Reach implements Holding {
  readonly arm: number;
  readonly by: 0 | 1;
  private readonly shoulder: number;
  private readonly on: number;
  private readonly next: number;
  private readonly along: number;
  constructor(
    private readonly hold: PairHold,
    private readonly both: readonly [Side, Side],
    private readonly ease: number,
  ) {
    this.by = hold.by;
    const { joints, person, rest } = both[hold.by];
    const { upperArm, forearm, hand } = person[hold.hand];
    const long = (ref: JointRef): number => {
      const j = jointOf(joints, ref) * 3;
      return Math.hypot(...rest.translation.subarray(j, j + 3));
    };
    this.shoulder = jointOf(joints, upperArm);
    this.arm = long(forearm) + long(hand);
    const theirs = both[hold.by === 0 ? 1 : 0].joints;
    this.on = jointOf(theirs, hold.on);
    this.next = theirs.findIndex(({ parent }) => parent === this.on);
    this.along = this.next < 0 ? 0 : (hold.along ?? 0);
  }

  toward = (now: number): readonly [number, number, number] | null => {
    const { starts = -Infinity, ends = Infinity } = this.hold;
    if (now < starts - this.ease || now > ends + this.ease) return null;
    const shoulder = placed(this.both[this.by], this.shoulder);
    const other = this.both[this.by === 0 ? 1 : 0];
    const held = placed(other, this.on);
    if (this.along > 0) {
      const next = placed(other, this.next);
      for (let c = 0; c < 3; c += 1) held[c]! += (next[c]! - held[c]!) * this.along;
    }
    return held.map((x, c) => x - (shoulder[c] as number)) as unknown as [number, number, number];
  };
}
interface Grip {
  readonly on: HoldOn;
  readonly starts: number;
  readonly ends: number;
  /** Over how long its hand comes there before, and goes after, in seconds. */
  readonly comes: number;
  readonly goes: number;
}
/** No hand comes or goes in less than this, in seconds. */
const SOONEST = 0.07;
/**
 * How long before a hold its hand sets out and how long after it that is on its way: over `ease`, and **not while the same hand still holds somewhere else**. The next hold drew it off for a sixth of a second in
 * which it was told to hold on, and the arm was thrown from the one to the other.
 */
function easesOf(
  { by, hand, starts = -Infinity, ends = Infinity }: PairHold,
  all: readonly PairHold[],
  ease: number,
): Pick<Grip, 'comes' | 'goes'> {
  let [comes, goes] = [ease, ease];
  for (const other of all) {
    if (other.by !== by || other.hand !== hand) continue;
    const [from, to] = [other.starts ?? -Infinity, other.ends ?? Infinity];
    if (to <= starts && from < starts) comes = Math.min(comes, Math.max(SOONEST, starts - to));
    if (from >= ends && to > ends) goes = Math.min(goes, Math.max(SOONEST, from - ends));
  }
  return { comes, goes };
}
/** Which arm of somebody a joint is of, or null. */
function armOf({ joints, person }: Side, ref: JointRef): 'left' | 'right' | null {
  const tops = [person.left, person.right].map(({ upperArm }) => jointOf(joints, upperArm));
  for (let j = jointOf(joints, ref); j >= 0; j = joints[j]?.parent ?? -1) {
    const k = tops.indexOf(j);
    if (k >= 0) return k === 0 ? 'left' : 'right';
  }
  return null;
}
/** How wholly it holds at a time, from nought to one. */
const weightOf = ({ starts, ends, comes, goes }: Grip, now: number): number =>
  Math.min(ease3((now - starts + comes) / comes), ease3((ends + goes - now) / goes));
/** The fingers of every hand that holds laid on whom it holds, one by one, and then how deep that hand and its arm are in them. */
function laysFingers(
  both: readonly [Side, Side],
  grips: readonly Grip[],
  { count, rate, wide }: { count: number; rate: number; wide: number },
  poseBoth: (picture: number) => void,
): void {
  for (const grip of grips) {
    const { on, starts, ends } = grip;
    const { mine, other, hold } = on;
    const side = both[hold.by];
    const hand = jointOf(side.joints, side.person[hold.hand].hand);
    const fingers = new FingersOn(mine, other, on.theirs, hand, count);
    const isWhole = (f: number): boolean => f / rate >= starts && f / rate <= ends;
    for (let f = 0; f < count; f += 1) {
      if (f % wide !== 0 || !isWhole(f)) continue;
      poseBoth(f);
      fingers.asks(f);
    }
    fingers.settles(wide);
    for (let f = 0; f < count; f += 1) {
      const now = f / rate;
      const weight = weightOf(grip, now);
      if (weight <= 0) continue;
      poseBoth(f);
      fingers.lays(side.pose, f, weight);
      side.frames.turns.set(side.pose.rotation, f * side.joints.length * 4);
      if (f % wide !== 0 || !isWhole(f)) continue;
      side.skeleton.applyPose(side.pose);
      on.follow();
      on.remembers();
    }
  }
}
/** Where a joint of somebody is in the room. */
function placed({ skeleton: { world }, at }: Side, joint: number): [number, number, number] {
  const o = joint * 16 + 12;
  return [0, 1, 2].map(
    (c) =>
      (at[c] as number) * (world[o] as number) +
      (at[4 + c] as number) * (world[o + 1] as number) +
      (at[8 + c] as number) * (world[o + 2] as number) +
      (at[12 + c] as number),
  ) as [number, number, number];
}

/** Both moved out of each other as was chosen, with their feet where they stand. Answers how far apart they were drawn at most. */
function drawnApart(
  both: readonly [Side, Side],
  count: number,
  ways: readonly [Float64Array, Float64Array],
  stood: readonly OnGround[],
): number {
  let most = 0;
  for (let f = 0; f < count; f += 1) {
    const by = [0, 1, 2].map(
      (c) => (ways[1][f * 3 + c] as number) - (ways[0][f * 3 + c] as number),
    );
    most = Math.max(most, Math.hypot(...by));
  }
  both.forEach((side, i) => {
    const { frames, joints, rest, person, hips, base } = side;
    const by = ways[i] as Float64Array;
    const n = joints.length;
    const [c, s] = [Math.cos(base[2]), Math.sin(base[2])];
    let far = 0;
    for (let f = 0; f < count; f += 1) {
      const [x, y, z] = [by[f * 3] as number, by[f * 3 + 1] as number, by[f * 3 + 2] as number];
      const o = (f * n + hips) * 3;
      frames.moves[o] = (frames.moves[o] as number) + c * x - s * z;
      frames.moves[o + 1] = (frames.moves[o + 1] as number) + y;
      frames.moves[o + 2] = (frames.moves[o + 2] as number) + s * x + c * z;
      far = Math.max(far, Math.hypot(x, y, z));
    }
    /* A foot that stood in the recording stands, wherever the rest of them is drawn. */
    if (far > 1e-4)
      planted(frames, placesIn(frames, joints, rest), stood[i]!, joints, person, rest);
  });
  return most;
}
