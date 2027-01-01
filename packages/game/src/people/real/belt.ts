/**
 * A belt over the coat it is on. One responsibility: no part of it in the cloth, and the cloth under it held by it.
 *
 * The two are one garment and each of their points is fitted to a body by itself, so on most bodies a seventh of a belt was a few millimetres inside the coat, and a
 * back had black rags for a belt. So every triangle of it that looks the way the cloth does is held against the triangles of the cloth under it, and lifted over them straight out from the middle of the body,
 * what is beside it going along by less the farther it is. Surfaces and not points: a belt has points along its edges and none between, and a coat is as coarse, so a fold came through the middle of one that had each of its points clear.
 *
 * And a belt holds a coat together. Where it lies the coat is two pieces, a top whose tail goes with the back and the thighs, and a skirt that goes with the hips: whoever stood on one leg had a centimetre of the one come out between the other and the belt. So both
 * go with the belt where that is, and by less and less of it from there.
 *
 * What it gives up is how tightly a belt is drawn, which is a coat pulled in under it: this one goes over every fold there is.
 */

/** How wide a place is that triangles are looked for in, and how far a lifted one takes its neighbours along, in metres. */
const CELL = 0.02;
/** The farthest cloth is looked for, and the farthest anything is lifted in all: what is deeper than this is no belt that sank in. */
const [LOOKED, MOST] = [0.03, 0.03];
/** What of it looks out, of the belt as of the cloth, by the cosine: its upper and lower edge do not, and lifted for what they face they stood out as spikes. */
const OUTWARD = 0.5;
/** Places asked of each triangle: a hair inside its corners, half way in from them, and its middle. */
const ASKED = [
  [0.02, 0.02],
  [0.96, 0.02],
  [0.02, 0.96],
  [0.49, 0.49],
  [0.02, 0.49],
  [0.49, 0.02],
  [0.34, 0.33],
] as const;
/** Cloth as near to it as this goes with it altogether, and as far as that not at all, in metres: a top by less and less up to there, and a skirt under it, which is the hips' and lifted off them where somebody sat, no farther than `SKIRT`. */
const [TIGHT, FREE, SKIRT] = [0.012, 0.06, 0.022];
/** Lifting one may put the next on another fold. */
const ROUNDS = 3;

type V = readonly [number, number, number];
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

interface Worn {
  readonly points: Float32Array;
  readonly corners: ArrayLike<number>;
  readonly joints: { [i: number]: number };
  /** Four joints and four weights of 255 a point, changed. */
  readonly weights: { [i: number]: number };
}
const whole = 255;

