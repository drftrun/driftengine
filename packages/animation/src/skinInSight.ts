/**
 * What of somebody's skin is ever seen past what they wear, so that only the rest is left out.
 *
 * Skin under clothes is cut away, for it costs and comes through. By how far it is under a garment's edge that goes wrong at once: an open collar is looked into to a hand's depth, and through a hole there one sees the inside of
 * their back. And one that is right as they stand opens on nothing as soon as their head falls back. So nothing goes by a distance here. **They are looked at from all round, in every way they will hold themselves**, and what is seen from a few of those
 * sides is needed.
 *
 * It is drawn as a card draws it and in no card: a depth for every couple of millimetres from each side. That is four or five seconds a pose for a whole person of eighty thousand triangles, once, as they are dressed or baked, and never in a frame.
 *
 * What it gives up is what nobody told it: arms that are lifted open a sleeve, so a pose with lifted arms has to be among those it is given. What would make it wrong is a sheet that is not there from one side, a one-sided shell seen from
 * its back: it is taken to hide what is behind it either way.
 */
import type { Joint, MeshData } from '@driftengine/drft';

import type { PersonJoints } from './alive/standing.ts';
import { joinInto, jointOf, standIn, turns } from './alive/standing.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/** How it is looked at. */
export interface InSightOptions {
  /** From how many sides: 160 where nothing is said. */
  readonly sides?: number;
  /** How fine, in metres: 2.2 millimetres. */
  readonly fine?: number;
  /** So far behind what is before it something is still seen, for it lies on it: a millimetre. */
  readonly behind?: number;
  /** So far a skin may come through what lies on it and is still under it, in metres: two millimetres, as a body does in anything tight. */
  readonly through?: number;
}

type Triple = [number, number, number];
/** One of the sides it is looked at from: towards whoever looks, across and up; the middle of what is looked at; and how fine. */
interface View {
  readonly d: Triple;
  readonly u: Triple;
  readonly v: Triple;
  readonly middle: Triple;
  readonly fine: number;
  readonly size: number;
}

/** Where a mesh is, or which way it faces, in the pose a skeleton is in. */
function posed(mesh: MeshData, palette: ArrayLike<number>, along: boolean): Float32Array {
  const from = along ? mesh.normals : mesh.positions;
  const { joints, weights, joints2, weights2 } = mesh;
  const out = new Float32Array(from.length);
  if (joints === undefined || weights === undefined) {
    out.set(from);
    return out;
  }
  const sets = [[joints, weights], ...(joints2 && weights2 ? [[joints2, weights2]] : [])] as const;
  const w = along ? 0 : 1;
  for (let v = 0; v < from.length / 3; v += 1) {
    const [x, y, z] = [from[v * 3], from[v * 3 + 1], from[v * 3 + 2]] as [number, number, number];
    for (const [who, much] of sets)
      for (let k = 0; k < 4; k += 1) {
        const share = much?.[v * 4 + k] as number;
        if (!(share > 0)) continue;
        const m = (who?.[v * 4 + k] as number) * 16;
        for (let r = 0; r < 3; r += 1)
          out[v * 3 + r] =
            (out[v * 3 + r] as number) +
            share *
              ((palette[m + r] as number) * x +
                (palette[m + 4 + r] as number) * y +
                (palette[m + 8 + r] as number) * z +
                (palette[m + 12 + r] as number) * w);
      }
  }
  return out;
}

