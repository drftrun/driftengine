/**
 * Clouds put by hand, as the map the shaders read: a storm over a ridge, a landmark in a sky.
 *
 * Each grows as a thunderhead does: a core off its middle, lesser towers of unequal size crowding about it, a
 * low skirt, and, where it has one, a head of ice spread downwind from the top. Seen from above, a texel holds
 * how much tower there is, how high its top is, how much head, and the head's top. The shapes come from a hash
 * of each one's place in the list, so a list is the same sky every time.
 */
import { levelsOf } from './cloudNoise.ts';

/** One cloud, where and how large. Metres throughout. */
export interface CloudMass {
  readonly x: number;
  readonly z: number;
  /** How wide its towers stand, about their middle. */
  readonly radius: number;
  /** Where its flat foot is, and its highest top. */
  readonly base: number;
  readonly top: number;
  /** How far its head spreads downwind, as a thunderhead's does. Omitted or 0, it has none. */
  readonly spread?: number;
}

export const MASS_SIZE = 512;

export interface MassMap {
  readonly levels: readonly Uint8Array<ArrayBuffer>[];
  /** The corner, and the span each way. */
  readonly x: number;
  readonly z: number;
  readonly spanX: number;
  readonly spanZ: number;
  readonly base: number;
  readonly top: number;
}

const random = (index: number, n: number): number => {
  const s = Math.sin(index * 127.1 + n * 311.7 + 17.3) * 43758.5453;
  return s - Math.floor(s);
};
const eased = (t: number): number => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/** `x`, `z`, its radius and its top, four numbers a tower. */
function towersOf(mass: CloudMass, index: number, lean: readonly [number, number]): number[] {
  const { x, z, radius: r, base } = mass;
  const tall = mass.top - base;
  const at = (n: number): number => random(index, n);
  const out = [
    x + (at(0) - 0.5) * r * 0.3,
    z + (at(1) - 0.5) * r * 0.3,
    r * (0.66 + 0.14 * at(2)),
    mass.top,
  ];
  const add = (turn: number, far: number, wide: number, high: number): void => {
    out.push(
      x + Math.cos(turn) * far * r,
      z + Math.sin(turn) * far * r,
      wide * r,
      base + high * tall,
    );
  };
  /* New growth comes up on the side the wind comes from, and only some of it elsewhere. */
  const upwind = Math.atan2(-lean[1], -lean[0]);
  const lesser = 4 + Math.floor(at(3) * 4);
  for (let k = 0; k < lesser; k++) {
    const turn = at(10 + k) < 0.67 ? upwind + (at(20 + k) - 0.5) * 4.2 : at(20 + k) * Math.PI * 2;
    add(turn, 0.45 + 0.4 * at(30 + k), 0.32 + 0.24 * at(40 + k), 0.45 + 0.4 * at(50 + k));
  }
  const skirt = 3 + Math.floor(at(4) * 4);
  for (let k = 0; k < skirt; k++) {
    add(
      at(60 + k) * Math.PI * 2,
      1 + 0.6 * at(70 + k),
      0.16 + 0.14 * at(80 + k),
      0.1 + 0.2 * at(90 + k),
    );
  }
  return out;
}

/** Work the map out: some milliseconds for each, when the list changes and not as the sky moves. Null for none. */
export function massMap(
  masses: readonly CloudMass[],
  lean: readonly [number, number],
): MassMap | null {
  if (masses.length === 0) return null;
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  let [base, top] = [Infinity, -Infinity];
  for (const mass of masses) {
    const reach = Math.max(mass.radius * 2, (mass.spread ?? 0) * 2.2);
    x0 = Math.min(x0, mass.x - reach);
    x1 = Math.max(x1, mass.x + reach);
    z0 = Math.min(z0, mass.z - reach);
    z1 = Math.max(z1, mass.z + reach);
    base = Math.min(base, mass.base);
    top = Math.max(top, mass.top);
  }
  const n = MASS_SIZE;
  const [spanX, spanZ] = [x1 - x0, z1 - z0];
  const out = new Uint8Array(n * n * 4);
  const put = (at: number, value: number): void => {
    const byte = Math.round(Math.min(Math.max(value, 0), 1) * 255);
    if (byte > (out[at] as number)) out[at] = byte;
  };
  /* Each texel within `reach` of a place, with how far off it is each way. */
  const about = (
    x: number,
    z: number,
    reach: number,
    visit: (at: number, dx: number, dz: number) => void,
  ): void => {
    const column = (value: number): number =>
      Math.min(Math.max(Math.floor(((value - x0) / spanX) * n), 0), n);
    const row = (value: number): number =>
      Math.min(Math.max(Math.floor(((value - z0) / spanZ) * n), 0), n);
    const [first, last] = [column(x - reach), Math.min(column(x + reach) + 1, n)];
    for (let j = row(z - reach); j < Math.min(row(z + reach) + 1, n); j++) {
      const dz = z0 + ((j + 0.5) / n) * spanZ - z;
      for (let i = first; i < last; i++) {
        visit((j * n + i) * 4, x0 + ((i + 0.5) / n) * spanX - x, dz);
      }
    }
  };
  for (const [index, mass] of masses.entries()) {
    const towers = towersOf(mass, index, lean);
    for (let k = 0; k < towers.length; k += 4) {
      const wide = towers[k + 2] as number;
      const tall = (towers[k + 3] as number) - base;
      about(towers[k] as number, towers[k + 1] as number, wide, (at, dx, dz) => {
        const far = Math.sqrt(dx * dx + dz * dz) / wide;
        if (far >= 1) return;
        /* Its full height over most of it, its shoulders falling only at the rim. */
        put(at, eased((1 - far) / 0.8));
        put(at + 1, (tall * (1 - 0.45 * far * far * far)) / (top - base));
      });
    }
    const spread = mass.spread ?? 0;
    if (spread <= 0) continue;
    const [longer, turn, finer] = [5, 6, 7].map((k) => random(index, k)) as [
      number,
      number,
      number,
    ];
    about(mass.x, mass.z, spread * 2.2, (at, dx, dz) => {
      const along = dx * lean[0] + dz * lean[1];
      const across = dz * lean[0] - dx * lean[1];
      const long = spread * (along > 0 ? 1.7 + 0.4 * longer : 0.55);
      const wide = spread * (0.55 + (0.35 * Math.max(along, 0)) / (spread * 2));
      /* Streaks along the wind, which fray its edge. */
      const streak =
        Math.sin(across / (spread * 0.09) + turn * 6) * 0.06 +
        Math.sin(across / (spread * 0.037) + finer * 6) * 0.04;
      const far = Math.sqrt((along / long) ** 2 + (across / wide) ** 2) + streak;
      if (far >= 1) return;
      put(at + 2, (1 - far) ** 1.2);
      put(at + 3, (mass.top - base) / (top - base));
    });
  }
  return { levels: levelsOf(out, n, 1), x: x0, z: z0, spanX, spanZ, base, top };
}
