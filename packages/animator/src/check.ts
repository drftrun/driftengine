/**
 * What a body cannot do, looked for on every frame of a movement, and said so that whoever made it can put it right.
 *
 * Each limit is one somebody watching sees the moment it is passed, and was measured on recorded people. What it cannot tell is
 * whether a movement is any good: one that passes all of this may still say nothing.
 */
import { asideOf, reversedOf, rolledOf } from './aside.ts';
import { armInside } from './clear.ts';
import { foldable, foldsOf } from './knees.ts';
import type { Movement } from './movement.ts';
import { placeOf, placesOf, turnAt } from './movement.ts';
import type { Landing } from './embody.ts';
import type { Paired, PersonRig, Side } from './person.ts';
import { SIDES } from './person.ts';
import type { Limits } from './held.ts';
import { LET_BY, pastEnds } from './held.ts';
import { meetsFloor, trunkPace } from './pace.ts';
import { legsMeet } from './rods.ts';
import { LEG } from './shape.ts';
import type { V } from './turns.ts';
import { DEG, back, dot, joined, long, minus, twistOf, unit, vec } from './turns.ts';

/** What a body cannot do, by name: see `checkMovement` for what each is. */
export type Wrong =
  | 'under-the-floor'
  | 'slides'
  | 'back-to-front'
  | 'bent'
  | 'jumps'
  | 'through'
  | 'folded'
  | 'late'
  | 'reversed'
  | 'rolled'
  | 'sideways'
  | 'past'
  | 'snaps';
/** One thing a body could not do, where it is worst and what to do about it. */
export interface Finding {
  readonly wrong: Wrong;
  /** The part it is about, and the frame where it is worst. */
  readonly part: string;
  readonly frame: number;
  /** How much: metres, or degrees, and of a knee the degrees past what it folds. */
  readonly much: number;
  /** The same in a sentence, with what to do about it. */
  readonly says: string;
}

/** What is known of a movement that is checked. */
export interface Checking {
  readonly landing?: Landing | undefined;
  /** A movement that ends on the floor, or is thrown: its feet and its weight are nobody's to keep. */
  readonly falls?: boolean;
  /** It is done to them, as a blow that is taken is. With `falls`, it is seen to have hold of them at once. */
  readonly struck?: boolean;
  readonly loop?: boolean;
  /** How far each joint goes, where that is known: every one that is past it is said. */
  readonly limits?: Limits | undefined;
}

/** How far into each other two legs are before it is seen, and an arm into the trunk, in metres for legs of 0.8. */
const INTO = 0.045;
/** What evening a movement and standing it on the floor may add to a knee after it was opened, in degrees. */
const ADDED = 14;
/**
 * How far a knee is bent the wrong way, a sole rolled to a side and a hand bent aside at its wrist before it is said, in degrees.
 * On 207,501 frames of recorded people no knee is past 21 the wrong way, and fewer than one foot or hand in ten thousand past 48.
 * All three are well past where a joint stops, since a marker sits a little wrong on everybody: what is between is let by.
 */
const [REVERSED, ROLLED, ASIDE] = [25, 50, 50];
/** How far whoever is knocked down has moved their head by the fourth frame. */
const TAKEN = 0.14;

/**
 * How much the pace of a trunk changes from one frame to the next before it is said, in degrees: on its way into something that lands, and anywhere
 * else. Of 180,000 frames of recorded people one in ten thousand is past the first, and those are at a fighting art.
 */
const [STRIKES, SNAPS] = [13, 8.5];
/** For how many frames before it lands somebody is on their way into it, and how many about it, or about the floor, are the blow itself. */
const [INTO_IT, ABOUT] = [14, 5];

const SIDE: Readonly<Record<Side, string>> = { L: 'left', R: 'right' };

