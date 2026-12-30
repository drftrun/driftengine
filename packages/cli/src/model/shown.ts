/**
 * A model as something else than it looks: by which way its faces look, how a picture lies on it, how large its triangles are, which part
 * is which. Each is a model again, so it is shown by what shows any model and no second way of drawing has to be right as well.
 */
import { takeVertices } from '@driftengine/assets';
import { CODEC_RAW } from '@driftengine/drft';
import type { DrftMaterial, DrftTextureSource, MeshData } from '@driftengine/drft';
import { PLAIN, without } from './parts.ts';
import type { Model } from './step.ts';

/** The ways a model can be looked at, for a list to choose from. */
export const SHOWN = {
  look: 'As it looks',
  clay: 'Its shape alone',
  parts: 'Each part in a colour of its own',
  normals: 'Which way its faces look',
  picture: 'How a picture lies on it',
  triangles: 'How large its triangles are',
  light: 'Its baked light alone',
} as const;
export type Shown = keyof typeof SHOWN;

type Colour = readonly [number, number, number];

/** Hues that are never near the last one, and always the same for the same place in the list. */
export function hueOf(i: number, strength = 0.75): Colour {
  const h = (i * 0.61803398875) % 1;
  return [0, 2, 1].map((k) => {
    const x = Math.abs(((h + k / 3) % 1) * 6 - 3) - 1;
    return 0.12 + strength * Math.min(1, Math.max(0, x)) ** 1.6;
  }) as unknown as Colour;
}

/** From blue for small over green to red for large: a decade of areas either side of what is meant. */
export function heatOf(share: number): Colour {
  const t = Math.min(1, Math.max(0, share));
  return t < 0.5
    ? [0.02, 0.1 + t * 1.5, 0.9 - t * 1.7]
    : [(t - 0.5) * 2, 0.85 - (t - 0.5) * 1.6, 0.03];
}

/** Squares with a mark in one corner, so that a picture that is mirrored or lies on its side is seen to. */
export function squares(size = 256): DrftTextureSource {
  const bytes = new Uint8Array(size * size * 4);
  const cell = size / 8;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
      const isLight = (i + j) % 2 === 0;
      const [r, g, b] = isLight ? [225, 225, 220] : [40 + i * 24, 60 + j * 22, 150 - j * 8];
      const inCell = [(x % cell) / cell, (y % cell) / cell] as const;
      const isMark = i === 0 && j === 0 && inCell[0] + inCell[1] < 0.8;
      bytes.set(isMark ? [230, 60, 30, 255] : [r!, g!, b!, 255], (y * size + x) * 4);
    }
  return { name: 'squares', codec: CODEC_RAW, width: size, height: size, bytes };
}

const PLAINLY: DrftMaterial = { ...PLAIN, roughness: 0.85, emissiveColor: [-1, -1, -1] };
const bare = (mesh: MeshData, colors: Float32Array): MeshData => {
  const {
    tangents: _,
    uvs: __,
    specular: ___,
    emissiveColor: ____,
    roughness: _____,
    ...rest
  } = mesh;
  return { ...rest, colors, emissive: new Float32Array(mesh.positions.length / 3) };
};
/** In a colour that no light changes. */
const unlit = (mesh: MeshData, colors: Float32Array): MeshData => ({
  ...bare(mesh, new Float32Array(colors.length)),
  emissive: new Float32Array(mesh.positions.length / 3).fill(1),
  emissiveColor: colors,
});
const all = (mesh: MeshData, colour: Colour): Float32Array =>
  Float32Array.from({ length: mesh.positions.length }, (_, i) => colour[i % 3]!);
/** A triangle of its own for every three corners, so that each can have a colour. */
const loose = (mesh: MeshData): MeshData =>
  takeVertices(
    mesh,
    mesh.indices,
    Uint32Array.from({ length: mesh.indices.length }, (_, i) => i),
  );

