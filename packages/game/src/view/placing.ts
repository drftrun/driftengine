/** Where things are drawn: between two steps of the game, in a hand, or coming into the picture. */
import type { Pose } from '@driftengine/animation';
import type { Thing } from '../runtime/thing.ts';

/** A world matrix between two steps. Close enough to a true turn for a sixtieth of a second of one. */
export function between(thing: Thing, alpha: number, out: Float32Array, at: number): void {
  if (thing.carried !== null) {
    out.set(thing.carried.at, at);
    return;
  }
  const now = thing.node.worldMatrix;
  const { before } = thing;
  for (let i = 0; i < 16; i += 1)
    out[at + i] = (before[i] as number) + ((now[i] as number) - (before[i] as number)) * alpha;
}

const HERE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/**
 * Where something is drawn whose mesh was built in the world's own metres: a road, a street, a hill. That is where it is,
 * but while it comes into the picture. Its thing is taken not to be turned, as none of those can be.
 */
export function worldly(thing: Thing): Float32Array {
  if (thing.carried === null) return HERE;
  const { at } = thing.carried;
  const there = (thing.carried.world ??= new Float32Array(16));
  there.set(at);
  for (let r = 0; r < 3; r += 1)
    there[12 + r] =
      (at[12 + r] as number) -
      (at[r] as number) * thing.x -
      (at[4 + r] as number) * thing.y -
      (at[8 + r] as number) * thing.z;
  return there;
}

export const moved = (thing: Thing): boolean => {
  if (thing.carried !== null) return true;
  const now = thing.node.worldMatrix;
  const { before } = thing;
  for (let i = 0; i < 15; i += 1) if (now[i] !== before[i]) return true;
  return false;
};

/**
 * Whether a thing was put somewhere in the last frame and did not go there: farther than anybody runs, or turned about at once.
 * Not so far that it is another place altogether, which is a cut, and nothing goes over a cut.
 */
export function putElsewhere(thing: Thing, drawn: Float32Array, dt: number): boolean {
  if (thing.carried !== null) return false;
  const now = thing.node.worldMatrix;
  const gone = Math.hypot(
    (now[12] as number) - (drawn[12] as number),
    (now[13] as number) - (drawn[13] as number),
    (now[14] as number) - (drawn[14] as number),
  );
  if (gone > CUT) return false;
  const ahead =
    (now[8] as number) * (drawn[8] as number) +
    (now[9] as number) * (drawn[9] as number) +
    (now[10] as number) * (drawn[10] as number);
  const sizes =
    Math.hypot(now[8] as number, now[9] as number, now[10] as number) *
    Math.hypot(drawn[8] as number, drawn[9] as number, drawn[10] as number);
  return gone > 0.1 + dt * 10 || (sizes > 0 && ahead < sizes * ABOUT);
}
/** In metres, and the cosine of twenty degrees. */
const CUT = 2.5;
const ABOUT = 0.94;

/** A pose of somebody drawn at `was` told from `now`, so that they are where they were: its root moved and turned, the rest as it is. */
export function carriedOver(pose: Pose, was: Float32Array, now: Float32Array): void {
  const size = Math.hypot(now[0] as number, now[1] as number, now[2] as number) || 1;
  const before = Math.hypot(was[0] as number, was[1] as number, was[2] as number) || 1;
  /* The way from the one to the other, as three rows: now turned back, after was. */
  const way = (r: number, c: number): number => {
    let sum = 0;
    for (let k = 0; k < 3; k += 1) sum += (now[r * 4 + k] as number) * (was[c * 4 + k] as number);
    return sum / (size * before);
  };
  const m = [0, 1, 2].map((r) => [0, 1, 2].map((c) => way(r, c)) as [number, number, number]) as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  const [x, y, z] = pose.translation as unknown as [number, number, number];
  const off = [12, 13, 14].map((i) => (was[i] as number) - (now[i] as number));
  for (let r = 0; r < 3; r += 1) {
    let moved = 0;
    for (let k = 0; k < 3; k += 1) moved += (now[r * 4 + k] as number) * (off[k] as number);
    pose.translation[r] =
      (m[r]?.[0] as number) * x * (before / size) +
      (m[r]?.[1] as number) * y * (before / size) +
      (m[r]?.[2] as number) * z * (before / size) +
      moved / (size * size);
  }
  const turn = quaternionOf(m);
  const [a, b, c, d] = turn;
  const [e, f, g, h] = pose.rotation as unknown as [number, number, number, number];
  pose.rotation[0] = d * e + a * h + b * g - c * f;
  pose.rotation[1] = d * f - a * g + b * h + c * e;
  pose.rotation[2] = d * g + a * f - b * e + c * h;
  pose.rotation[3] = d * h - a * e - b * f - c * g;
}

type Rows = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];
function quaternionOf([[a, b, c], [d, e, f], [g, h, i]]: Rows): [number, number, number, number] {
  const t = a + e + i;
  const [x, y, z, w] =
    t > 0
      ? [h - f, c - g, d - b, 1 + t]
      : a > e && a > i
        ? [1 + a - e - i, b + d, c + g, h - f]
        : e > i
          ? [b + d, 1 + e - a - i, f + h, c - g]
          : [c + g, f + h, 1 + i - a - e, d - b];
  const size = Math.hypot(x, y, z, w) || 1;
  return [x / size, y / size, z / size, w / size];
}
