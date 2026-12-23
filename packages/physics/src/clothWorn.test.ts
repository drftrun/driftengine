/** How the skirt of a coat goes with whoever wears it: held where it is drawn, its front with the thighs, its back with the hips, and out of the trunk. */
import { describe, expect, it } from 'vitest';
import { CLOTHS, clothSheet } from './clothSheet.ts';
import { wornSheet } from './clothWorn.ts';
import type { SheetWearer } from './clothWorn.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import { validateClothSetup } from './skinnedClothSetup.ts';

/** Four joints of somebody who stands: hips, a left thigh, a right one, and a waist above them. */
const [HIPS, LEFT, RIGHT, WAIST] = [0, 1, 2, 3];
const JOINTS = [
  [0, 0.95, 0],
  [0.1, 0.9, 0],
  [-0.1, 0.9, 0],
  [0, 1.1, 0],
] as const;
const inverseBind = (scale = 1): Float32Array =>
  Float32Array.from(
    JOINTS.flatMap(([x, y, z]) => [
      ...[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
      ...[-x * scale, -y * scale, -z * scale, 1],
    ]),
  );
const [ROUND, DOWN] = [16, 11];
/** A tube round them from a metre up to half a metre, its first column ahead and its fifth to the left. */
const tube = (scale = 1) => ({
  positions: Float32Array.from({ length: ROUND * DOWN * 3 }, (_, i) => {
    const v = Math.floor(i / 3);
    const at = ((v % ROUND) / ROUND) * Math.PI * 2;
    const p = [0.2 * Math.sin(at), 1 - 0.05 * Math.floor(v / ROUND), 0.2 * Math.cos(at)];
    return (p[i % 3] as number) * scale;
  }),
  across: ROUND,
  down: DOWN,
  isClosed: true,
});
const sheetOf = (scale = 1) => clothSheet(tube(scale), CLOTHS.raincoat);
const who = (scale = 1): SheetWearer => ({
  inverseBind: inverseBind(scale),
  hips: HIPS,
  thighs: [LEFT, RIGHT],
});
const [AHEAD, TO_LEFT, BEHIND, TO_RIGHT] = [0, 4, 8, 12];
const at = (column: number, row: number): number => row * ROUND + column;

/** How much of each joint a point goes with, by all eight. */
function goesWith(worn: ReturnType<typeof wornSheet>, v: number): number[] {
  const out = JOINTS.map(() => 0);
  for (const [joints, weights] of [
    [worn.joints, worn.weights],
    [worn.joints2, worn.weights2],
  ] as const)
    for (let q = v * 4; q < v * 4 + 4; q += 1) {
      const joint = joints[q] as number;
      out[joint] = (out[joint] as number) + (weights[q] as number);
    }
  return out;
}

describe('a sheet that is worn', () => {
  it('GOES WITH THE THIGHS IN FRONT AND AT THE SIDES, AND WITH THE HIPS BEHIND, so that it neither stays behind who sits down nor parts between their legs', () => {
    const worn = wornSheet(sheetOf(), who());
    const hem = DOWN - 1;
    const [ahead, left, behind, right] = [AHEAD, TO_LEFT, BEHIND, TO_RIGHT].map((c) =>
      goesWith(worn, at(c, hem)),
    ) as [number[], number[], number[], number[]];
    expect(ahead[LEFT]).toBeCloseTo(ahead[RIGHT] as number, 5);
    expect((ahead[LEFT] as number) + (ahead[RIGHT] as number)).toBeGreaterThan(0.9);
    expect(left[LEFT]).toBeCloseTo(0.6, 2);
    expect(left[RIGHT]).toBe(0);
    expect(right[RIGHT]).toBeCloseTo(0.6, 2);
    expect(behind[HIPS]).toBeCloseTo(1, 5);
  });

  it('is whole: what each point goes with is one together', () => {
    const worn = wornSheet(sheetOf(), who());
    for (let v = 0; v < ROUND * DOWN; v += 1)
      expect(goesWith(worn, v).reduce((sum, w) => sum + w, 0)).toBeCloseTo(1, 5);
  });

  it('IS HELD BY WHAT THE GARMENT IT IS LAID IN IS HELD BY, so that the two do not part along its seam', () => {
    /* A garment whose first ring goes by the waist and the left thigh, as a skin is painted, and which ends above the hem. */
    const { positions } = tube();
    const garment = {
      positions,
      joints: Float32Array.from(
        { length: ROUND * DOWN * 4 },
        (_, i) => [WAIST, LEFT, 0, 0][i % 4]!,
      ),
      weights: Float32Array.from(
        { length: ROUND * DOWN * 4 },
        (_, i) => [0.75, 0.25, 0, 0][i % 4]!,
      ),
    };
    const worn = wornSheet(sheetOf(), { ...who(), garment });
    for (const column of [AHEAD, TO_LEFT, BEHIND, TO_RIGHT]) {
      const seam = goesWith(worn, at(column, 0));
      expect(seam[WAIST]).toBeCloseTo(0.75, 4);
      expect(seam[LEFT]).toBeCloseTo(0.25, 4);
      /* And by nothing of it where it hangs. */
      expect(goesWith(worn, at(column, DOWN - 1))[WAIST]).toBeCloseTo(0, 4);
    }
  });

  it('KEEPS OUT OF THE TRUNK BY ITS SKINNED PLACE and lets go below it, down to a wall through their middle', () => {
    const { limits } = wornSheet(sheetOf(), who());
    const depth = (row: number): number => limits.backstop[at(BEHIND, row) * 2] as number;
    /* The thighs begin at 0.9 and are 0.2 apart: a trunk ends at 0.82. */
    for (const row of [0, 1, 2, 3]) expect(depth(row)).toBeCloseTo(0, 5);
    expect(depth(6)).toBeGreaterThan(0.02);
    expect(depth(DOWN - 1)).toBeCloseTo(0.2, 3);
    /* So wide a ball that it is all but flat over a seat. */
    expect(limits.backstop[1]).toBeGreaterThan(0.5);
  });

  it('strays less than a sheet by itself, since it is where it belongs to begin with', () => {
    const sheet = sheetOf();
    const { limits } = wornSheet(sheet, who());
    const hem = at(TO_LEFT, DOWN - 1);
    expect(limits.maxDistance[hem]).toBeLessThan((sheet.limits.maxDistance[hem] as number) * 0.5);
    expect(limits.maxDistance[hem]).toBeGreaterThan(0.2);
    expect(limits.thickness).toEqual(sheet.limits.thickness);
  });

  it('is the same for a doll and for a giant', () => {
    const [one, small] = [wornSheet(sheetOf(), who()), wornSheet(sheetOf(0.25), who(0.25))];
    small.weights.forEach((w, i) => expect(w).toBeCloseTo(one.weights[i] as number, 4));
    for (let i = 0; i < ROUND * DOWN * 2; i += 1)
      expect(small.limits.backstop[i]).toBeCloseTo((one.limits.backstop[i] as number) * 0.25, 4);
  });

  it('is told where ahead is by somebody who was not modelled facing down +Z', () => {
    /* The same turned round: its first column is behind them and their left is where their right was. */
    const worn = wornSheet(sheetOf(), {
      ...who(),
      thighs: [RIGHT, LEFT],
      ahead: [0, 0, -1],
    });
    expect(goesWith(worn, at(AHEAD, DOWN - 1))[HIPS]).toBeCloseTo(1, 5);
    expect(goesWith(worn, at(BEHIND, DOWN - 1))[HIPS]).toBeLessThan(0.1);
  });

  it('LIES OVER A THIGH THAT GOES UP and does not go down between the two', () => {
    const sheet = sheetOf();
    const setup = { ...sheet, ...wornSheet(sheet, who()) };
    expect(() => validateClothSetup(setup)).not.toThrow();
    const cloth = new SkinnedCloth(setup);
    const pose = (up: number): Float32Array => {
      const out = new Float32Array(64);
      JOINTS.forEach(([x, y, z], j) => {
        const [c, s] = j === LEFT || j === RIGHT ? [Math.cos(up), Math.sin(up)] : [1, 0];
        out.set([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, x, y, z, 1], j * 16);
      });
      return out;
    };
    const model = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (let t = 0; t < 120; t += 1) {
      cloth.setPose(pose(Math.min(1, t / 40) * 1.5), model);
      cloth.advance(1 / 60);
    }
    /* Nobody's legs are in it here, so it is the sheet's own doing: its front is out ahead of them, and its back hangs. */
    const hem = (column: number): number[] =>
      [0, 1, 2].map((k) => cloth.positions[at(column, DOWN - 1) * 3 + k] as number);
    expect(hem(AHEAD)[2]).toBeGreaterThan(0.35);
    expect(hem(BEHIND)[1]).toBeLessThan(0.6);
  });
});

it('says what is missing by name', () => {
  expect(() => wornSheet(sheetOf(), { ...who(), thighs: [LEFT, LEFT] })).toThrow(/thighs/);
  expect(() => wornSheet(sheetOf(), { ...who(), hips: 9 })).toThrow(/hips/);
});
