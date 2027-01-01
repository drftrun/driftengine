/** A coat's skirt out of what it is made of, and the body it hangs on out of the body's own mesh. */
import { describe, expect, it } from 'vitest';
import { CLOTHS, bindToSheet, clothSheet } from './clothSheet.ts';
import { clothFitted } from './clothFitted.ts';
import { limbColliders } from './limbColliders.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import { clothFloor, validateClothSetup } from './skinnedClothSetup.ts';
import type { ClothCollider, SkinnedClothSetup } from './skinnedClothSetup.ts';

const near = (actual: ArrayLike<number>, expected: readonly number[], digits = 5): void => {
  expect(Array.from(actual)).toHaveLength(expected.length);
  expected.forEach((v, i) => expect(actual[i], `${i}`).toBeCloseTo(v, digits));
};
/** A sheet that hangs from y = 1: `across` by `down` points, ten centimetres apart. */
const hung = (across: number, down: number) => ({
  positions: Float32Array.from({ length: across * down * 3 }, (_, i) => {
    const v = Math.floor(i / 3);
    return [0.1 * (v % across), 1 - 0.1 * Math.floor(v / across), 0][i % 3] as number;
  }),
  across,
  down,
});
const PAPER = { weight: 0.5, stiffness: 10, thickness: 0.004, swing: 0.25, friction: 0.4 };

describe('a sheet of cloth', () => {
  it('WEIGHS WHAT ITS CLOTH WEIGHS, each point its share of the squares round it, and hangs by its first row', () => {
    const { inverseMass } = clothSheet(hung(3, 3), PAPER);
    /* Squares of ten by ten centimetres are 5 g each. The two triangles of one are cut the same way, so a corner has a third or two of it. */
    near(inverseMass.subarray(0, 3), [0, 0, 0]);
    expect(1 / (inverseMass[4] as number)).toBeCloseTo(0.005, 6);
    expect(1 / (inverseMass[3] as number)).toBeCloseTo(0.0025, 6);
    expect(1 / (inverseMass[6] as number) + 1 / (inverseMass[8] as number)).toBeCloseTo(0.0025, 6);
  });

  it('does not stretch along its threads, gives aslant, and bends as hard as it is stiff', () => {
    const { distance } = clothSheet(hung(3, 3), PAPER);
    const of = (a: number, b: number): [number, number] => {
      const k = Array.from({ length: distance.rest.length }, (_, i) => i).find(
        (i) => distance.pairs[i * 2] === a && distance.pairs[i * 2 + 1] === b,
      ) as number;
      return [distance.rest[k] as number, distance.compliance[k] as number];
    };
    near(of(3, 4), [0.1, 0]);
    near(of(1, 4), [0.1, 0]);
    near(of(0, 4), [Math.SQRT2 / 10, 0.012]);
    near(of(3, 5), [0.2, 0.1]);
    near(of(1, 7), [0.2, 0.1]);
  });

  it('is slowed by the air the more the lighter it is, and can fly out level and no higher', () => {
    const { parameters, limits, tethers } = clothSheet(hung(2, 11), PAPER);
    expect(parameters.damping).toBeCloseTo(Math.log(0.25), 6);
    expect(parameters.drag).toBeCloseTo(-0.44, 6);
    expect(parameters.friction).toBe(0.4);
    expect(parameters.pull ?? 0).toBe(0);
    /* A metre long: held at its seam, 12 mm of play to the eighth part, and 1.35 · 0.92 ^ 0.8 m of it at the hem. */
    near(limits.maxDistance.subarray(0, 2), [0, 0]);
    expect(limits.maxDistance[21]).toBeCloseTo(0.012 + 1.35 * 0.92 ** 0.8, 5);
    expect(tethers.lengths[tethers.lengths.length - 1]).toBeCloseTo(1.02, 5);
    expect(tethers.anchors[tethers.anchors.length - 1]).toBe(1);
  });

  it('CLOSES ROUND A BODY where it is told to, with no seam in it', () => {
    const [across, down] = [8, 4];
    const ring = Float32Array.from({ length: across * down * 3 }, (_, i) => {
      const v = Math.floor(i / 3);
      const at = ((v % across) / across) * Math.PI * 2;
      return [0.2 * Math.sin(at), 1 - 0.1 * Math.floor(v / across), 0.2 * Math.cos(at)][
        i % 3
      ] as number;
    });
    const open = clothSheet({ positions: ring, across, down }, PAPER);
    const closed = clothSheet({ positions: ring, across, down, isClosed: true }, PAPER);
    expect(closed.triangles.length - open.triangles.length).toBe(3 * 2 * 3);
    /* And it faces away from what is in it. */
    for (let v = 0; v < across * down; v += 1)
      expect(
        (closed.normals[v * 3] as number) * (ring[v * 3] as number) +
          (closed.normals[v * 3 + 2] as number) * (ring[v * 3 + 2] as number),
      ).toBeGreaterThan(0.15);
    const joints = new Float32Array(across * down * 4);
    const weights = Float32Array.from(joints, (_, i) => (i % 4 === 0 ? 1 : 0));
    const inverseBind = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const setup = { ...closed, joints, weights, inverseBind, colliders: [clothFloor(0.75)] };
    expect(() => validateClothSetup(setup)).not.toThrow();
    const cloth = new SkinnedCloth(setup);
    cloth.setPose(inverseBind, inverseBind);
    for (let t = 0; t < 120; t += 1) cloth.advance(1 / 60);
    for (let v = 0; v < across * down; v += 1) {
      expect(cloth.positions[v * 3 + 1] as number).toBeGreaterThan(0.75);
      expect(
        Math.hypot(cloth.positions[v * 3] as number, cloth.positions[v * 3 + 2] as number),
      ).toBeLessThan(0.45);
    }
  });

  it('has every cloth it knows by name be one, the heavier the less the air does with it', () => {
    for (const cloth of Object.values(CLOTHS)) {
      expect(cloth.weight).toBeGreaterThan(0);
      expect(cloth.swing).toBeGreaterThan(0);
      expect(cloth.swing).toBeLessThan(1);
    }
    expect(CLOTHS.silk.weight).toBeLessThan(CLOTHS.shirt.weight);
    expect(CLOTHS.raincoat.weight).toBeLessThan(CLOTHS.leather.weight);
  });

  it('refuses a sheet that is none, and cloth that weighs nothing', () => {
    expect(() => clothSheet(hung(1, 3), PAPER)).toThrow(/two points across and two down/);
    expect(() => clothSheet({ ...hung(3, 3), down: 4 }, PAPER)).toThrow(/3 by 4 points and has 9/);
    expect(() => clothSheet(hung(3, 3), { ...PAPER, weight: 0 })).toThrow(/weight is 0/);
  });
});

