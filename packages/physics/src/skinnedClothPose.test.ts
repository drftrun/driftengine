import { describe, expect, it } from 'vitest';

import { SkinnedCloth } from './skinnedCloth.ts';
import { clothFloor } from './skinnedClothSetup.ts';
import type { ClothCollider, SkinnedClothSetup } from './skinnedClothSetup.ts';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Column-major translations, `count` of them, joint `j` moved by `moves[j]` where given. */
function joints(count: number, moves: Record<number, [number, number, number]> = {}): Float32Array {
  const out = new Float32Array(count * 16);
  for (let j = 0; j < count; j++) {
    out.set(IDENTITY, j * 16);
    const move = moves[j];
    if (move !== undefined) out.set(move, j * 16 + 12);
  }
  return out;
}

const translation = (x: number, y: number, z: number): Float32Array =>
  Float32Array.from([...IDENTITY.slice(0, 12), x, y, z, 1]);

/**
 * One particle, or several, each skinned wholly to joint 0 of an eight-joint rig whose inverse bind
 * matrices are identities, with a rest normal of +z, no gravity and no constraints.
 */
function particles(
  positions: number[],
  inverseMass: number[],
  extra: Partial<SkinnedClothSetup> = {},
): SkinnedClothSetup {
  const count = positions.length / 3;
  const weights = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) weights[i * 4] = 1;
  return {
    positions: new Float32Array(positions),
    normals: Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 2 ? 1 : 0)),
    inverseMass: new Float32Array(inverseMass),
    joints: new Float32Array(count * 4),
    weights,
    inverseBind: joints(8),
    distance: {
      pairs: new Uint32Array(0),
      rest: new Float32Array(0),
      compliance: new Float32Array(0),
    },
    parameters: { gravity: [0, 0, 0] },
    ...extra,
  };
}

const at = (cloth: SkinnedCloth, i: number): number[] =>
  Array.from(cloth.positions.subarray(i * 3, i * 3 + 3));

const near = (actual: number[], expected: number[], digits = 4): void => {
  expect(actual.length).toBe(expected.length);
  actual.forEach((v, i) => expect(v, `component ${i}`).toBeCloseTo(expected[i] as number, digits));
};

