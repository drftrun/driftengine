/**
 * Coats and skirts in movement, watched: what of them is torn, how much of a leg is seen through them and how far they are from where they belong.
 *
 * Three releases in a row mended one of the three and one of them spoiled another, since each was looked at by itself: a skirt that is thrown behind
 * whoever sits down is torn nowhere and has no leg through it. So all three are held here, for both bodies and both garments, in what tore them most.
 */
import { Skeleton, createPose } from '@driftengine/animation';
import type { MeshData } from '@driftengine/drft';
import { SkinnedCloth } from '@driftengine/physics';
import { beforeAll, describe, expect, it } from 'vitest';
import { drapeOf } from './drape.ts';
import type { Drape } from './drape.ts';
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import { ORDINARY } from './look.ts';
import { MOTIONS, sampleMotion } from './motions.ts';
import type { MotionName } from './motions.ts';
import { CHANNELS, applyRow, createPlaced } from './posture.ts';
import { personBytes } from './real/bytes.ts';
import { realFigureOf } from './real/figure.ts';
import { readPerson } from './real/file.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

type V = readonly [number, number, number];
const at = (from: ArrayLike<number>, i: number): V => [
  from[i * 3] as number,
  from[i * 3 + 1] as number,
  from[i * 3 + 2] as number,
];
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const long = (a: V): number => Math.hypot(...a);
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** What each step of a movement is: whose it is, for how long, and how fast they go meanwhile. */
type Step = readonly [motion: MotionName, seconds: number, speed?: number];
interface Move {
  readonly steps: readonly Step[];
  /** The most of it that may be torn, of a leg that may be seen through it, and of the way it may be from where it belongs, on the whole. */
  readonly most: { readonly torn: number; readonly through: number; readonly strayed: number };
}
/** Each limit is half as much again as the worst of the four was when it was written, or next to nothing. What that was in 4.27.3 stands over it. */
const MOVES = {
  /* 57 torn, 35 through. */
  walk: {
    steps: [
      ['stand', 0.2],
      ['walk', 1.6, 1.4],
    ],
    most: { torn: 3, through: 0.5, strayed: 11 },
  },
  /*
   * 168 torn, 23 through, 22 strayed. 2 and a half through since a belt holds what is under it, where it was 2: seven millimetres each way of a thigh beside a belt, for a belt that no longer came apart
   * on everybody who stood with one foot ahead.
   */
  'sit and stand up': {
    steps: [
      ['stand', 0.2],
      ['sit', 0.9],
      ['stand', 0.9],
    ],
    most: { torn: 27, through: 3, strayed: 16 },
  },
  /* 131 torn, 32 through, 19 strayed. */
  kick: {
    steps: [
      ['guard', 0.3],
      ['roundKick', 0.7],
      ['guard', 0.5],
    ],
    most: { torn: 26, through: 13, strayed: 17 },
  },
  /* 134 torn, 32 through, 28 strayed. */
  'lie down': {
    steps: [
      ['crouch', 0.5],
      ['lie', 1.3],
    ],
    most: { torn: 21, through: 2, strayed: 18 },
  },
} as const satisfies Record<string, Move>;

/** Every joint of theirs and where they stand, sixty times a second: from one movement into the next in as long as a game takes. */
function moved(
  { rig }: Figure,
  steps: readonly Step[],
): { joints: Float32Array; model: Float32Array }[] {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const placed = createPlaced(createPose(JOINTS.length));
  const [now, from, row] = [0, 1, 2].map(() => new Float32Array(CHANNELS)) as [
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const out: { joints: Float32Array; model: Float32Array }[] = [];
  let z = 0;
  steps.forEach(([name, seconds, speed = 0], s) => {
    const motion = MOTIONS[name];
    from.set(row);
    for (let f = 0; f < Math.round(seconds * 60); f += 1) {
      const t = f / 60;
      sampleMotion(
        motion,
        motion.loop ? t % motion.seconds : Math.min(t, motion.seconds * 0.999),
        now,
      );
      const share = s === 0 ? 1 : Math.min(1, (f + 1) / 9);
      row.forEach((_, k) => {
        row[k] = (from[k] as number) + ((now[k] as number) - (from[k] as number)) * share;
      });
      applyRow(rig, row, placed);
      skeleton.applyPose(placed.pose);
      z += speed / 60;
      out.push({
        joints: new Float32Array(skeleton.world),
        model: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]),
      });
    }
  });
  return out;
}

const LEGS = new Set(
  (['hips', 'leftUpperLeg', 'leftLowerLeg', 'rightUpperLeg', 'rightLowerLeg'] as const).map(
    indexOf,
  ),
);
/** A picture is so many squares of so many metres each way. */
const [ACROSS, SQUARE] = [120, 0.014];

