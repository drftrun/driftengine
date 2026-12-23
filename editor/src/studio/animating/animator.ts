/**
 * DriftAnimator over a game's own people: what is asked for in poses, or an animation that is there already, made into an
 * animation anybody in the game can do.
 *
 * It is worked out on somebody of ordinary build and kept as each bone's turn, so whoever does it does it in their own size.
 */
import {
  RATE,
  checkMovement,
  livelier,
  makeMovement,
  personRig,
  sparseKeys,
  still,
  PARTS,
} from '@driftengine/animator';
import type {
  Crowd,
  Finding,
  Landing,
  Movement,
  Part,
  PersonPose,
  PersonRig,
} from '@driftengine/animator';
import type { JointLimits } from '@driftengine/animation';
import {
  JOINTS,
  PARENT,
  bodyLimits,
  degreesFrom,
  noTurns,
  ordinaryRig,
  turnsAt,
} from '@driftengine/game';
import type { AnimationData, BoneKey, BoneTrack, RestData, Triple } from '@driftengine/game';
import { PLACES } from './rests.ts';
import type { Hand, Place } from './rests.ts';

export type Limb = `${'left' | 'right'} ${Landing['limb']}`;
export const LIMBS_THAT_LAND: readonly Limb[] = (
  ['hand', 'foot', 'elbow', 'knee'] as const
).flatMap((limb): Limb[] => [`left ${limb}`, `right ${limb}`]);
export interface Lands {
  readonly limb: Limb;
  /** In frames, sixty a second. */
  readonly at: number;
  /** A foot that comes down on its sole and stays there, and not one that goes out on a straight leg. */
  readonly stamps?: boolean | undefined;
}

/** A new animation told in poses, or one there is done again the way somebody real does it. */
export interface MotionAsked {
  readonly name: string;
  readonly poses?: readonly { readonly at: number; readonly pose: PersonPose }[] | undefined;
  readonly from?: AnimationData | undefined;
  readonly loop?: boolean | undefined;
  readonly lands?: Lands | undefined;
  readonly looks?: Triple | undefined;
  readonly falls?: boolean | undefined;
  /** It is done to them: a blow they take, a guard that is hit, a fall. It has hold of them from its second frame. */
  readonly struck?: boolean | undefined;
  /**
   * Bones that go farther than one does, on purpose: a broken arm's. Every other is kept to how far a person's joints go. `'all'` keeps none.
   */
  readonly free?: readonly string[] | 'all' | undefined;
  /** Hands that lie on them for part of it, by frame. They are laid down when it is played, so its poses only say about where they are. */
  readonly rests?:
    | readonly {
        readonly hand: Hand;
        readonly on: Place;
        readonly from: number;
        readonly to?: number;
        readonly fingers?: readonly [number, number, number];
      }[]
    | undefined;
  /**
   * How far ahead the game itself takes them while they do it, in metres, and over how many frames, as a fight does with a
   * move's step. The poses say where things really are, and this is taken off what is kept, so that a foot that stands does.
   */
  readonly carried?: { readonly ahead: number; readonly over: number } | undefined;
  /** How much of it is as it was posed and how much as somebody real did it, 0 to 1; 0 leaves out everybody who was recorded. */
  readonly natural?: number | undefined;
}
export interface MotionMade {
  readonly data: AnimationData;
  readonly frames: number;
  readonly findings: readonly Finding[];
  /** Whether recorded people did it, or it is the poses alone. */
  readonly real: boolean;
}

const OURS: Readonly<Record<string, string>> = {
  clavicle: 'Shoulder',
  upperArm: 'UpperArm',
  forearm: 'LowerArm',
  hand: 'Hand',
  knuckle: 'Fingers',
  thigh: 'UpperLeg',
  shin: 'LowerLeg',
  foot: 'Foot',
  toe: 'Toe',
};
const nameOf = (part: Part): string => {
  const [stem, side] = part.split('.') as [string, string | undefined];
  return side === undefined ? stem : `${side === 'L' ? 'left' : 'right'}${OURS[stem]}`;
};

