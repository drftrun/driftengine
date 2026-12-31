/** The folds of a garment as a picture of which way it faces, on coordinates of its own for every place on it. */
import { Skeleton } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { deriveTangentsFor } from '@driftengine/assets';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { layOut } from '@driftengine/light';
import { skinned } from './fall.ts';
import { lies, placeOf } from './net.ts';
import type { Net } from './net.ts';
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
export interface Folds {
  /** The garment with coordinates of its own for every place on it, and its tangents. */
  readonly mesh: MeshData;
  readonly width: number;
  readonly height: number;
  /** Which way it faces, four bytes a texel. */
  readonly normal: Uint8Array;
  /** Where each texel was in the coordinates it had before, two floats a texel, NaN where nothing is; and how those lay on it, the way each of them runs told in the new ones, four floats a texel. */
  readonly was: Float32Array;
  readonly ran: Float32Array;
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
  /* The way the coordinates it had run, which are not the ones it has now. */
  const old = whole.uvs === undefined ? null : deriveTangentsFor(whole as MeshData).tangents!;
  const at = Uint32Array.from({ length: own.positions.length / 3 }, (_, v) =>
    net.at.get(placeOf(own.positions, v))!,
  );
  const normal = new Uint8Array(width * height * 4);
  const was = new Float32Array(width * height * 2).fill(Number.NaN);
  const ran = new Float32Array(width * height * 4);
  const seen = new Uint8Array(width * height);
  const degrees: number[] = [];
  const [face, along, over] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  const share = new Float64Array(3);
  for (let i = 0; i < own.indices.length; i += 3) {
    const three = [own.indices[i]!, own.indices[i + 1]!, own.indices[i + 2]!] as const;
    const [ax, ay, bx, by_, cx, cy] = three.flatMap((v) => [
      own.uvs![v * 2]! * width - 0.5,
      own.uvs![v * 2 + 1]! * height - 0.5,
    ]) as [number, number, number, number, number, number];
    const whole2 = (bx - ax) * (cy - ay) - (cx - ax) * (by_ - ay);
    if (Math.abs(whole2) < 1e-9) continue;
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
        : Math.sqrt(areaOf(p3(own.positions, three)) / (Math.abs(whole2) / 2));
    /* Every texel it touches, and those just beyond its edge where nothing else is. */
    const [x0, x1] = [
      Math.floor(Math.min(ax, bx, cx)) - GUTTER,
      Math.ceil(Math.max(ax, bx, cx)) + GUTTER,
    ];
    const [y0, y1] = [
      Math.floor(Math.min(ay, by_, cy)) - GUTTER,
      Math.ceil(Math.max(ay, by_, cy)) + GUTTER,
    ];
    for (let y = Math.max(0, y0); y <= Math.min(height - 1, y1); y += 1)
      for (let x = Math.max(0, x0); x <= Math.min(width - 1, x1); x += 1) {
        const o = y * width + x;
        share[1] = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole2;
        share[2] = ((bx - ax) * (y - ay) - (x - ax) * (by_ - ay)) / whole2;
        share[0] = 1 - share[1] - share[2];
        const isIn = share.every((s) => s >= -1e-6);
        /* How well a texel is known: on a triangle, or beside one, the nearer the better. */
        const known = isIn
          ? 255
          : 254 - Math.min(250, Math.round(outBy(share, whole2, ax, ay, bx, by_, cx, cy) * 40));
        if (known <= seen[o]! || known < 254 - GUTTER * 40) continue;
        seen[o] = known;
        const sum = share.reduce((a, s, k) => a + (share[k] = Math.max(0, s)), 0);
        for (let k = 0; k < 3; k += 1) share[k]! /= sum;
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
          const [e, f] = [off[1] - off[0], off[2] - off[0]];
          sx -= (slope * (e * (cy - ay) - f * (by_ - ay))) / whole2 / texel;
          sy -= (slope * (f * (bx - ax) - e * (cx - ax))) / whole2 / texel;
        }
        for (const { a, b, high } of stands) {
          const mean = (q: readonly number[]): number =>
            share[0]! * q[0]! + share[1]! * q[1]! + share[2]! * q[2]!;
          /* How fast each way goes along the picture and up it, a texel at a time. */
          const goes = (q: readonly [number, number, number]): readonly [number, number] => {
            const [e, f] = [q[1] - q[0], q[2] - q[0]];
            return [
              (e * (cy - ay) - f * (by_ - ay)) / whole2,
              (f * (bx - ax) - e * (cx - ax)) / whole2,
            ];
          };
          const [u, w] = [mean(a), mean(b)];
          const [ux, uy] = goes(a);
          const [wx, wy] = goes(b);
          sx -= ((high(u + ux / 2, w + wx / 2) - high(u - ux / 2, w - wx / 2)) / texel) * strength;
          sy -= ((high(u + uy / 2, w + wy / 2) - high(u - uy / 2, w - wy / 2)) / texel) * strength;
        }
        if (isIn) degrees.push((Math.atan(Math.min(steep, STEEP)) * 180) / Math.PI);
        put(normal, o, sx, sy);
        if (old === null) continue;
        for (let c = 0; c < 2; c += 1)
          was[o * 2 + c] = three.reduce((a, v, k) => a + share[k]! * whole.uvs![v * 2 + c]!, 0);
        /* How the old ones ran, at rest, against the new, by the first corner: a piece of it is all but flat. */
        const [v] = three;
        const [N, T, U] = [0, 1, 2].map(() => new Float64Array(3)) as [
          Float64Array,
          Float64Array,
          Float64Array,
        ];
        for (let c = 0; c < 3; c += 1) {
          N[c] = own.normals[v * 3 + c]!;
          T[c] = own.tangents![v * 4 + c]!;
          U[c] = old[v * 4 + c]!;
        }
        const [V, W] = [new Float64Array(3), new Float64Array(3)];
        square(N, T, V, own.tangents![v * 4 + 3]!);
        square(N, U, W, old[v * 4 + 3]!);
        const dot = (a: Float64Array, b: Float64Array): number =>
          a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
        ran.set([dot(U, T), dot(U, V), dot(W, T), dot(W, V)], o * 4);
      }
  }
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

/** The three ways of a surface made square to each other, as a shader does: what it faces, along its coordinates, and across. */
function square(face: Float64Array, along: Float64Array, over: Float64Array, hand: number): void {
  const long = Math.hypot(...face) || 1;
  for (let c = 0; c < 3; c += 1) face[c]! /= long;
  const on = along[0]! * face[0]! + along[1]! * face[1]! + along[2]! * face[2]!;
  for (let c = 0; c < 3; c += 1) along[c]! -= face[c]! * on;
  const l = Math.hypot(...along) || 1;
  for (let c = 0; c < 3; c += 1) along[c]! /= l;
  over[0] = (face[1]! * along[2]! - face[2]! * along[1]!) * hand;
  over[1] = (face[2]! * along[0]! - face[0]! * along[2]!) * hand;
  over[2] = (face[0]! * along[1]! - face[1]! * along[0]!) * hand;
}

/** How far a texel is outside of a triangle, in texels: at most this, by the edge it is farthest over. */
function outBy(
  share: Float64Array,
  whole: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  const edges = [
    Math.hypot(cx - bx, cy - by),
    Math.hypot(cx - ax, cy - ay),
    Math.hypot(bx - ax, by - ay),
  ];
  return Math.max(...edges.map((l, k) => (-share[k]! * Math.abs(whole)) / (l || 1)));
}