/** Somebody as they are drawn, and what is wrong with what they wear. */
class Watched {
  private readonly drawn: Float32Array;
  private readonly bent: Float32Array;
  private readonly cloth: SkinnedCloth;
  /** Corners of what hangs, of the legs under it, and of all the rest of them, which hides either. */
  private readonly worn: number[] = [];
  private readonly legs: number[] = [];
  private readonly others: number[] = [];
  private readonly rest: number[];
  private readonly outer: boolean[] = [];
  private readonly mesh: MeshData;

  /** `isBent` is for a coat that goes along with the legs: then `drape` says only where its skirt is, and where it is held. */
  constructor(
    private readonly figure: Figure,
    private readonly drape: Drape,
    private readonly isBent = false,
  ) {
    const { mesh, zones, rig } = figure;
    this.mesh = mesh;
    this.cloth = new SkinnedCloth(drape.setup);
    this.drawn = mesh.positions.slice();
    this.bent = mesh.positions.slice();
    const [joints, holds] = [mesh.joints as Float32Array, mesh.weights as Float32Array];
    const carrier = (v: number): number => {
      const four = [0, 1, 2, 3].map((q) => holds[v * 4 + q] as number);
      return joints[v * 4 + four.indexOf(Math.max(...four))] as number;
    };
    const height = (v: number): number => mesh.positions[v * 3 + 1] as number;
    const hem = drape.setup.positions.reduce(
      (low, y, i) => (i % 3 === 1 ? Math.min(low, y) : low),
      Infinity,
    );
    const seam = drape.setup.positions[1] as number;
    const skirt = (v: number): number => (LEGS.has(carrier(v)) && height(v) < seam ? 1 : 0);
    const hangs = (zone: string, v: number): boolean =>
      isBent ? zone === drape.zone && skirt(v) > 0 : (drape.whole.weights[v] as number) > 0;
    const middle = indexOf('hips') * 16;
    for (const { zone, from, count } of zones)
      for (let i = from; i < from + count; i += 3) {
        const three = [0, 1, 2].map((k) => mesh.indices[i + k] as number);
        if (three.some((v) => hangs(zone, v))) {
          this.worn.push(...three);
          /* A garment that was modelled thick has an inside, which nobody sees tear. */
          const [x, z] = [12, 14].map((k) => -(rig.inverseBind[middle + k] as number)) as [
            number,
            number,
          ];
          const v = three[0] as number;
          const [px, , pz] = at(mesh.positions, v);
          const [nx, , nz] = at(mesh.normals as Float32Array, v);
          this.outer.push((px - x) * nx + (pz - z) * nz > 0);
        } else if (
          zone !== 'top' &&
          zone !== drape.zone &&
          three.every((v) => LEGS.has(carrier(v)) && height(v) > hem + 0.02 && height(v) < seam)
        )
          this.legs.push(...three);
        else if (three.some((v) => height(v) < seam + 0.4)) this.others.push(...three);
      }
    this.place(drape.whole.rest);
    this.rest = this.edges();
  }

  /** On to the next picture of a movement, and what is seen in it where that is asked for. */
  step({ joints, model }: { joints: Float32Array; model: Float32Array }): void {
    this.cloth.setPose(joints, model);
    this.cloth.advance(1 / 60);
  }

  see({ joints, model }: { joints: Float32Array; model: Float32Array }): void {
    this.bend(joints, model);
    const particles = new Float32Array(this.cloth.positions.length);
    this.cloth.interpolate(this.cloth.alpha, particles);
    this.place(particles);
  }

  /** How many of its triangles have a side more than 1.6 times as long as at rest, and 4 mm. */
  torn(): number {
    const now = this.edges();
    let count = 0;
    for (let t = 0; t < now.length / 3; t += 1)
      if (
        this.outer[t] === true &&
        [0, 1, 2].some(
          (k) => (now[t * 3 + k] as number) > (this.rest[t * 3 + k] as number) * 1.6 + 0.004,
        )
      )
        count += 1;
    return count;
  }

  /** How far it is from where it would be if it were bent with the legs, in centimetres, on the whole. */
  strayed(): number {
    let [sum, count] = [0, 0];
    this.drape.whole.weights.forEach((w, v) => {
      if (w < 1) return;
      sum += long(less(at(this.drawn, v), at(this.bent, v))) * 100;
      count += 1;
    });
    return sum / count;
  }

