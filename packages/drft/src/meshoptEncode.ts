/**
 * Geometry packed the way `EXT_meshopt_compression` carries it: the other side of `meshopt.ts`.
 *
 * **Written here rather than taken from meshoptimizer**, which is MIT and is what its streams were held to
 * while this was written. An encoder from npm is a WebAssembly module every consumer of this package would
 * install, and the editor, which packs a model a person brings in, would have to host it. The format is
 * small enough to write out: a vertex is differences of bytes, a triangle is an edge it shares and a vertex
 * it adds. What that gives up is the later of the two vertex formats, which packs a twentieth smaller and
 * which only readers of `KHR_meshopt_compression` know, and speed, which is spent once, before anybody plays.
 */
import { DrftError } from './drftFormat.ts';
import type { MeshoptMode } from './meshopt.ts';

/** A signed number folded so that the small ones are small: what `unfold` in the reader undoes. */
const fold = (value: number): number => ((value << 1) ^ (value >> 31)) >>> 0;

/** Bytes grown as they are written. Work for a build, so it may allocate. */
class Bytes {
  private data = new Uint8Array(4096);
  length = 0;
  push(value: number): void {
    if (this.length === this.data.length) this.grow(1);
    this.data[this.length++] = value;
  }
  set(bytes: Uint8Array): void {
    if (this.length + bytes.length > this.data.length) this.grow(bytes.length);
    this.data.set(bytes, this.length);
    this.length += bytes.length;
  }
  /** A number of any length, seven bits a byte, the low ones first. */
  number(value: number): void {
    let left = value >>> 0;
    while (left > 127) {
      this.push((left & 127) | 128);
      left >>>= 7;
    }
    this.push(left);
  }
  /** `count` bytes left at zero for `put`, and where they begin. */
  leave(count: number): number {
    const at = this.length;
    for (let i = 0; i < count; i++) this.push(0);
    return at;
  }
  put(at: number, bits: number): void {
    this.data[at] = (this.data[at] as number) | bits;
  }
  finish(): Uint8Array {
    return this.data.slice(0, this.length);
  }
  private grow(by: number): void {
    const next = new Uint8Array(Math.max(this.data.length * 2, this.length + by));
    next.set(this.data.subarray(0, this.length));
    this.data = next;
  }
}

/** `source`, `count` elements of `byteStride` bytes, as the stream `decodeMeshopt` reads back to it. */
export function encodeMeshopt(
  source: Uint8Array,
  view: { readonly mode: MeshoptMode; readonly count: number; readonly byteStride: number },
): Uint8Array {
  const { mode, count, byteStride } = view;
  if (source.length !== count * byteStride) {
    throw new DrftError(
      `meshopt: ${source.length} bytes, and ${count} of ${byteStride} would be ${count * byteStride}`,
    );
  }
  if (mode === 'ATTRIBUTES') {
    if (byteStride % 4 !== 0 || byteStride < 4 || byteStride > 256) {
      throw new DrftError(
        `meshopt: vertices of ${byteStride} bytes, which the format has no form for`,
      );
    }
    return vertices(source, count, byteStride);
  }
  if (byteStride !== 2 && byteStride !== 4) {
    throw new DrftError(`meshopt: indices of ${byteStride} bytes`);
  }
  const at = source.byteOffset;
  const bytes =
    at % byteStride === 0 ? source.buffer : source.buffer.slice(at, at + source.byteLength);
  const from = at % byteStride === 0 ? at : 0;
  const indices =
    byteStride === 2 ? new Uint16Array(bytes, from, count) : new Uint32Array(bytes, from, count);
  return mode === 'TRIANGLES' ? triangles(indices) : sequence(indices);
}

const GROUP = 16;
/** Vertices a block: as many as 8 KB holds, in whole groups, and no more than 256. */
const blockOf = (stride: number): number => Math.min(Math.trunc(8192 / stride) & ~(GROUP - 1), 256);
/** The tail is at least this long, so that a reader loading many bytes at once does not run past the end. */
const TAIL_LEAST = 32;

