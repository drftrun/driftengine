import { describe, expect, it } from 'vitest';

import { FRAME, JOINTS, PARTS, about, at, far, seenAt, standing, turned } from './alive/fixture.ts';
import type { V } from './alive/fixture.ts';
import { FigureWatch } from './alive/figureWatch.ts';
import { at as jointAt, joints, pinches, rest } from './alive/handsFixture.ts';
import { LIMBS } from './alive/limbWeight.ts';
import { REST, body as solidOf } from './fit/fixture.ts';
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
/** One turn and then another before it. */
const after = (
  [ax, ay, az, aw]: ReturnType<typeof about>,
  [bx, by, bz, bw]: ReturnType<typeof about>,
): ReturnType<typeof about> => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
/** Somebody with a solid, and the touch of it. */
interface Held {
  readonly touch: ReturnType<typeof solidOf>['touch'];
  readonly one: PersonBody;
}
const wear = (one: PersonBody, pose: Pose): void => {
  one.pose.translation.set(pose.translation);
  one.pose.rotation.set(pose.rotation);
  one.pose.scale.set(pose.scale);
};
const seenOf = (one: PersonBody, m: readonly number[], name: string): V => {
  const o = jointAt(name) * 16 + 12;
  const { world } = one.skeleton;
  return [0, 1, 2].map(
    (r) => m[r]! * world[o]! + m[4 + r]! * world[o + 1]! + m[8 + r]! * world[o + 2]! + m[12 + r]!,
  ) as V;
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

  it('NOTHING OF THEM LEAPS THOUGH THE GAME SAYS SO AND NOBODY SAID A MOVEMENT BEGAN, and both feet stay where they stand', () => {
    const lean = (): Pose => {
      const pose = turned(standing(), 'spine', about([1, 0, 0], 0.7));
      turned(pose, 'head', about([0, 1, 0], 0.9));
      turned(pose, 'leftUpperArm', about([0, 0, 1], 1.5));
      pose.translation[1] = 0.752;
      for (const side of ['left', 'right']) {
        turned(pose, `${side}Thigh`, about([1, 0, 0], -0.52));
        turned(pose, `${side}Shin`, about([1, 0, 0], 1.02));
        turned(pose, `${side}Foot`, about([1, 0, 0], -0.5));
      }
      return pose;
    };
    const m = at(0, 0, 0);
    const shows = (leaps: number) => {
      const one = body({ leaps });
      const seen: Record<string, V[]> = {
        head: [],
        hips: [],
        leftHand: [],
        leftFoot: [],
        leftShin: [],
      };
      for (let k = 0; k < 90; k += 1) {
        wear(one, k < 40 ? standing() : lean());
        one.show(m, FRAME, { stands: true, breathes: 0 });
        for (const name of Object.keys(seen)) (seen[name] as V[]).push(seenAt(one.shown, m, name));
      }
      const jolts = (name: string): number =>
        Math.max(
          ...(seen[name] as V[]).slice(2).map((p, i) => {
            const [a, b] = [(seen[name] as V[])[i] as V, (seen[name] as V[])[i + 1] as V];
            return Math.hypot(...p.map((x, c) => x - 2 * (b[c] as number) + (a[c] as number)));
          }),
        );
      return { one, seen, jolts };
    };
    const [without, withIt] = [shows(0), shows(3)];
    expect(without.jolts('head')).toBeGreaterThan(0.2);
    /* Half a metre in a third of a second, begun and ended softly, is no less than this. */
    expect(withIt.jolts('head')).toBeLessThan(0.06);
    expect(withIt.jolts('leftHand')).toBeLessThan(0.08);
    expect(withIt.jolts('leftShin')).toBeLessThan(0.03);
    expect(withIt.one.momentum?.caught).toBeGreaterThan(0);
    const [first] = withIt.seen['leftFoot'] as [V];
    for (const foot of withIt.seen['leftFoot'] as V[]) expect(far(foot, first)).toBeLessThan(0.012);
    /* It gets there all the same. */
    expect(
      far(seenAt(withIt.one.shown, m, 'head'), seenAt(without.one.shown, m, 'head')),
    ).toBeLessThan(0.01);
  });

  it('READS A CARD IT HOLDS: turned to their own eyes with the wrist easy, both pads on it, and the other hand on its corner', () => {
    const one = new PersonBody(new Skeleton(joints, new Float32Array(joints.length * 16)), {
      person: PARTS,
      rest,
    });
    const m = at(1, 2, 0.8);
    const world = (p: V): V => {
      const [c, s] = [Math.cos(0.8), Math.sin(0.8)];
      return [1 + c * p[0] + s * p[2], p[1], 2 - s * p[0] + c * p[2]];
    };
    const thing = new Float32Array(16);
    const bends: number[] = [];
    const corners: V[] = [];
    for (let k = 0; k < 150; k += 1) {
      one.pose.translation.set(rest.translation);
      one.pose.rotation.set(rest.rotation);
      one.pose.scale.set(rest.scale);
      const w = Math.min(1, k / 30);
      one.holds('right', pinches.right, {
        reads: 'eyes',
        at: world([-0.05, 1.02, 0.4]),
        weight: w * w * (3 - 2 * w),
        /* To the left as they read it, where their left hand is. */
        other: { pinch: pinches.left, x: -0.1, y: 0 },
      });
      one.show(m, FRAME, { stands: true, breathes: 0 });
      if (k > 60) bends.push(one.readingOf('right').bent);
      one.thing('right', thing);
      corners.push([0, 1, 2].map((c) => thing[12 + c]! - thing[c]! * 0.1) as V);
    }
    const { slant, bent } = one.readingOf('right');
    expect(Math.abs(one.readingOf('left').bent)).toBeLessThan(18);
    expect(one.shortOf('left')).toBe(0);
    expect(slant).toBeLessThan(16);
    /* A wrist that runs on from its forearm. Bent back like a waiter's it was right in every other number. */
    expect(Math.abs(bent)).toBeLessThan(15);
    /* It is where it was to be held, and its front is to their face. */
    const to = world([-0.05, 1.02, 0.4]);
    expect(Math.hypot(...to.map((x, c) => x - thing[12 + c]!))).toBeLessThan(0.01);
    const face = seenOf(one, m, 'head').map(
      (x, c) => x + (c === 1 ? 0.09 : 0) - thing[12 + c]!,
    ) as V;
    const long = Math.hypot(...face);
    expect(
      (face[0] * thing[8]! + face[1] * thing[9]! + face[2] * thing[10]!) / long,
    ).toBeGreaterThan(0.95);
    /* The left thumb has the other corner. */
    const left = new Float32Array(16);
    one.holds('left', pinches.left);
    one.thing('left', left);
    expect(Math.hypot(...[0, 1, 2].map((c) => left[12 + c]! - corners[149]![c]!))).toBeLessThan(
      0.004,
    );
    /* As anybody reads: both elbows hang by their sides, one arm is the other's mirror image, and no wrist is wrung for it. */
    const inBody = (name: string): V => {
      const o = jointAt(name) * 16 + 12;
      return Array.from(one.skeleton.world.subarray(o, o + 3)) as V;
    };
    const [l, r] = ['left', 'right'].map((side) => ({
      shoulder: inBody(`${side}UpperArm`),
      elbow: inBody(`${side}Forearm`),
    })) as [{ shoulder: V; elbow: V }, { shoulder: V; elbow: V }];
    for (const { shoulder, elbow } of [l, r]) {
      expect(shoulder[1] - elbow[1]).toBeGreaterThan(0.2);
      expect(Math.abs(elbow[0]) - Math.abs(shoulder[0])).toBeLessThan(0.09);
    }
    expect(Math.abs(l.elbow[0] + r.elbow[0])).toBeLessThan(0.05);
    expect(Math.abs(l.elbow[1] - r.elbow[1])).toBeLessThan(0.03);
    for (const side of ['left', 'right'] as const) {
      const o = jointAt(`${side}Hand`) * 4;
      const [, y, , w] = one.shown.rotation.subarray(o, o + 4) as unknown as [
        number,
        number,
        number,
        number,
      ];
      /* How far it is turned over in the forearm, whichever way round that is told. */
      expect((2 * Math.abs(Math.atan(y / w)) * 180) / Math.PI, `${side} wrist`).toBeLessThan(35);
    }
    /* And their face is to it. */
    const looks = jointAt('head') * 16 + 8;
    const ahead = Array.from(one.skeleton.world.subarray(looks, looks + 3)) as V;
    expect(ahead[1]).toBeLessThan(-0.25);
    /* And nothing of it crawls. */
    for (let k = 1; k < bends.length; k += 1)
      expect(Math.abs(bends[k]! - bends[k - 1]!)).toBeLessThan(0.6);
  });

  it('HOLDS A CARD BEFORE THEIR FACE, where no wrist bends that far, just where it was told and at a slant', () => {
    const one = new PersonBody(new Skeleton(joints, new Float32Array(joints.length * 16)), {
      person: PARTS,
      rest,
    });
    const thing = new Float32Array(16);
    const place: V = [-0.06, 1.38, 0.3];
    for (let k = 0; k < 80; k += 1) {
      one.pose.translation.set(rest.translation);
      one.pose.rotation.set(rest.rotation);
      one.pose.scale.set(rest.scale);
      one.holds('right', pinches.right, {
        reads: 'eyes',
        at: place,
        weight: Math.min(1, k / 20),
        other: { pinch: pinches.left, x: -0.1, y: 0 },
      });
      one.show(at(0, 0, 0), FRAME, { stands: true, breathes: 0 });
    }
    one.thing('right', thing);
    expect(Math.hypot(...place.map((x, c) => x - thing[12 + c]!))).toBeLessThan(0.003);
    expect(one.readingOf('right').slant).toBeGreaterThan(6);
    expect(one.readingOf('right').slant).toBeLessThan(30);
    const corner = [0, 1, 2].map((c) => thing[12 + c]! - thing[c]! * 0.1);
    one.thing('left', thing);
    expect(Math.hypot(...corner.map((x, c) => x - thing[12 + c]!))).toBeLessThan(0.004);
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

  it('TURNS NO FOOT BY A PALM, which only a hand has', () => {
    const shown = (how: object): number[] => {
      const one = body();
      wear(one, standing());
      one.reach('leftFoot', [0.15, 0.3, 0.3], how);
      one.show(at(0, 0, 0), FRAME, { stands: false, breathes: 0 });
      return Array.from(one.shown.rotation);
    };
    expect(shown({ palm: [0, -1, 0] })).toEqual(shown({}));
  });

  it('HAS ONE SOURCE FOR WHERE A KNEE POINTS: a foot that is sent to where it is already leaves it there, turned out, bent or nearly straight, and it comes and goes with that', () => {
    const ways: number[] = [];
    for (let bent = 0; bent <= 60; bent += 3) {
      /* A thigh lifted and turned out by thirty-five degrees, and the shin folded under it by twice as much as it is lifted. */
      const half = (bent * Math.PI) / 360;
      const pose = turned(
        turned(standing(), 'leftThigh', after(about([0, 1, 0], 0.6), about([1, 0, 0], -half))),
        'leftShin',
        about([1, 0, 0], 2 * half),
      );
      const shown = (sent: number): V => {
        const one = body({ limits: null, legs: false });
        const m = at(0, 0, 0);
        for (let k = 0; k < 3; k += 1) {
          wear(one, pose);
          if (sent > 0) one.reach('leftFoot', seenAt(pose, m, 'leftFoot'), { weight: sent });
          one.show(m, FRAME, { stands: false, breathes: 0 });
        }
        return seenAt(one.shown, m, 'leftShin');
      };
      ways.push(far(shown(1), shown(0)));
      expect(far(shown(0.5), shown(0)), `half of it, ${bent} degrees`).toBeLessThan(0.02);
    }
    /* A knee seven centimetres off the line from hip to ankle says all of it, and one on that line nothing. */
    expect(Math.max(...ways.slice(8))).toBeLessThan(0.002);
    expect(Math.max(...ways)).toBeLessThan(0.02);
    ways.slice(1).forEach((way, k) => expect(Math.abs(way - ways[k]!)).toBeLessThan(0.006));
  });

  it('WHO IS HELD IS SHOWN FIRST: a hand on somebody who comes down a step stays on them, and laid before they are shown it leaps, since it was laid where they were', () => {
    const slips = (isHeldFirst: boolean): number => {
      const [mine, theirs] = [solidOf(), solidOf()].map(({ skeleton, touch, limits }) => ({
        touch,
        one: new PersonBody(skeleton, { person: PARTS, rest: REST, limits, touch }),
      })) as [Held, Held];
      const m = at(0, 0, 0);
      /* Face to face, half a metre apart, and the one who is held comes down a step of twelve centimetres in a fifth of a second. */
      const o = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0.12, 0.5, 1];
      let [most, was] = [0, 0];
      for (let k = 0; k < 60; k += 1) {
        const goes = Math.min(1, Math.max(0, (k - 30) / 12));
        const arm = turned(standing(), 'leftUpperArm', about([1, 0, 0], -1.35));
        wear(mine.one, arm);
        wear(theirs.one, standing());
        o[13] = 0.12 * (1 - goes);
        const held = (): void =>
          theirs.one.show(o, FRAME, { stands: true, breathes: 0, ground: () => 0.12 * (1 - goes) });
        if (isHeldFirst) held();
        mine.touch.rest('left', {
          on: ['chest'],
          of: { touch: theirs.touch, model: o, mine: m },
        });
        mine.one.show(m, FRAME, { stands: true, breathes: 0, ground: () => 0 });
        if (!isHeldFirst) held();
        const over =
          seenAt(mine.one.shown, m, 'leftHand')[1] - seenAt(theirs.one.shown, o, 'chest')[1];
        if (k > 25) most = Math.max(most, Math.abs(over - was));
        was = over;
      }
      return most;
    };
    const [first, after] = [slips(true), slips(false)];
    /* In metres a picture: it goes along them to where the arm has it easier, and never leaps. */
    expect(first).toBeLessThan(0.005);
    expect(after).toBeGreaterThan(0.03);
  });
});

