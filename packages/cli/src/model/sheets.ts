/**
 * Meshes laid out on one square sheet. One responsibility: every piece of them as large on it as it is, turned as it fits best, and pushed into the hollows of those
 * already there.
 *
 * **Pieces are put by their outline and not by the box round it.** A sleeve cut open is a fan and a collar is a sickle: by boxes half of a garment's
 * picture was empty, and with that half of its texels. Each piece is known by the cells it touches, and goes where the first of them are free, in the hollow of another one too.
 *
 * What it gives up is a cell at the edge of each. What would make it wrong is a mesh of thousands of loose triangles, for which a sheet has no room between them.
 */
import type { MeshData } from '@driftengine/drft';
import { unfold } from '@driftengine/light';
import { Refusal } from '../task.ts';

export interface SheetOptions {
  /** What stays free round every piece, as a share of the sheet's side. */
  readonly free: number;
}
export interface OneSheet {
  /** The meshes with coordinates on the sheet, from 0 to 1, and a corner of its own for every piece that needs one. */
  readonly meshes: readonly MeshData[];
  /** How much of the sheet's side a metre is. */
  readonly density: number;
  /** How much of the sheet has something on it. */
  readonly full: number;
}

/** A piece as it lies in metres: places by twos, its edges by twos of those, and how large it is. */
interface Piece {
  readonly at: Float64Array;
  readonly edges: Uint32Array;
  readonly vertices: Uint32Array;
  readonly mesh: number;
}
/** A piece turned some way, as the cells of the sheet it touches: those, and with them those that have to stay free, a bit for each in rows of words. */
interface Cells {
  readonly wide: number;
  readonly high: number;
  readonly words: number;
  readonly own: Uint32Array;
  readonly kept: Uint32Array;
  /** For every cell of `kept` in a row, which cell its stretch of it begins at. */
  readonly begins: Uint16Array;
  readonly turn: number;
}

/** Cells the sheet is thought to have along a side, and words of 32 of them. */
const CELLS = 512;
const WORDS = CELLS / 32;
const QUARTERS = [0, 1, 2, 3];
const ROUNDS = 12;

