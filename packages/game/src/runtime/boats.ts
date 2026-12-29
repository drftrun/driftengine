/**
 * A boat's hull, and what keeps it out of what it meets. How a boat rides the water is `afloat.ts`.
 *
 * **A hull is a box, and a boat that is rowed does not go where its box would meet something solid.** A character is an
 * upright capsule, which is a person and not a boat four metres long: the bow went into whatever it met. The box is tested
 * where the boat would be next, turned as it would be, and a move or a turn into something is not made; a hull that starts in
 * something may move out of it. The box starts a little above the keel, so the floor a boat rests on is not something it
 * meets, and shallows and shores are.
 */
import { createWavePoint, exactCos, exactSin, wavePointAt } from '@driftengine/core';
import { boxShape } from '@driftengine/physics';
import type { ConvexShape, GroundProbe, GroundProbeHit, ShapePose } from '@driftengine/physics';
import { boatSize } from './boatShape.ts';
import type { Play } from './play.ts';
import { carryOf, seaGain, seaSeconds, seaWind } from './sea.ts';
import { SOLID } from './solids.ts';
import type { Thing } from './thing.ts';
import { surfaceAt } from './water.ts';

/** How far under the water a rowed boat's keel is: the part of its depth it sits in. */
export const keelDepth = (thing: Thing): number =>
  thing.number('boat', 'sits') * boatSize(thing)[2];

/**
 * The water as something to stand on, for a boat that is rowed: level, at its keel's depth under the surface, wherever there
 * is water. The ground wins where it is higher, which is a boat aground; the waves are laid over this by riding.
 */
export function waterToRowOn(play: Play, thing: Thing): GroundProbe {
  return {
    sample(x: number, z: number, out: GroundProbeHit): boolean {
      const sea = surfaceAt(play, x, z);
      if (sea === null) return false;
      /* In the controller's own terms, its feet: they are where its place is, less however far its place is above them. */
      const feet = (thing.memory.get('walker') as { readonly feet: number } | undefined)?.feet ?? 0;
      out.y = sea.y - keelDepth(thing) - feet;
      out.normalX = 0;
      out.normalY = 1;
      out.normalZ = 0;
      return true;
    },
  };
}

/**
 * The top of whatever is solid under a place, from a little over `top` down to `bottom`, not counting the thing itself; or
 * -Infinity where there is nothing there. What a keel would rest on: started a hand over the water, so a jetty or a bridge a
 * boat goes under is not taken for the bottom; and never under the level of it, or ground a trough has uncovered is started
 * inside and missed.
 */
export function groundUnder(
  play: Play,
  thing: Thing,
  x: number,
  z: number,
  top: number,
  bottom: number,
): number {
  const from = top + 0.3;
  if (bottom >= from) return Number.NEGATIVE_INFINITY;
  const hit = play.solids.along([x, from, z], [x, bottom, z], SOLID, thing.body);
  if (hit === null) return Number.NEGATIVE_INFINITY;
  /* Something else afloat is not the bottom: two things the waves have put together do not stand on each other. */
  const on = hit.thing;
  if (on !== undefined && (on.components.has('boat') || on.components.has('float')))
    return Number.NEGATIVE_INFINITY;
  return from - (from - bottom) * hit.at;
}

const wind: [number, number] = [0, 0];
const water = createWavePoint();
/** Where along a hull it is asked about, as parts of its length from its middle: its two ends and its middle. */
const ENDS = [-0.45, 0, 0.45] as const;
const MIDDLE = [0] as const;
/** The three sections a hull is tested in on water, by where their middles are along it. */
const SECTIONS = [-1 / 3, 0, 1 / 3] as const;

/** How high the waves have the water over a place, above its level; nothing where there is no water. */
export function swellAt(play: Play, x: number, z: number): number {
  const sea = surfaceAt(play, x, z);
  if (sea === null) return 0;
  seaWind(play.world, wind);
  return wavePointAt(
    x,
    z,
    seaSeconds(play, sea.lake),
    wind[0],
    wind[1],
    seaGain(play, sea.lake),
    water,
  ).height;
}

/**
 * How far aground a rowed boat would be with its middle at (x, z), facing `heading`: the most the ground under its bow, its
 * middle or its stern stands over where its keel would be in the water as the waves have it there. Below zero it floats.
 * `middleOnly` asks of its middle alone.
 */
