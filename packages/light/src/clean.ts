/**
 * The noise of a bake taken out of it, and what is missing filled in.
 *
 * Light goes from a texel to the ones beside it on the surface, a little at a time, and less the surer both are and the more they
 * differ: a shadow's edge stands, since it differs by more than the noise can. Beside it on the surface is what is next to it on its
 * chart, and across a chart's edge what the edge meets. It never goes past something that stands between the two, and what lies inside
 * of a wall gives none. It imports nothing but numbers, since threads load it. Last the edges that meet are brought to the same light on both sides, as little changed as that takes.
 */
import type { Texels } from './texels.ts';
import { BURIED, GATHERED, PLACE, SEAM, UNSURE, WALL_DOWN, WALL_RIGHT } from './traceData.ts';

/** Numbers a part has here: its three colours, turned away, and its slope. */
export const KEPT = 7;
/** The share of a part's light its noise may be in the end, and the most rounds that are spent on getting there. */
const ENOUGH = 0.015;
const MOST_ROUNDS = 96;
/** How much of what they differ by one gives the other at a time: with six neighbours, more would swing. */
const STEP = 1 / 7;
/** How often a texel's own difference from its neighbour is allowed to be noise. */
const DOUBT = 6;

export interface Cells {
  /** All texels of the pages that hold anything: the ones with a surface first, then the ones round them. */
  readonly page: Uint8Array;
  readonly at: Uint32Array;
  /** How many have a surface. */
  readonly texels: number;
  /** For each cell that has no light of its own, in the order they can be filled: how many it is filled from, and which. */
  readonly order: Uint32Array;
  readonly from: Int32Array;
  readonly links: Int32Array;
  readonly seams: Seams;
  readonly isBuried: Uint8Array;
  /** How the surface faces at each. */
  readonly normals: Float32Array;
}
interface Seams {
  /** Eight cells and how much of each is on one side of an edge and on the other, so that the sum of all is nothing where they agree. */
  readonly cells: Int32Array;
  readonly weights: Float32Array;
}

