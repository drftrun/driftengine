/**
 * Where on which page every mesh of a level has its light: charts put on pages at so many texels a metre.
 *
 * A mesh has all of its charts on one page, since what wears a page wears one. What does not fit gets a page more or is drawn
 * thinner, whichever was asked for, and a mesh larger than a page is drawn thinner in any case; both are said.
 */
import type { LightRegion, MeshData } from '@driftengine/drft';
import { type Unfolded, unfold, unfolded } from './charts.ts';
import { mostlyGutters } from './gutters.ts';
import { type Box, Page } from './packing.ts';
import type { BakeMesh } from './scene.ts';

/** A page as large as it came out, and which parts of the light are left out on it: whoever draws leaves out what a page holds, for all that is on it. */
export interface LaidPage extends Box {
  readonly without?: readonly string[];
}

/** How fine light is laid out, and how large and how many pages may be. */
export interface LayoutOptions {
  /** Texels a metre. 12 where absent: enough for a chair's shadow, a page of 2,048 for 170 metres of a wall 170 high. */
  readonly density?: number;
  /** The longest side of a page: 2,048 where absent. */
  readonly page?: number;
  /** The most pages there may be: 16 where absent. */
  readonly pages?: number;
  /** What gives where it does not fit on one page: another page, or fewer texels a metre. */
  readonly whenFull?: 'more pages' | 'fewer texels';
  /** Texels kept free round every chart, so that one never shows at another's edge: 2 where absent. */
  readonly gutter?: number;
}

/** A mesh with its own place on a page. */
export interface LaidMesh {
  /** With `lightmapUvs` from 0 to 1 over its region. */
  readonly mesh: MeshData;
  readonly page: number;
  readonly region: LightRegion;
  /** Four numbers a copy, where it is placed more than once. */
  readonly copies?: Float32Array;
  /** Texels a metre it came out at. */
  readonly density: number;
  readonly charts: Unfolded['charts'];
  readonly isShared: boolean;
  /** Whether its light is read off this page for its corners, and the page is thrown away. */
  readonly isCorners: boolean;
  /** Texels it takes with the ones kept free round its charts, for all of its copies, and how many of them are those. */
  readonly room: number;
  readonly free: number;
}

/** Where on which page everything has its light. */
export interface Layout {
  readonly pages: readonly LaidPage[];
  /** By the level's own meshes; null for one that gets no light. */
  readonly meshes: readonly (LaidMesh | null)[];
  /** Texels a metre after everything fitted. */
  readonly density: number;
  readonly charts: number;
  /** How much of the pages has a surface on it, from 0 to 1. */
  readonly full: number;
  /** Charts of a single texel, which hold one colour. */
  readonly tiny: number;
  /** What somebody should know: what was drawn thinner and why. */
  readonly notes: readonly string[];
}

/** One chart on its page: how many texels it spans across and down, and by how much its metres are stretched for that. */
interface Fitted extends Box {
  readonly across: number;
  readonly down: number;
  readonly isTurned: boolean;
}

