/**
 * What of a level is solid, made from what is drawn, and what each triangle of it is: which part, of what, and what it is for.
 *
 * A shot that meets something wants to know that it was wood; a foot, that it was sand and may stand there; a hand, that it may climb. One
 * mesh for all of it, since a body is not moved from wood to stone, and beside it which part every triangle came from. So the picture, what
 * is bumped into and what is heard are one level and cannot drift apart.
 *
 * What it costs is made once: `packSolids` puts it in the level's own file with the tree that searches it, and `solidsIn` has it back in
 * the time it takes to read. What it gives up is a mesh simpler than the drawn one; where that is wanted, name the simple parts and leave
 * the drawn ones out.
 */
import { MeshShapeBuild, madeMesh, meshShape } from '@driftengine/core';
import type { ConvexShape, MadeMesh } from '@driftengine/core';
import type { DrftAsset, DrftData, DrftInstanceGroup } from '@driftengine/drft';
import { dataNamed } from '@driftengine/drft';

/** Stood on, bumped into, climbed, or gone through. */
export type SolidRole = 'ground' | 'solid' | 'climb' | 'none';
const ROLES: readonly SolidRole[] = ['ground', 'solid', 'climb', 'none'];

/** What was met: which part of the level, made of what, and whether it is there to stand on, to climb or to stop a shot. */
export interface SolidPart {
  readonly name: string;
  /** What its surface is called in the file, for whoever chooses a sound by it. */
  readonly material: string;
  /** What it is made of, where the file says: see `DrftSubstanceEntry`. */
  readonly substance?: string;
  readonly role: SolidRole;
}

/** What parts are for, where the file does not say or a game knows better. */
export interface SolidsOptions {
  /** By a part's name or its material's, `*` for any letters: the last that fits has its say, over what the file says itself. */
  readonly roles?: Readonly<Record<string, SolidRole>>;
}

const NAME = 'driftengine solids';

/** Everything solid of a level in one mesh, which says for each triangle what it is a part of and what it is for. */
export class LevelSolids {
  private made: ConvexShape | null = null;
  private build: MeshShapeBuild | null = null;

  constructor(
    readonly positions: Float32Array,
    readonly indices: Uint32Array,
    readonly parts: readonly SolidPart[],
    /** Which part each triangle is of. */
    readonly partOf: Uint16Array,
    private readonly before?: MadeMesh,
  ) {}

  /** The body of it, for `PhysicsWorld.addBody`. Made at once where it was not kept in the file: see `step`. */
  get shape(): ConvexShape {
    this.made ??= meshShape(this.positions, this.indices, this.before);
    return this.made;
  }

  /** Make the body a little at a time, `ms` of the clock that is handed in, between two pictures. Answers whether it is there. */
  step(ms: number, now: () => number): boolean {
    if (this.made !== null) return true;
    this.build ??= new MeshShapeBuild(this.positions, this.indices, this.before);
    if (!this.build.step(ms, now)) return false;
    this.made = this.build.shape;
    this.build = null;
    return true;
  }

  /** What a ray met, from the `triangle` of its hit. */
  at(triangle: number | undefined): SolidPart | null {
    return triangle === undefined || triangle < 0
      ? null
      : (this.parts[this.partOf[triangle] ?? -1] ?? null);
  }

