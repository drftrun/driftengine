import { expect, test } from 'vitest';
import { TouchButtons } from './touchButtons.ts';
import type { TouchButtonsOptions } from './touchButtons.ts';
import type { InputCallbacks, InputSource, TouchPoint } from './input.ts';

/** A stand-in for the browser: the subscription and the surface's box, 800 by 600 at the origin. */
function harness(options: TouchButtonsOptions): {
  buttons: TouchButtons;
  start: (id: number, x: number, y: number) => TouchPoint;
  move: (point: TouchPoint, x: number, y: number) => void;
  end: (point: TouchPoint) => void;
} {
  const callbacks: InputCallbacks[] = [];
  const element = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
  } as unknown as HTMLElement;
  const input = {
    target: element,
    subscribe: (c: InputCallbacks) => {
      callbacks.push(c);
      return () => {};
    },
  } as unknown as InputSource;
  const buttons = new TouchButtons(input, options);
  return {
    buttons,
    start: (id, x, y) => {
      const point: TouchPoint = { id, x, y, startX: x, startY: y, startTime: 0 };
      for (const c of callbacks) c.onTouchStart?.(point);
      return point;
    },
    move: (point, x, y) => {
      point.x = x;
      point.y = y;
      for (const c of callbacks) c.onTouchMove?.(point);
    },
    end: (point) => {
      for (const c of callbacks) c.onTouchEnd?.(point, 50);
    },
  };
}

/*
 * Two buttons side by side on the right: radius 0.08 of the shorter side, 48 px, centres 108 px apart. Reached at 1.25
 * times the radius, 60 px each, so a thumb 54 px from both presses both, and one 40 px from the first presses it alone.
 */
const PAIR: TouchButtonsOptions = {
  stickZone: { left: 0, top: 0, right: 0.5, bottom: 1 },
  buttons: [
    { x: 0.7, y: 0.5, radius: 0.08 },
    { x: 0.835, y: 0.5, radius: 0.08 },
    { x: 0.7, y: 0.8, radius: 0.08, presses: [0, 1] },
  ],
};

test('A THUMB BETWEEN TWO BUTTONS PRESSES BOTH, and one nearer the first presses it alone', () => {
  const h = harness(PAIR);
  const between = h.start(1, 614, 300);
  expect(Array.from(h.buttons.held)).toEqual([1, 1, 0]);
  h.end(between);
  expect(Array.from(h.buttons.held)).toEqual([0, 0, 0]);
  h.start(2, 600, 300);
  expect(Array.from(h.buttons.held)).toEqual([1, 0, 0]);
});

test('A TAP SHORTER THAN A STEP IS STILL LATCHED until it is taken', () => {
  const h = harness(PAIR);
  const tap = h.start(1, 560, 300);
  h.end(tap);
  /* Down and up again between two steps: held says nothing, the latch says it happened. */
  expect(h.buttons.held[0]).toBe(0);
  expect(h.buttons.pressed[0]).toBe(1);
  h.buttons.take();
  expect(h.buttons.pressed[0]).toBe(0);
});

test('EVERY FINGER COUNTS: a button held by two is held until both leave', () => {
  const h = harness(PAIR);
  const one = h.start(1, 560, 300);
  const two = h.start(2, 570, 300);
  h.end(one);
  expect(h.buttons.held[0]).toBe(1);
  h.end(two);
  expect(h.buttons.held[0]).toBe(0);
});

test('a combination presses what it names, and itself', () => {
  const h = harness(PAIR);
  h.start(1, 560, 480);
  expect(Array.from(h.buttons.held)).toEqual([1, 1, 1]);
});

test('a thumb that slides across presses what it reaches and lets go of what it leaves', () => {
  const h = harness(PAIR);
  const thumb = h.start(1, 560, 300);
  h.buttons.take();
  h.move(thumb, 668, 300);
  expect(Array.from(h.buttons.held)).toEqual([0, 1, 0]);
  expect(Array.from(h.buttons.pressed)).toEqual([0, 1, 0]);
});

test('THE STICK FLOATS: placed where a thumb lands in its zone, and moved by how far it goes from there', () => {
  const h = harness({ ...PAIR, stickRadiusPx: 40, stickDeadzone: 0 });
  const thumb = h.start(1, 200, 300);
  h.move(thumb, 220, 300);
  expect(h.buttons.moveX).toBeCloseTo(0.5, 5);
  h.move(thumb, 300, 260);
  expect(Math.hypot(h.buttons.moveX, h.buttons.moveY)).toBeCloseTo(1, 5);
  h.end(thumb);
  expect(h.buttons.moveX).toBe(0);
  /* A second thumb in the zone while one steers is not a second stick. */
  h.start(2, 100, 300);
  const another = h.start(3, 120, 300);
  h.move(another, 200, 300);
  expect(h.buttons.moveX).toBe(0);
});

test('nothing is drawn until the screen is touched', () => {
  const h = harness(PAIR);
  let told = 0;
  h.buttons.onFirstTouch = (): void => {
    told += 1;
  };
  expect(h.buttons.touched).toBe(false);
  h.start(1, 10, 10);
  h.start(2, 20, 20);
  expect(h.buttons.touched).toBe(true);
  expect(told).toBe(1);
});
