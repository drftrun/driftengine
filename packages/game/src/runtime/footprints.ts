/**
 * Where floating things lie on the water, each as a rectangle along its heading, and whether two of them meet: what keeps a
 * thing the waves carry from being carried into another.
 *
 * **Flat, and only what floats.** A hull is a rectangle on the water of nearly its length and beam, which is how far it can
 * be come up against at the waterline; meeting is the separating-axis test of two rectangles, four axes and no more. What it
 * gives up: the round of a bow, which a rectangle squares off, so two boats drifting bow to bow stop a hand short.
 */
import { boatSize } from './boatShape.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

/** A rectangle on the water: its middle, the way it heads as a unit x and z, and half its length and breadth. */
export interface Footprint {
  x: number;
  z: number;
  ux: number;
  uz: number;
  halfLength: number;
  halfBeam: number;
}

/** A footprint at nothing yet, to be written over. */
export function createFootprint(): Footprint {
  return { x: 0, z: 0, ux: 0, uz: 1, halfLength: 0, halfBeam: 0 };
}

/** How long and broad a floating thing is on the water, as halves: a boat by its numbers, anything else by its outline. */
export function halvesOf(play: Play, thing: Thing, out: [number, number]): [number, number] {
  if (thing.components.has('boat')) {
    const [length, beam] = boatSize(thing);
    out[0] = length * 0.48;
    out[1] = beam * 0.46;
    return out;
  }
  const half = play.solids.outline(thing)?.half;
  out[0] = Math.max(0.15, half?.[2] ?? 0.5);
  out[1] = Math.max(0.15, half?.[0] ?? 0.5);
  return out;
}

/** The way a turn heads its +z, flat on the water, into `out`; straight on where it points up or down. */
export function headingOf(q: ArrayLike<number>, out: [number, number]): [number, number] {
  const [x, y, z, w] = [q[0] as number, q[1] as number, q[2] as number, q[3] as number];
  const fx = 2 * (x * z + w * y);
  const fz = 1 - 2 * (x * x + y * y);
  const flat = Math.sqrt(fx * fx + fz * fz);
  out[0] = flat > 1e-6 ? fx / flat : 0;
  out[1] = flat > 1e-6 ? fz / flat : 1;
  return out;
}

const halves: [number, number] = [0, 0];
const heading: [number, number] = [0, 0];

/** A floating thing's footprint where it is now, into `out`. */
export function footprintOf(play: Play, thing: Thing, out: Footprint): Footprint {
  halvesOf(play, thing, halves);
  headingOf(thing.node.rotation, heading);
  out.x = thing.x;
  out.z = thing.z;
  out.ux = heading[0];
  out.uz = heading[1];
  out.halfLength = halves[0];
  out.halfBeam = halves[1];
  return out;
}

/** How far a footprint reaches along a direction from its middle. */
const reach = (f: Footprint, nx: number, nz: number): number =>
  f.halfLength * Math.abs(f.ux * nx + f.uz * nz) + f.halfBeam * Math.abs(f.uz * nx - f.ux * nz);

/** Whether an axis separates two footprints `(dx, dz)` apart. */
const parts = (
  a: Footprint,
  b: Footprint,
  dx: number,
  dz: number,
  nx: number,
  nz: number,
): boolean => Math.abs(dx * nx + dz * nz) > reach(a, nx, nz) + reach(b, nx, nz);

/** Whether two footprints overlap: whether no axis of either separates them. */
export function footprintsMeet(a: Footprint, b: Footprint): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return !(
    parts(a, b, dx, dz, a.ux, a.uz) ||
    parts(a, b, dx, dz, a.uz, -a.ux) ||
    parts(a, b, dx, dz, b.ux, b.uz) ||
    parts(a, b, dx, dz, b.uz, -b.ux)
  );
}