it('WITH EVERY LIMB FIRM, NO LIMITS AND NO LEAPS THEY ARE JUST AS THEY WERE TOLD, which is where a finished game begins to go over', () => {
  const every = LIMBS.leftArm | LIMBS.rightArm | LIMBS.leftLeg | LIMBS.rightLeg | LIMBS.head;
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const person = new PersonBody(skeleton, {
    person: PARTS,
    rest: standing(),
    limits: null,
    leaps: 0,
  });
  const plays = (firm: number): number => {
    let most = 0;
    for (let k = 0; k < 120; k += 1) {
      const told = turned(standing(), 'rightHand', about([1, 0, 0], 0.5 * Math.sin(k / 9)));
      person.pose.rotation.set(told.rotation);
      person.pose.translation.set(told.translation);
      person.show(at(0, 0, k * 0.02), FRAME, { stands: false, breathes: 0, firm });
      told.rotation.forEach((x, i) => {
        most = Math.max(most, Math.abs(x - (person.shown.rotation[i] as number)));
      });
    }
    return most;
  };
  expect(plays(every)).toBe(0);
  /* An arm that is not firm is a little late, as an arm is. */
  expect(plays(every & ~LIMBS.rightArm)).toBeGreaterThan(0.001);
});

it('A FOOT THAT SOMETHING OF THE GAME MOVES IS THERE FROM THEN ON, and is not back in the next picture', () => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const person = new PersonBody(skeleton, { person: PARTS, rest: standing() });
  const model = at(0, 0, 0);
  const stands = (pictures: number): void => {
    for (let k = 0; k < pictures; k += 1) {
      person.pose.rotation.set(standing().rotation);
      person.pose.translation.set(standing().translation);
      person.show(model, FRAME, { stands: true, breathes: 0 });
    }
  };
  stands(60);
  const [was] = seenAt(person.shown, model, 'leftFoot');
  /* Three centimetres to their left, which is less than they step for. */
  person.moves('left', 0.03, 0);
  stands(1);
  expect(seenAt(person.shown, model, 'leftFoot')[0] - was).toBeCloseTo(0.03, 2);
  stands(60);
  expect(seenAt(person.shown, model, 'leftFoot')[0] - was).toBeCloseTo(0.03, 2);
});
