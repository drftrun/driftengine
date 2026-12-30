/**
 * A hand laid on a thing, found from the thing's own mesh: where the wrist is, how it is turned, and how far each finger closes until it touches.
 *
 * It is found once, when the thing is made or loaded, and kept with it: all of it is numbers, told in the thing's own measure, so it goes wherever the thing goes and serves everybody whose hand is as large. **Each finger says how
 * near it came**, since a grip that looks right from the front has a finger in the wood seen from behind, and that is what to check before anybody sees it.
 *
 * **How deep it is and how near is told by the skin there is** where the body's own solid is given, and else by bones and how thick a hand is about them: a ball of a thumb is three centimetres out from the wrist, and one that is laid by its fingers alone is in the table by half of that.
 *
 * **What is gripped lies at the roots of the fingers** (`about`). With a rail in the middle of its palm a hand is a claw: the fingers begin beyond it and come back over it, their middle joints four centimetres off.
 *
 * A thing that takes two hands has one of these for each. What it gives up is taste: how somebody takes a cup is a matter of manners, and what is told is only where a palm goes and which way fingers point.
 */
import type { BodySolid, Joint, MeshData } from '@driftengine/drft';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { Grip, endOf, gripOn } from '../alive/grip.ts';
import { handShape } from '../alive/handShape.ts';
import { HandTurn } from '../alive/handTurn.ts';
import type { PersonJoints } from '../alive/standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turnInto,
  turns,
  withinInto,
} from '../alive/standing.ts';
import { cross, unit } from '../alive/threes.ts';
import { personHands } from './personHands.ts';
import { farAt } from './solid.ts';
import type { FarFrom } from './thingOf.ts';
import { farFrom } from './thingOf.ts';

/** Where on it the palm goes, and which way the fingers point. */
export interface HandOnOptions {
  /** Where on the thing the middle of the palm goes, in its own measure. It is brought to the outside along the way the palm looks. For what a hand is laid on. */
  readonly at?: ArrayLike<number>;
  /** Or a place in the middle of something round that the hand goes about, a rail, a handle, a branch: how it lies in the hand is found then, across the roots of the fingers and a little nearer the palm the thicker it is. */
  readonly about?: ArrayLike<number>;
  /** Which way the palm looks there, into it. */
  readonly palm: ArrayLike<number>;
  /** Which way the fingers point, as near as the palm leaves them. */
  readonly fingers: ArrayLike<number>;
  /** How thick a finger is about its bones, where no `solid` says so, and how much flesh of a palm is pressed flat, in metres. 0.008 and 0.004 unless said. */
  readonly thick?: number;
  readonly press?: number;
  /** How far the ball of the thumb is out from the bones of the hand, where no `solid` says so: three tenths of the way from the wrist to where the fingers begin unless said. */
  readonly hand?: number;
}
/** A hand laid on a thing, as numbers to keep with the thing. */
export interface HandOn {
  /** The wrist in the thing's own measure, and how its joint is turned there. */
  readonly place: readonly number[];
  readonly turn: readonly number[];
  /** Each finger's joints by their names, from the hand out, and four numbers for each of all of them: `gripFrom` makes a `Grip` of it. */
  readonly fingers: readonly (readonly string[])[];
  readonly turned: readonly number[];
  /** How near the skin of each finger came at its nearest, in millimetres: about nought touches, more is a gap, and less is in it. */
  readonly gaps: readonly { readonly finger: string; readonly mm: number }[];
  /** How deep any of the hand is in the thing, its palm and the ball of its thumb as well, in millimetres. */
  readonly deep: number;
}

const round = (x: number): number => Math.round(x * 1e5) / 1e5;

