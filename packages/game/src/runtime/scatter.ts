/**
 * Where everything strewn over an area stands: the same places for the picture and for what is solid.
 *
 * A tree is a trunk to walk into and a stone is a ball, as bodies of their own that no thing owns, because a wood of
 * a thousand trees is one entity with a number in it and not a thousand entities.
 */
import { hashToUnit } from '@driftengine/core';
import { BODY_STATIC, cylinderShape, sphereShape } from '@driftengine/physics';
import { groundAt } from './ground.ts';
import { nearRoad } from '../road/roads.ts';
import type { Play } from './play.ts';
import { SOLID } from './solids.ts';
import type { Thing } from './thing.ts';

export interface Standing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** About y, in radians. */
  readonly turn: number;
  readonly size: number;
  /** From 0 to 1, for whatever differs from one to the next. */
  readonly shade: number;
}

export function standings(play: Play, thing: Thing): Standing[] {
  return thing.remember('standings', () => {
    const kind = thing.text('scatter', 'kind');
    const count = Math.min(60_000, thing.number('scatter', 'count'));
    const area = thing.number('scatter', 'area');
    const clear = thing.number('scatter', 'clear');
    const seed = Math.imul(thing.number('scatter', 'seed') + 17, 2246822519);
    const size = thing.number('scatter', 'size');
    const grounds = play.having('terrain').map((one) => play.ground(one));
    /* Grass comes up to a road and a tree does not. */
    const beside = kind === 'grass' || kind === 'flowers' ? 1.4 : 3.2;
    const found: Standing[] = [];
    for (let i = 0; i < count; i += 1) {
      const roll = (n: number): number => hashToUnit(seed ^ Math.imul(i * 8 + n + 1, 3266489917));
      const x = (roll(0) - 0.5) * area;
      const z = (roll(1) - 0.5) * area;
      if (x * x + z * z < clear * clear) continue;
      if (play.roads.length > 0 && nearRoad(play.roads, thing.x + x, thing.z + z, beside)) continue;
      let y = thing.y;
      for (const ground of grounds) {
        const height = ground === undefined ? null : groundAt(ground, thing.x + x, thing.z + z);
        if (height !== null) y = height;
      }
      found.push({
        x: thing.x + x,
        y,
        z: thing.z + z,
        turn: roll(2) * Math.PI * 2,
        size: size * (0.75 + roll(3) * 0.5),
        shade: roll(4),
      });
    }
    return found;
  });
}

const MOST_SOLID = 4000;

export function scatterSolids(play: Play, thing: Thing): void {
  const kind = thing.text('scatter', 'kind');
  if (!thing.on('scatter', 'solid') || (kind !== 'trees' && kind !== 'pines' && kind !== 'stones'))
    return;
  for (const one of standings(play, thing).slice(0, MOST_SOLID)) {
    const stone = kind === 'stones';
    play.solids.addNobodys(
      stone ? sphereShape(0.45 * one.size) : cylinderShape(0.22 * one.size, 1.6 * one.size),
      one.x,
      one.y + (stone ? 0.15 : 1.6) * one.size,
      one.z,
      BODY_STATIC,
      SOLID,
    );
  }
}
