import { expect, it } from 'vitest';
import { SIDES, seen } from './compass.ts';
import { Eye } from './eye.ts';

const settle = (eye: Eye): void => {
  for (let i = 0; i < 60; i += 1) eye.update(1 / 30);
};

it('A PRESS ON AN END OF THE COMPASS STANDS ON THAT SIDE, with that end towards whoever looks', () => {
  for (const side of SIDES) {
    const eye = new Eye();
    eye.focus.splice(0, 3, 0, 0, 0);
    eye.swingTo(side.yaw ?? eye.yaw, side.pitch);
    settle(eye);
    const at = eye.position;
    const along = side.axis.reduce((sum, one, i) => sum + one * (at[i] as number), 0);
    expect(along, side.name).toBeGreaterThan(eye.distance * 0.999);
    const [x, y, near] = seen(side.axis, eye.yaw, eye.pitch);
    expect(Math.hypot(x, y), side.name).toBeLessThan(0.02);
    expect(near, side.name).toBeGreaterThan(0.99);
  }
});

it('goes round the short way, however often it has been round already', () => {
  const eye = new Eye();
  eye.yaw = 3 + 8 * Math.PI;
  eye.swingTo(-3, 0);
  settle(eye);
  expect(eye.yaw - (3 + 8 * Math.PI)).toBeCloseTo(2 * Math.PI - 6, 6);
});

it('from the front the right is right and up is up', () => {
  expect(seen([1, 0, 0], 0, 0)[0]).toBeCloseTo(1, 9);
  expect(seen([0, 1, 0], 0, 0)[1]).toBeCloseTo(1, 9);
  expect(seen([0, 0, 1], 0, 0)[2]).toBeCloseTo(1, 9);
  /* From above, the far side of the ground is up in the picture. */
  expect(seen([0, 0, -1], 0, -Math.PI / 2)[1]).toBeCloseTo(1, 9);
});

it('a hand on the view ends what it was on its way to', () => {
  const eye = new Eye();
  eye.swingTo(2, 0);
  eye.goTo([50, 0, 0], 4);
  eye.look(10, 0);
  const at = eye.position;
  settle(eye);
  expect(eye.position).toEqual(at);
});