/** What only depends on where things are: the same for every part. `isBetween` is whether anything stands between two texels that meet at an edge. */
export function cellsOf(
  texels: Texels,
  marks: Uint8Array,
  gutter = 3,
  isBetween: (i: number, j: number) => boolean = () => false,
): Cells {
  const count = texels.at.length;
  const offsets: number[] = [];
  let whole = 0;
  for (const { width, height } of texels.pages) {
    offsets.push(whole);
    whole += width * height;
  }
  const known = new Int32Array(whole).fill(-1);
  for (let i = 0; i < count; i++) known[offsets[texels.page[i]!]! + texels.at[i]!] = i;
  const page: number[] = [];
  const at: number[] = [];
  const isBuried = new Uint8Array(count);
  let ready = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    isBuried[i] = marks[i]! & BURIED ? 1 : 0;
    ready[i] = 1 - isBuried[i]!;
  }
  /* First what lies in a wall, from the texels of its own chart that do not; then the rim of every chart. */
  const order: number[] = [];
  const from: number[] = [];
  let waiting = Array.from({ length: count }, (_, i) => i).filter((i) => isBuried[i] === 1);
  const around = (i: number, own: boolean): number[] => {
    const p = i < count ? texels.page[i]! : page[i - count]!;
    const t = i < count ? texels.at[i]! : at[i - count]!;
    const { width, height } = texels.pages[p]!;
    const x = t % width;
    const y = (t - x) / width;
    const out: number[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (
          (dx === 0 && dy === 0) ||
          x + dx < 0 ||
          y + dy < 0 ||
          x + dx >= width ||
          y + dy >= height
        )
          continue;
        const j = known[offsets[p]! + (y + dy) * width + x + dx]!;
        if (j < 0 || ready[j] !== 1) continue;
        if (own && (j >= count || texels.chart[j] !== texels.chart[i])) continue;
        out.push(j);
      }
    return out;
  };
  const fill = (own: boolean): void => {
    while (waiting.length > 0) {
      const found: number[] = [];
      const left: number[] = [];
      for (const i of waiting) {
        const near = around(i, own);
        if (near.length === 0) {
          left.push(i);
          continue;
        }
        order.push(i);
        for (let k = 0; k < 8; k++) from.push(near[k] ?? -1);
        found.push(i);
      }
      if (found.length === 0) break;
      for (const i of found) ready[i] = 1;
      waiting = left;
    }
  };
  fill(true);
  let start = 0;
  for (let ring = 0; ring < gutter; ring++) {
    const edge = count + at.length;
    const fresh: number[] = [];
    for (let i = start; i < edge; i++) {
      const p = i < count ? texels.page[i]! : page[i - count]!;
      const t = i < count ? texels.at[i]! : at[i - count]!;
      const { width, height } = texels.pages[p]!;
      const x = t % width;
      const y = (t - x) / width;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height) continue;
          const place = offsets[p]! + (y + dy) * width + x + dx;
          if (known[place] !== -1) continue;
          known[place] = count + at.length;
          fresh.push(count + at.length);
          page.push(p);
          at.push((y + dy) * width + x + dx);
        }
    }
    const larger = new Uint8Array(count + at.length);
    larger.set(ready);
    ready = larger;
    waiting = fresh;
    start = edge;
    fill(false);
  }

  /* Four neighbours, and up to two across an edge. */
  const links = new Int32Array(count * 6).fill(-1);
  const link = (i: number, j: number, slot: number, back: number): void => {
    if (isBuried[i] || isBuried[j]) return;
    links[i * 6 + slot] = j;
    links[j * 6 + back] = i;
  };
  for (let i = 0; i < count; i++) {
    const right = texels.right[i]!;
    const down = texels.down[i]!;
    if (right >= 0 && !(marks[i]! & WALL_RIGHT)) link(i, right, 0, 1);
    if (down >= 0 && !(marks[i]! & WALL_DOWN)) link(i, down, 2, 3);
  }
  const cells: number[] = [];
  const weights: number[] = [];
  const { seams } = texels;
  for (let s = 0; s < seams.length; s += SEAM) {
    const mine: number[] = [];
    const share: number[] = [];
    let isWhole = true;
    for (let side = 0; side < 2; side++) {
      const p = seams[s + side * 3]!;
      const { width, height } = texels.pages[p]!;
      const x = seams[s + side * 3 + 1]! - 0.5;
      const y = seams[s + side * 3 + 2]! - 0.5;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      for (let k = 0; k < 4; k++) {
        const cx = Math.min(width - 1, Math.max(0, x0 + (k & 1)));
        const cy = Math.min(height - 1, Math.max(0, y0 + (k >> 1)));
        const w = (k & 1 ? x - x0 : 1 - x + x0) * (k >> 1 ? y - y0 : 1 - y + y0);
        const j = known[offsets[p]! + cy * width + cx]!;
        if (w > 1e-4 && (j < 0 || ready[j] !== 1)) isWhole = false;
        mine.push(j);
        share.push(side === 0 ? w : -w);
      }
    }
    if (!isWhole) continue;
    const most = (side: number): number => {
      let best = side * 4;
      for (let k = side * 4; k < side * 4 + 4; k++)
        if (Math.abs(share[k]!) > Math.abs(share[best]!)) best = k;
      return mine[best]!;
    };
    const [a, b] = [most(0), most(1)];
    /* A floor that goes on under a wall is two floors to the light: evened over it, the room had a strip as bright as the yard. */
    if (a !== b && a < count && b < count && isBetween(a, b)) continue;
    cells.push(...mine);
    weights.push(...share);
    if (a === b || a >= count || b >= count || isBuried[a] || isBuried[b]) continue;
    for (const [i, j] of [
      [a, b],
      [b, a],
    ] as const)
      for (const slot of [4, 5]) {
        if (links[i * 6 + slot] === j) break;
        if (links[i * 6 + slot] !== -1) continue;
        links[i * 6 + slot] = j;
        break;
      }
  }
  const pages = new Uint8Array(count + at.length);
  pages.set(texels.page);
  pages.set(page, count);
  const ats = new Uint32Array(count + at.length);
  ats.set(texels.at);
  ats.set(at, count);
  const normals = new Float32Array(ats.length * 3);
  for (let i = 0; i < count; i++) {
    const sum = [0, 0, 0];
    for (let p = texels.first[i]!; p < texels.first[i + 1]!; p++)
      if (texels.isBack[p] === 0)
        for (let c = 0; c < 3; c++) sum[c] = sum[c]! + texels.places[p * PLACE + 3 + c]!;
    const long = Math.hypot(...sum) || 1;
    for (let c = 0; c < 3; c++) normals[i * 3 + c] = sum[c]! / long;
  }
  /* A texel with nothing under it faces as what it is filled from does. */
  for (let n = 0; n < order.length; n++) {
    const i = order[n]!;
    if (i < count) continue;
    const sum = [0, 0, 0];
    for (let l = 0; l < 8 && from[n * 8 + l]! >= 0; l++)
      for (let c = 0; c < 3; c++) sum[c] = sum[c]! + normals[from[n * 8 + l]! * 3 + c]!;
    const long = Math.hypot(...sum) || 1;
    for (let c = 0; c < 3; c++) normals[i * 3 + c] = sum[c]! / long;
  }
  return {
    normals,
    page: pages,
    at: ats,
    texels: count,
    order: Uint32Array.from(order),
    from: Int32Array.from(from),
    links,
    seams: { cells: Int32Array.from(cells), weights: Float32Array.from(weights) },
    isBuried,
  };
}

