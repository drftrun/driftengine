/** Street lamps: where each stands along a road, and where its light is. */
import type { ComponentData } from '../project/types.ts';
import { roadPlace } from './line.ts';
import type { RoadLine, RoadPlace } from './line.ts';
import { reachOf } from './surface.ts';

export interface StreetLamp {
  /** Its foot. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Over the road, from its foot: which way its arm goes, over the ground. */
  readonly inX: number;
  readonly inZ: number;
}
export const LAMP_HEIGHT = 6.8;
export const LAMP_ARM = 1.9;

export function streetLamps(line: RoadLine, data: Readonly<ComponentData>): StreetLamp[] {
  const apart = Number(data['lamps'] ?? 0);
  if (!(apart > 0)) return [];
  const every = Math.max(4, apart);
  const out = reachOf(line, data) + (data['edge'] === 'pavement' ? -0.4 : 0.7);
  const found: StreetLamp[] = [];
  const spot: RoadPlace = { x: 0, y: 0, z: 0, heading: 0 };
  /* A wide road has them on both sides and a narrow one on each in turn. */
  const both = line.width > 13;
  for (
    let i = 0;
    i * every < line.length - (line.loop ? every * 0.5 : 0) && found.length < 2000;
    i += 1
  )
    for (const side of both ? [1, -1] : [i % 2 === 0 ? 1 : -1]) {
      const middle = roadPlace(line, i * every, 0, { ...spot });
      const foot = roadPlace(line, i * every, side * out, { ...spot });
      const [dx, dz] = [middle.x - foot.x, middle.z - foot.z];
      const far = Math.sqrt(dx * dx + dz * dz) || 1;
      found.push({ x: foot.x, y: foot.y, z: foot.z, inX: dx / far, inZ: dz / far });
    }
  return found;
}