/** What a joint is called by whoever has one, and what to do where it is past its end. */
const CALLED: readonly (readonly [Paired | 'chest' | 'head', string, string])[] = [
  [
    'clavicle',
    'collar bone',
    'Bring that hand nearer to its shoulder, or turn the chest after it.',
  ],
  ['upperArm', 'shoulder', 'Point that elbow another way, or turn the chest toward the hand.'],
  ['forearm', 'elbow', 'Point that elbow another way.'],
  [
    'hand',
    'wrist',
    'Turn that palm less, or move its elbow so the forearm points where the hand does.',
  ],
  ['knuckle', 'fingers', 'Close that hand less.'],
  ['thigh', 'hip', 'Turn the pelvis with that leg, or point its knee another way.'],
  ['shin', 'knee', 'Point that knee another way, or put its foot farther from the hips.'],
  ['foot', 'ankle', 'Turn that foot the way its knee points, or raise its heel.'],
  ['toe', 'toes', 'Raise that heel less.'],
  ['head', 'neck', 'Turn the chest toward where they look.'],
  ['chest', 'trunk', 'Turn or lean the pelvis with the chest.'],
];
function calledOf(rig: PersonRig, joint: number): readonly [string, string] {
  for (let j = joint; j >= 0; j = rig.joints[j]?.parent ?? -1)
    for (const [part, called, advice] of CALLED) {
      if (part === 'chest' || part === 'head') {
        if (rig.part[part] === j || (part === 'head' && rig.part.neck === j))
          return [called, advice];
        continue;
      }
      for (const side of SIDES)
        if (rig.part[`${part}.${side}`] === j) return [`${SIDE[side]} ${called}`, advice];
    }
  return ['trunk', 'Turn or lean the pelvis with the chest.'];
}

/**
 * Where all of a movement is off at once or stops at once with nothing that would do that to anybody, where it is worst, or null: a part of what
 * `checkMovement` finds, and by itself quick enough to be asked while somebody changes it. Of `landing` only the frame is needed.
 */
export function snapIn(
  m: Movement,
  {
    landing,
    struck = false,
  }: { readonly landing?: Pick<Landing, 'frame'> | undefined; readonly struck?: boolean } = {},
  places = placesOf(m),
): Finding | null {
  const pace = trunkPace(m, places);
  const floor = meetsFloor(m, places);
  let [frame, most] = [-1, SNAPS];
  for (let f = 1; f < pace.length; f += 1) {
    const much = Math.abs((pace[f] as number) - (pace[f - 1] as number));
    const lands = landing === undefined ? -Infinity : landing.frame - f;
    if (much <= most || Math.abs(lands) < ABOUT) continue;
    if ((floor >= 0 && Math.abs(floor - f) < ABOUT) || (struck && f < ABOUT)) continue;
    if (lands > 0 && lands <= INTO_IT && much <= STRIKES) continue;
    [frame, most] = [f, much];
  }
  if (frame < 0) return null;
  const isOff = (pace[frame] as number) > (pace[frame - 1] as number);
  return {
    wrong: 'snaps',
    part: 'body',
    frame,
    much: most,
    says: `The whole body ${isOff ? 'is off at once' : 'stops dead'} at frame ${frame}, with nothing to ${isOff ? 'push' : 'stop'} it. Leave more time between the two poses about it, or even its time out.`,
  };
}

