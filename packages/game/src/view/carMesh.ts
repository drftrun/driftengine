/**
 * Cars made from numbers: a body drawn out along its length, a cabin of glass on it, and the arches cut where its wheels are.
 *
 * Each is a row of slices from tail to nose. A slice is a few points from the middle of its floor round to the middle of its
 * top, and what is between two slices is skin. Where a wheel is, the lower points of a slice go up over it, which is all an
 * arch is. What this gives up is everything pressed into real panels; what it gives is a car of any colour and kind that
 * costs a game nothing to download and casts the shadow a car casts.
 */
import type { MeshData } from '@driftengine/core';
import { CARS } from '../runtime/carShape.ts';
import type { CarKind } from '../runtime/carShape.ts';
import { linearColor } from '../runtime/math.ts';

type V = readonly [number, number, number];

export interface CarLook {
  readonly kind: CarKind;
  readonly color: string;
  readonly accent: string;
  readonly stripes: boolean;
  readonly spoiler: boolean;
  readonly glass: string;
}

export interface CarMeshes {
  readonly body: MeshData;
  readonly glass: MeshData;
  readonly lights: MeshData;
}

/** The line over the top of each kind: places along it from the tail, -1, to the nose, 1, and how high each is of the whole. */
interface Shape {
  /** Bonnet, shoulder and boot: what the cabin stands on. */
  readonly deck: readonly (readonly [number, number])[];
  /** Foot of the rear window, back and front of the roof, foot of the windscreen. */
  readonly cabin: readonly [number, number, number, number];
  readonly roof: number;
  /** How much narrower the roof is than the car, and how boxy its corners are. */
  readonly tuck: number;
  readonly nose: number;
  readonly bed?: boolean;
}

const SHAPES: Readonly<Record<CarKind, Shape>> = {
  hatch: {
    deck: [
      [-1, 0.5],
      [-0.86, 0.64],
      [0.2, 0.62],
      [0.42, 0.6],
      [0.86, 0.5],
      [1, 0.4],
    ],
    cabin: [-0.94, -0.62, 0.02, 0.44],
    roof: 1,
    tuck: 0.74,
    nose: 0.86,
  },
  saloon: {
    deck: [
      [-1, 0.5],
      [-0.9, 0.66],
      [-0.55, 0.67],
      [0.22, 0.64],
      [0.4, 0.62],
      [0.88, 0.52],
      [1, 0.4],
    ],
    cabin: [-0.66, -0.34, 0.02, 0.4],
    roof: 1,
    tuck: 0.74,
    nose: 0.86,
  },
  coupe: {
    deck: [
      [-1, 0.52],
      [-0.9, 0.7],
      [-0.6, 0.7],
      [0.14, 0.65],
      [0.34, 0.63],
      [0.88, 0.5],
      [1, 0.38],
    ],
    cabin: [-0.78, -0.3, -0.04, 0.34],
    roof: 1,
    tuck: 0.7,
    nose: 0.84,
  },
  sports: {
    deck: [
      [-1, 0.56],
      [-0.92, 0.76],
      [-0.5, 0.78],
      [0.1, 0.68],
      [0.4, 0.62],
      [0.86, 0.46],
      [1, 0.32],
    ],
    cabin: [-0.7, -0.22, 0.04, 0.44],
    roof: 1,
    tuck: 0.66,
    nose: 0.8,
  },
  muscle: {
    deck: [
      [-1, 0.52],
      [-0.94, 0.7],
      [-0.5, 0.7],
      [0.1, 0.67],
      [0.3, 0.68],
      [0.92, 0.6],
      [1, 0.46],
    ],
    cabin: [-0.76, -0.36, -0.1, 0.2],
    roof: 1,
    tuck: 0.72,
    nose: 0.9,
  },
  offroad: {
    deck: [
      [-1, 0.56],
      [-0.94, 0.6],
      [0.3, 0.6],
      [0.5, 0.6],
      [0.94, 0.56],
      [1, 0.46],
    ],
    cabin: [-0.96, -0.9, 0.16, 0.4],
    roof: 1,
    tuck: 0.84,
    nose: 0.92,
  },
  pickup: {
    deck: [
      [-1, 0.56],
      [-0.96, 0.58],
      [0.3, 0.58],
      [0.5, 0.6],
      [0.94, 0.56],
      [1, 0.46],
    ],
    cabin: [-0.14, -0.08, 0.28, 0.5],
    roof: 1,
    tuck: 0.82,
    nose: 0.92,
    bed: true,
  },
  van: {
    deck: [
      [-1, 0.46],
      [-0.97, 0.5],
      [0.5, 0.5],
      [0.7, 0.5],
      [0.94, 0.44],
      [1, 0.34],
    ],
    cabin: [-0.97, -0.94, 0.5, 0.84],
    roof: 1,
    tuck: 0.88,
    nose: 0.88,
  },
};

