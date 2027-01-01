/**
 * What stands in the light while a level is baked and is not in the level: a door that is shut, a shutter, a lift. One responsibility:
 * boxes out of a plan as meshes a bake can trace.
 *
 * **What moves is no part of the mesh that is baked**, so the light was traced as if every door stood open, and what came of it looked
 * like something else: a pillow that glows in a dark room. A box is all it takes to shut one. What it gives up is the shape: a door with a pane in
 * it is a model of its own, for `--only`.
 */
import type { BakeMesh, Colour } from './scene.ts';

/** A box that stops light while a level is baked and is not in what comes of it. */
export interface BakeBlocker {
  /** Its middle, in metres. */
  readonly at: Colour;
  /** How wide, high and deep it is, in metres. */
  readonly size: Colour;
  /** Turned to the left about the way up, in degrees. */
  readonly turn?: number;
  /** What it gives back of the light, linear: nothing where left out, as whatever is before it now need not be there later. */
  readonly color?: Colour;
}

/** Its six faces, each by the way it looks and the two ways along it. */
const FACES = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

/** `which` is what to call it where it is no box. */
export function blockerOf(
  { at, size, turn = 0, color = [0, 0, 0] }: BakeBlocker,
  which: string,
): BakeMesh {
  const isThree = (v: unknown): boolean =>
    Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));
  if (!isThree(at))
    throw new Error(`The ${which} of the blockers wants "at", its middle in metres, as [2, 1, 0]`);
  if (!isThree(size) || size.some((x) => x <= 0))
    throw new Error(
      `The ${which} of the blockers wants "size", how wide, high and deep it is in metres, as [1, 2, 0.05]`,
    );
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const turned = ([x, y, z]: Colour): Colour => [c * x + s * z, y, c * z - s * x];
  const [positions, normals, indices]: number[][] = [[], [], []] as never;
  FACES.forEach((face, f) => {
    const k = Math.floor(f / 2);
    const [u, v] = [(k + 1) % 3, (k + 2) % 3];
    const sign = face[k] as number;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const corner = [0, 0, 0] as [number, number, number];
      corner[k] = (sign * size[k]!) / 2;
      corner[u] = (sign * a * size[u]!) / 2;
      corner[v] = (b * size[v]!) / 2;
      positions!.push(...turned(corner).map((x, i) => x + at[i]!));
      normals!.push(...turned(face));
    }
    indices!.push(...[0, 1, 2, 0, 2, 3].map((i) => f * 4 + i));
  });
  return {
    role: 'only',
    mesh: {
      positions: new Float32Array(positions!),
      normals: new Float32Array(normals!),
      colors: Float32Array.from({ length: positions!.length }, (_, i) => color[i % 3]!),
      emissive: new Float32Array(positions!.length / 3),
      indices: new Uint32Array(indices!),
    },
  };
}
