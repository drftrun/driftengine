import type { MeshData } from '@driftengine/drft';
import { validateMeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { cutSkin } from './cutSkin.ts';

/** 0 a shoulder at x 0, 1 an elbow at 1, 2 a wrist at 2; 3 is another arm's, and is not of this one. */
const PARENTS = [-1, 0, 1, 0];
const ELBOW = 1;
/** How much the forearm holds of an arm at an x: none of it until 0.8, all from 1.2, and half of it at the elbow. */
const held = (x: number): number => Math.min(1, Math.max(0, (x - 0.8) / 0.4));

/**
 * A square arm from x 0 to 2, 0.2 across, closed at both ends, in rings at `at`. Its texture goes round it, so one of its edges is there
 * twice, as a cylinder's seam is.
 */
function arm(at: readonly number[] = [0, 0.5, 0.9, 1.15, 1.5, 2]): MeshData {
  const corners = [
    [0.1, 0.1],
    [-0.1, 0.1],
    [-0.1, -0.1],
    [0.1, -0.1],
    [0.1, 0.1],
  ] as const;
  const out = {
    positions: [] as number[],
    normals: [] as number[],
    colors: [] as number[],
    emissive: [] as number[],
    uvs: [] as number[],
    joints: [] as number[],
    weights: [] as number[],
    morphTargets: [] as number[],
    indices: [] as number[],
  };
  const put = (x: number, y: number, z: number, u: number): number => {
    const w = held(x);
    out.positions.push(x, y, z);
    out.normals.push(0, y * Math.SQRT1_2 * 10, z * Math.SQRT1_2 * 10);
    out.colors.push(x / 2, 0.5, 0.25);
    out.emissive.push(0);
    out.uvs.push(u, x);
    out.joints.push(0, 1, 0, 0);
    out.weights.push(1 - w, w, 0, 0);
    out.morphTargets.push(x, 0, 0, 0, 2 * x, 0);
    return out.positions.length / 3 - 1;
  };
  const rings = at.map((x) => corners.map(([y, z], i) => put(x, y, z, i / 4)));
  rings.slice(1).forEach((ring, r) => {
    const before = rings[r] as number[];
    for (let i = 0; i < 4; i += 1) {
      const [a, b, c, d] = [before[i], before[i + 1], ring[i + 1], ring[i]] as [
        number,
        number,
        number,
        number,
      ];
      out.indices.push(a, b, c, a, c, d);
    }
  });
  const [first, last] = [rings[0] as number[], rings[rings.length - 1] as number[]];
  out.indices.push(first[0]!, first[2]!, first[1]!, first[0]!, first[3]!, first[2]!);
  out.indices.push(last[0]!, last[1]!, last[2]!, last[0]!, last[2]!, last[3]!);
  return {
    positions: new Float32Array(out.positions),
    normals: new Float32Array(out.normals),
    colors: new Float32Array(out.colors),
    emissive: new Float32Array(out.emissive),
    uvs: new Float32Array(out.uvs),
    joints: new Float32Array(out.joints),
    weights: new Float32Array(out.weights),
    morphTargets: new Float32Array(out.morphTargets),
    morphTargetCount: 2,
    indices: new Uint32Array(out.indices),
  };
}

/** Which side of the elbow a vertex is held by: throws where it is held by both. */
function sideOf(mesh: MeshData, v: number): 'off' | 'left' {
  const sides = new Set<'off' | 'left'>();
  let sum = 0;
  for (let i = 0; i < 4; i += 1) {
    const w = mesh.weights?.[v * 4 + i] ?? 0;
    sum += w;
    if (w > 0) sides.add([1, 2].includes(mesh.joints?.[v * 4 + i] ?? 0) ? 'off' : 'left');
  }
  expect(sum).toBeCloseTo(1, 5);
  expect([...sides]).toHaveLength(1);
  return [...sides][0] as 'off' | 'left';
}
type Triangle = [number[], number[], number[]];
function trianglesOf(meshes: readonly (MeshData | null)[], side: 'off' | 'left'): Triangle[] {
  const out: Triangle[] = [];
  for (const mesh of meshes) {
    if (mesh === null) continue;
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const vs = [0, 1, 2].map((k) => mesh.indices[i + k] as number);
      const sides = new Set(vs.map((v) => sideOf(mesh, v)));
      expect([...sides]).toHaveLength(1);
      if (sides.has(side))
        out.push(vs.map((v) => [...mesh.positions.subarray(v * 3, v * 3 + 3)]) as Triangle);
    }
  }
  return out;
}
/** Six times the volume a closed surface holds is the sum of these, and it is negative where it is inside out. */
const volume = (triangles: readonly Triangle[]): number =>
  triangles.reduce(
    (sum, [a, b, c]) =>
      sum +
      (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
        a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
        a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) /
        6,
    0,
  );
/** Every edge that is gone along once and not come back along: none, where a surface is closed. */
function open(triangles: readonly Triangle[]): string[] {
  const edges = new Map<string, number>();
  const key = (p: number[]): string => p.map((x) => x.toFixed(5)).join();
  for (const t of triangles)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [key(t[k] as number[]), key(t[(k + 1) % 3] as number[])];
      const [name, way] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
      edges.set(name, (edges.get(name) ?? 0) + way);
    }
  return [...edges].filter(([, n]) => n !== 0).map(([name]) => name);
}

