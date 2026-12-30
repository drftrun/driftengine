/**
 * What years do to a thing, worked into the colours of its own points: shade where it is narrow, dirt where nothing wipes it off and rain leaves it, and the edges everything knocks against worn down to what is under the paint.
 *
 * Two looks with rays from each point tell all three. Outward, over the half of space the surface sees, how much of it is near by: a corner, a groove, the foot of a wall. And **inward**, through the thing itself, how soon one is out
 * again: at once by an edge, late or never under a flat face. The second needs no word of which triangle is beside which, so it reads a boolean's scraps and a scan as well as a tidy mesh.
 *
 * What it gives up is anything finer than its points: `finer` splits what is coarser than that first, and what is wanted finer still is a pattern (`surfacePattern`) over it. What would make it wrong is a thing of single sheets, which
 * is out again everywhere: on those `wear` is for the edge of nothing, and is left at 0.
 *
 * Made at bake time: a few hundred thousand rays a second.
 */
import type { MeshData } from '@driftengine/drft';
import { buildTree, createRays } from './wide.ts';

/** How worn, how dirty and how shaded, and in which colours. */
export interface WeatherOptions {
  /** Each 0 to 1, 0 where absent. */
  readonly wear?: number;
  readonly dirt?: number;
  readonly shade?: number;
  /** How far it looks for what is near, in metres: a tenth of its size where absent. */
  readonly reach?: number;
  /** How far from an edge that is worn, in metres: a fifth of `reach` where absent. */
  readonly edge?: number;
  /** No side of a triangle longer than this first, in metres: as it is where absent. */
  readonly finer?: number;
  /** What is under the paint, and what dirt is: a lighter shade of its own, and a dark brown, where absent. */
  readonly under?: readonly [number, number, number];
  readonly dirtColour?: readonly [number, number, number];
  readonly seed?: number;
}

/** Every number a point carries, and how many to a point. */
const CARRIED = {
  positions: 3,
  normals: 3,
  colors: 3,
  emissive: 1,
  specular: 1,
  tangents: 4,
  uvs: 2,
  lightmapUvs: 2,
  emissiveColor: 3,
  roughness: 1,
  grain: 1,
  relief: 1,
  layers: 1,
} as const;
type Carried = keyof typeof CARRIED;
type Lists = Partial<Record<Carried, Float32Array>>;