/** Find how a hand lies on a thing out of the thing's own mesh, each finger closed until it touches. */
export function handOn(
  skeleton: {
    readonly joints: readonly Joint[];
    readonly rest: Pose;
    readonly person: PersonJoints;
    /** They as something solid, as `bakeSolid` made it with their fingers as parts of their own: how thick a hand is, is asked of that. */
    readonly solid?: BodySolid;
  },
  side: 'left' | 'right',
  thing: Pick<MeshData, 'positions' | 'indices'> | FarFrom,
  { at, about, palm, fingers, thick = 0.008, hand: over, press = 0.004 }: HandOnOptions,
): HandOn {
  const { joints, rest, person, solid } = skeleton;
  const far = typeof thing === 'function' ? thing : farFrom(thing);
  const long = Math.hypot(palm[0] as number, palm[1] as number, palm[2] as number) || 1;
  const into = [0, 1, 2].map((c) => (palm[c] as number) / long) as unknown as V;
  const hand = new HandTurn(joints, rest, person, side);
  const turn = hand.turn(into, fingers, new Float64Array(4));
  const { palm: looks = [0, -1, 0], fingers: rows = [] } = personHands(joints, rest, person)[side];
  const all = rows.map((row) => row.map((ref) => jointOf(joints, ref)));
  /* One joint by itself beside fingers of two and three stands for all of them, and all their skin may be told as its own. It is none of them: asked how near it is, it was in the middle of the table. */
  const own = all.some((row) => row.length > 1) ? all.filter((row) => row.length > 1) : all;
  const { isThumb } = handShape(joints, rest, { hand: hand.joint, palm: looks, fingers: own });
  standIn(joints, rest);
  const built = places.slice(0, joints.length * 3);
  const undone = turns.slice(0, joints.length * 4).map((x, i) => (i % 4 === 3 ? x : -x));
  const wrist = [0, 1, 2].map((c) => built[hand.joint * 3 + c] as number) as unknown as V;

  /* What a grip asks is told from the hand as it was built: undone, and turned as it is here. */
  const whole = new Float64Array(4);
  joinInto(whole, 0, turn, 0, undone, hand.joint * 4);
  const turnedHere = (x: number, y: number, z: number): V => {
    turnInto(P, 0, whole, 0, x, y, z);
    return [P[0] as number, P[1] as number, P[2] as number];
  };
  const flesh = solid === undefined ? undefined : fleshOf(solid);
  const pads = padsOf(own, isThumb, {
    built,
    wrist,
    looks: looks as unknown as V,
    flesh,
    over,
  });

  const start =
    about === undefined
      ? laidAt(at, into, far)
      : grippedAt(about, into, far, {
          /* Its fingers begin here, without the thumb, and it lies across them. */
          roots: own.filter((_, f) => !isThumb[f]).map((row) => row[0] as number),
          built,
          wrist,
          here: turnedHere,
        });
  let place: V =
    about === undefined
      ? ([
          ...hand.wrist(
            [0, 1, 2].map((c) => start[c]! + into[c]! * press),
            into,
            0,
            turn,
            new Float64Array(3),
          ),
        ] as unknown as V)
      : start;
  const here = (x: number, y: number, z: number): number => {
    const p = turnedHere(x, y, z);
    return far(p[0] + place[0], p[1] + place[1], p[2] + place[2]);
  };
  /* And up until no part of it is deeper than flesh is pressed; or down where nothing of a hand whose skin is known is on it yet. */
  for (let k = 0; k < 8; k += 1) {
    let near = Infinity;
    for (const { at: p, thick: round } of pads) near = Math.min(near, here(...p) - round);
    const by = -near - press;
    if (by < 2e-4 && ((solid === undefined && about === undefined) || by > -2e-4 || near > 0.1))
      break;
    place = [0, 1, 2].map((c) => place[c]! - into[c]! * by) as unknown as V;
  }

  const grip = gripOn(joints, rest, { hand: hand.joint, palm: looks, fingers: own }, here, {
    thick,
    ...(flesh === undefined ? {} : { flesh }),
  });
  const pose = createPose(joints.length);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.set(rest.scale);
  grip.apply(pose, 1);
  standIn(joints, pose);
  const h = hand.joint * 3;
  const spot = (j: number): V =>
    [0, 1, 2].map((c) => (places[j * 3 + c] as number) - (places[h + c] as number)) as unknown as V;
  /** A place that goes with a joint, told as they were built, where it is now. */
  const goes = (j: number, p: ArrayLike<number>): V => {
    joinInto(Q, 0, turns, j * 4, undone, j * 4);
    const from = [0, 1, 2].map((c) => (p[c] as number) - (built[j * 3 + c] as number));
    turnInto(P, 0, Q, 0, from[0]!, from[1]!, from[2]!);
    const o = spot(j);
    return [o[0] + P[0]!, o[1] + P[1]!, o[2] + P[2]!];
  };
  /** How near the skin of a finger is to the thing as the hand is posed now, less than nought where it is in it. */
  const nearOf = (row: readonly number[]): number => {
    let near = Infinity;
    if (solid !== undefined)
      for (const { at: p, joint } of skinOn(solid, row))
        near = Math.min(near, here(...goes(joint, p)));
    /* A body whose fingers are one part, or none, says nothing of any of them. */
    if (near === Infinity)
      row.forEach((j, i) => {
        const next = row[i + 1];
        const last = [0, 1, 2].map((c) => built[j * 3 + c] as number);
        const before = (row[i - 1] ?? hand.joint) * 3;
        const tip = endOf(last, built.subarray(before, before + 3), thick, flesh);
        const end = next === undefined ? goes(j, tip.at) : spot(next);
        const from = spot(j);
        for (const t of [0.35, 0.7, 1]) {
          const q = [0, 1, 2].map((c) => from[c]! + (end[c]! - from[c]!) * t) as unknown as V;
          near = Math.min(near, here(...q) - (next === undefined && t === 1 ? tip.thick : thick));
        }
      });
    return near;
  };
  /*
   * A thumb closes to where it meets the fingers, before the palm, which says nothing of a table: it stood two centimetres over that, or it was in it by as much as it hangs under its palm. So it is brought on from its first joint, down on to what the hand lies on and up out of whatever it is in.
   *
   * A finger is found by its bones and how thick it is about them, and only brought up out of what its skin is in by more than flesh gives: a slight hand had its last two a centimetre in a table.
   */
  own.forEach((row, f) => {
    const root = row[0] as number;
    const place = own.slice(0, f).reduce((sum, one) => sum + one.length, 0) * 4;
    const end = spot(row.at(-1) as number).map((x, c) => x - spot(root)[c]!) as unknown as V;
    /* Square to it and to the way the palm looks. */
    const axis = new Float64Array(3);
    cross(Float64Array.from(end), Float64Array.from(looks), axis);
    unit(axis);
    const stood = turns.slice(root * 4, root * 4 + 4);
    const up = (joints[root] as Joint).parent * 4;
    const turnedBy = (degrees: number): number => {
      aboutInto(Q, 0, axis[0]!, axis[1]!, axis[2]!, (degrees * Math.PI) / 180);
      joinInto(Q, 0, Q.slice(), 0, stood, 0);
      withinInto(grip.turned, place, turns, up, Q, 0);
      grip.apply(pose, 1);
      standIn(joints, pose);
      return nearOf(row);
    };
    const near = nearOf(row);
    const isLaid = about === undefined;
    const isIn = near < (isThumb[f] === true ? -THUMB_NEAR : -FINGER_IN);
    if (!isIn && !(isLaid && isThumb[f] === true && near > THUMB_NEAR)) return;
    const way = near < 0 ? -0.5 : 0.5;
    const most = way < 0 ? THUMB_UP : THUMB_DOWN;
    let best = { by: 0, near };
    for (let by = way; Math.abs(by) <= most; by += way) {
      const is = turnedBy(by);
      if (Math.abs(is) < Math.abs(best.near)) best = { by, near: is };
      if (way < 0 ? is >= -THUMB_NEAR : is <= THUMB_NEAR) break;
    }
    turnedBy(best.by);
  });
  let deep = 0;
  for (const { at: p, thick: round } of pads) deep = Math.max(deep, round - here(...p));
  const gaps = own.map((row) => {
    const near = nearOf(row);
    deep = Math.max(deep, -near);
    return { finger: joints[row[0] as number]?.name ?? '', mm: Math.round(near * 10_000) / 10 };
  });
  return {
    place: place.map(round),
    turn: [...turn].map(round),
    fingers: own.map((row) => row.map((j) => joints[j]?.name ?? '')),
    turned: [...grip.turned].map(round),
    gaps,
    deep: Math.round(deep * 10_000) / 10,
  };
}

