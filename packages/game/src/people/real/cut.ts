/**
 * A cut out of the person file as its locks, with hair grown wherever the scalp would be bare between them.
 *
 * The locks a cut was made of take root evenly over the scalp, a centimetre and more apart, and lean away from a parting: along the hairline and wherever
 * they part, what was left between was skin, painted dark. It showed as patches and holes, and a paint has no hairs to end in. So along the edge and in every
 * gap a short fine lock is grown as well, going the way its nearest neighbour goes and ending under it.
 *
 * What it gives up is a parting that is a line of bare skin, and some hundreds of short cards. What would make it wrong is a cut with its sides shaved, which
 * is why nothing is grown where no lock is near.
 */
import type { PersonFile } from './file.ts';

/** `steps + 1` places to a lock, each from where the lock takes root, on a head of one metre to the metre. */
export interface Cut {
  /** The point of the skin each takes root at. */
  readonly on: ArrayLike<number>;
  readonly at: Float32Array;
  readonly normal: Float32Array;
  /** How wide each is at its root and at its end. */
  readonly wide: Float32Array;
  readonly shade: Float32Array;
  readonly swings: Float32Array;
  /** How many cards each is, before how finely somebody is made. */
  readonly cards: Float32Array;
  /** How many of them the cut was made of. What comes after grows between them, lies on the head under them, and does not swing. */
  readonly own: number;
}

/** From how far inside the scalp hair takes root: see `scalp` in tools/people/shapes.py. */
export const ROOTS = 0.5;
/** How near to another one may grow, along the edge and inside it, and to none that is farther than the last, in metres. */
const [APART, WITHIN, BESIDE] = [0.0045, 0.0062, 0.024];
/** From how far off a lock covers the skin it takes root in. */
const COVERS = 0.009;
/** Fewer cards than this and a lock is a wisp by itself. */
const WISP = 0.5;
/** Two locks this near a place that go so far apart, as a cosine, have a parting between them. */
const [PARTING, PARTS] = [0.013, 0.35];
/** A lock begins this far behind its root, in metres: hairs come out of the skin all round a root and not at one point of it. */
const BEHIND = 0.0035;
/** As long as they get, and how wide they are at each end. */
const LONG = 0.055;
const [ROOT, TIP] = [0.0085, 0.0035];

const known = new WeakMap<PersonFile, Map<string, Cut>>();

/** Null where the file has none of that name. A beard is as it was made, since each of its hairs is its own. */
export function cutOf(file: PersonFile, name: string): Cut | null {
  if (!file.has(`hair.${name}.at`)) return null;
  let cuts = known.get(file);
  if (cuts === undefined) known.set(file, (cuts = new Map()));
  let cut = cuts.get(name);
  if (cut === undefined) {
    const real = (of: string): Float32Array => file.real(`hair.${name}.${of}`);
    const on = file.whole(`hair.${name}.on`);
    cut = {
      on,
      at: real('at'),
      normal: real('normal'),
      wide: real('wide'),
      shade: real('shade'),
      swings: real('swings'),
      cards: real('cards'),
      own: on.length,
    };
    if (name !== 'beard') cut = filled(file, cut);
    cuts.set(name, cut);
  }
  return cut;
}

/** How far inside the scalp what is under the cards ends: under the first of them, and not at their edge. */
const INSIDE = 0.62;

/**
 * The part of the scalp a cut covers, as corners of the skin's own triangles, and for each of their points the lock nearest to it. A side that is shaved has
 * none of it.
 */
export function capOf(
  file: PersonFile,
  cut: Cut,
  fineness: 0 | 1 | 2,
): { readonly corners: number[]; readonly like: ReadonlyMap<number, number> } {
  const [scalp, skin, copies] = [file.real('scalp'), file.real('at'), file.whole('copies')];
  const all = file.whole(fineness === 0 ? 'tri' : `tri${fineness}`);
  const like = new Map<number, number>();
  const nearest = (i: number): number => {
    let lock = like.get(i);
    if (lock !== undefined) return lock;
    lock = -1;
    let best = COVERS * COVERS;
    for (let k = 0; k < cut.on.length; k += 1) {
      if ((cut.cards[k] as number) < WISP) continue;
      const root = (cut.on[k] as number) * 3;
      const d =
        ((skin[i * 3] as number) - (skin[root] as number)) ** 2 +
        ((skin[i * 3 + 1] as number) - (skin[root + 1] as number)) ** 2 +
        ((skin[i * 3 + 2] as number) - (skin[root + 2] as number)) ** 2;
      if (d < best) [lock, best] = [k, d];
    }
    like.set(i, lock);
    return lock;
  };
  const corners: number[] = [];
  for (let t = 0; t < all.length; t += 3) {
    const three = [0, 1, 2].map((c) => {
      const i = all[t + c] as number;
      return i < scalp.length ? i : (copies[i - scalp.length] as number);
    });
    if (three.every((i) => (scalp[i] as number) >= INSIDE && nearest(i) >= 0))
      corners.push(...three);
  }
  return { corners, like };
}

