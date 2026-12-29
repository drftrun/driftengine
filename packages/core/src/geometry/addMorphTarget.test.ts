/** A mesh is given one shape more, and how far each turns the surface stays with what it is of. */
import { describe, expect, it } from 'vitest';
import { validateMeshData } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { addMorphTarget } from './addMorphTarget.ts';
import { withMorphArc } from './morphArc.ts';

const H = Math.SQRT1_2;
/** A flat square of four points, a metre a side, looking up. */
const square = (more: Partial<MeshData> = {}): MeshData => ({
  positions: new Float32Array([0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(12).fill(1),
  emissive: new Float32Array(4),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  ...more,
});
/** Twelve numbers in a row from one on: three to a point, all different. */
const from = (first: number): Float32Array =>
  Float32Array.from({ length: 12 }, (_, i) => first + i);
/** The far side lifted by a metre: every normal goes from (0, 1, 0) to (-h, h, 0). */
const LIFTS = new Float32Array([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0]);
/** What one target has of a mesh's rows, point by point. */
const of = (all: Float32Array | null | undefined, count: number, target: number): number[] =>
  [0, 1, 2, 3].flatMap((v) => {
    const at = (v * count + target) * 3;
    return Array.from(all?.subarray(at, at + 3) ?? []);
  });

describe('a shape added to a mesh that has some', () => {
  it('GROWS HOW FAR EACH MOVES AND HOW FAR EACH TURNS TOGETHER, and leaves the mesh it was given alone', () => {
    const was = square({
      morphTargets: from(100),
      morphNormals: from(200),
      morphTargetCount: 1,
      morphNames: ['smile'],
    });
    const now = addMorphTarget(was, from(300), from(400), 'round');
    expect(() => validateMeshData(now)).not.toThrow();
    expect([now.morphTargetCount, now.morphNames]).toEqual([2, ['smile', 'round']]);
    expect(Array.from(now.morphTargets?.subarray(0, 9) ?? [])).toEqual([
      100, 101, 102, 300, 301, 302, 103, 104, 105,
    ]);
    expect(of(now.morphTargets, 2, 1)).toEqual(Array.from(from(300)));
    expect(of(now.morphNormals, 2, 0)).toEqual(Array.from(from(200)));
    expect(of(now.morphNormals, 2, 1)).toEqual(Array.from(from(400)));
    expect([was.morphTargetCount, was.morphTargets?.length]).toEqual([1, 12]);
  });

  it('WORKS OUT HOW FAR IT TURNS WHERE THE MESH SAYS THAT OF ITS OTHERS, which are left as they were', () => {
    const now = addMorphTarget(
      square({ morphTargets: from(1), morphNormals: from(200), morphTargetCount: 1 }),
      LIFTS,
    );
    expect(of(now.morphNormals, 2, 0)).toEqual(Array.from(from(200)));
    const turned = of(now.morphNormals, 2, 1);
    for (let v = 0; v < 4; v += 1)
      [-H, H - 1, 0].forEach((each, c) => expect(turned[v * 3 + c]).toBeCloseTo(each, 5));
  });

  it('works out the others where it is told of this one and the mesh said nothing', () => {
    const now = addMorphTarget(
      square({ morphTargets: LIFTS, morphTargetCount: 1 }),
      from(1),
      from(400),
    );
    expect(of(now.morphNormals, 2, 0)[0]).toBeCloseTo(-H, 5);
    expect(of(now.morphNormals, 2, 1)).toEqual(Array.from(from(400)));
  });

  it('leaves to the renderer what nobody said, and turns nothing where the mesh said that nothing turns', () => {
    const plain = { morphTargets: from(1), morphTargetCount: 1 };
    expect('morphNormals' in addMorphTarget(square(plain), LIFTS)).toBe(false);
    expect(addMorphTarget(square({ ...plain, morphNormals: null }), LIFTS).morphNormals).toBeNull();
    const slides = addMorphTarget(square({ ...plain, morphNormals: from(200) }), LIFTS, null);
    expect(of(slides.morphNormals, 2, 1)).toEqual(Array(12).fill(0));
    const alone = addMorphTarget(square(), LIFTS, null);
    expect(() => validateMeshData(alone)).not.toThrow();
    expect(alone.morphNormals).toBeNull();
  });

  it('KEEPS EVERY SHAPE ITS NUMBER AND EVERY WAY ROUND ITS OWN SHAPE', () => {
    /* A way round is the last of a mesh's targets and has no weight: a shape put after it would be taken for one. */
    const bent = withMorphArc(square({ morphTargets: LIFTS, morphTargetCount: 1 }), {
      target: 0,
      about: [0, -1, 0],
    });
    const way = of(bent.morphTargets, 2, 1);
    expect(way.some((each) => each !== 0)).toBe(true);
    const now = addMorphTarget(bent, from(300), undefined, 'round');
    expect(() => validateMeshData(now)).not.toThrow();
    expect([now.morphTargetCount, now.morphArcs, now.morphNames]).toEqual([3, [0], ['', 'round']]);
    expect(of(now.morphTargets, 3, 0)).toEqual(Array.from(LIFTS));
    expect(of(now.morphTargets, 3, 1)).toEqual(Array.from(from(300)));
    expect(of(now.morphTargets, 3, 2)).toEqual(way);
  });

  it('is the first of a mesh that had none', () => {
    const now = addMorphTarget(square(), LIFTS);
    expect(() => validateMeshData(now)).not.toThrow();
    expect([now.morphTargetCount, 'morphNames' in now]).toEqual([1, false]);
    expect(Array.from(now.morphTargets ?? [])).toEqual(Array.from(LIFTS));
  });

  it('SAYS WHAT IS WRONG WITH ONE THAT DOES NOT FIT, before a renderer has it', () => {
    const mesh = square({ morphTargets: from(1), morphTargetCount: 1, morphNames: ['smile'] });
    expect(() => addMorphTarget(mesh, new Float32Array(9))).toThrow(
      'positions has 9 numbers for 4 points; expected 12',
    );
    expect(() => addMorphTarget(mesh, LIFTS, new Float32Array(24))).toThrow(
      'normals has 24 numbers for 4 points; expected 12',
    );
    expect(() => addMorphTarget(mesh, LIFTS, undefined, 'smile')).toThrow('already');
  });
});