/** Give every surface of a level its own place on a page of light. */
export function layOut(meshes: readonly BakeMesh[], options: LayoutOptions = {}): Layout {
  const { density = 12, page = 2048, pages = 16, whenFull = 'more pages', gutter = 2 } = options;
  if (!(density > 0)) throw new Error(`layOut: ${density} texels a metre`);
  const most = whenFull === 'more pages' ? pages : 1;
  const flat = meshes.map(
    ({ mesh, role = 'lit', layout = mesh.lightmapUvs === undefined ? 'charts' : 'metres' }) =>
      role !== 'lit'
        ? null
        : layout === 'charts' || layout === 'corners'
          ? unfold(mesh)
          : unfolded(mesh, layout === 'shared'),
  );
  const notes: string[] = [];
  /* A piece placed at twice its size has twice the metres. */
  const scale = meshes.map(({ copies }) =>
    copies === undefined ? 1 : Math.max(...copies.map(sizeOf)),
  );
  const own = meshes.map(({ density: factor = 1 }, i) => factor * scale[i]!);
  let at = density;
  const thinner = new Float64Array(meshes.length).fill(1);
  for (let round = 0; round < 200; round++) {
    const laid = attempt(at);
    if (laid !== null) {
      if (at < density * 0.999)
        notes.push(
          `${most} ${most === 1 ? 'page' : 'pages'} of ${page} hold the level at ${at.toFixed(1)} texels a metre and not at ${density}`,
        );
      const gutters = mostlyGutters(laid.meshes);
      if (gutters !== null) notes.push(gutters);
      return { ...laid, density: at, notes };
    }
    at *= 0.94;
  }
  throw new Error(
    `layOut: the level does not fit on ${most} pages of ${page}, however thin it is drawn`,
  );

  function attempt(texels: number): Omit<Layout, 'density' | 'notes'> | null {
    const units = flat.flatMap((one, i) => {
      if (one === null) return [];
      const count = meshes[i]!.copies?.length ?? 1;
      for (;;) {
        const each = texels * own[i]! * thinner[i]!;
        const fitted = one.charts.map((chart) => fit(chart, each, gutter));
        const unit =
          count > 1 || meshes[i]!.copies !== undefined
            ? block(fitted, page)
            : { boxes: fitted, within: null };
        const boxes =
          unit.within === null ? unit.boxes : Array.from({ length: count }, () => unit.boxes[0]!);
        if (new Page(page, page).put(tallest(boxes).map((k) => boxes[k]!)) !== null)
          return [
            {
              mesh: i,
              fitted,
              within: unit.within,
              boxes,
              each,
              size: boxes.reduce((sum, box) => sum + box.width * box.height, 0),
            },
          ];
        thinner[i] = thinner[i]! * 0.94;
      }
    });
    const isLast = ({ mesh }: { readonly mesh: number }): number =>
      meshes[mesh]!.layout === 'corners' ? 1 : 0;
    units.sort((a, b) => isLast(a) - isLast(b) || b.size - a.size || a.mesh - b.mesh);
    const open: Page[] = [];
    /* Those with the sun by its bounce alone are on pages of their own, and those whose light goes to their corners on the last ones, which are thrown away. */
    const kinds: string[] = [];
    const out: (LaidMesh | null)[] = meshes.map(() => null);
    const placed: {
      unit: (typeof units)[number];
      page: number;
      spots: { x: number; y: number }[];
    }[] = [];
    for (const unit of units) {
      const order = tallest(unit.boxes);
      const boxes = order.map((k) => unit.boxes[k]!);
      const { sun, layout } = meshes[unit.mesh]!;
      const kind = `${sun === 'bounce' ? 'bounce' : ''} ${layout === 'corners' ? 'corners' : ''}`;
      let on = 0;
      let spots = null;
      for (; on < open.length && spots === null; on++)
        if (kinds[on] === kind) spots = open[on]!.put(boxes);
      if (spots === null) {
        if (open.length === most) return null;
        const fresh = new Page(page, page);
        spots = fresh.put(boxes)!;
        on = open.push(fresh);
        kinds.push(kind);
      }
      const byBox: { x: number; y: number }[] = [];
      order.forEach((k, j) => (byBox[k] = spots[j]!));
      placed.push({ unit, page: on - 1, spots: byBox });
    }
    const sizes = open.map((one, i): LaidPage => ({
      width: four(one.used.width),
      height: four(one.used.height),
      ...(kinds[i]!.startsWith('bounce') ? { without: ['sun'] } : {}),
    }));
    let surface = 0;
    let tiny = 0;
    let charts = 0;
    for (const { unit, page: on, spots } of placed) {
      const { mesh: i, fitted, within, each } = unit;
      const one = flat[i]!;
      const size = sizes[on]!;
      const uvs = new Float32Array(one.mesh.lightmapUvs!.length);
      const inside = within?.spots ?? spots;
      const over = within?.size ?? size;
      let used = 0;
      one.charts.forEach((chart, k) => {
        const { across, down, isTurned } = fitted[k]!;
        charts += 1;
        used += (across + 1) * (down + 1) * (within === null ? 1 : spots.length);
        if (across === 0 && down === 0) tiny += 1;
        const wide = isTurned ? chart.height : chart.width;
        const high = isTurned ? chart.width : chart.height;
        for (const v of new Set(
          [...chart.triangles].flatMap((t) => [0, 1, 2].map((c) => one.mesh.indices[t * 3 + c]!)),
        )) {
          const x = one.mesh.lightmapUvs![v * 2 + (isTurned ? 1 : 0)]!;
          const y = one.mesh.lightmapUvs![v * 2 + (isTurned ? 0 : 1)]!;
          uvs[v * 2] = (inside[k]!.x + gutter + 0.5 + along(x, wide, across, each)) / over.width;
          uvs[v * 2 + 1] = (inside[k]!.y + gutter + 0.5 + along(y, high, down, each)) / over.height;
        }
      });
      surface += used;
      const regions =
        within === null
          ? null
          : spots.map(({ x, y }) => [
              within.size.width / size.width,
              within.size.height / size.height,
              x / size.width,
              y / size.height,
            ]);
      out[i] = {
        mesh: { ...one.mesh, lightmapUvs: uvs },
        page: on,
        region: (regions?.[0] ?? [1, 1, 0, 0]) as unknown as LightRegion,
        ...(regions === null ? {} : { copies: Float32Array.from(regions.flat()) }),
        density: each / scale[i]!,
        charts: one.charts,
        isShared: one.isShared,
        isCorners: meshes[i]!.layout === 'corners',
        room: unit.size,
        free: unit.size - used,
      };
      if (thinner[i]! < 0.999)
        notes.push(
          `mesh ${i} is larger than a page of ${page} and has ${(each / scale[i]!).toFixed(1)} texels a metre`,
        );
    }
    const all = sizes.reduce((sum, { width, height }) => sum + width * height, 0);
    return { pages: sizes, meshes: out, charts, tiny, full: all === 0 ? 0 : surface / all };
  }
}

