import { describe, expect, it } from 'vitest';

import type { DrftSkin, JointFollow, JointLimit } from './animationData.ts';
import { buildLimits, readLimits } from './drftLimits.ts';
import { readDrft } from './drftRead.ts';
import { DrftStream } from './drftStream.ts';
import { writeDrft } from './drftWrite.ts';
import type { MeshData } from './meshData.ts';

const MESH: MeshData = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(1),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
};
const TWISTS = { side: 2, from: [-10, -20, -30, -40], to: [10, 20, 30, 40.5] };
/* Every number here is one an f32 holds, so that what comes back is what went in. */
const LIMITS: readonly JointLimit[] = [
  { joint: 1, kind: 'hinge', axis: [1, 0, 0], from: -5, to: 140, play: 7.5 },
  { joint: 2, kind: 'hinge', axis: [0, 0.5, 0.25], from: 0, to: 90 },
  {
    joint: 0,
    kind: 'ball',
    axis: [0, -1, 0],
    about: [0.5, -0.5, 0.75],
    toward: [0, 0, 1],
    swing: [90, 45, 30, 60],
    twist: [-60, 75],
    twists: TWISTS,
  },
  {
    joint: 3,
    kind: 'ball',
    axis: [0, 1, 0],
    toward: [0, 0, 1],
    swing: [20, 20, 20, 20],
    twist: [-10, 10],
    twists: { ...TWISTS },
  },
];
/** An elbow, which folds. */
const FOLDS: JointLimit = {
  joint: 2,
  kind: 'ball',
  axis: [0, 1, 0],
  toward: [0, 0, 1],
  swing: [155, 5, 20, 20],
  twist: [-90, 90],
  folds: true,
};
const FOLLOWS: readonly JointFollow[] = [
  { joint: 3, of: 2, in: 0, share: 0.25 },
  { joint: 1, of: 2, share: -0.5, turn: 'twist', axis: [0, 1, 0] },
];
const skin = (more: Partial<DrftSkin> = {}): DrftSkin => ({
  joints: ['hip', 'knee', 'elbow', 'pad'].map((name, i) => ({ name, parent: i - 1 })),
  inverseBind: new Float32Array(64).map((_, i) => (i % 16 === i % 5 ? 1 : 0)),
  ...more,
});

describe("what a skeleton's joints may do, in a file", () => {
  it('COMES BACK AS IT WENT IN, to the skin it is of, read whole and as it streams', () => {
    /* The second of two: a reader that went by the chunk's own place would give it to the first. */
    const skins = [skin(), skin({ limits: LIMITS, follows: FOLLOWS })];
    const bytes = writeDrft({ meshes: [MESH], skins });
    const [first, second] = readDrft(bytes).skins as [DrftSkin, DrftSkin];
    expect('limits' in first || 'follows' in first).toBe(false);
    expect(second.limits).toEqual(LIMITS);
    expect(second.follows).toEqual(FOLLOWS);
    const heard: DrftSkin[] = [];
    const stream = new DrftStream({ onSkin: (one) => heard.push(one) });
    /* A few bytes at a time, as they come over a slow line. */
    const all = new Uint8Array(bytes);
    for (let i = 0; i < all.length; i += 97) stream.push(all.subarray(i, i + 97));
    stream.end();
    expect(heard.map(({ limits, follows }) => [limits, follows])).toEqual([
      [undefined, undefined],
      [LIMITS, FOLLOWS],
    ]);
  });

  it('KEEPS THAT AN ELBOW FOLDS, and reads a file whose limits were written before any did', () => {
    const bytes = buildLimits(skin({ limits: [FOLDS] }), 0)!;
    expect(readLimits(bytes.buffer as ArrayBuffer, 0, bytes.length).limits).toEqual([FOLDS]);
    /* The same without the last four of its bytes, which is what 1.30 wrote. */
    const old = new Uint8Array(24 + 72);
    old.set(bytes.subarray(0, 24 + 72));
    new DataView(old.buffer).setUint32(8, 72, true);
    const { folds: _, ...ball } = FOLDS;
    expect(readLimits(old.buffer, 0, old.length).limits).toEqual([ball]);
  });

  it('keeps one grid for two joints that have the same', () => {
    const [one, two] = [LIMITS.slice(2, 3), LIMITS.slice(2)].map(
      (limits) => (buildLimits(skin({ limits }), 0) as Uint8Array).length,
    ) as [number, number];
    expect(two - one).toBe(76);
  });

  it('writes nothing for a skin that says nothing, byte for byte as before', () => {
    const [plain, empty] = [skin(), skin({ limits: [], follows: [] })].map((one) =>
      Buffer.from(writeDrft({ meshes: [MESH], skins: [one] })).toString('latin1'),
    ) as [string, string];
    expect(plain).not.toContain('LIMT');
    expect(empty).toBe(plain);
  });

  it('refuses what names a joint there is not, going out and coming in, and what stops short', () => {
    const limits = [{ ...(LIMITS[0] as JointLimit), joint: 9 }];
    expect(() => writeDrft({ meshes: [MESH], skins: [skin({ limits })] })).toThrow(/joint 9/);
    const payload = buildLimits(skin({ limits: LIMITS }), 0) as Uint8Array;
    const read = (part: Uint8Array) => () =>
      readLimits(part.slice().buffer as ArrayBuffer, 0, part.length);
    expect(read(payload.subarray(0, 20))).toThrow(/header/);
    expect(read(payload.subarray(0, 60))).toThrow(/more joints/);
    expect(read(payload.subarray(0, payload.length - 4))).toThrow(/twists/);
    const wild = payload.slice();
    new DataView(wild.buffer).setUint32(28, 7, true);
    expect(read(wild)).toThrow(/kind 7/);
  });
});
