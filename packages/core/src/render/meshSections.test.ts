import { mat4 } from 'gl-matrix';
import { expect, test } from 'vitest';

import { createFrustum, frustumFromViewProjection } from '../math/frustum.ts';
import {
  BRIDGED_INDICES,
  SECTIONED_INDICES,
  sectionsInView,
  sectionsOf,
  type MeshSections,
} from './meshSections.ts';

/** A camera at the origin looking down -z, a right angle wide and tall, from 1 to 100. */
const FRUSTUM = frustumFromViewProjection(
  mat4.perspective(mat4.create(), Math.PI / 2, 1, 1, 100),
  createFrustum(),
);
const PART = 30_000;
const at = (x: number, y: number, z: number, radius = 1, indexCount = PART) => ({
  indexCount,
  bounds: { centre: new Float32Array([x, y, z]), radius },
});
const runsOf = (sections: MeshSections | null, model = mat4.create()): number[][] => {
  if (sections === null) throw new Error('no sections');
  const found = sectionsInView(sections, FRUSTUM, model);
  return Array.from({ length: found }, (_, i) => [...sections.runs.slice(i * 2, i * 2 + 2)]);
};

test('A JOINED MESH DRAWS THE PARTS IN VIEW AND NO OTHERS, neighbours together', () => {
  const sections = sectionsOf([
    at(0, 0, -10),
    at(3, 0, -10),
    at(0, 0, 10) /* behind the camera */,
    at(0, 0, -20),
    at(0, 0, -200) /* past the far plane */,
  ]);
  expect(runsOf(sections)).toEqual([
    [0, 2 * PART],
    [3 * PART, PART],
  ]);
});

test('a part half out of view is in it, and one scaled into it is too', () => {
  /* At z -10 the view is 10 across, so a centre at 11 is out and a radius of 2 brings it in. */
  const edge = sectionsOf([at(0, 0, -10), at(11, 0, -10, 2), at(11, 0, -10, 0.5), at(0, 0, -9)]);
  expect(runsOf(edge)).toEqual([
    [0, 2 * PART],
    [3 * PART, PART],
  ]);
  /* The whole mesh turned about: what was behind is in front, and what was in front is not. */
  const turned = mat4.fromYRotation(mat4.create(), Math.PI);
  expect(runsOf(sectionsOf([at(0, 0, -10), at(0, 0, 10), at(0, 0, 12)]), turned)).toEqual([
    [PART, 2 * PART],
  ]);
  /* Ten times the size, a part a metre off the edge reaches well into it. */
  const grown = mat4.fromScaling(mat4.create(), [10, 10, 10]);
  const wide = sectionsOf([at(0, 0, -5), at(5.5, 0, -5), at(0, 0, 20)]);
  expect(runsOf(wide, grown)).toEqual([[0, 2 * PART]]);
});

test('a small part out of view is drawn over rather than stepped over, and nothing in view is nothing', () => {
  const small = at(0, 0, 10, 1, BRIDGED_INDICES);
  expect(runsOf(sectionsOf([at(0, 0, -10, 1, 60_000), small, at(0, 0, -12)]))).toEqual([
    [0, 60_000 + BRIDGED_INDICES + PART],
  ]);
  expect(runsOf(sectionsOf([at(0, 0, 10, 1, 60_000), at(0, 0, 20, 1, 60_000)]))).toEqual([]);
});

test('a mesh too small to be worth it keeps no parts, nor one made of one', () => {
  expect(sectionsOf([at(0, 0, 0, 1, SECTIONED_INDICES)])).toBeNull();
  expect(sectionsOf([at(0, 0, 0, 1, 300), at(0, 0, 0, 1, 300)])).toBeNull();
});