const DARK: V = [0.016, 0.016, 0.018];
const PLASTIC: V = [0.03, 0.031, 0.034];
const CHROME: V = [0.55, 0.56, 0.58];

/** A list read between its entries. */
function read(list: readonly (readonly [number, number])[], t: number): number {
  for (let i = 1; i < list.length; i += 1) {
    const [a, b] = [list[i - 1] as readonly [number, number], list[i] as readonly [number, number]];
    if (t <= b[0] || i === list.length - 1) {
      const k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
      const smooth = k * k * (3 - 2 * k);
      return a[1] + (b[1] - a[1]) * (k * 0.5 + smooth * 0.5);
    }
  }
  return list[0]?.[1] ?? 0;
}

/** Faces with soft or hard edges, by how far apart two that meet are turned. */
class Skin {
  readonly positions: number[] = [];
  readonly colors: number[] = [];
  readonly rough: number[] = [];
  readonly emissive: number[] = [];
  readonly corners: number[] = [];

  face(corners: readonly V[], color: V, rough: number, light = 0): void {
    for (let i = 1; i < corners.length - 1; i += 1)
      for (const at of [corners[0], corners[i], corners[i + 1]] as V[]) {
        this.positions.push(...at);
        this.colors.push(...color);
        this.rough.push(rough);
        this.emissive.push(light);
      }
  }

  /** A face and the same on the other side of the car. */
  both(corners: readonly V[], color: V, rough: number, light = 0): void {
    this.face(corners, color, rough, light);
    this.face(
      [...corners].reverse().map(([x, y, z]): V => [-x, y, z]),
      color,
      rough,
      light,
    );
  }

  box(middle: V, half: V, color: V, rough: number, light = 0): void {
    const [x, y, z] = middle;
    const [a, b, c] = half;
    const p = (i: number, j: number, k: number): V => [x + i * a, y + j * b, z + k * c];
    this.face([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], color, rough, light);
    this.face([p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], color, rough, light);
    this.face([p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], color, rough, light);
    this.face([p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], color, rough, light);
    this.face([p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], color, rough, light);
    this.face([p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], color, rough, light);
  }

  build(): MeshData {
    const count = this.positions.length / 3;
    const positions = new Float32Array(this.positions);
    const faces = new Float32Array(positions.length);
    const around = new Map<string, number[]>();
    for (let i = 0; i < count; i += 3) {
      const at = (k: number, c: number): number => positions[(i + k) * 3 + c] as number;
      const [ux, uy, uz] = [at(1, 0) - at(0, 0), at(1, 1) - at(0, 1), at(1, 2) - at(0, 2)];
      const [vx, vy, vz] = [at(2, 0) - at(0, 0), at(2, 1) - at(0, 1), at(2, 2) - at(0, 2)];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let k = 0; k < 3; k += 1) {
        faces.set(n, (i + k) * 3);
        const key = [0, 1, 2].map((c) => Math.round(at(k, c) * 2000)).join();
        const all = around.get(key);
        if (all === undefined) around.set(key, [i + k]);
        else all.push(i + k);
      }
    }
    const normals = new Float32Array(positions.length);
    for (const all of around.values())
      for (const i of all) {
        const own = [faces[i * 3], faces[i * 3 + 1], faces[i * 3 + 2]] as [number, number, number];
        const size = Math.hypot(...own) || 1;
        const sum = [0, 0, 0] as [number, number, number];
        for (const j of all) {
          const other = [faces[j * 3], faces[j * 3 + 1], faces[j * 3 + 2]] as [
            number,
            number,
            number,
          ];
          const length = Math.hypot(...other) || 1;
          const along =
            (own[0] * other[0] + own[1] * other[1] + own[2] * other[2]) / (size * length);
          if (along < 0.72) continue;
          for (let c = 0; c < 3; c += 1) sum[c] = (sum[c] as number) + (other[c] as number);
        }
        const length = Math.hypot(...sum) || 1;
        normals.set([sum[0] / length, sum[1] / length, sum[2] / length], i * 3);
      }
    return {
      positions,
      normals,
      colors: new Float32Array(this.colors),
      emissive: new Float32Array(this.emissive),
      roughness: new Float32Array(this.rough),
      indices: Uint32Array.from({ length: count }, (_, i) => i),
    };
  }
}

