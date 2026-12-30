/**
 * A haircut as a few numbers, grown on whatever head it is asked for: how long it is where, which way it goes, where it is parted, how much it curls.
 *
 * It is made of what a barber says and not of lines somebody drew, so it is changed by changing a number and is on another head in the time it takes to say so. A lock takes root every centimetre of the scalp and grows as hair
 * does: out of the skin, the way it was combed, down as it gets heavy, and never through the head.
 *
 * What it gives up is a style that is tied or plaited, which is modelled, and `tieLocks` takes one from anywhere. What would make it wrong is a head whose hairline is not where most are: `hairline` moves it.
 */
import type { HairLocks } from './locks.ts';

/** What one says to a barber: how long it is where, where it is parted, how much it curls. */
export interface Haircut {
  /** How long it is, in metres, on a head as large as most: on top, at the sides, at the back and over the forehead. */
  readonly top?: number;
  readonly sides?: number;
  readonly back?: number;
  readonly fringe?: number;
  readonly parting?: 'none' | 'left' | 'middle' | 'right';
  /** Which way the top of it is combed: 0 is forwards over the forehead, 1 is back over the head. */
  readonly swept?: number;
  /** How far it stands off the head, from 0 for what lies on it to 1 for what stands up. */
  readonly lift?: number;
  /** From 0 to 1. */
  readonly curl?: number;
  /** How far the hairline is over where most have it, in metres. Less than nought is a lower one. */
  readonly hairline?: number;
  /** Any number: the same one gives the same hair. */
  readonly seed?: number;
}
/** A head to grow hair on: its skin, and the two places that say where a scalp is. */
export interface HeadToGrow {
  /** Its skin: places, which way each faces, and its triangles. */
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
  /** The bridge of the nose and under the chin, which say where a scalp is and how large it is. */
  readonly bridge: readonly [number, number, number];
  readonly underChin: readonly [number, number, number];
  /** How far off the skin a place is, less than nought in it. */
  readonly off: (x: number, y: number, z: number) => number;
}

type V = [number, number, number];
/** From the bridge of a nose to under a chin, of a head as large as most. */
const FACE = 0.137;
/** How far apart they take root, in metres, and how many places a lock has. */
const APART = 0.0088;
const PLACES = 13;

const unit = ([x, y, z]: Readonly<V>): V => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const mix = (a: Readonly<V>, b: Readonly<V>, k: number): V => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const plus = (a: Readonly<V>, b: Readonly<V>, k: number): V => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
const dot = (a: Readonly<V>, b: Readonly<V>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Readonly<V>, b: Readonly<V>): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** What of a way is along a surface that faces `n`. */
const flat = (a: Readonly<V>, n: Readonly<V>): V => unit(plus(a, n, -dot(a, n)));
const ease = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** How high over the bridge of the nose a scalp ends, by how far round the head from the front that is, in degrees: over the forehead, past the temples, over the ears, down to the nape. */
const HAIRLINE = [
  [0, 0.062],
  [32, 0.058],
  [52, 0.046],
  [68, 0.016],
  [84, -0.004],
  [100, 0.012],
  [116, -0.004],
  [135, -0.05],
  [180, -0.062],
] as const;
/** How high over the bridge of the nose a scalp ends, at so many degrees round a head from its front. */
export function hairlineAt(degrees: number): number {
  const i = Math.max(
    1,
    HAIRLINE.findIndex(([at]) => at >= degrees),
  );
  const [a, b] = [
    HAIRLINE[i - 1] as readonly [number, number],
    HAIRLINE[i] as readonly [number, number],
  ];
  return a[1] + (b[1] - a[1]) * ease((degrees - a[0]) / (b[0] - a[0]));
}

