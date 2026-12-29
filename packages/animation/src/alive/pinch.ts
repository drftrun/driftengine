/**
 * A thin thing between a thumb and the first fingers: a card, a key, a sheet of paper.
 *
 * `gripOn` shuts a hand round what is in its palm. A card stood on that is on a half-shut fist, and everybody sees it in the first picture, since everybody knows what holding looks like. Here it lies along the first two or three
 * fingers, hardly bent, and the thumb presses on it from the other side a little nearer to the palm, with every joint where it goes without being asked and nothing through the thing.
 *
 * It is looked for once, when a game loads, in some hundredths of a second. **Which way round the thing is in the pinch stays free**: turned between the pads it is as well held, and that angle is what spares a wrist when it is
 * shown to somebody (`Reading`).
 *
 * What it gives up is fingers that are made of one joint, which cannot have a pad flat on anything. What would make it wrong is a thing as thick as a finger is long: that is a bar, for `gripOn`.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { GripHand } from './grip.ts';
import { Grip } from './grip.ts';
import { handShape } from './handShape.ts';
import { LeastSquares } from './leastSquares.ts';
import { aboutInto, joinInto, places, turnInto, turns, withinInto } from './standing.ts';
import { cross, dot, unit } from './threes.ts';

/** What it is that a pinch holds, and how. */
export interface PinchOptions {
  /** How thick the thing is, in metres. A card's 0.0007 unless said. */
  readonly thick?: number;
  /** How much flesh there is from the last bone of each finger to its pad, in metres, in the order of `fingers`, or one for all: 0.008 unless said. `fleshOf` measures it on a skin. */
  readonly flesh?: number | readonly number[];
  /** How far a pad gives where it touches, in metres. 0.0003 unless said. */
  readonly press?: number;
  /** How far the fingers are bent where they begin, in degrees: 38 unless said, for a card that lies along them and is read with a straight wrist. More has it stand off from the hand, as a key is put into a lock. */
  readonly bend?: number;
}

/** How a hand has a thin thing: its fingers, and where the thing is in it. */
export class Pinch {
  constructor(
    /** How the fingers are turned, to be laid over a pose. */
    readonly grip: Grip,
    /** Where it is held, from the joint of the hand and as that is turned. */
    readonly at: Float64Array,
    /** Out of the side the thumb is on, and which way the hand points along it, told the same way. */
    readonly front: Float64Array,
    readonly up: Float64Array,
  ) {}

  /** How the thing is turned in the hand, its x to the right, y up and z out of its front, with `angle` radians between the way it stands and the way the hand points: into `out`, four numbers. */
  turn(angle: number, out: Float64Array): void {
    aboutInto(
      q,
      0,
      this.front[0] as number,
      this.front[1] as number,
      this.front[2] as number,
      angle,
    );
    turnInto(y, 0, q, 0, this.up[0] as number, this.up[1] as number, this.up[2] as number);
    cross(y, this.front, x);
    fromAxes(x, y, this.front, out);
  }
}

const q = new Float64Array(4);
const x = new Float64Array(3);
const y = new Float64Array(3);
const RAD = Math.PI / 180;
/** How far each joint goes for it, in degrees, from the hand out: a thumb about its base each of three ways and its hinges, and a finger. */
const THUMB_BASE = 85;
const THUMB = [
  [-10, 52],
  [-18, 58],
] as const;
const FINGER = [
  [-5, 80],
  [-6, 85],
  [-8, 45],
] as const;
/**
 * What fingers are like that a card lies along: hardly bent but where they begin, each a little more than the one before it. **Curled until their tips meet the thumb they have the card stand square to the hand, and whoever reads it has their wrist
 * bent back like a waiter's.** Beside `bend`, in degrees, which is how far they are bent where they begin.
 */