describe('what is drawn, on a sheet', () => {
  it('GOES WITH THE TRIANGLE IT LIES ON, by where on it and how far off it is', () => {
    const sheet = clothSheet(hung(3, 3), PAPER);
    /* In the middle of the lower right square's first triangle, two millimetres before it; and one that hangs on nothing. */
    const bound = bindToSheet(
      Float32Array.from([0.13, 0.87, 0.002, 5, 5, 5]),
      sheet,
      Float32Array.from([1, 0]),
    );
    const at = [0, 1, 2].map((k) => {
      const [a, b, c] = [0, 1, 2].map(
        (q) => sheet.positions[(bound.triangles[q] as number) * 3 + k] as number,
      ) as [number, number, number];
      return (
        a + (b - a) * (bound.coordinates[0] as number) + (c - a) * (bound.coordinates[1] as number)
      );
    });
    near(at, [0.13, 0.87, 0]);
    expect(Math.abs(bound.offsets[0] as number)).toBeCloseTo(0.002, 6);
    near(bound.weights, [1, 0]);
    expect(bound.rest).toBe(sheet.positions);
  });
});

/** Where a collider has its frame, which every one of these has. */
const framed = (one: ClothCollider | undefined): Float32Array => one?.frame ?? new Float32Array(16);

describe('a body measured by its mesh', () => {
  /* A leg from (0, 1, 0) down to (0, 0, 0) that is a round 0.1 at the top and 0.06 at the bottom, of two joints, each its own bind. */
  const RINGS = 21;
  const ROUND = 40;
  const count = RINGS * ROUND + 1;
  const positions = new Float32Array(count * 3);
  for (let v = 0; v < count - 1; v += 1) {
    const t = Math.floor(v / ROUND) / (RINGS - 1);
    const at = ((v % ROUND) / ROUND) * Math.PI * 2;
    const r = 0.1 - 0.04 * t;
    positions.set([Math.cos(at) * r, 1 - t, Math.sin(at) * r], v * 3);
  }
  /* One point of a buckle that stands out half a metre, which is not what the leg is as thick as. */
  positions.set([0.5, 0.8, 0], (count - 1) * 3);
  const mesh = {
    positions,
    joints: new Float32Array(count * 4),
    weights: Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)),
  };
  const bind = (y: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, 0, 1];
  const inverseBind = Float32Array.from([...bind(1), ...bind(0), ...bind(1.1)]);

  it('IS AS THICK AS ALL BUT THE FARTHEST TWENTIETH OF IT, at either end, along the bone', () => {
    const [leg] = limbColliders(mesh, inverseBind, [{ from: 0, to: 1 }]);
    expect(leg?.joint).toBe(0);
    expect(leg?.length).toBeCloseTo(1, 5);
    expect(leg?.radius).toBeGreaterThan(0.09);
    expect(leg?.radius).toBeLessThan(0.101);
    expect(leg?.radius2).toBeGreaterThan(0.06);
    expect(leg?.radius2).toBeLessThan(0.074);
    /* Its frame is in the joint's space: it begins where the joint is and goes down. */
    near(framed(leg).subarray(8, 15), [0, -1, 0, 0, 0, 0, 0], 2.7);
  });

  it('COUNTS THE FLESH ANOTHER JOINT HOLDS FOR IT, where a turn is shared out along a limb and it is told so', () => {
    /* The same leg with its top held by a joint that has half of its turn, less and less to where it is halfway down. */
    const weights = new Float32Array(count * 4);
    const joints = new Float32Array(count * 4);
    for (let v = 0; v < count; v += 1) {
      const t = 1 - (positions[v * 3 + 1] as number);
      const helps = Math.max(0, 1 - t * 2);
      joints[v * 4 + 1] = 2;
      weights.set([1 - helps, helps], v * 4);
    }
    const shared = { positions, joints, weights };
    const [whole] = limbColliders(mesh, inverseBind, [{ from: 0, to: 1 }]);
    const [alone] = limbColliders(shared, inverseBind, [{ from: 0, to: 1 }]);
    expect(alone?.radius).toBeLessThan((whole?.radius as number) - 0.005);
    const [both] = limbColliders(shared, inverseBind, [{ from: 0, to: 1, with: [2] }]);
    expect(both).toEqual(whole);
  });

  it('IS TWO WHERE IT IS HALVED, as thick in the middle as it is there: a calf is no line between a knee and an ankle', () => {
    const calf = positions.slice();
    for (let v = 0; v < count - 1; v += 1) {
      const t = Math.floor(v / ROUND) / (RINGS - 1);
      const by = 1 + Math.max(0, 0.4 - Math.abs(t - 0.5)) * 1.5;
      calf[v * 3] = (calf[v * 3] as number) * by;
      calf[v * 3 + 2] = (calf[v * 3 + 2] as number) * by;
    }
    const all = limbColliders({ ...mesh, positions: calf }, inverseBind, [
      { from: 0, to: 1, isHalved: true, friction: 0.2 },
    ]);
    expect(all.length).toBe(2);
    const [upper, lower] = all;
    /* 0.08 there, and 1.6 times that. */
    expect(upper?.radius2).toBeCloseTo(0.128, 2);
    expect(lower?.radius).toBe(upper?.radius2);
    expect(lower?.radius2).toBeLessThan(0.1);
    for (const one of all) {
      expect(one.length).toBeCloseTo(0.5, 4);
      expect(one.friction).toBe(0.2);
    }
    near(framed(lower).subarray(8, 15), [0, -1, 0, 0, 0, -0.5, 0], 2.7);
  });

  it('has a ball for a seat, on the hips where it stays when the leg goes up, and a little smaller than it measures', () => {
    const [leg, seat] = limbColliders(mesh, inverseBind, [
      { from: 0, to: 1 },
      { from: 0, to: 1, on: 2, isBall: true },
    ]);
    expect(seat?.joint).toBe(2);
    expect(seat?.length ?? 0).toBe(0);
    expect(seat?.radius).toBeCloseTo((leg?.radius as number) * 0.9, 6);
    near(framed(seat).subarray(12, 15), [0, -0.1, 0], 2.7);
  });

  it('BEGINS NO THICKER THAN WHAT IS WORN OVER IT LEAVES ROOM FOR, and is no stick for a dent in that', () => {
    const limbs = [
      { from: 0, to: 1 },
      { from: 0, to: 1, isBall: true },
    ];
    const [leg, seat] = limbColliders(mesh, inverseBind, limbs);
    /* A garment 0.09 from the bone at the hip and close to it lower down, to lie 0.005 off it. */
    const worn = { positions: [0.09, 1, 0, 0, 1, 0.085, 0.03, 0.2, 0], gap: 0.005 };
    const [under, sat] = limbColliders(mesh, inverseBind, limbs, {
      ...worn,
      positions: [0.095, 1, 0],
    });
    expect(under?.radius).toBeCloseTo(0.09, 2.7);
    expect(sat?.radius).toBeCloseTo(seat?.radius as number, 5);
    /* And where it ends it is as thick as it was, however near something hangs. */
    const [low, less] = limbColliders(mesh, inverseBind, limbs, worn);
    expect(low?.radius2).toBe(leg?.radius2);
    expect(less?.radius).toBeCloseTo(0.08, 5);
    const [dented, dent] = limbColliders(mesh, inverseBind, limbs, {
      ...worn,
      positions: [0.01, 1, 0],
    });
    expect(dented?.radius).toBeCloseTo((leg?.radius as number) * 0.85, 5);
    expect(dent?.radius).toBeCloseTo((seat?.radius as number) * 0.65, 5);
  });

  it('BEGINS FARTHER IN WHERE IT STILL IS TOO THICK FOR THAT: a coat is not cut round the side of a hip, and a leg is no thinner for it', () => {
    /* A coat 0.075 from the bone on one side of the hip, and far from it on the others. */
    const positions2 = [0.075, 1, 0, 0.075, 0.9, 0, -0.2, 1, 0, 0, 1, 0.2, 0, 1, -0.2];
    const limbs = [{ from: 0, to: 1, isHalved: true }];
    const over = { positions: positions2, gap: 0.005 };
    const [whole] = limbColliders(mesh, inverseBind, limbs);
    const [upper, lower] = limbColliders(mesh, inverseBind, limbs, over);
    const radius = upper?.radius as number;
    expect(radius).toBeCloseTo((whole?.radius as number) * 0.85, 5);
    /* Its far side there stands out of the coat by less than a centimetre, where it was a centimetre and a half. */
    const [x] = framed(upper).subarray(12, 15) as unknown as [number, number, number];
    expect(x).toBeLessThan(-0.005);
    expect(x + radius + over.gap - 0.075).toBeLessThan(0.0075);
    expect(0 + radius + over.gap - 0.075).toBeGreaterThan(0.01);
    /* Half way down it is where it was, and so is all below that. */
    const end = [0, 1, 2].map(
      (k) =>
        (framed(upper)[12 + k] as number) +
        (framed(upper)[8 + k] as number) * (upper?.length as number),
    );
    expect(end[0]).toBeCloseTo(0, 5);
    expect(end[1]).toBeCloseTo(-0.5, 5);
    expect(lower).toEqual(limbColliders(mesh, inverseBind, limbs)[1]);
  });

  it('LIES WHERE ITS FLESH IS AND NOT ON ITS BONE: a thigh is behind its bone at the hip and round it at the knee', () => {
    /* The same leg with its middle 0.04 behind the bone at the hip, 0.02 half way and on it at the knee. */
    const behind = positions.slice();
    for (let v = 0; v < count - 1; v += 1)
      behind[v * 3 + 2] =
        (behind[v * 3 + 2] as number) - 0.04 * (1 - Math.floor(v / ROUND) / (RINGS - 1));
    const [leg, seat] = limbColliders({ ...mesh, positions: behind }, inverseBind, [
      { from: 0, to: 1 },
      { from: 0, to: 1, isBall: true },
    ]);
    const [round] = limbColliders(mesh, inverseBind, [{ from: 0, to: 1 }]);
    /* As thick as the round one, where one on the bone would be a third thicker. */
    expect(leg?.radius).toBeCloseTo(round?.radius as number, 2);
    const at = framed(leg);
    expect(at[14]).toBeLessThan(-0.028);
    expect(at[14]).toBeGreaterThan(-0.04);
    /* And it ends nearer the bone than it began. */
    const end = (at[14] as number) + (at[10] as number) * (leg?.length as number);
    expect(end).toBeGreaterThan(-0.012);
    expect(framed(seat)[14]).toBeCloseTo(at[14] as number, 6);
  });

  it('IS ONE BAR FROM HIP TO HIP FOR A SEAT, on the hips, as thick at each end as each side is', () => {
    /* A second leg half as thick, 0.3 to the other side, on joints of its own. */
    const other = positions.map((at, i) => (i % 3 === 1 ? at : at / 2) + (i % 3 === 0 ? 0.3 : 0));
    const two = {
      positions: Float32Array.from([...positions, ...other]),
      joints: Float32Array.from({ length: count * 8 }, (_, i) =>
        i >= count * 4 && i % 4 === 0 ? 3 : 0,
      ),
      weights: Float32Array.from([...mesh.weights, ...mesh.weights]),
    };
    const beside = (y: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -0.3, -y, 0, 1];
    const binds = Float32Array.from([...inverseBind, ...beside(1), ...beside(0)]);
    const [one, both] = limbColliders(two, binds, [
      { from: 0, to: 1, on: 2, isBall: true },
      { from: 0, to: 1, on: 2, isBall: true, across: { from: 3, to: 4 } },
    ]);
    expect(both?.joint).toBe(2);
    expect(both?.length).toBeCloseTo(0.3, 3);
    expect(both?.radius).toBeCloseTo(one?.radius as number, 6);
    expect(both?.radius2).toBeCloseTo((one?.radius as number) / 2, 3);
    near(framed(both).subarray(8, 11), [1, 0, 0]);
    near(framed(both).subarray(12, 15), Array.from(framed(one).subarray(12, 15)));
  });

  it('is as thick as it is told where nothing of the mesh is on the bone', () => {
    const [arm] = limbColliders(mesh, inverseBind, [{ from: 1, to: 0, radius: 0.05 }]);
    expect(arm?.radius).toBe(0.05);
    expect(() => limbColliders(mesh, inverseBind, [{ from: 1, to: 0 }])).toThrow(
      /joint 1 .* no radius/,
    );
  });
});

