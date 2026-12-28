import { expect, test } from 'vitest';

import { skinVertex } from '../recon/motionVectors.ts';
import { jointPairs } from './jointPairs.ts';
import { SKINNING_GLSL, skinEight } from './skinning.ts';

/** n joints, all identity, with joint `moved` translated by (dx, 0, 0). Column-major. */
function palette(n: number, moved: number, dx: number): Float64Array {
  const out = new Float64Array(n * 16);
  for (let j = 0; j < n; j++) {
    out[j * 16] = 1;
    out[j * 16 + 5] = 1;
    out[j * 16 + 10] = 1;
    out[j * 16 + 15] = 1;
  }
  out[moved * 16 + 12] = dx;
  return out;
}

/*
 * **A vertex held by its sixth influence moves with that joint.** Eight joints, the fourth moved two
 * along x; the vertex names it only in the second set, at full weight. Four influences would leave
 * it where it was, which is the deformation a face or a shoulder lost.
 */
test('A VERTEX HELD BY ITS SIXTH INFLUENCE MOVES WITH THAT JOINT', () => {
  const out = new Float64Array(4);
  skinVertex(
    palette(8, 3, 2),
    [0, 0, 0, 0, 0, 3, 0, 0],
    [0, 0, 0, 0, 0, 1, 0, 0],
    [0.5, 1, 0],
    out,
  );
  expect(Array.from(out)).toEqual([2.5, 1, 0, 1]);
});

/* And split across the two sets, half and half, it moves half as far. */
test('half on a first-set joint and half on a second-set one moves half way', () => {
  const out = new Float64Array(4);
  skinVertex(
    palette(8, 6, 4),
    [0, 0, 0, 0, 6, 0, 0, 0],
    [0.5, 0, 0, 0, 0.5, 0, 0, 0],
    [0, 0, 0],
    out,
  );
  expect(out[0]).toBeCloseTo(2, 12);
});

/* The shader makes the same second sum, behind the switch, and only a program built with it on. */
test('the skinning stage adds the second four only where the switch is on', () => {
  const source = SKINNING_GLSL.replace(/\s+/g, ' ');
  expect(source).toContain('const bool SKIN_EIGHT = false;');
  expect(source).toContain('if (SKIN_EIGHT) { m += jointMatrix(int(aJoints2.x)) * aWeights2.x');
  expect(source).toContain('layout(location = 14) in vec4 aJoints2;');
  expect(source).toContain('layout(location = 15) in vec4 aWeights2;');
  expect(skinEight(SKINNING_GLSL)).toContain('const bool SKIN_EIGHT = true;');
  expect(() => skinEight('void main() {}')).toThrow(/SKIN_EIGHT/);
});

/* WebGL2 has sixteen inputs and some drivers count the vertex's number as one: see attributeCount.test.ts. */
test('EIGHT JOINTS COME ON FOUR FLOATS, two to each, and are the whole numbers they were', () => {
  const pairs = jointPairs(new Float32Array([1, 2, 0, 4095]), new Float32Array([5, 0, 7, 4095]));
  expect([...pairs]).toEqual([20481, 2, 28672, 16777215]);
  const source = skinEight(SKINNING_GLSL);
  expect(source).not.toContain('location = 11');
  expect(source).toContain('layout(location = 14) in vec4 aJointPairs;');
  /* What the two names stand for in it, worked out here as the shader does. */
  const second = [...pairs].map((one) => Math.floor(one / 4096));
  expect(second).toEqual([5, 0, 7, 4095]);
  expect([...pairs].map((one, i) => one - 4096 * (second[i] as number))).toEqual([1, 2, 0, 4095]);
  expect(source).toContain('#define aJoints2 floor(aJointPairs / 4096.0)');
  expect(source).toContain('#define aJoints (aJointPairs - 4096.0 * floor(aJointPairs / 4096.0))');
});
