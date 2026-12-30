/** What a thing looks like in words, so that light baked for it is known to be of what is there now. And which things can have baked light at all. */
import type { Environment } from '@driftengine/core';
import { surfaceOf } from '../project/surfaceTable.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import type { Thing } from '../runtime/thing.ts';
import { roams } from '../view/still.ts';

const OF_A_SURFACE = [
  'kind',
  'color',
  'pattern',
  'texture',
  'tiling',
  'metalness',
  'glow',
] as const;

/** A surface's model is taken by the light, and one that is seen through or looked into has none of its own. */
const plain = (c: Readonly<ComponentData>): boolean =>
  Number(c['opacity'] ?? 1) >= 1 &&
  (c['finish'] ?? 'plain') === 'plain' &&
  /* Its windows come on with the night. */
  c['pattern'] !== 'windows' &&
  !(Number(c['depth'] ?? 0) > 0) &&
  !(Number(c['mirror'] ?? 0) > 0);

/** What a shape was lit as, or null for one that is lit live: it moves, is glass, or has a finish of its own. A shader of the game's on it is asked for by whoever draws. */
export function lookOfShape(project: ProjectData, thing: Thing): string | null {
  if (roams(thing)) return null;
  const c = surfaceOf(project, thing.data('shape'));
  return plain(c)
    ? [
        thing
          .triple('shape', 'size')
          .map((x) => x.toFixed(3))
          .join('x'),
        ...OF_A_SURFACE.map((name) => c[name] ?? ''),
      ].join('|')
    : null;
}

/** The same of a model: what it wears and is tinted, and where it stands, since a file that repeats a piece has many places for one thing. */
export function lookOfModel(thing: Thing, at: ArrayLike<number>): string | null {
  return roams(thing)
    ? null
    : [
        thing.text('model', 'wears'),
        thing.text('model', 'tint'),
        ...Array.from(at, (x) => x.toFixed(3)),
      ].join('|');
}

/** What a lamp is, or null for one that is not to be baked: it moves, flickers, or is lit by night only. */
export function lookOfLamp(thing: Thing): string | null {
  if (
    roams(thing) ||
    !thing.on('light', 'baked') ||
    thing.number('light', 'flicker') > 0 ||
    thing.on('light', 'night')
  )
    return null;
  const at = Array.from(thing.node.worldMatrix, (x) => x.toFixed(2));
  const { shadow: _, ...said } = thing.data('light');
  return JSON.stringify([at, said]);
}

export type Colour = readonly [number, number, number];
export const three = (list: ArrayLike<number> = [0, 0, 0]): Colour => [
  list[0] as number,
  list[1] as number,
  list[2] as number,
];

/** The sun and the sky as they are, in words, to be known again. */
export function skySaid(env: Environment, bakesSun: boolean, bakesSky: boolean): string {
  const near = (list: ArrayLike<number> | undefined): string =>
    three(list)
      .map((x) => x.toFixed(2))
      .join();
  return [
    bakesSun ? `${near(env.directionalDir)} ${near(env.directionalColor)}` : '',
    bakesSky ? `${near(env.ambient)} ${near(env.ambientGround)}` : '',
  ].join('|');
}
