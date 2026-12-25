/**
 * DriftAnimator over a game's own people: what is asked for in poses, or an animation that is there already, made into an
 * animation anybody in the game can do.
 *
 * It is worked out on somebody of ordinary build and kept as each bone's turn, so whoever does it does it in their own size.
 */
import {
  RATE,
  checkMovement,
  evenTime,
  livelier,
  makeMovement,
  personRig,
  snapIn,
  sparseKeys,
  still,
  PARTS,
} from '@driftengine/animator';
import type {
  Checking,
  Crowd,
  Finding,
  Landing,
  Movement,
  MovementMade,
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
  /**
   * It is stayed in as it ends, as the pose of somebody who has won, and goes over into nothing. Any other comes back to its last pose alone over its last
   * frames, where the next one begins; in one that is stayed in that is seen, as somebody who starts.
   */
  readonly stays?: boolean | undefined;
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
  /**
   * Its time dealt out evenly, so that it gathers speed and loses it again: the same poses, some of them sooner or later. With `from`, and `natural` not
   * said, that is all that is done to it.
   */
  readonly even?: boolean | undefined;
}

/** Whether only the time of an animation that is there is to be made even, and nothing else of it touched. */
const isOnlyTime = ({ from, even, natural }: MotionAsked): boolean =>
  from !== undefined && even === true && natural === undefined;
/** Whether what is asked for takes recorded people, who are a file of twelve megabytes. */
export const needsPeople = (asked: MotionAsked): boolean =>
  !isOnlyTime(asked) && (asked.natural ?? 1) > 0;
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
  const who = needsPeople(asked) ? crowd : undefined;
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
  const whole: MovementMade =
    asked.from !== undefined
      ? isOnlyTime(asked)
        ? { movement: movementOf(asked.from), findings: [] }
        : livelier(movementOf(asked.from), how)
      : makeMovement({
          rig: person(),
          poses: asked.stays === true ? goneOn(asked.poses ?? []) : (asked.poses ?? []),
          ...how,
          ...(asked.looks === undefined ? {} : { looks: { at: [...asked.looks] } }),
        });
  const cut = asked.stays === true && asked.poses !== undefined ? keptOf(whole) : whole;
  const { made, when } = asked.even === true ? evenly(cut, how, asked.from) : asItIs(cut);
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
      ...kept(asked.from, when),
      ...(lands === undefined ? {} : { lands: thousandth(lands.frame / RATE) }),
      ...(Array.isArray(asked.free) && asked.free.length > 0 ? { free: [...asked.free] } : {}),
      ...(asked.rests === undefined || asked.rests.length === 0
        ? {}
        : {
            rests: asked.rests.map((one) =>
              restFrom(
                {
                  ...one,
                  from: when(one.from),
                  ...(one.to === undefined ? {} : { to: when(one.to) }),
                },
                made.movement.frames,
              ),
            ),
          }),
    },
    frames: made.movement.frames,
    findings: made.findings,
    real: who !== undefined,
  };
}

/** When a frame of a movement comes in what was made of it. */
type When = (frame: number) => number;
const asItIs = (made: MovementMade): { readonly made: MovementMade; readonly when: When } => ({
  made,
  when: (frame) => frame,
});
/** A movement with its time made even, and what is wrong with it then. What it says it lands on is where it was. */
function evenly(
  { movement: m }: MovementMade,
  how: Pick<Checking, 'landing' | 'falls' | 'struck' | 'loop' | 'limits'>,
  from: AnimationData | undefined,
): ReturnType<typeof asItIs> {
  const stops = from?.lands === undefined ? [] : [from.lands * RATE];
  const { movement, shows } = evenTime(m, { ...how, stops });
  return {
    made: { movement, findings: checkMovement(movement, how) },
    when: (frame) => {
      /* The first frame that shows as late a moment, and how far on the way there from the one before. */
      const i = shows.findIndex((moment) => moment >= frame);
      if (i <= 0) return i < 0 ? shows.length - 1 : 0;
      const [a, b] = [shows[i - 1] as number, shows[i] as number];
      return i - 1 + (frame - a) / Math.max(1e-9, b - a);
    },
  };
}

/** So many frames are made after the end of a movement that is stayed in, and not kept: more than any of them takes to come back to its last pose. */
const BEYOND = 20;
/** Its last pose held for a while longer. */
function goneOn(poses: NonNullable<MotionAsked['poses']>): NonNullable<MotionAsked['poses']> {
  const last = poses[poses.length - 1];
  return last === undefined ? poses : [...poses, { at: last.at + BEYOND, pose: {} }];
}
/** And cut off again where it was to end, with whatever was found wrong after that. */
function keptOf({ movement: m, findings, ...rest }: MovementMade): MovementMade {
  const frames = Math.max(1, m.frames - BEYOND);
  return {
    ...rest,
    findings: findings.filter(({ frame }) => frame < frames),
    movement: {
      ...m,
      frames,
      turns: m.turns.slice(0, frames * m.rig.joints.length * 4),
      hips: m.hips.slice(0, frames * 3),
    },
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

/** What an animation has beside its bones' keys, which a movement knows nothing of, each at the time it comes now. */
function kept(from: AnimationData | undefined, when: When): Partial<AnimationData> {
  if (from === undefined) return {};
  const { poses, events, lands, free, rests, morphs } = from;
  const at = (seconds: number): number => thousandth(when(seconds * RATE) / RATE);
  return {
    ...(poses === undefined ? {} : { poses }),
    ...(events === undefined ? {} : { events: events.map((one) => ({ ...one, at: at(one.at) })) }),
    ...(lands === undefined ? {} : { lands: at(lands) }),
    ...(free === undefined ? {} : { free }),
    ...(rests === undefined
      ? {}
      : { rests: rests.map((one) => ({ ...one, from: at(one.from), to: at(one.to) })) }),
    ...(morphs === undefined
      ? {}
      : {
          morphs: Object.fromEntries(
            Object.entries(morphs).map(([name, keys]) => [
              name,
              keys.map((key) => ({ ...key, at: at(key.at) })),
            ]),
          ),
        }),
  };
}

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

const jerks = new WeakMap<AnimationData, { readonly at: number; readonly says: string } | null>();
/**
 * Where an animation of a person is off or stops all at once with nothing that would do that to anybody, in seconds, or null. Its first moments are let
 * be, since nothing says whether it is done to them.
 */
export function jerksIn(
  data: AnimationData,
): { readonly at: number; readonly says: string } | null {
  if (data.skeleton !== 'person') return null;
  const known = jerks.get(data);
  if (known !== undefined) return known;
  const landing = data.lands === undefined ? undefined : { frame: data.lands * RATE };
  const found = snapIn(movementOf(data), { landing, struck: true });
  const at = found === null ? 0 : thousandth(found.frame / RATE);
  const said =
    found === null
      ? null
      : { at, says: found.says.replace(`at frame ${found.frame}`, `at ${at} s`) };
  jerks.set(data, said);
  return said;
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
