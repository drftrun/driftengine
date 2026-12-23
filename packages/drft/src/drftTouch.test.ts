import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import type { AnimationClip, BodySolid, ClipRest, DrftSkin } from './animationData.ts';
import { readDrft } from './drftRead.ts';
import { DrftStream } from './drftStream.ts';
import { buildRests, buildSolid, readRests, readSolid } from './drftTouch.ts';
import { writeDrft } from './drftWrite.ts';
import type { MeshData } from './meshData.ts';

const MESH: MeshData = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(1),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
};
const CELLS = 2 * 512;
/** Two cubes of the six there is room for, with distances that go up and down as far as they may. */
const SOLID: BodySolid = {
  cell: 0.0078125,
  low: [-0.5, 0, -0.25],
  cubes: [3, 2, 1],
  at: new Int32Array([-1, 0, -1, -1, 1, -1]),
  far: new Int16Array(CELLS).map((_, i) =>
    i % 7 === 0 ? 32767 : i % 5 === 0 ? -32767 : Math.round(900 * Math.sin(i / 9)),
  ),
  part: new Uint8Array(CELLS).map((_, i) => (i % 7 === 0 ? 255 : i % 2)),
  joints: [1, 3],
  skin: new Float32Array([0, 1, 0.5, 0, 0, 1, 0.25, 1, 0.5, 0, 1, 0]),
  skinPart: new Uint8Array([0, 1]),
};
const RESTS: readonly ClipRest[] = [
  { joint: 3, on: [0, 1, 2], from: 0.5, to: 2.25, fingers: [-0.5, 0.75, -0.25] },
  { joint: 2, on: [1], from: 0, to: 1 },
];
const skin = (more: Partial<DrftSkin> = {}): DrftSkin => ({
  joints: ['hip', 'knee', 'elbow', 'hand'].map((name, i) => ({ name, parent: i - 1 })),
  inverseBind: new Float32Array(64).map((_, i) => (i % 16 === i % 5 ? 1 : 0)),
  ...more,
});
const clip = (name: string, more: Partial<AnimationClip> = {}): AnimationClip => ({
  name,
  durationSec: 1,
  tracks: [
    {
      joint: 1,
      path: 'rotation',
      times: new Float32Array([0, 1]),
      values: new Float32Array([0, 0, 0, 1, 0, 1, 0, 0]),
    },
  ],
  ...more,
});

describe('what of a body is solid and what rests on it, in a file', () => {
  it('COMES BACK AS IT WENT IN, to the skin and the clip it is of, read whole and as it streams', () => {
    const skins = [skin(), skin({ solid: SOLID })];
    const clips = [clip('idle'), clip('stand', { rests: RESTS })];
    const bytes = writeDrft({ meshes: [MESH], skins, clips });
    const read = readDrft(bytes);
    expect(read.skins.map(({ solid }) => solid)).toEqual([undefined, SOLID]);
    expect(read.clips.map(({ rests }) => rests)).toEqual([undefined, RESTS]);
    expect(
      'solid' in (read.skins[0] as DrftSkin) || 'rests' in (read.clips[0] as AnimationClip),
    ).toBe(false);
    const heard: (DrftSkin | AnimationClip)[] = [];
    const stream = new DrftStream({
      onSkin: (one) => heard.push(one),
      onClip: (one) => heard.push(one),
    });
    const all = new Uint8Array(bytes);
    for (let i = 0; i < all.length; i += 997) stream.push(all.subarray(i, i + 997));
    stream.end();
    expect(heard).toEqual([...read.skins, ...read.clips]);
  });

  it('writes nothing where nothing is said, and an older reader has only its version to read', () => {
    const [plain, empty] = [clip('a'), clip('a', { rests: [] })].map((one) =>
      Buffer.from(writeDrft({ meshes: [MESH], skins: [skin()], clips: [one] })).toString('latin1'),
    );
    expect(empty).toBe(plain);
    expect(plain).not.toMatch(/SOLD|RSTS/);
  });

  it('PACKS SMALL, since what is written is how much each distance is from the last', () => {
    const smooth = {
      ...SOLID,
      far: new Int16Array(CELLS).map((_, i) => (i % 8) * 800 - 3000 + (i >> 3)),
    };
    const told = gzipSync(buildSolid(skin({ solid: smooth }), 0) as Uint8Array).length;
    expect(told).toBeLessThan(gzipSync(new Uint8Array(smooth.far.buffer)).length);
  });

  it('refuses what is not whole, and a joint there is not', () => {
    const bytes = buildSolid(skin({ solid: SOLID }), 0) as Uint8Array;
    expect(() => readSolid(bytes.buffer as ArrayBuffer, 0, bytes.length - 900)).toThrow(
      /more of a body than it holds/,
    );
    expect(() => readSolid(bytes.buffer as ArrayBuffer, 0, 12)).toThrow(/too short/);
    expect(() => buildSolid(skin({ solid: { ...SOLID, joints: [1, 9] } }), 0)).toThrow(/joint 9/);
    expect(() => buildSolid(skin({ solid: { ...SOLID, part: new Uint8Array(3) } }), 0)).toThrow(
      /one size/,
    );
    const wild = { ...SOLID, at: new Int32Array([-1, 0, -1, -1, 7, -1]) };
    const bad = buildSolid(skin({ solid: wild }), 0) as Uint8Array;
    expect(() => readSolid(bad.buffer as ArrayBuffer, 0, bad.length)).toThrow(
      /cube it does not hold/,
    );
    const rests = buildRests(clip('a', { rests: RESTS }), 0) as Uint8Array;
    expect(() => readRests(rests.buffer as ArrayBuffer, 0, rests.length - 8)).toThrow(
      /1 of 2 are whole/,
    );
    expect(() =>
      buildRests(clip('a', { rests: [{ joint: 3, on: [], from: 0, to: 1 }] }), 0),
    ).toThrow(/rests on nothing/);
  });
});
