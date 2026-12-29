import { PersonBody, Skeleton, createPose } from '@driftengine/animation';
import type { GroundAt } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const [HIGH, DEEP, STEPS] = [0.17, 0.3, 8];
/** Stairs up ahead from nought, or down. */
const stairs =
  (way: 1 | -1) =>
  (z: number): number =>
    way * Math.max(0, Math.min(STEPS, Math.ceil(z / DEEP + 1e-6))) * HIGH;

/** How high the ball of a foot and an ankle are over a sole that is down, in this body. */
const [BALL, ANKLE] = [0.02, 0.072];

/** Somebody of ours who walks over that: how high their hips are over their own ground, how fast those go up and down, and what each foot is over the stone. */
function walked(high: (z: number) => number, body: (z: number) => number) {
  const { rig } = figureOf(personLook({}));
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest: restOfRig(rig), seed: 1 });
  const placed = createPlaced(createPose(JOINTS.length));
  const m = new Float32Array(16);
  const ground: GroundAt = (_x, z) => high(z);
  const out = {
    low: Infinity,
    top: -Infinity,
    fast: 0,
    sinks: 0,
    balls: [] as number[],
    over: [] as number[],
  };
  let was = Number.NaN;
  for (let k = 0; k < 260; k += 1) {
    const now = k / 60;
    const z = now * 0.8 - 0.9;
    const y = body(z);
    m.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1]);
    playMotion(rig, 'walk', now * 0.78, placed);
    person.pose.translation.set(placed.pose.translation);
    person.pose.rotation.set(placed.pose.rotation);
    person.show(m, 1 / 60, { stands: true, ground });
    const { world } = skeleton;
    const hips = (world[indexOf('hips') * 16 + 13] as number) + y;
    if (k > 40) {
      out.low = Math.min(out.low, hips - y);
      out.top = Math.max(out.top, hips - y);
      out.fast = Math.max(out.fast, Math.abs(hips - was) * 60);
      for (const toe of ['leftToe', 'rightToe'] as const) {
        const at = indexOf(toe) * 16;
        const over = (world[at + 13] as number) + y - high((world[at + 14] as number) + z);
        const heel = indexOf(toe === 'leftToe' ? 'leftFoot' : 'rightFoot') * 16;
        out.balls.push(over);
        /* On its ball or on its heel, whichever is nearer to what is under it. */
        out.over.push(
          Math.min(
            over - BALL,
            (world[heel + 13] as number) + y - high((world[heel + 14] as number) + z) - ANKLE,
          ),
        );
        /* A toe that is at the front of a step, by a finger, is not in it. */
        const front = Math.min(
          high((world[at + 14] as number) + z - 0.015),
          high((world[at + 14] as number) + z),
        );
        out.sinks = Math.max(out.sinks, front - (world[at + 13] as number) - y);
      }
    }
    was = hips;
  }
  return out;
}

describe('somebody on stairs', () => {
  const flat = walked(
    () => 0,
    () => 0,
  );
  /** Down on the flat for a twentieth of a second. Each picture has two feet in it. */
  const bears = (k: number): boolean =>
    [0, 2, 4, 6].every((ago) => (flat.balls[k - ago] ?? 1) < 0.026);
  for (const way of [1, -1] as const) {
    const high = stairs(way);
    /** As a body goes that is taken up evenly. */
    const evenly = (z: number): number => way * Math.max(0, Math.min(STEPS, z / DEEP + 0.5)) * HIGH;
    it(`GOES ${way > 0 ? 'UP' : 'DOWN'} WITH THEIR HIPS HARDLY MORE RESTLESS THAN ON THE FLAT, and their feet on the steps`, () => {
      const told = walked(high, evenly);
      expect(told.top - told.low).toBeLessThan(flat.top - flat.low + 0.12);
      expect(told.fast).toBeLessThan(1.7);
      expect(told.sinks).toBeLessThan(0.02);
      /* Whoever is borne by a foot has it on the step: where it is down on the flat, it is here. */
      flat.over.forEach((_, k) => {
        if (bears(k)) expect(told.over[k], `${k >> 1}`).toBeLessThan(0.032);
      });
    });
    it(`and ${way > 0 ? 'up' : 'down'} WHERE THE BODY IS PUT FROM STEP TO STEP IN ONE PICTURE, they do not jump with it`, () => {
      const told = walked(high, high);
      expect(told.fast).toBeLessThan(2.7);
      expect(told.sinks).toBeLessThan(0.03);
      flat.over.forEach((_, k) => {
        if (bears(k)) expect(told.over[k], `${k >> 1}`).toBeLessThan(0.032);
      });
    });
  }
});