describe('a skin cut where a joint came off', () => {
  it('IS TWO CLOSED PIECES, EACH HELD BY ITS OWN SIDE ALONE, and together what it was', () => {
    const whole = arm();
    const { mesh, caps } = cutSkin(whole, PARENTS, ELBOW);
    validateMeshData(mesh);
    validateMeshData(caps as MeshData);
    const [off, left] = [trianglesOf([mesh, caps], 'off'), trianglesOf([mesh, caps], 'left')];
    expect(open(off)).toEqual([]);
    expect(open(left)).toEqual([]);
    /* 0.2 by 0.2, and a metre each: it is cut at the elbow, where half of it is held by either. */
    expect(volume(off)).toBeCloseTo(0.04, 6);
    expect(volume(left)).toBeCloseTo(0.04, 6);
    expect(Math.min(...off.flat().map(([x]) => x as number))).toBeCloseTo(1, 5);
    expect(Math.max(...left.flat().map(([x]) => x as number))).toBeCloseTo(1, 5);
  });

  it('and every thing its surface wears goes on to the cut: texture, colour and the shapes it morphs to', () => {
    const { mesh } = cutSkin(arm(), PARENTS, ELBOW);
    let seen = 0;
    for (let v = 0; v < mesh.positions.length / 3; v += 1) {
      const x = mesh.positions[v * 3] as number;
      if (Math.abs(x - 1) > 1e-5) continue;
      seen += 1;
      expect(mesh.uvs?.[v * 2 + 1]).toBeCloseTo(1, 5);
      expect(mesh.colors[v * 3]).toBeCloseTo(0.5, 5);
      expect(mesh.morphTargets?.[v * 6]).toBeCloseTo(1, 5);
      expect(mesh.morphTargets?.[v * 6 + 4]).toBeCloseTo(2, 5);
      const n = mesh.normals.subarray(v * 3, v * 3 + 3);
      expect(Math.hypot(...n)).toBeCloseTo(1, 5);
    }
    expect(seen).toBeGreaterThan(9);
  });

  it('is closed by a face that looks out of the cut, with a texture as large as it is', () => {
    const caps = cutSkin(arm(), PARENTS, ELBOW).caps as MeshData;
    for (let v = 0; v < caps.positions.length / 3; v += 1)
      expect(caps.normals[v * 3]).toBeCloseTo(sideOf(caps, v) === 'left' ? 1 : -1, 5);
    const [u, w] = [0, 1].map((k) => [...(caps.uvs as Float32Array)].filter((_, i) => i % 2 === k));
    expect(Math.max(...(u as number[])) - Math.min(...(u as number[]))).toBeCloseTo(0.2, 5);
    expect(Math.max(...(w as number[])) - Math.min(...(w as number[]))).toBeCloseTo(0.2, 5);
  });

  it('is what it was, the same mesh, where the two sides have nothing between them', () => {
    const plate = arm();
    const n = plate.positions.length / 3;
    /* Armour: every triangle of it is one joint's. */
    for (let v = 0; v < n; v += 1) (plate.weights as Float32Array).set([1, 0, 0, 0], v * 4);
    expect(cutSkin(plate, PARENTS, ELBOW)).toEqual({ mesh: plate, caps: null });
    expect(cutSkin(plate, PARENTS, ELBOW).mesh).toBe(plate);
  });

  it('CUT TWICE, IS THREE, and the piece in the middle is closed at both its ends', () => {
    const whole = arm([0, 0.5, 0.9, 1.15, 1.5, 1.9, 2]);
    const n = whole.positions.length / 3;
    for (let v = 0; v < n; v += 1) {
      if ((whole.positions[v * 3] as number) < 1.6) continue;
      (whole.joints as Float32Array).set([2, 1, 0, 0], v * 4);
      const w = (whole.positions[v * 3] as number) > 1.95 ? 1 : 0.6;
      (whole.weights as Float32Array).set([w, 1 - w, 0, 0], v * 4);
    }
    const once = cutSkin(whole, PARENTS, ELBOW);
    const twice = cutSkin(once.mesh, PARENTS, 2);
    const all = [twice.mesh, once.caps, twice.caps];
    const pieces = new Map<number, Triangle[]>();
    for (const mesh of all as MeshData[])
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const vs = [0, 1, 2].map((k) => mesh.indices[i + k] as number);
        const joint = (v: number): number => {
          const w = [...(mesh.weights as Float32Array).subarray(v * 4, v * 4 + 4)];
          return mesh.joints?.[v * 4 + w.indexOf(Math.max(...w))] as number;
        };
        expect(new Set(vs.map(joint)).size).toBe(1);
        const piece = pieces.get(joint(vs[0] as number)) ?? [];
        piece.push(vs.map((v) => [...mesh.positions.subarray(v * 3, v * 3 + 3)]) as Triangle);
        pieces.set(joint(vs[0] as number), piece);
      }
    expect([...pieces.keys()].sort()).toEqual([0, 1, 2]);
    for (const piece of pieces.values()) expect(open(piece)).toEqual([]);
    expect([...pieces.values()].reduce((sum, piece) => sum + volume(piece), 0)).toBeCloseTo(
      0.08,
      6,
    );
  });

  it('refuses a mesh nothing holds and a joint there is not', () => {
    const { joints: _j, weights: _w, ...bare } = arm();
    expect(() => cutSkin(bare, PARENTS, ELBOW)).toThrow(/no skin/);
    expect(() => cutSkin(arm(), PARENTS, 9)).toThrow(/joint 9/);
    expect(() => cutSkin(arm(), PARENTS, 0)).toThrow(/hangs from nothing/);
  });
});
