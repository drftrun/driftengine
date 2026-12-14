/**
 * Buildings along a road: where each stands, how large it is, and what is solid of it, from a handful of numbers.
 *
 * Streets are made and not drawn: a maker says how tall and how close together, and the road says where. The same numbers
 * are the same street, so what is seen and what is driven into are one list.
 */
import { exactCos, exactSin, hashToUnit } from '@driftengine/core';
import { BODY_STATIC, boxShape } from '@driftengine/physics';
import { groundAt } from '../runtime/ground.ts';
import type { Play } from '../runtime/play.ts';
import { SOLID } from '../runtime/solids.ts';
import type { Thing } from '../runtime/thing.ts';
import { roadPlace } from './line.ts';
import type { RoadPlace } from './line.ts';
import { nearRoad, roadFor, roadOf } from './roads.ts';
import { reachOf } from './surface.ts';

export interface Building {
  /** The middle of its floor. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** About y, in radians: its front looks along its own +x. */
  readonly turn: number;
  /** Half of its depth from the street, and half of its front. */
  readonly deep: number;
  readonly wide: number;
  readonly tall: number;
  readonly shade: number;
  readonly seed: number;
}

interface Style {
  readonly wide: readonly [number, number];
  readonly deep: readonly [number, number];
  readonly gap: readonly [number, number];
  /** Against the height that was asked for. */
  readonly tall: readonly [number, number];
}
export const STREETS: Readonly<Record<string, Style>> = {
  city: { wide: [16, 34], deep: [14, 24], gap: [0.5, 4], tall: [0.35, 1.5] },
  town: { wide: [8, 14], deep: [9, 13], gap: [1.5, 8], tall: [0.8, 1.2] },
  works: { wide: [26, 52], deep: [22, 36], gap: [5, 16], tall: [0.7, 1.15] },
};
const MOST = 1200;

export function buildingsOf(play: Play, thing: Thing): readonly Building[] {
  return thing.remember('street', () => {
    const road = roadFor(play, thing.text('buildings', 'road'), thing);
    if (road === undefined) return [];
    const line = roadOf(road);
    const style = STREETS[thing.text('buildings', 'style')] ?? (STREETS['city'] as Style);
    const height = thing.number('buildings', 'height');
    const back = reachOf(line, road.data('road')) + 0.6 + thing.number('buildings', 'back');
    const rows = Math.max(1, Math.round(thing.number('buildings', 'rows')));
    const seed = Math.imul(thing.number('buildings', 'seed') + 11, 2246822519);
    const grounds = play.having('terrain').map((one) => play.ground(one));
    const found: Building[] = [];
    /* A coarse grid of what is taken, so that a street in a bend does not put one building in another. */
    const taken = new Map<string, number[]>();
    const clear = (x: number, z: number, reach: number): boolean => {
      const [cx, cz] = [Math.floor(x / 40), Math.floor(z / 40)];
      for (let i = -1; i <= 1; i += 1)
        for (let j = -1; j <= 1; j += 1)
          for (const n of taken.get(`${cx + i},${cz + j}`) ?? []) {
            const one = found[n] as Building;
            const far = reach + Math.max(one.deep, one.wide) * 0.92;
            if ((one.x - x) ** 2 + (one.z - z) ** 2 < far * far) return false;
          }
      return true;
    };
    const spot: RoadPlace = { x: 0, y: 0, z: 0, heading: 0 };
    let n = 0;
    const roll = ([low, high]: readonly [number, number], k: number): number =>
      low + (high - low) * hashToUnit(seed ^ Math.imul(n * 8 + k, 3266489917));
    for (let row = 0; row < rows; row += 1)
      for (const side of [1, -1]) {
        let along = roll([0, 10], 7);
        while (along < line.length && found.length < MOST) {
          n += 1;
          const wide = roll(style.wide, 1) / 2;
          const deep = roll(style.deep, 2) / 2;
          along += wide;
          const left = side * (back + deep + row * (style.deep[1] + 7));
          roadPlace(line, along, left, spot);
          along += wide + roll(style.gap, 3);
          const reach = Math.max(deep, wide);
          if (
            nearRoad(play.roads, spot.x, spot.z, reach * 0.8 + 1.5) ||
            !clear(spot.x, spot.z, reach * 0.92)
          )
            continue;
          let y = spot.y;
          for (const ground of grounds)
            y = (ground === undefined ? null : groundAt(ground, spot.x, spot.z)) ?? y;
          /* Streets further back are taller, which is what makes a skyline of a row of houses. */
          const tall = Math.max(3.2, height * roll(style.tall, 4) * (1 + row * 0.35));
          const floors = Math.max(1, Math.round(tall / 3.25));
          const at = found.length;
          found.push({
            x: spot.x,
            y,
            z: spot.z,
            turn: spot.heading + (side > 0 ? 0 : 1) * 3.141592653589793 + 1.5707963267948966 * 2,
            deep,
            wide,
            tall: floors * 3.25,
            shade: roll([0, 1], 5),
            seed: n,
          });
          const key = `${Math.floor(spot.x / 40)},${Math.floor(spot.z / 40)}`;
          const cell = taken.get(key);
          if (cell === undefined) taken.set(key, [at]);
          else cell.push(at);
        }
      }
    return found;
  });
}

export function buildingSolids(play: Play, thing: Thing): void {
  for (const one of buildingsOf(play, thing))
    play.solids.addNobodys(
      boxShape(one.deep, one.tall / 2 + 2, one.wide),
      one.x,
      one.y + one.tall / 2 - 2,
      one.z,
      BODY_STATIC,
      SOLID,
      [0, exactSin(one.turn / 2), 0, exactCos(one.turn / 2)],
    );
}