const LIKE = [
  [0, 6, 3],
  [3, 7, 4],
  [7, 10, 6],
  [12, 16, 9],
] as const;
const BEND = 38;
const LIKE_THUMB = [12, 20] as const;
/** A pad is from here on along the last bone, and how much that is longer than the one before it. */
const PAD = 0.62;
const LAST = 0.8;
/** Along the last bone, where it is asked whether it is through the thing, and how thick a finger still is there beside its pad. */
const STAYS = [
  [0.2, 0.95],
  [0.4, 1],
  [0.8, 0.95],
  [0.95, 0.7],
] as const;
/** How much of the way each finger was built apart from the rest is taken back: held on to something they lie beside each other. */
const GATHERS = 0.85;
/** How firmly the joints of a finger are what they are like, from the hand out. */
const FIRM = [4, 5, 6] as const;
/** The thumb presses on it nearer to the palm than the fingers' pads, by so much, in metres: anywhere between is as good. */
const NEARER = [0.012, 0.045] as const;
/** How much each finger is asked to be on it: the first two all, the third some, and the little one not. */
const ON = [1, 1, 0.6, 0] as const;
const ROUNDS = 60;
const STARTS = 12;
/** How much a millimetre off costs beside all of that: a card that hovers is seen before anything. */
const CLOSE = 60;

