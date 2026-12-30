/**
 * What the one wind is at a place. The scene has one wind (`WindField`), and this is what is left of it here: more where a gust is just going over, less in the lee of a wall. It is a share of that wind and never another one, so
 * nothing leans a way the rest does not.
 *
 * ```ts
 * const places = new WindPlaces({ gusts: 0.45, shelters: level.boxes.map(shelterOf) });
 * renderer.setWindPlaces(places);
 * // once a frame, after the field was moved on
 * places.follow(wind);
 * // a rule, a flame, a sound, a banner's cloth
 * const here = places.at(x, y, z, scratch);
 * ```
 *
 * **Rules and picture ask the same function**: grass, leaves and all that sways by a channel are given it on the card, whatever is worked out here is given it by `at`. Gusts are carried by how far the wind has gone and not by the
 * clock, so a wind that turns takes them along and does not make them jump.
 *
 * What it gives up is wind that is faster for being pressed round a corner, and any more than eight shelters at once: `follow` takes the nearest to where it is told somebody looks from. What would make it wrong is a place with no wind
 * of its own, a hall: say it with a shelter as large as it is that takes all of it.
 */
import { WIND_PLACES_SLOTS } from './shaders/windPlaces.ts';
import type { WindField } from './windField.ts';

/** Something that stands in the wind. */
export interface WindShelter {
  /** Two corners, in metres: `[x0, y0, z0, x1, y1, z1]`, as `Level.boxes` has them. */
  readonly box: readonly number[];
  /** How much of the wind it takes close behind it, 0 to 1: 0.85 where absent, 0.5 for a hedge. */
  readonly takes?: number;
}
/** What shelters from the wind, and how strong its gusts are. */
export interface WindPlacesOptions {
  readonly shelters?: readonly WindShelter[];
  /** How much stronger the wind is in the middle of a gust, and weaker between two, 0 to 1: 0.35 where absent. */
  readonly gusts?: number;
}
/** The wind at a place, in metres a second. */
export interface WindHere {
  velocityX: number;
  velocityZ: number;
  speed: number;
}

/** How many shelters a shader is told. */
export const MOST_SHELTERS = (WIND_PLACES_SLOTS - 1) / 2;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Gusts that travel and walls that shelter, the same for shaders and rules. */
export class WindPlaces {
  /** As the shaders read it: see `shaders/windPlaces.ts`. */
  readonly packed = new Float32Array(WIND_PLACES_SLOTS * 4);
  private readonly shelters: readonly WindShelter[];
  private readonly far: Float64Array;
  private readonly isNear: Uint8Array;
  private readonly gusts: number;
  private wind = { velocityX: 0, velocityZ: 0, speed: 0 };
  private dirX = 0;
  private dirZ = 0;

  constructor({ shelters = [], gusts = 0.35 }: WindPlacesOptions = {}) {
    this.shelters = shelters;
    this.far = new Float64Array(shelters.length);
    this.isNear = new Uint8Array(shelters.length);
    this.gusts = Math.max(0, Math.min(1, gusts));
    this.packed[2] = this.gusts;
    this.choose(0, 0);
  }

  /** After the field was moved on: takes its way, its strength and how far it has gone. `x`, `z` is where somebody looks from, for which shelters matter where there are more than eight. */
  follow(
    wind: Pick<WindField, 'velocityX' | 'velocityZ' | 'speed' | 'driftX' | 'driftZ'>,
    x = 0,
    z = 0,
  ): void {
    this.wind.velocityX = wind.velocityX;
    this.wind.velocityZ = wind.velocityZ;
    this.wind.speed = wind.speed;
    const long = Math.hypot(wind.velocityX, wind.velocityZ);
    this.dirX = long > 1e-5 ? wind.velocityX / long : 0;
    this.dirZ = long > 1e-5 ? wind.velocityZ / long : 0;
    this.packed[0] = wind.driftX;
    this.packed[1] = wind.driftZ;
    if (this.shelters.length > MOST_SHELTERS) this.choose(x, z);
  }