const luma = (list: Float32Array, at: number): number =>
  0.2126 * list[at]! + 0.7152 * list[at + 1]! + 0.0722 * list[at + 2]!;

/** One part's light, `GATHERED` numbers a texel, made whole: `KEPT` numbers a cell. */
export function clean(cells: Cells, light: Float32Array, rounds?: number): Float32Array {
  const { texels: count, links, order, from, seams, isBuried } = cells;
  const here = new Float32Array(cells.at.length * KEPT);
  const doubt = new Float32Array(count);
  let unsure = 0;
  let all = 0;
  let lit = 0;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < KEPT; k++) here[i * KEPT + k] = light[i * GATHERED + k]!;
    if (isBuried[i]) continue;
    doubt[i] = light[i * GATHERED + UNSURE]!;
    unsure += doubt[i]!;
    all += luma(here, i * KEPT);
    lit += 1;
  }
  if (unsure > 0) {
    specks(count, links, here, doubt);
    /* How unsure something is, is itself not sure: told by its neighbours too. */
    const sure = averaged(count, links, averaged(count, links, doubt));
    /* As far as it takes: noise of a tenth is gone after a few rounds, and light of which there is hardly any is looked for far round. */
    const share = Math.sqrt(unsure / lit) / (all / lit);
    smooth(
      cells,
      here,
      sure,
      rounds ?? Math.round(Math.min(MOST_ROUNDS, Math.max(6, (share / ENOUGH) ** 2 * 0.28))),
    );
  }
  for (let n = 0; n < order.length; n++) {
    const to = order[n]! * KEPT;
    let many = 0;
    for (let k = 0; k < KEPT; k++) here[to + k] = 0;
    for (let l = 0; l < 8; l++) {
      const j = from[n * 8 + l]!;
      if (j < 0) break;
      many += 1;
      for (let k = 0; k < KEPT; k++) here[to + k] = here[to + k]! + here[j * KEPT + k]!;
    }
    for (let k = 0; k < KEPT; k++) here[to + k] = here[to + k]! / many;
  }
  meet(seams, cells.normals, here);
  return here;
}

/**
 * Every slope laid back into the plane of its own surface. It says how the light changes as a surface leans, so it lies in it, and as a
 * way in space it stands out of the next one once it has gone over an edge. Left like that it undid the light of the surface it stood
 * out of, whose page then had to say it many times as bright: bright dots on bevelled stones.
 */
export function lay(normals: Float32Array, here: Float32Array, count = here.length / KEPT): void {
  for (let i = 0; i < count; i++) {
    const a = i * KEPT + 4;
    const n = i * 3;
    const out =
      here[a]! * normals[n]! + here[a + 1]! * normals[n + 1]! + here[a + 2]! * normals[n + 2]!;
    for (let c = 0; c < 3; c++) here[a + c] = here[a + c]! - normals[n + c]! * out;
  }
}

/**
 * Light moves between texels beside each other, `rounds` times.
 *
 * What moves is what they differ by beyond what they should: a stone that leans toward the light is brighter than the one beside it by
 * as much as its own slope says, and that is no noise. Without it the relief of a dune was gone with the grain.
 */
