import { describe, expect, it } from 'vitest';
import { otherBody } from './sameBody.ts';

/** Hips at a metre, a thigh of 0.45, a shin of 0.4 and a toe of 2 cm, each a joint under the one before. */
const legs = ({ size = 1, shin = 0.4, toe = 0.02, last = 'toe' } = {}) => {
  const at = [
    [0, size, 0],
    [0, 0.55 * size, 0],
    [0, (0.55 - shin) * size, 0],
    [0, (0.55 - shin) * size, toe * size],
  ];
  return {
    joints: ['hips', 'thigh', 'shin', last].map((name, i) => ({ name, parent: i - 1 })),
    /* Nothing is turned, so where it was built is taken off again and no more. */
    inverseBind: new Float32Array(
      at.flatMap(([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x!, -y!, -z!, 1]),
    ),
  };
};

describe('A MOVEMENT IS PLAYED BY THE BODY IT WAS MADE FOR', () => {
  it('says nothing of the same body, however its joints are counted', () => {
    expect(otherBody(legs(), legs())).toBeNull();
    /* A millimetre of a bone of 45 cm is how a file rounds it. */
    expect(otherBody(legs({ size: 1.002 }), legs())).toBeNull();
  });

  it('names how much smaller the one is that it was made for', () => {
    const told = otherBody(legs({ size: 0.86 }), legs());
    expect(told?.size).toBeCloseTo(0.86, 3);
    expect(told?.says).toContain('14% smaller');
  });

  it('names the bone that is of another length where the whole is not', () => {
    const told = otherBody(legs({ shin: 0.44 }), legs());
    expect(told?.worst?.joint).toBe('shin');
    expect(told?.worst?.made).toBeCloseTo(0.44, 5);
    expect(told?.worst?.plays).toBeCloseTo(0.4, 5);
    expect(told?.says).toContain('shin');
    expect(told?.says).toContain('44.0 cm');
    expect(told?.says).toContain('40.0 cm');
  });

  it('lets a bone be short by what nobody sees: two centimetres of toe may be off by a millimetre', () => {
    expect(otherBody(legs({ toe: 0.021 }), legs())).toBeNull();
  });

  it('counts joints by their names, and says which the player has not', () => {
    const told = otherBody(legs({ last: 'claw' }), legs());
    expect(told?.missing).toEqual(['claw']);
    expect(told?.says).toContain('claw');
  });
});