  /** The nearest eight, in the order they were given, so that nothing changes places for being a little nearer. */
  private choose(x: number, z: number): void {
    const { shelters, far, packed } = this;
    for (let i = 0; i < shelters.length; i += 1) {
      const { box } = shelters[i] as WindShelter;
      far[i] = Math.hypot(
        Math.max((box[0] as number) - x, 0, x - (box[3] as number)),
        Math.max((box[2] as number) - z, 0, z - (box[5] as number)),
      );
    }
    const { isNear } = this;
    isNear.fill(0);
    for (let n = Math.min(MOST_SHELTERS, shelters.length); n > 0; n -= 1) {
      let nearest = -1;
      for (let i = 0; i < shelters.length; i += 1)
        if (isNear[i] === 0 && (nearest < 0 || (far[i] as number) < (far[nearest] as number)))
          nearest = i;
      isNear[nearest] = 1;
    }
    let count = 0;
    for (let i = 0; i < shelters.length; i += 1) {
      if (isNear[i] === 0) continue;
      const { box: b, takes = 0.85 } = shelters[i] as WindShelter;
      const at = 4 + count * 8;
      packed[at] = ((b[0] as number) + (b[3] as number)) / 2;
      packed[at + 1] = ((b[2] as number) + (b[5] as number)) / 2;
      packed[at + 2] = ((b[3] as number) - (b[0] as number)) / 2;
      packed[at + 3] = ((b[5] as number) - (b[2] as number)) / 2;
      packed[at + 4] = b[4] as number;
      packed[at + 5] = b[1] as number;
      packed[at + 6] = Math.max(0, Math.min(1, takes));
      count += 1;
    }
    packed[3] = count;
  }

  /** How much of the wind there is at a place: 1 is all of it, and in a gust there is more. */
  shareAt(x: number, y: number, z: number): number {
    const { packed: p, dirX, dirZ } = this;
    let share = 1;
    if (this.gusts > 0) {
      const [qx, qz] = [x - (p[0] as number), z - (p[1] as number)];
      share +=
        this.gusts *
        (0.6 * Math.sin(qx * 0.11 + qz * 0.047 + 1.3 * Math.sin(qz * 0.083 - qx * 0.031)) +
          0.4 * Math.sin(qz * 0.19 - qx * 0.067 + 2.1));
    }
    const count = p[3] as number;
    for (let i = 0; i < count; i += 1) {
      const a = 4 + i * 8;
      const [fx, fz] = [x - (p[a] as number), z - (p[a + 1] as number)];
      const [hx, hz, top] = [p[a + 2], p[a + 3], p[a + 4]] as [number, number, number];
      const along = fx * dirX + fz * dirZ;
      const across = Math.abs(fx * dirZ - fz * dirX);
      const wide = hx * Math.abs(dirZ) + hz * Math.abs(dirX);
      const deep = hx * Math.abs(dirX) + hz * Math.abs(dirZ);
      const high = Math.max(top - (p[a + 5] as number), 0.01);
      const behind = Math.max(along - deep, 0);
      share *=
        1 -
        (p[a + 6] as number) *
          smooth(-deep - 0.5, -deep + 0.5, along) *
          (1 - smooth(high * 2, high * 12, behind)) *
          (1 - smooth(wide * 0.85, wide + 0.3 + 0.12 * behind, across)) *
          (1 - smooth(top - high * 0.15, top + high * 0.2 + 0.05 * behind, y));
    }
    return Math.max(share, 0);
  }

  /** The wind at a place, written into what it is given. */
  at<T extends WindHere>(x: number, y: number, z: number, out: T): T {
    const share = this.shareAt(x, y, z);
    out.velocityX = this.wind.velocityX * share;
    out.velocityZ = this.wind.velocityZ * share;
    out.speed = this.wind.speed * share;
    return out;
  }
}
/** Nothing in the way and no gusts: the wind as it is, everywhere. */
export const NO_WIND_PLACES = new Float32Array(WIND_PLACES_SLOTS * 4);