export function carMeshes(look: CarLook): CarMeshes {
  const { kind } = look;
  const { length, width, height, wheel, clear, front, back } = CARS[kind];
  const shape = SHAPES[kind];
  const paint = linearColor(look.color) as V;
  const second = linearColor(look.accent) as V;
  const glassColor = linearColor(look.glass) as V;
  const [L, W] = [length / 2, width / 2];
  const body = new Skin();
  const glass = new Skin();
  const lights = new Skin();
  const arch = wheel * 1.17;
  const wheels = [front * L, -back * L];

  /* Closer together over a wheel and at both ends, where the line of the car bends most. */
  const cuts = new Set<number>([-1, -0.985, -0.95, 0.95, 0.985, 1]);
  for (let t = -0.9; t <= 0.9001; t += 0.1) cuts.add(Math.round(t * 1000) / 1000);
  for (const z of wheels)
    for (let k = -6; k <= 6; k += 1)
      cuts.add(Math.max(-0.99, Math.min(0.99, (z + arch * Math.sin((k / 6) * (Math.PI / 2))) / L)));
  if (shape.bed === true) cuts.add(shape.cabin[0] - 0.02);
  const stations = [...cuts]
    .sort((a, b) => a - b)
    .filter((t, i, all) => i === 0 || t - (all[i - 1] as number) > 0.004);

  const plan = (t: number): number => {
    const end = Math.max(0, (Math.abs(t) - 0.55) / 0.45);
    const tip = Math.max(0, (Math.abs(t) - 0.93) / 0.07);
    return 1 - end * end * (1 - (t > 0 ? shape.nose : 0.93)) - tip * tip * 0.06;
  };
  const deck = (t: number): number => read(shape.deck, t) * height;
  const slice = (t: number): V[] => {
    const z = t * L;
    const w = W * plan(t);
    const top = deck(t);
    const lift = clear + Math.max(0, Math.abs(t) - 0.86) * 0.9 * height * 0.35;
    let over = 0;
    for (const at of wheels) {
      const d = Math.abs(z - at);
      if (d < arch) over = Math.max(over, wheel + Math.sqrt(arch * arch - d * d));
    }
    const up = (y: number): number => Math.min(top - 0.07, Math.max(y, over));
    const flare = over > 0 ? 0.018 : 0;
    const waist = lift + (top - lift) * 0.56;
    return [
      [0, lift, z],
      [w * 0.9, up(lift), z],
      [w * 0.965 + flare, up(lift + 0.075), z],
      [w + flare, up(lift + 0.2), z],
      [w * 1.004 + flare * 0.6, Math.max(up(waist), waist), z],
      [w * 0.975, top - 0.052, z],
      [w * 0.91, top - 0.008, z],
      [w * 0.45, top + 0.012, z],
      [0, top + 0.018, z],
    ];
  };
  const colors: readonly (readonly [V, number])[] = [
    [DARK, 0.9],
    [PLASTIC, 0.75],
    [PLASTIC, 0.7],
    [paint, 0.3],
    [paint, 0.28],
    [paint, 0.28],
    [paint, 0.28],
    [look.stripes ? second : paint, 0.28],
  ];
  const rows = stations.map(slice);
  for (let i = 0; i < rows.length - 1; i += 1) {
    const [a, b] = [rows[i] as V[], rows[i + 1] as V[]];
    const t = ((stations[i] as number) + (stations[i + 1] as number)) / 2;
    const inBed = shape.bed === true && t < shape.cabin[0] - 0.02 && t > -0.95;
    for (let k = 0; k < a.length - 1; k += 1) {
      if (inBed && k >= 6) continue;
      const [tone, rough] = colors[k] as readonly [V, number];
      body.both([a[k], a[k + 1], b[k + 1], b[k]] as V[], tone, rough);
    }
    if (inBed) {
      const floor = deck(t) * 0.62;
      const [p, q] = [a[6] as V, b[6] as V];
      const side: V[] = [p, [p[0], floor, p[2]], [q[0], floor, q[2]], q];
      body.both(side, PLASTIC, 0.85);
      /* And its other face, which is what is seen past a wheel, up into the arch. */
      body.both([...side].reverse(), DARK, 1);
      body.both(
        [
          [p[0], floor, p[2]],
          [0, floor, p[2]],
          [0, floor, q[2]],
          [q[0], floor, q[2]],
        ],
        PLASTIC,
        0.85,
      );
    }
  }
  if (shape.bed === true) {
    for (const [t, sign] of [
      [-0.95, 1],
      [shape.cabin[0] - 0.02, -1],
    ] as const) {
      const [z, floor] = [t * L, deck(t) * 0.62];
      /* Up to the line of the deck as that goes over it, which is higher in the middle than at the sides. */
      const [edge, crown, ridge] = slice(t).slice(6) as [V, V, V];
      const line = [ridge, crown, edge].map(([x, y]): V => [x, y, z]);
      for (let k = 0; k < 2; k += 1) {
        const [p, q] = [line[k] as V, line[k + 1] as V];
        const wall: V[] = [[p[0], floor, z], [q[0], floor, z], q, p];
        body.both(sign > 0 ? wall : wall.reverse(), PLASTIC, 0.85);
      }
    }
  }
  /* Both ends are closed across, from the floor up. */
  for (const [row, sign] of [
    [rows[0] as V[], -1],
    [rows.at(-1) as V[], 1],
  ] as const)
    for (let k = 0; k < row.length - 1; k += 1) {
      const [p, q] = [row[k] as V, row[k + 1] as V];
      const quad: V[] = [[0, p[1], p[2]], p, q, [0, q[1], q[2]]];
      body.both(sign > 0 ? quad : quad.reverse(), k < 3 ? PLASTIC : paint, k < 3 ? 0.7 : 0.3);
    }

  // ---------------------------------------------------------------- the cabin
  const [tail, rear, fore, foot] = shape.cabin;
  const roof = height * shape.roof;
  const cabin = (
    t: number,
  ): { readonly y: number; readonly w: number; readonly base: number; readonly over: number } => {
    const base = deck(t);
    const rise =
      t < rear
        ? Math.max(0, (t - tail) / Math.max(1e-3, rear - tail))
        : t > fore
          ? Math.max(0, (foot - t) / (foot - fore))
          : 1;
    const bow = t > rear && t < fore ? Math.sin(((t - rear) / (fore - rear)) * Math.PI) * 0.018 : 0;
    const full = roof - 0.02 + bow;
    const soft = rise >= 1 ? 1 : Math.sin(rise * (Math.PI / 2)) * 0.45 + rise * 0.55;
    const y = base + (full - base) * soft;
    const share = (y - base) / Math.max(0.05, full - base);
    return { y, base, over: share, w: W * plan(t) * (0.9 - (0.9 - shape.tuck) * share) };
  };
  const steps = new Set<number>([tail, rear, fore, foot]);
  for (let k = 1; k < 6; k += 1)
    steps.add(tail + ((rear - tail) * k) / 6).add(fore + ((foot - fore) * k) / 6);
  for (let k = 1; k < 8; k += 1) steps.add(rear + ((fore - rear) * k) / 8);
  const along = [...steps].sort((a, b) => a - b);
  const cut = (t: number): V[] => {
    const { y, w, base, over } = cabin(t);
    const z = t * L;
    const wide = W * plan(t) * 0.9;
    const edge = Math.min(0.055, (y - base) * 0.5);
    return [
      [wide, base - 0.012, z],
      [wide + (w - wide) * (over > 0 ? 0.86 : 0), Math.max(base - 0.012, y - edge), z],
      [w * 0.95, Math.max(base - 0.01, y - edge * 0.28), z],
      [w * 0.86, Math.max(base - 0.005, y), z],
      [w * 0.4, Math.max(base, y + 0.012), z],
      [0, Math.max(base, y + 0.016), z],
    ];
  };
  const panel = kind === 'van';
  const middle =
    (rear + fore) / 2 + (kind === 'coupe' || kind === 'sports' || kind === 'muscle' ? -0.12 : 0);
  for (let i = 0; i < along.length - 1; i += 1) {
    const [t0, t1] = [along[i] as number, along[i + 1] as number];
    const [a, b] = [cut(t0), cut(t1)];
    const t = (t0 + t1) / 2;
    const top = t > rear && t < fore;
    for (let k = 0; k < a.length - 1; k += 1) {
      const quad = [a[k], a[k + 1], b[k + 1], b[k]] as V[];
      /* A pillar each side of the roof all the way from end to end, and glass between. */
      if (k === 1 || k === 2) body.both(quad, paint, 0.28);
      else if (k === 0) {
        if (panel && t < fore - 0.12) body.both(quad, paint, 0.3);
        else glass.both(quad, glassColor, 0.06);
      } else if (top || (panel && t < rear))
        body.both(quad, k === 4 && look.stripes ? second : paint, 0.28);
      else glass.both(quad, glassColor, 0.06);
    }
  }
  /* The pillar between the doors, stood a little proud of the glass. */
  if (!panel)
    for (const at of kind === 'saloon' || kind === 'offroad' || kind === 'hatch'
      ? [middle, rear + 0.02]
      : [middle]) {
      const [p, q] = [cut(at - 0.018), cut(at + 0.018)];
      const push = ([x, y, z]: V): V => [x + 0.006, y, z];
      body.both(
        [p[0], p[1], q[1], q[0]].map((one) => push(one as V)),
        DARK,
        0.4,
      );
    }

  // ---------------------------------------------------------------- what is on it
  const noseW = W * plan(0.97);
  const [noseY, tailY] = [deck(0.97), deck(-0.97)];
  const lamp: V = [1, 0.95, 0.84];
  const red: V = [0.9, 0.004, 0.003];
  const tall = kind === 'offroad' || kind === 'pickup' || kind === 'van';
  const lampY = noseY - (tall ? 0.13 : 0.085);
  for (const side of [1, -1]) {
    body.box(
      [side * noseW * 0.74, lampY, L * 0.982],
      [noseW * 0.2, tall ? 0.075 : 0.048, 0.035],
      DARK,
      0.2,
    );
    lights.box(
      [side * noseW * 0.76, lampY, L * 0.99],
      [noseW * 0.15, tall ? 0.052 : 0.028, 0.034],
      lamp,
      0.2,
      1.8,
    );
    lights.box(
      [side * noseW * 0.72, tailY - 0.12, -L * 0.992],
      [noseW * 0.2, tall ? 0.1 : 0.038, 0.02],
      red,
      0.3,
      1.3,
    );
    const { base } = cabin(foot - 0.06);
    body.box(
      [side * (W * 0.99), base + 0.06, (foot - 0.09) * L],
      [0.085, 0.052, 0.045],
      paint,
      0.3,
    );
    body.box([side * noseW * 0.5, clear + 0.09, -L * 0.985], [0.045, 0.026, 0.05], CHROME, 0.25);
  }
  body.box(
    [0, clear + (noseY - clear) * 0.36, L * 0.987],
    [noseW * 0.6, (noseY - clear) * 0.16, 0.022],
    DARK,
    0.6,
  );
  body.box([0, clear + 0.04, L * 0.955], [noseW * 0.95, 0.018, 0.09], DARK, 0.7);
  body.box([0, tailY - 0.27, -L * 0.99], [0.26, 0.055, 0.012], [0.7, 0.7, 0.66], 0.5);
  if (look.spoiler) {
    const y = tall ? roof + 0.02 : tailY + (kind === 'sports' || kind === 'coupe' ? 0.2 : 0.11);
    const z = tall || kind === 'hatch' ? (rear - 0.05) * L : -L * 0.92;
    const high = kind === 'hatch' ? roof - 0.01 : y;
    body.box([0, high, z], [W * (tall ? 0.7 : 0.8), 0.014, 0.13], second, 0.35);
    if (!tall && kind !== 'hatch')
      for (const side of [1, -1])
        body.box(
          [side * W * 0.55, (high + tailY) / 2, z + 0.02],
          [0.014, (high - tailY) / 2, 0.07],
          second,
          0.4,
        );
  }
  /* The dark of the wells, seen past the wheels. */
  for (const z of wheels) {
    const bedded = shape.bed === true && z / L < shape.cabin[0];
    const floor = deck(z / L) * 0.62;
    const top = bedded
      ? floor - 0.01
      : Math.min(wheel * 2, deck(z / L) - 0.06, deck((z + arch) / L) - 0.06);
    /* In a bed a wheel stands up through the floor, under a cover on each side. */
    if (bedded)
      for (const side of [1, -1]) {
        const high = wheel + arch + 0.02 - floor;
        body.box(
          [side * W * 0.73, floor + high / 2, z],
          [W * 0.165, high / 2, arch * 1.02],
          PLASTIC,
          0.85,
        );
      }
    body.box([0, (top + clear) / 2, z], [W * 0.62, (top - clear) / 2, arch * 0.9], DARK, 1);
  }
  return { body: body.build(), glass: glass.build(), lights: lights.build() };
}

