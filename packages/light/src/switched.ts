/**
 * Lamps that are switched by themselves, each group of them for its own room. One responsibility: whose ground every triangle is, a second page with the light of whoever's it
 * is, and the meshes cut where one ground ends.
 *
 * A surface reads one light over its own, as strong as its material says. So a wall has the lamps of one group over it and no more: **whose light is the
 * strongest on a triangle has it**, and a floor that goes from one room to the next is two meshes from there on. They keep where on the page they are, so nothing is traced or laid out again.
 *
 * What it gives up is the light of one group on the ground of another: it is left out, since left in it would be there with those lamps out, and how much it was is told. What would
 * make it wrong is two groups in one room, of which every wall has both: those are for two levels' worth of pages, or one group.
 */
import type {
  DrftAsset,
  DrftLightBind,
  DrftLightPage,
  DrftSource,
  MeshData,
} from '@driftengine/drft';
import { placesOn } from '@driftengine/drft';
import { takeVertices } from '@driftengine/assets';
import { KEPT } from './clean.ts';
import { grade } from './grade.ts';
import type { Grade, LightParts } from './grade.ts';

/** Less than this share of all the light at a place is no light of a group there. */
const SEEN = 0.004;
/** A group with less than this share of what is switched on a mesh has no ground of its own on it. */
const LITTLE = 0.02;
/** Texels beyond a piece that are still its own, for what is mixed at its edge. */
const RIM = 3;
const NONE = -1;

/** A level whose groups of lamps are switched by themselves, and what somebody should know of it. */
export interface SwitchedLight {
  /** What of the level is another: its meshes with what goes by them, and its pages. */
  readonly changed: Pick<DrftSource, 'meshes' | 'lightPages' | 'lightBinds'> & Partial<DrftSource>;
  readonly notes: readonly string[];
}

