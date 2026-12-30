/**
 * Somebody's own head on the body that is shared: a sculpt or a scan of any making, and the shared head bent until it is that shape, corner by corner. It stays the shared head, so its eyes close, its teeth are behind its lips and
 * its face says things, and its skin has the pores it had.
 *
 * In three goes: turned and sized by a few points that every face has; bent smoothly until most of it lies on the other; and then each corner the last millimetre onto it. The first two are a map of all of space, so eyes, teeth
 * and hair go along with it. The last is only the skin's.
 *
 * What it gives up is what the shared head has no corners for: a horn, a deep scar, a crest. What would make it wrong is a sculpt with its mouth open or its eyes shut, whose lips and lids are not where a face at rest has them.
 */
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { bent, wholly } from './bend.ts';
import type { Point } from './bend.ts';
import { nearestOn } from './nearest.ts';
import { POINTS, headIn } from './points.ts';
import type { HeadPoints } from './points.ts';

export interface Sculpt {
  readonly mesh: Pick<MeshData, 'positions' | 'indices'>;
  /** Its own colour at a place of one of its triangles, where it has any. */
  readonly colourAt?: (triangle: number, u: number, v: number) => Point;
}
export interface LaidHead {
  /** The skin with the head bent, and coloured as the sculpt was where it had colours. */
  readonly skin: MeshData;
  /** What else is in or on the head, taken along. `isRigid` is for eyes, which are balls and stay so. */
  readonly along: (mesh: MeshData, isHair: boolean) => MeshData;
  readonly rig: DrftSkin;
  readonly points: HeadPoints;
  /** How far the head is off the sculpt, in metres: half of it is nearer than the first and nearly all of it than the second. */
  readonly off: readonly [half: number, most: number];
  readonly size: number;
}

const add = (a: Point, b: Point, k = 1): Point => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
const between = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const at = (p: ArrayLike<number>, v: number): Point => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
const smooth = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** How many places of the head say how all of it is bent, and how often they are asked again. */
const ASKED = [60, 140, 220] as const;

