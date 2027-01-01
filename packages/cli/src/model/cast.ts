/**
 * What a detailed mesh knows, as pictures of a plain one. One responsibility: from a little outside of every texel straight in, and what is met there first told
 * as which way it faces, how shut in it is and what is painted on it.
 *
 * **It is begun outside and not at the plain one**: the detailed one lies in it here and stands out of it there, and from the surface itself whatever stands out was
 * behind. What it gives up is the outline, which stays the plain one's, and what lies under something else. What would make it wrong is two sides closer together than `outside`
 * and `within`: the one behind is met where the one in front has a gap.
 */
import { deriveTangentsFor } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';
import { buildTree, createRays } from '@driftengine/light';
import { Refusal } from '../task.ts';
import { overTexels, square } from './garment/overTexels.ts';

export interface CastOptions {
  /** Texels a side. */
  readonly size: number;
  /** So far outside of the plain one it is begun, and so far within it is looked, in metres. */
  readonly outside: number;
  readonly within: number;
  /** So many ways are asked of each place how open it is, none for no picture of that, and so far each, in metres. */
  readonly rays: number;
  readonly reach: number;
  /** Texels filled beyond the edge of every piece. */
  readonly free: number;
}
export interface Cast {
  /** Which way it faces, how open it is as grey, and its colour where it has more than one: four bytes a texel. */
  readonly normal: Uint8Array;
  readonly shut: Uint8Array | null;
  readonly colour: Uint8Array | null;
  /** How much of the plain one had something of the detailed one over it, from 0 to 1. */
  readonly met: number;
  /** How far that was out of it at most, and how far in, in metres. */
  readonly stands: readonly [out: number, within: number];
}
/** A picture that is on a detailed one, four bytes a texel. */
export interface Worn {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/** More of the sheet than this under two places at once is no accident at an edge. */
const TWICE = 0.01;
/** A ray to the open begins so far off what it is asked of, in metres. */
const OFF = 2e-5;
const shown = (x: number): number =>
  Math.round(
    255 * Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)),
  );
const LINEAR = Float64Array.from({ length: 256 }, (_, i) =>
  i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4,
);

export function castOnto(
  plain: MeshData,
  detailed: readonly MeshData[],
  { size, outside, within, rays, reach, free }: CastOptions,
  worn: readonly (Worn | null)[] = [],
): Cast {
  if (plain.uvs === undefined)
    throw new Refusal('It has no coordinates for a picture', {
      fix: 'Lay it out first, with "unfold"',
    });
  if (twice(plain, 256) > TWICE)
    throw new Refusal(
      'Places of it lie on each other in its picture, or it repeats, and one texel cannot be of both',
      {
        fix: 'Lay it out anew first, with "unfold"',
      },
    );
  const { tangents: _, ...bare } = plain;
  const own = deriveTangentsFor(bare as MeshData);
  /* All of the detailed ones as one, and whose each triangle is. */
  const starts = [0];
  for (const { positions } of detailed) starts.push(starts.at(-1)! + positions.length / 3);
  const all = new Float32Array(starts.at(-1)! * 3);
  const faces: number[] = [];
  const whose: number[] = [];
  detailed.forEach(({ positions, indices }, i) => {
    all.set(positions, starts[i]! * 3);
    for (const v of indices) faces.push(v + starts[i]!);
    for (let t = 0; t < indices.length; t += 3) whose.push(i);
  });
  const ask = createRays(buildTree(all, Uint32Array.from(faces)));
  const isPainted =
    detailed.some(
      ({ colors }, i) =>
        (worn[i] ?? null) !== null || colors.some((x, k) => Math.abs(x - colors[k % 3]!) > 1e-3),
    ) || detailed.some(({ colors }) => colors.some((x) => Math.abs(x - 1) > 1e-3));

  const filled = (r: number, g: number, b: number): Uint8Array =>
    Uint8Array.from({ length: size * size * 4 }, (_, i) => [r, g, b, 255][i % 4]!);
  const normal = filled(128, 128, 255);
  const shut = rays > 0 ? filled(255, 255, 255) : null;
  const colour = isPainted ? filled(255, 255, 255) : null;
  let [on, met, out, deep] = [0, 0, 0, 0];
  const [face, along, over, at, seen] = Array.from({ length: 5 }, () => new Float64Array(3)) as [
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  const ways = hemisphere(rays);
  overTexels(
    { indices: own.indices, uvs: own.uvs! },
    { width: size, height: size, gutter: free },
    (three) => (o, share, isIn) => {
      for (let c = 0; c < 3; c += 1) {
        at[c] = face[c] = along[c] = 0;
        for (let k = 0; k < 3; k += 1) {
          at[c]! += share[k]! * own.positions[three[k as 0]! * 3 + c]!;
          face[c]! += share[k]! * own.normals[three[k as 0]! * 3 + c]!;
          along[c]! += share[k]! * own.tangents![three[k as 0]! * 4 + c]!;
        }
      }
      square(face, along, over, own.tangents![three[0] * 4 + 3]!);
      if (isIn) on += 1;
      const [x, y, z] = [0, 1, 2].map((c) => at[c]! + face[c]! * outside) as [
        number,
        number,
        number,
      ];
      const t = ask.closest(x, y, z, -face[0]!, -face[1]!, -face[2]!, outside + within);
      if (t < 0) {
        /* Beside a piece, or where there is a gap: what was there of another triangle is not this one's. */
        normal.set([128, 128, 255], o * 4);
        return;
      }
      if (isIn) {
        met += 1;
        out = Math.max(out, outside - ask.t);
        deep = Math.max(deep, ask.t - outside);
      }
      const part = whose[t]!;
      const mesh = detailed[part]!;
      const first = starts[part]!;
      const corners = [0, 1, 2].map((k) => faces[t * 3 + k]! - first) as [number, number, number];
      const parts = [1 - ask.u - ask.v, ask.u, ask.v];
      const mean = (list: ArrayLike<number>, wide: number, c: number): number =>
        parts[0]! * list[corners[0] * wide + c]! +
        parts[1]! * list[corners[1] * wide + c]! +
        parts[2]! * list[corners[2] * wide + c]!;
      for (let c = 0; c < 3; c += 1) seen[c] = mean(mesh.normals, 3, c);
      const dot = (a: Float64Array): number =>
        a[0]! * seen[0]! + a[1]! * seen[1]! + a[2]! * seen[2]!;
      const [a, b, up] = [dot(along), dot(over), Math.max(0.02, dot(face))];
      const long = Math.hypot(a, b, up) || 1;
      for (const [c, v] of [a, b, up].entries())
        normal[o * 4 + c] = Math.round(127.5 + (127.5 * v) / long);
      if (shut !== null) {
        const far = ask.t - OFF;
        const from = [x - face[0]! * far, y - face[1]! * far, z - face[2]! * far] as const;
        const open = openAt(ask, from, seen, ways, o, reach);
        shut.fill(Math.round(open * 255), o * 4, o * 4 + 3);
      }
      if (colour !== null) {
        const picture = worn[part] ?? null;
        const [u, v] =
          picture === null || mesh.uvs === undefined
            ? [0, 0]
            : [mean(mesh.uvs, 2, 0), mean(mesh.uvs, 2, 1)];
        for (let c = 0; c < 3; c += 1)
          colour[o * 4 + c] = shown(
            mean(mesh.colors, 3, c) * (picture === null ? 1 : texelAt(picture, u, v, c)),
          );
      }
    },
  );
  return { normal, shut, colour, met: on === 0 ? 0 : met / on, stands: [out, deep] };
}

/** How much of the sheet has two places on it, of `n` by `n` asked. */
function twice({ uvs, indices }: MeshData, n: number): number {
  const over = new Uint8Array(n * n);
  let [many, all] = [0, 0];
  for (let t = 0; t < indices.length; t += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((k) => [
      uvs![indices[t + k]! * 2]! * n - 0.5,
      uvs![indices[t + k]! * 2 + 1]! * n - 0.5,
    ]) as [number, number, number, number, number, number];
    const whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(whole) < 1e-9) continue;
    if (Math.min(ax, ay, bx, by, cx, cy) < -1 || Math.max(ax, ay, bx, by, cx, cy) > n) return 1;
    for (
      let y = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
      y <= Math.min(n - 1, Math.max(ay, by, cy));
      y += 1
    )
      for (
        let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
        x <= Math.min(n - 1, Math.max(ax, bx, cx));
        x += 1
      ) {
        const v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole;
        const w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / whole;
        if (v <= 1e-6 || w <= 1e-6 || v + w >= 1 - 1e-6) continue;
        all += 1;
        if ((over[y * n + x]! += 1) > 1) many += 1;
      }
  }
  return all === 0 ? 0 : many / all;
}

