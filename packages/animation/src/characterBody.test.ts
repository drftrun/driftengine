import {
  BODY_STATIC,
  DollStates,
  PhysicsWorld,
  boxShape,
  ragdollFromBones,
} from '@driftengine/core';
import type { Ragdoll } from '@driftengine/core';
import { describe, expect, it } from 'vitest';

import { CharacterBody } from './characterBody.ts';
import type { CharacterBodyOptions } from './characterBody.ts';
import { JointFollowers } from './followers.ts';
import { JointLimits } from './limits.ts';
import { createPose, restPose } from './pose.ts';
import type { Pose } from './pose.ts';
import { Skeleton } from './skeleton.ts';
import { BodyTouch } from './touch/bodyTouch.ts';
import { bakeSolid } from './touch/solid.ts';
import { boxes } from './touch/fixture.ts';

/** Somebody of a dozen joints who looks along +z, with arms out to their sides: what each hangs from, and where it is from that. */
const PERSON = [
  ['hips', -1, 0, 1, 0],
  ['chest', 0, 0, 0.4, 0],
  ['head', 1, 0, 0.3, 0],
  ['upperArm', 1, 0.2, 0, 0],
  ['forearm', 3, 0.3, 0, 0],
  ['hand', 4, 0.3, 0, 0],
  ['thigh', 0, 0.1, -0.05, 0],
  ['shin', 6, 0, -0.45, 0],
  ['foot', 7, 0, -0.45, 0],
  ['otherThigh', 0, -0.1, -0.05, 0],
  ['otherShin', 9, 0, -0.45, 0],
  ['otherFoot', 10, 0, -0.45, 0],
] as const;
const N = PERSON.length;
const at = (name: (typeof PERSON)[number][0]): number => PERSON.findIndex(([n]) => n === name);
const JOINTS = PERSON.map(([name, parent]) => ({ name, parent }));
const REST: Pose = createPose(N);
restPose(N, REST);
PERSON.forEach(([, , x, y, z], j) => REST.translation.set([x, y, z], j * 3));
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Where they stand: a place and a turn about the vertical. */
const stood = (x = 0, z = 0, yaw = 0): number[] => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 0, z, 1];
};
const skeletonOf = (): Skeleton =>
  new Skeleton(JOINTS, new Float32Array(Array.from({ length: N }, () => IDENTITY).flat()));
const LIMBS = {
  hand: { root: 'upperArm', mid: 'forearm', tip: 'hand', pole: [0, 0, -1] },
  foot: { root: 'thigh', mid: 'shin', tip: 'foot', pole: [0, 0, 1] },
} as const;
const ELBOW = { joint: at('forearm'), kind: 'hinge', axis: [0, 1, 0], from: -150, to: 0 } as const;

function somebody(more: Partial<CharacterBodyOptions<'hand' | 'foot'>> = {}) {
  const world = new PhysicsWorld({ allowSleep: false });
  world.addBody({ type: BODY_STATIC, shape: boxShape(30, 1, 30), y: -1, friction: 0.7 });
  const standing = skeletonOf();
  standing.applyPose(REST);
  const doll = ragdollFromBones(
    world,
    PERSON.map(([, parent]) => parent),
    standing.world,
    { swingCos: -1, twistSin: 1, density: 985 },
  );
  const body = new CharacterBody(skeletonOf(), { rest: REST, limbs: LIMBS, doll, ...more });
  return { world, doll, body };
}
/** Where a joint is in the world as they were shown, from where they stand. */
const placeOf = (
  body: CharacterBody<'hand' | 'foot'>,
  name: (typeof PERSON)[number][0],
  model: readonly number[] = IDENTITY,
): number[] => {
  const [x, y, z] = body.skeleton.world.subarray(
    at(name) * 16 + 12,
    at(name) * 16 + 15,
  ) as unknown as [number, number, number];
  return [0, 1, 2].map(
    (k) => model[k]! * x + model[4 + k]! * y + model[8 + k]! * z + model[12 + k]!,
  );
};
const TICK = 1 / 60;
function tick(
  world: PhysicsWorld,
  body: CharacterBody<'hand' | 'foot'>,
  model: readonly number[] = IDENTITY,
  n = 1,
): void {
  for (let i = 0; i < n; i += 1) {
    body.show(model, TICK);
    body.beforeStep(world, TICK);
    world.step(TICK);
    body.afterStep(world);
  }
}
const bodyAt = (world: PhysicsWorld, doll: Ragdoll, name: (typeof PERSON)[number][0]): number[] => {
  const b = doll.bodyOf[at(name)] as number;
  return [world.bodies.posX[b]!, world.bodies.posY[b]!, world.bodies.posZ[b]!];
};
/** An animation: the pose, written again as a game writes it each frame. */
const animate = (
  body: CharacterBody<'hand' | 'foot'>,
  more: (pose: Pose) => void = () => undefined,
): void => {
  body.pose.translation.set(REST.translation);
  body.pose.rotation.set(REST.rotation);
  more(body.pose);
};
const bend = (
  pose: Pose,
  name: (typeof PERSON)[number][0],
  axis: readonly number[],
  degrees: number,
): void => {
  const half = (degrees * Math.PI) / 360;
  pose.rotation.set([...axis.map((x) => x * Math.sin(half)), Math.cos(half)], at(name) * 4);
};