/** Of how many sides each vertex of a skin is seen from, at the most, in any of these poses. `over` is everything else that is drawn of them: what they wear, their hair where it is thick, a head that is a mesh of its own. */
export function skinInSight(
  skin: MeshData,
  over: readonly MeshData[],
  skeleton: Skeleton,
  poses: readonly Pose[],
  { sides = 160, fine = 0.0022, behind = 0.001, through = 0.002 }: InSightOptions = {},
): Uint16Array {
  const count = skin.positions.length / 3;
  const most = new Uint16Array(count);
  /* A skin is in its own way as well, a little under where it is, or one would see a chest through a shoulder. */
  const INNER = 0.006;
  for (const pose of poses) {
    skeleton.applyPose(pose);
    const { palette } = skeleton;
    const at = posed(skin, palette, false);
    const way = posed(skin, palette, true);
    unit(way);
    const own = at.map((one, i) => one - (way[i] as number) * INNER);
    const before = [
      { points: own, corners: skin.indices, isOwn: true },
      ...over.map((one) => ({
        points: posed(one, palette, false),
        corners: one.indices,
        isOwn: false,
      })),
    ];
    const [low, high] = boundsOf(before.map(({ points }) => points));
    const middle = [0, 1, 2].map((c) => ((low[c] as number) + (high[c] as number)) / 2) as Triple;
    const wide = Math.hypot(...[0, 1, 2].map((c) => (high[c] as number) - (low[c] as number)));
    const size = Math.ceil(wide / fine) + 4;
    const depth = new Float32Array(size * size);
    const pooled = new Float32Array(size * size);
    const many = new Uint16Array(count);
    for (let i = 0; i < sides; i += 1) {
      const [d, u, v] = sideOf(i, sides);
      const from: View = { d, u, v, middle, fine, size };
      depth.fill(-Infinity);
      for (const one of before) if (!one.isOwn) fills(depth, one, from);
      /* A gap one step wide in what is over it is no gap. */
      widened(depth, pooled, size);
      for (const one of before) if (one.isOwn) fills(pooled, one, from);
      const [dx, dy, dz] = d;
      const [ux, uy, uz] = u;
      const [vx, vy, vz] = v;
      for (let k = 0; k < count; k += 1) {
        const o = k * 3;
        const faces = way[o]! * dx + way[o + 1]! * dy + way[o + 2]! * dz;
        if (faces <= 0.1) continue;
        const px = at[o]! - middle[0];
        const py = at[o + 1]! - middle[1];
        const pz = at[o + 2]! - middle[2];
        const x = Math.floor((px * ux + py * uy + pz * uz) / fine + size / 2);
        const y = Math.floor((px * vx + py * vy + pz * vz) / fine + size / 2);
        /* From under what it may have come through. */
        const is = px * dx + py * dy + pz * dz - faces * through;
        if (is > (pooled[y * size + x] as number) - behind) many[k] = (many[k] as number) + 1;
      }
    }
    for (let k = 0; k < count; k += 1) most[k] = Math.max(most[k] as number, many[k] as number);
  }
  return most;
}

/** A skin without what is never seen: the same vertices and fewer triangles. `least` is from how many sides something has to be seen, for from fewer it is a slit, and `round` how far round it more is kept, since cloth moves. */
export function withoutHidden(
  skin: MeshData,
  seen: ArrayLike<number>,
  { least = 3, round = 0.014 }: { readonly least?: number; readonly round?: number } = {},
): MeshData {
  const { positions, indices } = skin;
  const count = positions.length / 3;
  const kept = new Uint8Array(count);
  const cells = new Map<string, number[]>();
  const cell = (v: number, dx = 0, dy = 0, dz = 0): string =>
    [dx, dy, dz].map((by, c) => Math.floor((positions[v * 3 + c] as number) / round) + by).join();
  for (let v = 0; v < count; v += 1) {
    if ((seen[v] as number) < least) continue;
    kept[v] = 1;
    const key = cell(v);
    const held = cells.get(key);
    if (held === undefined) cells.set(key, [v]);
    else held.push(v);
  }
  for (let v = 0; v < count; v += 1) {
    if (kept[v] === 1) continue;
    look: for (let dx = -1; dx <= 1; dx += 1)
      for (let dy = -1; dy <= 1; dy += 1)
        for (let dz = -1; dz <= 1; dz += 1)
          for (const other of cells.get(cell(v, dx, dy, dz)) ?? []) {
            const far = Math.hypot(
              ...[0, 1, 2].map(
                (c) => (positions[v * 3 + c] as number) - (positions[other * 3 + c] as number),
              ),
            );
            if (far > round) continue;
            kept[v] = 2;
            break look;
          }
  }
  const left: number[] = [];
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]] as [number, number, number];
    if (kept[a] || kept[b] || kept[c]) left.push(a, b, c);
  }
  return { ...skin, indices: new Uint32Array(left) };
}

/**
 * How a head hangs: up, back, forward and over either shoulder, half of each done by the neck and half by the head. What a collar shows is not what it shows of somebody who looks ahead. `rest` is the pose they are bound in, facing +z.
 */
