/**
 * A head made in code, for the tests of faces and the pictures they are looked at in: an egg with a nose, sockets, lids round an opening, lips that
 * touch, ears and a neck. Nobody's, and in metres: their left is +x, up +y and ahead +z, the middle between the eyes about (0, 0, 0.07).
 *
 * It is one skin of rows and columns, in which three blocks of cells are laid in rings instead: round each eye, as far as the edge of its lids, where the
 * skin ends, and round the mouth, whose two lips meet and go on inwards.
 */
import type { MeshData } from '@driftengine/drft';

import type { Three } from './fixtureSkin.ts';
import {
  BALL,
  CORNER,
  EYES,
  LONG,
  bell,
  colourOf,
  frownBy,
  jawBy,
  lid,
  line,
  lipColour,
  lower,
  rowAt,
  share,
  skinAt,
  smileBy,
  smooth,
  teethOf,
  upper,
} from './fixtureSkin.ts';
import type { FaceHead, Place } from './head.ts';

export { BALL, EYES };
const { PI, abs, cos, hypot, sin, sqrt } = Math;
const COLUMNS = 84;
const HEIGHTS = 74;

/** How the head is made. */
export interface MadeHow {
  /** So far its lids stand off a ball of the size they ought to have, and so much lower than its middle that ball is: both nought where they fit. */
  readonly gap?: number;
  readonly low?: number;
}

export interface MadeHead extends FaceHead {
  readonly skin: MeshData;
  readonly teeth: Float32Array;
}

