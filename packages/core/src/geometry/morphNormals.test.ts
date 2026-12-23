/** A target turns the skin it moves, and one that shuts a lid goes round the eye and not through it. */
import { describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/drft';
import { morphTexels } from '../render/morphTexels.ts';
import { withMorphArc } from './morphArc.ts';
import { morphNormals } from './morphNormals.ts';

const H = Math.SQRT1_2;
/** A flat square, a metre a side, from `x` on and looking up, with one target. */
function square(x: number, lifts: readonly number[], normal = [0, 1, 0]): MeshData {
  const corners = [
    [x, 0, 0],
    [x, 0, 1],
    [x + 1, 0, 1],
    [x + 1, 0, 0],
  ];
  return {
    positions: new Float32Array(corners.flat()),
    normals: new Float32Array(corners.flatMap(() => normal)),
    colors: new Float32Array(12).fill(1),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    morphTargets: new Float32Array(lifts.flatMap((y) => [0, y, 0])),
    morphTargetCount: 1,
  };
}
const row = (all: ArrayLike<number> | null | undefined, i: number): number[] =>
  Array.from({ length: 3 }, (_, c) => all?.[i * 3 + c] as number);
const near = (got: readonly number[], wanted: readonly number[]): void =>
  wanted.forEach((each, c) => expect(got[c]).toBeCloseTo(each, 5));

describe('how far a target turns a surface', () => {
  it('IS AS FAR AS ITS TRIANGLES ARE: a square lifted by a metre at one side looks half way over', () => {
    const [turns] = morphNormals([square(0, [0, 0, 1, 1])]);
    /* From (0, 1, 0) to (-h, h, 0). */
    for (let v = 0; v < 4; v += 1) near(row(turns, v), [-H, H - 1, 0]);
  });

  it('turns the normal a point has, and gives it no other', () => {
    const [turns] = morphNormals([square(0, [0, 0, 1, 1], [0, 0.8, 0.6])]);
    near(row(turns, 0), [-0.8 * H, 0.8 * H - 0.8, 0]);
  });

  it('IS THE SAME ON BOTH SIDES OF A SEAM, where two pieces of one skin meet', () => {
    const [still, lifted] = [square(-1, [0, 0, 0, 0]), square(0, [0, 0, 1, 1])];
    const [a, b] = morphNormals([still, lifted]);
    /* The far side of the one at rest is the near side of the other: corners 3 and 2 are its 0 and 1. */
    near(row(a, 3), row(b, 0));
    near(row(a, 2), row(b, 1));
    expect(row(a, 3)[0]).toBeLessThan(-0.1);
    near(row(a, 0), [0, 0, 0]);
    /* By itself it has moved nothing. */
    near(row(morphNormals([still])[0], 3), [0, 0, 0]);
  });

  it('does not go round a hard edge, whose two sides are in one place and look two ways', () => {
    const wall: MeshData = {
      ...square(0, [0, 0, 0, 0]),
      positions: new Float32Array([0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1]),
      normals: new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]),
    };
    const [ofWall] = morphNormals([wall, square(0, [0, 0, 1, 1])]);
    expect(Array.from(ofWall ?? [])).toEqual(Array(12).fill(0));
  });

  it('has nothing for a mesh that has no targets, whose triangles still count', () => {
    const { morphTargets: _, morphTargetCount: __, ...plain } = square(-1, [0, 0, 0, 0]);
    const [none, some] = morphNormals([plain, square(0, [0, 0, 1, 1])]);
    expect(none).toBeNull();
    /* Three times as much of the seam is flat as it would be alone, so it turns less than the far side does. */
    expect(row(some, 0)[0]).toBeGreaterThan((row(some, 3)[0] as number) + 0.1);
  });
});