  /** Everything somebody could stand on over or under a place, from the highest down: a street, the floor over it and the roof. */
  floorsAt(
    x: number,
    z: number,
    out: { y: number; part: SolidPart; triangle: number }[] = [],
  ): { y: number; part: SolidPart; triangle: number }[] {
    out.length = 0;
    const { positions: p, indices } = this;
    const [low, high] = [this.shape.vertices[1] as number, this.shape.vertices[7] as number];
    this.shape.triangles?.tree?.ray(x, high + 1, z, 0, -1, 0, high - low + 2, (t, max) => {
      const part = this.at(t);
      if (part === null || part.role === 'climb') return max;
      const [a, b, c] = [0, 1, 2].map((k) => (indices[t * 3 + k] as number) * 3) as [
        number,
        number,
        number,
      ];
      const [ax, az, bx, bz, cx, cz] = [p[a], p[a + 2], p[b], p[b + 2], p[c], p[c + 2]] as [
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      const all = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      /* Seen from above it turns the other way round, and what looks down is a ceiling. */
      if (all >= -1e-12) return max;
      const v = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / all;
      const w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / all;
      if (v < 0 || w < 0 || v + w > 1) return max;
      const [ay, by, cy] = [p[a + 1], p[b + 1], p[c + 1]] as [number, number, number];
      out.push({ y: ay + (by - ay) * v + (cy - ay) * w, part, triangle: t });
      return max;
    });
    out.sort((one, other) => other.y - one.y);
    /* Two triangles meet along a line, and a place on it is on both. */
    for (let i = out.length - 1; i > 0; i--)
      if (Math.abs(out[i]!.y - out[i - 1]!.y) < 1e-4) out.splice(i, 1);
    return out;
  }
}

const fits = (pattern: string, name: string): boolean =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`, 'i').test(
    name,
  );

/** The solids of a level from what it draws. A part's role is what is asked for, or `role` among its object's own properties, or solid. */
export function levelSolids(
  asset: Pick<
    DrftAsset,
    'meshes' | 'materials' | 'nodes' | 'instances' | 'regions' | 'substances' | 'kit'
  >,
  { roles = {} }: SolidsOptions = {},
): LevelSolids {
  const copies = new Map<number, DrftInstanceGroup[]>();
  for (const group of [...asset.instances, ...asset.regions.flatMap(({ instances }) => instances)])
    copies.set(group.mesh, [...(copies.get(group.mesh) ?? []), group]);
  /* A region has the same ground several times over, finer and coarser: the finest is what somebody stands on. */
  const coarse = new Set(
    asset.regions.flatMap(({ levels }) => levels.slice(1).flatMap(({ meshes }) => meshes)),
  );
  const kit = new Set(asset.kit);
  const parts: SolidPart[] = [];
  const chosen: {
    readonly mesh: number;
    readonly part: number;
    readonly places: readonly Float32Array[];
  }[] = [];
  asset.meshes.forEach((mesh, i) => {
    if (kit.has(i) || coarse.has(i) || mesh.joints !== undefined || mesh.indices.length === 0)
      return;
    const node = asset.nodes.find((one) => one.mesh === i);
    const material = asset.materials[i]?.name ?? '';
    const name = node?.name === undefined || node.name === '' ? material : node.name;
    const said = Object.entries(roles)
      .filter(([pattern]) => fits(pattern, name) || fits(pattern, material))
      .at(-1)?.[1];
    const own = node?.props?.['role'];
    const role = said ?? (ROLES.includes(own as SolidRole) ? (own as SolidRole) : 'solid');
    if (role === 'none') return;
    const substance = asset.substances.find((one) => one.material === i)?.substance;
    parts.push({ name, material, role, ...(substance === undefined ? {} : { substance }) });
    chosen.push({
      mesh: i,
      part: parts.length - 1,
      places: (copies.get(i) ?? []).flatMap(({ transforms }) =>
        Array.from({ length: transforms.length / 16 }, (_, k) =>
          transforms.subarray(k * 16, k * 16 + 16),
        ),
      ),
    });
  });
  const [vertices, triangles] = chosen.reduce<[number, number]>(
    ([v, t], { mesh, places }) => {
      const { positions, indices } = asset.meshes[mesh]!;
      const times = Math.max(1, places.length);
      return [v + (positions.length / 3) * times, t + (indices.length / 3) * times];
    },
    [0, 0],
  );
  if (triangles === 0)
    throw new Error('nothing in this level is solid: every part of it is told to be gone through');
  const positions = new Float32Array(vertices * 3);
  const indices = new Uint32Array(triangles * 3);
  const partOf = new Uint16Array(triangles);
  let [v, k] = [0, 0];
  for (const { mesh, part, places } of chosen) {
    const from = asset.meshes[mesh]!;
    const count = from.positions.length / 3;
    for (const place of places.length === 0 ? [null] : places) {
      if (place === null) positions.set(from.positions, v * 3);
      else
        for (let i = 0; i < count; i++) {
          const [x, y, z] = [
            from.positions[i * 3],
            from.positions[i * 3 + 1],
            from.positions[i * 3 + 2],
          ] as [number, number, number];
          for (let c = 0; c < 3; c++)
            positions[(v + i) * 3 + c] =
              (place[c] as number) * x +
              (place[4 + c] as number) * y +
              (place[8 + c] as number) * z +
              (place[12 + c] as number);
        }
      const isMirrored = place !== null && turnsOver(place);
      for (let i = 0; i < from.indices.length; i += 3) {
        partOf[k / 3] = part;
        indices[k++] = (from.indices[i] as number) + v;
        indices[k++] = (from.indices[i + (isMirrored ? 2 : 1)] as number) + v;
        indices[k++] = (from.indices[i + (isMirrored ? 1 : 2)] as number) + v;
      }
      v += count;
    }
  }
  return new LevelSolids(positions, indices, parts, partOf);
}
const turnsOver = (m: Float32Array): boolean => {
  const at = (i: number): number => m[i] as number;
  return (
    at(0) * (at(5) * at(10) - at(9) * at(6)) -
      at(4) * (at(1) * at(10) - at(9) * at(2)) +
      at(8) * (at(1) * at(6) - at(5) * at(2)) <
    0
  );
};

/** The solids as a level's file keeps them, tree and all: put among the `data` it is written with. */
export function packSolids(solids: LevelSolids): DrftData[] {
  const { tree, convexEdges } = madeMesh(solids.shape);
  return [
    { name: NAME, values: JSON.stringify({ version: 1, parts: solids.parts }) },
    { name: `${NAME}: places`, values: solids.positions, width: 3 },
    { name: `${NAME}: triangles`, values: solids.indices, width: 3 },
    { name: `${NAME}: parts`, values: solids.partOf },
    { name: `${NAME}: tree`, values: tree },
    { name: `${NAME}: edges`, values: convexEdges },
  ];
}

/** The solids a file was written with, or null where it has none: `levelSolids` makes them then, in more time. */
export function solidsIn(data: readonly DrftData[]): LevelSolids | null {
  const about = data.find(({ name }) => name === NAME)?.values;
  if (typeof about !== 'string') return null;
  const { version, parts } = JSON.parse(about) as {
    readonly version: number;
    readonly parts: readonly SolidPart[];
  };
  if (version !== 1) return null;
  const numbers = <T>(what: string): T => {
    const found = dataNamed(data, `${NAME}: ${what}`);
    return found as unknown as T;
  };
  return new LevelSolids(
    numbers<Float32Array>('places'),
    numbers<Uint32Array>('triangles'),
    parts,
    numbers<Uint16Array>('parts'),
    { tree: numbers<Int32Array>('tree'), convexEdges: numbers<Uint8Array>('edges') },
  );
}

/** The names a file's solids are kept under, for whoever writes the file again without them. */
export const isSolidsData = ({ name }: Pick<DrftData, 'name'>): boolean =>
  name === NAME || name.startsWith(`${NAME}: `);
