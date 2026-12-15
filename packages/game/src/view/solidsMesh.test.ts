import { describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/core';
import { bladeMesh, growthMesh, shapeMesh, shiningMesh } from './solidsMesh.ts';

/** Every triangle of area faces the way its corners' normals do: a surface wound backwards is a hole in the picture. */
function backwards(mesh: MeshData): number {
  let wrong = 0;
  const { positions: p, normals: n, indices } = mesh;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]].map(
      (one) => (one as number) * 3,
    ) as [number, number, number];
    const at = (o: number, k: number): number => p[o + k] as number;
    const [ux, uy, uz] = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)];
    const [vx, vy, vz] = [at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
    const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
    const area = Math.hypot(...face);
    if (area < 1e-7) continue;
    const lean = [0, 1, 2].reduce(
      (sum, k) =>
        sum +
        (face[k] as number) * ((n[a + k] as number) + (n[b + k] as number) + (n[c + k] as number)),
      0,
    );
    if (lean < 0) wrong += 1;
  }
  return wrong;
}

describe('every shape', () => {
  for (const kind of [
    'box',
    'sphere',
    'cylinder',
    'capsule',
    'cone',
    'ramp',
    'stairs',
    'ring',
    'plane',
  ]) {
    it(`${kind}: fills the size it was given, faces outward and has texture coordinates`, () => {
      const mesh = shapeMesh(kind, [2, 3, 4]);
      expect(backwards(mesh)).toBe(0);
      expect(mesh.uvs?.length).toBe((mesh.positions.length / 3) * 2);
      const most = [0, 0, 0];
      for (let i = 0; i < mesh.positions.length; i += 1)
        most[i % 3] = Math.max(most[i % 3] as number, Math.abs(mesh.positions[i] as number));
      expect(most[0]).toBeCloseTo(1, 1);
      expect(most[2]).toBeCloseTo(2, 1);
      /* A ring is as thick as it can be and stay a ring, and a flat square has no height. */
      if (kind !== 'ring' && kind !== 'plane') expect(most[1]).toBeCloseTo(1.5, 1);
    });
  }
});

it('everything strewn can be built and faces outward', () => {
  for (const mesh of [growthMesh('trees'), growthMesh('pines'), growthMesh('stones')]) {
    expect(mesh.indices.length).toBeGreaterThan(30);
    /* A lump's normals are smoothed over its bumps, so a few of its smallest facets lean the other way. */
    expect(backwards(mesh)).toBeLessThan(mesh.indices.length / 3 / 12);
  }
  expect(bladeMesh(true).indices.length).toBeGreaterThan(10);
  expect(bladeMesh(false).indices.length).toBeGreaterThan(10);
});

it('A SHAPE THAT GLOWS HAS LIGHT IN ITS MESH, AND ONE THAT DOES NOT HAS NONE', () => {
  /* A material only scales what a mesh gives off, so with none in it every glow asked for came out dark. */
  for (const kind of ['box', 'sphere', 'cylinder', 'capsule', 'ring', 'plane']) {
    const lit = shiningMesh(kind, [1, 2, 1]);
    expect(lit.emissive).toHaveLength(lit.positions.length / 3);
    expect(Math.min(...(lit.emissive as Float32Array))).toBe(1);
    expect(Math.max(...(shapeMesh(kind, [1, 2, 1]).emissive as Float32Array))).toBe(0);
  }
});

describe('a round shape', () => {
  /* Its side, where a vertex is off the axis and not on a flat end: the way it faces, against the way out from the axis. */
  const worstSide = (mesh: MeshData, slope: (y: number) => number): number => {
    let worst = 0;
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const [x, y, z] = [
        mesh.positions[i] as number,
        mesh.positions[i + 1] as number,
        mesh.positions[i + 2] as number,
      ];
      const [nx, ny, nz] = [
        mesh.normals[i] as number,
        mesh.normals[i + 1] as number,
        mesh.normals[i + 2] as number,
      ];
      const out = Math.hypot(x, z);
      if (out < 1e-3 || Math.abs(Math.abs(ny) - 1) < 1e-3) continue;
      /* Out from the axis at its own angle, leaning up by the side's slope there. */
      const lean = slope(y);
      const length = Math.hypot(1, lean);
      worst = Math.max(
        worst,
        Math.hypot(nx - x / out / length, ny - lean / length, nz - z / out / length),
      );
    }
    return worst;
  };

  it("IS LIT ROUND, NOT IN STRIPS: every point of a cylinder's side faces straight out from its axis", () => {
    expect(worstSide(shapeMesh('cylinder', [2, 3, 2]), () => 0)).toBeLessThan(1e-4);
  });

  it('A CONE IS LIT ROUND TOO: every point of its side faces out and up by its slope', () => {
    /* Two wide and two high: the side rises two over one, so it faces out one and up a half. */
    expect(worstSide(shapeMesh('cone', [2, 2, 2]), () => 0.5)).toBeLessThan(1e-3);
  });
});