/** Lift `isBelt` of it to lie `over` metres over the rest, and have what is under it go with it, in place. */
export function laidOver(
  { points, corners, joints, weights }: Worn,
  isBelt: (i: number) => boolean,
  over: number,
): void {
  const at = (from: Float32Array, i: number): V => [
    from[i * 3] as number,
    from[i * 3 + 1] as number,
    from[i * 3 + 2] as number,
  ];
  const belt: V[] = [];
  const cloth: V[] = [];
  for (let t = 0; t < corners.length; t += 3) {
    const one = [corners[t], corners[t + 1], corners[t + 2]] as unknown as V;
    if (one.every(isBelt)) belt.push(one);
    else if (!one.some(isBelt)) cloth.push(one);
  }
  /* The cloth by where it is: each triangle in every place its own box touches. */
  const cells = new Map<number, V[]>();
  const cell = (x: number): number => Math.floor(x / CELL) + 512;
  const key = (x: number, y: number, z: number): number => (x * 1024 + y) * 1024 + z;
  for (const one of cloth) {
    const spots = one.map((i) => at(points, i));
    const span = [0, 1, 2].map((a) => {
      const along = spots.map((spot) => spot[a] as number);
      return [cell(Math.min(...along)), cell(Math.max(...along))] as const;
    });
    const [xs, ys, zs] = span as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    for (let x = xs[0]; x <= xs[1]; x += 1)
      for (let y = ys[0]; y <= ys[1]; y += 1)
        for (let z = zs[0]; z <= zs[1]; z += 1) {
          const held = cells.get(key(x, y, z));
          if (held === undefined) cells.set(key(x, y, z), [one]);
          else held.push(one);
        }
  }

  /** How far out along `way` from `from` the cloth is that looks the same way, the outermost of it. Null where there is none as near as `LOOKED`. */
  const clothOver = (from: V, way: V): number | null => {
    let most: number | null = null;
    const [cx, cy, cz] = [cell(from[0]), cell(from[1]), cell(from[2])];
    for (let x = cx - 1; x <= cx + 1; x += 1)
      for (let y = cy - 1; y <= cy + 1; y += 1)
        for (let z = cz - 1; z <= cz + 1; z += 1)
          for (const [a, b, c] of cells.get(key(x, y, z)) ?? []) {
            const origin = at(points, a);
            const [ab, ac] = [minus(at(points, b), origin), minus(at(points, c), origin)];
            const faces = cross(ab, ac);
            const slope = dot(faces, way);
            if (slope < OUTWARD * Math.hypot(...faces)) continue;
            const off = minus(from, origin);
            const turned = cross(way, off);
            const u = dot(ac, turned) / slope;
            const v = -dot(ab, turned) / slope;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const far = -dot(faces, off) / slope;
            if (Math.abs(far) <= LOOKED && (most === null || far > most)) most = far;
          }
    return most;
  };

  const own = [...new Set(belt.flat())];
  const lift = new Float32Array(points.length / 3);
  /* Out from the middle of them, level. */
  const sum = own.reduce(
    (all, i) => [all[0] + at(points, i)[0], 0, all[2] + at(points, i)[2]] as V,
    [0, 0, 0] as V,
  );
  const wayAt = ([x, , z]: V): V => {
    const [a, c] = [x - sum[0] / own.length, z - sum[2] / own.length];
    const long = Math.hypot(a, c) || 1;
    return [a / long, 0, c / long];
  };
  const gone = new Float32Array(points.length / 3);
  for (let round = 0; round < ROUNDS; round += 1) {
    lift.fill(0);
    for (const one of belt) {
      const [a, b, c] = one.map((i) => at(points, i)) as [V, V, V];
      const faces = cross(minus(b, a), minus(c, a));
      const long = Math.hypot(...faces);
      if (long < 1e-12) continue;
      const middle: V = [0, 1, 2].map(
        (k) => ((a[k] as number) + (b[k] as number) + (c[k] as number)) / 3,
      ) as unknown as V;
      const way = wayAt(middle);
      if (dot(faces, way) < OUTWARD * long) continue;
      let most = 0;
      for (const [u, v] of ASKED) {
        const w = 1 - u - v;
        const spot = [0, 1, 2].map(
          (k) => (a[k] as number) * w + (b[k] as number) * u + (c[k] as number) * v,
        ) as unknown as V;
        const far = clothOver(spot, way);
        if (far !== null) most = Math.max(most, far + over);
      }
      for (const i of one) lift[i] = Math.max(lift[i] as number, most);
    }
    const lifted = own.filter((i) => (lift[i] as number) > 0);
    if (lifted.length === 0) break;
    const goes = own.map((i) => {
      let most = lift[i] as number;
      for (const m of lifted) {
        if ((lift[m] as number) <= most) continue;
        const near = 1 - Math.hypot(...minus(at(points, i), at(points, m))) / CELL;
        most = Math.max(most, (lift[m] as number) * near);
      }
      return most;
    });
    own.forEach((i, k) => {
      const way = wayAt(at(points, i));
      const by = Math.min(MOST - (gone[i] as number), goes[k] as number);
      gone[i] = (gone[i] as number) + by;
      for (let a = 0; a < 3; a += 1)
        points[i * 3 + a] = (points[i * 3 + a] as number) + (way[a] as number) * by;
    });
  }

  let [low, high] = [Infinity, -Infinity];
  for (const b of own) {
    low = Math.min(low, points[b * 3 + 1] as number);
    high = Math.max(high, points[b * 3 + 1] as number);
  }
  /* What is under it is held by it, and what is a little way off by less and less of it. */
  for (const i of new Set(cloth.flat())) {
    const [x, y, z] = at(points, i);
    if (y < low - FREE || y > high + FREE) continue;
    let [near, least] = [-1, FREE * FREE];
    for (const b of own) {
      const d =
        (x - (points[b * 3] as number)) ** 2 +
        (y - (points[b * 3 + 1] as number)) ** 2 +
        (z - (points[b * 3 + 2] as number)) ** 2;
      if (d < least) [near, least] = [b, d];
    }
    if (near === -1) continue;
    const best = Math.sqrt(least);
    const free = y < low + TIGHT ? SKIRT : FREE;
    if (best >= free) continue;
    const t = Math.min(1, (free - best) / (free - TIGHT));
    const much = t * t * (3 - 2 * t);
    const all = new Map<number, number>();
    for (const [v, share] of [
      [near, much],
      [i, 1 - much],
    ] as const)
      for (let k = v * 4; k < v * 4 + 4; k += 1)
        if ((weights[k] as number) > 0)
          all.set(
            joints[k] as number,
            (all.get(joints[k] as number) ?? 0) + (weights[k] as number) * share,
          );
    const most = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = most.reduce((sum, [, w]) => sum + w, 0);
    let left = whole;
    for (let k = 0; k < 4; k += 1) {
      const [j, w] = most[k] ?? [0, 0];
      const now =
        k >= most.length ? 0 : k === most.length - 1 ? left : Math.floor((w / total) * whole);
      joints[i * 4 + k] = j;
      weights[i * 4 + k] = now;
      left -= now;
    }
  }
}