function vertices(source: Uint8Array, count: number, stride: number): Uint8Array {
  const out = new Bytes();
  out.push(0xa0);
  const most = blockOf(stride);
  const last = source.slice(0, stride);
  if (count === 0) last.fill(0);
  const deltas = new Uint8Array(most);
  for (let first = 0; first < count; first += most) {
    const held = Math.min(count - first, most);
    for (let byte = 0; byte < stride; byte++) {
      deltas.fill(0);
      let before = last[byte] as number;
      for (let i = 0, at = first * stride + byte; i < held; i++, at += stride) {
        const now = source[at] as number;
        const by = ((now - before) << 24) >> 24;
        deltas[i] = (by << 1) ^ (by >> 31);
        before = now;
      }
      last[byte] = before;
      column(out, deltas, Math.ceil(held / GROUP));
    }
  }
  for (let i = stride; i < TAIL_LEAST; i++) out.push(0);
  out.set(source.length === 0 ? new Uint8Array(stride) : source.subarray(0, stride));
  return out.finish();
}

/** One byte of every vertex in a block: how each sixteen are written, and then the sixteens. */
function column(out: Bytes, deltas: Uint8Array, groups: number): void {
  const ways = out.leave(Math.ceil(groups / 4));
  for (let group = 0; group < groups; group++) {
    const way = cheapest(deltas, group * GROUP);
    out.put(ways + (group >> 2), way << ((group & 3) * 2));
    sixteen(out, deltas, group * GROUP, way);
  }
}

/** Which of nothing, two bits, four and eight spends least on these sixteen. */
function cheapest(deltas: Uint8Array, at: number): number {
  let any = 0;
  let over2 = 0;
  let over4 = 0;
  for (let i = at; i < at + GROUP; i++) {
    const value = deltas[i] as number;
    if (value !== 0) any += 1;
    if (value >= 3) over2 += 1;
    if (value >= 15) over4 += 1;
  }
  if (any === 0) return 0;
  const two = 4 + over2;
  const four = 8 + over4;
  if (two <= four && two < GROUP) return 1;
  return four < GROUP ? 2 : 3;
}

function sixteen(out: Bytes, deltas: Uint8Array, at: number, way: number): void {
  if (way === 0) return;
  if (way === 3) {
    out.set(deltas.subarray(at, at + GROUP));
    return;
  }
  const bits = way * 2;
  const whole = (1 << bits) - 1;
  for (let i = 0; i < GROUP; i += 8 / bits) {
    let byte = 0;
    for (let k = 0; k < 8 / bits; k++) {
      byte = (byte << bits) | Math.min(deltas[at + i + k] as number, whole);
    }
    out.push(byte);
  }
  /* All the bits set says the number would not fit, and it is here in full. */
  for (let i = at; i < at + GROUP; i++) {
    if ((deltas[i] as number) >= whole) out.push(deltas[i] as number);
  }
}

/**
 * Triangles, each by an edge of one of the last sixteen and the vertex it adds, so that a good order
 * spends a byte on three indices. A triangle may come back turned, never reversed.
 *
 * Read twice: the pair of codes a triangle with no shared edge needs is a byte of its own unless it is one
 * of fourteen the stream carries, and which fourteen save most is known only at the end.
 */
function triangles(indices: ArrayLike<number>): Uint8Array {
  if (indices.length % 3 !== 0) {
    throw new DrftError(`meshopt: ${indices.length} indices, which are no number of triangles`);
  }
  const uses = new Uint32Array(256);
  writeTriangles(indices, null, uses);
  /* The first place is the pair of two new vertices and stays zero, which is what a strip begins with. */
  const table = new Uint8Array(GROUP);
  const best = [...uses.keys()].filter((code) => code !== 0 && (uses[code] as number) > 0);
  best.sort((a, b) => (uses[b] as number) - (uses[a] as number) || a - b);
  best.slice(0, 13).forEach((code, i) => (table[i + 1] = code));
  return writeTriangles(indices, table, uses);
}