describe('a skinned cloth posed by a skeleton', () => {
  /*
   * **A kinematic particle is where skinning puts it, exactly.** Rest (1, 0, 0); joint 0 moved
   * (0, 2, 0), the model moved (5, 0, 0): it lands at (6, 2, 0). And through the second set of four:
   * half on joint 0 at rest and half on joint 6, moved (0, 2, 0) and named only in `joints2`, it
   * lands half way, at (1, 1, 0).
   */
  it('A KINEMATIC PARTICLE IS WHERE ITS SKINNING PUTS IT, BY ALL EIGHT INFLUENCES', () => {
    const cloth = new SkinnedCloth(particles([1, 0, 0], [0]));
    cloth.setPose(joints(8, { 0: [0, 2, 0] }), translation(5, 0, 0));
    cloth.advance(1 / 60);
    near(at(cloth, 0), [6, 2, 0]);

    const eight = new SkinnedCloth(
      particles([1, 0, 0], [0], {
        weights: new Float32Array([0.5, 0, 0, 0]),
        joints2: new Float32Array([6, 0, 0, 0]),
        weights2: new Float32Array([0.5, 0, 0, 0]),
      }),
    );
    eight.setPose(joints(8, { 6: [0, 2, 0] }), translation(0, 0, 0));
    eight.advance(1 / 60);
    near(at(eight, 0), [1, 1, 0]);
  });

  /*
   * **A max distance is a sphere around the skinned position.** A free particle at rest at the
   * origin, gravity −10, max distance 0.5: it hangs at (0, −0.5, 0) and no lower, and a scale of 2
   * on every max distance lets it hang to −1.
   */
  it('A MAX DISTANCE HOLDS A PARTICLE WITHIN ITS SPHERE, SCALED AS ASKED', () => {
    for (const [scale, depth] of [
      [1, -0.5],
      [2, -1],
    ] as const) {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], {
          limits: { maxDistance: new Float32Array([0.5]) },
          parameters: { gravity: [0, -10, 0], maxDistanceScale: scale },
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(2);
      near(at(cloth, 0), [0, depth, 0], 3);
    }
  });

  /*
   * **A pull holds a garment's shape against gravity, at one sag whatever the step.** A free
   * particle at rest at the origin, gravity −10, a pull of 1000 a second squared and some damping
   * to let it settle: it hangs 10 / 1000 = 0.01 below its skinned place at a step of 1/60, 1/120
   * and 1/240 alike. A share kept a step, scaled as `damping` is, would have hung it twice as far at
   * twice the step. The control: with no pull it falls through a metre in the same two seconds.
   */
  it('A PULL HOLDS A FREE PARTICLE AT ONE SAG BELOW ITS SKINNED PLACE, WHATEVER THE STEP', () => {
    for (const step of [1 / 60, 1 / 120, 1 / 240]) {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], {
          parameters: { gravity: [0, -10, 0], pull: 1000, damping: Math.log(0.25), step },
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(20);
      near(at(cloth, 0), [0, -0.01, 0], 5);
    }
    const loose = new SkinnedCloth(
      particles([0, 0, 0], [1], { parameters: { gravity: [0, -10, 0] } }),
    );
    loose.setPose(joints(8), translation(0, 0, 0));
    loose.advance(2);
    expect(at(loose, 0)[1]).toBeLessThan(-1);
  });

  /*
   * **A weight takes its share of the pull, particle by particle.** Four free particles a metre
   * apart, nothing joining them, the same pull of 1000 and gravity −10 as above, weighted 1, 0.5,
   * 0.25 and 0: each hangs where its own share of the pull holds it, 10 / (w · 1000) below its
   * skinned place — 0.01, 0.02 and 0.04 — at a step of 1/60 and of 1/240 alike, and the one
   * weighted 0 is not pulled at all and falls through a metre in two seconds, as a free particle.
   */
  it('A PULL WEIGHT HOLDS EACH PARTICLE AT THE SAG ITS OWN SHARE OF THE PULL GIVES', () => {
    for (const step of [1 / 60, 1 / 240]) {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0], [1, 1, 1, 1], {
          parameters: { gravity: [0, -10, 0], pull: 1000, damping: Math.log(0.25), step },
          pullWeights: new Float32Array([1, 0.5, 0.25, 0]),
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(2);
      expect(at(cloth, 3)[1]).toBeLessThan(-1);
      cloth.advance(18);
      near(at(cloth, 0), [0, -0.01, 0], 5);
      near(at(cloth, 1), [1, -0.02, 0], 5);
      near(at(cloth, 2), [2, -0.04, 0], 5);
    }
  });

  it('refuses a pull weight outside 0 to 1, or one for each particle it does not have', () => {
    for (const bad of [1.5, -0.1, Number.NaN]) {
      expect(
        () => new SkinnedCloth(particles([0, 0, 0], [1], { pullWeights: new Float32Array([bad]) })),
      ).toThrow(/pullWeights\[0\] is/);
    }
    expect(
      () => new SkinnedCloth(particles([0, 0, 0], [1], { pullWeights: new Float32Array(2) })),
    ).toThrow(/pullWeights has 2 entries for 1 particles/);
  });

  it('refuses a pull below zero, which would push a particle out of shape', () => {
    expect(() => new SkinnedCloth(particles([0, 0, 0], [1], { parameters: { pull: -1 } }))).toThrow(
      /a pull of -1/,
    );
  });

  /*
   * **A backstop is a sphere behind the skinned position the particle may not enter.** Normal +z,
   * backstop distance 0.1 and radius 1: its centre is 1.1 behind, at z = −1.1, so the particle can
   * come no closer to the body than z = −0.1. Dropped in at z = −0.5 it is put out at −0.1. A
   * frontstop is the same in front: distance 0.2, radius 1, centre at z = 1.2, surface at z = 0.2.
   */
  it('A BACKSTOP KEEPS A PARTICLE OUT OF ITS SPHERE BEHIND, AND A FRONTSTOP IN FRONT', () => {
    const back = new SkinnedCloth(
      particles([0, 0, 0], [1], { limits: { backstop: new Float32Array([0.1, 1]) } }),
    );
    back.setPose(joints(8), translation(0, 0, 0));
    back.positions[2] = -0.5;
    back.advance(1 / 60);
    near(at(back, 0), [0, 0, -0.1]);

    const front = new SkinnedCloth(
      particles([0, 0, 0], [1], { limits: { frontstop: new Float32Array([0.2, 1]) } }),
    );
    front.setPose(joints(8), translation(0, 0, 0));
    front.positions[2] = 0.6;
    front.advance(1 / 60);
    near(at(front, 0), [0, 0, 0.2]);
  });

  /*
   * **Colliders ride their joints.** A sphere of radius 0.5 on joint 1, which is moved to
   * (0, 3, 0): a particle at (0, 3.2, 0) is put out to its surface plus its thickness of 0.05, at
   * (0, 3.55, 0). A tapered capsule on joint 0 along +z from 0 to 2, radius 1 narrowing to 0.5: half
   * way along its radius is 0.75, so a particle at (0.3, 0, 1) goes to (0.8, 0, 1) with the 0.05.
   * And a collider sits where its frame puts it on its joint: a sphere framed 5 m along x on joint 2
   * puts a particle at (5.2, 0, 0) out to (5.55, 0, 0).
   */
  it('A SPHERE AND A TAPERED CAPSULE ON JOINTS PUT A PARTICLE OUT TO THEIR SURFACE PLUS ITS THICKNESS', () => {
    const sphere: ClothCollider = { joint: 1, radius: 0.5 };
    const capsule: ClothCollider = { joint: 0, radius: 1, radius2: 0.5, length: 2 };
    const framed: ClothCollider = { joint: 2, radius: 0.5, frame: translation(5, 0, 0) };
    const cloth = new SkinnedCloth(
      particles([0, 3.2, 0, 0.3, 0, 1, 5.2, 0, 0], [1, 1, 1], {
        colliders: [sphere, capsule, framed],
        limits: { thickness: new Float32Array([0.05, 0.05, 0.05]) },
      }),
    );
    cloth.setPose(joints(8, { 1: [0, 3, 0] }), translation(0, 0, 0));
    /* Free particles start where they are told, not where their joints would skin them. */
    cloth.positions.set([0, 3.2, 0, 0.3, 0, 1, 5.2, 0, 0]);
    cloth.advance(1 / 60);
    near(at(cloth, 0), [0, 3.55, 0]);
    near(at(cloth, 1), [0.8, 0, 1]);
    near(at(cloth, 2), [5.55, 0, 0]);
  });

  /*
   * **A floor is the world's.** At height 1, under a body that has fallen onto its side a metre up and four along: a particle a hand
   * under it comes up to it and its thickness of 0.05, one far below does too, however deep, and one above stays.
   */
  it('A FLOOR STAYS LEVEL WHERE IT IS WHILE THE BODY LIES DOWN ON IT, and lets nothing be under it', () => {
    const cloth = new SkinnedCloth(
      particles([0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1], {
        colliders: [clothFloor(1)],
        limits: { thickness: new Float32Array([0.05, 0.05, 0.05]) },
      }),
    );
    const fallen = Float32Array.from([0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 4, 1, 0, 1]);
    cloth.setPose(joints(8), fallen);
    cloth.positions.set([4, 0.9, 0, -30, -50, 7, 4, 1.2, 0]);
    cloth.advance(1 / 60);
    near(at(cloth, 0), [4, 1.05, 0]);
    near(at(cloth, 1), [-30, 1.05, 7]);
    near(at(cloth, 2), [4, 1.2, 0]);
  });

  /*
   * **And a plane on a joint goes with it**: a board on a back, facing +z of joint 1, which is moved to z = 2. What is before it stays
   * and what is behind it comes to its face. A sphere that names no joint is in the world, wherever the body goes.
   */
  it('A PLANE THAT NAMES A JOINT RIDES IT, AND ANY COLLIDER THAT NAMES NONE STANDS IN THE WORLD', () => {
    const cloth = new SkinnedCloth(
      particles([0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1], {
        colliders: [
          { joint: 1, plane: true },
          { radius: 0.5, frame: translation(0, 0, 9) },
        ],
      }),
    );
    cloth.setPose(joints(8, { 1: [0, 0, 2] }), translation(5, 0, 0));
    cloth.positions.set([1, 1, 1.5, 1, 1, 2.5, 0.2, 0, 9]);
    cloth.advance(1 / 60);
    near(at(cloth, 0), [1, 1, 2]);
    near(at(cloth, 1), [1, 1, 2.5]);
    near(at(cloth, 2), [0.5, 0, 9]);
  });

  it('IS HELD ABOVE A FLOOR THAT COMES LAST though a leg would press it through', () => {
    const cloth = new SkinnedCloth(
      particles([0, 0, 0], [1], { colliders: [{ joint: 0, radius: 0.3 }, clothFloor()] }),
    );
    cloth.setPose(joints(8), translation(0, 0.25, 0));
    cloth.positions.set([0, 0.1, 0]);
    cloth.advance(1 / 60);
    expect(at(cloth, 0)[1]).toBeCloseTo(0, 6);
  });

  /** One particle on a floor, sliding at a metre a second, for `seconds` under gravity. */
  const slid = (friction: number, seconds: number): number => {
    const cloth = new SkinnedCloth(
      particles([0, 0, 0], [1], {
        colliders: [clothFloor()],
        parameters: { substeps: 2, friction },
      }),
    );
    cloth.setPose(joints(8), translation(0, 0, 0));
    cloth.velocities.set([1, 0, 0]);
    for (let t = 0; t < seconds * 60; t += 1) cloth.advance(1 / 60);
    return at(cloth, 0)[0] as number;
  };

  /* **Coulomb's law, by hand**: at a metre a second with a coefficient of 0.5 it stops after v² / 2μg, 0.102 m, and stays there. */
  it('CLOTH ON A FLOOR STOPS WHERE ITS FRICTION HAS IT STOP, and slides on where it has none', () => {
    expect(slid(0.5, 1)).toBeCloseTo(0.102, 2);
    expect(slid(0.5, 3)).toBeCloseTo(slid(0.5, 1), 4);
    expect(slid(0.25, 2)).toBeCloseTo(0.204, 2);
    expect(slid(0, 1)).toBeCloseTo(1, 4);
  });

  /* On a slope of 30 degrees, whose tangent is 0.577: more than that holds, and less lets it go. A collider's own is taken over the garment's. */
  it('holds on a slope by the coefficient of what it lies on', () => {
    const lies = (own: number | undefined, garment: number): number => {
      const [c, s] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
      const frame = Float32Array.from([1, 0, 0, 0, 0, s, -c, 0, 0, c, s, 0, 0, 0, 0, 1]);
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], {
          colliders: [{ plane: true, frame, ...(own === undefined ? {} : { friction: own }) }],
          parameters: { substeps: 2, friction: garment },
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      for (let t = 0; t < 60; t += 1) cloth.advance(1 / 60);
      return Math.hypot(...at(cloth, 0));
    };
    expect(lies(undefined, 0.7)).toBeLessThan(0.002);
    expect(lies(0.7, 0)).toBeLessThan(0.002);
    expect(lies(undefined, 0.4)).toBeGreaterThan(0.5);
    expect(lies(0.4, 0.9)).toBeGreaterThan(0.5);
  });

  it('A LEG THAT SWINGS TAKES THE CLOTH ON IT ALONG, as fast as it goes itself', () => {
    const taken = (friction: number, steps: number): number => {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], {
          colliders: [{ joint: 1, plane: true, frame: clothFloor().frame as Float32Array }],
          parameters: { substeps: 2, friction },
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      for (let t = 1; t <= 60; t += 1) {
        if (t % steps === 0)
          cloth.setPose(joints(8, { 1: [t * 0.01, 0, 0] }), translation(0, 0, 0));
        if (t % steps === 0) cloth.advance(steps / 60);
      }
      return at(cloth, 0)[0] as number;
    };
    /* It has to be got up to speed first, 0.6 m/s at 0.6 g, in which it falls behind by three centimetres. */
    expect(taken(0.6, 1)).toBeCloseTo(0.569, 2);
    expect(taken(0.6, 2)).toBeCloseTo(0.569, 2);
    expect(taken(0, 1)).toBeCloseTo(0, 5);
  });

  it('IS NOT HELD BY WHAT IT LIES ON where its seam pulls it off', () => {
    const cloth = new SkinnedCloth(
      particles([0, 0, 0], [1], {
        colliders: [clothFloor()],
        limits: { maxDistance: new Float32Array([0.1]) },
        parameters: { friction: 5 },
      }),
    );
    cloth.setPose(joints(8), translation(0, 0, 0));
    cloth.advance(1 / 60);
    for (let t = 1; t <= 30; t += 1) {
      cloth.setPose(joints(8, { 0: [t * 0.02, 0, 0] }), translation(0, 0, 0));
      cloth.advance(1 / 60);
      expect(t * 0.02 - (at(cloth, 0)[0] as number)).toBeLessThan(0.1001);
    }
  });

  it('refuses friction below nothing', () => {
    const made = (extra: Partial<SkinnedClothSetup>) => () =>
      new SkinnedCloth(particles([0, 0, 0], [1], extra));
    expect(made({ parameters: { friction: -1 } })).toThrow(/friction is -1/);
    expect(made({ colliders: [{ ...clothFloor(), friction: -0.1 }] })).toThrow(
      /collider 0 has friction -0.1/,
    );
  });

  it('refuses a collider with neither a radius nor a plane, and one on a joint there is not', () => {
    const made = (collider: ClothCollider) => () =>
      new SkinnedCloth(particles([0, 0, 0], [1], { colliders: [collider] }));
    expect(made({ joint: 0 })).toThrow(/collider 0 has radius undefined/);
    expect(made({ joint: 8, plane: true })).toThrow(/collider 0 is on joint 8 of 8/);
    expect(made(clothFloor())).not.toThrow();
  });

  /*
   * **A teleport resets rather than flings.** The model jumps 100 m in one pose; past a teleport
   * distance of 1 m the cloth resets, so the free particle is at its skinned position with no
   * velocity, instead of a hundred metres behind its body at six kilometres an hour.
   */
  it('A TELEPORT PAST ITS THRESHOLD RESETS THE CLOTH TO ITS SKINNED POSE', () => {
    const cloth = new SkinnedCloth(
      particles([0, 1, 0], [1], { parameters: { gravity: [0, 0, 0], teleportDistance: 1 } }),
    );
    cloth.setPose(joints(8), translation(0, 0, 0));
    cloth.advance(1 / 60);
    cloth.setPose(joints(8), translation(100, 0, 0));
    cloth.advance(1 / 60);
    near(at(cloth, 0), [100, 1, 0]);
    near(Array.from(cloth.velocities), [0, 0, 0]);
  });

  /*
   * **Inertia is how much of the character's motion the cloth keeps as its own.** A free particle
   * at rest at the origin, the model moved 1 m along x in one step. At inertia 1 — fully in the world
   * — it stays where it was; at 0 it moves with the character, as if simulated in its space.
   */
  it('INERTIA 1 LEAVES A FREE PARTICLE IN THE WORLD, AND 0 CARRIES IT WITH THE CHARACTER', () => {
    for (const [inertia, x] of [
      [1, 0],
      [0, 1],
    ] as const) {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], {
          parameters: { gravity: [0, 0, 0], linearInertia: inertia, angularInertia: inertia },
        }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(1 / 60);
      cloth.setPose(joints(8), translation(1, 0, 0));
      cloth.advance(1 / 60);
      near(at(cloth, 0), [x, 0, 0]);
    }
  });

  /* A reset puts every particle where skinning puts it, at rest, and blends from there. */
  it('reset puts every particle at its skinned position with no velocity', () => {
    const cloth = new SkinnedCloth(particles([0, 0, 0, 1, 0, 0], [1, 1]));
    cloth.setPose(joints(8, { 0: [0, 0, 3] }), translation(0, 0, 0));
    cloth.positions.fill(9);
    cloth.velocities.fill(9);
    cloth.reset();
    near(Array.from(cloth.positions), [0, 0, 3, 1, 0, 3]);
    near(Array.from(cloth.velocities), [0, 0, 0, 0, 0, 0]);
  });

  /*
   * A weight on a metre of thread, worn 35 degrees off where it hangs, and forty steps to settle in. They were all run at once and
   * the blend after them began from how it is worn, so four steps later it was at 30 again. A swing of a metre takes two seconds
   * and is at the bottom after half of one, which is thirty steps.
   */
  it('A RESET LEAVES IT HANGING, which its blend does not take back', () => {
    const lean = (35 * Math.PI) / 180;
    const cloth = new SkinnedCloth(
      particles([0, 0, 0, Math.sin(lean), -Math.cos(lean), 0], [0, 1], {
        distance: {
          pairs: new Uint32Array([0, 1]),
          rest: new Float32Array([1]),
          compliance: new Float32Array(1),
        },
        parameters: { settleSteps: 40, blendSteps: 4 },
      }),
    );
    const leans: number[] = [];
    for (let picture = 0; picture < 6; picture++) {
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(1 / 60);
      const [x, y] = at(cloth, 1) as [number, number];
      leans.push((Math.atan2(x, -y) * 180) / Math.PI);
    }
    expect(leans.at(-1)).toBeLessThan(35 / 2);
    for (let k = 1; k < leans.length; k++)
      expect(leans[k], `picture ${k + 1} of ${leans.map(Math.round).join(', ')}`).toBeLessThan(
        leans[k - 1] as number,
      );
  });

  /*
   * **A held particle is drawn at the frame's pose, whatever is left of a step.** The model moves
   * 2 m along x and the frame runs two steps, which `clothControl.test.ts` holds to even fractions of
   * the way: the kinematic particle is 2 m along at any alpha, where its body is drawn. And a frame of
   * two more steps given no new pose leaves it there, rather than reaching back for the old pose and
   * walking it forward again.
   */
  it("A HELD PARTICLE IS DRAWN AT THE FRAME'S POSE, AND A FRAME WITH NO NEW POSE STAYS PUT", () => {
    const cloth = new SkinnedCloth(particles([0, 0, 0], [0]));
    cloth.setPose(joints(8), translation(0, 0, 0));
    cloth.setPose(joints(8), translation(2, 0, 0));
    expect(cloth.advance(1 / 30)).toBe(2);
    const drawn = new Float32Array(3);
    for (const alpha of [0, 0.5, 1]) {
      cloth.interpolate(alpha, drawn);
      near(Array.from(drawn), [2, 0, 0]);
    }
    cloth.advance(1 / 30);
    cloth.interpolate(0, drawn);
    near(Array.from(drawn), [2, 0, 0]);
    near(at(cloth, 0), [2, 0, 0]);
  });

  /*
   * **Settle steps run in the first pictures after a reset; blend steps share the simulation in beside them.** Hanging 0.5
   * below its max distance under gravity, a particle is there after the four pictures its steps are shared out over, however
   * little time they had. A blend of two steps draws half of the first step's fall: one step of −10 m/s² at
   * 1/60 s falls 10/3600 m, and blended it falls half that.
   */
  it('settles at a reset, and blends the simulation in over the steps after it', () => {
    const settled = new SkinnedCloth(
      particles([0, 0, 0], [1], {
        limits: { maxDistance: new Float32Array([0.5]) },
        parameters: { gravity: [0, -10, 0], settleSteps: 120 },
      }),
    );
    settled.setPose(joints(8), translation(0, 0, 0));
    near(at(settled, 0), [0, 0, 0]);
    for (let picture = 0; picture < 4; picture++) settled.advance(0);
    near(at(settled, 0), [0, -0.5, 0], 3);

    const fall = (blendSteps: number): number => {
      const cloth = new SkinnedCloth(
        particles([0, 0, 0], [1], { parameters: { gravity: [0, -10, 0], blendSteps } }),
      );
      cloth.setPose(joints(8), translation(0, 0, 0));
      cloth.advance(1 / 60);
      return at(cloth, 0)[1] as number;
    };
    expect(fall(0)).toBeCloseTo(-10 / 3600, 6);
    expect(fall(2)).toBeCloseTo(-10 / 3600 / 2, 6);
  });
});
