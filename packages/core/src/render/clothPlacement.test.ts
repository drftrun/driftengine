import { describe, expect, it } from 'vitest';

import { CLOTH_REST_FLOATS, clothPlace, clothRest } from './clothPlacement.ts';
import { packClothBinding } from './clothBindingData.ts';
import type { ClothBindingData } from './clothBindingData.ts';

const near = (actual: ArrayLike<number>, expected: ArrayLike<number>, digits = 5): void => {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++)
    expect(actual[i] as number, `component ${i}`).toBeCloseTo(expected[i] as number, digits);
};

/** A net of `n` by `n` particles a tenth apart, each cell two triangles, laid by `at`. */
type Laid = (x: number, y: number) => readonly [number, number, number];
const N = 6;
const net = (at: Laid): Float32Array =>
  Float32Array.from(
    Array.from({ length: N * N }, (_, p) => at((p % N) * 0.1, Math.floor(p / N) * 0.1)).flat(),
  );
const FLAT: Laid = (x, y) => [x, y, 0];
const FACES = Array.from({ length: (N - 1) ** 2 }, (_, k) => {
  const p = k + Math.floor(k / (N - 1));
  return [p, p + 1, p + N, p + 1, p + N + 1, p + N];
}).flat();

/** What a vertex on each of the net's triangles is bound by, all at the same place of theirs. */
const bound = (
  rest: Float32Array,
  [u, v, offset]: readonly [number, number, number] = [0.25, 0.5, 0],
  faces: readonly number[] = FACES,
): ClothBindingData => {
  const count = faces.length / 3;
  return {
    triangles: Uint32Array.from(faces),
    coordinates: new Float32Array(count * 2).map((_, i) => (i % 2 === 0 ? u : v)),
    offsets: new Float32Array(count).fill(offset),
    weights: new Float32Array(count).fill(1),
    rest,
  };
};
const placed = (
  data: ClothBindingData,
  now: Float32Array,
  vertex: number,
  normal: readonly [number, number, number] = [0, 0, 1],
) => {
  const out = { position: new Float64Array(3), normal: new Float64Array(3) };
  clothPlace(now, clothRest(data), packClothBinding(data), vertex, normal, out);
  return out;
};
/** Two vertices on the edge that triangles 0 and 1 of a middle cell share, a hair to either side of its middle. */
const CELL = 2 * (2 * (N - 1) + 2);
const eitherSide = (rest: Float32Array, now: Float32Array) =>
  (
    [
      [0.499, 0.499, CELL],
      [0.001, 0.5, CELL + 1],
    ] as const
  ).map(([u, v, vertex]) => placed(bound(rest, [u, v, 0]), now, vertex)) as [
    ReturnType<typeof placed>,
    ReturnType<typeof placed>,
  ];
const angle = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  const [x, y, z, i, j, k] = [...Array.from(a), ...Array.from(b)] as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return (
    (Math.acos(Math.min(1, (x * i + y * j + z * k) / Math.hypot(x, y, z) / Math.hypot(i, j, k))) *
      180) /
    Math.PI
  );
};