export function aground(
  play: Play,
  thing: Thing,
  x: number,
  z: number,
  heading: number,
  middleOnly = false,
): number {
  const sea = surfaceAt(play, x, z);
  if (sea === null) return 0;
  seaWind(play.world, wind);
  const [length] = boatSize(thing);
  const ux = exactSin(heading);
  const uz = exactCos(heading);
  const keel = keelDepth(thing);
  const seconds = seaSeconds(play, sea.lake);
  const gain = seaGain(play, sea.lake);
  let most = Number.NEGATIVE_INFINITY;
  for (const along of middleOnly ? MIDDLE : ENDS) {
    const px = x + ux * along * length;
    const pz = z + uz * along * length;
    const surface = sea.y + wavePointAt(px, pz, seconds, wind[0], wind[1], gain, water).height;
    /* Asked from over the level water as well, so ground a trough has uncovered is found rather than started inside. */
    const ground = groundUnder(
      play,
      thing,
      px,
      pz,
      Math.max(sea.y, surface),
      surface - keel - 0.01,
    );
    most = Math.max(most, ground - (surface - keel));
  }
  return most;
}

/** A hull's box and where it would be, kept per boat; and a third of it, for testing it on water a section at a time. */
interface Hull {
  readonly shape: ConvexShape;
  readonly section: ConvexShape;
  readonly pose: ShapePose;
  readonly size: string;
}

const found = new Int32Array(8);
const filter = { mask: SOLID, ignore: undefined as number | undefined };
/** The middle of what a hull last found itself in, where `hullClear` answered no: x and z. */
const lastBlock = new Float64Array(2);
const carry = new Float64Array(2);

/** Where what a hull was last found in is, into `out`: so a hull already against something can be let away from it only. */
export function blockedBy(play: Play, out: Float64Array): Float64Array {
  out[0] = lastBlock[0] as number;
  out[1] = lastBlock[1] as number;
  return out;
}

/** Whether a shape where `pose` is meets anything solid; where it does, what it meets is kept for `blockedBy`. */
function meetsAt(play: Play, shape: ConvexShape, pose: ShapePose): boolean {
  if (play.solids.world.overlap(shape, pose, found, filter) === 0) return false;
  const { bodies } = play.solids.world;
  lastBlock[0] = bodies.posX[found[0] as number] as number;
  lastBlock[1] = bodies.posZ[found[0] as number] as number;
  return true;
}

/**
 * Whether a boat's hull would be clear of everything solid with its keel's middle at (x, y, z), facing `heading`. With
 * `afloat`, over water, it is tested a third at a time, each third as high as the swell has the water under it: where it
 * meets something else afloat, both are at the water there, and a hull tested at the water under its middle passed over a
 * swimmer in the trough at its bow.
 */
export function hullClear(
  play: Play,
  thing: Thing,
  x: number,
  y: number,
  z: number,
  heading: number,
  afloat = false,
): boolean {
  const [length, beam, depth] = boatSize(thing);
  const size = `${length} ${beam} ${depth}`;
  let hull = thing.memory.get('hull') as Hull | undefined;
  if (hull === undefined || hull.size !== size) {
    hull = {
      shape: boxShape(beam * 0.46, depth * 0.4, length * 0.48),
      section: boxShape(beam * 0.46, depth * 0.4, length * 0.16),
      pose: { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
      size,
    };
    thing.memory.set('hull', hull);
  }
  const { pose } = hull;
  pose.qy = exactSin(heading / 2);
  pose.qw = exactCos(heading / 2);
  filter.ignore = thing.body >= 0 ? thing.body : undefined;
  const sea = afloat ? surfaceAt(play, x, z) : null;
  if (sea === null) {
    pose.x = x;
    pose.y = y + depth * 0.55;
    pose.z = z;
    return !meetsAt(play, hull.shape, pose);
  }
  const ux = exactSin(heading);
  const uz = exactCos(heading);
  /* Where riding will carry it, as everything afloat it might meet is carried. */
  carryOf(play, sea.lake, x, z, ux, uz, length, beam, carry);
  for (const along of SECTIONS) {
    pose.x = x + (carry[0] as number) + ux * along * length;
    pose.z = z + (carry[1] as number) + uz * along * length;
    pose.y = y + swellAt(play, pose.x, pose.z) + depth * 0.55;
    if (meetsAt(play, hull.section, pose)) return false;
  }
  return true;
}