/** The pinch of a hand on a thing so thick. `rest` is the skeleton as it was built, the hand open. */
export function pinchOn(
  joints: readonly Joint[],
  rest: Pose,
  hand: GripHand,
  { thick = 0.0007, flesh = 0.008, press = 0.0003, bend = BEND }: PinchOptions = {},
): Pinch {
  const { h, rows, middle, looks, ways, isThumb } = handShape(joints, rest, hand);
  const thumb = isThumb.indexOf(true);
  if (thumb < 0 || rows.length < 3 || rows.some((row) => row.length < 2))
    throw new Error('pinchOn: a thin thing takes a thumb and two fingers, each of two joints');
  const owns = rows.map((row) => row.map((j) => turns.slice(j * 4, j * 4 + 4)));
  const handTurn = turns.slice(h * 4, h * 4 + 4);
  const { ahead, line, digits } = digitsOf(rows, middle, looks, ways, thumb, flesh);

  /* What is looked for: a thumb about its base three ways and by its hinges, each finger by its joints, and the thing by where it looks and how far off it is. */
  const lows: number[] = [];
  const highs: number[] = [];
  const likes: number[] = [];
  const begins: number[] = [];
  const costs: number[] = [];
  const ask = (low: number, high: number, like: number, begin: number, cost: number): void => {
    lows.push(low * RAD);
    highs.push(high * RAD);
    likes.push(like * RAD);
    begins.push(begin * RAD);
    costs.push(cost);
  };
  for (let c = 0; c < 3; c += 1)
    ask(-THUMB_BASE, THUMB_BASE, 0, (ahead[c] as number) * 30 * handed(ahead, line, looks), 0.5);
  for (let i = 1; i < (digits[0]?.joints ?? 0); i += 1) {
    const [low, high] = THUMB[Math.min(i - 1, 1)] as readonly [number, number];
    const like = LIKE_THUMB[Math.min(i - 1, 1)] as number;
    ask(low, high, like, like, 0.8);
  }
  digits.slice(1).forEach(({ joints: n }, k) => {
    for (let i = 0; i < n; i += 1) {
      const [low, high] = FINGER[Math.min(i, 2)] as readonly [number, number];
      const like =
        ((LIKE[Math.min(k, 3)] as readonly number[])[Math.min(i, 2)] as number) +
        (i === 0 ? bend : 0);
      ask(low, high, like, like, FIRM[Math.min(i, 2)] as number);
    }
  });
  const angles = lows.length;
  const v = Float64Array.from([...begins, 0, 0, 0]);

  const posed = digits.map((one) => ({
    turns: Array.from({ length: one.joints }, () => new Float64Array(4)),
    at: Array.from({ length: one.joints + 1 }, () => new Float64Array(3)),
    pad: new Float64Array(3),
    out: new Float64Array(3),
  }));
  const pose = (): void => {
    let k = 0;
    digits.forEach((one, d) => {
      const own = posed[d] as (typeof posed)[number];
      own.at[0]?.set(one.places[0] as Float64Array);
      for (let i = 0; i < one.joints; i += 1) {
        const t = own.turns[i] as Float64Array;
        if (d === 0 && i === 0) {
          byLine(v[0] as number, v[1] as number, v[2] as number, t);
          k = 3;
        } else {
          aboutInto(
            q,
            0,
            one.bend[0] as number,
            one.bend[1] as number,
            one.bend[2] as number,
            v[k] as number,
          );
          k += 1;
          if (i === 0) joinInto(t, 0, one.gather, 0, q, 0);
          else joinInto(t, 0, own.turns[i - 1] as Float64Array, 0, q, 0);
        }
        const [a, b] = [one.places[i] as Float64Array, one.places[i + 1] as Float64Array];
        const to = own.at[i + 1] as Float64Array;
        turnInto(
          to,
          0,
          t,
          0,
          (b[0] as number) - (a[0] as number),
          (b[1] as number) - (a[1] as number),
          (b[2] as number) - (a[2] as number),
        );
        for (let c = 0; c < 3; c += 1)
          to[c] = (to[c] as number) + ((own.at[i] as Float64Array)[c] as number);
      }
      const last = own.turns[one.joints - 1] as Float64Array;
      turnInto(
        own.out,
        0,
        last,
        0,
        one.out[0] as number,
        one.out[1] as number,
        one.out[2] as number,
      );
      const [a, b] = [own.at[one.joints - 1] as Float64Array, own.at[one.joints] as Float64Array];
      for (let c = 0; c < 3; c += 1)
        own.pad[c] =
          (a[c] as number) +
          ((b[c] as number) - (a[c] as number)) * PAD +
          (own.out[c] as number) * one.flesh;
    });
  };
  /* The thing begins flat on the first two fingers as they are at first, whose pads look into it. */
  pose();
  const n = new Float64Array(3);
  const pads = posed.map(({ pad }) => pad);
  const across = (posed[1] as (typeof posed)[number]).out.map(
    (p, c) => p + ((posed[2] as (typeof posed)[number]).out[c] as number),
  );
  unit(across);
  const side = square(ahead, across);
  unit(side);
  const third = new Float64Array(3);
  cross(across, side, third);
  const plane = (): number => {
    const [a, b] = [v[angles] as number, v[angles + 1] as number];
    for (let c = 0; c < 3; c += 1)
      n[c] = (across[c] as number) + a * (side[c] as number) + b * (third[c] as number);
    unit(n);
    return v[angles + 2] as number;
  };
  const off = dot(pads[1] as Float64Array, across);

  const half = thick / 2;
  const from = new Float64Array(3);
  const lies = new Float64Array(3);
  const beside = new Float64Array(3);
  const over = (value: number): number => (value > 0 ? value : 0);
  /* All that is asked of it, each as so much too much of something. */
  const asks = digits.length * (2 + STAYS.length) + 2 + angles * 2;
  const ask_ = (_: Float64Array, out: Float64Array): void => {
    pose();
    const d = plane();
    let i = 0;
    digits.forEach((one, k) => {
      const own = posed[k] as (typeof posed)[number];
      const s = k === 0 ? 1 : -1;
      const much = k === 0 ? 1 : (ON[Math.min(k - 1, 3)] as number);
      const far = (s * (dot(own.pad, n) - d) - half) * 1000;
      if (much > 0) {
        /* The pad is on it, and flat. */
        out[i] = (far + press * 1000) * Math.sqrt(CLOSE * much);
        const flat = Math.acos(Math.max(-0.9999, Math.min(0.9999, -s * dot(own.out, n)))) / RAD;
        out[i + 1] = (flat / 16) * Math.sqrt(k === 0 ? 25 : 12 * much);
      } else {
        out[i] = over(-far) * 1.4;
        out[i + 1] = over(far - 9) * 0.22;
      }
      i += 2;
      /* And none of its last bone is through it, tip and all: lying a little aslant it is a tip that shows on the other side. */
      const [a, b] = [own.at[one.joints - 1] as Float64Array, own.at[one.joints] as Float64Array];
      for (const [along, wide] of STAYS) {
        let far_ = -d;
        for (let c = 0; c < 3; c += 1)
          far_ +=
            ((a[c] as number) +
              ((b[c] as number) - (a[c] as number)) * along +
              (own.out[c] as number) * one.flesh * wide) *
            (n[c] as number);
        out[i] = over((half - press - s * far_) * 1000) * 5 * (much > 0 ? 1 : 0.3);
        i += 1;
      }
    });
    /* The thumb is over the first two, between them, and nearer to the palm than their pads. */
    const [t, a, b] = pads as [Float64Array, Float64Array, Float64Array];
    for (let c = 0; c < 3; c += 1)
      from[c] = (t[c] as number) - (a[c] as number) * 0.68 - (b[c] as number) * 0.32;
    const first = posed[1] as (typeof posed)[number];
    const [p, e] = [first.at[0] as Float64Array, first.pad];
    for (let c = 0; c < 3; c += 1) lies[c] = (e[c] as number) - (p[c] as number);
    const over_ = dot(lies, n);
    for (let c = 0; c < 3; c += 1) lies[c] = (lies[c] as number) - over_ * (n[c] as number);
    unit(lies);
    cross(n, lies, beside);
    const back = -dot(from, lies);
    out[i] = dot(from, beside) * 173;
    out[i + 1] = (over(NEARER[0] - back) + over(back - NEARER[1])) * 173;
    i += 2;
    for (let k = 0; k < angles; k += 1) {
      const [low, high] = [lows[k] as number, highs[k] as number];
      const share = ((v[k] as number) - low) / (high - low);
      out[i] =
        (((v[k] as number) - (likes[k] as number)) / (15 * RAD)) *
        Math.sqrt((costs[k] as number) * 0.5);
      out[i + 1] = (over(0.04 - share) + over(share - 0.96)) * 90;
      i += 2;
    }
  };
  const steps = v.map((_, k) => (k < angles + 2 ? 1e-5 : 1e-7));
  const search = new LeastSquares(v.length, asks, ask_, steps);
  /* A thumb comes before its palm by more ways than one, and what is found goes by where it is begun: a few steps from each, and all of the way from the best. */
  let least = Infinity;
  const best = v.slice();
  const round = handed(ahead, line, looks);
  for (const about of [20, 50, 80])
    for (const aside of [-50, 0, 50]) {
      v.set([...begins, 0, 0, off]);
      for (let k = 0; k < 3; k += 1)
        v[k] = Math.max(
          lows[k] as number,
          Math.min(
            highs[k] as number,
            ((ahead[k] as number) * about * round + (looks[k] as number) * aside) * RAD,
          ),
        );
      const left = search.solve(v, STARTS);
      if (left >= least) continue;
      least = left;
      best.set(v);
    }
  v.set(best);
  search.solve(v, ROUNDS);
  pose();

  /* Each joint's turn in the one before it, as a pose has it, one finger after the other as they were told. */
  const turned = new Float32Array(rows.reduce((sum, row) => sum + row.length, 0) * 4);
  let k = 0;
  rows.forEach((row, f) => {
    const d = digits.findIndex((one) => one.f === f);
    let above = handTurn;
    row.forEach((_, i) => {
      const now = new Float64Array(4);
      joinInto(
        now,
        0,
        (posed[d] as (typeof posed)[number]).turns[i] as Float64Array,
        0,
        (owns[f] as Float64Array[])[i] as Float64Array,
        0,
      );
      withinInto(turned, k, above, 0, now, 0);
      above = now;
      k += 4;
    });
  });
  /* Where the thumb has it, on the thing itself, as the joint of the hand has that. */
  const d = plane();
  const place = pads[0] as Float64Array;
  const by = dot(place, n) - d;
  const up = square(ahead, n);
  unit(up);
  const inHand = (from: ArrayLike<number>): Float64Array => {
    const out = new Float64Array(3);
    const back = Float64Array.from([
      -(handTurn[0] as number),
      -(handTurn[1] as number),
      -(handTurn[2] as number),
      handTurn[3] as number,
    ]);
    turnInto(out, 0, back, 0, from[0] as number, from[1] as number, from[2] as number);
    return out;
  };
  return new Pinch(
    new Grip(rows, turned),
    inHand(place.map((p, c) => p - by * (n[c] as number))),
    inHand(n),
    inHand(up),
  );
}

