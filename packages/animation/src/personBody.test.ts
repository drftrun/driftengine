import { describe, expect, it } from 'vitest';

import { FRAME, JOINTS, PARTS, about, at, far, seenAt, standing, turned } from './alive/fixture.ts';
import type { V } from './alive/fixture.ts';
import { FigureWatch } from './alive/figureWatch.ts';
import { PersonBody } from './personBody.ts';
import type { PersonBodyOptions } from './personBody.ts';
import type { Pose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

const body = (more: Partial<PersonBodyOptions> = {}): PersonBody =>
  new PersonBody(new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)), {
    person: PARTS,
    rest: standing(),
    ...more,
  });
const wear = (one: PersonBody, pose: Pose): void => {
  one.pose.translation.set(pose.translation);
  one.pose.rotation.set(pose.rotation);
  one.pose.scale.set(pose.scale);
};
/** Up ahead by a quarter of a metre for each. */
const slope = (_x: number, z: number): number => z * 0.25;

describe('a person, whole', () => {
  it('IS THE MOVEMENT THEY WERE GIVEN, TO THE LAST BIT, where nothing else is asked for', () => {
    const one = body({ limits: null });
    const pose = turned(standing(), 'leftForearm', about([1, 0, 0], -0.6));
    wear(one, pose);
    one.show(at(0, 0, 0), FRAME, { stands: false, breathes: 0 });
    expect([...one.shown.translation]).toEqual([...pose.translation]);
    one.shown.rotation.forEach((v, i) => expect(v).toBeCloseTo(pose.rotation[i]!, 6));
  });

  it('HAS A HAND ON A RAIL WHILE ITS HIPS COME DOWN FOR A SLOPE, and its feet on that', () => {
    const one = body();
    const m = at(0, 1, 0, 0.25);
    const rail: V = [0.34, 1.3, 1.3];
    for (let k = 0; k < 90; k += 1) {
      wear(one, standing());
      one.reach('left', rail);
      one.show(m, FRAME, { stands: true, ground: slope });
    }
    expect(far(seenAt(one.shown, m, 'leftHand'), rail)).toBeLessThan(0.02);
    expect(one.shortOf('left')).toBe(0);
    /* And where one foot is a step lower than the other, for which the hips come down by nearly as much. */
    const step = (x: number): number => (x < 0 ? 0.08 : 0.25);
    const beside = body();
    for (let k = 0; k < 90; k += 1) {
      wear(beside, standing());
      beside.reach('left', rail);
      beside.show(m, FRAME, { stands: true, ground: step });
    }
    expect(seenAt(beside.shown, m, 'hips')[1]).toBeLessThan(1.1);
    expect(far(seenAt(beside.shown, m, 'leftHand'), rail)).toBeLessThan(0.02);
    for (const side of ['left', 'right']) {
      const [x, y, z] = seenAt(one.shown, m, `${side}Toe`);
      expect(y - slope(x, z), side).toBeGreaterThan(0.01);
      expect(y - slope(x, z), side).toBeLessThan(0.04);
    }
  });

  it('DOES NOTHING NOBODY DOES WHILE ALL OF IT GOES ON AT ONCE: a new movement, a rail, a blow, a slope', () => {
    const one = body();
    const watch = new FigureWatch(JOINTS, PARTS, standing(), { ground: slope });
    const m = at(0, 1, 0, 0.25);
    for (let k = 0; k < 240; k += 1) {
      const waves = turned(
        standing(),
        'rightUpperArm',
        about([0, 0, 1], -1.2 - 0.3 * Math.sin(k / 9)),
      );
      wear(one, k < 80 ? standing() : waves);
      if (k === 80) one.begins({ seconds: 0.25 });
      if (k === 150) one.hit([0, 1.75, 1.1], [0, 0, -0.6]);
      const holds = Math.max(0, Math.min(1, (k - 20) / 20));
      one.reach('left', [0.34, 1.3, 1.3], { weight: holds * holds * (3 - 2 * holds) });
      one.show(m, FRAME, { stands: true, ground: slope, looksAt: [0.5, 1.7, 3] });
      /* They come on to the slope in the first pictures, as whoever is put there. */
      if (k > 1) watch.see(one.shown, m, FRAME, { stands: true });
    }
    expect(watch.found().map(({ says }) => says)).toEqual([]);
  });

  it('IS WHERE THEY WERE PUT AT ONCE, with nothing of where they were', () => {
    const one = body();
    for (let k = 0; k < 30; k += 1) {
      wear(one, standing());
      one.show(at(0, k * 0.02, 0), FRAME, { stands: true, breathes: 0 });
    }
    const there = at(40, 9, 1);
    /* In the very picture that another movement begins in, which would else be gone over into from there. */
    one.begins();
    wear(one, standing());
    one.show(there, FRAME, { stands: true, breathes: 0 });
    for (const name of ['leftFoot', 'rightHand', 'head'])
      expect(
        far(seenAt(one.shown, there, name), seenAt(standing(), there, name)),
        name,
      ).toBeLessThan(0.02);
  });

  it('GIVES AT THE KNEES AS THEY LAND, and turns a hand as it is told in the world, whichever way they face', () => {
    const one = body();
    const m = at(0, 0, 2);
    let low = 1;
    wear(one, standing());
    one.show(m, FRAME, { stands: true });
    one.land(5);
    for (let k = 0; k < 40; k += 1) {
      wear(one, standing());
      one.show(m, FRAME, { stands: true });
      low = Math.min(low, seenAt(one.shown, m, 'hips')[1]);
    }
    expect(low).toBeLessThan(0.8);
    /* Before them and a little to their left, as they face. */
    const [s, c] = [Math.sin(2), Math.cos(2)];
    const place: V = [0.2 * c + 0.33 * s, 1.15, -0.2 * s + 0.33 * c];
    /* Pointing ahead, as they face. */
    const [x, , , w] = about([1, 0, 0], -1.4);
    const turn = [Math.cos(1) * x, Math.sin(1) * w, -Math.sin(1) * x, Math.cos(1) * w];
    for (let k = 0; k < 60; k += 1) {
      wear(one, standing());
      one.reach('left', place, { turn });
      one.show(m, FRAME, { stands: true });
    }
    expect(far(seenAt(one.shown, m, 'leftHand'), place)).toBeLessThan(0.02);
    const [hand, fingers] = [seenAt(one.shown, m, 'leftHand'), seenAt(one.shown, m, 'leftFingers')];
    const points = fingers.map((v, k) => (v - hand[k]!) / 0.0825);
    expect(points[0]! * s + points[2]! * c).toBeGreaterThan(0.85);
  });
});
