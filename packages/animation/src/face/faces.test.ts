import { withMorphArc } from '@driftengine/core';
import { validateMeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { FaceMaker } from './faceMaker.ts';
import { faceWays } from './faceWays.ts';
import { BALL, EYES, madeHead } from './fixture.ts';
import type { FaceHead } from './head.ts';
import { lidsOnEyes } from './lidsOnEyes.ts';

type Three = [number, number, number];
const placeOf = (at: ArrayLike<number>, v: number): Three =>
  [at[v * 3], at[v * 3 + 1], at[v * 3 + 2]] as Three;
const apart = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
  Math.hypot(
    (a[0] as number) - (b[0] as number),
    (a[1] as number) - (b[1] as number),
    (a[2] as number) - (b[2] as number),
  );
const to = (m: Float32Array, [x, y, z]: Three): Three =>
  [0, 1, 2].map(
    (c) =>
      (m[c] as number) * x +
      (m[4 + c] as number) * y +
      (m[8 + c] as number) * z +
      (m[12 + c] as number),
  ) as Three;
/** Where a point is with a shape at its full weight. */
const shaped = (skin: FaceHead['skin'], name: string, v: number): Three => {
  const o = (v * (skin.morphTargetCount ?? 0) + (skin.morphNames ?? []).indexOf(name)) * 3;
  return placeOf(skin.positions, v).map(
    (x, c) => x + (skin.morphTargets?.[o + c] as number),
  ) as Three;
};
const own = (skin: FaceHead['skin'], near: ArrayLike<number>): number => {
  let best = 0;
  for (let v = 1; v < skin.positions.length / 3; v += 1)
    if (apart(placeOf(skin.positions, v), near) < apart(placeOf(skin.positions, best), near))
      best = v;
  return best;
};

const head = lidsOnEyes(madeHead());
const maker = new FaceMaker(head);
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

/** The edge of the lids round one eye, and how far each point of it is along it, from corner to corner. */
const edges = (one: FaceHead, eye: 0 | 1) =>
  Array.from(one.eyes?.[eye].rim ?? [], (v) => {
    const x = Math.abs(placeOf(one.skin.positions, v)[0]);
    return { v, t: (x - 0.0175) / 0.028 };
  });

describe('a face from a seed', () => {
  it('IS THE HEAD ITSELF AT NO STRENGTH, AND NEARLY THAT AT VERY LITTLE', () => {
    expect(maker.from(5, 0).skin).toBe(head.skin);
    const { skin } = maker.from(5, 0.01);
    let most = 0;
    for (let v = 0; v < skin.positions.length / 3; v += 1) {
      most = Math.max(most, apart(placeOf(skin.positions, v), placeOf(head.skin.positions, v)));
      most = Math.max(most, apart(shaped(skin, 'blink', v), shaped(head.skin, 'blink', v)));
    }
    /* Three tenths of a millimetre: a hundredth of what people differ by, and what putting a blink right again rounds off. */
    expect(most).toBeLessThan(3e-4);
  });

  it('is the same again for the same seed and another for another', () => {
    const again = new FaceMaker(head).from(7);
    expect(again.skin.positions).toEqual(maker.from(7).skin.positions);
    expect(maker.apart(maker.weights(7), maker.weights(8))).toBeGreaterThan(0.001);
  });

  it('KEEPS ALL THAT ONE PICTURE AND ONE SET OF SHAPES GO BY', () => {
    const { skin } = maker.from(3);
    expect(() => validateMeshData(skin)).not.toThrow();
    expect(skin.indices).toBe(head.skin.indices);
    expect(skin.uvs).toBe(head.skin.uvs);
    expect(skin.morphNames).toEqual(['blink', 'jaw', 'smile', 'frown']);
    for (let v = 0; v < skin.normals.length / 3; v += 1)
      expect(Math.hypot(...placeOf(skin.normals, v))).toBeCloseTo(1, 4);
  });

  it('LEAVES THE NECK WHERE THE BODY HAS IT', () => {
    const { skin } = maker.from(11, 1.5);
    for (let v = 0; v < skin.positions.length / 3; v += 1)
      if ((head.skin.positions[v * 3 + 1] as number) < -0.171)
        expect(placeOf(skin.positions, v)).toEqual(placeOf(head.skin.positions, v));
  });

  it('NOBODY IS THE MIDDLE OF EVERYBODY', () => {
    const none = new Float64Array(maker.count);
    const far = Array.from({ length: 300 }, (_, i) => maker.apart(maker.weights(i), none));
    const mean = far.reduce((a, b) => a + b, 0) / far.length;
    expect(Math.min(...far)).toBeGreaterThan(0.75 * mean);
  });

  it('FOLDS NO SKIN, OF NOBODY', () => {
    for (const seed of SEEDS.slice(0, 16)) {
      const { skin } = maker.from(seed);
      let [turned, looked] = [0, 0];
      for (let t = 0; t < skin.indices.length; t += 3) {
        const n = (at: Float32Array): Three => {
          const [a, b, c] = [0, 1, 2].map((k) => placeOf(at, skin.indices[t + k] as number)) as [
            Three,
            Three,
            Three,
          ];
          const [u, w] = [b, c].map((p) => p.map((x, k) => x - (a[k] as number))) as [Three, Three];
          return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        };
        const [was, is] = [n(head.skin.positions), n(skin.positions)];
        const corners = [0, 1, 2].map((k) =>
          placeOf(head.skin.positions, skin.indices[t + k] as number),
        ) as [Three, Three, Three];
        const long = Math.max(
          apart(corners[0], corners[1]),
          apart(corners[1], corners[2]),
          apart(corners[2], corners[0]),
        );
        /* This head has slivers in the very corner of its mouth, a tenth of a millimetre wide, whose side means nothing. */
        if (Math.hypot(...was) / long < 0.0002) continue;
        looked += 1;
        if (was[0] * is[0] + was[1] * is[1] + was[2] * is[2] < 0) turned += 1;
      }
      expect(looked).toBeGreaterThan(14000);
      expect(turned, `seed ${seed}`).toBe(0);
    }
  });
});

describe('what a face is not', () => {
  it('A DOLL: EVERY EYE IS AS LARGE AS EYES ARE, HOWEVER LARGE THE BALL IT CAME WITH', () => {
    const large = {
      ...head,
      eyes: head.eyes?.map((eye) => ({ ...eye, drawn: { middle: EYES[0], radius: 0.016 } })),
    } as unknown as FaceHead;
    const [left] = new FaceMaker(large).from(4, 1.5).eyes;
    const size = apart(
      to(left?.matrix as Float32Array, [...EYES[0]]),
      to(left?.matrix as Float32Array, [EYES[0][0] + 0.016, 0, EYES[0][2]]),
    );
    expect(size).toBeCloseTo(BALL, 7);
  });

  it('A GRIMACE: A WAY THAT OPENS THE MOUTH LEAVES IT SHUT, AND NO JAW IS NEEDED FOR IT', () => {
    const { skin } = head;
    const jaw = (skin.morphNames ?? []).indexOf('jaw');
    const count = skin.morphTargetCount ?? 1;
    /* Somebody scanned with their mouth open: a third of what the jaw does. */
    const offsets = Float32Array.from(
      { length: skin.positions.length },
      (_, k) => (skin.morphTargets?.[(k - (k % 3)) * count + jaw * 3 + (k % 3)] as number) / 3,
    );
    const made = new FaceMaker(head, [{ name: 'gape', offsets }]).with([1]).skin.positions;
    const lip = (over: number, at: Float32Array): number => {
      const v = own(skin, [0, -0.0703 + over * 0.0002, 0.0897]);
      return at[v * 3 + 1] as number;
    };
    const gap = (at: Float32Array): number => lip(1, at) - lip(-1, at);
    expect(lip(1, skin.positions)).toBeGreaterThan(lip(-1, skin.positions));
    expect(gap(made)).toBeLessThan(gap(skin.positions) + 0.0004);
  });

  it('A FROWN: WHAT A WAY HAS OF ONE IS TAKEN OUT, AND THE REST OF IT STAYS', () => {
    const { skin } = head;
    const frown = (skin.morphNames ?? []).indexOf('frown');
    const count = skin.morphTargetCount ?? 1;
    const chin = faceWays(head).find(({ name }) => name === 'chinLong')?.offsets as Float32Array;
    const offsets = chin.map(
      (x, k) => x + (skin.morphTargets?.[(k - (k % 3)) * count + frown * 3 + (k % 3)] as number),
    );
    const made = new FaceMaker(head, [{ offsets }]).with([1]).skin.positions;
    const [brow, tip] = [own(skin, [0.012, 0.021, 0.09]), own(skin, [0, -0.106, 0.09])];
    const down = (v: number): number =>
      (skin.positions[v * 3 + 1] as number) - (made[v * 3 + 1] as number);
    /* The frown takes that brow down by five millimetres, and the chin is to go down by more than three. */
    expect(down(brow)).toBeLessThan(0.0006);
    expect(down(tip)).toBeGreaterThan(0.003);
  });

  it('ALIKE: A CAST IS FARTHER APART THAN AS MANY WHO JUST COME ALONG', () => {
    const nearest = (seeds: readonly number[]): number => {
      const people = seeds.map((seed) => maker.weights(seed));
      return Math.min(
        ...people.flatMap((a, i) => people.slice(0, i).map((b) => maker.apart(a, b))),
      );
    };
    const cast = maker.cast(12);
    expect(new Set(cast).size).toBe(12);
    expect(maker.cast(12)).toEqual(cast);
    expect(nearest(cast)).toBeGreaterThan(1.25 * nearest(SEEDS.slice(0, 12)));
  });

  it('CHOSEN BY WHAT NOBODY SEES: ONLY THE FACE COUNTS', () => {
    const { positions } = head.skin;
    /* All of the head to a side, and the back of it alone: a long way, and nothing anybody sees from in front. */
    const aside = Float32Array.from(positions, (_, k) => (k % 3 === 0 ? 0.02 : 0));
    const behind = Float32Array.from(positions, (_, k) =>
      k % 3 === 2 && (positions[k] as number) < -0.06 ? -0.02 : 0,
    );
    /* A neck that holds still would make a lean of what is to be all of it. */
    const loose = { ...head, marks: { ...head.marks, neck: head.marks.chin } };
    const one = new FaceMaker(loose, [{ offsets: aside }, { offsets: behind }, ...faceWays(head)]);
    const who = (a: number, b: number): Float64Array =>
      Float64Array.from({ length: one.count }, (_, i) => (i === 0 ? a : i === 1 ? b : 0));
    expect(one.apart(who(1, 0), who(0, 0))).toBeLessThan(1e-5);
    /* From a side a little of the back shows: two centimetres of it are to count less than two millimetres of a face. */
    expect(one.apart(who(0, 1), who(0, 0))).toBeLessThan(0.002);
  });
});

describe('what goes along', () => {
  it('A SMILE IS AS BROAD AS THE MOUTH IT IS ON', () => {
    const offsets = Float32Array.from(head.skin.positions, (x, k) => (k % 3 === 0 ? 0.2 * x : 0));
    const { skin } = new FaceMaker({ ...head, moods: [] }, [{ offsets }]).with([1]);
    const corner = own(head.skin, [0.0245, -0.0711, 0.08]);
    const out = (one: FaceHead['skin']): number =>
      shaped(one, 'smile', corner)[0] - placeOf(one.positions, corner)[0];
    expect(out(skin) / out(head.skin)).toBeCloseTo(1.2, 1);
  });

  it('NO TOOTH COMES THROUGH A LIP', () => {
    const thin = Float32Array.from(head.skin.positions, (_, k) => {
      const v = (k - (k % 3)) / 3;
      const [x, y, z] = placeOf(head.skin.positions, v);
      return k % 3 === 2 && z > 0
        ? -0.012 * Math.exp(-0.5 * ((x / 0.03) ** 2 + ((y + 0.07) / 0.008) ** 2))
        : 0;
    });
    const { skin, teeth } = new FaceMaker(head, [{ offsets: thin }]).with([1]);
    const at = head.teeth as Float32Array;
    for (let i = 0; i < at.length / 3; i += 1) {
      const [x, y, z] = placeOf(at, i);
      const is = to(teeth, [x, y, z]);
      for (let v = 0; v < skin.positions.length / 3; v += 1) {
        const [a, b, c] = placeOf(head.skin.positions, v);
        if (Math.abs(a - x) > 0.003 || Math.abs(b - y) > 0.003 || c < z + 0.003) continue;
        expect(skin.positions[v * 3 + 2] as number).toBeGreaterThan(is[2] + 0.0025);
      }
    }
  });
});

describe('lids on an eye', () => {
  const brought = madeHead({ gap: 0.0016, low: 0.0014 });
  const laid = lidsOnEyes(brought);
  const people = [
    laid,
    ...SEEDS.slice(0, 12).map((seed): FaceHead => {
      const { skin, eyes } = maker.from(seed);
      return {
        ...head,
        skin,
        eyes: head.eyes?.map((eye, i) => ({
          ...eye,
          middle: eyes[i]?.middle,
        })) as unknown as FaceHead['eyes'],
      };
    }),
  ];

  it('LIE ON THE BALL WITH NO GAP, WHERE THEY STOOD OFF IT', () => {
    const gaps = (one: FaceHead): number[] =>
      edges(one, 0).flatMap(({ v, t }) =>
        t > 0.25 && t < 0.75
          ? [apart(placeOf(one.skin.positions, v), one.eyes?.[0].middle as Three) - BALL]
          : [],
      );
    expect(
      Math.max(
        ...gaps({
          ...brought,
          eyes: laid.eyes?.map((eye) => ({
            ...eye,
            middle: EYES[0],
          })) as unknown as FaceHead['eyes'],
        }),
      ),
    ).toBeGreaterThan(0.0015);
    for (const one of people) {
      expect(gaps(one).length).toBeGreaterThan(10);
      expect(Math.max(...gaps(one))).toBeLessThan(0.0004);
      expect(Math.min(...gaps(one))).toBeGreaterThan(0);
    }
  });

  it('LET NO SKIN THROUGH THE BALL, OPEN OR SHUT OR ON THE WAY', () => {
    for (const one of people) {
      const { skin } = one;
      const count = skin.morphTargetCount ?? 1;
      expect(skin.morphArcs).toEqual([0]);
      for (const shut of [0, 0.25, 0.5, 0.75, 1]) {
        const at = skin.positions.map((x, k) => {
          const row = (k - (k % 3)) * count + (k % 3);
          return (
            x +
            shut * (skin.morphTargets?.[row] as number) +
            4 * shut * (1 - shut) * (skin.morphTargets?.[row + (count - 1) * 3] as number)
          );
        });
        const middle = one.eyes?.[0].middle as Three;
        let least = Infinity;
        for (let t = 0; t < skin.indices.length; t += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => placeOf(at, skin.indices[t + k] as number)) as [
            Three,
            Three,
            Three,
          ];
          if (apart(a, middle) > 0.02) continue;
          for (const [i, j] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [0.5, 0],
            [0, 0.5],
            [0.5, 0.5],
            [1 / 3, 1 / 3],
          ] as const)
            least = Math.min(
              least,
              apart(
                a.map((x, k) => x + i * ((b[k] as number) - x) + j * ((c[k] as number) - x)),
                middle,
              ),
            );
        }
        expect(least, `at ${shut}`).toBeGreaterThan(BALL * (shut === 0 || shut === 1 ? 1 : 0.985));
      }
    }
  });

  it('MEET ALONG THE WHOLE EYE AS THEY SHUT', () => {
    const opening = (one: FaceHead): number => {
      const edge = edges(one, 0)
        .filter(({ t }) => t > 0.12 && t < 0.88)
        .map(({ v }) => [placeOf(one.skin.positions, v), shaped(one.skin, 'blink', v)] as const);
      const line = edge.reduce((sum, [p]) => sum + p[1], 0) / edge.length;
      const [upper, lower] = [
        edge.filter(([p]) => p[1] > line),
        edge.filter(([p]) => p[1] <= line),
      ];
      return Math.max(
        ...upper.map(([, p]) => {
          const [, q] = lower.reduce((best, each) =>
            Math.abs(each[1][0] - p[0]) < Math.abs(best[1][0] - p[0]) ? each : best,
          );
          return p[1] - q[1];
        }),
      );
    };
    expect(
      opening(brought.eyes === undefined ? brought : { ...brought, eyes: laid.eyes }),
    ).toBeGreaterThan(0.0008);
    for (const one of people) expect(opening(one)).toBeLessThan(0.0003);
  });

  it('say so where a skin has no opening at an eye', () => {
    const eyes = madeHead().eyes?.map((eye) => ({
      ...eye,
      middle: [0, 0.09, -0.05],
    })) as unknown as FaceHead['eyes'];
    expect(() => lidsOnEyes({ ...madeHead(), eyes })).toThrow(/no opening/);
  });

  it('go round the ball afresh where a blink went round something already', () => {
    const skin = withMorphArc(brought.skin, { target: 'blink', about: [0, 0, 0] });
    const again = lidsOnEyes({ ...brought, skin }).skin;
    expect(again.morphTargetCount).toBe(5);
    expect(again.morphTargets).toEqual(laid.skin.morphTargets);
  });
});