it('IS CUT TO WHO WEARS IT: no thread shorter than it takes to go round them, and the rest as they were', () => {
  /* A band of four points round the y axis, 0.1 out, on a joint a metre up that is turned a quarter about y, and a leg of 0.15 in it. */
  const turned = [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, -1, 0, 1];
  const setup: SkinnedClothSetup = {
    positions: Float32Array.from([0.1, 0.5, 0, 0, 0.5, 0.1, -0.1, 0.5, 0, 0, 0.5, -0.1, 0.1, 3, 0]),
    inverseMass: Float32Array.from([1, 1, 1, 1, 1]),
    inverseBind: Float32Array.from(turned),
    joints: new Float32Array(20),
    weights: new Float32Array(20).map((_, i) => (i % 4 === 0 ? 1 : 0)),
    parameters: {},
    distance: {
      pairs: Uint32Array.from([0, 1, 1, 2, 0, 4]),
      rest: Float32Array.from([0.1414, 0.5, 2.5]),
      compliance: new Float32Array(3),
    },
    tethers: {
      particles: Uint32Array.of(1),
      anchors: Uint32Array.of(0),
      lengths: Float32Array.of(0.15),
    },
    colliders: [
      {
        joint: 0,
        radius: 0.15,
        length: 1,
        frame: Float32Array.from([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]),
      },
    ],
  };
  const { distance, tethers, positions } = clothFitted(setup);
  /* Two points a quarter apart on a circle of 0.15. */
  expect(distance.rest[0]).toBeCloseTo(0.15 * Math.SQRT2, 5);
  expect(distance.rest[1]).toBeCloseTo(0.5, 6);
  expect(distance.rest[2]).toBeCloseTo(Math.hypot(2.5, 0.05), 5);
  expect(tethers?.lengths[0]).toBeCloseTo(0.15 * Math.SQRT2, 5);
  expect(positions).toBe(setup.positions);
  expect(clothFitted({ ...setup, colliders: [] }).distance).toBe(setup.distance);
});
