/** The folds of a garment as a picture of which way it faces, on coordinates of its own for every place on it. */
import { Skeleton } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { deriveTangentsFor } from '@driftengine/assets';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { layOut } from '@driftengine/light';
import { skinned } from './fall.ts';
import { lies, placeOf } from './net.ts';
import type { Net } from './net.ts';
import { overTexels, square, toldBefore } from './overTexels.ts';
import type { Before } from './overTexels.ts';
import type { SewnOn } from './sewnOn.ts';

/** How it is drawn. */
export interface Drawing {
  readonly pose: Pose;
  /** Texels along the longer side of the picture. */
  readonly size: number;
  /** How steep the folds are drawn: 1 is as steep as they fell. */
  readonly strength: number;
  /** The lines it is sewn by, which are drawn into it: how far each corner of it is from each of them (`seams.ts`). */
  readonly seams?: (mesh: MeshData) => readonly Float32Array[];
  /** What is sewn onto it, drawn into it as well. */
  readonly sewn?: (mesh: MeshData) => readonly SewnOn[];
}
/** What was drawn. */
export interface Folds extends Before {
  /** The garment with coordinates of its own for every place on it, and its tangents. */
  readonly mesh: MeshData;
  readonly width: number;
  readonly height: number;
  /** Which way it faces, four bytes a texel. */
  readonly normal: Uint8Array;
  /** How far round half of it and all but a twentieth of it faces, in degrees. */
  readonly turned: readonly [half: number, most: number];
}

/** Farther round than this, as a slope, nothing is drawn: what is folded under is not seen. */
const STEEP = 1.7;
/** How wide a seam is to either side of its line and how deep, in metres. */
const [SEAM, DEEP] = [0.0024, 0.0013];
/** Texels free round every piece of it, and as many are filled beyond its edge. */
const GUTTER = 4;

