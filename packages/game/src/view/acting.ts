/** What somebody is doing this frame, whether they were made here or brought: told by the game, or seen from how they move. */
import type { AnimationClip } from '@driftengine/animation';
import { MOTIONS } from '../people/motions.ts';
import type { Motion, MotionName } from '../people/motions.ts';
import { viewPitch } from '../runtime/aim.ts';
import { facesLook } from '../runtime/character.ts';
import type { Walker } from '../runtime/character.ts';
import { angleTo, headingFrom, headingOf } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

/** What the game says somebody is doing, kept on the thing under `acting`. Without it they stand, walk and run by themselves. */
export interface Acting {
  motion: Motion;
  /** Into the motion, and not since it began: whoever says it may stretch and hold it. */
  seconds: number;
  /** The same a step ago, where whoever says it knows: a picture between two steps is drawn between them. */
  before?: number;
  /** Goes up with each new one, so that the same blow twice in a row is two. */
  serial: number;
  /** How long this one takes to come out of the last, in seconds. */
  blend: number;
  /** The same motion with left for right. */
  mirrored?: boolean;
  /** A clip by name, where no motion has the name. */
  clip?: string;
}

/** How far into it they are in a picture so much of the way from the last step to this one. One that went round goes on from its start. */
export const momentOf = ({ seconds, before = seconds }: Acting, alpha: number): number =>
  before > seconds ? seconds : before + (seconds - before) * alpha;

export const actingOf = (thing: Thing): Acting | undefined =>
  thing.memory.get('acting') as Acting | undefined;

const NAMES = new Map<Motion, MotionName>(
  (Object.entries(MOTIONS) as [MotionName, Motion][]).map(([name, one]) => [one, name]),
);
export const nameOf = (motion: Motion): MotionName => NAMES.get(motion) ?? 'stand';

/** Whether a motion leaves the hands to whatever they hold: getting about does, and a wave or a blow is made with them. */
export const free = (motion: Motion): boolean => FREE.has(motion);
const FREE: ReadonlySet<Motion> = new Set(
  (['stand', 'walk', 'run', 'jump', 'fall', 'land', 'guard'] as const).map((name) => MOTIONS[name]),
);

/** What somebody does when nobody says: stand, walk or run by how fast they go, and jump where there is no ground. */
export function seenDoing(
  thing: Thing,
  tall: number,
): { readonly motion: Motion; readonly rate: number } {
  const walker = thing.memory.get('walker') as Walker | undefined;
  if (walker === undefined || !walker.stepped) return { motion: MOTIONS.stand, rate: 1 };
  if (!walker.grounded)
    return { motion: walker.controller.velY > 0.5 ? MOTIONS.jump : MOTIONS.fall, rate: 1 };
  if (walker.speed < 0.15) return { motion: MOTIONS.stand, rate: 1 };
  /* The feet go as fast as the ground does, so nobody slides: a stride is so long for somebody so tall. */
  return walker.speed < 2.6 * tall
    ? { motion: MOTIONS.walk, rate: walker.speed / (1.42 * tall) }
    : { motion: MOTIONS.run, rate: walker.speed / (4.3 * tall) };
}

/** How far somebody who aims has their legs turned from where they look, to the left, and how far up they look, in degrees. */
export interface Aiming {
  aside: number;
  up: number;
  /** -1 where they walk backwards. */
  way: number;
}

/** No further than this do hips turn from a chest. */
const HIPS = 62;

/**
 * Somebody who faces where they look walks any way at all under that, and it is seen in their legs. Null for everybody else.
 * Which way they go is read from where they were a step ago, so it is the same for somebody at another computer.
 */
export function aimingOf(play: Play, thing: Thing, aiming: Aiming, dt: number): boolean {
  if (!facesLook(thing)) return false;
  const walker = thing.memory.get('walker') as Walker | undefined;
  const now = thing.drawn;
  const [dx, dz] = [
    (now[12] as number) - (thing.before[12] as number),
    (now[14] as number) - (thing.before[14] as number),
  ];
  let aside = 0;
  if (walker !== undefined && walker.speed > 0.4 && dx * dx + dz * dz > 1e-6) {
    aside = (angleTo(headingFrom(thing.node.rotation), headingOf(dx, dz)) * 180) / Math.PI;
    aiming.way = Math.abs(aside) > (aiming.way < 0 ? 88 : 104) ? -1 : 1;
    if (aiming.way < 0) aside -= Math.sign(aside) * 180;
    aside = Math.max(-HIPS, Math.min(HIPS, aside));
  }
  const up = ((play.seatOf(thing)?.pitch ?? viewPitch(play)) * 180) / Math.PI;
  const rate = 1 - Math.exp(-dt * 12);
  aiming.aside += (aside - aiming.aside) * rate;
  aiming.up += (up - aiming.up) * (1 - Math.exp(-dt * 25));
  return true;
}

/** What a clip is likely to be called that stands for one of our motions. */
const ALSO: Readonly<Partial<Record<MotionName, readonly string[]>>> = {
  stand: ['idle', 'stand', 'breathing', 'rest'],
  walk: ['walk', 'walking'],
  run: ['run', 'running', 'sprint', 'jog'],
  jump: ['jump', 'jumping'],
  fall: ['fall', 'falling', 'air'],
  guard: ['guard', 'fight idle', 'fighting idle', 'stance'],
};
const words = (name: string): string =>
  ` ${name
    .replace(/^.*[|:]/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

/** The clip a file has for a name: one called exactly that, or one that has it among its words. */
export function clipCalled(clips: readonly AnimationClip[], name: string): AnimationClip | null {
  for (const wanted of ALSO[name as MotionName] ?? [name]) {
    const said = words(wanted);
    const found =
      clips.find((one) => words(one.name) === said) ??
      clips.find((one) => words(one.name).includes(said));
    if (found !== undefined) return found;
  }
  return null;
}
