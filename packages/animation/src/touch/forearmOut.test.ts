import { expect, it } from 'vitest';
import { FRAME, PARTS, copy, standing } from '../alive/fixture.ts';
import { FigureWatch } from '../alive/figureWatch.ts';
import type { FigureFound } from '../alive/figureWatch.ts';
import type { V } from '../alive/fixture.ts';
import { REST, bent, body } from '../fit/fixture.ts';
import { PersonBody } from '../personBody.ts';
import type { Pose } from '../pose.ts';

const X: V = [1, 0, 0];
const HERE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** Down for something on the ground beside a raised knee, or up over an edge: an arm that comes across, with the thigh so high. */
const goesDown = (f: number, thigh: number): Pose => {
  const much = Math.sin((Math.min(f, 60) / 60) * (Math.PI / 2)) ** 2;
  const pose = copy(standing());
  bent(pose, 'spine', X, 25 * much);
  bent(pose, 'leftThigh', X, thigh * much);
  bent(pose, 'leftShin', X, 100 * much);
  bent(pose, 'leftUpperArm', [0, 1, 0], -60 * much);
  bent(pose, 'leftUpperArm', [0, 0, 1], -40 * much);
  bent(pose, 'leftUpperArm', X, -30 * much);
  bent(pose, 'leftForearm', X, -10 * much);
  return pose;
};

it.each([
  ['a thing is taken from the ground', -90],
  ['a knee comes over an edge', -115],
] as const)(
  'A FOREARM IS KEPT OUT OF A RAISED THIGH, and not its hand alone, and told of where it is not: %s',
  (_, thigh) => {
    const seen = (
      keeps: boolean,
    ): { deepest: number; many: number; told: readonly FigureFound[] } => {
      const { skeleton, touch, limits } = body({});
      const person = new PersonBody(skeleton, {
        person: PARTS,
        rest: REST,
        limits,
        ...(keeps ? { touch } : {}),
      });
      const watch = new FigureWatch(skeleton.joints, PARTS, standing(), { touch });
      let [deepest, many] = [0, 0];
      for (let f = 0; f < 90; f += 1) {
        const pose = goesDown(f, thigh);
        person.pose.rotation.set(pose.rotation);
        person.pose.translation.set(pose.translation);
        person.show(HERE, FRAME, { stands: false });
        skeleton.applyPose(person.shown);
        const { depth } = touch.deepest('left');
        deepest = Math.max(deepest, depth);
        if (depth > 0.03) many += 1;
        watch.see(person.shown, HERE, FRAME, { stands: false });
      }
      return { deepest, many, told: watch.found().filter(({ kind }) => kind === 'inside') };
    };
    const [as, kept] = [seen(false), seen(true)];
    expect(as.deepest).toBeGreaterThan(0.09);
    expect(as.many).toBeGreaterThan(30);
    expect(as.told[0]).toMatchObject({ name: 'left' });
    /* Three centimetres for more than two pictures is what anybody sees. */
    expect(kept.deepest).toBeLessThan(0.015);
    expect(kept.told).toEqual([]);
  },
);