/** What nobody could do of a movement: each part that is past what a body does, with the frame where it is worst. Empty is a movement a body can do, and not yet a good one. */
export function checkMovement(
  m: Movement,
  { landing, falls = false, struck = false, limits }: Checking = {},
): Finding[] {
  const { rig, frames } = m;
  const { part } = rig;
  const k = rig.leg / LEG;
  const p = placesOf(m);
  const at = (f: number, j: number): V => placeOf(p, m, f, j);
  const found: Finding[] = [];
  /** The worst frame of something, where it is past what is allowed. */
  const worst = (
    wrong: Wrong,
    name: string,
    most: number,
    much: (f: number) => number,
    says: (much: number, f: number) => string,
  ): void => {
    let [frame, far] = [-1, most];
    for (let f = 0; f < frames; f += 1) {
      const x = much(f);
      if (x > far) [frame, far] = [f, x];
    }
    if (frame >= 0) found.push({ wrong, part: name, frame, much: far, says: says(far, frame) });
  };
  const cm = (x: number): string => `${(x * 100).toFixed(0)} cm`;
  const meet = legsMeet(m, p);
  worst(
    'through',
    'legs',
    INTO * k,
    (f) => meet[f] as number,
    (x, f) =>
      `The legs are ${cm(x)} into each other at frame ${f}. Send the foot that moves round the one that stands, or stand wider.`,
  );
  if (struck && falls && frames > 4) {
    const went = long(minus(at(4, part.head), at(0, part.head)));
    if (went < TAKEN * k)
      found.push({
        wrong: 'late',
        part: 'head',
        frame: 4,
        much: went,
        says: `The head has only moved ${cm(went)} by frame 4. Whoever is knocked down is seen to be at once: put the first pose of the fall at frame 4 or sooner.`,
      });
  }
  const snaps = snapIn(m, { landing, struck }, p);
  if (snaps !== null) found.push(snaps);
  for (const side of SIDES) {
    const [thigh, shin, foot, toe] = (['thigh', 'shin', 'foot', 'toe'] as const).map(
      (one) => part[`${one}.${side}`],
    ) as [number, number, number, number];
    const [sole, heel] = [rig.at[toe * 3 + 1] as number, (rig.at[foot * 3 + 1] as number) * 0.8];
    const name = `${SIDE[side]} foot`;
    worst(
      'under-the-floor',
      name,
      0.015 * k,
      (f) => Math.max(sole - at(f, toe)[1], heel - at(f, foot)[1]),
      (x, f) =>
        `The ${name} is ${cm(x)} under the floor at frame ${f}. Raise the hips or that foot there.`,
    );
    const lands = landing?.limb === 'foot' && landing.side === side;
    const [folds, limit] = [foldsOf(m, side, p), foldable(m, side, falls, p)];
    worst(
      'folded',
      `${SIDE[side]} leg`,
      ADDED,
      (f) => (folds[f] as number) - (limit[f] as number),
      (_, f) =>
        `The ${SIDE[side]} knee is folded ${(folds[f] as number).toFixed(0)} degrees at frame ${f}, farther than one goes. Raise the hips, or put that ankle farther from them.`,
    );
    const sideways: readonly (readonly [Wrong, string, number, Float64Array, string])[] = [
      [
        'reversed',
        `${SIDE[side]} leg`,
        REVERSED,
        reversedOf(m, side),
        `The ${SIDE[side]} knee is bent # degrees the wrong way at frame @. A knee only folds back: point it the other way, or turn the pelvis.`,
      ],
      [
        'rolled',
        name,
        ROLLED,
        rolledOf(m, side).map(Math.abs),
        `The sole of the ${name} is rolled # degrees to a side at frame @, farther than an ankle goes. Turn that foot the way its knee points, or raise the knee over it.`,
      ],
      [
        'sideways',
        `${SIDE[side]} hand`,
        ASIDE,
        asideOf(m, side),
        `The ${SIDE[side]} hand is bent # degrees to a side at its wrist at frame @, farther than one goes. Move that elbow so the forearm points where the hand does.`,
      ],
    ];
    for (const [wrong, what, most, much, says] of sideways)
      worst(
        wrong,
        what,
        most,
        (f) => much[f] as number,
        (x, f) => says.replace('#', x.toFixed(0)).replace('@', `${f}`),
      );
    const arm = armInside(m, side, p);
    const lent = landing?.side === side && (landing.limb === 'hand' || landing.limb === 'elbow');
    worst(
      'through',
      `${SIDE[side]} arm`,
      INTO * k,
      /* One that lands is left to it, wherever it has to go. */
      (f) => (lent && Math.abs(f - landing.frame) < 5 ? 0 : (arm[f] as number)),
      (x, f) =>
        `The ${SIDE[side]} forearm is ${cm(x)} into the trunk at frame ${f}. Put that hand farther out, or point its elbow away from the body.`,
    );
    if (!falls && !lands)
      worst(
        'slides',
        name,
        0.05 * k,
        (f) => {
          if (f === 0 || at(f, toe)[1] > sole + 0.01 * k || at(f - 1, toe)[1] > sole + 0.01 * k)
            return 0;
          const went = minus(at(f, toe), at(f - 1, toe));
          return Math.hypot(went[0], went[2]);
        },
        (x, f) =>
          `The ${name} slides ${cm(x)} over the floor in one frame at ${f}. Give it \`air\` while it travels, or leave its place alone.`,
      );
    const bones: readonly (readonly [string, number, number, number, number])[] = [
      [`${SIDE[side]} leg`, part.hips, thigh, shin, 75],
      [name, shin, foot, -1, 55],
    ];
    for (const [what, above, joint, below, most] of bones) {
      const axis =
        below >= 0
          ? unit(minus(vec(rig.at, below * 3), vec(rig.at, joint * 3)))
          : unit(minus(vec(rig.at, foot * 3), vec(rig.at, shin * 3)));
      worst(
        'back-to-front',
        what,
        most,
        (f) => {
          const q = joined(back(turnAt(m, f, above)), turnAt(m, f, joint));
          /* Folded right up, a thigh has no round to measure. */
          const folded =
            2 * DEG * Math.acos(Math.min(1, Math.hypot(dot([q[0], q[1], q[2]], axis), q[3])));
          return folded < 115 ? Math.abs(twistOf(q, axis)) * DEG : 0;
        },
        (x, f) =>
          `The ${what} is turned ${x.toFixed(0)} degrees round itself at frame ${f}, farther than one goes. Turn the pelvis with it, or point its knee another way.`,
      );
    }
    if (lands && landing.stamps !== true) {
      const least = Math.min(
        ...[0, 1, 2, 3].map((i) => folds[Math.min(frames - 1, landing.frame + i)] as number),
      );
      if (least > 27)
        found.push({
          wrong: 'bent',
          part: `${SIDE[side]} leg`,
          frame: landing.frame,
          much: least,
          says: `The ${SIDE[side]} knee is still bent ${least.toFixed(0)} degrees as it lands at frame ${landing.frame}. Put the ankle farther out, or the hips farther back.`,
        });
    }
    for (const one of ['hand', 'forearm', 'foot', 'shin'] as const) {
      const j = part[`${one}.${side}`];
      const off = (f: number): V => minus(at(f, j), at(f, part.hips));
      worst(
        'jumps',
        `${SIDE[side]} ${one}`,
        0.3 * k,
        (f) => {
          if (
            f < 2 ||
            (landing !== undefined && Math.abs(f - landing.frame) < 4 && landing.side === side)
          )
            return 0;
          return long(minus(minus(off(f), off(f - 1)), minus(off(f - 1), off(f - 2))));
        },
        (_, f) =>
          `The ${SIDE[side]} ${one} jumps at frame ${f}. Give the two poses about it more frames between them.`,
      );
    }
  }
  if (limits !== undefined) {
    const past = pastEnds(m, limits);
    const n = rig.joints.length;
    rig.joints.forEach(({ name }, j) => {
      const [what, advice] = calledOf(rig, j);
      worst(
        'past',
        what,
        LET_BY * 2,
        (f) => past[f * n + j] as number,
        (x, f) =>
          `The ${what} is turned ${x.toFixed(0)} degrees farther than one goes at frame ${f} (${name}). ${advice}`,
      );
    });
  }
  return found;
}
