/**
 * How the threads of a garment run: round somebody and down them, round each arm and each leg, and out from the neck. One responsibility: where on a piece of cloth each corner is, in metres.
 *
 * Laid on from the front and from the side, whichever a place looks to, a plain colour is as good as any and a knitted one is not: down each flank the stitches of the front met those of the side in a strip of splinters. **What is knitted goes round**, so across is how far round
 * a place is and down is how far down it is, and the way round is brought to so many repeats of a pattern that it closes without a seam.
 *
 * What it gives up is stitches of one size: where somebody is wider theirs are too, as on anybody who wears a jumper. What would make it wrong is a pattern whose repeat does not go into `REPEATS`: that has a line down the back.
 */
import type { DrftData } from '@driftengine/drft';
import type { Measured } from './body.ts';
import type { Sheet } from './cut.ts';

type V = readonly [number, number, number];
/** Every way round is so many of these, in metres: repeats of eight centimetres and of sixteen go into it. */
const REPEATS = 0.16;
const SLICE = 0.03;
const TURN = Math.PI * 2;

/** A piece of a garment that goes round something. */
type Piece = 'trunk' | 'left arm' | 'right arm' | 'left leg' | 'right leg' | 'neck';
export interface Threads {
  /** Which piece a triangle is of, by its three corners. */
  pieceOf(a: number, b: number, c: number): Piece;
  /** Where a corner is on that piece, across and down, and how far it is once round. */
  at(piece: Piece, corner: number): readonly [across: number, down: number];
  round(piece: Piece): number;
}

