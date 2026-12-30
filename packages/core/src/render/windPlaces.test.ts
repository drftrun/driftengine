import { expect, test } from 'vitest';
import { WIND_PLACES } from './shaders/windPlaces.ts';
import { createWindField } from './windField.ts';
import { MOST_SHELTERS, WindPlaces } from './windPlaces.ts';

const blowing = (x: number, z: number, driftX = 0, driftZ = 0) =>
  Object.assign(createWindField(), {
    velocityX: x,
    velocityZ: z,
    speed: Math.hypot(x, z),
    driftX,
    driftZ,
  });
/** A wall ten metres long across the wind, three high. */
const WALL = { box: [-0.2, 0, -5, 0.2, 3, 5] };

test('BEHIND A WALL IT IS STILL, before it and past its end it blows, over it as well, and a long way behind it comes back', () => {
  const places = new WindPlaces({ gusts: 0, shelters: [WALL] });
  places.follow(blowing(8, 0));
  const share = (x: number, y = 1, z = 0): number => places.shareAt(x, y, z);
  expect(share(1.5)).toBeCloseTo(0.15, 5);
  expect([share(-3), share(1.5, 1, 9), share(1.5, 5)]).toEqual([1, 1, 1]);
  expect(share(20)).toBeGreaterThan(share(8));
  expect(share(40)).toBe(1);
  /* It turns, and what was the lee is open. */
  places.follow(blowing(-8, 0));
  expect([share(1.5), share(-1.5) < 0.2]).toEqual([1, true]);
  places.follow(blowing(0, 8));
  expect([share(1.5), share(0, 1, 7) < 0.2]).toEqual([1, true]);
});

test('GUSTS GO WITH THE WIND: what is here now is as much further on as the wind has gone, and on the whole there is no more of it', () => {
  const places = new WindPlaces({ gusts: 0.5 });
  places.follow(blowing(6, 2, 100, 40));
  const here = [0, 30, 60, 90].map((x) => places.shareAt(x, 1, 0));
  expect(Math.max(...here) - Math.min(...here)).toBeGreaterThan(0.3);
  places.follow(blowing(6, 2, 112, 44));
  expect([0, 30, 60, 90].map((x) => places.shareAt(x + 12, 1, 4))).toEqual(
    here.map((is) => expect.closeTo(is, 9)),
  );
  let sum = 0;
  for (let i = 0; i < 40_000; i += 1)
    sum += places.shareAt((i % 200) * 5.3, 1, Math.floor(i / 200) * 5.3);
  expect(sum / 40_000).toBeCloseTo(1, 1);
});

test('RULES AND PICTURE HAVE THE SAME WIND: the shader’s arithmetic answers what `shareAt` does', () => {
  const places = new WindPlaces({
    gusts: 0.4,
    shelters: [WALL, { box: [4, 0, -8, 9, 1.2, -7], takes: 0.5 }, { box: [-20, 1, 6, -16, 8, 12] }],
  });
  const wind = blowing(5, 3.4, 71.3, -22.8);
  places.follow(wind);
  const long = Math.hypot(5, 3.4);
  const shader = shaderShare(places.packed, [5 / long, 3.4 / long]);
  let lee = 0;
  for (let i = 0; i < 4000; i += 1) {
    const at = [
      ((i * 0.618) % 1) * 60 - 30,
      ((i * 0.381) % 1) * 9,
      ((i * 0.7549) % 1) * 60 - 30,
    ] as const;
    const share = places.shareAt(...at);
    if (share < 0.4) lee += 1;
    expect(shader(at)).toBeCloseTo(share, 6);
  }
  expect(lee).toBeGreaterThan(50);
});

test('of more than eight the nearest are taken, in the order they were given', () => {
  const shelters = Array.from({ length: 30 }, (_, i) => ({
    box: [i * 20, 0, -2, i * 20 + 1, 3, 2],
  }));
  const places = new WindPlaces({ shelters });
  places.follow(blowing(5, 0), 300, 0);
  expect(places.packed[3]).toBe(MOST_SHELTERS);
  expect(Array.from({ length: MOST_SHELTERS }, (_, i) => places.packed[4 + i * 8])).toEqual(
    [220, 240, 260, 280, 300, 320, 340, 360].map((x) => x + 0.5),
  );
});

/** The shader's own text, run here: GLSL that is JavaScript but for its types and its vectors. */
function shaderShare(
  packed: Float32Array,
  direction: readonly [number, number],
): (at: readonly [number, number, number]) => number {
  const body = WIND_PLACES.slice(WIND_PLACES.indexOf('{') + 1, WIND_PLACES.lastIndexOf('}'))
    .replace(/vec2 q = at\.xz - head\.xy;/, 'let q = V2(at.x - head.x, at.z - head.y);')
    .replace(/vec2 from = at\.xz - a\.xy;/, 'let from = V2(at.x - a.x, at.z - a.y);')
    .replace(/\b(?:float|int|vec2|vec4) (?=\w+ =)/g, 'let ')
    .replace(/int\(([^)]*)\)/g, 'Math.trunc($1)')
    .replace(/\b(sin|abs|max)\(/g, 'Math.$1(');
  const v = (list: ArrayLike<number>) => ({ x: list[0], y: list[1], z: list[2], w: list[3] });
  const run = new Function(
    'at',
    'uWindPlaces',
    'uWindDirection',
    'V2',
    'dot',
    'smoothstep',
    body,
  ) as (...args: unknown[]) => number;
  const uniform = Array.from({ length: packed.length / 4 }, (_, i) =>
    v(packed.subarray(i * 4, i * 4 + 4)),
  );
  const smoothstep = (a: number, b: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const dot = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
    a.x * b.x + a.y * b.y;
  return (at) =>
    run(
      v(at),
      uniform,
      { x: direction[0], y: direction[1] },
      (x: number, y: number) => ({ x, y }),
      dot,
      smoothstep,
    );
}
