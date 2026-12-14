/** The roads of a scene: each one's line, worked out once, for whoever levels the ground, draws, drives or races. */
import type { SceneData } from '../project/types.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { lineOf, makeLine, onRoad } from './line.ts';
import type { OnRoad, RoadLine } from './line.ts';

/** Every road in a scene as its file has it: the ground has to be level before anything stands on it. */
export const linesIn = (scene: Readonly<SceneData>): RoadLine[] =>
  Object.values(scene.entities).flatMap((one) => lineOf(one) ?? []);

const NOWHERE: RoadLine = makeLine(
  [
    [0, -1000, 0],
    [0, -1000, 1],
  ],
  {},
);

/** The line of a thing that has `road`, worked out the first time it is asked for. */
export const roadOf = (thing: Thing): RoadLine =>
  thing.remember('road', () => lineOf(thing.source) ?? NOWHERE);

/** The road a thing names, or the nearest one to it, or the only one there is. */
export function roadFor(play: Play, named: string, near: Thing): Thing | undefined {
  if (named !== '') return play.find(named, near);
  const roads = play.having('road');
  if (roads.length < 2) return roads[0];
  let [best, least]: [Thing | undefined, number] = [undefined, Infinity];
  const on: OnRoad = { index: 0, along: 0, left: 0, above: 0, far: 0 };
  for (const one of roads) {
    const line = roadOf(one);
    onRoad(line, near.x, near.y, near.z, -1, on);
    const far = Math.abs(on.left) + Math.abs(on.above);
    if (far < least) [best, least] = [one, far];
  }
  return best;
}

/** Whether a place over the ground is on a road or within so many metres of its edge. */
export function nearRoad(
  lines: readonly RoadLine[],
  x: number,
  z: number,
  beside: number,
): boolean {
  for (const { at, count, width, step } of lines) {
    const reach = (width / 2 + beside) ** 2;
    /* Every other place is enough to know by: the line is measured out closer than a road is wide. */
    const by = step * 2 < width ? 2 : 1;
    for (let i = 0; i < count; i += by) {
      const [dx, dz] = [x - (at[i * 3] as number), z - (at[i * 3 + 2] as number)];
      if (dx * dx + dz * dz < reach) return true;
    }
  }
  return false;
}