/** So many ways up from a plane, most where light counts most, evenly spread. */
function hemisphere(count: number): Float64Array {
  const out = new Float64Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const [r, turn] = [Math.sqrt((i + 0.5) / count), i * 2.399963229728653];
    out.set([r * Math.cos(turn), r * Math.sin(turn), Math.sqrt(1 - r * r)], i * 3);
  }
  return out;
}
const SIDE = new Float64Array(3);
const ACROSS = new Float64Array(3);
/** How much of what comes from outside gets to a place that faces `way`, each texel with the ways turned by its own angle. */
function openAt(
  ask: ReturnType<typeof createRays>,
  [x, y, z]: readonly [number, number, number],
  way: Float64Array,
  ways: Float64Array,
  texel: number,
  reach: number,
): number {
  const long = Math.hypot(way[0]!, way[1]!, way[2]!) || 1;
  const [nx, ny, nz] = [way[0]! / long, way[1]! / long, way[2]! / long];
  /* Any two ways square to it. */
  const s = nz >= 0 ? 1 : -1;
  const [a, b] = [-1 / (s + nz), nx * ny * (-1 / (s + nz))];
  SIDE.set([1 + s * nx * nx * a, s * b, -s * nx]);
  ACROSS.set([b, s + ny * ny * a, -ny]);
  const turn = ((texel * 0.7548776662466927) % 1) * 2 * Math.PI;
  const [c, d] = [Math.cos(turn), Math.sin(turn)];
  let open = 0;
  for (let i = 0; i < ways.length; i += 3) {
    const [u, v, w] = [
      ways[i]! * c - ways[i + 1]! * d,
      ways[i]! * d + ways[i + 1]! * c,
      ways[i + 2]!,
    ];
    if (
      !ask.any(
        x,
        y,
        z,
        SIDE[0]! * u + ACROSS[0]! * v + nx * w,
        SIDE[1]! * u + ACROSS[1]! * v + ny * w,
        SIDE[2]! * u + ACROSS[2]! * v + nz * w,
        reach,
      )
    )
      open += 1;
  }
  return open / (ways.length / 3);
}

/** A picture at a place, linear, mixed from the four texels round it; one that goes past its edge begins anew. */
function texelAt({ rgba, width, height }: Worn, u: number, v: number, c: number): number {
  const [x, y] = [(u - Math.floor(u)) * width - 0.5, (v - Math.floor(v)) * height - 0.5];
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const at = (dx: number, dy: number): number =>
    LINEAR[rgba[(((y0 + dy + height) % height) * width + ((x0 + dx + width) % width)) * 4 + c]!]!;
  const [fx, fy] = [x - x0, y - y0];
  return (
    (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
  );
}