export function layHead(
  skinMesh: MeshData,
  rig: DrftSkin,
  headJoint: number,
  sculpt: Sculpt,
  said: Partial<HeadPoints> = {},
  larger = 1,
): LaidHead {
  const isHead: boolean[] = [];
  rig.joints.forEach(({ parent }, j) =>
    isHead.push(j === headJoint || (parent >= 0 && isHead[parent] === true)),
  );
  const shareOf = ({ joints, weights }: MeshData, v: number): number => {
    let sum = 0;
    for (let q = 0; q < 4; q += 1) if (isHead[joints![v * 4 + q]!]) sum += weights![v * 4 + q]!;
    return sum;
  };
  const count = skinMesh.positions.length / 3;
  const share = Float32Array.from({ length: count }, (_, v) => smooth(shareOf(skinMesh, v) * 1.05));
  const ours = Array.from(skinMesh.indices).filter((_, i, all) =>
    [0, 1, 2].every((k) => share[all[i - (i % 3) + k]!]! > 0.5),
  );
  if (ours.length === 0) throw new Error('nothing of the skin hangs on the head');
  const head = { positions: skinMesh.positions, indices: Uint32Array.from(ours) };
  const { points: own, ...large } = headIn(head);
  const isSaid = POINTS.every((name) => said[name] !== undefined);
  const read = isSaid ? null : headIn(sculpt.mesh);
  const found = { ...read?.points, ...said } as HeadPoints;
  const high = (points: HeadPoints, name: 'bridge' | 'nose'): number =>
    points[name][1] - points.underChin[1];
  const { way, size } = wholly(
    { eyes: [found.leftEye, found.rightEye], points: POINTS.map((name) => found[name]) },
    POINTS.map((name) => own[name]),
    [
      high(own, 'bridge') / high(found, 'bridge'),
      high(own, 'nose') / high(found, 'nose'),
      between(own.leftEye, own.rightEye) / between(found.leftEye, found.rightEye),
      ...(read === null ? [] : [large.wide / read.wide, large.tall / read.tall]),
    ],
  );
  /* The sculpt as large as the body wants a head, where the body has its own. */
  const middle = at(
    POINTS.flatMap((name) => own[name]),
    0,
  );
  const brought = (q: Point): Point => add(middle, add(way(q), middle, -1), larger);
  const there = new Float32Array(sculpt.mesh.positions.length);
  for (let v = 0; v < there.length / 3; v += 1)
    there.set(brought(at(sculpt.mesh.positions, v)), v * 3);
  const onto = nearestOn({ positions: there, indices: sculpt.mesh.indices }, 0.006);
  const placeOn = ({ triangle, u, v }: { triangle: number; u: number; v: number }): Point => {
    const [a, b, c] = [0, 1, 2].map((k) => at(there, sculpt.mesh.indices[triangle * 3 + k]!)) as [
      Point,
      Point,
      Point,
    ];
    return [0, 1, 2].map((k) => a[k]! * (1 - u - v) + b[k]! * u + c[k]! * v) as unknown as Point;
  };
  /* Corners at one place are one, or it opens at every seam of its pictures. */
  const once = new Map<string, number>();
  const root = Int32Array.from({ length: count }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(skinMesh.positions[v * 3 + c]! * 1e5)).join();
    return once.get(key) ?? (once.set(key, v), v);
  });
  const beside = new Map<number, Set<number>>();
  for (let i = 0; i < head.indices.length; i += 3)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [root[head.indices[i + k]!]!, root[head.indices[i + ((k + 1) % 3)]!]!];
      (beside.get(a) ?? beside.set(a, new Set()).get(a)!).add(b);
      (beside.get(b) ?? beside.set(b, new Set()).get(b)!).add(a);
    }
  const all = [...beside.keys()];
  const facing = (v: number): Point => at(skinMesh.normals, v);
  /* Corners far from each other, each the farthest from those there are. */
  const spread = (many: number): number[] => {
    const outer = all.filter((v) => share[v]! > 0.9);
    const far = new Float64Array(outer.length).fill(Infinity);
    const out: number[] = [];
    let next = 0;
    while (out.length < Math.min(many, outer.length)) {
      const v = outer[next]!;
      out.push(v);
      let best = 0;
      outer.forEach((w, i) => {
        far[i] = Math.min(far[i]!, between(at(skinMesh.positions, v), at(skinMesh.positions, w)));
        if (far[i]! > far[best]!) best = i;
      });
      next = best;
    }
    return out;
  };
  const named = POINTS.map((name) => own[name]);
  const theirs = POINTS.map((name) => brought(found[name]));
  /* Behind the face nothing is known of it yet but that it is no larger or smaller there than in front. */
  const behind = spread(24)
    .filter((v) => at(skinMesh.positions, v)[2] < own.bridge[2] - 0.08)
    .map((v) => at(skinMesh.positions, v));
  let whole = bent([...named, ...behind], [...theirs, ...behind], 0.02);
  ASKED.forEach((many, round) => {
    const reach = [0.03, 0.018, 0.01][round]!;
    const [from, to]: [Point[], Point[]] = [[...named], [...theirs]];
    for (const v of spread(many)) {
      const p = at(skinMesh.positions, v);
      const now = whole(p);
      const met = onto(now, facing(v), reach);
      if (met === null) continue;
      from.push(p);
      to.push(placeOn(met));
    }
    whole = bent(from, to, [0.02, 0.01, 0.004][round]!);
  });
  /* The last millimetres, corner by corner, and what finds nothing goes with those beside it: the inside of a nose, a lid's edge. */
  let last = new Map<number, Point | null>();
  const bentTo = new Map<number, Point>();
  for (const v of all) {
    const now = whole(at(skinMesh.positions, v));
    bentTo.set(v, now);
    const met = onto(now, facing(v), 0.007);
    last.set(v, met === null ? null : add(placeOn(met), now, -1));
  }
  for (let round = 0; round < 6; round += 1) {
    const next = new Map<number, Point | null>();
    for (const v of all) {
      const mine = last.get(v)!;
      let sum: Point = [0, 0, 0];
      let many = 0;
      for (const w of beside.get(v)!) {
        const other = last.get(w);
        if (other != null) [sum, many] = [add(sum, other), many + 1];
      }
      if (many === 0) next.set(v, mine);
      else {
        const mean = sum.map((x) => x / many) as unknown as Point;
        next.set(
          v,
          mine === null
            ? mean
            : round < 2
              ? add([mine[0] / 2, mine[1] / 2, mine[2] / 2], mean, 0.5)
              : mine,
        );
      }
    }
    last = next;
  }
  const rest = (v: number): Point => last.get(root[v]!) ?? [0, 0, 0];
  const goes = (v: number): Point => {
    const p = at(skinMesh.positions, v);
    const k = share[v]!;
    return k === 0 ? p : add(p, add(add(bentTo.get(root[v]!) ?? whole(p), rest(v)), p, -1), k);
  };
  const positions = new Float32Array(skinMesh.positions);
  for (let v = 0; v < count; v += 1) positions.set(goes(v), v * 3);
  /** The skin nearest to a place as it was: what is a corner of it goes as that does. */
  const cells = new Map<string, number[]>();
  const CELL = 0.008;
  const cellOf = (p: Point): readonly number[] => p.map((x) => Math.floor(x / CELL));
  for (const v of all) {
    const key = cellOf(at(skinMesh.positions, v)).join();
    (cells.get(key) ?? cells.set(key, []).get(key)!).push(v);
  }
  const lastNear = (p: Point): Point => {
    let [best, far] = [-1, 0.012];
    const [x, y, z] = cellOf(p) as unknown as Point;
    for (let a = -1; a <= 1; a += 1)
      for (let b = -1; b <= 1; b += 1)
        for (let c = -1; c <= 1; c += 1)
          for (const v of cells.get(`${x + a},${y + b},${z + c}`) ?? []) {
            const d = between(p, at(skinMesh.positions, v));
            if (d < far) [best, far] = [v, d];
          }
    if (best < 0) return [0, 0, 0];
    const k = Math.exp(-((far / 0.004) ** 2));
    return rest(best).map((c) => c * k) as unknown as Point;
  };
  /* What a face does goes where the same corner of the skin would have: a lid that came down to the other lies on it still. */
  const shapes = (
    mesh: MeshData,
    moved: ArrayLike<number>,
    k: (v: number) => number,
    isSkin: boolean,
  ): Float32Array | undefined => {
    const { morphTargets } = mesh;
    if (morphTargets === undefined) return undefined;
    const corners = mesh.positions.length / 3;
    const many = morphTargets.length / corners / 3;
    const out = new Float32Array(morphTargets);
    for (let v = 0; v < corners; v += 1)
      for (let t = 0; t < many; t += 1) {
        const o = (v * many + t) * 3;
        const d: Point = [morphTargets[o]!, morphTargets[o + 1]!, morphTargets[o + 2]!];
        if (k(v) === 0 || (d[0] === 0 && d[1] === 0 && d[2] === 0)) continue;
        const to = add(at(mesh.positions, v), d);
        const end = add(whole(to), isSkin ? lastNear(to) : [0, 0, 0]);
        const by = add(end, at(moved, v), -1);
        for (let c = 0; c < 3; c += 1) out[o + c] = d[c]! + (by[c]! - d[c]!) * k(v);
      }
    return out;
  };
  const normals = turnedNormals(skinMesh, positions, root, share);
  const morphs = shapes(skinMesh, positions, (v) => share[v]!, true);
  let colors = skinMesh.colors;
  const off: number[] = [];
  const colours = new Map<number, Point>();
  for (const v of all) {
    if (share[v]! < 0.9) continue;
    const met = onto(at(positions, v), at(normals, v), 0.02);
    if (met === null) continue;
    off.push(met.far);
    if (sculpt.colourAt !== undefined && met.far < 0.006)
      colours.set(v, sculpt.colourAt(met.triangle, met.u, met.v));
  }
  off.sort((a, b) => a - b);
  if (colours.size > 0) colors = coloured(skinMesh.colors, root, share, colours);
  /* Eyes, lids and hair turn about joints of their own, which go along. */
  const inverseBind = new Float32Array(rig.inverseBind);
  const moves = new Map<number, Point>();
  rig.joints.forEach((_, j) => {
    if (!isHead[j] || j === headJoint) return;
    const m = inverseBind.subarray(j * 16, j * 16 + 16);
    const place = placeOfJoint(m);
    const by = add(whole(place), place, -1);
    moves.set(j, by);
    for (let r = 0; r < 3; r += 1)
      m[12 + r]! -= m[r]! * by[0] + m[4 + r]! * by[1] + m[8 + r]! * by[2];
  });
  const eyes = new Set(
    rig.joints.flatMap(({ name }, j) =>
      isHead[j] && /eye/i.test(name) && !/lid|brow/i.test(name) ? [j] : [],
    ),
  );
  const along = (mesh: MeshData, isHair: boolean): MeshData => {
    const corners = mesh.positions.length / 3;
    const moved = new Float32Array(mesh.positions);
    const k = (v: number): number => smooth(shareOf(mesh, v) * 1.05);
    for (let v = 0; v < corners; v += 1) {
      if (k(v) === 0) continue;
      const p = at(mesh.positions, v);
      const eye = [0, 1, 2, 3]
        .map((q) => mesh.joints![v * 4 + q]!)
        .find((j, q) => eyes.has(j) && mesh.weights![v * 4 + q]! > 0.5);
      /* A ball that is bent is an egg, and turns like one. */
      const to =
        eye === undefined
          ? add(whole(p), isHair ? lastNear(p) : [0, 0, 0])
          : add(p, moves.get(eye)!);
      moved.set(add(p, add(to, p, -1), k(v)), v * 3);
    }
    const morphTargets = shapes(mesh, moved, k, isHair);
    return { ...mesh, positions: moved, ...(morphTargets === undefined ? {} : { morphTargets }) };
  };
  return {
    skin: {
      ...skinMesh,
      positions,
      normals,
      colors,
      ...(morphs === undefined ? {} : { morphTargets: morphs }),
    },
    along,
    rig: { ...rig, inverseBind },
    points: found,
    off: [off[off.length >> 1] ?? 0, off[Math.floor(off.length * 0.95)] ?? 0],
    size,
  };
}