/** A cut as its locks, on this head. */
export function growCut(
  { positions: p, normals, indices, bridge, underChin, off }: HeadToGrow,
  {
    top = 0.07,
    sides = 0.035,
    back = 0.045,
    fringe = top * 0.8,
    parting = 'none',
    swept = 0.15,
    lift = 0.25,
    curl = 0,
    hairline = 0,
    seed = 1,
  }: Haircut,
): HairLocks {
  const size = (bridge[1] - underChin[1]) / FACE;
  /* The middle of the skull: behind the bridge of the nose, a finger over it. */
  const middle: V = [bridge[0], bridge[1] + 0.018 * size, bridge[2] - 0.108 * size];
  const crown: V = [bridge[0], middle[1] + 0.1 * size, middle[2] - 0.05 * size];
  let state = (seed * 2654435761) >>> 0;
  const roll = (): number => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
  const inside = (at: Readonly<V>): number => {
    const round = Math.abs(Math.atan2(at[0] - middle[0], at[2] - middle[2])) * (180 / Math.PI);
    return (at[1] - bridge[1]) / size - hairlineAt(round) - (round < 70 ? hairline : 0);
  };
  /* Roots thrown over the scalp, and one kept where none is near. */
  const share: number[] = [];
  let all = 0;
  const own: number[] = [];
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const o = (indices[t + k] as number) * 3;
      return [p[o], p[o + 1], p[o + 2]] as V;
    }) as [V, V, V];
    if (inside(a) < -0.004 && inside(b) < -0.004 && inside(c) < -0.004) continue;
    all += Math.hypot(...cross(plus(b, a, -1), plus(c, a, -1))) / 2;
    own.push(t);
    share.push(all);
  }
  const apart = APART * size;
  const cells = new Map<string, V[]>();
  /* `fine` is how much of a full lock it is: along its edge hair begins with short thin ones set close, or a hairline is a row of patches. */
  const roots: { readonly at: V; readonly out: V; readonly fine: number }[] = [];
  const tries = Math.ceil((all / (apart * apart)) * 24);
  for (let i = 0; i < tries; i += 1) {
    const wanted = roll() * all;
    let [low, high] = [0, share.length - 1];
    while (low < high) {
      const half = (low + high) >> 1;
      if ((share[half] as number) < wanted) low = half + 1;
      else high = half;
    }
    const t = own[low];
    if (t === undefined) break;
    let [u, v] = [roll(), roll()];
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const k = [1 - u - v, u, v];
    const of = (values: Float32Array): V =>
      [0, 1, 2].map((c) =>
        k.reduce(
          (sum, x, q) => sum + x * (values[(indices[t + q] as number) * 3 + c] as number),
          0,
        ),
      ) as V;
    const at = of(p);
    const deep = inside(at);
    if (deep < 0) continue;
    const fine = 0.5 + 0.5 * ease(deep / 0.014);
    const least = apart * fine;
    const cell = at.map((x) => Math.floor(x / apart)) as V;
    let isNear = false;
    for (let x = -1; x <= 1 && !isNear; x += 1)
      for (let y = -1; y <= 1 && !isNear; y += 1)
        for (let z = -1; z <= 1 && !isNear; z += 1)
          for (const other of cells.get(`${cell[0] + x},${cell[1] + y},${cell[2] + z}`) ?? [])
            if (Math.hypot(...plus(at, other, -1)) < least) isNear = true;
    if (isNear) continue;
    const key = cell.join();
    const list = cells.get(key);
    if (list === undefined) cells.set(key, [at]);
    else list.push(at);
    roots.push({ at, out: unit(of(normals)), fine });
  }
  const parts = { none: null, left: 0.03, middle: 0, right: -0.03 }[parting];
  const n = roots.length;
  const locks = {
    steps: PLACES,
    line: new Float32Array(n * PLACES * 3),
    out: new Float32Array(n * PLACES * 3),
    wide: new Float32Array(n * 2),
    share: new Float32Array(n),
    free: new Float32Array(n * PLACES),
  };
  roots.forEach(({ at, out, fine }, i) => {
    const round = Math.abs(Math.atan2(at[0] - middle[0], at[2] - middle[2])) * (180 / Math.PI);
    const high = ease(((at[1] - middle[1]) / size - 0.03) / 0.05);
    const front = ease((62 - round) / 30) * ease(((at[2] - middle[2]) / size - 0.02) / 0.05);
    const behind = ease((round - 105) / 35);
    const low = sides + (back - sides) * behind;
    const over = top + (fringe - top) * front;
    /* A little longer or shorter each, or it is a helmet. */
    const long = (low + (over - low) * high) * size * (0.86 + roll() * 0.28) * (0.55 + 0.45 * fine);
    const away = flat(plus(at, crown, -1), out);
    const ahead = flat([0, 0, 1], out);
    const down = flat([0, -1, 0], out);
    let goes = mix(down, away, 0.35 + 0.65 * high);
    /* On top it is combed: forwards or back, and away from where it is parted. */
    goes = mix(
      goes,
      [ahead[0] * (1 - 2 * swept), ahead[1] * (1 - 2 * swept), ahead[2] * (1 - 2 * swept)],
      high * (0.3 + 0.5 * Math.abs(swept - 0.15)),
    );
    if (parts !== null) {
      const side = Math.sign((at[0] - middle[0]) / size - parts) || 1;
      goes = mix(goes, flat([side, 0, 0.25 - swept * 0.5], out), 0.75 * high);
    }
    /* What would hang into the eyes is put aside, behind the ears where it is long: a face is not behind a curtain. */
    const aside = front * ease((long / size - 0.1) / 0.08);
    if (aside > 0)
      goes = mix(
        goes,
        flat([(Math.sign(at[0] - middle[0] - (parts ?? 0) * size) || 1) * 1.4, -0.2, -0.9], out),
        aside,
      );
    goes = plus(goes, [roll() - 0.5, roll() - 0.5, roll() - 0.5], 0.28);
    goes = flat(goes, out);
    const each = long / (PLACES - 1);
    const stands = (0.25 + 1.1 * lift) * (0.7 + roll() * 0.6);
    /* What is over the rest lies higher: how far off the head this one is where it lies. */
    const layer = (0.0022 + 0.0085 * roll() * (0.5 + lift)) * size;
    let way = unit(plus(goes, out, stands));
    let now: V = [...at];
    let faces: V = [...out];
    const turn = roll() * Math.PI * 2;
    const side = unit(cross(goes, out));
    for (let s = 0; s < PLACES; s += 1) {
      const o = (i * PLACES + s) * 3;
      const t = s / (PLACES - 1);
      if (s > 0) {
        /* Heavier the farther it hangs, lifted by how it was dried. */
        const heavy = (each / 0.012 / size) * (0.16 + 0.34 * t) * (1 - 0.75 * lift * (1 - t));
        way = unit(plus(mix(way, goes, 0.18 * (1 - t) * high), [0, -1, 0], heavy));
        now = plus(now, way, each);
        /* In front of a face, long hair falls to the side of it. */
        if (aside > 0 && now[1] < bridge[1] + 0.05 * size && now[2] > middle[2] + 0.03 * size) {
          const wide = 0.074 * size * aside;
          const from = now[0] - middle[0];
          if (Math.abs(from) < wide)
            now[0] += (Math.sign(from) || 1) * (wide - Math.abs(from)) * 0.6;
        }
        const is = off(...now);
        const least = layer * Math.min(1, t * 4) + 0.0006 * size;
        if (is < least) {
          /* Out the way the head faces there, which is away from its middle where it is a head. */
          const from = unit(plus(now, [middle[0], Math.min(middle[1], now[1]), middle[2]], -1));
          now = plus(now, from, least - is);
          way = unit(
            plus(
              now,
              [
                locks.line[o - 3] as number,
                locks.line[o - 2] as number,
                locks.line[o - 1] as number,
              ],
              -1,
            ),
          );
        }
        faces = unit(
          plus(
            faces,
            unit(plus(now, [middle[0], Math.min(middle[1], now[1]), middle[2]], -1)),
            0.5,
          ),
        );
      }
      const winds = curl * 0.0065 * size * Math.min(1, t * 3);
      const angle = turn + (t * long * Math.PI * 2) / (0.026 * size);
      const curled = plus(
        plus(now, side, Math.cos(angle) * winds),
        faces,
        (Math.sin(angle) + 1) * winds * 0.7,
      );
      locks.line.set(curled, o);
      locks.out.set(faces, o);
      /* What is a few centimetres long stands, and what is longer hangs and swings. */
      locks.free[i * PLACES + s] = t * ease((long * t - 0.05 * size) / (0.14 * size));
    }
    locks.wide[i * 2] = apart * 1.55 * fine;
    locks.wide[i * 2 + 1] = apart * (0.45 + 0.35 * curl) * fine;
    locks.share[i] = fine;
  });
  return locks;
}