type V = readonly [number, number, number];
/** How far a thumb is let go down on to what a hand lies on and up out of what it is in, in degrees, and how near it is there that it touches, in metres. */
const [THUMB_DOWN, THUMB_UP, THUMB_NEAR] = [35, 40, 0.001];
/** How far the skin of a finger goes into what it is on before it is brought out, in metres. */
const FINGER_IN = 0.0025;
interface Pad {
  readonly at: V;
  readonly thick: number;
}

/** From well outside along the way the palm goes, to where it meets the thing. */
function laidAt(at: ArrayLike<number> | undefined, into: V, far: FarFrom): V {
  if (at === undefined)
    throw new Error(
      'handOn: `at` says where a palm is laid, or `about` what a hand goes round, and neither is said',
    );
  const along = (by: number): V =>
    [0, 1, 2].map((c) => (at[c] as number) + into[c]! * by) as unknown as V;
  let by = -0.12;
  while (by < 0.12) {
    const is = far(...along(by));
    if (is < 5e-4) return along(by);
    by += Math.max(5e-4, is * 0.9);
  }
  throw new Error(
    `handOn: there is nothing of the thing within twelve centimetres of ${[0, 1, 2].map((c) => at[c]).join(', ')} along the way the palm looks`,
  );
}

/** How thick a hand is toward its palm on the way from its wrist to where a finger begins, in parts of what it is at the ball of its thumb: as it was measured on a hand of ten and a half centimetres, 28 millimetres, 32, 27, 17, 13 and 10. */
const PROFILE = [
  [0.15, 0.9],
  [0.3, 1],
  [0.5, 0.87],
  [0.7, 0.55],
  [0.85, 0.42],
  [1, 0.33],
] as const;
/** The ball of a thumb, in parts of how far the fingers begin from the wrist; and where on the first bone of a finger the last of the palm is. */
const [BALL, WEB] = [0.3, 0.2];