/** `fromNeck` is how far a place is from the edge of a neck, for a band there; `isNeck` says of a place whether it is on that band. */
export function threadsOf(
  { positions: p, held }: Sheet,
  { limbs, thighs, hipY, alongArm, neckAt }: Measured,
  isTop: boolean,
  neck: {
    readonly far: (x: number, y: number, z: number) => number;
    readonly middle: number;
    readonly isNear: (corner: number) => boolean;
  } | null,
): Threads {
  const place = (v: number): V => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
  const share = (v: number, of: readonly boolean[]): number => {
    let sum = 0;
    for (const [j, w] of held[v]!) if (of[j]) sum += w;
    return sum;
  };
  const arms = limbs.map(({ own }) => Float32Array.from(held, (_, v) => share(v, own)));
  const legs = limbs.map(({ leg }) => Float32Array.from(held, (_, v) => share(v, leg)));
  const pieceAt = (v: number): Piece => {
    if (neck?.isNear(v) === true) return 'neck';
    if (isTop) return arms[0]![v]! > 0.5 ? 'left arm' : arms[1]![v]! > 0.5 ? 'right arm' : 'trunk';
    if (p[v * 3 + 1]! > hipY - 0.07) return 'trunk';
    return legs[0]![v]! > legs[1]![v]! ? 'left leg' : 'right leg';
  };
  /* Of each piece that goes round an upright line, slice by slice, how wide and how deep it is and where its middle is. */
  const slices = new Map<string, [number, number, number, number]>();
  for (let v = 0; v < held.length; v += 1) {
    const piece = pieceAt(v);
    if (piece.endsWith('arm') || piece === 'neck') continue;
    const [x, y, z] = place(v);
    const key = `${piece},${Math.floor(y / SLICE)}`;
    const own = slices.get(key) ?? [Infinity, -Infinity, Infinity, -Infinity];
    slices.set(key, [
      Math.min(own[0], x),
      Math.max(own[1], x),
      Math.min(own[2], z),
      Math.max(own[3], z),
    ]);
  }
  const evenly = new Map<
    Piece,
    { readonly wide: number; readonly deep: number; readonly around: number }
  >();
  const middles = new Map<string, readonly [number, number]>();
  for (const piece of ['trunk', 'left leg', 'right leg'] as const) {
    const own = [...slices].filter(([key]) => key.startsWith(`${piece},`));
    if (own.length === 0) continue;
    const mean = (a: number, b: number): number =>
      own.reduce((sum, [, s]) => sum + (s[b]! - s[a]!) / 2, 0) / own.length;
    const [wide, deep] = [Math.max(0.02, mean(0, 1)), Math.max(0.02, mean(2, 3))];
    evenly.set(piece, {
      wide,
      deep,
      around: closed(TURN * Math.sqrt((wide * wide + deep * deep) / 2)),
    });
    for (const [key, s] of own) middles.set(key, [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2]);
  }
  /** The middle of a piece at a height, between the slices there. */
  const middleAt = (piece: Piece, y: number): readonly [number, number] => {
    const from = y / SLICE - 0.5;
    const [low, t] = [Math.floor(from), from - Math.floor(from)];
    const [a, b] = [middles.get(`${piece},${low}`), middles.get(`${piece},${low + 1}`)];
    if (a === undefined || b === undefined)
      return a ?? b ?? [(thighs[0][0] + thighs[1][0]) / 2, thighs[0][2]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const thick = limbs.map(({ line }, i) => {
    let [sum, many] = [0, 0];
    for (let v = 0; v < held.length; v += 1)
      if (arms[i]![v]! > 0.8) {
        sum += offAxis(line, place(v), alongArm)[2];
        many += 1;
      }
    return closed(TURN * (many === 0 ? 0.06 : sum / many));
  });
  const armOf = (piece: Piece): number => (piece === 'left arm' ? 0 : 1);
  return {
    pieceOf: (a, b, c) => {
      const [x, y, z] = [pieceAt(a), pieceAt(b), pieceAt(c)];
      /* On a line between two it is of whichever two of its corners are. */
      return x === y || x === z ? x : y === z ? y : x;
    },
    round: (piece) =>
      piece === 'neck'
        ? closed(0.56)
        : piece.endsWith('arm')
          ? thick[armOf(piece)]!
          : (evenly.get(piece)?.around ?? closed(1)),
    at(piece, corner) {
      const q = place(corner);
      if (piece === 'neck' && neck !== null)
        return [
          (Math.atan2(q[0] - neckAt[0], q[2] - neck.middle) / TURN) * closed(0.56),
          neck.far(...q),
        ];
      if (piece.endsWith('arm')) {
        const i = armOf(piece);
        const [turn, down] = offAxis(limbs[i]!.line, q, alongArm);
        return [(turn / TURN) * thick[i]!, down];
      }
      const { wide = 1, deep = 1, around = 1 } = evenly.get(piece) ?? {};
      const [x, z] = middleAt(piece, q[1]);
      return [roundOval((q[0] - x) / wide, (q[2] - z) / deep, wide, deep) * around, -q[1]];
    },
  };
}

/** A way round brought to whole repeats. */
const closed = (metres: number): number => Math.max(1, Math.round(metres / REPEATS)) * REPEATS;

const STEPS = 128;
/** How much of an oval lies between its front and a place on it, -0.5 to 0.5: by its length and not by its angle, or stitches are wide before and narrow at the sides. */
function roundOval(x: number, z: number, wide: number, deep: number): number {
  const turn = Math.atan2(x, z);
  const upTo = (far: number): number => {
    let sum = 0;
    const n = Math.max(1, Math.ceil((Math.abs(far) / Math.PI) * STEPS));
    for (let i = 0; i < n; i += 1) {
      const a = (far * (i + 0.5)) / n;
      sum += Math.hypot(wide * Math.cos(a), deep * Math.sin(a)) * (Math.abs(far) / n);
    }
    return sum;
  };
  return (Math.sign(turn) * upTo(turn)) / (2 * upTo(Math.PI)) || 0;
}

/** Of a place round an arm: its turn about the bone, how far down it is, and how far off. */
function offAxis(
  line: readonly [V, V, V],
  q: V,
  alongArm: Measured['alongArm'],
): readonly [turn: number, down: number, off: number] {
  const down = alongArm(line, q);
  const upper = Math.hypot(...line[1].map((x, c) => x - line[0][c]!));
  const [a, b, from] = down < upper ? [line[0], line[1], down] : [line[1], line[2], down - upper];
  const way = b.map((x, c) => x - a[c]!);
  const long = Math.hypot(...way) || 1;
  const e = way.map((x) => x / long) as unknown as V;
  const off = q.map((x, c) => x - a[c]! - e[c]! * from) as unknown as V;
  /* Ahead, square to the bone, and across from there. */
  const on = e[2];
  const ahead = [-e[0] * on, -e[1] * on, 1 - e[2] * on];
  const l = Math.hypot(...ahead) || 1;
  const f = ahead.map((x) => x / l) as unknown as V;
  const side: V = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const dot = (v: V): number => off[0] * v[0] + off[1] * v[1] + off[2] * v[2];
  /* Its join is on the inside, where the sleeve is sewn. */
  return [Math.atan2(dot(side), dot(f)), down, Math.hypot(...off)];
}

const NAME = 'threads of ';
/**
 * That the coordinates of a part are where it is on its cloth, and how many metres one of them is, across and down: remembered on the model, so that a fabric that is put on it runs as it was cut and is not laid on from the front. `null` forgets it: a part whose
 * coordinates are of its own pictures has none of that any more.
 */
export function threadsKept(
  data: readonly DrftData[] | undefined,
  part: string,
  metres: readonly [number, number] | null,
): DrftData[] {
  const others = (data ?? []).filter(({ name }) => name !== NAME + part);
  return metres === null
    ? others
    : [...others, { name: NAME + part, values: Float32Array.from(metres) }];
}
export function threadsIn(
  data: readonly DrftData[] | undefined,
  part: string,
): readonly [number, number] | null {
  const own = data?.find(({ name }) => name === NAME + part)?.values;
  return own instanceof Float32Array && own.length === 2 ? [own[0]!, own[1]!] : null;
}
