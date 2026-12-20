/**
 * Packed chunks: what is read out of a packed file is what is read out of the same file plain, to the bit, by
 * both readers; and one cut short or made up is refused.
 */
import { expect, test } from 'vitest';

import type { AnimationClip } from './animationData.ts';
import { CHUNK_MSHP, CHUNK_MSHQ, DrftError, fourCCName } from './drftFormat.ts';
import type { DrftChunk } from './drftFormat.ts';
import { packChunk, unpackChunk } from './drftPacked.ts';
import { decodeQuantisedMesh, encodeQuantisedMesh } from './drftQuantised.ts';
import { readDrft } from './drftRead.ts';
import { DrftStream } from './drftStream.ts';
import { writeDrft } from './drftWrite.ts';
import type { DrftSource } from './drftWrite.ts';
import type { MeshData } from './meshData.ts';

/** A rolled sheet with every attribute a mesh can have, an odd number of vertices, and two shapes. */
function sheet(side: number): MeshData {
  const count = side * side;
  const each = (width: number, of: (v: number, k: number) => number): Float32Array =>
    Float32Array.from({ length: count * width }, (_, i) => of(Math.trunc(i / width), i % width));
  const turn = (v: number): number => (v % side) / 5;
  const indices: number[] = [];
  for (let v = 0; v < count - side; v += 1) {
    if (v % side === side - 1) continue;
    indices.push(v, v + side, v + 1, v + 1, v + side, v + side + 1);
  }
  return {
    positions: each(
      3,
      (v, k) => [Math.cos(turn(v)), Math.trunc(v / side) / 9, Math.sin(turn(v))][k] as number,
    ),
    normals: each(3, (v, k) => [Math.cos(turn(v)), 0, Math.sin(turn(v))][k] as number),
    colors: each(3, (v, k) => ((v * 7 + k) % 11) / 11),
    emissive: each(1, () => 0),
    specular: each(1, (v) => (v % 3) / 3),
    uvs: each(2, (v, k) => (k === 0 ? (v % side) / side : Math.trunc(v / side) / side)),
    tangents: each(
      4,
      (v, k) => [-Math.sin(turn(v)), 0, Math.cos(turn(v)), v % 2 ? 1 : -1][k] as number,
    ),
    joints: each(4, (v, k) => (Math.trunc(v / 40) + k) % 30),
    weights: each(4, (v, k) => [0.5, 0.25, 0.25, 0][(v + k) % 4] as number),
    morphTargets: Float32Array.from({ length: count * 6 }, (_, i) => (i % 900 < 60 ? i / 1e4 : 0)),
    morphTargetCount: 2,
    morphNames: ['up', 'down'],
    indices: Uint32Array.from(indices),
  };
}

const CLIP: AnimationClip = {
  name: 'sway',
  durationSec: 2,
  tracks: (['translation', 'rotation'] as const).map((path, joint) => ({
    joint,
    path,
    times: Float32Array.from({ length: 121 }, (_, i) => i / 60),
    values: Float32Array.from({ length: 121 * (path === 'rotation' ? 4 : 3) }, (_, i) =>
      Math.sin(i / 70),
    ),
  })),
};
const SHORT: AnimationClip = {
  name: 'still',
  durationSec: 0,
  tracks: [
    { joint: 0, path: 'translation', times: Float32Array.of(0), values: Float32Array.of(1, 2, 3) },
  ],
};
const SOURCE: DrftSource = {
  head: { name: 'packed' },
  meshes: [sheet(33), sheet(6)],
  clips: [CLIP, SHORT, { ...CLIP, name: 'again' }],
};