/** One finger or the thumb as it was built, from the joint of the hand: where each of its joints is and where it ends, which way its pad looks, and the line it bends about. */
interface Digit {
  readonly f: number;
  readonly places: readonly Float64Array[];
  readonly out: Float64Array;
  readonly bend: Float64Array;
  /** What takes it beside the others, of its first joint. */
  readonly gather: Float64Array;
  readonly flesh: number;
  readonly joints: number;
}
/** The thumb, and then the fingers from the one beside it, with which way the hand points and which side of it the thumb is on. */
function digitsOf(
  rows: readonly (readonly number[])[],
  middle: Float64Array,
  looks: Float64Array,
  ways: readonly Float64Array[],
  thumb: number,
  flesh: number | readonly number[],
): { ahead: Float64Array; line: Float64Array; digits: readonly Digit[] } {
  const at = (j: number): Float64Array =>
    places.slice(j * 3, j * 3 + 3).map((p, c) => p - (middle[c] as number));
  const ahead = new Float64Array(3);
  rows.forEach((_, f) => {
    if (f !== thumb) ways[f]?.forEach((v, c) => (ahead[c] = (ahead[c] as number) + v));
  });
  unit(ahead);
  const base = at((rows[thumb] as readonly number[])[0] as number);
  const line = square(base, ahead);
  const off = dot(line, looks);
  for (let c = 0; c < 3; c += 1) line[c] = (line[c] as number) - off * (looks[c] as number);
  unit(line);
  /* The fingers from the one beside the thumb. */
  const order = rows
    .map((_, f) => f)
    .filter((f) => f !== thumb)
    .sort(
      (a, b) =>
        dot(at((rows[b] as readonly number[])[0] as number), line) -
        dot(at((rows[a] as readonly number[])[0] as number), line),
    );
  const digits = [thumb, ...order].map((f, k) => {
    const row = rows[f] as readonly number[];
    const at_ = row.map(at);
    const n = at_.length;
    const [a, b] = [at_[n - 2] as Float64Array, at_[n - 1] as Float64Array];
    const end = b.map((v, c) => v + (v - (a[c] as number)) * LAST);
    const along = b.map((v, c) => v - (a[c] as number));
    unit(along);
    const toward = k === 0 ? looks.map((v, c) => v * 0.55 - (line[c] as number)) : looks;
    const out = square(toward, along);
    unit(out);
    const bend = new Float64Array(3);
    cross(along, out, bend);
    unit(bend);
    /* Round the way the palm looks, from which way it points to which way the hand does. */
    const gather = Float64Array.from([0, 0, 0, 1]);
    if (k > 0) {
      const way = ways[f] as Float64Array;
      const side = new Float64Array(3);
      cross(way, ahead, side);
      const by = Math.atan2(dot(side, looks), dot(way, ahead));
      aboutInto(
        gather,
        0,
        looks[0] as number,
        looks[1] as number,
        looks[2] as number,
        by * GATHERS,
      );
    }
    const own = typeof flesh === 'number' ? flesh : (flesh[f] ?? 0.008);
    return { f, places: [...at_, end], out, bend, gather, flesh: own, joints: n };
  });

  return { ahead, line, digits };
}