/** Places on the inner side of a hand between its wrist and its fingers, from its joint as it was built: on its skin, or on its bones and how thick it is there. */
function padsOf(
  own: readonly (readonly number[])[],
  isThumb: readonly boolean[],
  {
    built,
    wrist,
    looks,
    flesh,
    over,
  }: {
    readonly built: Float64Array;
    readonly wrist: V;
    readonly looks: V;
    readonly flesh: ((x: number, y: number, z: number) => number) | undefined;
    readonly over: number | undefined;
  },
): readonly Pad[] {
  const from = (j: number): V =>
    [0, 1, 2].map((c) => (built[j * 3 + c] as number) - wrist[c]!) as unknown as V;
  const rows = own.map((row, f) => ({
    root: from(row[0] as number),
    next: row[1] === undefined ? null : from(row[1]),
    isThumb: isThumb[f] === true,
  }));
  const fingers = rows.filter((row) => !row.isThumb);
  const long =
    fingers.reduce((sum, { root }) => sum + Math.hypot(...root), 0) / Math.max(1, fingers.length);
  const ball = over ?? long * BALL;
  const pads: Pad[] = [];
  const add = (at: V, share: number): void => {
    if (flesh === undefined) {
      pads.push({ at, thick: ball * share });
      return;
    }
    /* On to the skin the way the palm looks. */
    let by = 0;
    const on = (c: number): number => at[c]! + looks[c]! * by;
    while (by < 0.06 && flesh(on(0) + wrist[0], on(1) + wrist[1], on(2) + wrist[2]) > 0) by += 5e-4;
    if (by > 0) pads.push({ at: [on(0), on(1), on(2)], thick: 0 });
  };
  const mixed = (a: V, b: V, t: number): V => a.map((x, c) => x + (b[c]! - x) * t) as unknown as V;
  rows.forEach(({ root, next, isThumb: is }, f) => {
    for (const [t, share] of PROFILE) {
      add(mixed([0, 0, 0], root, t), is ? 1 : share);
      /* And between it and the one beside it. */
      const beside = rows[f + 1];
      if (beside !== undefined)
        add(mixed([0, 0, 0], mixed(root, beside.root, 0.5), t), is || beside.isThumb ? 1 : share);
    }
    if (next !== null && !is) add(mixed(root, next, WEB), PROFILE[5][1]);
  });
  return pads;
}