/** Every triangle from its lowest corner, which is all that packing may change of a mesh. */
const turned = (mesh: MeshData): MeshData => {
  const indices = mesh.indices.slice();
  for (let i = 0; i < indices.length; i += 3) {
    const three = [...indices.slice(i, i + 3)];
    const low = three.indexOf(Math.min(...three));
    indices.set(
      [0, 1, 2].map((k) => three[(low + k) % 3] as number),
      i,
    );
  }
  return { ...mesh, indices };
};
const codesOf = (file: ArrayBuffer): string[] => {
  const view = new DataView(file);
  return Array.from({ length: view.getUint32(12, true) }, (_, i) =>
    fourCCName(view.getUint32(32 + i * 16, true)),
  );
};

test('A PACKED FILE IS READ AS THE PLAIN ONE IS, to the bit, by both readers, in half its bytes or less', () => {
  const plain = writeDrft({ ...SOURCE, quantise: true });
  const packed = writeDrft({ ...SOURCE, pack: packChunk });
  expect(packed.byteLength).toBeLessThan(plain.byteLength / 2);
  expect(new Set(codesOf(packed))).toEqual(
    new Set(['HEAD', 'MRPP', 'MNAM', 'MSHP', 'ANMP', 'ANIM']),
  );
  const [was, is] = [readDrft(plain), readDrft(packed)];
  expect(is.meshes.map(turned)).toEqual(was.meshes.map(turned));
  expect(is.clips).toEqual(was.clips);

  const meshes: MeshData[] = [];
  const clips: string[] = [];
  const shapes: number[] = [];
  let parts = 0;
  const stream = new DrftStream({
    onManifest: (manifest) => (parts = manifest.meshCount),
    onMesh: (mesh, ordinal) => (meshes[ordinal] = mesh),
    onClip: (clip, at) => (clips[at] = clip.name),
    onMorph: ({ mesh, deltas }) => (shapes[mesh] = deltas.length),
  });
  const bytes = new Uint8Array(packed);
  for (let at = 0; at < bytes.length; at += 1000) stream.push(bytes.subarray(at, at + 1000));
  stream.end();
  expect(parts).toBe(2);
  /* A clip too short to be worth packing is carried plain, and is still the second. */
  expect(clips).toEqual(['sway', 'still', 'again']);
  expect(shapes).toEqual([33 * 33 * 6, 36 * 6]);
  meshes.forEach((mesh, m) => {
    const {
      morphTargets: _m,
      morphTargetCount: _c,
      morphNames: _n,
      ...own
    } = was.meshes[m] as MeshData;
    expect(turned(mesh)).toEqual(turned(own));
  });
});

test('A CHUNK CUT SHORT OR MADE UP IS REFUSED BY ITS NAME, and never read past its end', () => {
  const mesh = encodeQuantisedMesh(sheet(20));
  const { code, bytes } = packChunk(CHUNK_MSHQ, mesh);
  expect(code).toBe(CHUNK_MSHP);
  const chunk = (data: Uint8Array): DrftChunk => ({
    code,
    offset: 0,
    byteLength: data.length,
    flags: 1,
    index: 0,
  });
  const back = unpackChunk(bytes.slice().buffer, chunk(bytes));
  expect(back.chunk.code).toBe(CHUNK_MSHQ);
  const plain = decodeQuantisedMesh(mesh.slice().buffer, 0, mesh.length);
  expect(turned(decodeQuantisedMesh(back.buffer, 0, back.chunk.byteLength))).toEqual(turned(plain));

  for (const broken of [
    (data: Uint8Array) => data.slice(0, 4),
    (data: Uint8Array) => data.slice(0, 40),
    (data: Uint8Array) => data.slice(0, data.length - 64),
    (data: Uint8Array) => data.map((byte, i) => (i === 0 ? byte + 4 : byte)),
    (data: Uint8Array) => data.map((byte, i) => (i === 8 ? 9 : byte)),
    (data: Uint8Array) => data.map((byte, i) => (i === 4 ? 255 : byte)),
  ]) {
    const data = broken(bytes.slice());
    expect(() => unpackChunk(data.slice().buffer, chunk(data))).toThrow(DrftError);
  }
});