/** One wheel a metre across its radius, its axle along x: the rubber is tinted, and the rim is much lighter than any tyre. */
export function wheelMesh(): MeshData {
  const skin = new Skin();
  const sides = 28;
  const at = (i: number, r: number, x: number): V => [
    x,
    Math.sin((i / sides) * Math.PI * 2) * r,
    Math.cos((i / sides) * Math.PI * 2) * r,
  ];
  const rim: V = [7, 7.1, 7.5];
  const half = 0.34;
  for (let i = 0; i < sides; i += 1) {
    skin.face(
      [
        at(i, 1, half * 0.8),
        at(i + 1, 1, half * 0.8),
        at(i + 1, 1, -half * 0.8),
        at(i, 1, -half * 0.8),
      ],
      [1, 1, 1],
      0.95,
    );
    for (const s of [1, -1]) {
      const ring = (
        r0: number,
        x0: number,
        r1: number,
        x1: number,
        color: V,
        rough: number,
      ): void => {
        const quad = [
          at(i, r0, s * x0),
          at(i + 1, r0, s * x0),
          at(i + 1, r1, s * x1),
          at(i, r1, s * x1),
        ];
        skin.face(s > 0 ? quad.reverse() : quad, color, rough);
      };
      ring(1, half * 0.8, 0.94, half, [0.9, 0.9, 0.9], 0.95);
      ring(0.94, half, 0.72, half, [0.8, 0.8, 0.8], 0.9);
      ring(0.72, half, 0.68, half * 0.86, rim, 0.3);
      ring(0.68, half * 0.86, 0.62, half * 0.4, [2.4, 2.4, 2.6], 0.4);
      ring(0.62, half * 0.4, 0, half * 0.36, [0.5, 0.5, 0.5], 0.7);
    }
  }
  /* What the spokes meet in. */
  for (const s of [1, -1])
    for (let i = 0; i < 12; i += 1) {
      const on = (n: number, r: number, x: number): V => [
        s * x,
        Math.sin((n / 12) * Math.PI * 2) * r,
        Math.cos((n / 12) * Math.PI * 2) * r,
      ];
      const hub = (r0: number, x0: number, r1: number, x1: number, color: V): void => {
        const quad = [on(i, r0, x0), on(i + 1, r0, x0), on(i + 1, r1, x1), on(i, r1, x1)];
        skin.face(s > 0 ? quad.reverse() : quad, color, 0.35);
      };
      hub(0.155, half * 0.38, 0.15, half * 0.76, rim);
      hub(0.15, half * 0.76, 0.07, half * 0.84, rim);
      hub(0.07, half * 0.84, 0, half * 0.84, [3, 3, 3.2]);
    }
  for (const s of [1, -1])
    for (let k = 0; k < 5; k += 1) {
      const turn = (k / 5) * Math.PI * 2;
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      const p = (r: number, aside: number, x: number): V => [
        s * x,
        r * cos - aside * sin,
        r * sin + aside * cos,
      ];
      const quad = [
        p(0.08, -0.1, half * 0.72),
        p(0.69, -0.055, half * 0.86),
        p(0.69, 0.055, half * 0.86),
        p(0.08, 0.1, half * 0.72),
      ];
      skin.face(s > 0 ? quad : quad.reverse(), rim, 0.3);
      for (const side of [-1, 1]) {
        const edge = [
          p(0.08, side * 0.1, half * 0.72),
          p(0.69, side * 0.055, half * 0.86),
          p(0.69, side * 0.05, half * 0.5),
          p(0.08, side * 0.09, half * 0.4),
        ];
        skin.face(side * s > 0 ? edge : edge.reverse(), [3, 3, 3.2], 0.4);
      }
    }
  return skin.build();
}