export function onOneSheet(meshes: readonly MeshData[], { free }: SheetOptions): OneSheet {
  const flat = meshes.map((mesh) => unfold(mesh));
  let area = 0;
  const pieces: Piece[] = [];
  flat.forEach(({ mesh, charts }, i) => {
    const { positions: p, indices, lightmapUvs: uvs } = mesh;
    for (const { triangles } of charts) {
      const vertices = [
        ...new Set([...triangles].flatMap((t) => [0, 1, 2].map((k) => indices[t * 3 + k]!))),
      ];
      const of = new Map(vertices.map((v, k) => [v, k]));
      let [real, drawn] = [0, 0];
      const edges: number[] = [];
      for (const t of triangles) {
        const [a, b, c] = [0, 1, 2].map((k) => indices[t * 3 + k]!) as [number, number, number];
        const [e, f] = [b, c].map((v) => [0, 1, 2].map((k) => p[v * 3 + k]! - p[a * 3 + k]!)) as [
          number[],
          number[],
        ];
        real +=
          Math.hypot(
            e[1]! * f[2]! - e[2]! * f[1]!,
            e[2]! * f[0]! - e[0]! * f[2]!,
            e[0]! * f[1]! - e[1]! * f[0]!,
          ) / 2;
        drawn +=
          Math.abs(
            (uvs![b * 2]! - uvs![a * 2]!) * (uvs![c * 2 + 1]! - uvs![a * 2 + 1]!) -
              (uvs![c * 2]! - uvs![a * 2]!) * (uvs![b * 2 + 1]! - uvs![a * 2 + 1]!),
          ) / 2;
        edges.push(of.get(a)!, of.get(b)!, of.get(b)!, of.get(c)!, of.get(c)!, of.get(a)!);
      }
      area += real;
      /* What leans is drawn narrower than it is, and made up for by all of its piece. */
      const by = drawn > 0 ? Math.sqrt(real / drawn) : 1;
      pieces.push({
        at: Float64Array.from(vertices.flatMap((v) => [uvs![v * 2]! * by, uvs![v * 2 + 1]! * by])),
        edges: Uint32Array.from(edges),
        vertices: Uint32Array.from(vertices),
        mesh: i,
      });
    }
  });
  if (pieces.length === 0) throw new Refusal('Nothing of it has a surface to lay out');
  const straight = pieces.map(({ at }) => straightest(at));

  let best: { scale: number; spots: readonly Spot[] } | null = null;
  let [low, high] = [0, Math.sqrt(1 / area)];
  for (let round = 0; round < ROUNDS; round++) {
    const scale = round === 0 ? high * 0.8 : (low + high) / 2;
    const spots = packed(pieces, straight, scale, free);
    if (spots === null) high = scale;
    else [low, best] = [scale, { scale, spots }];
  }
  if (best === null)
    throw new Refusal(
      `Its ${pieces.length} pieces leave no room on a sheet with so much free between them`,
      {
        fix: 'Weld it first, which joins triangles that only touch, or ask for a larger picture',
      },
    );
  const { scale, spots } = best;
  const uvs = flat.map(({ mesh }) => new Float32Array(mesh.lightmapUvs!.length));
  pieces.forEach(({ at, vertices, mesh }, i) => {
    const { x, y, turn } = spots[i]!;
    const lies = turned(at, turn, scale);
    const [left, down] = leastOf(lies);
    vertices.forEach((v, k) => {
      uvs[mesh]![v * 2] = lies[k * 2]! - left + x;
      uvs[mesh]![v * 2 + 1] = lies[k * 2 + 1]! - down + y;
    });
  });
  return {
    meshes: flat.map(({ mesh }, i) => {
      const { lightmapUvs: _, tangents: __, ...rest } = mesh;
      return { ...rest, uvs: uvs[i]! } as MeshData;
    }),
    density: scale,
    full: area * scale * scale,
  };
}

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
}
/** All of them on a sheet, or null where they do not fit at that size: each in the lowest place that is free, a hollow in another one as well. */
function packed(
  pieces: readonly Piece[],
  straight: readonly number[],
  scale: number,
  free: number,
): Spot[] | null {
  const all = pieces.map((piece, i) =>
    QUARTERS.map((q) => cellsOf(piece, straight[i]! + (q * Math.PI) / 2, scale, free)),
  );
  /* The longest first, and where that does not go the largest: a long thin ring is best put round what is there, or what is there into it. */
  const long = all.map(([one]) => Math.max(one!.wide, one!.high));
  const large = all.map(([one]) => one!.own.reduce((sum, bits) => sum + bitsIn(bits), 0));
  for (const by of [long, large]) {
    const order = pieces.map((_, i) => i).sort((a, b) => by[b]! - by[a]! || a - b);
    const spots = inOrder(all, order, free);
    if (spots !== null) return spots;
  }
  return null;
}
const bitsIn = (x: number): number => {
  let many = 0;
  for (let left = x; left !== 0; left &= left - 1) many += 1;
  return many;
};
function inOrder(
  all: readonly (readonly Cells[])[],
  order: readonly number[],
  free: number,
): Spot[] | null {
  const taken = new Uint32Array(CELLS * WORDS);
  const out: Spot[] = [];
  for (const i of order) {
    let least = Infinity;
    let [left, down] = [0, 0];
    let which: Cells | null = null;
    for (const one of all[i]!) {
      const found = lowest(taken, one, least);
      if (found === null) continue;
      [left, down] = found;
      [which, least] = [one, down + one.high];
    }
    if (which === null) return null;
    const { own, high, words, turn } = which;
    for (let r = 0; r < high; r++)
      for (let w = 0; w < words; w++) {
        const bits = own[r * words + w]!;
        const at = (down + r) * WORDS + (left >> 5) + w;
        taken[at]! |= bits << (left & 31);
        if ((left & 31) > 0 && (left >> 5) + w + 1 < WORDS)
          taken[at + 1]! |= bits >>> (32 - (left & 31));
      }
    /* Its cells begin with those that stay free round it, and it with what is over of one. */
    const rim = rimOf(free);
    out[i] = { x: (left + rim) / CELLS, y: (down + rim) / CELLS, turn };
  }
  return out;
}
/** Cells that stay free round a piece. */
const rimOf = (free: number): number => Math.ceil(free * CELLS);

/** The lowest place on the sheet where a piece goes, farthest left, or null where its top would be no lower than `least`. */
function lowest(
  taken: Uint32Array,
  { kept, begins, wide, high, words }: Cells,
  least: number,
): readonly [number, number] | null {
  /* The middle row of it is asked first: it is where most places turn out to be taken. */
  const first = high >> 1;
  for (let y = 0; y + high <= CELLS && y + high < least; y++)
    for (let x = 0; x + wide <= CELLS;) {
      const [at, by] = [x >> 5, x & 31];
      let met = -1;
      for (let n = 0; n < high && met < 0; n++) {
        const r = (n + first) % high;
        const row = (y + r) * WORDS + at;
        for (let w = 0; w < words; w++) {
          const bits = kept[r * words + w]!;
          let over = taken[row + w]! & (bits << by);
          let word = at + w;
          if (over === 0 && by > 0 && word + 1 < WORDS) {
            over = taken[row + w + 1]! & (bits >>> (32 - by));
            word += 1;
          }
          if (over === 0) continue;
          /* As long as the stretch of it that lies on a taken cell still does, no place farther right is free. */
          const cell = word * 32 + 31 - Math.clz32(over);
          met = cell - begins[r * wide + cell - x]! + 1;
          break;
        }
      }
      if (met < 0) return [x, y];
      x = met;
    }
  return null;
}