let known: PersonRig | null = null;
/** Somebody of ordinary build, as DriftAnimator knows a person. */
export function person(): PersonRig {
  known ??= personRig({
    joints: JOINTS.map((name, j) => ({ name, parent: PARENT[j] as number })),
    at: ordinaryRig().at.flat(),
    part: Object.fromEntries(
      PARTS.map((part) => [part, (JOINTS as readonly string[]).indexOf(nameOf(part))]),
    ) as Record<Part, number>,
  });
  return known;
}

/** How far a person's joints go, but for those that are free: what a movement of theirs is kept to, and looked at against. */
export function limitsBut(free: MotionAsked['free'] = []): JointLimits | undefined {
  if (free === 'all') return undefined;
  const limits = bodyLimits(ordinaryRig(), 'hard');
  for (const bone of free) limits.setMode('off', bone);
  return limits;
}

const landing = (lands: Lands | undefined): Landing | undefined => {
  if (lands === undefined) return undefined;
  const [side, limb] = lands.limb.split(' ') as ['left' | 'right', Landing['limb']];
  return {
    limb,
    side: side === 'left' ? 'L' : 'R',
    frame: Math.round(lands.at),
    stamps: limb === 'foot' && lands.stamps === true,
  };
};

export function makeMotion(asked: MotionAsked, crowd?: Crowd): MotionMade {
  const natural = asked.natural ?? 1;
  const who = natural > 0 ? crowd : undefined;
  const lands = landing(asked.lands);
  const how = {
    loop: asked.loop ?? asked.from?.loop ?? false,
    landing: lands,
    crowd: who,
    falls: asked.falls ?? false,
    struck: asked.struck ?? false,
    limits: limitsBut(asked.free ?? asked.from?.free),
    /* Half as natural is half of the way back to the pose, in everything a pose says. */
    meant:
      natural < 1 ? { trunk: 1, hands: 1 - natural * 0.4, air: 1 - natural * 0.65 } : undefined,
  };
  const made =
    asked.from !== undefined
      ? livelier(movementOf(asked.from), how)
      : makeMovement({
          rig: person(),
          poses: asked.poses ?? [],
          ...how,
          ...(asked.looks === undefined ? {} : { looks: { at: [...asked.looks] } }),
        });
  if (asked.carried !== undefined) {
    const { ahead, over } = asked.carried;
    const { movement: m } = made;
    for (let f = 0; f < m.frames; f += 1)
      m.hips[f * 3 + 2] =
        (m.hips[f * 3 + 2] as number) - ahead * Math.min(1, f / Math.max(1, over));
  }
  return {
    data: {
      ...animationFrom(made.movement, asked.name, how.loop),
      ...kept(asked.from),
      ...(lands === undefined ? {} : { lands: thousandth(lands.frame / RATE) }),
      ...(Array.isArray(asked.free) && asked.free.length > 0 ? { free: [...asked.free] } : {}),
      ...(asked.rests === undefined || asked.rests.length === 0
        ? {}
        : { rests: asked.rests.map((one) => restFrom(one, made.movement.frames)) }),
    },
    frames: made.movement.frames,
    findings: made.findings,
    real: who !== undefined,
  };
}

/** One that rests as an animation says it: by bones and seconds. Throws for a place there is not, which is what whoever asked can put right. */
function restFrom(
  { hand, on, from, to, fingers }: NonNullable<MotionAsked['rests']>[number],
  frames: number,
): RestData {
  const place = PLACES[on];
  if (place === undefined)
    throw new Error(`A hand rests on one of ${Object.keys(PLACES).join(', ')}, and not on "${on}"`);
  return {
    hand,
    on: place.on(hand),
    from: thousandth(from / RATE),
    to: thousandth((to ?? frames - 1) / RATE),
    ...(fingers === undefined ? {} : { fingers: [...fingers] }),
  };
}

