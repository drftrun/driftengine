import { describe, expect, it } from 'vitest';
import { Camera } from '@driftengine/core';
import type { MirrorPlane, RendererApi } from '@driftengine/core';
import { Mirrors, facing, flatAxis, flatSide, together } from './mirrors.ts';
import type { FlatSide } from './mirrors.ts';

/** A placement: where it is, and how large it is drawn. */
const at = (x: number, y: number, z: number, scale = 1): Float32Array =>
  new Float32Array([scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, x, y, z, 1]);

const floor = (
  x: number,
  y: number,
  size: readonly [number, number, number] = [4, 0.2, 4],
  polish = 1,
) => {
  const side = flatSide(polish);
  expect(facing(at(x, y, 0), 0, size, 1, [0, 5, 5], side)).toBe(true);
  return side;
};

describe('a flat thing that shows the game itself', () => {
  it('is flat the thinnest way through it, a cube on top, and what is round nowhere', () => {
    expect(flatAxis('box', [4, 0.1, 6])).toBe(1);
    expect(flatAxis('box', [0.05, 2, 1])).toBe(0);
    expect(flatAxis('box', [2, 3, 0.05])).toBe(2);
    expect(flatAxis('box', [1, 1, 1])).toBe(1);
    expect(flatAxis('plane', [4, 1, 4])).toBe(1);
    expect(flatAxis('cylinder', [2, 9, 2])).toBe(1);
    expect(flatAxis('sphere', [1, 1, 1])).toBeNull();
  });

  it('IS SEEN ON THE SIDE THE EYE IS ON, at its surface and not its middle, however large it is drawn', () => {
    const side = flatSide();
    expect(facing(at(1, 2, 3, 2), 0, [4, 0.2, 6], 1, [0, 9, 0], side)).toBe(true);
    expect(side.normal).toEqual([0, 1, 0]);
    expect(side.point[1]).toBeCloseTo(2.2, 6);
    expect(side.reach).toBeCloseTo(Math.hypot(4, 6), 6);
    expect(facing(at(1, 2, 3, 2), 0, [4, 0.2, 6], 1, [0, -9, 0], side)).toBe(true);
    expect(side.normal[1]).toBe(-1);
    expect(side.point[1]).toBeCloseTo(1.8, 6);
    /* From inside it neither side is seen. */
    expect(facing(at(1, 2, 3, 2), 0, [4, 0.2, 6], 1, [0, 2.1, 0], side)).toBe(false);
  });

  it('lies in one plane with whatever is level with it and faces as it does', () => {
    expect(together(floor(0, 1), floor(40, 1))).toBe(true);
    expect(together(floor(0, 1), floor(0, 1.01))).toBe(false);
    const wall = flatSide();
    facing(at(0, 1, 0), 0, [4, 4, 0.2], 2, [0, 5, 5], wall);
    expect(together(floor(0, 1), wall)).toBe(false);
  });

  it('IS DRAWN ONCE FOR EVERYTHING IN ITS PLANE, the largest first, and no more than there may be', () => {
    const drawn: MirrorPlane[] = [];
    let made = 0;
    const renderer = {
      createMirror: () => ({ n: (made += 1) }),
      drawMirror: (_: unknown, __: unknown, plane: MirrorPlane) => {
        drawn.push({ point: [...plane.point], normal: [...plane.normal] } as MirrorPlane);
        return true;
      },
      disposeMirror: () => undefined,
    } as unknown as RendererApi;
    const camera = new Camera();
    camera.position[1] = 5;
    camera.position[2] = 5;
    camera.lookAt(0, 0, 0);
    camera.updateMatrices(1.6);
    const mirrors = new Mirrors(renderer, { most: 1, resolution: 0.5 });
    const ask = (): FlatSide[] => {
      const sides = [floor(0, 2, [0.4, 0.1, 0.4]), floor(0, 0), floor(3, 0)];
      for (const side of sides) mirrors.ask(side);
      mirrors.draw(camera, [0, 0, 0], () => undefined);
      return sides;
    };
    const [shelf, near, far] = ask();
    expect(drawn).toHaveLength(1);
    expect(drawn[0]?.point[1]).toBeCloseTo(0.1, 6);
    expect(near?.shown).not.toBeNull();
    expect(far?.shown, 'a second tile of the same floor').toBe(near?.shown);
    expect(shelf?.shown, 'one more than there may be').toBeNull();
    /* And the mirror is kept from frame to frame. */
    ask();
    expect([drawn.length, made]).toEqual([2, 1]);
    /* A looking glass goes before a larger floor that is hardly wet. */
    const [glass, street] = [floor(0, 2, [2, 0.1, 2]), floor(0, 0, [4, 0.2, 4], 0.05)];
    for (const side of [street, glass]) mirrors.ask(side);
    mirrors.draw(camera, [0, 0, 0], () => undefined);
    expect([glass.shown !== null, street.shown]).toEqual([true, null]);
  });
});