/** The head. Its shapes are `blink`, which shuts not quite and in straight lines, `jaw`, `smile` and `frown`. */
export function madeHead({ gap = 0.0002, low = 0 }: MadeHow = {}): MadeHead {
  const at: number[] = [];
  const tint: number[] = [];
  const cells: number[] = [];
  const shapes: Three[][] = [];
  const add = (p: Three, colour: Three, moved: Three[]): number => {
    at.push(...p);
    tint.push(...colour);
    shapes.push(moved);
    return at.length / 3 - 1;
  };
  const turnOf = (c: number): number => {
    const u = (2 * c) / COLUMNS - 1;
    return PI * (0.52 * u + 0.48 * u ** 3);
  };
  const heightOf = (r: number): number => {
    const u = r / (HEIGHTS - 1);
    return 0.116 - 0.301 * (u + 0.035 * sin(2 * PI * u));
  };
  const near = (list: number[], to: number): number =>
    list.reduce((best, v, i) => (abs(v - to) < abs((list[best] as number) - to) ? i : best), 0);
  const turns = Array.from({ length: COLUMNS }, (_, c) => turnOf(c));
  const heights = Array.from({ length: HEIGHTS }, (_, r) => heightOf(r));
  const across = turns.map((t) => (abs(t) < 1.4 ? 0.0755 * sin(t) : Math.sign(t)));

  /** Skin that is in no ring: its colour and where the shapes take it. `down` is how much of it goes with the jaw. */
  const plain = (p: Three, down = smooth((-0.058 - p[1]) / 0.03) * smooth((p[2] + 0.03) / 0.07)) =>
    add(p, colourOf(p), [[0, 0, 0], jawBy(p, down), smileBy(p), frownBy(p)]);

  const blocks = [
    ...EYES.map(([x, y]) => ({ x, y, wide: 0.0215, high: 0.0165, mouth: false })),
    { x: 0, y: -0.0705, wide: 0.0355, high: 0.0165, mouth: true },
  ].map((b) => ({
    ...b,
    c0: near(across, b.x - b.wide),
    c1: near(across, b.x + b.wide),
    r0: near(heights, b.y + b.high),
    r1: near(heights, b.y - b.high),
  }));
  const grid: number[][] = heights.map((y, r) =>
    turns.map((turn, c) =>
      blocks.some((b) => c > b.c0 && c < b.c1 && r > b.r0 && r < b.r1)
        ? -1
        : plain(skinAt(turn, y)),
    ),
  );
  const quad = (a: number, b: number, c: number, d: number): void => {
    cells.push(a, b, c, a, c, d);
  };
  for (let r = 0; r < HEIGHTS - 1; r += 1)
    for (let c = 0; c < COLUMNS; c += 1) {
      const e = (c + 1) % COLUMNS;
      if (blocks.some((b) => c >= b.c0 && c < b.c1 && r >= b.r0 && r < b.r1)) continue;
      const [p, q] = [grid[r] as number[], grid[r + 1] as number[]];
      quad(p[c] as number, q[c] as number, q[e] as number, p[e] as number);
    }

  const rim: [number[], number[]] = [[], []];
  blocks.forEach((b, which) => {
    /* Round the block from the middle of its left side over the top: against the clock from in front, as the ring is told by its angle. */
    const ring: [number, number][] = [];
    const mid = Math.round((b.r0 + b.r1) / 2);
    for (let r = mid; r > b.r0; r -= 1) ring.push([r, b.c1]);
    for (let c = b.c1; c > b.c0; c -= 1) ring.push([b.r0, c]);
    for (let r = b.r0; r < b.r1; r += 1) ring.push([r, b.c0]);
    for (let c = b.c0; c < b.c1; c += 1) ring.push([b.r1, c]);
    for (let r = b.r1; r > mid; r -= 1) ring.push([r, b.c1]);
    const top = ring.findIndex(([r, c]) => c === b.c0 && r === mid);
    const angles = ring.map((_, i) =>
      i < top ? (PI * i) / top : PI + (PI * (i - top)) / (ring.length - top),
    );
    let last = ring.map(([r, c]) => (grid[r] as number[])[c] as number);
    const next = (made: number[]): void => {
      made.forEach((v, i) => {
        const j = (i + 1) % made.length;
        quad(last[i] as number, last[j] as number, made[j] as number, v);
      });
      last = made;
    };
    const from = ring.map(([r, c]) => [turns[c] as number, heights[r] as number] as const);
    const rings = b.mouth ? 8 : 7;
    for (let k = 1; k <= rings; k += 1) {
      const u = (k / rings) ** 0.9;
      next(
        from.map(([turn, y], i) => {
          const angle = angles[i] as number;
          return b.mouth
            ? lip(turn, y, u, angle)
            : lidPoint(which as 0 | 1, turn, y, u, angle, BALL + gap + 0.0014 * u, false);
        }),
      );
    }
    if (b.mouth) {
      for (const [up, back] of [
        [0.0015, 0.004],
        [0.004, 0.011],
        [0.006, 0.02],
        [0, 0.026],
      ] as const)
        next(from.map((_, i) => lip(0, 0, 1, angles[i] as number, up, back)));
      const end: Three = [0, line(0), 0.062];
      const middle = add(end, [0.3, 0.1, 0.1], [[0, 0, 0], jawBy(end, 0.5), [0, 0, 0], [0, 0, 0]]);
      last.forEach((v, i) => cells.push(v, last[(i + 1) % last.length] as number, middle));
    } else {
      const edge = from.map(([turn, y], i) =>
        lidPoint(which as 0 | 1, turn, y, 1, angles[i] as number, BALL + gap, true),
      );
      (rim[which] as number[]).push(...edge);
      next(edge);
    }
  });

  /** A point of a lid, `u` of the way from the block's side to the edge. */
  function lidPoint(
    which: 0 | 1,
    turn: number,
    height: number,
    u: number,
    angle: number,
    r: number,
    isBack: boolean,
  ): number {
    const [cx, cy, cz] = EYES[which];
    const out = which === 0 ? 1 : -1;
    const t = share(0.5 + 0.5 * out * cos(angle));
    const isUp = sin(angle) >= 0;
    const edgeY = isUp ? upper(t) : lower(t);
    const slant = 0.0012 * (t - 0.4);
    const edge: [number, number] = [cx + out * (t - 0.5) * 2 * LONG, cy + edgeY + slant];
    const outer = skinAt(turn, height);
    const x = outer[0] + (edge[0] - outer[0]) * u;
    const y = outer[1] + (edge[1] - outer[1]) * u;
    const bare = skinAt(Math.asin(share((x / rowAt(y, 1)) * out) * out), y);
    const on = lid(x - cx, y - cy + low, cz, r);
    const off = hypot(x - cx, y - cy) / r;
    const much =
      smooth(u * 1.35) * (1 - 0.75 * smooth((off - 1.12) / 0.4) * (1 - smooth(u * 2 - 1)));
    const p: Three = [x, y, bare[2] + (on - bare[2]) * much];
    /* Shut: down to a line that is most of the way to the lower edge, less the farther from the edge, with a millimetre left open. */
    const meets = lower(t) + 0.3 * (upper(t) - lower(t)) + (isUp ? 0.0005 : -0.0005) * sin(PI * t);
    const go = (meets - edgeY) * smooth(u * 1.15);
    const shut: Three = [0, go, (lid(x - cx, y + go - cy + low, cz, r) - on) * much];
    return add(p, isBack ? [0.72, 0.42, 0.38] : colourOf(p), [
      shut,
      [0, 0, 0],
      smileBy(p),
      frownBy(p),
    ]);
  }

  /** A point of the lips, or of the mouth behind them, `up` and `back` from where they meet. */
  function lip(turn: number, height: number, u: number, angle: number, up = 0, back = 0): number {
    const isUp = sin(angle) >= 0;
    const x1 = CORNER * cos(angle);
    const y1 = line(x1) + (isUp ? 1 : -1) * (0.00015 + up) * smooth(sin(angle) ** 2 * 3);
    const outer = u < 1 ? skinAt(turn, height) : ([0, 0, 0] as Three);
    const x = outer[0] + (x1 - outer[0]) * u;
    const y = outer[1] + (y1 - outer[1]) * u;
    const p = skinAt(Math.asin(x / rowAt(y, 1)), y);
    const over = y - line(x);
    const along = sqrt(share(1 - (x / (CORNER * 1.04)) ** 2));
    const full = isUp ? 0.0052 * bell(over - 0.0042, 0.0032) : 0.006 * bell(over + 0.0048, 0.0036);
    p[2] += full * along ** 1.3 - 0.0025 * bell(over, 0.0016) * along - back;
    /* The skin of a lip is held by its own jaw, and beside the mouth by both. */
    const own = 0.5 - 0.5 * sin(angle);
    const far = smooth((-0.058 - y) / 0.03);
    return add(p, lipColour(p, over, along, up > 0), [
      [0, 0, 0],
      jawBy(p, far + ((isUp ? own * 0.6 : 0.4 + own * 0.6) - far) * smooth(u * 1.6)),
      smileBy(p),
      frownBy(p),
    ]);
  }

  const vertices = at.length / 3;
  const positions = Float32Array.from(at);
  const indices = Uint32Array.from(cells);
  const count = 4;
  const morphTargets = new Float32Array(vertices * count * 3);
  shapes.forEach((moved, v) => morphTargets.set(moved.flat(), v * count * 3));
  const skin: MeshData = {
    positions,
    normals: normalsOf(positions, indices),
    colors: Float32Array.from(tint),
    emissive: new Float32Array(vertices),
    uvs: Float32Array.from(
      { length: vertices * 2 },
      (_, i) => (at[(i >> 1) * 3 + (i & 1)] as number) * 4 + 0.5,
    ),
    indices,
    morphTargets,
    morphTargetCount: count,
    morphNames: ['blink', 'jaw', 'smile', 'frown'],
  };
  const spot = (turn: number, y: number): Place => skinAt(turn, y);
  const pair = (turn: number, y: number): [Place, Place] => [spot(turn, y), spot(-turn, y)];
  const corner = (which: 0 | 1, isOuter: boolean): number => {
    const edge = rim[which];
    const across_ = (v: number): number => (at[v * 3] as number) * (which === 0 ? 1 : -1);
    return edge.reduce((best, v) => (across_(v) > across_(best) === isOuter ? v : best));
  };
  return {
    skin,
    marks: {
      eyeOuter: [corner(0, true), corner(1, true)],
      eyeInner: [corner(0, false), corner(1, false)],
      noseRoot: spot(0, 0.004),
      noseTip: spot(0, -0.041),
      noseWings: pair(0.21, -0.042),
      lips: spot(0, line(0)),
      mouthCorners: pair(0.375, line(CORNER)),
      chin: spot(0, -0.106),
      jawCorners: pair(1.1, -0.078),
      cheekbones: pair(0.75, -0.03),
      brows: pair(0.36, 0.021),
      ears: pair(1.7, -0.012),
      crown: [0, 0.116, -0.01],
      neck: [0, -0.17, 0.036],
    },
    eyes: [
      { middle: EYES[0], radius: BALL },
      { middle: EYES[1], radius: BALL },
    ],
    teeth: teethOf(),
    blink: 'blink',
    jaw: 'jaw',
    moods: ['frown', 'smile'],
  };
}

/** As large as each triangle is, all of them together that meet in a place. */
export function normalsOf(at: Float32Array, indices: Uint32Array): Float32Array {
  const spots = new Map<string, Three>();
  const key = (v: number): string => `${at[v * 3]},${at[v * 3 + 1]},${at[v * 3 + 2]}`;
  const of = (v: number): Three => {
    const k = key(v);
    const found = spots.get(k) ?? [0, 0, 0];
    spots.set(k, found);
    return found;
  };
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]] as Three;
    const [u, w] = [b, c].map((v) =>
      [0, 1, 2].map((k) => (at[v * 3 + k] as number) - (at[a * 3 + k] as number)),
    ) as [Three, Three];
    const n: Three = [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ];
    for (const v of [a, b, c]) {
      const sum = of(v);
      for (let k = 0; k < 3; k += 1) sum[k] = (sum[k] as number) + (n[k] as number);
    }
  }
  const out = new Float32Array(at.length);
  for (let v = 0; v < at.length / 3; v += 1) {
    const n = of(v);
    const long = hypot(...n) || 1;
    out.set([n[0] / long, n[1] / long, n[2] / long], v * 3);
  }
  return out;
}
