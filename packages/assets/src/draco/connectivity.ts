/**
 * Which corners of a Draco mesh are joined, read the way it was taken apart: face by face, each named by
 * how it touched what was left of the mesh. Edgebreaker, in both of the forms its encoder writes.
 *
 * Built backwards, as the faces were written: the last one taken is the first one put back, and each that
 * follows is glued to the edge on top of a stack of open ones.
 */
import { BitCoder, Bits, readSymbols, refuse, type DracoReader } from './bits.ts';
import {
  CornerTable,
  NONE,
  SeamedCorners,
  beforeOf,
  nextOf,
  swingLeft,
  swingRight,
} from './corners.ts';

/* How a face meets the rest: it closes a fan, splits the mesh in two, has an open edge to its left or its
   right, or stands alone. */
const C = 0;
const S = 1;
const L = 3;
const R = 5;
const E = 7;
/** The same five where they are numbered by how often they come up. */
const NUMBERED = [C, S, L, R, E] as const;

interface Traversal {
  symbol(): number;
  /** A face was just put back, and this is its corner on the edge to glue to next. */
  arrived(corner: number): void;
  merged(into: number, from: number): void;
}

/** Each symbol written out in one bit or three. */
class Plain implements Traversal {
  private readonly bits: Bits;
  constructor(reader: DracoReader) {
    this.bits = new Bits(reader.run(reader.varint()));
  }
  symbol(): number {
    return this.bits.read(1) === 0 ? C : (this.bits.read(2) << 1) | 1;
  }
  arrived(): void {}
  merged(): void {}
}

/** Each symbol among those that came up where a vertex had as many faces as this one has. */
class ByValence implements Traversal {
  private readonly contexts: { symbols: Uint32Array; left: number }[] = [];
  private readonly valences: Int32Array;
  private context = NONE;
  private last = E;

  constructor(
    reader: DracoReader,
    vertices: number,
    private readonly mesh: () => CornerTable,
  ) {
    this.valences = new Int32Array(vertices);
    for (let i = 0; i < 6; i++) {
      const count = reader.varint();
      const symbols = count > 0 ? readSymbols(reader, count, 1) : new Uint32Array(0);
      this.contexts.push({ symbols, left: count });
    }
  }
  symbol(): number {
    if (this.context === NONE) return (this.last = E);
    const held = this.contexts[this.context];
    const which = held === undefined ? undefined : NUMBERED[held.symbols[--held.left] ?? NONE];
    return (this.last = which ?? refuse('a face joined in no way there is'));
  }
  arrived(corner: number): void {
    const mesh = this.mesh();
    const at = mesh.vertexOf(corner);
    const next = mesh.vertexOf(nextOf(corner));
    const before = mesh.vertexOf(beforeOf(corner));
    const [a, b, c] = this.last === R ? [1, 1, 2] : this.last === L ? [1, 2, 1] : [2, 2, 2];
    if (this.last === C || this.last === S) {
      this.add(next, 1);
      this.add(before, 1);
    } else {
      this.add(at, a as number);
      this.add(next, b as number);
      this.add(before, c as number);
    }
    this.context = Math.min(Math.max(this.valences[next] as number, 2), 7) - 2;
  }
  merged(into: number, from: number): void {
    this.add(into, this.valences[from] as number);
  }
  private add(vertex: number, by: number): void {
    this.valences[vertex] = (this.valences[vertex] as number) + by;
  }
}

/** A mesh put back together: its faces, its seams, and which point each corner is. */
export interface Connectivity {
  readonly mesh: CornerTable;
  /** The mesh as each attribute with seams of its own sees it. */
  readonly seamed: readonly SeamedCorners[];
  /** The point at each corner. A point is a vertex, or one side of a vertex a seam runs through. */
  readonly points: Uint32Array;
  readonly pointCount: number;
}

/** Faces written as their points and no more. */
export function readSequential(reader: DracoReader): { points: Uint32Array; pointCount: number } {
  const faces = reader.varint();
  const pointCount = reader.varint();
  const count = faces * 3;
  if (count > 2 ** 31) refuse(`${faces} faces`);
  if (reader.u8() === 0) {
    const points = readSymbols(reader, count, 1);
    let last = 0;
    for (let i = 0; i < count; i++) {
      const value = points[i] as number;
      last += (value & 1) === 0 ? value >>> 1 : -(value >>> 1);
      points[i] = last;
    }
    return { points, pointCount };
  }
  const points = new Uint32Array(count);
  const one =
    pointCount < 256
      ? () => reader.u8()
      : pointCount < 65536
        ? () => reader.u16()
        : pointCount < 2 ** 21
          ? () => reader.varint()
          : () => reader.u32();
  for (let i = 0; i < count; i++) points[i] = one();
  return { points, pointCount };
}