export function headHangs(
  joints: readonly Joint[],
  { neck, head }: Pick<PersonJoints, 'neck' | 'head'>,
  rest: Pose,
): Pose[] {
  const HANGS = [
    [0, 0],
    [-38, 0],
    [28, 0],
    [-8, 32],
    [-8, -32],
  ] as const;
  standIn(joints, rest);
  const above = [neck, head].map((name) => {
    const j = jointOf(joints, name);
    const { parent } = joints[j] as Joint;
    return {
      j,
      turn: parent < 0 ? [0, 0, 0, 1] : Array.from(turns.subarray(parent * 4, parent * 4 + 4)),
    };
  });
  return HANGS.map(([ahead, aside]) => {
    const pose: Pose = {
      translation: rest.translation.slice(),
      rotation: rest.rotation.slice(),
      scale: rest.scale.slice(),
    };
    const [a, b] = [ahead, aside].map((by) => (by * Math.PI) / 720) as [number, number];
    /* Ahead is about the line between their shoulders, and aside about the one they look along. */
    const half = new Float64Array(4);
    joinInto(half, 0, [Math.sin(a), 0, 0, Math.cos(a)], 0, [0, 0, Math.sin(b), Math.cos(b)], 0);
    for (const { j, turn } of above) {
      const [x, y, z, w] = turn as [number, number, number, number];
      const own = new Float64Array(4);
      joinInto(own, 0, [-x, -y, -z, w], 0, half, 0);
      joinInto(own, 0, own, 0, turn, 0);
      joinInto(own, 0, own, 0, rest.rotation, j * 4);
      pose.rotation.set(own, j * 4);
    }
    return pose;
  });
}

function unit(way: Float32Array): void {
  for (let o = 0; o < way.length; o += 3) {
    const long = Math.hypot(way[o] as number, way[o + 1] as number, way[o + 2] as number) || 1;
    for (let c = 0; c < 3; c += 1) way[o + c] = (way[o + c] as number) / long;
  }
}

function boundsOf(all: readonly Float32Array[]): [number[], number[]] {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const points of all)
    for (let i = 0; i < points.length; i += 1) {
      const c = i % 3;
      low[c] = Math.min(low[c] as number, points[i] as number);
      high[c] = Math.max(high[c] as number, points[i] as number);
    }
  return [low, high];
}

/** One of so many sides, evenly over a ball: which way it is seen from, and what is across and up from there. */
function sideOf(i: number, sides: number): [Triple, Triple, Triple] {
  const y = 1 - (2 * i + 1) / sides;
  const r = Math.sqrt(1 - y * y);
  /* The angle a sunflower turns by. */
  const a = i * 2.399963;
  const d: Triple = [Math.cos(a) * r, y, Math.sin(a) * r];
  const e: Triple = Math.abs(y) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = across(e, d);
  const long = Math.hypot(...u);
  for (const c of [0, 1, 2] as const) u[c] /= long;
  return [d, u, across(d, u)];
}
const across = (a: Triple, b: Triple): Triple => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Every triangle into a picture of how near things are, the nearest kept. */
function fills(
  depth: Float32Array,
  { points, corners }: { readonly points: Float32Array; readonly corners: ArrayLike<number> },
  { d, u, v, middle, fine, size }: View,
): void {
  const count = points.length / 3;
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const pz = new Float32Array(count);
  const [mx, my, mz] = middle;
  for (let k = 0, o = 0; k < count; k += 1, o += 3) {
    const x = points[o]! - mx;
    const y = points[o + 1]! - my;
    const z = points[o + 2]! - mz;
    px[k] = (x * u[0] + y * u[1] + z * u[2]) / fine + size / 2 - 0.5;
    py[k] = (x * v[0] + y * v[1] + z * v[2]) / fine + size / 2 - 0.5;
    pz[k] = x * d[0] + y * d[1] + z * d[2];
  }
  for (let t = 0; t + 2 < corners.length; t += 3) {
    const [a, b, c] = [corners[t], corners[t + 1], corners[t + 2]] as [number, number, number];
    const [ax, ay, bx, by, cx, cy] = [px[a], py[a], px[b], py[b], px[c], py[c]] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
    const x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
    const y1 = Math.min(size - 1, Math.floor(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y += 1)
      for (let x = x0; x <= x1; x += 1) {
        const p = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const q = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        const r = 1 - p - q;
        if (p < 0 || q < 0 || r < 0) continue;
        const z = p * (pz[a] as number) + q * (pz[b] as number) + r * (pz[c] as number);
        const o = y * size + x;
        if (z > (depth[o] as number)) depth[o] = z;
      }
  }
}

/** The nearest of each place and the eight round it. */
function widened(from: Float32Array, out: Float32Array, size: number): void {
  const rows = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const o = y * size + x;
      rows[o] = Math.max(
        from[o] as number,
        x > 0 ? (from[o - 1] as number) : -Infinity,
        x < size - 1 ? (from[o + 1] as number) : -Infinity,
      );
    }
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const o = y * size + x;
      out[o] = Math.max(
        rows[o] as number,
        y > 0 ? (rows[o - size] as number) : -Infinity,
        y < size - 1 ? (rows[o + size] as number) : -Infinity,
      );
    }
}
