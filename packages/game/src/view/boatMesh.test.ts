import { describe, expect, it } from 'vitest';
import { FLOOR, boatMesh, seatPlaces } from './boatMesh.ts';

const look = {
  length: 4,
  beam: 1.5,
  depth: 0.7,
  color: '#b8402c',
  trim: '#ece6da',
  inside: '#8a6a48',
  seats: 3,
  rowlocks: true,
  cabin: false,
  mast: 'none',
};

describe('a boat, made from numbers', () => {
  it('PUTS ITS SEATS EVENLY OVER ITS MIDDLE SEVEN TENTHS, one amidships when there is an odd number', () => {
    /* Three over seven tenths: a seat in the middle of each third of it, at -0.35 + 0.7/6, 0 and 0.35 - 0.7/6. */
    const [a, b, c] = seatPlaces(3);
    expect(a).toBeCloseTo(-0.23333, 4);
    expect(b).toBeCloseTo(0, 9);
    expect(c).toBeCloseTo(0.23333, 4);
  });

  it('IS NO BIGGER THAN ITS NUMBERS, which are what it rides and collides as', () => {
    const { positions } = boatMesh(look);
    let [wide, long, low, high] = [0, 0, 0, 0];
    for (let i = 0; i < positions.length; i += 3) {
      wide = Math.max(wide, Math.abs(positions[i] as number));
      low = Math.min(low, positions[i + 1] as number);
      high = Math.max(high, positions[i + 1] as number);
      long = Math.max(long, Math.abs(positions[i + 2] as number));
    }
    /* Half its beam and a gunwale's rail; half its length and the stem; the keel strip under it; the gunwale at the bow, 1.26 of its depth, and a rowlock. */
    expect(wide).toBeLessThan(0.75 + 0.045);
    expect(long).toBeLessThan(2 + 0.045);
    expect(low).toBeGreaterThan(-0.075);
    expect(high).toBeLessThan(0.7 * 1.26 + 0.11);
    expect(high).toBeGreaterThan(0.7);
  });

  it('BREAKS ITS MAST ON THE STUMP: every splinter above the break stands within the mast, not beside it', () => {
    const { positions } = boatMesh({
      ...look,
      length: 7,
      beam: 2.5,
      depth: 1.1,
      cabin: true,
      mast: 'broken',
    });
    /* The mast a third of the way back from the bow, six metres and a third whole and broken at 0.38 of that. */
    const [z, top, radius] = [(0.5 - 1 / 3) * 7, FLOOR * 1.1 + 6.3 * 0.38, 7 * 0.009];
    let [above, furthest] = [0, 0];
    for (let i = 0; i < positions.length; i += 3) {
      if ((positions[i + 1] as number) <= top + 1e-4) continue;
      above += 1;
      furthest = Math.max(
        furthest,
        Math.hypot(positions[i] as number, (positions[i + 2] as number) - z),
      );
    }
    expect(above).toBeGreaterThan(8);
    expect(furthest).toBeLessThanOrEqual(radius * 1.05);
  });
});
