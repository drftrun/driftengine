import { describe, expect, it } from 'vitest';

import { bindPose } from '../bindPose.ts';
import { solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { BodyTouch } from './bodyTouch.ts';
import { bakeSolid } from './solid.ts';
import { ARM, BIND, JOINTS, LIMITS, SOLID, at, boxes, posed, somebody } from './fixture.ts';
import type { Name } from './fixture.ts';

const placeOf = (skeleton: Skeleton, name: Name): number[] => [
  ...skeleton.world.subarray(at(name) * 16 + 12, at(name) * 16 + 15),
];
/** An arm brought across so that its hand is inside of the hips. */
const INTO = (degrees: number): Pose => posed({ upperArm: [[0, 0, 1], -degrees] });

describe('what of somebody touches somebody', () => {
  it('SAYS HOW DEEP AN ARM IS IN THE REST OF THEM, and in what, in whatever pose', () => {
    const { touch, skeleton } = somebody();
    skeleton.applyPose(posed({}));
    expect(touch.deepest('arm').depth).toBeLessThan(0);
    skeleton.applyPose(INTO(20));
    const { depth, into } = touch.deepest('arm');
    /* Twenty degrees in of an arm whose hand is 0.6 down: 0.2 to the side, from 0.26, less half of its hand. */
    expect(depth).toBeGreaterThan(0.08);
    expect(into).toBe(at('hips'));
    /* And as deep whichever way they are turned and bent, which is what asking a joint and not the room is for. */
    const turned = INTO(20);
    turned.rotation.set([0, Math.SQRT1_2, 0, Math.SQRT1_2], 0);
    skeleton.applyPose(turned);
    expect(touch.deepest('arm').depth).toBeCloseTo(depth, 4);
  });

  it('BRINGS A HAND THAT IS TOO DEEP OUT TO THE SURFACE, and leaves one that is not where it is', () => {
    const { touch, skeleton } = somebody();
    const free = posed({ upperArm: [[1, 0, 0], -40] });
    const was = free.rotation.slice();
    touch.settle(free, 1 / 60);
    expect(free.rotation).toEqual(was);
    const pose = INTO(20);
    touch.settle(pose, 1 / 60);
    skeleton.applyPose(pose);
    const { depth } = touch.deepest('arm');
    /* As deep as flesh and cloth give, and no farther out than that. */
    expect(depth).toBeLessThan(0.0075);
    expect(depth).toBeGreaterThan(-0.004);
    expect(LIMITS.pastOf(at('forearm'), pose.rotation, at('forearm') * 4)).toBeLessThan(0.1);
  });

  it('FROM THE MIDDLE OF THEM AN ARM COMES OUT ON ITS OWN SIDE, where every way is as near', () => {
    for (const degrees of [20, 26, 32]) {
      const { touch, skeleton } = somebody();
      const pose = INTO(degrees);
      touch.settle(pose, 1 / 60);
      skeleton.applyPose(pose);
      expect(touch.deepest('arm').depth, `${degrees}`).toBeLessThan(0.0085);
      /* Out to its side or ahead, and not through to the other. */
      expect(placeOf(skeleton, 'hand')[0]).toBeGreaterThan(0.05);
    }
  });

  it('EASES IT OUT AND LETS IT BACK SLOWLY: no twitch as an arm swings through somebody', () => {
    const { touch, skeleton } = somebody();
    const ways: number[][] = [];
    for (let i = 0; i < 90; i += 1) {
      const pose = INTO(16 * Math.sin((i / 90) * Math.PI));
      touch.settle(pose, 1 / 60);
      skeleton.applyPose(pose);
      ways.push(placeOf(skeleton, 'hand'));
      expect(touch.deepest('arm').depth).toBeLessThan(0.0085);
    }
    const jumps = ways
      .slice(2)
      .map((p, i) => Math.hypot(...p.map((x, k) => x - 2 * ways[i + 1]![k]! + ways[i]![k]!)));
    expect(Math.max(...jumps)).toBeLessThan(0.0028);
  });

  /*
   * The nearest way out is on another side of them a centimetre farther in. Brought out by that and no more, a hand that is animated through
   * somebody was on their front in one picture and fifteen centimetres off at their side in the next.
   */
  it('COMES OUT WHERE IT WENT IN AND GOES ROUND THEM FROM THERE, however it is animated through them', () => {
    const paths: Readonly<Record<string, (t: number) => number[]>> = {
      'from ahead right in, and back': (t) => [0.08, 1.05, 0.25 - 0.3 * Math.sin(Math.PI * t)],
      'across the belly, deep': (t) => [0.3 - 0.45 * t, 1.05, 0.04],
      'from ahead out behind': (t) => [0.15, 1.05, 0.3 - 0.6 * t],
      'from behind out ahead, near the middle': (t) => [0.05, 1.05, -0.25 + 0.55 * t],
      'round, half in': (t) => [0.2 * Math.cos(3 * t - 0.5), 1.05, 0.16 * Math.sin(3 * t - 0.5)],
    };
    for (const [name, path] of Object.entries(paths)) {
      const { touch, skeleton } = somebody();
      let last: number[] | null = null;
      for (let k = 0; k <= 60; k += 1) {
        const pose = posed({});
        const [root, mid, tip] = [at('upperArm'), at('forearm'), at('hand')];
        solveTwoBone(skeleton, pose, root, mid, tip, path(k / 60), [0.6, 0.9, -0.6]);
        touch.settle(pose, 1 / 60);
        skeleton.applyPose(pose);
        const now = placeOf(skeleton, 'hand');
        /* Out all the way round, and also on its way back to where it is animated once that is outside. */
        expect(touch.deepest('arm').depth, `${name}, ${k}`).toBeLessThan(0.0085);
        if (last !== null)
          expect(Math.hypot(...now.map((x, c) => x - last![c]!)), `${name}, ${k}`).toBeLessThan(
            0.042,
          );
        last = now;
      }
    }
  });

  it('LEAVES ALONE WHAT NOTHING BRINGS OUT, and is not on its way back from there afterwards', () => {
    const { touch, skeleton } = somebody();
    /* Every joint of them in the middle of their hips: a body that was not posed yet. */
    const none = posed({});
    none.translation.fill(0, at('chest') * 3);
    const was = none.rotation.slice();
    touch.settle(none, 1 / 60);
    expect(none.rotation).toEqual(was);
    const free = posed({ upperArm: [[1, 0, 0], -40] });
    const meant = free.rotation.slice();
    touch.settle(free, 1 / 60);
    skeleton.applyPose(free);
    expect(free.rotation).toEqual(meant);
  });

  it('and lets go in its own time where what it was kept out of is gone at once', () => {
    const { touch, skeleton } = somebody();
    for (let i = 0; i < 30; i += 1) touch.settle(INTO(16), 1 / 60);
    const out: number[] = [];
    for (let i = 0; i < 40; i += 1) {
      /* Let into them all of a sudden, as a clip is cut to. */
      if (i === 1) for (const part of ['hips', 'chest'] as const) touch.letInto('arm', part, true);
      const pose = INTO(16);
      touch.settle(pose, 1 / 60);
      skeleton.applyPose(pose);
      out.push(placeOf(skeleton, 'hand')[0] as number);
    }
    const all = (out[0] as number) - (out[39] as number);
    expect(all).toBeGreaterThan(0.05);
    expect((out[0] as number) - (out[2] as number)).toBeLessThan(all * 0.12);
    expect((out[0] as number) - (out[20] as number)).toBeGreaterThan(all * 0.8);
  });

  it('LAYS A HAND ON WHAT IT IS SAID TO REST ON, palm and all, from the air beside it', () => {
    const { touch, skeleton } = somebody();
    /* The elbow out and the hand a hand's length off the hip. */
    const pose = posed({ upperArm: [[0, 0, 1], 25], forearm: [[1, 0, 0], -8] });
    skeleton.applyPose(pose);
    expect(touch.share('arm', ['hips'])).toBe(0);
    touch.rest('arm', { on: ['hips'] });
    touch.settle(pose, 1 / 60);
    skeleton.applyPose(pose);
    expect(touch.share('arm', ['hips'])).toBeGreaterThan(0.55);
    expect(touch.deepest('arm').depth).toBeLessThan(0.008);
    /* For that frame alone. */
    const next = posed({ upperArm: [[0, 0, 1], 25] });
    const was = next.rotation.slice();
    for (let i = 0; i < 90; i += 1) touch.settle(posed({ upperArm: [[0, 0, 1], 25] }), 1 / 60);
    touch.settle(next, 1 / 60);
    next.rotation.forEach((x, i) => expect(x).toBeCloseTo(was[i] as number, 3));
  });

  it('with its fingers the way they were said to point, and closed until they touch', () => {
    const { touch, skeleton } = somebody();
    for (const fingers of [
      [0, -1, 0],
      [0, -0.9, 0.44],
    ] as const) {
      const pose = posed({ upperArm: [[0, 0, 1], 25], forearm: [[1, 0, 0], -8] });
      touch.rest('arm', { on: ['hips'], fingers });
      /* Long after whatever it did before, so that nothing is on its way any more. */
      touch.settle(pose, 10);
      skeleton.applyPose(pose);
      const [hand, knuckle] = [placeOf(skeleton, 'hand'), placeOf(skeleton, 'fore1')];
      const middle = placeOf(skeleton, 'ring1').map((x, k) => (x + knuckle[k]!) / 2 - hand[k]!);
      const long = Math.hypot(...middle);
      expect(middle.reduce((sum, x, k) => sum + (x / long) * fingers[k]!, 0)).toBeGreaterThan(0.98);
      /* Thinner than the palm by 7 mm, so that straight they would be in the air. */
      for (const finger of [
        ['fore1', 'fore2'],
        ['ring1', 'ring2'],
      ] as const) {
        const far = Math.min(...finger.map((joint) => touch.farOf(joint, ['hips'])));
        expect(far).toBeLessThan(0.0015);
        expect(far).toBeGreaterThan(-0.002);
      }
    }
  });

  it('and from as deep inside of them as it was animated, on the side its palm is meant for', () => {
    for (const degrees of [-5, -15, -20, -25]) {
      const { touch, skeleton } = somebody();
      const pose = posed({ upperArm: [[0, 0, 1], degrees] });
      touch.rest('arm', { on: ['hips'] });
      touch.settle(pose, 10);
      skeleton.applyPose(pose);
      expect(touch.share('arm', ['hips']), `${degrees}`).toBeGreaterThan(0.55);
      expect(placeOf(skeleton, 'hand')[0]).toBeGreaterThan(0.17);
    }
  });

  it('takes over from what it was kept out of on its way there, and is not held off by it', () => {
    const { touch, skeleton } = somebody();
    let share = 0;
    for (let i = 0; i <= 16; i += 1) {
      const pose = INTO(16);
      touch.rest('arm', { on: ['hips'], weight: i / 16 });
      touch.settle(pose, 1 / 60);
      skeleton.applyPose(pose);
      share = touch.share('arm', ['hips']);
    }
    expect(share).toBeGreaterThan(0.55);
  });

  it('HEARS A LIST THAT IS CHANGED IN PLACE, and finds the same parts once however often it is written anew', () => {
    const { touch, skeleton } = somebody();
    let found = 0;
    /* Counted where a name is looked up, which is what finding the parts begins with. */
    const joints = new Proxy(skeleton.joints as object[], {
      get: (of, key) => {
        if (key === 'findIndex') found += 1;
        return Reflect.get(of, key) as unknown;
      },
    });
    Object.defineProperty(skeleton, 'joints', { value: joints });
    for (let i = 0; i < 5; i += 1) {
      touch.rest('arm', { on: ['hips'] });
      touch.settle(INTO(-6), 1 / 60);
    }
    expect(found).toBe(1);
    const on = ['hips'];
    touch.rest('arm', { on });
    on[0] = 'nobody';
    expect(() => touch.rest('arm', { on })).toThrow(/nobody/);
  });

  it('comes on by its weight, and halfway is halfway', () => {
    const { touch, skeleton } = somebody();
    const from = (weight: number): number => {
      const pose = posed({ upperArm: [[0, 0, 1], 25] });
      if (weight > 0) touch.rest('arm', { on: ['hips'], weight });
      touch.settle(pose, 1 / 60);
      skeleton.applyPose(pose);
      return placeOf(skeleton, 'hand')[0] as number;
    };
    const [none, half, all] = [from(0), from(0.5), from(1)] as const;
    expect(none - all).toBeGreaterThan(0.1);
    expect((none - half) / (none - all)).toBeGreaterThan(0.3);
    expect((none - half) / (none - all)).toBeLessThan(0.7);
  });

  it("RESTS ON ANOTHER'S BODY, where they are and as they stand", () => {
    const [mine, theirs] = [somebody(), somebody()];
    theirs.skeleton.applyPose(posed({}));
    /* They stand ahead and look back at whoever does it, both of them somewhere in a room and not at the middle of it. */
    const of = {
      touch: theirs.touch,
      model: [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 2.95, 0, -1.5, 1],
      mine: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, -2, 1],
    };
    /* The elbow a little bent, or the arm would be too short for it. */
    const pose = posed({ upperArm: [[1, 0, 0], -55], forearm: [[1, 0, 0], -30] });
    mine.touch.rest('arm', { on: ['chest'], of });
    mine.touch.settle(pose, 1 / 60);
    mine.skeleton.applyPose(pose);
    expect(mine.touch.share('arm', ['chest'], of)).toBeGreaterThan(0.55);
    /* On the side of them that its palm looks at: 0.18 from their middle, which is 0.05 to the right. */
    expect(placeOf(mine.skeleton, 'hand')[0]).toBeCloseTo(-0.05 + 0.18 + 0.012 - 0.003, 2);
  });

  it('TURNS THE ELBOW OUT WHERE THE FOREARM IS IN THE WAY, and leaves the hand where it is', () => {
    const { touch, skeleton } = somebody();
    /* The hand ahead of the belly and the elbow in their side. */
    const pose = posed({ upperArm: [[0, 0, 1], -24], forearm: [[1, 0, 0], -80] });
    skeleton.applyPose(pose);
    const hand = placeOf(skeleton, 'hand');
    expect(touch.deepest('arm').by).toBe(at('forearm'));
    expect(touch.deepest('arm').depth).toBeGreaterThan(0.03);
    touch.settle(pose, 1 / 60);
    skeleton.applyPose(pose);
    expect(touch.deepest('arm').depth).toBeLessThan(0.0085);
    expect(Math.hypot(...placeOf(skeleton, 'hand').map((x, k) => x - hand[k]!))).toBeLessThan(0.1);
  });

  it('WHAT HAS MOVED AWAY IS NOT WHERE IT WAS, though the rest of them is on both sides of there', () => {
    /* One part in two pieces, a second in the corner between them that turns about a far joint, and an arm brought to where that one was. */
    const joints = [
      { name: 'body', parent: -1 },
      { name: 'lid', parent: 0 },
      { name: 'upper', parent: 0 },
      { name: 'lower', parent: 2 },
      { name: 'end', parent: 3 },
    ];
    const places = [
      [0, 0, 0],
      [0.4, -0.6, 0],
      [2, 0.6, 0],
      [2, 0.3, 0],
      [2, 0, 0],
    ];
    const bind = new Float32Array(80);
    places.forEach(([x, y, z], j) =>
      bind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x!, -y!, -z!, 1], j * 16),
    );
    const solid = bakeSolid([
      boxes([
        [[0, 0, 0], [0.1, 0.1, 0.1], 0],
        [[0.4, 0.4, 0], [0.1, 0.1, 0.1], 0],
        [[0.4, 0, 0], [0.1, 0.1, 0.1], 1],
        [[2, 0.15, 0], [0.02, 0.12, 0.02], 3],
        [[2, -0.03, 0], [0.02, 0.03, 0.02], 4],
      ]),
    ]);
    const skeleton = new Skeleton(joints, bind);
    const arm = { root: 'upper', mid: 'lower', tip: 'end', pole: [0, 0, -1] };
    const touch = new BodyTouch(skeleton, solid, { arm });
    const pose = bindPose(joints, bind);
    pose.translation[2 * 3] = 0.4;
    skeleton.applyPose(pose);
    expect(touch.deepest('arm')).toMatchObject({ into: 1, by: 4 });
    expect(touch.deepest('arm').depth).toBeGreaterThan(0.06);
    pose.rotation.set([0, 0, 1, 0], 4);
    skeleton.applyPose(pose);
    expect(touch.deepest('arm').depth).toBeLessThan(0);
  });

  it('AND WHERE TWO PARTS MEET THERE IS SOMETHING, however they are bent: skin goes over the gap that two boxes leave', () => {
    const joints = [
      { name: 'low', parent: -1 },
      { name: 'high', parent: 0 },
      { name: 'upper', parent: 0 },
      { name: 'lower', parent: 2 },
      { name: 'end', parent: 3 },
    ];
    const places = [
      [0, -0.1, 0],
      [0, 0.1, 0],
      [2, 0.6, 0],
      [2, 0.3, 0],
      [2, 0, 0],
    ];
    const bind = new Float32Array(80);
    places.forEach(([x, y, z], j) =>
      bind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x!, -y!, -z!, 1], j * 16),
    );
    const solid = bakeSolid([
      boxes(
        [
          [[0, 0, 0], [0.1, 0.1, 0.1], 0],
          [[0, 0.2, 0], [0.1, 0.1, 0.1], 1],
          [[2, 0.15, 0], [0.005, 0.12, 0.005], 3],
          [[2, 0, 0], [0.012, 0.012, 0.012], 4],
        ],
        0.01,
      ),
    ]);
    const skeleton = new Skeleton(joints, bind);
    const touch = new BodyTouch(skeleton, solid, {
      arm: { root: 'upper', mid: 'lower', tip: 'end', pole: [0, 0, -1] },
    });
    const pose = bindPose(joints, bind);
    /* The upper one leans sixty degrees to the right, and the end of an arm from behind is in the wedge that leaves on the left. */
    pose.rotation.set([0, 0, -0.5, Math.cos(Math.PI / 6)], 4);
    pose.rotation.set([Math.SQRT1_2, 0, 0, Math.SQRT1_2], 2 * 4);
    pose.translation.set([-0.043, 0.125 + 0.1, 0.6], 2 * 3);
    skeleton.applyPose(pose);
    const [x, y, z] = skeleton.world.subarray(4 * 16 + 12, 4 * 16 + 15);
    expect([x, y]).toEqual([expect.closeTo(-0.043, 5), expect.closeTo(0.125, 5)]);
    expect(z).toBeCloseTo(0, 5);
    expect(touch.deepest('arm').depth).toBeGreaterThan(0.01);
  });

  it('is told roughly which way a palm looks, and sees from the hand what way that is', () => {
    const skeleton = new Skeleton(JOINTS, BIND);
    const touch = new BodyTouch(
      skeleton,
      SOLID,
      { arm: { ...ARM, palm: [-0.75, 0.5, 0.45] } },
      { limits: LIMITS },
    );
    const pose = posed({ upperArm: [[0, 0, 1], 25], forearm: [[1, 0, 0], -8] });
    touch.rest('arm', { on: ['hips'] });
    touch.settle(pose, 1 / 60);
    skeleton.applyPose(pose);
    expect(touch.share('arm', ['hips'])).toBeGreaterThan(0.95);
  });

  it('CLOSES A FINGER OVER THE PALM WHERE NO LIMIT SAYS HOW, as far as it touches', () => {
    const skeleton = new Skeleton(JOINTS, BIND);
    const touch = new BodyTouch(skeleton, SOLID, { arm: ARM });
    const pose = posed({ upperArm: [[0, 0, 1], 10], forearm: [[1, 0, 0], -90] });
    touch.rest('arm', { on: ['chest'] });
    touch.settle(pose, 1);
    skeleton.applyPose(pose);
    const far = Math.min(...(['fore1', 'fore2'] as const).map((j) => touch.farOf(j, ['chest'])));
    expect(Math.abs(far)).toBeLessThan(0.002);
    /* Toward them and not away: bent the way a hand on their left closes, over the edge of a chest, where straight it is in the air. */
    expect(pose.rotation[at('fore1') * 4 + 2]).toBeLessThan(-0.005);
  });

  it('does not ask of a pair that is let off, and refuses a limb and a joint there are not', () => {
    const { touch } = somebody();
    const pose = INTO(20);
    const was = pose.rotation.slice();
    touch.letInto('arm', 'hips', true);
    touch.letInto('arm', 'chest', true);
    touch.settle(pose, 1 / 60);
    expect(pose.rotation).toEqual(was);
    expect(() => touch.rest('leg' as 'arm', { on: ['hips'] })).toThrow(/leg/);
    expect(() => touch.rest('arm', { on: ['tail'] })).toThrow(/tail/);
    expect(() => touch.rest('other', { on: ['hips'] })).toThrow(/palm/);
  });
});