export function readEdgebreaker(reader: DracoReader): Connectivity {
  const form = reader.u8();
  const encoded = reader.varint();
  const faces = reader.varint();
  const attributes = reader.u8();
  const symbols = reader.varint();
  /* Each split adds a vertex that is merged away again, so there is room for them all at once. */
  const most = encoded + reader.varint();
  const splits = readSplits(reader);
  if (faces > 2 ** 29 || symbols > faces) refuse(`${faces} faces by ${symbols} symbols`);

  const mesh = new CornerTable(faces, most);
  let walk: Traversal | null = null;
  if (form === 0) walk = new Plain(reader);
  else if (form !== 2) refuse(`a way through a mesh it does not name, ${form}`);
  const starts = new BitCoder(reader);
  const seams = Array.from({ length: attributes }, () => new BitCoder(reader));
  walk ??= new ByValence(reader, most, () => mesh);

  const inside = new Uint8Array(most);
  const made = glue(mesh, walk, symbols, splits, inside, starts, attributes === 0);
  if (made !== faces) refuse(`${made} faces where it has ${faces}`);

  const cuts = Array.from({ length: attributes }, (): number[] => []);
  for (let face = 0; face < mesh.corners; face += 3) {
    for (const corner of [face, face + 1, face + 2]) {
      const across = mesh.across(corner);
      /* An edge is asked about once, from the first of its faces; a border is a seam to everybody. */
      if (across !== NONE && Math.trunc(across / 3) < face / 3) continue;
      cuts.forEach((cut, i) => {
        if (across === NONE || (seams[i] as BitCoder).next()) cut.push(corner);
      });
    }
  }
  const seamed = cuts.map((cut) => new SeamedCorners(mesh, cut));
  return { mesh, seamed, ...pointsOf(mesh, seamed, inside) };
}

/** Where taking the mesh apart came back to a part it had left, and by which edge. */
interface Split {
  readonly source: number;
  readonly split: number;
  readonly right: boolean;
}

function readSplits(reader: DracoReader): Split[] {
  const count = reader.varint();
  const pairs: { source: number; split: number }[] = [];
  let last = 0;
  for (let i = 0; i < count; i++) {
    last += reader.varint();
    pairs.push({ source: last, split: last - reader.varint() });
  }
  const bits = new Bits(reader.bytes.subarray(reader.at));
  const out = pairs.map((pair) => ({ ...pair, right: bits.read(1) === 1 }));
  reader.at += bits.used;
  return out;
}

/** Put every face back, and answer how many there were. */
function glue(
  mesh: CornerTable,
  walk: Traversal,
  symbols: number,
  splits: Split[],
  inside: Uint8Array,
  starts: BitCoder,
  tidy: boolean,
): number {
  const open: number[] = [];
  /* An open edge kept for the symbol that will glue to it, by that symbol's place. */
  const kept = new Map<number, number>();
  const gone: number[] = [];
  const free = (corner: number): number =>
    corner === NONE || mesh.across(corner) !== NONE ? refuse('a face glued where one is') : corner;
  let corner = 0;

  for (let i = 0; i < symbols; i++, corner += 3) {
    const symbol = walk.symbol();
    if (symbol === C) {
      const a = free(open.at(-1) ?? NONE);
      const centre = mesh.vertexOf(nextOf(a));
      const b = free(nextOf(mesh.leftmostOf(centre)));
      if (a === b) refuse('a face glued to itself');
      const before = mesh.vertexOf(beforeOf(a));
      mesh.join(a, corner + 1);
      mesh.join(b, corner + 2);
      mesh.put(corner, centre);
      mesh.put(corner + 1, mesh.vertexOf(nextOf(b)));
      mesh.put(corner + 2, before);
      mesh.setLeftmost(before, corner + 2);
      inside[centre] = 1;
      open[open.length - 1] = corner;
    } else if (symbol === L || symbol === R) {
      const a = free(open.at(-1) ?? NONE);
      const [tip, left, right] =
        symbol === R ? [corner + 2, corner + 1, corner] : [corner + 1, corner, corner + 2];
      mesh.join(tip, a);
      const vertex = mesh.add();
      if (vertex === NONE) refuse('more vertices than it has');
      mesh.put(tip, vertex);
      mesh.setLeftmost(vertex, tip);
      const before = mesh.vertexOf(beforeOf(a));
      mesh.put(right, before);
      mesh.setLeftmost(before, right);
      mesh.put(left, mesh.vertexOf(nextOf(a)));
      open[open.length - 1] = corner;
    } else if (symbol === S) {
      const b = free(open.pop() ?? NONE);
      const held = kept.get(i);
      if (held !== undefined) open.push(held);
      const a = free(open.at(-1) ?? NONE);
      if (a === b) refuse('a face glued to itself');
      mesh.join(a, corner + 2);
      mesh.join(b, corner + 1);
      const into = mesh.vertexOf(beforeOf(a));
      mesh.put(corner, into);
      mesh.put(corner + 1, mesh.vertexOf(nextOf(a)));
      const before = mesh.vertexOf(beforeOf(b));
      mesh.put(corner + 2, before);
      mesh.setLeftmost(before, corner + 2);
      /* The two sides of the split meet at a vertex each thought its own. */
      const first = nextOf(b);
      const from = mesh.vertexOf(first);
      walk.merged(into, from);
      mesh.setLeftmost(into, mesh.leftmostOf(from));
      for (let at = first; at !== NONE;) {
        mesh.put(at, into);
        at = swingLeft(mesh, at);
        if (at === first) refuse('a vertex with no end to it');
      }
      mesh.setLeftmost(from, NONE);
      if (tidy) gone.push(from);
      open[open.length - 1] = corner;
    } else {
      for (let k = 0; k < 3; k++) {
        const vertex = mesh.add();
        if (vertex === NONE) refuse('more vertices than it has');
        mesh.put(corner + k, vertex);
        mesh.setLeftmost(vertex, corner + k);
      }
      open.push(corner);
    }
    walk.arrived(open.at(-1) as number);
    if (symbol === C || symbol === S) continue;
    const written = symbols - i - 1;
    for (let last = splits.at(-1); last?.source === written; last = splits.at(-1)) {
      splits.pop();
      const top = open.at(-1) as number;
      kept.set(symbols - last.split - 1, last.right ? nextOf(top) : beforeOf(top));
    }
  }

  /* What is left open is closed by a face inside the mesh, or is a border and stays. */
  for (let a = open.pop(); a !== undefined; a = open.pop()) {
    if (!starts.next()) continue;
    if (corner + 3 > mesh.corners) refuse('more faces than it has');
    const n = mesh.vertexOf(nextOf(free(a)));
    const b = free(nextOf(mesh.leftmostOf(n)));
    const x = mesh.vertexOf(nextOf(b));
    const c = free(nextOf(mesh.leftmostOf(x)));
    const p = mesh.vertexOf(nextOf(c));
    mesh.join(corner, a);
    mesh.join(corner + 1, b);
    mesh.join(corner + 2, c);
    [x, p, n].forEach((vertex, k) => {
      mesh.put(corner + k, vertex);
      inside[vertex] = 1;
    });
    corner += 3;
  }
  fill(mesh, gone, inside);
  return corner / 3;
}