/** By how much nearer to the palm than the roots of the fingers something lies for each metre it is thick beyond a finger's own, and at most. */
const [NEARER, NEAREST] = [0.6, 0.02];
/** Where the wrist is for something round to lie across the roots of the fingers, its outside at their bones: how thick a hand is there is found after. */
function grippedAt(
  about: ArrayLike<number>,
  into: V,
  far: FarFrom,
  {
    roots,
    built,
    wrist,
    here,
  }: {
    readonly roots: readonly number[];
    readonly built: Float64Array;
    readonly wrist: V;
    readonly here: (x: number, y: number, z: number) => V;
  },
): V {
  const middle = [0, 1, 2].map((c) => about[c] as number) as unknown as V;
  const half = -far(...middle);
  if (!(half > 0))
    throw new Error(
      `handOn: ${middle.join(', ')} is not in the thing: \`about\` is a place in the middle of what a hand goes round`,
    );
  const mean = [0, 1, 2].map(
    (c) =>
      roots.reduce((sum, j) => sum + (built[j * 3 + c] as number), 0) / roots.length - wrist[c]!,
  ) as unknown as V;
  const long = Math.hypot(...mean) || 1;
  const share = 1 - Math.min(NEAREST, Math.max(0, half - 0.008) * NEARER) / long;
  const on = here(mean[0] * share, mean[1] * share, mean[2] * share);
  return [0, 1, 2].map((c) => middle[c]! - into[c]! * half - on[c]!) as unknown as V;
}

/** Places on the skin that some joints hold, as it was built. */
const skinOn = (
  { skin, skinPart, joints }: BodySolid,
  of: readonly number[],
): { readonly at: V; readonly joint: number }[] =>
  Array.from(skinPart, (part, i) => ({
    joint: joints[part] as number,
    at: [skin[i * 6], skin[i * 6 + 1], skin[i * 6 + 2]] as unknown as V,
  })).filter(({ joint }) => of.includes(joint));

/** How far under their skin a place is, as they were built. */
function fleshOf(solid: BodySolid): (x: number, y: number, z: number) => number {
  const hit = { far: 0, part: 0, out: new Float64Array(3) };
  return (x, y, z) => (farAt(solid, x, y, z, hit) ? -hit.far : -1);
}
const P = new Float64Array(3);
const Q = new Float64Array(4);

/** The fingers of one that was kept, for a skeleton whose joints have those names. */
export const gripFrom = (
  joints: readonly Joint[],
  { fingers, turned }: Pick<HandOn, 'fingers' | 'turned'>,
): Grip =>
  new Grip(
    fingers.map((row) => row.map((name) => jointOf(joints, name))),
    Float32Array.from(turned),
  );
