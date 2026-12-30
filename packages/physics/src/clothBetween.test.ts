import { afterEach, describe, expect, it, vi } from 'vitest';

import { netEdge, roundOf } from './clothBetween.ts';
import { clothSheet } from './clothSheet.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

const CLOTH = { weight: 0.3, stiffness: 2, thickness: 0, swing: 0.6, friction: 0 };
const [ACROSS, DOWN] = [11, 9];
/** A sheet that hangs from y = 1, its points six centimetres apart. */
const hung = Float32Array.from({ length: ACROSS * DOWN * 3 }, (_, i) => {
  const v = Math.floor(i / 3);
  return [0.06 * (v % ACROSS) - 0.3, 1 - 0.06 * Math.floor(v / ACROSS), 0][i % 3] as number;
});
/** A heel of a radius of a centimetre and a half that has come through the plane of it, half way between four of its points, from behind. */
const heel = (z: number) => ({
  radius: 0.015,
  frame: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.03, 0.61, z, 1]),
});

/** Where on a triangle the cloth is asked: its middle, and the middles of its threads. */
const PLACES = [
  [1 / 3, 1 / 3],
  [0.5, 0.5],
  [0, 0.5],
  [0.5, 0],
] as const;

/** The nearest the cloth comes to the middle of a heel, at its triangles and not at its points, while that is pushed slowly to where the cloth hung and past it. */
function nearest(keepsBetween: boolean): number {
  const sheet = clothSheet({ positions: hung, across: ACROSS, down: DOWN }, CLOTH);
  const collider = heel(-0.1);
  const setup: SkinnedClothSetup = {
    ...sheet,
    colliders: [collider],
    parameters: { ...sheet.parameters, keepsBetween },
  };
  const cloth = new SkinnedCloth(setup);
  const same = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const at = cloth.positions;
  let least = Infinity;
  for (let k = 0; k < 120; k += 1) {
    const z = Math.min(0.06, -0.1 + k * 0.003);
    collider.frame[14] = z;
    cloth.setPose(same, same);
    cloth.advance(1 / 60);
    for (let t = 0; t < sheet.triangles.length; t += 3)
      for (const [u, v] of PLACES) {
        const p = [0, 1, 2].map(
          (c) =>
            (1 - u - v) * (at[(sheet.triangles[t] as number) * 3 + c] as number) +
            u * (at[(sheet.triangles[t + 1] as number) * 3 + c] as number) +
            v * (at[(sheet.triangles[t + 2] as number) * 3 + c] as number),
        );
        least = Math.min(
          least,
          Math.hypot((p[0] as number) - 0.03, (p[1] as number) - 0.61, (p[2] as number) - z),
        );
      }
  }
  return least;
}

afterEach(() => vi.restoreAllMocks());

describe('what is thinner than a net is wide', () => {
  it('IS PUSHED AS THOUGH IT WERE LARGER BY WHAT THE MIDDLE OF A TRIANGLE COMES IN, to the millimetre a heel was measured at', () => {
    /* A radius of 5.5 cm in a net of 5.8 comes in by 11 mm at the middle of a triangle. */
    expect(0.055 - Math.sqrt(0.055 ** 2 - 0.058 ** 2 / 3)).toBeCloseTo(0.0114, 3);
    expect(Math.sqrt(roundOf(0.015, 0.058) ** 2 - 0.058 ** 2 / 3)).toBeCloseTo(0.015, 9);
    const sheet = clothSheet({ positions: hung, across: ACROSS, down: DOWN }, CLOTH);
    expect(netEdge(sheet)).toBeCloseTo(0.06, 6);
  });

  it('GOES THROUGH A CLOTH THAT KEEPS ITS POINTS OFF IT, and not through one that is told to keep what is between', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(nearest(false), 'the cloth is in the heel').toBeLessThan(0.012);
    expect(nearest(true)).toBeGreaterThan(0.0145);
  });

  it('AND IS SAID ONCE, with what it would take, where nothing was told', () => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sheet = clothSheet({ positions: hung, across: ACROSS, down: DOWN }, CLOTH);
    new SkinnedCloth({ ...sheet, colliders: [heel(-0.1), { radius: 0.2 }] });
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]?.[0]).toMatch(
      /collider 0 is 1\.5 cm round .* 6\.0 cm apart.*keepsBetween.* 3\.8 cm/,
    );
    said.mockClear();
    new SkinnedCloth({ ...sheet, colliders: [{ radius: 0.05 }] });
    expect(said).not.toHaveBeenCalled();
  });
});