/** The points of the skin hair takes root at: the last ones of the scalp, along its edge, and all the rest of them. */
export function scalpOf(file: PersonFile): { readonly edge: number[]; readonly rest: number[] } {
  const [scalp, corners, copies] = [file.real('scalp'), file.whole('tri'), file.whole('copies')];
  const inside = (i: number): boolean => (scalp[i] as number) >= ROOTS;
  const edge = new Set<number>();
  for (let t = 0; t < corners.length; t += 3) {
    const three = [0, 1, 2].map((c) => {
      const i = corners[t + c] as number;
      return i < scalp.length ? i : (copies[i - scalp.length] as number);
    });
    const ins = three.filter(inside);
    if (ins.length > 0 && ins.length < 3) for (const i of ins) edge.add(i);
  }
  const rest: number[] = [];
  for (let i = 0; i < scalp.length; i += 1) if (inside(i) && !edge.has(i)) rest.push(i);
  return { edge: [...edge], rest };
}

function filled(file: PersonFile, cut: Cut): Cut {
  const skin = file.real('at');
  const n = file.head.steps + 1;
  const between = (a: number, b: number): number =>
    Math.hypot(
      (skin[a * 3] as number) - (skin[b * 3] as number),
      (skin[a * 3 + 1] as number) - (skin[b * 3 + 1] as number),
      (skin[a * 3 + 2] as number) - (skin[b * 3 + 2] as number),
    );
  const { edge, rest } = scalpOf(file);
  const nearestTo = (i: number): number => {
    let near = Infinity;
    for (let k = 0; k < cut.own; k += 1) near = Math.min(near, between(i, cut.on[k] as number));
    return near;
  };
  /* Where a good part of the scalp is far from any of it, the rest was shaved on purpose, and what is grown stays among what is there. */
  const all = edge.length + rest.length;
  const bare = [...edge, ...rest].filter((i) => nearestTo(i) > BESIDE).length;
  const beside = bare > all * 0.2 ? WITHIN : BESIDE;
  const roots: number[] = [];
  const likes: number[] = [];
  /* Which way a lock leaves its root, along the head. */
  const goes = (k: number): readonly [number, number, number] => {
    const o = (k * n + 2) * 3;
    const [x, y, z] = [cut.at[o] as number, cut.at[o + 1] as number, cut.at[o + 2] as number];
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const kept: number[] = [];
  for (const [order, i] of [...edge, ...rest].entries()) {
    const apart = order < edge.length ? APART : WITHIN;
    const near: (readonly [far: number, lock: number])[] = [];
    for (let k = 0; k < cut.own; k += 1) {
      /* A wisp is the way of nobody but itself. */
      if ((cut.cards[k] as number) < WISP) continue;
      const d = between(i, cut.on[k] as number);
      if (d < beside) near.push([d, k]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const first = near[0];
    if (first === undefined) continue;
    /* At a parting the ones round it go two ways, and so does what grows in it: or both sides lean off and leave it bare. */
    const way = goes(first[1]);
    const other = near.find(([, k]) => {
      const to = goes(k);
      return way[0] * to[0] + way[1] * to[1] + way[2] * to[2] < PARTS;
    });
    const isParting = other !== undefined && other[0] < PARTING;
    if (!isParting && first[0] < apart * 0.5) continue;
    if (kept.some((one) => between(one, i) < apart)) continue;
    kept.push(i);
    roots.push(i);
    likes.push(first[1]);
    if (isParting) {
      roots.push(i);
      likes.push(other[1]);
    }
  }
  const count = cut.own + roots.length;
  const longer = (a: Float32Array, each: number): Float32Array => {
    const b = new Float32Array(count * each);
    b.set(a);
    return b;
  };
  const made = {
    on: [...Array.from(cut.on), ...roots],
    at: longer(cut.at, n * 3),
    normal: longer(cut.normal, n * 3),
    wide: longer(cut.wide, 2),
    shade: longer(cut.shade, 1),
    swings: longer(cut.swings, n),
    cards: longer(cut.cards, 1),
    own: cut.own,
  };
  roots.forEach((root, r) => {
    const [k, like] = [cut.own + r, likes[r] as number];
    const from = cut.on[like] as number;
    const way = goes(like);
    let long = 0;
    for (let s = 1; s < n; s += 1) {
      const [a, b] = [(like * n + s - 1) * 3, (like * n + s) * 3];
      long += Math.hypot(
        (cut.at[b] as number) - (cut.at[a] as number),
        (cut.at[b + 1] as number) - (cut.at[a + 1] as number),
        (cut.at[b + 2] as number) - (cut.at[a + 2] as number),
      );
    }
    /* As much of its neighbour's way as it is long, coming in under it as it goes. */
    const part = Math.min(1, LONG / long);
    const joins = Math.min(1, (long * part) / 0.05);
    for (let s = 0; s < n; s += 1) {
      const t = s / (n - 1);
      const u = s * part;
      const i = Math.min(n - 2, Math.floor(u));
      const f = u - i;
      const [a, o] = [like * n + i, k * n + s];
      for (let c = 0; c < 3; c += 1) {
        const mixed = (of: Float32Array): number =>
          (of[a * 3 + c] as number) * (1 - f) + (of[a * 3 + 3 + c] as number) * f;
        const over = (skin[from * 3 + c] as number) - (skin[root * 3 + c] as number);
        made.at[o * 3 + c] =
          mixed(cut.at) +
          over * joins * t * t * (3 - 2 * t) -
          (way[c] as number) * BEHIND * (1 - t);
        made.normal[o * 3 + c] = mixed(cut.normal);
      }
    }
    made.wide[k * 2] = ROOT;
    made.wide[k * 2 + 1] = TIP;
    made.shade[k] = 0.86;
    made.cards[k] = WISP;
  });
  return made;
}