function writeTriangles(
  indices: ArrayLike<number>,
  table: Uint8Array | null,
  uses: Uint32Array,
): Uint8Array {
  const codes = new Uint8Array(indices.length / 3);
  const body = new Bytes();
  const placeOf = new Int8Array(256).fill(-1);
  for (let i = 13; table !== null && i >= 0; i--) placeOf[table[i] as number] = i;
  const edges = new Uint32Array(32).fill(0xffffffff);
  const recent = new Uint32Array(16).fill(0xffffffff);
  let edgeAt = 0;
  let recentAt = 0;
  let next = 0;
  let last = 0;
  const pushEdge = (a: number, b: number): void => {
    edges[edgeAt * 2] = a;
    edges[edgeAt * 2 + 1] = b;
    edgeAt = (edgeAt + 1) & 15;
  };
  const pushVertex = (v: number): void => {
    recent[recentAt] = v;
    recentAt = (recentAt + 1) & 15;
  };
  /** How many vertices ago `v` was pushed, or -1. */
  const ago = (v: number): number => {
    for (let i = 0; i < 16; i++) if (recent[(recentAt - 1 - i) & 15] === v) return i;
    return -1;
  };
  const write = (v: number): void => {
    body.number(fold((v - last) | 0));
    last = v;
  };

  for (let i = 0; i < indices.length; i += 3) {
    const corners = [indices[i], indices[i + 1], indices[i + 2]] as [number, number, number];
    let edge = -1;
    let turn = 0;
    for (let back = 0; back < 15 && edge < 0; back++) {
      const at = ((edgeAt - 1 - back) & 15) * 2;
      for (let t = 0; t < 3; t++) {
        if (edges[at] !== corners[t] || edges[at + 1] !== corners[(t + 1) % 3]) continue;
        edge = back;
        turn = t;
        break;
      }
    }
    if (edge >= 0) {
      const a = corners[turn] as number;
      const b = corners[(turn + 1) % 3] as number;
      const c = corners[(turn + 2) % 3] as number;
      const back = ago(c);
      let third = 15;
      if (c === next) {
        third = 0;
        next += 1;
      } else if (back >= 1 && back < 13) third = back;
      else if (c === last - 1) third = 13;
      else if (c === last + 1) third = 14;
      codes[i / 3] = (edge << 4) | third;
      if (third === 13 || third === 14) last = c;
      else if (third === 15) write(c);
      if (third === 0 || third > 12) pushVertex(c);
      pushEdge(c, b);
      pushEdge(a, c);
      continue;
    }
    /* Turned so that a vertex not seen before comes first, which is the one that costs nothing. */
    turn = corners[1] === next ? 1 : corners[2] === next ? 2 : 0;
    const a = corners[turn] as number;
    const b = corners[(turn + 1) % 3] as number;
    const c = corners[(turn + 2) % 3] as number;
    const fresh = a === next;
    if (fresh) next += 1;
    const which = (v: number): number => {
      const back = ago(v);
      if (v === next) {
        next += 1;
        return 0;
      }
      return back >= 0 && back < 14 ? back + 1 : 15;
    };
    const second = which(b);
    const third = which(c);
    const pair = (second << 4) | third;
    /* A pair naming a number written out is never one of the table's: there 15 is an old vertex. */
    const written = second === 15 || third === 15;
    if (fresh && !written) uses[pair] = (uses[pair] as number) + 1;
    const place = fresh && !written ? (placeOf[pair] as number) : -1;
    if (place >= 0) codes[i / 3] = 0xf0 | place;
    else {
      codes[i / 3] = fresh ? 0xfe : 0xff;
      body.push(pair);
    }
    if (!fresh) write(a);
    if (second === 15) write(b);
    if (third === 15) write(c);
    pushVertex(a);
    if (second === 0 || second === 15) pushVertex(b);
    if (third === 0 || third === 15) pushVertex(c);
    pushEdge(b, a);
    pushEdge(c, b);
    pushEdge(a, c);
  }
  const out = new Bytes();
  out.push(0xe1);
  out.set(codes);
  out.set(body.finish());
  out.set(table ?? new Uint8Array(GROUP));
  return out.finish();
}

/** Indices in no order of triangles: each a difference from the nearer of two kept in hand. */
function sequence(indices: ArrayLike<number>): Uint8Array {
  const out = new Bytes();
  out.push(0xd1);
  const last = [0, 0];
  let hand = 0;
  for (let i = 0; i < indices.length; i++) {
    const value = indices[i] as number;
    const near = Math.abs(value - (last[hand] as number));
    /* Changing hands only for a real jump, so that a run stays in the one it began in. */
    if (near >= 30 && Math.abs(value - (last[hand ^ 1] as number)) < near) hand ^= 1;
    const by = fold((value - (last[hand] as number)) | 0);
    if (by >= 2 ** 31) throw new DrftError(`meshopt: index ${value} is too far from the last`);
    out.number(((by << 1) | hand) >>> 0);
    last[hand] = value;
  }
  /* Four more than it needs, for a reader that loads a whole word at once. */
  for (let i = 0; i < 4; i++) out.push(0);
  return out.finish();
}