/** `pages` are the ones the level wears without any of these, where whoever asks has them already. */
export function switchedLight(
  level: DrftAsset,
  raw: LightParts,
  groups: readonly string[],
  graded: Grade,
  pages: readonly DrftLightPage[] = grade(raw, without(graded, groups)),
): SwitchedLight {
  for (const name of groups)
    if (!raw.names.includes(name))
      throw new Error(
        `switched: there is no part "${name}" in this light, which has ${raw.names.join(', ')}`,
      );
  const { strength = {} } = graded;
  const { cells } = raw;
  /* How bright each group is on every texel of every page, and all the light there is. */
  const room = (): Float32Array[] =>
    pages.map(({ width, height }) => new Float32Array(width * height));
  const all = room();
  const each = groups.map(room);
  raw.names.forEach((name, part) => {
    const by = strength[name] ?? 1;
    const own = each[groups.indexOf(name)];
    const light = raw.light[part]!;
    for (let i = 0; i < cells.at.length; i++) {
      const page = cells.page[i]!;
      if (page >= pages.length) continue;
      const at = i * KEPT;
      const bright = (light[at]! * 0.2126 + light[at + 1]! * 0.7152 + light[at + 2]! * 0.0722) * by;
      all[page]![cells.at[i]!] = all[page]![cells.at[i]!]! + bright;
      if (own !== undefined) own[page]![cells.at[i]!] = bright;
    }
  });
  const owners = pages.map(({ width, height }) => new Int16Array(width * height).fill(NONE));
  const fixed = new Set<number>([
    ...level.instances.map(({ mesh }) => mesh),
    ...level.regions.flatMap(({ instances, levels }) => [
      ...instances.map(({ mesh }) => mesh),
      ...levels.flatMap(({ meshes }) => meshes),
    ]),
    ...level.kit,
    ...level.assemblies.keys(),
  ]);
  const had = new Float64Array(groups.length);
  const kept = new Float64Array(groups.length);
  const both: string[] = [];
  const binds: DrftLightBind[] = [];
  const meshes: (MeshData | DrftSource['meshes'][number])[] = level.meshes.map(
    (mesh, i) => level.assemblies.get(i) ?? mesh,
  );
  const materials = [...level.materials];
  const nodes = [...level.nodes];
  const isOn = new Set<number>();
  for (const bind of level.lightBinds) {
    const mesh = level.meshes[bind.mesh]!;
    const count = mesh.indices.length / 3;
    const light = new Float64Array(count * groups.length);
    const regions =
      bind.copies === undefined
        ? [bind.region]
        : Array.from({ length: bind.copies.length / 4 }, (_, k) =>
            bind.copies!.subarray(k * 4, k * 4 + 4),
          );
    for (const region of regions)
      overTriangles(mesh, region, pages[bind.page]!, (t, texel) => {
        const whole = all[bind.page]![texel]!;
        for (let g = 0; g < groups.length; g++) {
          const own = each[g]![bind.page]![texel]!;
          had[g]! += own;
          if (own > whole * SEEN) light[t * groups.length + g]! += own;
        }
      });
    const ground = groundOf(
      mesh,
      light,
      groups.length,
      fixed.has(bind.mesh) || bind.copies !== undefined,
    );
    const mine = [...new Set(ground)].filter((g) => g !== NONE);
    if (mine.length === 0) {
      binds.push(bind);
      continue;
    }
    isOn.add(bind.page);
    for (const region of regions)
      overTriangles(mesh, region, pages[bind.page]!, (t, texel) => {
        owners[bind.page]![texel] = ground[t]!;
        kept[ground[t]!]! += each[ground[t]!]![bind.page]![texel]!;
      });
    const second = (g: number): DrftLightBind['second'] => ({ page: bind.page, group: groups[g]! });
    if (mine.length === 1) {
      binds.push({ ...bind, second: second(mine[0]!) });
      continue;
    }
    both.push(level.nodes.find((node) => node.mesh === bind.mesh)?.name ?? `mesh ${bind.mesh}`);
    mine.forEach((g, k) => {
      const piece = partOf(mesh, ground, g);
      const at = k === 0 ? bind.mesh : meshes.length;
      meshes[at] = piece;
      if (k > 0) {
        if (materials.length > 0) materials.push(materials[bind.mesh]!);
        for (const node of level.nodes)
          if (node.mesh === bind.mesh)
            nodes.push({ ...node, mesh: at, name: `${node.name}-${groups[g]!}` });
      }
      binds.push({ ...bind, mesh: at, places: placesOn(piece), second: second(g) });
    });
  }
  owners.forEach((own, page) => spread(own, pages[page]!.width));

  /* The light of each group where it is its ground, and nothing anywhere else. */
  const light = groups.map((name, g) => {
    const own = raw.light[raw.names.indexOf(name)]!;
    const out = new Float32Array(own.length);
    for (let i = 0; i < cells.at.length; i++)
      if (owners[cells.page[i]!]?.[cells.at[i]!] === g)
        out.set(own.subarray(i * KEPT, (i + 1) * KEPT), i * KEPT);
    return out;
  });
  const over = grade({ ...raw, names: groups, light }, { ...only(graded, groups), least: 0 });
  /* Each second page just ahead of the one it lies over, so that whoever reads the file as it comes has it by then. */
  const to = new Map<number, number>();
  const lightPages: DrftLightPage[] = [];
  pages.forEach((page, i) => {
    if (isOn.has(i)) lightPages.push(over[i]!);
    to.set(i, lightPages.push(page) - 1);
  });
  const notes = groups.flatMap((name, g) => {
    const lost = had[g]! > 0 ? 1 - kept[g]! / had[g]! : 0;
    return lost < 0.005
      ? []
      : [
          `${Math.max(1, Math.round(lost * 100))} % of "${name}" falls on the ground of others, and is left out there`,
        ];
  });
  if (both.length > 0)
    notes.unshift(
      `${both.slice(0, 5).join(', ')}${both.length > 5 ? ` and ${both.length - 5} more` : ''} ${both.length === 1 ? 'is' : 'are'} cut where the ground of one ends`,
    );
  return {
    changed: {
      meshes,
      ...(materials.length === 0 ? {} : { materials }),
      ...(nodes.length === 0 ? {} : { nodes }),
      lightPages,
      lightBinds: binds.map(({ second, ...bind }) => ({
        ...bind,
        page: to.get(bind.page)!,
        ...(second === undefined ? {} : { second: { ...second, page: to.get(second.page)! - 1 } }),
      })),
    },
    notes,
  };
}

/** A grade with these left out, and one with these alone. */
export const without = (graded: Grade, groups: readonly string[]): Grade => ({
  ...graded,
  strength: { ...graded.strength, ...Object.fromEntries(groups.map((name) => [name, 0])) },
});
const only = ({ strength = {}, tint = {}, ...rest }: Grade, groups: readonly string[]): Grade => {
  const these = <T>(of: Readonly<Record<string, T>>): Record<string, T> =>
    Object.fromEntries(Object.entries(of).filter(([name]) => groups.includes(name)));
  return { ...rest, strength: these(strength), tint: these(tint) };
};