/** The same surface with no side longer than `most`: each triangle in two, three or four, as many as it has long sides, and both sides of an edge alike. */
export function finerMesh(
  mesh: MeshData,
  most: number,
  /** Whether a side that is longer than that is to be split after all, told its two points: every one is where absent. */
  isWanted: (a: number, b: number, long: number) => boolean = () => true,
  /** Told of each new point, and the two it is between. */
  born: (
    m: number,
    a: number,
    b: number,
    at: readonly number[],
    facing: readonly number[],
  ) => void = () => {},
): MeshData {
  const lists = mesh as unknown as Lists;
  const names = (Object.keys(CARRIED) as Carried[]).filter(
    (name) => lists[name] instanceof Float32Array,
  );
  const points = new Map(names.map((name) => [name, Array.from(lists[name] as Float32Array)]));
  const p = points.get('positions') as number[];
  let count = p.length / 3;
  let indices = Array.from(mesh.indices);
  const far = (a: number, b: number): number =>
    Math.hypot(...[0, 1, 2].map((c) => (p[a * 3 + c] as number) - (p[b * 3 + c] as number)));
  /* Two points at one place are one place: whether a side is split is said once for both of the faces that meet there. */
  const places = new Map<string, number>();
  const placeOf: number[] = Array.from({ length: count }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round((p[v * 3 + c] as number) * 1e5)).join();
    const known = places.get(key);
    if (known === undefined) places.set(key, v);
    return known ?? v;
  });
  const sideOf = (a: number, b: number): string => {
    const [q, r] = [placeOf[a] as number, placeOf[b] as number];
    return q < r ? `${q},${r}` : `${r},${q}`;
  };
  for (let round = 0; round < 12; round += 1) {
    const wanted = new Set<string>();
    for (let t = 0; t < indices.length; t += 3)
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [indices[t + k] as number, indices[t + ((k + 1) % 3)] as number];
        const long = far(a, b);
        if (long > most && isWanted(a, b, long)) wanted.add(sideOf(a, b));
      }
    if (wanted.size === 0) break;
    const between = new Map<string, number>();
    const middles = new Map<string, number>();
    const middle = (a: number, b: number): number => {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      let m = between.get(key);
      if (m !== undefined) return m;
      between.set(key, (m = count++));
      const side = sideOf(a, b);
      placeOf[m] = middles.get(side) ?? m;
      middles.set(side, placeOf[m]);
      for (const [name, list] of points) {
        const each = CARRIED[name];
        const from = list.length;
        for (let c = 0; c < each; c += 1)
          list.push(((list[a * each + c] as number) + (list[b * each + c] as number)) / 2);
        if (name !== 'normals') continue;
        const l =
          Math.hypot(list[from] as number, list[from + 1] as number, list[from + 2] as number) || 1;
        for (let c = 0; c < 3; c += 1) list[from + c] = (list[from + c] as number) / l;
      }
      const [at, n] = [
        p.slice(m * 3, m * 3 + 3),
        (points.get('normals') as number[]).slice(m * 3, m * 3 + 3),
      ];
      born(m, a, b, at, n);
      return m;
    };
    const next: number[] = [];
    for (let t = 0; t < indices.length; t += 3) {
      const v = [indices[t], indices[t + 1], indices[t + 2]] as [number, number, number];
      const long = [0, 1, 2].map((k) =>
        wanted.has(sideOf(v[k] as number, v[(k + 1) % 3] as number)),
      );
      const many = long.filter(Boolean).length;
      if (many === 0) {
        next.push(...v);
        continue;
      }
      /* Turned so that the first side is one that is split, and with two of them the last is the one that is not. */
      const first =
        many === 1 ? long.indexOf(true) : many === 2 ? (long.indexOf(false) + 1) % 3 : 0;
      const [a, b, c] = [0, 1, 2].map((k) => v[(first + k) % 3]) as [number, number, number];
      const ab = middle(a, b);
      if (many === 1) {
        next.push(a, ab, c, ab, b, c);
        continue;
      }
      const bc = middle(b, c);
      if (many === 2) {
        next.push(ab, b, bc, a, ab, bc, a, bc, c);
        continue;
      }
      const ca = middle(c, a);
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    indices = next;
  }
  return {
    ...mesh,
    ...Object.fromEntries([...points].map(([name, list]) => [name, Float32Array.from(list)])),
    indices: Uint32Array.from(indices),
  } as MeshData;
}

const LOOKS = 48;
/** Ways over half of space, closer together about its middle, the same for every point: a grain that is told twice is a pattern and not a noise. */
const WAYS = Array.from({ length: LOOKS }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / LOOKS);
  return [Math.cos(i * 2.399963) * r, Math.sin(i * 2.399963) * r, Math.sqrt(1 - r * r)] as const;
});