/** A chart as the texels it takes. One end of it lies in the middle of a texel and so does the other, so that what meets there agrees. */
function fit({ width, height }: Box, texels: number, gutter: number): Fitted {
  const isTurned = height > width;
  const across = Math.round((isTurned ? height : width) * texels);
  const down = Math.round((isTurned ? width : height) * texels);
  return { across, down, isTurned, width: across + 1 + gutter * 2, height: down + 1 + gutter * 2 };
}
/** Where a place `metres` along a side of `whole` metres is among its texels. */
const along = (metres: number, whole: number, texels: number, each: number): number =>
  texels === 0 ? (metres - whole / 2) * each : (metres / whole) * texels;

const tallest = (boxes: readonly Box[]): number[] =>
  boxes
    .map((_, i) => i)
    .sort(
      (a, b) => boxes[b]!.height - boxes[a]!.height || boxes[b]!.width - boxes[a]!.width || a - b,
    );
/** Up to a whole four, which is what a block of a compressed picture is. */
const four = (x: number): number => Math.max(4, Math.ceil(x / 4) * 4);

/** The charts of a piece that is placed many times, together as one box. */
function block(
  fitted: readonly Fitted[],
  page: number,
): { boxes: Box[]; within: { size: Box; spots: { x: number; y: number }[] } } {
  const order = tallest(fitted);
  const area = fitted.reduce((sum, { width, height }) => sum + width * height, 0);
  const widest = Math.max(1, ...fitted.map(({ width }) => width));
  const one = new Page(
    Math.min(page, Math.max(widest, Math.ceil(Math.sqrt(area) * 1.1))),
    Infinity,
  );
  const spots: { x: number; y: number }[] = [];
  const put = one.put(order.map((k) => fitted[k]!));
  order.forEach((k, j) => (spots[k] = put![j]!));
  return { boxes: [one.used], within: { size: one.used, spots } };
}

/** How much larger a placement makes what it places. */
export const sizeOf = (m: Float32Array): number => Math.cbrt(Math.abs(determinant(m)));
export const determinant = (m: Float32Array): number =>
  m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) -
  m[4]! * (m[1]! * m[10]! - m[2]! * m[9]!) +
  m[8]! * (m[1]! * m[6]! - m[2]! * m[5]!);