function smooth(
  { texels: count, links, normals }: Cells,
  here: Float32Array,
  sure: Float32Array,
  rounds: number,
): void {
  /* Each pair once: what one gives the other gets, so all the light there was is still there after. */
  let many = 0;
  for (let i = 0; i < count; i++) for (let l = 0; l < 6; l++) if (links[i * 6 + l]! > i) many += 1;
  const one = new Uint32Array(many);
  const other = new Uint32Array(many);
  const over = new Float32Array(many);
  const leans = new Float32Array(many * 3);
  const isBent = new Uint8Array(many);
  let at = 0;
  for (let i = 0; i < count; i++)
    for (let l = 0; l < 6; l++) {
      const j = links[i * 6 + l]!;
      const noise = j > i ? sure[i]! + sure[j]! : 0;
      if (noise <= 0) continue;
      one[at] = i;
      other[at] = j;
      over[at] = -1 / (DOUBT * noise);
      for (let c = 0; c < 3; c++) {
        const by = normals[j * 3 + c]! - normals[i * 3 + c]!;
        leans[at * 3 + c] = by / 2;
        if (Math.abs(by) > 1e-4) isBent[at] = 1;
      }
      at += 1;
    }
  const bright = new Float32Array(count);
  const moved = new Float32Array(count * KEPT);
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < count; i++) bright[i] = luma(here, i * KEPT);
    moved.fill(0);
    for (let p = 0; p < at; p++) {
      const i = one[p]!;
      const j = other[p]!;
      const a = i * KEPT;
      const b = j * KEPT;
      let due = 0;
      if (isBent[p] === 1) {
        for (let c = 0; c < 3; c++)
          due += (here[a + 4 + c]! + here[b + 4 + c]!) * leans[p * 3 + c]!;
        /* No more than there is: a slope is a guess too. */
        const most = Math.min(bright[i]!, bright[j]!);
        due = Math.max(-most, Math.min(most, due));
      }
      const apart = bright[j]! - bright[i]! - due;
      const how = apart * apart * over[p]!;
      if (how < -9) continue;
      /* What a bell would give, near enough, and a call less for every pair. */
      let w = 1 + how / 8;
      if (w <= 0) continue;
      w *= w;
      w *= w;
      w *= w * STEP;
      const share = due === 0 ? 0 : due / Math.max(1e-12, bright[i]! + bright[j]!);
      for (let k = 0; k < KEPT; k++) {
        const own = k < 4 ? (here[a + k]! + here[b + k]!) * share : 0;
        const by = (here[b + k]! - here[a + k]! - own) * w;
        moved[a + k] = moved[a + k]! + by;
        moved[b + k] = moved[b + k]! - by;
      }
    }
    for (let k = 0; k < moved.length; k++) here[k] = here[k]! + moved[k]!;
    lay(normals, here, count);
  }
}

/**
 * A texel far brighter than all round it, where they are sure of themselves, is a ray that found something by luck: it is given what
 * they have. Where they are not sure either, bright ones among dark ones are how little light looks before it is smoothed, and taking
 * them away would take the light.
 */
function specks(count: number, links: Int32Array, here: Float32Array, doubt: Float32Array): void {
  for (let i = 0; i < count; i++) {
    if (doubt[i] === 0) continue;
    let sum = 0;
    let unsure = 0;
    let many = 0;
    for (let l = 0; l < 6; l++) {
      const j = links[i * 6 + l]!;
      if (j < 0) continue;
      many += 1;
      sum += luma(here, j * KEPT);
      unsure += doubt[j]!;
    }
    if (many < 2) continue;
    const mean = sum / many;
    const noise = Math.sqrt(unsure / many);
    const own = luma(here, i * KEPT);
    if (noise > mean * 0.4 || own < mean + noise * 10 || own < mean * 2) continue;
    for (let k = 0; k < KEPT; k++) here[i * KEPT + k] = here[i * KEPT + k]! * (mean / own);
    doubt[i] = unsure / many;
  }
}

function averaged(count: number, links: Int32Array, list: Float32Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    let sum = list[i]!;
    let many = 1;
    for (let l = 0; l < 6; l++) {
      const j = links[i * 6 + l]!;
      if (j < 0) continue;
      sum += list[j]!;
      many += 1;
    }
    out[i] = sum / many;
  }
  return out;
}

/** Bring both sides of every edge to one light: each place in turn, by the least change that does it, until they all hold. */
function meet({ cells, weights }: Seams, normals: Float32Array, here: Float32Array): void {
  const count = cells.length / 8;
  for (let round = 0; round < 12; round++) {
    for (let s = 0; s < count; s++) {
      const at = s * 8;
      let size = 0;
      for (let k = 0; k < 8; k++) size += weights[at + k]! ** 2;
      if (size < 1e-6) continue;
      for (let c = 0; c < KEPT; c++) {
        let apart = 0;
        for (let k = 0; k < 8; k++)
          if (weights[at + k] !== 0) apart += here[cells[at + k]! * KEPT + c]! * weights[at + k]!;
        const by = apart / size;
        for (let k = 0; k < 8; k++)
          if (weights[at + k] !== 0)
            here[cells[at + k]! * KEPT + c] =
              here[cells[at + k]! * KEPT + c]! - by * weights[at + k]!;
      }
    }
    lay(normals, here);
  }
  /* Light is never less than none. */
  for (let i = 0; i < here.length; i += KEPT)
    for (let c = 0; c < 4; c++) if (here[i + c]! < 0) here[i + c] = 0;
}