describe('a vertex bound to a net', () => {
  it('IS WHERE IT WAS MODELLED WHILE THE NET IS AT REST, however that is folded, and faces as it did', () => {
    const rest = net((x, y) => [x, y + 0.02 * Math.sin(40 * x), 0.04 * Math.sin(17 * x + 9 * y)]);
    const data = bound(rest, [0.2, 0.3, 0.02]);
    for (const vertex of [0, 17, CELL, CELL + 1, FACES.length / 3 - 1]) {
      const [a, b, c] = [0, 1, 2].map((k) => (FACES[vertex * 3 + k] as number) * 3) as [
        number,
        number,
        number,
      ];
      const p = [0, 1, 2].map(
        (k) =>
          (rest[a + k] as number) * 0.5 +
          (rest[b + k] as number) * 0.2 +
          (rest[c + k] as number) * 0.3,
      );
      const e = [0, 1, 2].map((k) => (rest[b + k] as number) - (rest[a + k] as number)) as [
        number,
        number,
        number,
      ];
      const f = [0, 1, 2].map((k) => (rest[c + k] as number) - (rest[a + k] as number)) as [
        number,
        number,
        number,
      ];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const long = Math.hypot(...n);
      const out = placed(data, rest, vertex, [0.6, 0, 0.8]);
      near(
        out.position,
        p.map((at, k) => at + ((n[k] as number) / long) * 0.02),
        6,
      );
      near(out.normal, [0.6, 0, 0.8], 6);
    }
  });

  it('goes with the net: turned a quarter about x and moved, so is it, and what it faces', () => {
    const data = bound(net(FLAT), [0.25, 0.5, 0.1]);
    const now = net((x, y) => [x + 2, 0, y]);
    /* The first cell: a tenth of its corners' places, and a tenth out of it, which is toward -y now. */
    const out = placed(data, now, 0);
    near(out.position, [2.025, -0.1, 0.05]);
    near(out.normal, [0, -1, 0]);
  });

  it('IS LIT ACROSS AN EDGE OF THE NET WITHOUT A STEP, where the two triangles of it are at an angle', () => {
    const rest = net(FLAT);
    /* Bent like a sail both ways, so no two triangles lie in one plane. */
    const now = net((x, y) => [x, y, 1.5 * x * y - 0.8 * x * x]);
    const flat = (vertex: number): number[] => {
      const [a, b, c] = [0, 1, 2].map((k) => (FACES[vertex * 3 + k] as number) * 3) as [
        number,
        number,
        number,
      ];
      const e = [0, 1, 2].map((k) => (now[b + k] as number) - (now[a + k] as number)) as [
        number,
        number,
        number,
      ];
      const f = [0, 1, 2].map((k) => (now[c + k] as number) - (now[a + k] as number)) as [
        number,
        number,
        number,
      ];
      return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    };
    expect(angle(flat(CELL), flat(CELL + 1))).toBeGreaterThan(6);
    const [one, other] = eitherSide(rest, now);
    expect(angle(one.normal, other.normal)).toBeLessThan(0.05);
    expect(
      Math.hypot(
        ...[0, 1, 2].map((k) => (one.position[k] as number) - (other.position[k] as number)),
      ),
    ).toBeLessThan(0.0003);
    /* And as the sail is there: the slope of z at the middle of that cell. */
    const [x, y] = [0.25, 0.25];
    expect(angle(one.normal, [-(1.5 * y - 1.6 * x), -1.5 * x, 1])).toBeLessThan(1);
  });

  it('is round where the net goes round, and not a flat of it', () => {
    const rest = net(FLAT);
    /* Wound on a post of 0.15: each cell a sixth of a turn or so, whose chord is 8 mm inside the round. */
    const now = net((x, y) => [0.15 * Math.sin(x / 0.15), y, 0.15 * Math.cos(x / 0.15)]);
    const data = bound(rest, [0.5, 0, 0]);
    const out = placed(data, now, CELL);
    const chord = 0.15 * Math.cos(0.05 / 0.15);
    expect(0.15 - chord).toBeGreaterThan(0.008);
    const far = Math.hypot(out.position[0] as number, out.position[2] as number);
    expect(Math.abs(far - 0.15)).toBeLessThan(0.0008);
  });

  it('is the same whichever way round its triangles are told', () => {
    const rest = net(FLAT);
    const now = net((x, y) => [x, y, Math.sin(6 * x) * 0.1]);
    const mixed = FACES.map((_, i) => {
      const t = Math.floor(i / 3);
      return FACES[t % 2 === 0 ? i : t * 3 + ([0, 2, 1][i % 3] as number)] as number;
    });
    const straight = placed(bound(rest, [0.3, 0.3, 0]), now, CELL + 1);
    const turned = placed(bound(rest, [0.3, 0.3, 0], mixed), now, CELL + 1);
    near(turned.normal, straight.normal, 6);
    near(turned.position, straight.position, 6);
    /* On a net that is bent at rest too, where triangles told against each other would leave a particle facing along it. */
    const sail = net((x, y) => [x, y, 1.5 * x * y - 0.8 * x * x]);
    const [one, other] = [FACES, mixed].map((faces) =>
      clothRest(bound(sail, undefined, faces)),
    ) as [Float32Array, Float32Array];
    for (let o = 8; o < one.length; o += CLOTH_REST_FLOATS) {
      const [a, b] = [one.subarray(o, o + 3), other.subarray(o, o + 3)];
      expect(Math.abs(a.reduce((sum, at, k) => sum + at * (b[k] as number), 0))).toBeGreaterThan(
        0.98,
      );
    }
  });

  it('has a side at a corner of the net, and where one of it has fallen together', () => {
    const rest = net(FLAT);
    near(
      placed(
        bound(rest, [0, 0, 0.1]),
        net((x, y) => [x, 0, y]),
        0,
      ).position,
      [0, -0.1, 0],
    );
    /* All round one particle on one spot: it has no side of its own, and goes by those beside it. */
    const crumpled = net(FLAT);
    const p = FACES[CELL * 3] as number;
    for (const q of [p - N - 1, p - N, p - 1, p, p + 1, p + N, p + N + 1, p - N + 1, p + N - 1])
      crumpled.set(crumpled.slice(p * 3, p * 3 + 3), q * 3);
    const out = placed(bound(rest, [0.1, 0.1, 0]), crumpled, CELL + 2 * (N - 1) + 2);
    near(out.normal, [0, 0, 1]);
    for (const at of out.position) expect(Number.isFinite(at)).toBe(true);
  });

  /* A vertex bound to one particle, all three indices the same, sits on it: there is no triangle to turn it. */
  it('sits on one particle and keeps its normal where that is all it names', () => {
    const rest = net(FLAT);
    const data = bound(rest, [0, 0, 0.3], [...FACES, 7, 7, 7]);
    const out = placed(
      data,
      net((x, y) => [x + 5, y, 1]),
      FACES.length / 3,
      [0, 1, 0],
    );
    near(out.position, [5.1, 0.1, 1]);
    near(out.normal, [0, 1, 0]);
  });
});

/* A regular net's particle goes by the four beside it, not by a diagonal: the slope of a grid. */
it('takes the four that span the widest and squarest piece of the net round a particle', () => {
  const frames = clothRest(bound(net(FLAT)));
  const p = 2 * N + 2;
  const at = p * CLOTH_REST_FLOATS;
  expect(Array.from(frames.slice(at, at + 4)).sort((a, b) => a - b)).toEqual([
    p - N,
    p - 1,
    p + 1,
    p + N,
  ]);
});