  /** How much of a leg is in front of the outside of what is worn over it, in square centimetres, seen from four sides. */
  through(): number {
    const [leg, coat, other, side] = [0, 1, 2, 3].map(() => new Float32Array(ACROSS * ACROSS)) as [
      Float32Array,
      Float32Array,
      Float32Array,
      Float32Array,
    ];
    let seen = 0;
    const middle = at(this.drawn, this.worn[0] as number);
    for (const turn of [0.2, 1.8, 3.3, 4.9]) {
      const ahead: V = [Math.sin(turn) * 0.95, 0.31, Math.cos(turn) * 0.95];
      const right: V = [Math.cos(turn), 0, -Math.sin(turn)];
      const up = cross(ahead, right);
      const view = this.seenFrom([right, up, ahead], middle);
      for (const one of [leg, coat, other]) one.fill(-9);
      this.fill(this.legs, view, leg);
      this.fill(this.worn, view, coat, side);
      this.fill(this.others, view, other);
      leg.forEach((near, p) => {
        const behind = coat[p] as number;
        const isSeen = near > behind + 0.002 && near > (other[p] as number);
        if (isSeen && behind > near - 0.06 && (side[p] as number) > 0) seen += 1;
      });
    }
    return (seen * SQUARE * SQUARE * 1e4) / 4;
  }

  /** Every point as it is seen from one side: across and up in squares, and how near. */
  private seenFrom([right, up, ahead]: readonly [V, V, V], middle: V): Float32Array {
    const { drawn } = this;
    const out = new Float32Array(drawn.length);
    for (let i = 0; i < drawn.length; i += 3) {
      const x = (drawn[i] as number) - middle[0];
      const y = (drawn[i + 1] as number) - middle[1];
      const z = (drawn[i + 2] as number) - middle[2];
      out[i] = ACROSS / 2 + (x * right[0] + y * right[1] + z * right[2]) / SQUARE;
      out[i + 1] = ACROSS / 2 + (x * up[0] + y * up[1] + z * up[2]) / SQUARE;
      out[i + 2] = x * ahead[0] + y * ahead[1] + z * ahead[2];
    }
    return out;
  }

  /** The nearest of some triangles in each square of a picture, and whether it is the outside of it that is seen. */
  private fill(
    corners: readonly number[],
    seen: Float32Array,
    near: Float32Array,
    side?: Float32Array,
  ): void {
    for (let i = 0; i < corners.length; i += 3) {
      const [a, b, c] = [
        at(seen, corners[i] as number),
        at(seen, corners[i + 1] as number),
        at(seen, corners[i + 2] as number),
      ];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-9) continue;
      const left = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5));
      const right = Math.min(ACROSS - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5));
      const low = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5));
      const high = Math.min(ACROSS - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
      for (let y = low; y <= high; y += 1)
        for (let x = left; x <= right; x += 1) {
          const [px, py] = [x + 0.5, y + 0.5];
          const u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
          const v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = a[2] * u + b[2] * v + c[2] * (1 - u - v);
          const p = y * ACROSS + x;
          if (z <= (near[p] as number)) continue;
          near[p] = z;
          if (side !== undefined) side[p] = area;
        }
    }
  }

  private edges(): number[] {
    return this.worn.map((v, i) => {
      const next = this.worn[i % 3 === 2 ? i - 2 : i + 1] as number;
      return long(less(at(this.drawn, v), at(this.drawn, next)));
    });
  }

  /** Where the skeleton bends everything to. */
  private bend(joints: Float32Array, model: Float32Array): void {
    const { rig } = this.figure;
    const palette = JOINTS.map((_, j) =>
      times(
        model,
        times(joints.subarray(j * 16, j * 16 + 16), rig.inverseBind.subarray(j * 16, j * 16 + 16)),
      ),
    );
    const [holds, weights] = [this.mesh.joints as Float32Array, this.mesh.weights as Float32Array];
    const { positions } = this.mesh;
    for (let v = 0; v < positions.length; v += 3) {
      const [px, py, pz] = [
        positions[v] as number,
        positions[v + 1] as number,
        positions[v + 2] as number,
      ];
      let [x, y, z] = [0, 0, 0];
      for (let k = 0; k < 4; k += 1) {
        const q = (v / 3) * 4 + k;
        const w = weights[q] as number;
        const m = palette[holds[q] as number];
        /* A real person's fingers and hair are none of a coat's. */
        if (w === 0 || m === undefined) continue;
        x +=
          w *
          ((m[0] as number) * px +
            (m[4] as number) * py +
            (m[8] as number) * pz +
            (m[12] as number));
        y +=
          w *
          ((m[1] as number) * px +
            (m[5] as number) * py +
            (m[9] as number) * pz +
            (m[13] as number));
        z +=
          w *
          ((m[2] as number) * px +
            (m[6] as number) * py +
            (m[10] as number) * pz +
            (m[14] as number));
      }
      this.bent[v] = x;
      this.bent[v + 1] = y;
      this.bent[v + 2] = z;
    }
  }

  /** And what hangs to where the cloth has it. */
  private place(particles: ArrayLike<number>): void {
    const { triangles, coordinates, offsets, weights } = this.drape.whole;
    this.drawn.set(this.bent);
    if (this.isBent) return;
    weights.forEach((w, v) => {
      if (w === 0) return;
      const [a, b, c] = [0, 1, 2].map((k) => at(particles, triangles[v * 3 + k] as number)) as [
        V,
        V,
        V,
      ];
      const [e, f] = [less(b, a), less(c, a)];
      const n = cross(e, f);
      const off = (offsets[v] as number) / (long(n) || 1);
      const [s, t] = [coordinates[v * 2] as number, coordinates[v * 2 + 1] as number];
      for (let k = 0; k < 3; k += 1) {
        const there =
          (a[k] as number) + (e[k] as number) * s + (f[k] as number) * t + (n[k] as number) * off;
        this.drawn[v * 3 + k] = (this.drawn[v * 3 + k] as number) * (1 - w) + there * w;
      }
    });
  }
}