function chance(a: number, b: number, c: number, seed: number): number {
  let h =
    Math.imul(a, 0x9e3779b1) ^
    Math.imul(b, 0x85ebca6b) ^
    Math.imul(c, 0xc2b2ae35) ^
    Math.imul(seed, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** Soft patches, 0 to 1. */
function patches(x: number, y: number, z: number, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const soft = (t: number): number => t * t * (3 - 2 * t);
  const [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)];
  let sum = 0;
  for (let n = 0; n < 8; n += 1) {
    const [a, b, c] = [n & 1, (n >> 1) & 1, n >> 2];
    sum += chance(i + a, j + b, k + c, seed) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return sum;
}
const between = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The mesh with what years did to it in its colours and its roughness. `around` is what else stands there, and shades it.
 *
 * With `finer`, a side is split where its two ends look different, and until they do not or it is that short: a flat face of clean paint stays a few points, and all of them are where paint ends.
 */
export function weathered(
  mesh: MeshData,
  options: WeatherOptions = {},
  around: readonly MeshData[] = [],
): MeshData {
  const {
    wear = 0,
    dirt = 0,
    shade = 0,
    finer,
    under,
    dirtColour = [0.05, 0.04, 0.03],
    seed = 1,
  } = options;
  const { positions, normals, indices } = mesh;
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ] as [number[], number[]];
  for (let i = 0; i < positions.length; i += 1) {
    low[i % 3] = Math.min(low[i % 3] as number, positions[i] as number);
    high[i % 3] = Math.max(high[i % 3] as number, positions[i] as number);
  }
  const size = Math.max(1e-6, ...high.map((x, c) => x - (low[c] as number)));
  const reach = options.reach ?? size / 10;
  /* Looked for three times as far: at the edge itself half of what is looked for is out at once, and at a third of the way a few are. */
  const edge = (options.edge ?? reach / 5) * 3;
  const own = createRays(buildTree(positions, indices));
  const others = around.length === 0 ? null : createRays(buildTree(...joined(around)));
  const hair = size * 1e-4;

  /** For each point: which way the middle of its own triangle is, how dirty, how worn and how dark it is. */
  const inward: number[] = Array.from({ length: positions.length }, () => 0);
  const looks: number[] = [];
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const v = indices[t + k] as number;
      for (let c = 0; c < 3; c += 1) {
        const corner = (n: number): number =>
          positions[(indices[t + n] as number) * 3 + c] as number;
        inward[v * 3 + c] =
          (inward[v * 3 + c] as number) + (corner(0) + corner(1) + corner(2)) / 3 - corner(k);
      }
    }
  const look = (v: number, [x, y, z]: readonly number[], [nx, ny, nz]: readonly number[]): void => {
    /* A point on an edge is on both of its faces at once; a hair along its own toward the middle of that, it is on one. In the middle of a face the ways to it cancel out, and what is left of them points anywhere. */
    const [ix, iy, iz] = [inward[v * 3], inward[v * 3 + 1], inward[v * 3 + 2]] as [
      number,
      number,
      number,
    ];
    const off = ix * (nx as number) + iy * (ny as number) + iz * (nz as number);
    const [mx, my, mz] = [
      ix - off * (nx as number),
      iy - off * (ny as number),
      iz - off * (nz as number),
    ];
    const long = Math.hypot(mx, my, mz);
    const nudge = long < size * 1e-5 ? 0 : (edge * 0.03) / long;
    looks.length = Math.max(looks.length, v * 3 + 3);
    [looks[v * 3], looks[v * 3 + 1], looks[v * 3 + 2]] = asked(
      (x as number) + mx * nudge,
      (y as number) + my * nudge,
      (z as number) + mz * nudge,
      nx as number,
      ny as number,
      nz as number,
    );
  };
  const asked = (
    px: number,
    py: number,
    pz: number,
    nx: number,
    ny: number,
    nz: number,
  ): [number, number, number] => {
    /* Two ways across the surface. */
    const isUpright = Math.abs(ny) < 0.9;
    const tl = (isUpright ? Math.hypot(nx, nz) : Math.hypot(ny, nz)) || 1;
    const [tx, ty, tz] = isUpright ? [nz / tl, 0, -nx / tl] : [0, nz / tl, -ny / tl];
    const [bx, by, bz] = [ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx];
    let near = 0;
    let out = 0;
    for (const [a, b, c] of WAYS) {
      const [dx, dy, dz] = [
        tx * a + bx * b + nx * c,
        ty * a + by * b + ny * c,
        tz * a + bz * b + nz * c,
      ];
      let met = reach;
      if (own.closest(px + nx * hair, py + ny * hair, pz + nz * hair, dx, dy, dz, met) >= 0)
        met = own.t;
      if (
        others !== null &&
        others.closest(px + nx * hair, py + ny * hair, pz + nz * hair, dx, dy, dz, met) >= 0
      )
        met = others.t;
      near += (1 - met / reach) / LOOKS;
      if (wear === 0) continue;
      const [ex, ey, ez] = [dx - 2 * nx * c, dy - 2 * ny * c, dz - 2 * nz * c];
      if (own.closest(px - nx * hair, py - ny * hair, pz - nz * hair, ex, ey, ez, edge) >= 0)
        out += (1 - own.t / edge) / LOOKS;
    }
    const rough =
      patches((px / reach) * 2.3, (py / reach) * 2.3, (pz / reach) * 2.3, seed) * 0.65 +
      patches((px / reach) * 9, (py / reach) * 9, (pz / reach) * 9, seed + 1) * 0.35;
    /* Rain leaves it on what looks up and under what hangs over; more of it low down, where it is splashed. */
    const foot = between(0.25, 0, (py - (low[1] as number)) / Math.max(size * 0.5, 1e-6)) * 0.35;
    const lies =
      dirt * between(0.32, 0.75, near * 1.5 + foot + (ny > 0.7 ? 0.08 : 0) + (rough - 0.5) * 0.7);
    /* The foot of a wall is an edge of the wall's, and nothing knocks against it. */
    const isFree = 1 - between(0.08, 0.3, near);
    const worn =
      wear *
      isFree *
      (1 - lies) *
      between(0.12, 0.3, out * (0.6 + wear * 0.8) + (rough - 0.5) * 0.2);
    return [lies, worn, shade * 0.75 * between(0, 0.55, near)];
  };
  for (let v = 0; v < positions.length / 3; v += 1)
    look(
      v,
      positions.subarray(v * 3, v * 3 + 3) as never,
      normals.subarray(v * 3, v * 3 + 3) as never,
    );

  /* What is longer than this is split whatever its ends say: between two that look alike there may be a corner that nobody looked into, or paint between two worn edges. */
  const coarse = Math.max(finer ?? 0, Math.min(reach * 0.8, wear > 0 ? edge * 0.7 : Infinity));
  const differs = (a: number, b: number): boolean =>
    [0, 1, 2].some(
      (k) => Math.abs((looks[a * 3 + k] as number) - (looks[b * 3 + k] as number)) > 0.07,
    );
  const made =
    finer === undefined
      ? mesh
      : finerMesh(
          mesh,
          finer,
          (a, b, long) => long > coarse || differs(a, b),
          (m, a, b, at, facing) => {
            for (let c = 0; c < 3; c += 1)
              inward[m * 3 + c] = (inward[a * 3 + c] as number) + (inward[b * 3 + c] as number);
            look(m, at, facing);
          },
        );
  const count = made.positions.length / 3;
  const colors = made.colors.slice();
  const roughness =
    (made as MeshData & { roughness?: Float32Array }).roughness?.slice() ??
    new Float32Array(count).fill(0.7);
  for (let v = 0; v < count; v += 1) {
    const [lies, worn, dark] = [looks[v * 3], looks[v * 3 + 1], looks[v * 3 + 2]] as [
      number,
      number,
      number,
    ];
    for (let c = 0; c < 3; c += 1) {
      const at = v * 3 + c;
      let is = colors[at] as number;
      const bare = under?.[c] ?? Math.min(1, is * 1.6 + 0.05);
      is += (bare - is) * worn;
      is += ((dirtColour[c] as number) - is) * lies * 0.85;
      colors[at] = is * (1 - dark);
    }
    roughness[v] = Math.max(0.05, Math.min(1, (roughness[v] as number) + lies * 0.2 - worn * 0.12));
  }
  return { ...made, colors, roughness } as MeshData;
}

function joined(meshes: readonly MeshData[]): [Float32Array, Uint32Array] {
  const positions = new Float32Array(meshes.reduce((sum, one) => sum + one.positions.length, 0));
  const indices = new Uint32Array(meshes.reduce((sum, one) => sum + one.indices.length, 0));
  let [p, i] = [0, 0];
  for (const one of meshes) {
    positions.set(one.positions, p);
    for (let k = 0; k < one.indices.length; k += 1)
      indices[i + k] = (one.indices[k] as number) + p / 3;
    p += one.positions.length;
    i += one.indices.length;
  }
  return [positions, indices];
}