/** Whose each triangle of a mesh is, from how bright every group is on it: the brightest one's, and no scraps. */
function groundOf(
  mesh: MeshData,
  light: Float64Array,
  groups: number,
  isWhole: boolean,
): Int16Array {
  const count = mesh.indices.length / 3;
  const sums = new Float64Array(groups);
  for (let i = 0; i < light.length; i++) sums[i % groups]! += light[i]!;
  const whole = sums.reduce((a, b) => a + b, 0);
  const out = new Int16Array(count).fill(NONE);
  if (whole <= 0) return out;
  const strongest = (of: (g: number) => number): number => {
    let best = NONE;
    for (let g = 0; g < groups; g++)
      if (sums[g]! > whole * LITTLE && of(g) > (best < 0 ? 0 : of(best))) best = g;
    return best;
  };
  const main = strongest((g) => sums[g]!);
  if (isWhole) return out.fill(main);
  for (let t = 0; t < count; t++) out[t] = strongest((g) => light[t * groups + g]!);
  /* Dark ones go with those beside them, and one alone among others with them: each piece is a mesh to draw. */
  const beside = besides(mesh);
  for (let round = 0, isAny = true; round < 64 && isAny; round++) {
    isAny = false;
    const was = out.slice();
    for (let t = 0; t < count; t++) {
      const near = beside[t]!.map((b) => was[b]!).filter((g) => g !== NONE);
      if (near.length === 0) continue;
      const isAlone =
        was[t] !== NONE && round < 4 && near.length > 1 && near.every((g) => g !== was[t]);
      if (was[t] !== NONE && !isAlone) continue;
      out[t] = near[0]!;
      isAny = true;
    }
  }
  return out.map((g) => (g === NONE ? main : g));
}

/** The triangles that share an edge with each: by where their corners are, since light splits them. */
function besides({ positions, indices }: MeshData): number[][] {
  const places = new Map<string, number>();
  const at = Array.from({ length: positions.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(positions[v * 3 + c]! * 1e4)).join();
    const known = places.get(key) ?? places.size;
    places.set(key, known);
    return known;
  });
  const edges = new Map<string, number[]>();
  for (let i = 0; i < indices.length; i++) {
    const [a, b] = [at[indices[i]!]!, at[indices[i % 3 === 2 ? i - 2 : i + 1]!]!];
    const key = a < b ? `${a} ${b}` : `${b} ${a}`;
    const own = edges.get(key);
    if (own === undefined) edges.set(key, [Math.floor(i / 3)]);
    else own.push(Math.floor(i / 3));
  }
  const out: number[][] = Array.from({ length: indices.length / 3 }, () => []);
  for (const list of edges.values())
    for (const t of list) for (const b of list) if (b !== t) out[t]!.push(b);
  return out;
}

/** Every texel a triangle is over by its middle, and the one under its own middle where it is over none. */
function overTriangles(
  { indices, lightmapUvs: uvs }: MeshData,
  [su, sv, bu, bv]: ArrayLike<number> & Iterable<number>,
  { width, height }: Pick<DrftLightPage, 'width' | 'height'>,
  visit: (triangle: number, texel: number) => void,
): void {
  const at = (v: number): readonly [number, number] => [
    (uvs![v * 2]! * su! + bu!) * width - 0.5,
    (uvs![v * 2 + 1]! * sv! + bv!) * height - 0.5,
  ];
  for (let t = 0; t < indices.length / 3; t++) {
    const [[ax, ay], [bx, by], [cx, cy]] = [0, 1, 2].map((k) => at(indices[t * 3 + k]!)) as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    const whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    let isAny = false;
    if (Math.abs(whole) > 1e-9)
      for (
        let y = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
        y <= Math.min(height - 1, Math.max(ay, by, cy));
        y++
      )
        for (
          let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
          x <= Math.min(width - 1, Math.max(ax, bx, cx));
          x++
        ) {
          const v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole;
          const w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / whole;
          if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
          visit(t, y * width + x);
          isAny = true;
        }
    if (isAny) continue;
    const [x, y] = [Math.round((ax + bx + cx) / 3), Math.round((ay + by + cy) / 3)];
    visit(t, Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x)));
  }
}

/** Whose a texel is goes on a little beyond where it is told: what is drawn at an edge mixes in those outside of it. */
function spread(owners: Int16Array, width: number): void {
  for (let round = 0; round < RIM; round++) {
    const was = owners.slice();
    for (let i = 0; i < owners.length; i++) {
      if (was[i] !== NONE) continue;
      const x = i % width;
      for (const near of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        const own = was[near];
        if (own === undefined || own === NONE) continue;
        owners[i] = own;
        break;
      }
    }
  }
}

/** The triangles of one ground as a mesh, with the corners they use. */
function partOf(mesh: MeshData, ground: Int16Array, own: number): MeshData {
  const indices: number[] = [];
  ground.forEach((g, t) => {
    if (g === own)
      indices.push(mesh.indices[t * 3]!, mesh.indices[t * 3 + 1]!, mesh.indices[t * 3 + 2]!);
  });
  const from = [...new Set(indices)];
  const to = new Map(from.map((v, i) => [v, i]));
  return takeVertices(
    mesh,
    Uint32Array.from(from),
    Uint32Array.from(indices, (v) => to.get(v)!),
  );
}
