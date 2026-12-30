import { expect, test } from 'vitest';
import { BODY_STATIC, PhysicsWorld, boxShape } from '@driftengine/physics';
import { Debris } from './debris.ts';
import { asksWorld } from './surfaceAsk.ts';
import type { SurfaceAsk } from './surfaceAsk.ts';
import { Swarm } from './swarm.ts';

const DT = 1 / 60;
/** A room of eight by eight by three with a table in it. */
function room(): SurfaceAsk {
  const world = new PhysicsWorld();
  const box = (x: number, y: number, z: number, a: number, b: number, c: number): number =>
    world.addBody({ type: BODY_STATIC, shape: boxShape(a, b, c), x, y, z });
  box(0, -0.5, 0, 5, 0.5, 5);
  box(0, 3.5, 0, 5, 0.5, 5);
  for (const s of [-1, 1]) {
    box(s * 4.5, 1.5, 0, 0.5, 2.5, 5);
    box(0, 1.5, s * 4.5, 5, 2.5, 0.5);
  }
  box(0, 0.4, 0, 0.6, 0.4, 0.6);
  return asksWorld(world);
}
const at = ({ data }: { data: { models: Float32Array } }, i: number): [number, number, number] => [
  data.models[i * 16 + 12]!,
  data.models[i * 16 + 13]!,
  data.models[i * 16 + 14]!,
];

test('DEBRIS FALLS, BOUNCES AND LIES, on the table or beside it, and none goes through anything', () => {
  const debris = new Debris({ most: 200, asks: room() });
  debris.throw({
    at: [0, 1.4, 0],
    speed: 4.4,
    spread: 90,
    count: 200,
    size: [0.01, 0.05],
    seed: 4,
  });
  let highest = 0;
  for (let i = 0; i < 600; i += 1) {
    debris.step(DT);
    for (let k = 0; k < 200; k += 1) {
      const [x, y, z] = at(debris, k);
      expect(
        Math.abs(x) < 4.01 && Math.abs(z) < 4.01 && y > -0.001 && y < 3.001,
        `${x} ${y} ${z}`,
      ).toBe(true);
      highest = Math.max(highest, y);
    }
  }
  expect(highest).toBeGreaterThan(2);
  expect(debris.moving).toBe(0);
  const heights = Array.from({ length: 200 }, (_, k) => at(debris, k)[1]);
  expect(heights.filter((y) => y > 0.79 && y < 0.86).length).toBeGreaterThan(3);
  expect(heights.filter((y) => y < 0.06).length).toBeGreaterThan(120);
  /* Once they lie there is nothing to send. */
  expect(debris.step(DT)).toBe(false);
});

test('they are gone after their time, the oldest makes room, and the same throw is the same debris', () => {
  const thrown = { at: [0, 1.5, 0], speed: 3, count: 30, size: [0.02, 0.02], seed: 9 } as const;
  const [a, b] = [
    new Debris({ most: 50, asks: room(), liesSec: 1 }),
    new Debris({ most: 50, asks: room(), liesSec: 1 }),
  ];
  for (const one of [a, b]) {
    one.throw(thrown);
    for (let i = 0; i < 90; i += 1) one.step(DT);
  }
  expect(a.data.models).toEqual(b.data.models);
  a.throw({ ...thrown, seed: 10 });
  expect(a.data.count).toBe(50);
  for (let i = 0; i < 900; i += 1) a.step(DT);
  expect([...a.data.models.filter((_, i) => i % 16 < 12)].every((x) => x === 0)).toBe(true);
});

test('A SWARM KEEPS TO WHAT IT IS ON: over the floor, up the walls and round the table’s edge, each a hair off a surface and none inside', () => {
  const asks = room();
  const swarm = new Swarm({ count: 120, asks, seed: 3, speed: 1.5, size: 0.06, strays: 0.3 });
  swarm.release([1.5, 1, 1.5], 0.8);
  expect(swarm.data.count).toBe(120);
  const [on, went] = [new Set<string>(), new Set<number>()];
  /* A little off each surface, as far as it may be. */
  const off = (x: number, y: number, z: number): number => {
    const inRoom = [4 - Math.abs(x), 4 - Math.abs(z), y, 3 - y];
    const out = Math.max(Math.abs(x) - 0.6, Math.abs(z) - 0.6, y - 0.8);
    return Math.min(...inRoom, Math.abs(out));
  };
  for (let i = 0; i < 2400; i += 1) {
    swarm.step(DT);
    if (i % 10 !== 0) continue;
    for (let k = 0; k < 120; k += 1) {
      const [x, y, z] = at(swarm, k);
      expect(off(x, y, z), `${k}: ${x} ${y} ${z}`).toBeLessThan(0.02);
      const [ux, uy, uz] = [4, 5, 6].map((n) => swarm.data.models[k * 16 + n]! / 0.06) as [
        number,
        number,
        number,
      ];
      on.add([ux, uy, uz].map((n) => Math.round(n) + 0).join());
      if (y > 1) went.add(k);
    }
  }
  /* The floor, all four walls and the ceiling. */
  expect([...on].sort()).toEqual(['-1,0,0', '0,-1,0', '0,0,-1', '0,0,1', '0,1,0', '1,0,0']);
  expect(went.size).toBeGreaterThan(20);
});

test('they come to what draws them and get away from who comes near', () => {
  const swarm = new Swarm({
    count: 60,
    asks: room(),
    seed: 5,
    speed: 1.2,
    strays: 0.2,
    flees: 1.5,
  });
  swarm.release([2, 1, 2], 1);
  const mean = (x: number, z: number): number =>
    Array.from({ length: 60 }, (_, k) => at(swarm, k)).reduce(
      (sum, [a, , c]) => sum + Math.hypot(a - x, c - z) / 60,
      0,
    );
  const before = mean(-3, -3);
  swarm.toward = [-3, 0, -3];
  for (let i = 0; i < 900; i += 1) swarm.step(DT);
  expect(mean(-3, -3)).toBeLessThan(before * 0.35);
  swarm.toward = null;
  swarm.from = [-3, 0, -3];
  for (let i = 0; i < 240; i += 1) swarm.step(DT);
  expect(mean(-3, -3)).toBeGreaterThan(1);
});
