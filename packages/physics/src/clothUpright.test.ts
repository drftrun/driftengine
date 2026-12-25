import { describe, expect, it } from 'vitest';

import { clothNet } from './clothNet.ts';
import { CLOTHS } from './clothSheet.ts';
import { clothUpright, pushUpright } from './clothUpright.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import { validateClothSetup } from './skinnedClothSetup.ts';

const UP = [0, 0, 1, 0, 0, 1, 0, 0, 1];
/** One triangle that faces +Z, 4 cm to a side. */
const LEGS = [0, 0, 0, 0.04, 0, 0, 0, 0.04, 0];
const one = (inverseMass: number[], now: number[], normals = UP) => {
  const setup = {
    positions: Float32Array.from(LEGS),
    upright: { triangles: Uint32Array.from([0, 1, 2]) },
  };
  const upright = clothUpright(setup);
  if (upright === null) throw new Error('it was asked for');
  const push = new Float32Array(9);
  const position = Float32Array.from(now);
  pushUpright(upright, position, Float32Array.from(inverseMass), Float32Array.from(normals), push);
  return { push, after: position.map((x, i) => x + (push[i] as number)) };
};
/** Twice how much of it faces +Z, which is 0.0016 as it was cut. */
const facing = (p: ArrayLike<number>): number =>
  ((p[3] as number) - (p[0] as number)) * ((p[7] as number) - (p[1] as number)) -
  ((p[4] as number) - (p[1] as number)) * ((p[6] as number) - (p[0] as number));

describe('cloth that does not turn inside out', () => {
  it('PUSHES THE CORNERS OF A TRIANGLE THAT HAS TURNED OVER BACK PAST EACH OTHER, as much one way as the other', () => {
    /* The third corner is through the side of the other two. */
    const { push, after } = one([1, 1, 1], [0, 0, 0, 0.04, 0, 0, 0.02, -0.002, 0]);
    expect(facing(after)).toBeGreaterThan(0);
    for (let k = 0; k < 3; k += 1)
      expect((push[k] as number) + (push[k + 3] as number) + (push[k + 6] as number)).toBeCloseTo(
        0,
        8,
      );
  });

  it('leaves one alone that is as it was cut, is folded far, or is half as wide', () => {
    expect([...one([1, 1, 1], LEGS).push]).toEqual(new Array(9).fill(0));
    expect([...one([1, 1, 1], [0, 0, 0, 0.04, 0, 0, 0, 0.01, 0.038]).push]).toEqual(
      new Array(9).fill(0),
    );
    expect([...one([1, 1, 1], [0, 0, 0, 0.02, 0, 0, 0, 0.02, 0]).push]).toEqual(
      new Array(9).fill(0),
    );
  });

  it('MOVES NOTHING THAT IS HELD, and nothing farther than a part of its side in one go', () => {
    const { push } = one([0, 1, 0], [0, 0, 0, 0.04, 0, 0, 0.02, -0.03, 0]);
    expect([...push.slice(0, 3), ...push.slice(6)]).toEqual(new Array(6).fill(0));
    expect(Math.hypot(...push.slice(3, 6))).toBeGreaterThan(0);
    expect(Math.hypot(...push.slice(3, 6))).toBeLessThan(0.04);
  });

  it('goes by which way its corners face as the body is now, and not as it was cut', () => {
    /* The body has turned over, and the triangle with it. */
    const over = [0, 0, 0, 0, 0.04, 0, 0.04, 0, 0];
    expect([
      ...one(
        [1, 1, 1],
        over,
        UP.map((x) => -x),
      ).push,
    ]).toEqual(new Array(9).fill(0));
    expect(Math.max(...one([1, 1, 1], over).push.map(Math.abs))).toBeGreaterThan(0.001);
  });

  it('is refused where it names no point, and is nothing where it was not asked for', () => {
    const net = clothNet(tube(), CLOTHS.wool, { isHeld: (i) => i < ROUND });
    expect(() =>
      validateClothSetup({ ...net, upright: { triangles: Uint32Array.from([0, 1, 999]) } }),
    ).toThrow(/upright.*999/);
    expect(() =>
      validateClothSetup({ ...net, upright: { triangles: Uint32Array.from([0, 1]) } }),
    ).toThrow(/upright.*2 indices/);
    expect(clothUpright({ positions: net.positions })).toBeNull();
  });

  /* A sleeve that is longer than the arm it is pushed up on, held at both ends: what is too much has to go somewhere. */
  it('PUTS WHAT IS TOO MUCH OF IT INTO FOLDS THAT DO NOT SHOW THEIR INSIDE, where a net that may turn has pockets for good', () => {
    const over = (mayTurn: boolean, substeps: number): number => {
      const cut = tube();
      const isHeld = (i: number): boolean => i < ROUND || i >= ROUND * (DOWN - 1);
      const positions = cut.positions.map((x, i) => (i % 3 === 1 ? x * 0.8 : x));
      const net = clothNet(cut, CLOTHS.wool, { isHeld, loose: 0.06, lies: { positions }, mayTurn });
      const cloth = new SkinnedCloth({ ...net, parameters: { ...net.parameters, substeps } });
      const eye = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      let turned = 0;
      for (let f = 0; f < 90; f += 1) {
        cloth.setPose(new Float32Array(0), eye);
        cloth.advance(1 / 60);
        if (f >= 60) turned += facingIn(cloth.positions, net.triangles) / 30;
      }
      return turned;
    };
    for (const substeps of [2, 8]) {
      expect(over(true, substeps), `where it may, ${substeps}`).toBeGreaterThan(12);
      expect(over(false, substeps), `${substeps} substeps`).toBeLessThan(4);
    }
  });
});

/** How many of a tube's triangles face its middle. */
function facingIn(p: Float32Array, triangles: Uint32Array): number {
  let count = 0;
  for (let t = 0; t < triangles.length; t += 3) {
    const at = (corner: number, k: number): number =>
      p[(triangles[t + corner] as number) * 3 + k] as number;
    const from = (corner: number, k: number): number => at(corner, k) - at(0, k);
    const x = from(1, 1) * from(2, 2) - from(1, 2) * from(2, 1);
    const z = from(1, 0) * from(2, 1) - from(1, 1) * from(2, 0);
    if (x * (at(0, 0) + at(1, 0) + at(2, 0)) + z * (at(0, 2) + at(1, 2) + at(2, 2)) < 0) count += 1;
  }
  return count;
}

const [ROUND, DOWN] = [16, 11];
/** A tube that hangs, 10 cm from its middle and half a metre long, its triangles facing out. */
function tube(): { positions: Float32Array; triangles: Uint32Array } {
  const positions: number[] = [];
  const triangles: number[] = [];
  for (let j = 0; j < DOWN; j += 1)
    for (let i = 0; i < ROUND; i += 1) {
      const a = (i / ROUND) * Math.PI * 2;
      positions.push(Math.cos(a) * 0.1, -j * 0.05, Math.sin(a) * 0.1);
      if (j + 1 === DOWN) continue;
      const [at, next] = [j * ROUND + i, j * ROUND + ((i + 1) % ROUND)];
      triangles.push(at, next, at + ROUND, next, next + ROUND, at + ROUND);
    }
  return { positions: Float32Array.from(positions), triangles: Uint32Array.from(triangles) };
}