/** The garment laid out flat, and on every texel of it which way the cloth faces there against which way the garment does. */
export function drawn(
  mesh: MeshData,
  net: Net,
  folds: Float32Array,
  skin: DrftSkin,
  { pose, size, strength, seams, sewn }: Drawing,
): Folds {
  const { positions: p, indices } = mesh;
  let area = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const e = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!) as [number, number, number];
    const f = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!) as [number, number, number];
    area +=
      Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) /
      2;
  }
  const { lightmapUvs: _, tangents: __, ...plain } = mesh;
  const laid = layOut([{ mesh: plain }], {
    density: size / Math.sqrt(area),
    page: size,
    whenFull: 'fewer texels',
    gutter: GUTTER,
  });
  const { width, height } = laid.pages[0]!;
  const { lightmapUvs, ...whole } = laid.meshes[0]!.mesh;
  const own = deriveTangentsFor({ ...whole, uvs: lightmapUvs! });
  const lines = seams?.(own) ?? [];
  const patches = sewn?.(own) ?? [];
  const skeleton = new Skeleton(skin.joints, skin.inverseBind);
  skeleton.applyPose(pose);
  const by = {
    joints: own.joints!,
    weights: own.weights!,
    joints2: own.joints2,
    weights2: own.weights2,
  };
  const n = skinned(own.normals, by, skeleton.palette, true);
  const t = skinned(own.tangents!, by, skeleton.palette, true, 4);
  const at = Uint32Array.from({ length: own.positions.length / 3 }, (_, v) =>
    net.at.get(placeOf(own.positions, v))!,
  );
  const normal = new Uint8Array(width * height * 4);
  const was = new Float32Array(width * height * 2).fill(Number.NaN);
  const ran = new Float32Array(width * height * 4);
  const degrees: number[] = [];
  const [face, along, over] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  const before = toldBefore(own, whole as MeshData, { was, ran });
  const seen = overTexels(
    { indices: own.indices, uvs: own.uvs! },
    { width, height, gutter: GUTTER },
    (three, goes, size2) => {
      /* Lines that go through it, and how large a texel is on it: a seam is no finer than those. */
      const here = lines
        .map((line) => three.map((v) => line[v]!) as [number, number, number])
        .filter(
          (off) => off.every((x) => Math.abs(x) < 0.5) && Math.min(...off.map(Math.abs)) < 0.03,
        );
      const stands = patches
        .map(({ across, up, high }) => ({
          a: three.map((v) => across[v]!) as [number, number, number],
          b: three.map((v) => up[v]!) as [number, number, number],
          high,
        }))
        .filter(({ a, b }) => ![...a, ...b].some(Number.isNaN));
      const texel =
        here.length === 0 && stands.length === 0
          ? 1
          : Math.sqrt(areaOf(p3(own.positions, three)) / size2);
      return (o, share, isIn) => {
        for (let c = 0; c < 3; c += 1) {
          face[c] = along[c] = 0;
          three.forEach((v, k) => {
            face[c]! += share[k]! * n[v * 3 + c]!;
            along[c]! += share[k]! * t[v * 3 + c]!;
          });
        }
        square(face, along, over, own.tangents![three[0] * 4 + 3]!);
        const [fx, fy, fz] = lies(net, folds, at[three[0]]!, at[three[1]]!, at[three[2]]!, share);
        const up = Math.max(0.05, fx * face[0]! + fy * face[1]! + fz * face[2]!);
        let sx = ((fx * along[0]! + fy * along[1]! + fz * along[2]!) / up) * strength;
        let sy = ((fx * over[0]! + fy * over[1]! + fz * over[2]!) / up) * strength;
        const steep = Math.hypot(sx, sy);
        if (steep > STEEP) {
          sx *= STEEP / steep;
          sy *= STEEP / steep;
        }
        for (const off of here) {
          const d = share[0]! * off[0] + share[1]! * off[1] + share[2]! * off[2];
          const wide = Math.max(SEAM, texel * 1.4);
          /* The slope of a groove, by how fast it is come nearer to along the picture and up it. */
          const slope = ((2 * DEEP * d) / (wide * wide)) * Math.exp(-((d / wide) ** 2)) * strength;
          const [x, y] = goes(off);
          sx -= (slope * x) / texel;
          sy -= (slope * y) / texel;
        }
        for (const { a, b, high } of stands) {
          const mean = (q: readonly number[]): number =>
            share[0]! * q[0]! + share[1]! * q[1]! + share[2]! * q[2]!;
          const [u, w] = [mean(a), mean(b)];
          const [ux, uy] = goes(a);
          const [wx, wy] = goes(b);
          sx -= ((high(u + ux / 2, w + wx / 2) - high(u - ux / 2, w - wx / 2)) / texel) * strength;
          sy -= ((high(u + uy / 2, w + wy / 2) - high(u - uy / 2, w - wy / 2)) / texel) * strength;
        }
        if (isIn) degrees.push((Math.atan(Math.min(steep, STEEP)) * 180) / Math.PI);
        put(normal, o, sx, sy);
        before?.(o, three, share);
      };
    },
  );
  for (let o = 0; o < seen.length; o += 1) if (seen[o] === 0) put(normal, o, 0, 0);
  degrees.sort((a, b) => a - b);
  return {
    mesh: own,
    width,
    height,
    normal,
    was,
    ran,
    turned: [degrees[degrees.length >> 1] ?? 0, degrees[Math.floor(degrees.length * 0.95)] ?? 0],
  };
}

/** Nine numbers of three corners, and how large that triangle is. */
const p3 = (p: ArrayLike<number>, three: readonly number[]): number[] =>
  three.flatMap((v) => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!]);
function areaOf(q: readonly number[]): number {
  const [e, f] = [3, 6].map((o) => [0, 1, 2].map((c) => q[o + c]! - q[c]!)) as [number[], number[]];
  return (
    Math.hypot(
      e[1]! * f[2]! - e[2]! * f[1]!,
      e[2]! * f[0]! - e[0]! * f[2]!,
      e[0]! * f[1]! - e[1]! * f[0]!,
    ) / 2
  );
}

/** A slope as the bytes of a normal map. */
export function put(out: Uint8Array, texel: number, x: number, y: number): void {
  const long = Math.hypot(x, y, 1);
  out[texel * 4] = Math.round(127.5 + (127.5 * x) / long);
  out[texel * 4 + 1] = Math.round(127.5 + (127.5 * y) / long);
  out[texel * 4 + 2] = Math.round(127.5 + 127.5 / long);
  out[texel * 4 + 3] = 255;
}