/** What an animation has beside its bones' keys, which a movement knows nothing of. */
const kept = (from: AnimationData | undefined): Partial<AnimationData> =>
  from === undefined
    ? {}
    : {
        ...(from.poses === undefined ? {} : { poses: from.poses }),
        ...(from.events === undefined ? {} : { events: from.events }),
        ...(from.lands === undefined ? {} : { lands: from.lands }),
        ...(from.free === undefined ? {} : { free: from.free }),
        ...(from.rests === undefined ? {} : { rests: from.rests }),
      };

const tenth = (x: number): number => Math.round(x * 10) / 10 || 0;
const thousandth = (x: number): number => Math.round(x * 1000) / 1000 || 0;

/** A movement of `person()` as an animation's keys. */
export function animationFrom(m: Movement, name: string, loop: boolean): AnimationData {
  const { turns, hips } = sparseKeys(m);
  const at = (frame: number): number => thousandth(frame / RATE);
  const rest = m.rig.at;
  const bones: Record<string, BoneTrack> = {};
  turns.forEach((keys, j) => {
    const turn = keys.map(({ frame, turn: q }): BoneKey => {
      const [x, y, z] = degreesFrom(q);
      return { at: at(frame), value: [tenth(x), tenth(y), tenth(z)] };
    });
    /* A bone that does nothing has nothing to say. */
    if (turn.some((key) => key.value.some((x) => x !== 0))) bones[JOINTS[j] as string] = { turn };
  });
  bones['hips'] = {
    ...bones['hips'],
    move: hips.map(({ frame, at: p }): BoneKey => ({
      at: at(frame),
      value: [0, 1, 2].map((c) => thousandth((p[c] as number) - (rest[c] as number))) as Triple,
    })),
  };
  return { name, length: at(m.frames - 1), ...(loop ? { loop } : {}), skeleton: 'person', bones };
}

/** An animation made for people as a movement of `person()`, sixty frames a second. */
export function movementOf(data: AnimationData): Movement {
  if (data.skeleton !== 'person')
    throw new Error(`${data.name} is made for a model’s own bones, and this is for a person’s.`);
  const rig = person();
  const frames = Math.max(2, Math.round(data.length * RATE) + 1);
  const m = still(rig, frames);
  for (let f = 0; f < frames; f += 1) {
    const turns = noTurns(JOINTS.length);
    const move: Triple = [0, 0, 0];
    /* The last moment of a loop is its first: it is read a hair before its end. */
    turnsAt(data, Math.min(f / RATE, data.length - 1e-6), JOINTS, turns, move);
    JOINTS.forEach((_, j) => {
      const parent = PARENT[j] as number;
      const own = turns[j] as [number, number, number, number];
      m.turns.set(
        parent < 0 ? own : product(m.turns, (f * JOINTS.length + parent) * 4, own),
        (f * JOINTS.length + j) * 4,
      );
    });
    for (let c = 0; c < 3; c += 1) m.hips[f * 3 + c] = (rig.at[c] as number) + (move[c] as number);
  }
  return m;
}

function product(
  all: Float64Array,
  o: number,
  b: readonly [number, number, number, number],
): [number, number, number, number] {
  const [x, y, z, w] = [all[o], all[o + 1], all[o + 2], all[o + 3]] as [
    number,
    number,
    number,
    number,
  ];
  return [
    w * b[0] + x * b[3] + y * b[2] - z * b[1],
    w * b[1] - x * b[2] + y * b[3] + z * b[0],
    w * b[2] + x * b[1] - y * b[0] + z * b[3],
    w * b[3] - x * b[0] - y * b[1] - z * b[2],
  ];
}

/** What is wrong with an animation as it is. */
export const findingsOf = (
  data: AnimationData,
  lands?: Lands,
  free?: MotionAsked['free'],
): readonly Finding[] =>
  checkMovement(movementOf(data), {
    landing: landing(lands),
    loop: data.loop === true,
    limits: limitsBut(free ?? data.free),
  });