const turned = (at: Float64Array, turn: number, scale: number): Float64Array => {
  const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
  return Float64Array.from(at, (_, i) =>
    i % 2 === 0 ? at[i]! * c - at[i + 1]! * s : at[i - 1]! * s + at[i]! * c,
  );
};
const leastOf = (at: Float64Array): readonly [number, number] => {
  let [x, y] = [Infinity, Infinity];
  for (let i = 0; i < at.length; i += 2) [x, y] = [Math.min(x, at[i]!), Math.min(y, at[i + 1]!)];
  return [x, y];
};

/** The cells a piece touches, and those round it that have to stay free. */
function cellsOf({ at, edges }: Piece, turn: number, scale: number, free: number): Cells {
  const p = turned(at, turn, scale * CELLS);
  const [left, down] = leastOf(p);
  const rim = rimOf(free);
  let [right, up] = [0, 0];
  for (let i = 0; i < p.length; i += 2) {
    p[i] = p[i]! - left + rim;
    p[i + 1] = p[i + 1]! - down + rim;
    [right, up] = [Math.max(right, p[i]!), Math.max(up, p[i + 1]!)];
  }
  const [wide, high] = [Math.floor(right) + 1 + rim, Math.floor(up) + 1 + rim];
  const words = Math.ceil(wide / 32);
  const own = new Uint32Array(high * words);
  const [low, top] = [new Float64Array(high), new Float64Array(high)];
  for (let i = 0; i < edges.length; i += 6) {
    low.fill(Infinity);
    top.fill(-Infinity);
    let [from, to] = [high, 0];
    /* How far a triangle reaches to either side in each row of cells: by its three edges there. */
    for (let k = 0; k < 6; k += 2) {
      let [ax, ay, bx, by] = [
        p[edges[i + k]! * 2]!,
        p[edges[i + k]! * 2 + 1]!,
        p[edges[i + k + 1]! * 2]!,
        p[edges[i + k + 1]! * 2 + 1]!,
      ];
      if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
      const slope = by - ay > 1e-9 ? (bx - ax) / (by - ay) : 0;
      for (let r = Math.floor(ay); r <= Math.floor(by); r++) {
        const x0 = r <= ay ? ax : ax + (r - ay) * slope;
        const x1 = r + 1 >= by ? bx : ax + (r + 1 - ay) * slope;
        low[r] = Math.min(low[r]!, x0, x1);
        top[r] = Math.max(top[r]!, x0, x1);
        [from, to] = [Math.min(from, r), Math.max(to, r)];
      }
    }
    for (let r = from; r <= to; r++)
      for (let c = Math.floor(low[r]!); c <= Math.floor(top[r]!); c++)
        own[r * words + (c >> 5)]! |= 1 << (c & 31);
  }
  const kept = new Uint32Array(own);
  for (let round = 0; round < rim; round++) {
    const was = kept.slice();
    for (let r = 0; r < high; r++)
      for (let w = 0; w < words; w++) {
        let bits = 0;
        for (const q of [r - 1, r, r + 1]) {
          if (q < 0 || q >= high) continue;
          const row = q * words + w;
          const here = was[row]!;
          bits |= here | (here << 1) | (here >>> 1);
          if (w > 0) bits |= was[row - 1]! >>> 31;
          if (w + 1 < words) bits |= was[row + 1]! << 31;
        }
        kept[r * words + w] = bits;
      }
  }
  const begins = new Uint16Array(high * wide);
  for (let r = 0; r < high; r++)
    for (let c = 1; c < wide; c++) {
      const isOn = (kept[r * words + ((c - 1) >> 5)]! >>> ((c - 1) & 31)) & 1;
      begins[r * wide + c] = isOn === 1 ? begins[r * wide + c - 1]! : c;
    }
  return { wide, high, words, own, kept, begins, turn };
}

/** The turn in which a piece takes the least room: with one side of the shape drawn tightly round it level. */
function straightest(at: Float64Array): number {
  const all = Array.from(
    { length: at.length / 2 },
    (_, i) => [at[i * 2]!, at[i * 2 + 1]!] as const,
  ).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: typeof all): (readonly [number, number])[] => {
    const out: (readonly [number, number])[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out.at(-2)!, out.at(-1)!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  const hull = [...half(all), ...half([...all].reverse())];
  let [least, turn] = [Infinity, 0];
  hull.forEach((a, i) => {
    const b = hull[(i + 1) % hull.length]!;
    const by = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [c, s] = [Math.cos(by), Math.sin(by)];
    const [xs, ys] = [hull.map(([x, y]) => x * c - y * s), hull.map(([x, y]) => x * s + y * c)];
    const room = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    if (room < least * (1 - 1e-9)) [least, turn] = [room, by];
  });
  return turn;
}