/** A mesh as it is bound to a skeleton: which joints hold each point of it, four a point, and how much. */
export interface FleshMesh {
  readonly positions: ArrayLike<number>;
  readonly joints?: ArrayLike<number> | undefined;
  readonly weights?: ArrayLike<number> | undefined;
}
/**
 * How much flesh there is from the last bone of each finger to its pad, on what is drawn, for `pinchOn`: in metres, in the order of `fingers`. `rest` is how the meshes were bound, the hand open; a glove is measured where one is worn.
 */
export function fleshOf(
  meshes: readonly FleshMesh[],
  joints: readonly Joint[],
  rest: Pose,
  hand: GripHand,
): number[] {
  const { rows, middle, looks, ways, isThumb } = handShape(joints, rest, hand);
  const { digits } = digitsOf(rows, middle, looks, ways, Math.max(0, isThumb.indexOf(true)), 0.008);
  const found = rows.map(() => 0.008);
  for (const { f, places: at, out } of digits) {
    const j = (rows[f] as readonly number[]).at(-1) as number;
    const [a, b] = [at.at(-2) as Float64Array, at.at(-1) as Float64Array];
    const bone = b.map((p, c) => p - (a[c] as number));
    const long = Math.hypot(...bone) || 1;
    const highs: number[] = [];
    for (const { positions, joints: held, weights } of meshes) {
      if (held === undefined || weights === undefined) continue;
      for (let i = 0; i < positions.length / 3; i += 1) {
        let mine = 0;
        for (let c = 0; c < 4; c += 1)
          if (held[i * 4 + c] === j) mine += weights[i * 4 + c] as number;
        if (mine < 0.5) continue;
        let [along, high] = [0, 0];
        for (let c = 0; c < 3; c += 1) {
          const by = (positions[i * 3 + c] as number) - (middle[c] as number) - (a[c] as number);
          along += (by * (bone[c] as number)) / (long * long);
          high += by * (out[c] as number);
        }
        if (along > PAD - 0.2 && along < PAD + 0.18 && high > 0) highs.push(high);
      }
    }
    /* What stands out most is what touches first, but for the one point of a skin that is a fault in it. */
    highs.sort((p, r) => r - p);
    if (highs.length > 0)
      found[f] = highs[Math.min(highs.length - 1, Math.floor(highs.length / 40))] as number;
  }
  return found;
}

