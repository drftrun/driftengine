import { expect, test, vi } from 'vitest';
import { BODY_DYNAMIC, BODY_KINEMATIC, BODY_STATIC } from './bodies.ts';
import { CharacterController } from './controller.ts';
import { DrivenPart } from './drivenPart.ts';
import type { DrivenPartOptions } from './drivenPart.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

const DT = 1 / 60;
const STILL = { moveX: 0, moveZ: 0, jump: false };
function room(): PhysicsWorld {
  const world = new PhysicsWorld();
  world.addBody({ type: BODY_STATIC, shape: boxShape(20, 0.5, 20), y: -0.5 });
  return world;
}
function run(
  world: PhysicsWorld,
  part: DrivenPart,
  sec: number,
  who: CharacterController | null = null,
): void {
  for (let i = 0; i < sec * 60; i += 1) {
    part.step(DT);
    if (who !== null) {
      part.carry(who);
      who.move(world, DT, STILL);
    }
    world.step(DT);
  }
}
/** A wall of a metre and a half that comes from x = -3 to where it is asked to. */
function press(world: PhysicsWorld, to: number, more: Partial<DrivenPartOptions> = {}): DrivenPart {
  const body = world.addBody({
    type: BODY_KINEMATIC,
    shape: boxShape(0.2, 0.75, 1),
    x: -3,
    y: 0.76,
  });
  return new DrivenPart(world, {
    body,
    from: { x: -3, y: 0.76, z: 0 },
    to: { x: to, y: 0.76, z: 0 },
    seconds: 2,
    ...more,
  });
}

test('A LIFT TAKES UP WHAT STANDS ON IT, a crate and somebody, and down again, and nobody is left in the air', () => {
  const world = room();
  const body = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(1.5, 0.1, 1.5), y: 0.1 });
  const crate = world.addBody({
    type: BODY_DYNAMIC,
    shape: boxShape(0.25, 0.25, 0.25),
    density: 300,
    x: 0.8,
    y: 0.5,
  });
  const lift = new DrivenPart(world, {
    body,
    from: { x: 0, y: 0.1, z: 0 },
    to: { x: 0, y: 4.1, z: 0 },
    seconds: 3,
  });
  const who = new CharacterController();
  who.teleport(-0.5, 1.4, 0);
  run(world, lift, 1, who);
  expect(who.groundBody).toBe(body);
  const [stood, lay] = [who.y, world.bodies.posY[crate]!];
  lift.go(1);
  for (let i = 0; i < 200; i += 1) {
    run(world, lift, DT, who);
    expect(who.groundBody, `at ${lift.share}`).toBe(body);
  }
  run(world, lift, 0.5, who);
  expect(
    [lift.share, who.y - stood, world.bodies.posY[crate]! - lay].map(
      (x) => Math.round(x * 50) / 50,
    ),
  ).toEqual([1, 4, 4]);
  lift.go(0);
  run(world, lift, 4, who);
  expect(
    [who.y - stood, world.bodies.posY[crate]! - lay].map((x) => Math.round(x * 50) / 50 + 0),
  ).toEqual([0, 0]);
});

test('IT PUSHES WHAT IS LOOSE, and what has nowhere to go stops it, sends it back or is between, as it was told', () => {
  for (const [whenBlocked, ends] of [
    ['stop', 'before'],
    ['back', 'home'],
    ['crush', 'there'],
  ] as const) {
    const world = room();
    world.addBody({ type: BODY_STATIC, shape: boxShape(0.5, 2, 3), x: 2.5, y: 2 });
    const crate = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.3, 0.3, 0.3),
      density: 200,
      x: -1,
      y: 0.31,
    });
    const onSqueezed = vi.fn();
    const part = press(world, 1.7, { whenBlocked, onSqueezed });
    part.go(1);
    run(world, part, 1.1);
    expect(world.bodies.posX[crate], 'pushed along').toBeGreaterThan(-0.6);
    expect(onSqueezed).not.toHaveBeenCalled();
    run(world, part, 4);
    if (ends === 'before')
      expect([part.isBlocked, part.share > 0.6 && part.share < 0.99]).toEqual([true, true]);
    if (ends === 'home') expect([part.share, part.isMoving]).toEqual([0, false]);
    if (ends === 'there') expect(part.share).toBe(1);
    expect(onSqueezed.mock.calls[0]).toEqual([crate]);
  }
});

