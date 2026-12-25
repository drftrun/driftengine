import { describe, expect, it } from 'vitest';

import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

const EYE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** A joint or a model at `x`, turned about Z by `turn`. */
const placed = (x: number, turn = 0): Float32Array => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return Float32Array.from([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]);
};

/** The joint that moves, and one that stands still beside it. */
const two = (moves: Float32Array): Float32Array => Float32Array.from([...moves, ...EYE]);

/** Points on the joint that moves, that nothing slows and nothing draws down; the first is held where `isHeld`. */
function points(
  positions: number[],
  substeps: number,
  extra: Partial<SkinnedClothSetup> = {},
): SkinnedClothSetup {
  const count = positions.length / 3;
  return {
    positions: Float32Array.from(positions),
    inverseMass: new Float32Array(count).fill(1),
    distance: {
      pairs: new Uint32Array(0),
      rest: new Float32Array(0),
      compliance: new Float32Array(0),
    },
    joints: new Float32Array(count * 4),
    weights: Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)),
    inverseBind: Float32Array.from([...EYE, ...EYE]),
    ...extra,
    parameters: { gravity: [0, 0, 0], substeps, ...extra.parameters },
  };
}

/** The fastest that point `i` ever goes while its joint moves 5 cm a step, which is 3 metres a second, and turns by `turn`. */
function fastest(setup: SkinnedClothSetup, i: number, turn = 0, by = 0.05, steps = 1): number {
  const cloth = new SkinnedCloth(setup);
  let most = 0;
  for (let f = 0; f < 20; f += 1) {
    cloth.setPose(two(placed(by * f, turn * f)), placed(0));
    if (f === 0) continue;
    cloth.advance(steps / 60);
    most = Math.max(most, Math.hypot(...cloth.velocities.subarray(i * 3, i * 3 + 3)));
  }
  return most;
}

/*
 * What a body does in a step it does over the whole of it. All of it in the first substep, a limb that comes 5 cm nearer has cloth in its way 5 cm out of it in
 * an eighth of the time, and it leaves eight times as fast as the limb came.
 */
describe('a body that moves, and cloth that is solved in substeps', () => {
  const FINE = [1, 2, 4, 8];

  /* A limb that comes at a point which goes with something else, so that nothing but the limb moves it. */
  const limb = (n: number): SkinnedClothSetup =>
    points([0.3, 0, 0], n, {
      joints: Float32Array.from([1, 0, 0, 0]),
      colliders: [{ joint: 0, frame: Float32Array.from(EYE), radius: 0.1 }],
    });

  it('PUSHES CLOTH AS FAST AS IT GOES ITSELF, however finely it is solved', () => {
    for (const n of FINE) {
      const speed = fastest(limb(n), 0);
      expect(speed, `${n} substeps`).toBeLessThan(3.05);
      expect(speed, `${n} substeps`).toBeGreaterThan(2.9);
    }
  });

  it('DRAWS IT ALONG BY WHAT IS HELD, by how far it may stray and by its back stop, no faster than it goes', () => {
    const link = {
      pairs: Uint32Array.from([0, 1]),
      rest: Float32Array.from([0.1]),
      compliance: new Float32Array(1),
    };
    for (const n of FINE) {
      const held = points([0, 0, 0, -0.1, 0, 0], n, {
        distance: link,
        inverseMass: Float32Array.from([0, 1]),
      });
      expect(fastest(held, 1), `a thread, ${n} substeps`).toBeLessThan(3.05);
      const near = points([0, 0, 0], n, { limits: { maxDistance: Float32Array.from([0.02]) } });
      expect(fastest(near, 0), `a distance, ${n} substeps`).toBeLessThan(3.05);
      const back = points([0, 0, 0], n, {
        normals: Float32Array.from([1, 0, 0]),
        limits: { backstop: Float32Array.from([0.01, 0.6]) },
      });
      expect(fastest(back, 0), `a back stop, ${n} substeps`).toBeLessThan(3.05);
    }
  });

  it('TURNS A BACK STOP OVER THE STEP AS WELL, so that cloth goes the same way the finer it is solved', () => {
    const turning = (n: number): number =>
      fastest(
        points([0, 0.1, 0], n, {
          normals: Float32Array.from([1, 0, 0]),
          limits: {
            maxDistance: Float32Array.from([0.05]),
            backstop: Float32Array.from([0.001, 0.6]),
          },
        }),
        0,
        0.15,
        0,
      );
    const finest = turning(16);
    for (const n of [4, 8])
      expect(Math.abs(turning(n) / finest - 1), `${n} substeps`).toBeLessThan(0.1);
  });

  it('is over both of the steps of a picture that has two', () => {
    const speed = fastest({ ...limb(4), positions: Float32Array.from([0.33, 0, 0]) }, 0, 0, 0.1, 2);
    expect(speed).toBeLessThan(3.05);
    expect(speed).toBeGreaterThan(2.9);
  });

  it('LEAVES CLOTH THAT IS CARRIED WITH ITS CHARACTER AT REST ON IT, however fast that goes and turns', () => {
    for (const n of FINE) {
      const cloth = new SkinnedCloth(
        points([0.2, 0, 0, 0, 0.2, 0], n, {
          normals: Float32Array.from([1, 0, 0, 0, 1, 0]),
          inverseMass: Float32Array.from([1, 1]),
          limits: {
            maxDistance: Float32Array.from([0.001, 0.001]),
            backstop: Float32Array.from([0.0001, 0.5, 0.0001, 0.5]),
          },
          /* A limb each lies on, that holds it by friction. */
          colliders: [
            { joint: 0, frame: Float32Array.from(EYE), radius: 0.1999, friction: 0.8 },
            {
              joint: 0,
              frame: Float32Array.from([...EYE.slice(0, 12), 0, 0, 0.4, 1]),
              box: [0.05, 0.05, 0.05],
              friction: 0.8,
            },
          ],
          parameters: { linearInertia: 0, angularInertia: 0 },
        }),
      );
      for (let f = 0; f < 20; f += 1) {
        cloth.setPose(two(placed(0)), placed(0.1 * f, 0.05 * f));
        if (f > 0) cloth.advance(1 / 60);
        expect(Math.max(...cloth.velocities.map(Math.abs)), `${n} substeps, ${f}`).toBeLessThan(
          0.02,
        );
      }
      expect(cloth.positions[0]).toBeCloseTo(1.9 + 0.2 * Math.cos(0.95), 3);
      expect(cloth.positions[1]).toBeCloseTo(0.2 * Math.sin(0.95), 3);
    }
  });
});
