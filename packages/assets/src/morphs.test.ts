/** A mesh's targets go where the mesh goes: through the import, a weld, a turn, a node's own space, and out to a file and back. */
import { describe, expect, it } from 'vitest';
import { readDrft, writeDrft } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { gltfToMeshes, readGlb } from './gltf.ts';
import type { GltfDocument } from './gltf.ts';
import { drftToGlb } from './gltfExport.ts';
import { localiseNodes } from './localise.ts';
import { orientMeshes } from './orient.ts';
import { weldMesh } from './weld.ts';

/** A square looking up whose target lifts the side at x = 1 by one, as a glTF of corners. */
const POINTS = [0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0];
const LIFTS = POINTS.map((_, i) => (i % 3 === 1 ? (POINTS[i - 1] as number) : 0));
const H = Math.SQRT1_2;
function document(
  node: Record<string, unknown> = {},
  more: Record<string, unknown> = {},
  normals = false,
) {
  const lanes = [
    POINTS,
    POINTS.map((_, i) => (i % 3 === 1 ? 1 : 0)),
    LIFTS,
    ...(normals ? [POINTS.map((_, i) => (i % 3 === 0 ? 0.25 : 0))] : []),
  ];
  const bytes = new Uint8Array(new Float32Array(lanes.flat()).buffer);
  return {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, ...node }],
    meshes: [
      {
        name: 'face',
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1 },
            targets: [{ POSITION: 2, ...(normals ? { NORMAL: 3 } : {}) }],
          },
        ],
        extras: { targetNames: ['lift'], ...more },
      },
    ],
    bytes,
    buffers: [{ byteLength: bytes.length }],
    bufferViews: lanes.map((_, i) => ({ buffer: 0, byteOffset: i * 72, byteLength: 72 })),
    accessors: lanes.map((_, i) => ({
      bufferView: i,
      componentType: 5126,
      count: 6,
      type: 'VEC3',
    })),
  };
}
const read = ({ bytes, ...doc }: ReturnType<typeof document>) => {
  const { meshes, warnings } = gltfToMeshes(doc as unknown as GltfDocument, [bytes]);
  return { mesh: meshes[0] as MeshData, warnings };
};
const at = (all: ArrayLike<number> | null | undefined, i: number): number[] =>
  [0, 1, 2].map((c) => all?.[i * 3 + c] as number);
const near = (got: readonly number[], wanted: readonly number[]): void =>
  wanted.forEach((each, c) => expect(got[c]).toBeCloseTo(each, 5));

describe('the targets of a glTF', () => {
  it('TURN THE SKIN THEY MOVE, which is worked out where the file does not say it and read where it does', () => {
    const { mesh } = read(document());
    for (const v of [0, 1, 2, 5]) near(at(mesh.morphNormals, v), [-H, H - 1, 0]);
    near(at(read(document({}, {}, true)).mesh.morphNormals, 0), [0.25, 0, 0]);
  });

  it('GO THE WAY THE NODE HAS THEM GO, turned and scaled as the mesh is', () => {
    /* A quarter turn about z has up go to -x, and twice the size twice as far. */
    const { mesh } = read(document({ rotation: [0, 0, H, H], scale: [2, 2, 2] }));
    near(at(mesh.morphTargets, 2), [-2, 0, 0]);
    near(at(mesh.normals, 0), [-1, 0, 0]);
    near(at(mesh.morphNormals, 0), [1 - H, -H, 0]);
  });

  it('go round what the file says they do, the middle of it where the node has it', () => {
    const { mesh, warnings } = read(
      document({ translation: [5, 0, 0] }, { morphArcs: { lift: [0, 0, 0], wink: [0, 0, 0] } }),
    );
    expect([mesh.morphTargetCount, mesh.morphArcs, mesh.morphNames]).toEqual([2, [0], ['lift']]);
    /* From (1, 0, 0) to (1, 1, 0) about nought: as far as half way between 1 and the root of two. */
    const [x, y] = [1, 0.5];
    const out = (1 + Math.SQRT2) / 2 / Math.hypot(x, y) - 1;
    near(at(mesh.morphTargets, 5 * 2 + 1), [x * out, y * out, 0]);
    expect(warnings.join()).toMatch(/"wink" goes round something, and it has no target/);
  });

  it('are kept through a weld, a turn, and a node’s own space, names and all', () => {
    const { mesh } = read(document({}, { morphArcs: { lift: [0, 0, 0] } }));
    const welded = weldMesh(mesh);
    expect(welded.positions.length / 3).toBe(4);
    expect([welded.morphNames, welded.morphArcs, welded.morphTargetCount]).toEqual([
      ['lift'],
      [0],
      2,
    ]);
    near(at(welded.morphNormals, 0), [-H, H - 1, 0]);
    /* `+z` up: what went along y goes along -z. */
    const [turned] = orientMeshes([welded], '+z');
    const up = orientMeshes([{ ...welded, positions: welded.morphTargets as Float32Array }], '+z');
    expect(Array.from(turned?.morphTargets ?? [])).toEqual(Array.from(up[0]?.positions ?? []));
    const node = {
      parent: -1,
      translation: [3, 0, 0] as [number, number, number],
      rotation: [0, 0, H, H] as [number, number, number, number],
      scale: [2, 2, 2] as [number, number, number],
      mesh: 0,
      name: 'head',
    };
    const [placed] = localiseNodes([welded], [node]).parts;
    /* Back out of a quarter turn and twice the size: up is along x, and half as far. */
    const lifted = welded.positions.findIndex((x, i) => i % 3 === 0 && x === 1) / 3;
    near(at(placed?.morphTargets, lifted * 2), [0.5, 0, 0]);
  });

  it('come back from an export as they went, a way round still one and no target of its own', () => {
    const { mesh } = read(document({}, { morphArcs: { lift: [0, 0, 0] } }));
    const kept = readDrft(writeDrft({ meshes: [mesh] }));
    const { glb } = drftToGlb(kept);
    const { json, binary } = readGlb(glb.slice().buffer as ArrayBuffer);
    const [again] = gltfToMeshes(json, [binary as Uint8Array]).meshes;
    expect([again?.morphArcs, again?.morphNames, again?.morphTargetCount]).toEqual([
      [0],
      ['lift'],
      2,
    ]);
    expect(Array.from(again?.morphNormals ?? [])).toEqual(
      Array.from(kept.meshes[0]?.morphNormals ?? []),
    );
    expect(Array.from(again?.morphTargets ?? [])).toEqual(Array.from(mesh.morphTargets ?? []));
  });
});