/** Move the last vertices into the places the merged ones left, so that every number below the count is one. */
function fill(mesh: CornerTable, gone: readonly number[], inside: Uint8Array): void {
  for (const empty of gone) {
    while (mesh.vertices > 0 && mesh.leftmostOf(mesh.vertices - 1) === NONE) mesh.vertices--;
    const last = mesh.vertices - 1;
    if (last < empty) continue;
    const first = mesh.leftmostOf(last);
    for (let at = first; at !== NONE;) {
      mesh.put(at, empty);
      at = swingRight(mesh, at);
      if (at === first) break;
    }
    mesh.setLeftmost(empty, first);
    mesh.setLeftmost(last, NONE);
    inside[empty] = inside[last] as number;
    inside[last] = 0;
    mesh.vertices--;
  }
}

/** Give each vertex a point, and each side of one a seam runs through a point of its own. */
function pointsOf(
  mesh: CornerTable,
  seamed: readonly SeamedCorners[],
  inside: Uint8Array,
): { points: Uint32Array; pointCount: number } {
  const points = new Uint32Array(mesh.corners);
  if (seamed.length === 0) {
    for (let corner = 0; corner < mesh.corners; corner++) points[corner] = mesh.vertexOf(corner);
    return { points, pointCount: mesh.vertices };
  }
  let pointCount = 0;
  for (let v = 0; v < mesh.vertices; v++) {
    const corner = mesh.leftmostOf(v);
    if (corner === NONE) continue;
    const first = inside[v] === 1 ? firstSide(mesh, seamed, corner) : corner;
    points[first] = pointCount++;
    let before = first;
    for (let at = swingRight(mesh, first); at !== NONE && at !== first; at = swingRight(mesh, at)) {
      const crossed = seamed.some((each) => each.vertexOf(at) !== each.vertexOf(before));
      points[at] = crossed ? pointCount++ : (points[before] as number);
      before = at;
    }
  }
  return { points, pointCount };
}

/** Round a vertex with no border, the first corner past a seam: a walk from it meets no side twice. */
function firstSide(mesh: CornerTable, seamed: readonly SeamedCorners[], corner: number): number {
  for (const each of seamed) {
    if (!each.touchesCut(corner)) continue;
    const mine = each.vertexOf(corner);
    for (let at = swingRight(mesh, corner); at !== corner; at = swingRight(mesh, at)) {
      if (at === NONE) return refuse('a border where there is none');
      if (each.vertexOf(at) !== mine) return at;
    }
  }
  return corner;
}