function times(a: ArrayLike<number>, b: ArrayLike<number>): Float32Array {
  return Float32Array.from({ length: 16 }, (_, i) =>
    [0, 1, 2, 3].reduce(
      (sum, k) => sum + (a[k * 4 + (i % 4)] as number) * (b[i - (i % 4) + k] as number),
      0,
    ),
  );
}

const made = new Map<string, { figure: Figure; drape: Drape }>();
beforeAll(async () => {
  const file = readPerson(await personBytes());
  for (const garment of ['coat', 'skirt'] as const)
    for (const body of ['simple', 'real'] as const) {
      const look = {
        ...ORDINARY,
        body,
        figure: 0.4,
        hangs: 'raincoat',
        ...(garment === 'coat' ? { top: 'coat' as const } : { bottoms: 'skirt' as const }),
      };
      const figure = body === 'real' ? realFigureOf(file, look, 1) : figureOf(look);
      made.set(`${body} ${garment}`, { figure, drape: drapeOf(figure, look) as Drape });
    }
}, 60_000);

const NAMES = ['simple coat', 'simple skirt', 'real coat', 'real skirt'] as const;
describe.each(NAMES)('a %s in movement', (name) => {
  it.each(Object.keys(MOVES) as (keyof typeof MOVES)[])(
    'HOLDS TOGETHER, COVERS WHO WEARS IT AND STAYS ON THEM: %s',
    (move) => {
      const { figure, drape } = made.get(name) as { figure: Figure; drape: Drape };
      const watched = new Watched(figure, drape);
      const { steps, most } = MOVES[move];
      let [torn, through, strayed, count] = [0, 0, 0, 0];
      moved(figure, steps).forEach((frame, i) => {
        watched.step(frame);
        if (i % 4 !== 3) return;
        watched.see(frame);
        torn += watched.torn();
        through += watched.through();
        strayed += watched.strayed();
        count += 1;
      });
      expect(count).toBeGreaterThan(20);
      expect(torn / count, 'torn').toBeLessThan(most.torn);
      expect(through / count, 'seen through').toBeLessThan(most.through);
      expect(strayed / count, 'strayed').toBeLessThan(most.strayed);
    },
    20_000,
  );
});

/** Of a coat that goes along with the legs, how much of a leg may be seen through it, in square centimetres. What was in 4.29.0 stands over each. */
const ALONG = {
  /* 160 of a real person's. */
  guard: { seconds: 1.5, most: 3 },
  /* 123. */
  crouch: { seconds: 1, most: 8 },
  /* 25. */
  sit: { seconds: 1, most: 8 },
  /* 49. */
  run: { seconds: 1.4, most: 18 },
} as const;
describe('a coat that goes along with the legs', () => {
  it.each(['simple', 'real'] as const)(
    'HAS NO KNEE THROUGH IT, whatever a %s person does in it',
    async (body) => {
      const file = readPerson(await personBytes());
      const look = { ...ORDINARY, body, figure: 0.1, build: 0.7, top: 'coat' } as const;
      const figure = body === 'real' ? realFigureOf(file, look, 1) : figureOf(look);
      const hung = { ...look, hangs: 'wool' } as const;
      const drape = drapeOf(body === 'real' ? realFigureOf(file, hung, 1) : figureOf(hung), hung);
      const watched = new Watched(figure, drape as Drape, true);
      for (const [name, { seconds, most }] of Object.entries(ALONG)) {
        let [through, count] = [0, 0];
        moved(figure, [[name as MotionName, seconds]]).forEach((frame, i) => {
          if (i % 7 !== 6) return;
          watched.see(frame);
          through += watched.through();
          count += 1;
        });
        expect(through / count, name).toBeLessThan(most);
      }
    },
    40_000,
  );
});
