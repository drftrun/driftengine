import type { MeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';
import { autoRig, placeJoints } from './autoRig.ts';
import { understand } from './retarget.ts';
import { JOINTS } from './rig.ts';

/** A body of boxes 1.8 high facing +z, each box its eight corners and its middle: arms out, or down at its sides. */
function figure(arms: 'out' | 'down'): MeshData {
  const boxes: [number, number, number, number, number, number][] = [
    [-0.18, 0.95, -0.1, 0.18, 1.5, 0.1],
    [-0.1, 1.5, -0.1, 0.1, 1.8, 0.12],
    [-0.16, 0, -0.08, -0.04, 0.95, 0.1],
    [0.04, 0, -0.08, 0.16, 0.95, 0.1],
    ...((arms === 'out'
      ? [
          [0.18, 1.38, -0.05, 0.85, 1.46, 0.05],
          [-0.85, 1.38, -0.05, -0.18, 1.46, 0.05],
        ]
      : [
          [0.2, 0.75, -0.05, 0.28, 1.45, 0.05],
          [-0.28, 0.75, -0.05, -0.2, 1.45, 0.05],
        ]) as [number, number, number, number, number, number][]),
  ];
  const points: number[] = [];
  for (const [x0, y0, z0, x1, y1, z1] of boxes) {
    for (const x of [x0, x1])
      for (const y of [y0, (y0 + y1) / 2, y1]) for (const z of [z0, z1]) points.push(x, y, z);
    points.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  const count = points.length / 3;
  return {
    positions: Float32Array.from(points),
    normals: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    emissive: new Float32Array(count),
    indices: new Uint32Array(0),
  } as MeshData;
}

const joint = (at: readonly (readonly number[])[], name: string): readonly number[] =>
  at[(JOINTS as readonly string[]).indexOf(name)] as readonly number[];

describe('a skeleton given to a model of somebody', () => {
  it('LAYS EACH ARM WHERE THE MESH’S ARM GOES: out to the side, or down along the body', () => {
    const out = placeJoints([figure('out')]);
    const down = placeJoints([figure('down')]);
    if (out === null || down === null) throw new Error('no joints');
    /* Out: the left hand far to the left (+x) at the shoulders' height. Down: low and near the body. */
    expect(joint(out, 'leftHand')[0]).toBeGreaterThan(0.6);
    expect(joint(out, 'leftHand')[1]).toBeGreaterThan(1.3);
    expect(joint(down, 'leftHand')[0]).toBeLessThan(0.35);
    expect(joint(down, 'leftHand')[1]).toBeLessThan(1.05);
    expect(joint(out, 'rightHand')[0]).toBeLessThan(-0.6);
  });

  it('BINDS EACH CORNER TO ITS OWN SIDE’S BONES, and the skeleton is read as a person’s', () => {
    const made = autoRig([figure('out')]);
    if (made === null) throw new Error('not rigged');
    const [mesh] = made.meshes;
    const { positions, joints, weights } = mesh as Required<MeshData>;
    for (let v = 0; v < positions.length / 3; v += 1) {
      const x = positions[v * 3] as number;
      let sum = 0;
      for (let k = 0; k < 4; k += 1) {
        sum += weights[v * 4 + k] as number;
        const name = JOINTS[joints[v * 4 + k] as number] as string;
        if ((weights[v * 4 + k] as number) > 0 && x > 0.1)
          expect(name.startsWith('right')).toBe(false);
        if ((weights[v * 4 + k] as number) > 0 && x < -0.1)
          expect(name.startsWith('left')).toBe(false);
      }
      expect(sum).toBeCloseTo(1, 5);
    }
    /* The far end of the left arm follows the left forearm or hand most. */
    const tip = [...Array(positions.length / 3).keys()].reduce((best, v) =>
      (positions[v * 3] as number) > (positions[best * 3] as number) ? v : best,
    );
    expect(['leftLowerArm', 'leftHand', 'leftFingers']).toContain(
      JOINTS[joints[tip * 4] as number],
    );
    const read = understand(made.skin.joints, made.skin.inverseBind);
    expect('rig' in read ? 'a person' : read.missing).toBe('a person');
  });
});
