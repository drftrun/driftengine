/**
 * A head of hair on a model, grown out of a haircut, in place of the one it had. The brows, the lashes and a beard are hairs one by one and stay: what goes is what hangs in ribbons.
 */
import { farFrom } from '@driftengine/animation';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { combed, growCut } from '@driftengine/hair';
import type { Haircut } from '@driftengine/hair';
import { onlyUsed } from '../changes.ts';
import { pointsOf } from './points.ts';

/** A hair by itself has no more corners than this, and is no longer than this, in metres. */
const [FEW, SHORT] = [7, 0.03];

/** What of a mesh of hair is single hairs, or null where there are none. */
export function singleHairs(mesh: MeshData): MeshData | null {
  const root = Int32Array.from({ length: mesh.positions.length / 3 }, (_, v) => v);
  const find = (v: number): number => {
    let at = v;
    while (root[at] !== at) at = root[at] = root[root[at]!]!;
    return at;
  };
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (const k of [1, 2]) root[find(mesh.indices[i + k]!)] = find(mesh.indices[i]!);
  const of = new Map<number, number[]>();
  for (const v of new Set(mesh.indices))
    (of.get(find(v)) ?? of.set(find(v), []).get(find(v))!).push(v);
  const kept = new Set<number>();
  for (const [first, own] of of) {
    if (own.length > FEW) continue;
    const span = Math.hypot(
      ...[0, 1, 2].map(
        (c) =>
          Math.max(...own.map((v) => mesh.positions[v * 3 + c]!)) -
          Math.min(...own.map((v) => mesh.positions[v * 3 + c]!)),
      ),
    );
    if (span < SHORT) kept.add(first);
  }
  const indices = Array.from(mesh.indices).filter((_, i, all) => kept.has(find(all[i - (i % 3)]!)));
  return indices.length === 0 ? null : onlyUsed(mesh, Uint32Array.from(indices));
}

export interface Styled {
  readonly mesh: MeshData;
  readonly locks: number;
}

export function styled(
  skinMesh: MeshData,
  rig: DrftSkin,
  headJoint: number,
  cut: Haircut,
  look: {
    readonly color: readonly [number, number, number];
    readonly tips: number;
    readonly cards: number;
    readonly wide: number;
  },
): Styled {
  const isHead: boolean[] = [];
  rig.joints.forEach(({ parent }, j) =>
    isHead.push(j === headJoint || (parent >= 0 && isHead[parent] === true)),
  );
  const share = (v: number): number => {
    let sum = 0;
    for (let q = 0; q < 4; q += 1)
      if (isHead[skinMesh.joints![v * 4 + q]!]) sum += skinMesh.weights![v * 4 + q]!;
    return sum;
  };
  const indices = Uint32Array.from(
    Array.from(skinMesh.indices).filter((_, i, all) =>
      [0, 1, 2].every((k) => share(all[i - (i % 3) + k]!) > 0.5),
    ),
  );
  const { bridge, underChin } = pointsOf({ positions: skinMesh.positions, indices });
  const locks = growCut(
    {
      positions: skinMesh.positions,
      normals: skinMesh.normals,
      indices,
      bridge,
      underChin,
      off: farFrom(skinMesh, 0.02),
    },
    cut,
  );
  const named = (name: string): number | undefined => {
    const at = rig.joints.findIndex((one) => one.name === name);
    return at < 0 ? undefined : at;
  };
  const [swing, end] = [named('hair'), named('hairEnd')];
  return {
    locks: locks.wide.length / 2,
    mesh: combed(locks, {
      ...look,
      joints: {
        head: headJoint,
        ...(swing === undefined ? {} : { swing }),
        ...(end === undefined ? {} : { end }),
      },
    }),
  };
}

/** Two meshes as one, each with what the other has and it has not as nought. */
export function together(a: MeshData, b: MeshData): MeshData {
  const [n, m] = [a.positions.length / 3, b.positions.length / 3];
  const out: Record<string, unknown> = {};
  const lanes = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const lane of lanes) {
    const [x, y] = [a, b].map((one) => (one as unknown as Record<string, unknown>)[lane]) as [
      unknown,
      unknown,
    ];
    if (lane === 'indices' || !(x instanceof Float32Array || y instanceof Float32Array)) continue;
    const wide = x instanceof Float32Array ? x.length / n : (y as Float32Array).length / m;
    const all = new Float32Array((n + m) * wide);
    if (x instanceof Float32Array) all.set(x);
    if (y instanceof Float32Array) all.set(y, n * wide);
    out[lane] = all;
  }
  const { morphTargetCount } = { ...b, ...a };
  return {
    ...(out as unknown as MeshData),
    indices: Uint32Array.from([...a.indices, ...Array.from(b.indices, (v) => v + n)]),
    ...(morphTargetCount === undefined ? {} : { morphTargetCount }),
  };
}