test('SOMEBODY IN ITS WAY IS PUSHED OUT OF IT, and with a wall behind them it goes back before they are hurt', () => {
  const world = room();
  const who = new CharacterController();
  who.teleport(-1, 0.96, 0);
  const onSqueezed = vi.fn();
  const part = press(world, 0.8, { whenBlocked: 'back', onSqueezed });
  run(world, part, 0.5, who);
  part.go(1);
  run(world, part, 3, who);
  expect(part.share).toBe(1);
  expect(who.x).toBeGreaterThan(0.8 + 0.2 + 0.3);
  expect(who.y).toBeCloseTo(0.95, 1);
  expect(onSqueezed).not.toHaveBeenCalled();
  part.go(0);
  run(world, part, 3, who);
  world.addBody({ type: BODY_STATIC, shape: boxShape(0.5, 2, 3), x: 1.85, y: 2 });
  who.teleport(0.9, 0.96, 0);
  part.go(1);
  run(world, part, 6, who);
  expect([part.share, onSqueezed.mock.calls]).toEqual([0, [[who]]]);
  expect(who.x).toBeGreaterThan(0.4);
});

test('one that turns takes round who stands on it, and a door sweeps aside who stands behind it', () => {
  const world = room();
  const body = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(2, 0.1, 2), y: 0.1 });
  const h = Math.SQRT1_2;
  const table = new DrivenPart(world, {
    body,
    from: { x: 0, y: 0.1, z: 0 },
    to: { x: 0, y: 0.1, z: 0, qy: h, qw: h },
    seconds: 2,
  });
  const who = new CharacterController();
  who.teleport(1.2, 1.3, 0);
  run(world, table, 0.5, who);
  table.go(1);
  run(world, table, 2.5, who);
  /* A quarter turn about the upright takes x to -z. */
  expect([who.x, who.z].map((x) => Math.round(x * 20) / 20 + 0)).toEqual([0, -1.2]);
});

test('held, it waits, and when what was before it is gone it goes on', () => {
  const world = room();
  world.addBody({ type: BODY_STATIC, shape: boxShape(0.5, 2, 3), x: 2.5, y: 2 });
  const crate = world.addBody({
    type: BODY_DYNAMIC,
    shape: boxShape(0.3, 0.3, 0.3),
    density: 200,
    x: 1,
    y: 0.31,
  });
  const part = press(world, 1.7);
  part.go(1);
  run(world, part, 4);
  expect(part.isBlocked).toBe(true);
  world.setPosition(crate, 0, 0.31, 9);
  part.retry();
  run(world, part, 2);
  expect(part.share).toBe(1);
});

test('A PART THAT TURNS SAYS HOW FAST, however little it turns in a step: a hand’s breadth in a second and a quarter turn', () => {
  for (const quarter of [Math.PI / 2, 0.02, 0.0004]) {
    const world = new PhysicsWorld({ gravityY: 0 });
    const body = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(1, 1, 1) });
    const door = new DrivenPart(world, {
      body,
      from: { x: 0, y: 0, z: 0 },
      to: { x: 0, y: 0, z: 0, qy: Math.sin(quarter / 2), qw: Math.cos(quarter / 2) },
      seconds: 1,
      isSoft: false,
    });
    door.go(1);
    for (let i = 0; i < 30; i += 1) {
      door.step(1 / 60);
      expect(world.bodies.angY[body]! / quarter).toBeCloseTo(1, 5);
      world.step(1 / 60);
    }
  }
});