function placeOfJoint(m: ArrayLike<number>): Point {
  /* Its turn is one, so what undoes it is itself on its side. */
  const l = Math.hypot(m[0]!, m[1]!, m[2]!) ** 2 || 1;
  return [0, 1, 2].map(
    (c) => -(m[c * 4]! * m[12]! + m[c * 4 + 1]! * m[13]! + m[c * 4 + 2]! * m[14]!) / l,
  ) as unknown as Point;
}

/** Which way each corner faces after it was moved, told by the triangles round it, and by what it was where nothing moved. */
function turnedNormals(
  { normals, indices }: MeshData,
  positions: ArrayLike<number>,
  root: Int32Array,
  share: Float32Array,
): Float32Array {
  const sum = new Float32Array(normals.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [root[indices[i]!]!, root[indices[i + 1]!]!, root[indices[i + 2]!]!];
    const e = add(at(positions, b), at(positions, a), -1);
    const g = add(at(positions, c), at(positions, a), -1);
    const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) sum[v * 3 + k]! += n[k]!;
  }
  const out = new Float32Array(normals);
  for (let v = 0; v < normals.length / 3; v += 1) {
    const n = at(sum, root[v]!);
    const l = Math.hypot(...n);
    if (share[v] === 0 || l === 0) continue;
    const mixed = [0, 1, 2].map(
      (k) => normals[v * 3 + k]! * (1 - share[v]!) + (n[k]! / l) * share[v]!,
    );
    const m = Math.hypot(...mixed) || 1;
    out.set(
      mixed.map((x) => x / m),
      v * 3,
    );
  }
  return out;
}

/** The sculpt's colours on the head, and the rest of the skin toned as they are, so that a neck is not somebody else's. */
function coloured(
  colors: Float32Array,
  root: Int32Array,
  share: Float32Array,
  own: ReadonlyMap<number, Point>,
): Float32Array {
  const middle = (values: number[]): number =>
    values.sort((a, b) => a - b)[values.length >> 1] ?? 1;
  const keys = [...own.keys()];
  const tone = [0, 1, 2].map(
    (c) =>
      middle(keys.map((v) => own.get(v)![c]!)) / (middle(keys.map((v) => colors[v * 3 + c]!)) || 1),
  );
  const out = new Float32Array(colors);
  for (let v = 0; v < colors.length / 3; v += 1) {
    const mine = own.get(root[v]!);
    for (let c = 0; c < 3; c += 1) {
      const toned = Math.min(1, colors[v * 3 + c]! * tone[c]!);
      out[v * 3 + c] = mine === undefined ? toned : toned + (mine[c]! - toned) * share[v]!;
    }
  }
  return out;
}
