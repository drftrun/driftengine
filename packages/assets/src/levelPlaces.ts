/**
 * The places of a level by their names: where a game begins, where somebody stands, what a door leads to.
 *
 * A place is a node of the file that draws nothing: the model step `spot` writes it, and in a program that makes models it is an empty whose name begins with `place` or `spot`, as `place gate`. What somebody wrote on it is read with it.
 */
import type { DrftNode } from '@driftengine/drft';

/** A place a level has a name for, and which way whoever stands there looks. */
export interface LevelPlace {
  readonly name: string;
  readonly at: readonly [x: number, y: number, z: number];
  /** Which way whoever stands there looks, along the ground, as an angle about up: 0 is +z, a quarter turn is +x. */
  readonly yaw: number;
  /** What was written on it, by name. */
  readonly props: Readonly<Record<string, string>>;
}

const NAMED = /^(place|spot)[\s_:.-]+/i;

/** Every place of a file, in its order. */
export function placesOf({ nodes }: { readonly nodes: readonly DrftNode[] }): LevelPlace[] {
  return nodes.flatMap((node): LevelPlace[] => {
    const { name, mesh, props = {} } = node;
    if (mesh >= 0 || (props['spot'] === undefined && !NAMED.test(name))) return [];
    let at = [0, 0, 0] as [number, number, number];
    let ahead = [0, 0, 1] as [number, number, number];
    for (let one: DrftNode | undefined = node; one !== undefined; one = nodes[one.parent]) {
      const { translation, rotation, scale } = one;
      const moved = turned([at[0] * scale[0], at[1] * scale[1], at[2] * scale[2]], rotation);
      at = [moved[0] + translation[0], moved[1] + translation[1], moved[2] + translation[2]];
      ahead = turned(ahead, rotation);
    }
    return [{ name: name.replace(NAMED, ''), at, yaw: Math.atan2(ahead[0], ahead[2]), props }];
  });
}

function turned(
  [a, b, c]: readonly [number, number, number],
  [x, y, z, w]: DrftNode['rotation'],
): [number, number, number] {
  const tx = 2 * (y * c - z * b);
  const ty = 2 * (z * a - x * c);
  const tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}