/** A model painted by something one cannot see of it: its faces' ways, its picture's grid, its triangles' size. */
export function shownAs(model: Model, how: Shown): Model {
  if (how === 'look') return model;
  const { textures: _, dtex: __, ...rest } = model;
  const each = (change: (mesh: MeshData, i: number) => MeshData): Model['meshes'] =>
    model.meshes.map((mesh, i) => ('positions' in mesh ? change(mesh, i) : mesh));
  const materials = model.meshes.map((_mesh, i) => ({
    ...PLAINLY,
    name: model.materials?.[i]?.name ?? '',
    doubleSided: model.materials?.[i]?.doubleSided === true,
  }));
  const dark = (
    meshes: Model['meshes'],
    surfaces: readonly DrftMaterial[] = materials,
    textures?: readonly DrftTextureSource[],
  ): Model =>
    without({
      ...rest,
      meshes,
      materials: surfaces,
      textures,
      lightPages: undefined,
      lightBinds: undefined,
      lightSamples: undefined,
      lods: undefined,
      levels: undefined,
    });
  switch (how) {
    case 'clay':
      return dark(each((mesh) => bare(mesh, all(mesh, [0.5, 0.49, 0.47]))));
    case 'parts':
      return dark(each((mesh, i) => bare(mesh, all(mesh, hueOf(i)))));
    case 'normals':
      return dark(
        each((mesh) =>
          unlit(
            mesh,
            mesh.normals.map((x) => ((x + 1) / 2) ** 2.2),
          ),
        ),
      );
    case 'picture':
      return dark(
        each((mesh) =>
          mesh.uvs === undefined
            ? bare(mesh, all(mesh, [0.5, 0.02, 0.4]))
            : { ...bare(mesh, all(mesh, [1, 1, 1])), uvs: mesh.uvs },
        ),
        materials.map((one, i) => ({
          ...one,
          albedo: 'uvs' in model.meshes[i]! && model.meshes[i]!.uvs !== undefined ? 0 : -1,
        })),
        [squares()],
      );
    case 'triangles':
      return dark(
        each((mesh) => {
          const next = loose(mesh);
          const { positions: p } = next;
          const colors = new Float32Array(p.length);
          for (let i = 0; i + 8 < p.length; i += 9) {
            const side = (a: number, b: number): number =>
              Math.hypot(
                p[i + a]! - p[i + b]!,
                p[i + a + 1]! - p[i + b + 1]!,
                p[i + a + 2]! - p[i + b + 2]!,
              );
            const long = Math.max(side(0, 3), side(3, 6), side(6, 0));
            const heat = heatOf((Math.log10(Math.max(1e-5, long)) + 2.7) / 3);
            for (let k = 0; k < 9; k++) colors[i + k] = heat[k % 3]!;
          }
          return unlit(next, colors);
        }),
      );
    case 'light':
      return without({
        ...rest,
        meshes: each((mesh) => bare(mesh, all(mesh, [0.8, 0.8, 0.8]))),
        materials,
        lods: undefined,
        levels: undefined,
      });
  }
}

const MANY_EDGES = 4000;
/** The twelve edges of the box round some places. */
function boxLines(p: Float32Array): number[] {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ] as [number[], number[]];
  for (let i = 0; i < p.length; i++) {
    low[i % 3] = Math.min(low[i % 3]!, p[i]!);
    high[i % 3] = Math.max(high[i % 3]!, p[i]!);
  }
  const corner = (k: number): number[] => [0, 1, 2].map((c) => ((k >> c) & 1 ? high : low)[c]!);
  return [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) =>
    [1, 2, 4].flatMap((bit) => ((k & bit) === 0 ? [...corner(k), ...corner(k | bit)] : [])),
  );
}

/**
 * The edges of some parts, two places of three numbers each, each edge once and no more than `most` of them. With `sharp`, only those
 * between two faces that turn from each other by more degrees than that; what is round has hardly any, and is drawn with all of them or with a box round it.
 */
export function edgesOf(
  model: Model,
  parts: readonly number[],
  most = 60_000,
  sharp = 0,
): { readonly lines: Float32Array; readonly left: number } {
  const lines: number[] = [];
  let left = 0;
  const flat = Math.cos((sharp * Math.PI) / 180);
  for (const part of parts) {
    const mesh = model.meshes[part];
    if (mesh === undefined || !('positions' in mesh)) continue;
    const { positions: p, indices } = mesh;
    const seen = new Map<
      string,
      {
        readonly from: number;
        readonly to: number;
        readonly n: readonly number[];
        isSharp: boolean;
        faces: number;
      }
    >();
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
      const u = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!) as [number, number, number];
      const v = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!) as [number, number, number];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const long = Math.hypot(...n);
      if (long === 0) continue;
      const face = n.map((x) => x / long);
      for (const [from, to] of [
        [a, b],
        [b, c],
        [c, a],
      ] as const) {
        const key = [from, to]
          .map((at) => `${p[at]!.toFixed(4)},${p[at + 1]!.toFixed(4)},${p[at + 2]!.toFixed(4)}`)
          .sort()
          .join('|');
        const other = seen.get(key);
        if (other === undefined) seen.set(key, { from, to, n: face, isSharp: false, faces: 1 });
        else {
          other.faces += 1;
          if (other.n.reduce((sum, x, k) => sum + x * face[k]!, 0) < flat) other.isSharp = true;
        }
      }
    }
    const all = [...seen.values()];
    const some = sharp > 0 ? all.filter(({ isSharp, faces }) => isSharp || faces === 1) : all;
    /* What is round has hardly any: a small one is drawn with all there are, and round a large one goes a box. */
    const isRound = some.length < all.length * 0.1;
    if (isRound && all.length > MANY_EDGES) lines.push(...boxLines(p));
    for (const { from, to } of isRound && all.length <= MANY_EDGES ? all : some)
      if (lines.length >= most * 6) left += 1;
      else lines.push(p[from]!, p[from + 1]!, p[from + 2]!, p[to]!, p[to + 1]!, p[to + 2]!);
  }
  return { lines: Float32Array.from(lines), left };
}
