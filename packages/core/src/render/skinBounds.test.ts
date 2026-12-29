import type { MeshData } from '@driftengine/drft';
import { mat4 } from 'gl-matrix';
import { expect, test } from 'vitest';
import { boundsOfPositions, createBounds } from '../math/bounds.ts';
import { posedBounds, skinSpheresOf } from './skinBounds.ts';

/* A body of two bones, hips and head: a column from the floor to 1.8 m, its upper half the second bone's. */
const HEIGHTS = [0, 0.4, 0.8, 1.2, 1.5, 1.8];
const positions = new Float32Array(HEIGHTS.flatMap((y) => [-0.2, y, 0.1, 0.2, y, -0.1]));
const upper = (y: number): number => (y < 1 ? 0 : 1);
const body = {
  positions,
  joints: new Float32Array(HEIGHTS.flatMap((y) => [upper(y), 0, 0, 0, upper(y), 0, 0, 0])),
  weights: new Float32Array(HEIGHTS.flatMap(() => [1, 0, 0, 0, 1, 0, 0, 0])),
} as unknown as MeshData;

const palette = (...joints: mat4[]): Float32Array =>
  new Float32Array(joints.flatMap((one) => [...one]));
const at = (x: number, y: number, z: number): mat4 =>
  mat4.fromTranslation(mat4.create(), [x, y, z]);
/** Where a vertex is under a palette: its one bone's matrix. */
const posed = (pose: Float32Array, v: number): [number, number, number] => {
  const m = pose.subarray((body.joints?.[v * 4] as number) * 16);
  const [x, y, z] = positions.subarray(v * 3) as unknown as [number, number, number];
  return [0, 1, 2].map(
    (row) =>
      (m[row] as number) * x +
      (m[row + 4] as number) * y +
      (m[row + 8] as number) * z +
      (m[row + 12] as number),
  ) as [number, number, number];
};

test('A POSE IS WHERE ITS BONES HAVE TAKEN IT, and no vertex of it is outside', () => {
  const standing = boundsOfPositions(positions, createBounds());
  const spheres = skinSpheresOf(body);
  /* Bent double and hanging: the head's bone half round about the hips, a metre and a half to the side. */
  const over = mat4.rotateZ(mat4.create(), at(1.5, 1, 0), Math.PI * 0.8);
  const pose = palette(at(1.5, 0.3, 0), mat4.translate(mat4.create(), over, [0, -1, 0]));
  const box = posedBounds(pose, spheres, 0, createBounds());
  for (let v = 0; v < positions.length / 3; v += 1) {
    const place = posed(pose, v);
    for (let axis = 0; axis < 3; axis += 1) {
      expect(place[axis]).toBeGreaterThanOrEqual((box.min[axis] as number) - 1e-5);
      expect(place[axis]).toBeLessThanOrEqual((box.max[axis] as number) + 1e-5);
    }
    const away = Math.hypot(...place.map((one, i) => one - (box.centre[i] as number)));
    expect(away).toBeLessThanOrEqual(box.radius + 1e-5);
  }
  expect(box.min[0], 'and it has left where it stood').toBeGreaterThan(standing.max[0] as number);
});

test('a palette that carries where somebody is in the world takes their box there', () => {
  const box = posedBounds(
    palette(at(40, 0, -7), at(40, 0, -7)),
    skinSpheresOf(body),
    0,
    createBounds(),
  );
  expect(box.centre[0]).toBeCloseTo(40, 1);
  expect(box.centre[2]).toBeCloseTo(-7, 1);
  expect(box.radius, 'as large as they are, and not as far off').toBeLessThan(1.6);
});

test('a bone nothing hangs on moves no box, and one the palette has not is left out', () => {
  const idle = {
    ...body,
    joints: new Float32Array((positions.length / 3) * 4).fill(0),
  } as unknown as MeshData;
  const spheres = skinSpheresOf(idle);
  const near = posedBounds(palette(at(0, 0, 0), at(500, 0, 0)), spheres, 0, createBounds());
  expect(near.radius).toBeLessThan(1.6);
  expect(() =>
    posedBounds(palette(at(0, 0, 0)), skinSpheresOf(body), 0, createBounds()),
  ).not.toThrow();
});

test('what hangs loose on a body has room about it', () => {
  const still = palette(at(0, 0, 0), at(0, 0, 0));
  const spheres = skinSpheresOf(body);
  const close = posedBounds(still, spheres, 0, createBounds());
  const loose = posedBounds(still, spheres, 0.5, createBounds());
  expect((loose.max[0] as number) - (close.max[0] as number)).toBeCloseTo(0.5, 5);
  expect((close.min[1] as number) - (loose.min[1] as number)).toBeCloseTo(0.5, 5);
});