describe("a character's body", () => {
  it('REACHES IN THE WORLD, THEN HOLDS ITS JOINTS, and the hand is there however they stand', () => {
    const limits = new JointLimits(JOINTS, REST, [ELBOW]);
    limits.setMode('hard');
    const { body } = somebody({ limits, doll: undefined });
    const model = stood(4, -2, 1);
    for (const target of [
      [4.3, 1.5, -1.7],
      [4.2, 1.2, -2.5],
    ]) {
      animate(body);
      body.reach('hand', target);
      body.show(model, TICK);
      placeOf(body, 'hand', model).forEach((x, k) => expect(x).toBeCloseTo(target[k] as number, 3));
      expect(limits.pastOf(at('forearm'), body.shown.rotation, at('forearm') * 4)).toBeLessThan(
        0.1,
      );
    }
    /* For that one frame: the next has the arm where it is animated. */
    animate(body);
    body.show(model, TICK);
    expect(body.shown.rotation).toEqual(REST.rotation);
  });

  it('holds a joint before those that follow it are told, so that they follow where it is', () => {
    const limits = new JointLimits(JOINTS, REST, [{ ...ELBOW, from: -90 }]);
    limits.setMode('hard');
    const followers = new JointFollowers(JOINTS, REST, [
      { joint: at('hand'), of: at('forearm'), share: 0.5 },
    ]);
    const { body } = somebody({ limits, followers, doll: undefined });
    animate(body, (pose) => bend(pose, 'forearm', [0, 1, 0], -140));
    body.show(IDENTITY, TICK);
    const turned = (name: 'hand' | 'forearm'): number =>
      (2 *
        Math.atan(
          (body.shown.rotation[at(name) * 4 + 1] ?? 0) /
            (body.shown.rotation[at(name) * 4 + 3] ?? 1),
        ) *
        180) /
      Math.PI;
    expect(turned('forearm')).toBeCloseTo(-90, 1);
    /* Half of the forearm's 90, told where the forearm is told: so half of it back on the forearm. It would be 70 of the 140. */
    expect(turned('hand')).toBeCloseTo(45, 1);
  });

  it('KEEPS A HAND OUT OF THEM AFTER IT REACHED, by joints that are held, and lays it down where it is said to rest', () => {
    const limits = new JointLimits(JOINTS, REST, [ELBOW]);
    limits.setMode('hard');
    const bind = new Float32Array(skeletonOf().inverseBind);
    const places: number[][] = [];
    PERSON.forEach(([, up, x, y, z], j) => {
      places.push([x, y, z].map((v, k) => v + (places[up]?.[k] ?? 0)));
      bind.set(
        (places[j] as number[]).map((v) => -v),
        j * 16 + 12,
      );
    });
    const bound = new Skeleton(JOINTS, bind);
    const solid = bakeSolid([
      boxes([
        [[0, 1.2, 0], [0.14, 0.35, 0.1], at('chest')],
        [[0.65, 1.4, 0], [0.13, 0.03, 0.03], at('forearm')],
        [[0.85, 1.4, 0], [0.05, 0.012, 0.03], at('hand')],
      ]),
    ]);
    const touch = new BodyTouch(
      bound,
      solid,
      { hand: { ...LIMBS.hand, palm: [0, -1, 0] } },
      { limits },
    );
    const body = new CharacterBody(bound, { rest: REST, limbs: LIMBS, limits, touch });
    animate(body);
    /* Into the middle of their own belly. */
    body.reach('hand', [0.02, 1.15, 0.02]);
    body.show(IDENTITY, TICK);
    expect(touch.deepest('hand').depth).toBeLessThan(0.013);
    expect(limits.pastOf(at('forearm'), body.shown.rotation, at('forearm') * 4)).toBeLessThan(0.5);
    animate(body);
    body.reach('hand', [0.02, 1.2, 0.2]);
    body.rest('hand', { on: ['chest'] });
    body.show(IDENTITY, 10);
    expect(touch.share('hand', ['chest'])).toBeGreaterThan(0.55);
    expect(() => somebody().body.rest('hand', { on: ['chest'] })).toThrow(/touches/);
  });

  it("IS IN NOBODY'S WAY WHILE THEY STAND, and nothing of it is the ragdoll's", () => {
    const { world, doll, body } = somebody();
    tick(world, body, IDENTITY, 30);
    expect(body.state).toBe('up');
    expect(body.shown).toEqual(body.pose);
    expect(world.bodies.layer[doll.bodyOf[1] as number]).toBe(0);
  });

  it('or is there to be hit, where it is said to be, and says which joint was', () => {
    const { world, doll, body } = somebody({ solid: true });
    const model = stood(3, 0, Math.PI / 2);
    tick(world, body, model, 3);
    /* Turned a quarter, the arm that was along +x is along −z. */
    expect(bodyAt(world, doll, 'forearm').map((x) => Math.round(x * 100) / 100)).toEqual([
      3, 1.4, -0.35,
    ]);
    expect(body.jointHit(doll.bodyOf[at('forearm')] as number)).toBe(at('upperArm'));
    expect(body.jointHit(0)).toBe(-1);
    expect(body.state).toBe('up');
  });

  it('FALLS THE WAY IT WAS GOING, and is drawn where it lies with the model it had', () => {
    const { world, doll, body } = somebody();
    let z = 0;
    for (let i = 0; i < 20; i += 1) tick(world, body, stood(0, (z += 4 * TICK)));
    const from = placeOf(body, 'hips', stood(0, z));
    body.fall(world);
    expect(body.state).toBe('down');
    for (const bone of doll.bodyOf)
      if (bone >= 0) expect(world.bodies.velZ[bone]).toBeCloseTo(4, 2);
    tick(world, body, stood(0, z));
    /* No jump: a tick at the speed it had. */
    const next = placeOf(body, 'hips', stood(0, z));
    expect(Math.hypot(...next.map((x, k) => x - (from[k] as number)))).toBeLessThan(5 * TICK);
    tick(world, body, stood(0, z), 180);
    const hips = placeOf(body, 'hips', stood(0, z));
    expect(hips[1]).toBeLessThan(0.4);
    expect(hips[2]).toBeGreaterThan(z + 0.3);
    expect(hips[0]).toBeCloseTo(doll.rootX(), 1);
    expect(hips[2]).toBeCloseTo(doll.rootZ(), 1);
  });

  it('is pushed as it falls, on top of that', () => {
    const { world, doll, body } = somebody();
    tick(world, body, IDENTITY, 2);
    body.fall(world, { push: [0, 1, -5] });
    for (const bone of doll.bodyOf)
      if (bone >= 0) expect(world.bodies.velZ[bone]).toBeCloseTo(-5, 4);
  });

  it("GETS UP FROM HOW IT LIES, WHEREVER THE MODEL IS PUT, and is wholly the animation's after", () => {
    const { world, body } = somebody();
    tick(world, body, IDENTITY, 2);
    body.fall(world, { push: [1, 0, 3] });
    tick(world, body, IDENTITY, 200);
    const lay = placeOf(body, 'head');
    const lies = body.lies('head', { x: 0, y: 0, z: 0, yaw: 0, faceUp: false });
    const model = stood(lies.x, lies.z, lies.yaw);
    body.rise(0.5);
    expect(body.state).toBe('rising');
    animate(body);
    body.show(model, 0);
    placeOf(body, 'head', model).forEach((x, k) => expect(x).toBeCloseTo(lay[k] as number, 2));
    let high = placeOf(body, 'head', model)[1] as number;
    for (let i = 0; i < 30; i += 1) {
      animate(body);
      tick(world, body, model);
      const y = placeOf(body, 'head', model)[1] as number;
      expect(y - high).toBeLessThan(0.2);
      high = y;
    }
    expect(body.state).toBe('up');
    expect(body.shown).toEqual(body.pose);
  });

  it('says how it lies: on its back it will look the way its feet lie, on its face the way its head does', () => {
    for (const [degrees, faceUp, ahead] of [
      [-90, true, 1],
      [90, false, 1],
    ] as const) {
      const { body } = somebody();
      animate(body, (pose) => bend(pose, 'hips', [1, 0, 0], degrees));
      const model = stood(1, 2, 0.7);
      body.show(model, TICK);
      const lies = body.lies('head', { x: 0, y: 0, z: 0, yaw: 0, faceUp: false });
      expect(lies.faceUp).toBe(faceUp);
      expect(lies.yaw).toBeCloseTo(0.7 * ahead, 5);
      expect([lies.x, lies.z]).toEqual([expect.closeTo(1, 5), expect.closeTo(2, 5)]);
    }
  });

  it('LETS AN ARM HANG WHILE THE REST GOES ON, and whatever it is told to reach for it does not', () => {
    const { world, body } = somebody();
    let x = 0;
    tick(world, body, IDENTITY, 2);
    body.loosen(world, 'upperArm');
    expect(body.state).toBe('hanging');
    for (let i = 0; i < 240; i += 1) {
      animate(body, (pose) => bend(pose, 'thigh', [1, 0, 0], 20 * Math.sin(i / 10)));
      body.reach('hand', [x, 2, 0]);
      tick(world, body, stood((x += 0.5 * TICK)));
    }
    const model = stood(x);
    const [shoulder, hand] = [placeOf(body, 'upperArm', model), placeOf(body, 'hand', model)];
    expect((shoulder[1] as number) - (hand[1] as number)).toBeGreaterThan(0.5);
    expect(shoulder[0]).toBeCloseTo(x + 0.2, 4);
    expect(body.shown.rotation.subarray(at('thigh') * 4, at('thigh') * 4 + 4)).toEqual(
      body.pose.rotation.subarray(at('thigh') * 4, at('thigh') * 4 + 4),
    );
    body.rise(0.2, 'upperArm');
    animate(body);
    tick(world, body, model, 14);
    expect(body.state).toBe('up');
    expect(placeOf(body, 'hand', model)[1]).toBeCloseTo(1.4, 4);
  });

  it('A JOINT THAT IS BROKEN IS LOOSE BY ITSELF AND STAYS SO, even as they get up', () => {
    const { world, doll } = somebody();
    const states = new DollStates(doll);
    const body = new CharacterBody(skeletonOf(), { rest: REST, limbs: LIMBS, doll, states });
    tick(world, body, IDENTITY, 2);
    states.set(world, at('forearm'), 'broken');
    tick(world, body, IDENTITY, 120);
    expect(body.state).toBe('hanging');
    const [elbow, hand] = [placeOf(body, 'forearm'), placeOf(body, 'hand')];
    expect(elbow[1]).toBeCloseTo(1.4, 4);
    expect((elbow[1] as number) - (hand[1] as number)).toBeGreaterThan(0.25);
    body.fall(world);
    tick(world, body, IDENTITY, 60);
    body.rise(0.2);
    /* Until it hangs still: sooner than this it is somewhere in its swing. */
    tick(world, body, IDENTITY, 240);
    expect(body.state).toBe('hanging');
    expect(placeOf(body, 'head')[1]).toBeCloseTo(1.7, 4);
    expect(
      (placeOf(body, 'forearm')[1] as number) - (placeOf(body, 'hand')[1] as number),
    ).toBeGreaterThan(0.29);
    states.set(world, at('forearm'), 'whole');
    body.rise(0);
    tick(world, body);
    expect(body.state).toBe('up');
  });

  it('AND ONE THAT IS OFF LIES WHERE IT FELL while they walk away from it', () => {
    const { world, doll } = somebody();
    const states = new DollStates(doll);
    const body = new CharacterBody(skeletonOf(), { rest: REST, doll, states });
    tick(world, body, IDENTITY, 2);
    states.set(world, at('forearm'), 'severed');
    let x = 0;
    for (let i = 0; i < 180; i += 1) tick(world, body, stood((x -= 2 * TICK)));
    const [elbow, hand] = [placeOf(body, 'forearm', stood(x)), placeOf(body, 'hand', stood(x))];
    expect(elbow[1]).toBeLessThan(0.3);
    expect(elbow[0]).toBeGreaterThan(-1);
    expect(Math.hypot(...elbow.map((v, k) => v - (hand[k] as number)))).toBeCloseTo(0.3, 2);
    expect(placeOf(body, 'upperArm', stood(x))[0]).toBeCloseTo(x + 0.2, 4);
  });

  it('tries for its animation as hard as it is told to: limp it drops, and trying it keeps its shape', () => {
    const bent = (strength: number): number => {
      const { world, body } = somebody();
      tick(world, body, IDENTITY, 2);
      body.loosen(world, 'upperArm', { strength });
      tick(world, body, IDENTITY, 120);
      return placeOf(body, 'hand')[1] as number;
    };
    expect(bent(0)).toBeLessThan(0.95);
    expect(bent(1)).toBeGreaterThan(1.3);
  });

  it('refuses a limb nobody named, a ragdoll of somebody else and a fall without one', () => {
    const { world, body, doll } = somebody({ doll: undefined });
    expect(() => body.reach('tail' as 'hand', [0, 0, 0])).toThrow(/tail/);
    body.show(IDENTITY, TICK);
    expect(() => body.fall(world)).toThrow(/ragdoll/);
    const short = new Skeleton(
      JOINTS.slice(0, 3),
      new Float32Array(IDENTITY.concat(IDENTITY, IDENTITY)),
    );
    expect(() => new CharacterBody(short, { rest: createPose(3), doll })).toThrow(
      /12 joints on a skeleton of 3/,
    );
  });
});
