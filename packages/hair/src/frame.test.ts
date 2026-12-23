import { createEnvironment } from '@driftengine/core';
import type { Environment } from '@driftengine/core';
import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { HairFrame } from './frame.ts';
import { FRAME, LAMP_FLOATS } from './shaders/shared.ts';

const HEAD = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** An eye four metres before the head, with a view 90 degrees high. */
function eye(): { view: mat4; projection: mat4; position: number[] } {
  const [view, projection] = [mat4.create(), mat4.create()];
  mat4.lookAt(view, [0, 0, 4], [0, 0, 0], [0, 1, 0]);
  mat4.perspective(projection, Math.PI / 2, 1, 0.1, 100);
  return { view, projection, position: [0, 0, 4] };
}
/** Lamps there, each so strong and reaching ten metres. */
function lit(
  lamps: readonly (readonly [x: number, y: number, z: number, strong: number])[],
): Environment {
  const env = createEnvironment();
  env.lightCount = lamps.length;
  lamps.forEach(([x, y, z, strong], i) => {
    env.lightPositions.set([x, y, z], i * 3);
    env.lightColors.set([strong, strong, strong], i * 3);
    env.lightRadii[i] = 10;
    env.lightWeights[i] = 1;
  });
  return env;
}

describe('a frame of hair', () => {
  it('KNOWS HOW LARGE A PIXEL IS WHERE THE HEAD IS', () => {
    const frame = new HairFrame();
    frame.see(eye(), HEAD, 1000);
    /* Ninety degrees high, four metres off: eight metres of picture in a thousand pixels. */
    expect(frame.pixel).toBeCloseTo(0.008, 6);
  });

  it('PUTS THE STRONGEST LAMPS FIRST, since three are asked about by themselves, and leaves out what does not reach', () => {
    const frame = new HairFrame();
    frame.see(eye(), HEAD, 1000);
    /* A weak one near, a strong one far, one that is out of reach, and one between: 1 * 0.81, 4 * 0.25, none, 2 * 0.49. */
    frame.light(
      lit([
        [1, 0, 0, 1],
        [0, 5, 0, 4],
        [0, 0, -20, 50],
        [0, 0, 3, 2],
      ]),
      'shaped',
    );
    expect(frame.floats[FRAME.sun + 3]).toBe(3);
    const strong = [0, 1, 2].map((k) => frame.lampFloats[k * LAMP_FLOATS + 4]);
    expect(strong).toEqual([4, 2, 1]);
  });

  it('ASKS AGAIN HOW LIGHT COMES THROUGH WHERE A LIGHT OR THE HEAD HAS TURNED, and not where they have not', () => {
    const frame = new HairFrame();
    const env = lit([[3, 0, 0, 1]]);
    env.directionalDir = [0, 1, 0];
    const turned = (angle: number): boolean => {
      const head = new Float32Array(mat4.fromZRotation(mat4.create(), angle));
      frame.see(eye(), head, 1000);
      frame.light(env, 'shaped');
      return frame.hasTurned();
    };
    expect([turned(0), turned(0), turned(0.005), turned(0.05), turned(0.05)]).toEqual([
      true,
      false,
      false,
      true,
      false,
    ]);
    env.lightPositions[1] = 0.5;
    expect(turned(0.05)).toBe(true);
  });

  it('tells what is solid on the head, however the head stands and whatever size it is', () => {
    const frame = new HairFrame();
    /* Twice as large, turned a quarter about the way up, and a metre up. */
    const head = new Float32Array([0, 0, -2, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 1, 0, 1]);
    frame.see(eye(), head, 1000);
    expect(frame.solids([0, 1, -2, 0, 3, 0, 0.5])).toBe(1);
    const at = [...frame.floats.subarray(FRAME.solids, FRAME.solids + 8)].map(
      (v) => Math.round(v * 1e6) / 1e6 + 0,
    );
    /* Two behind it in the world is one along its own x; two above is one up its own y. And half as large as it was. */
    expect(at.slice(0, 7)).toEqual([1, 0, 0, 0.25, 0, 1, 0]);
  });

  it('has a box about all of the hair, with air on every side', () => {
    const frame = new HairFrame();
    frame.bound(new Float32Array([-0.1, 0, 0, 0.1, 0.4, 0.05]), 0.02);
    const [x, y, z, cell] = frame.floats.subarray(FRAME.low, FRAME.low + 4) as unknown as [
      number,
      number,
      number,
      number,
    ];
    /* The longest way is 40 cm and two to each side, in 60 of 64 cells. */
    expect(cell).toBeCloseTo(0.44 / 60, 6);
    expect(y).toBeLessThan(-0.02 - cell);
    expect(y + cell * 64).toBeGreaterThan(0.42 + cell);
    expect(x + cell * 32).toBeCloseTo(0, 6);
    expect(z + cell * 32).toBeCloseTo(0.025, 6);
  });
});
