/** The hand of a real person on a rail and flat on a box: found by their bones alone, and by their skin. What of it is where is asked of the skin afterwards, as it is drawn. */
import {
  Skeleton,
  bakeSolid,
  bindPose,
  createPose,
  farFrom,
  gripFrom,
  handOn,
} from '@driftengine/animation';
import { MeshBuilder } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { beforeAll, describe, expect, it } from 'vitest';

import { personModel } from '../personModel.ts';
import { PERSON_PARTS } from '../limits.ts';

let one: {
  joints: readonly { name: string; parent: number }[];
  rest: ReturnType<typeof createPose>;
  person: typeof PERSON_PARTS;
};
let skin: MeshData;
let inverseBind: Float32Array;
let solid: ReturnType<typeof bakeSolid>;
/** Every corner of the hand's skin. */
let corners: number[];
beforeAll(async () => {
  const model = await personModel(
    { body: 'real', hair: 'none' },
    { solid: false, png: () => new Uint8Array() },
  );
  const bones = model.skins![0]!;
  inverseBind = bones.inverseBind;
  one = { joints: bones.joints, rest: bindPose(bones.joints, inverseBind), person: PERSON_PARTS };
  skin = model.meshes[model.materials!.findIndex(({ name }) => name === 'skin')] as MeshData;
  const hand = bones.joints.findIndex(({ name }) => name === 'leftHand');
  const isHand = (v: number): boolean => {
    for (let j = skin.joints![v * 4]!; j >= 0; j = bones.joints[j]!.parent)
      if (j === hand) return true;
    return false;
  };
  corners = Array.from({ length: skin.positions.length / 3 }, (_, v) => v).filter(isHand);
  const arm = bones.joints.findIndex(({ name }) => name === 'leftLowerArm');
  const kept: number[] = [];
  for (let i = 0; i < skin.indices.length; i += 3) {
    const face = [0, 1, 2].map((k) => skin.indices[i + k]!);
    if (face.every((v) => isHand(v) || skin.joints![v * 4] === arm)) kept.push(...face);
  }
  solid = bakeSolid([{ ...skin, indices: new Uint32Array(kept) }], { cell: 0.004 });
}, 60_000);

/** How near the skin of each finger comes to a thing, how deep the deepest of all of the hand is in it, and how far off the middle joints are, in millimetres. */
function laid(thing: MeshData, how: { at?: number[]; about?: number[] }, isKnown: boolean) {
  const found = handOn({ ...one, ...(isKnown ? { solid } : {}) }, 'left', thing, {
    ...how,
    palm: [0, -1, 0],
    fingers: [0, 0, 1],
  });
  const pose = createPose(one.joints.length);
  pose.translation.set(one.rest.translation);
  pose.rotation.set(one.rest.rotation);
  pose.scale.set(one.rest.scale);
  gripFrom(one.joints, found).apply(pose, 1);
  const skeleton = new Skeleton(one.joints, inverseBind);
  skeleton.applyPose(pose);
  const { world, palette } = skeleton;
  const h = one.joints.findIndex(({ name }) => name === 'leftHand') * 16;
  const [x, y, z, w] = found.turn as [number, number, number, number];
  /* From the model into the hand, and from that to where it is on the thing. */
  const here = (p: readonly number[]): number => {
    const d = [0, 1, 2].map((c) => p[c]! - world[h + 12 + c]!);
    const v = [0, 1, 2].map(
      (c) =>
        world[h + c * 4]! * d[0]! + world[h + c * 4 + 1]! * d[1]! + world[h + c * 4 + 2]! * d[2]!,
    );
    const t = [
      2 * (y * v[2]! - z * v[1]!),
      2 * (z * v[0]! - x * v[2]!),
      2 * (x * v[1]! - y * v[0]!),
    ];
    const q = [
      v[0]! + w * t[0]! + y * t[2]! - z * t[1]!,
      v[1]! + w * t[1]! + z * t[0]! - x * t[2]!,
      v[2]! + w * t[2]! + x * t[1]! - y * t[0]!,
    ].map((k, c) => k + found.place[c]!) as [number, number, number];
    return far(...q) * 1000;
  };
  const far = farFrom(thing);
  const near = new Map<string, number>();
  let deep = 0;
  for (const v of corners) {
    const p = [0, 0, 0];
    for (let k = 0; k < 4; k += 1) {
      const much = skin.weights![v * 4 + k]!;
      const m = skin.joints![v * 4 + k]! * 16;
      for (let c = 0; c < 3; c += 1)
        p[c]! +=
          much *
          (palette[m + c]! * skin.positions[v * 3]! +
            palette[m + 4 + c]! * skin.positions[v * 3 + 1]! +
            palette[m + 8 + c]! * skin.positions[v * 3 + 2]! +
            palette[m + 12 + c]!);
    }
    const off = here(p);
    const name = one.joints[skin.joints![v * 4]!]!.name.replace(/left|\d/g, '');
    near.set(name, Math.min(near.get(name) ?? Infinity, off));
    deep = Math.max(deep, -off);
  }
  const middles = ['Index', 'Middle', 'Ring'].map((finger) => {
    const o = one.joints.findIndex(({ name }) => name === `left${finger}2`) * 16 + 12;
    return here([...world.subarray(o, o + 3)]);
  });
  return { near, deep, middles };
}
const rail = (thick: number): MeshData =>
  new MeshBuilder().addTube([-0.2, 0, 0, 0.2, 0, 0], [thick, thick], [1, 1, 1], 0, 32).build();

describe('a real hand on something', () => {
  it.each([
    ['by its bones', false],
    ['by its skin', true],
  ])(
    'HAS EVERY FINGER ON A RAIL AND NONE OF IT IN IT, the rail at the roots of the fingers: %s',
    (_, isKnown) => {
      for (const thick of [0.019, 0.0125]) {
        const { near, deep, middles } = laid(rail(thick), { about: [0, 0, 0] }, isKnown);
        /* They were 6 to 11 off, for each was taken to end a centimetre after its skin does. */
        for (const finger of ['Index', 'Middle', 'Ring', 'Pinky'])
          expect(Math.abs(near.get(finger)!), finger).toBeLessThan(4.5);
        expect(deep).toBeLessThan(5);
        /* In the middle of the palm these are 36 to 43. */
        for (const middle of middles) expect(middle).toBeLessThan(30);
      }
    },
  );

  it('LIES FLAT ON A BOX ON THE BALL OF ITS THUMB, and that is not in it', () => {
    const box = new MeshBuilder().addBox([0, 0, 0], [0.2, 0.05, 0.25], [1, 1, 1]).build();
    for (const isKnown of [false, true]) {
      const { near, deep } = laid(box, { at: [0, 0.05, 0] }, isKnown);
      /* Fifteen, when a hand was as thick as a finger. */
      expect(deep).toBeLessThan(6);
      for (const finger of ['Index', 'Middle', 'Ring', 'Pinky'])
        expect(Math.abs(near.get(finger)!), finger).toBeLessThan(3);
    }
  });
});