describe('a target that goes round', () => {
  /** An edge at the front of a ball of one, that shuts to the top of it. */
  const lid = (): MeshData => ({
    ...square(0, [0, 0, 0, 0]),
    positions: new Float32Array([0, 0, 1, 1, 0, 1, 1, 0, 2, 0, 0, 2]),
    morphTargets: new Float32Array([0, 1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    morphNames: ['shut'],
  });
  const at = ({ positions, morphTargets }: MeshData, weight: number): number =>
    Math.hypot(
      ...[0, 1, 2].map(
        (c) =>
          (positions[c] as number) +
          weight * (morphTargets?.[c] as number) +
          4 * weight * (1 - weight) * (morphTargets?.[3 + c] as number),
      ),
    );

  it('STAYS OUT OF WHAT IT GOES ROUND all the way, and is where it was at both ends', () => {
    const round = withMorphArc(lid(), { target: 'shut', about: [0, 0, 0] });
    expect([round.morphTargetCount, round.morphArcs]).toEqual([2, [0]]);
    near(row(round.morphTargets, 1), [0, (Math.SQRT2 - 1) / 2, (Math.SQRT2 - 1) / 2]);
    for (const weight of [0, 0.5, 1]) expect(at(round, weight)).toBeCloseTo(1, 5);
    for (const weight of [0.1, 0.25, 0.75, 0.9]) expect(at(round, weight)).toBeGreaterThan(0.99);
    /* What does not move goes nowhere. */
    near(row(round.morphTargets, 3), [0, 0, 0]);
  });

  it('GOES ROUND THE NEAREST OF SEVERAL, as one blink shuts both eyes', () => {
    const [x, y] = [10, Math.SQRT2 - 1];
    const one = lid();
    /* A second lid ten metres along, the fourth point: the same way over a ball of its own. */
    one.positions.set([x, 0, 1], 9);
    one.morphTargets?.set([0, 1, -1], 9);
    const both = withMorphArc(one, {
      target: 'shut',
      about: [
        [0, 0, 0],
        [x, 0, 0],
      ],
    });
    near(row(both.morphTargets, 1), [0, y / 2, y / 2]);
    near(row(both.morphTargets, 7), [0, y / 2, y / 2]);
    /* Round the first alone the second hardly bends at all. */
    const first = withMorphArc(one, { target: 'shut', about: [0, 0, 0] });
    expect(Math.abs(row(first.morphTargets, 7)[1] as number)).toBeLessThan(0.01);
    expect(() => withMorphArc(one, { target: 'shut', about: [] })).toThrow(/nothing to go round/);
  });

  it('is looked at half way for how it turns: what it adds there is what the straight way lacks', () => {
    const flat = square(0, [0, 0, 1, 1]);
    /* About a point far below it the way round is almost straight, and so it turns nothing of its own but what half of a turn is short by. */
    const round = withMorphArc(flat, { target: 0, about: [0.5, -1e5, 0.5] });
    const [turns] = morphNormals([round]);
    const half = Math.atan2(0.5, 1);
    near(row(turns, 1), [-Math.sin(half) + H / 2, Math.cos(half) - 1 - (H - 1) / 2, 0]);
  });

  it('keeps the normals its file came with, and refuses a target there is not', () => {
    const own = new Float32Array(12).fill(0.25);
    const { morphNormals: kept } = withMorphArc(
      { ...lid(), morphNormals: own },
      { target: 0, about: [0, 0, 0] },
    );
    near(row(kept, 0), [0.25, 0.25, 0.25]);
    expect(() => withMorphArc(lid(), { target: 'smile', about: [0, 0, 0] })).toThrow(/shut/);
  });
});

describe('targets as a device reads them', () => {
  const read = (word: number, scale: number): number[] => {
    const bits = word - 0x00800000;
    return [0, 10, 20].map((by) => ((((bits >>> by) & 1023) - 511) / 511) * scale);
  };
  const made = (mesh: MeshData, lanes: 3 | 4) => {
    const one = morphTexels(mesh, lanes);
    if (one === null) throw new Error('no targets');
    return { ...one, bits: new Uint32Array(one.texels.buffer) };
  };

  it('CARRY HOW FAR THEY TURN IN THE FOURTH NUMBER, to a thousandth of the widest', () => {
    const { bits, normalScale, texels, lanes } = made(square(0, [0, 0, 1, 1]), 3);
    expect(lanes).toBe(4);
    expect(normalScale).toBeCloseTo(H, 5);
    [-H, H - 1, 0].forEach((each, c) =>
      expect(Math.abs((read(bits[3] as number, normalScale)[c] as number) - each)).toBeLessThan(
        1e-3,
      ),
    );
    expect(Array.from(texels.subarray(8, 11))).toEqual([0, 1, 0]);
  });

  it('are never a number a device may take for none, and nought is nought', () => {
    const extremes = { ...square(0, [0, 0, 1, 1]), morphNormals: new Float32Array(12) };
    extremes.morphNormals.set([1, 1, 1, -1, -1, -1, 0, 0, 0]);
    const { bits, texels, normalScale } = made(extremes, 4);
    for (const i of [0, 1, 2]) {
      expect(bits[i * 4 + 3]).toBeGreaterThanOrEqual(0x00800000);
      expect(bits[i * 4 + 3]).toBeLessThan(0x7f800000);
      expect(Number.isFinite(texels[i * 4 + 3])).toBe(true);
    }
    expect(read(bits[11] as number, normalScale)).toEqual([0, 0, 0]);
  });

  it('are three numbers and no more where the mesh says that nothing turns', () => {
    const { lanes, normalScale } = made({ ...square(0, [0, 0, 1, 1]), morphNormals: null }, 3);
    expect([lanes, normalScale]).toEqual([3, 0]);
  });
});
