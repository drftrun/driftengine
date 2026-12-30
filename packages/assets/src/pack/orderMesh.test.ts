import { expect, test } from 'vitest';
import type { MeshData } from '@driftengine/drft';

import { bakeModel } from '../bake/model.ts';
import { shadedPerTriangle } from './order.ts';
import { orderMesh } from './orderMesh.ts';

/** A sheet whose triangles were written in no order, with a number of each vertex's own in every array. */
function sheet(): MeshData {
  const side = 40;
  const count = side * side;
  const own = (width: number): Float32Array =>
    Float32Array.from({ length: count * width }, (_, i) => Math.trunc(i / width) + (i % width) / 8);
  const faces: number[][] = [];
  for (let v = 0; v < count - side; v += 1) {
    if (v % side < side - 1) faces.push([v, v + side, v + 1], [v + 1, v + side, v + side + 1]);
  }
  const mixed = faces.map((_, t) => faces[(t * 1009) % faces.length] as number[]);
  return {
    positions: Float32Array.from({ length: count * 3 }, (_, i) =>
      i % 3 === 0 ? Math.trunc(i / 3) % side : i % 3 === 1 ? Math.trunc(i / 3 / side) : 0,
    ),
    normals: Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 2 ? 1 : 0)),
    colors: own(3),
    emissive: own(1),
    uvs: own(2),
    joints: own(4),
    weights: own(4),
    morphTargets: own(6),
    morphTargetCount: 2,
    indices: Uint32Array.from(mixed.flat()),
  };
}

/** Every triangle by what its corners carry, from its lowest, in an order of their own. */
function carried(mesh: MeshData): string[] {
  const corner = (v: number): string =>
    [mesh.positions, mesh.colors, mesh.uvs, mesh.joints, mesh.weights, mesh.morphTargets]
      .map((values) => {
        const width = (values?.length ?? 0) / (mesh.positions.length / 3);
        return values?.slice(v * width, (v + 1) * width).join();
      })
      .join('/');
  const all: string[] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const three = [0, 1, 2].map((k) => corner(mesh.indices[i + k] as number));
    const low = three.indexOf([...three].sort()[0] as string);
    all.push([0, 1, 2].map((k) => three[(low + k) % 3]).join(' '));
  }
  return all.sort();
}

test('A MESH IN ANOTHER ORDER IS THE SAME MESH, everything a vertex has going where it goes', () => {
  const mesh = sheet();
  const ordered = orderMesh(mesh);
  expect(carried(ordered)).toEqual(carried(mesh));
  const shaded = (one: MeshData): number =>
    shadedPerTriangle(one.indices, one.positions.length / 3);
  expect(shaded(mesh)).toBeGreaterThan(2);
  expect(shaded(ordered)).toBeLessThan(0.85);
});

test('A BAKE PUTS ITS MESHES IN ORDER WHERE IT IS ASKED TO PACK, and leaves a blended one alone', async () => {
  const bake = async (pack: boolean, blend: boolean): Promise<Uint32Array> => {
    const material = { name: 'one', color: [1, 1, 1], blend };
    const read = { meshes: [sheet()], warnings: [], notes: [], materials: [material] };
    const source = await bakeModel(read as never, { name: 'sheet', lodCells: null, pack });
    expect(source.pack !== undefined).toBe(pack);
    expect(source.precision !== undefined, 'packed as finely as nobody sees').toBe(pack);
    return (source.meshes[0] as MeshData).indices;
  };
  const plain = await bake(false, false);
  expect(await bake(true, true)).toEqual(plain);
  expect(shadedPerTriangle(await bake(true, false), 1600)).toBeLessThan(0.85);
});