/** What of one direction is square to another. */
function square(a: Float64Array, b: Float64Array): Float64Array {
  const by = dot(a, b) / (dot(b, b) || 1);
  return a.map((v_, c) => v_ - by * (b[c] as number));
}
/** Which way round a thumb comes before its palm about the way the hand points: 1 or −1. */
function handed(ahead: Float64Array, line: Float64Array, looks: Float64Array): number {
  const to = new Float64Array(3);
  cross(ahead, line, to);
  return dot(to, looks) > 0 ? 1 : -1;
}
/** A turn told by a line as long as it is far. */
function byLine(a: number, b: number, c: number, out: Float64Array): void {
  const long = Math.sqrt(a * a + b * b + c * c);
  if (long < 1e-9) {
    out[0] = out[1] = out[2] = 0;
    out[3] = 1;
  } else aboutInto(out, 0, a / long, b / long, c / long, long);
}
/** The turn whose axes are these three. */
function fromAxes(a: Float64Array, b: Float64Array, c: Float64Array, out: Float64Array): void {
  const [m00, m10, m20] = a as unknown as [number, number, number];
  const [m01, m11, m21] = b as unknown as [number, number, number];
  const [m02, m12, m22] = c as unknown as [number, number, number];
  const w = 1 + m00 + m11 + m22;
  if (w > 0.01) {
    out[0] = m21 - m12;
    out[1] = m02 - m20;
    out[2] = m10 - m01;
    out[3] = w;
  } else if (m00 >= m11 && m00 >= m22) {
    out[0] = 1 + m00 - m11 - m22;
    out[1] = m01 + m10;
    out[2] = m02 + m20;
    out[3] = m21 - m12;
  } else if (m11 >= m22) {
    out[0] = m01 + m10;
    out[1] = 1 + m11 - m00 - m22;
    out[2] = m12 + m21;
    out[3] = m02 - m20;
  } else {
    out[0] = m02 + m20;
    out[1] = m12 + m21;
    out[2] = 1 + m22 - m00 - m11;
    out[3] = m10 - m01;
  }
  const long = Math.hypot(...out);
  for (let i = 0; i < 4; i += 1) out[i] = (out[i] as number) / long;
}
