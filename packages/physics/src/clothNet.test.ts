import { describe, expect, it } from 'vitest';

import { clothNet } from './clothNet.ts';
import { CLOTHS } from './clothSheet.ts';
import { SkinnedCloth } from './skinnedCloth.ts';

const [ROUND, DOWN] = [16, 11];
/** A tube that hangs, 10 cm from its middle and half a metre long, open at both ends: sixteen points round it and eleven down, its triangles facing out. */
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
const isHeld = (i: number): boolean => i < ROUND;

describe('a garment out of its triangles', () => {
  it('WEIGHS WHAT ITS CLOTH WEIGHS, and is held where it was said and nowhere else', () => {
    const net = clothNet(tube(), CLOTHS.wool, { isHeld });
    let all = 0;
    net.inverseMass.forEach((w, i) => {
      expect(w === 0).toBe(isHeld(i));
      if (w > 0) all += 1 / w;
    });
    /* Sixteen flats of 3.9 cm by half a metre at 0.45 kilos a square metre, less the half row at the top that is held. */
    const area = 16 * 2 * 0.1 * Math.sin(Math.PI / 16) * (0.5 - 0.025);
    expect(all).toBeCloseTo(area * 0.45, 4);
  });

  it('FACES OUT AND KEEPS ITS LENGTH AS IT HANGS, and may stray less the nearer it is to what holds it', () => {
    const { positions, triangles } = tube();
    const net = clothNet({ positions, triangles }, CLOTHS.shirt, { isHeld, loose: 0.2 });
    for (let i = 0; i < positions.length; i += 3)
      expect(
        (net.normals[i] as number) * (positions[i] as number) +
          (net.normals[i + 2] as number) * (positions[i + 2] as number),
      ).toBeGreaterThan(0.09);
    const far = (row: number): number => net.limits.maxDistance[row * ROUND] as number;
    expect(far(0)).toBe(0);
    expect(far(1)).toBeCloseTo(0.012 + 0.6 * 0.05, 5);
    expect(far(DOWN - 1)).toBeCloseTo(0.2, 5);
    const cloth = new SkinnedCloth(net);
    const eye = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (let f = 0; f < 120; f += 1) {
      cloth.setPose(new Float32Array(0), eye);
      cloth.advance(1 / 60);
    }
    const low = cloth.positions[(DOWN - 1) * ROUND * 3 + 1] as number;
    expect(low).toBeLessThan(-0.49);
    expect(low).toBeGreaterThan(-0.52);
  });

  it('HAS A BACK STOP WHERE IT IS SAID HOW MUCH AIR THERE IS, and none where it is not', () => {
    expect(clothNet(tube(), CLOTHS.wool, { isHeld }).limits.backstop).toBeUndefined();
    const { backstop } = clothNet(tube(), CLOTHS.wool, {
      isHeld,
      ease: (i) => (i < ROUND * 3 ? 0.03 : undefined),
    }).limits;
    const of = (i: number): number[] => [...(backstop ?? []).slice(i * 2, i * 2 + 2)];
    expect(of(0), 'held').toEqual([0, 0]);
    expect(of(ROUND)[0]).toBeCloseTo(0.03, 6);
    expect(of(ROUND)[1]).toBeGreaterThan(0);
    expect(of(ROUND * 3), 'nothing said').toEqual([0, 0]);
  });

  it('IS AS LONG AS IT WAS CUT, WHEREVER IT LIES: a sleeve that is cut with the arm out and bound with it down', () => {
    const cut = tube();
    /* Laid on somebody thinner, and an arm's length lower: everything of it nearer together than it was cut. */
    const positions = cut.positions.map((x, i) => (i % 3 === 1 ? x * 0.8 - 0.3 : x * 0.7));
    const net = clothNet(cut, CLOTHS.wool, { isHeld, lies: { positions } });
    const plain = clothNet(cut, CLOTHS.wool, { isHeld });
    for (const told of ['distance', 'tethers', 'inverseMass', 'parameters'] as const)
      expect(net[told], told).toEqual(plain[told]);
    expect(net.limits.maxDistance).toEqual(plain.limits.maxDistance);
    expect(net.positions).toEqual(positions);
    expect(net.positions, 'its own, to be written to').not.toBe(positions);
    const at = ROUND * 4;
    const across = [0, 2].map((k) => (positions[at * 3 + k] as number) / 0.07);
    expect(net.normals[at * 3]).toBeCloseTo(across[0] as number, 5);
    expect(net.normals[at * 3 + 2]).toBeCloseTo(across[1] as number, 5);
    /* Or as it is told, which is how the one it is sewn to says that they are one surface. */
    const normals = Float32Array.from(positions, (_, i) => (i % 3 === 1 ? 1 : 0));
    const told = clothNet(cut, CLOTHS.wool, { isHeld, lies: { positions, normals } });
    expect(told.normals).toEqual(normals);
    /* And hung there, it comes to be as long as it was cut. */
    const cloth = new SkinnedCloth(net);
    const eye = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (let f = 0; f < 180; f += 1) {
      cloth.setPose(new Float32Array(0), eye);
      cloth.advance(1 / 60);
    }
    const low = cloth.positions[(DOWN - 1) * ROUND * 3 + 1] as number;
    expect(low).toBeLessThan(-0.3 - 0.45);
    expect(() =>
      clothNet(cut, CLOTHS.wool, { isHeld, lies: { positions: positions.slice(3) } }),
    ).toThrow(/lies in 175 places and has 176 points/);
  });

  it('IS AS LOOSE AT EACH POINT AS IT IS SAID TO BE THERE, and nowhere looser than its distance from what holds it lets it', () => {
    const net = clothNet(tube(), CLOTHS.wool, {
      isHeld,
      loose: (i) => (i < ROUND * 6 ? 0.05 : 0.13),
    });
    const far = (row: number): number => net.limits.maxDistance[row * ROUND] as number;
    expect(far(0), 'held').toBe(0);
    expect(far(1)).toBeCloseTo(0.012 + 0.6 * 0.05, 5);
    expect(far(4)).toBeCloseTo(0.05, 5);
    expect(far(DOWN - 1)).toBeCloseTo(0.13, 5);
    expect(() => clothNet(tube(), CLOTHS.wool, { isHeld, loose: () => Number.NaN })).toThrow(
      /point 16 may be NaN metres from where it belongs/,
    );
  });

  it('is refused where nothing holds it, and where it is made of nothing', () => {
    expect(() => clothNet(tube(), CLOTHS.wool, { isHeld: () => false })).toThrow(
      /nothing holds it/,
    );
    expect(() => clothNet(tube(), { ...CLOTHS.wool, weight: 0 }, { isHeld })).toThrow(
      /its weight is 0/,
    );
    expect(() =>
      clothNet({ ...tube(), triangles: new Uint32Array(4) }, CLOTHS.wool, { isHeld }),
    ).toThrow(/4 indices are not triangles/);
  });
});
