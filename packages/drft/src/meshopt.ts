/**
 * Geometry packed by meshoptimizer, as `EXT_meshopt_compression` and `KHR_meshopt_compression` carry it
 * in a glTF: a buffer view's bytes back to what they were.
 *
 * **Written here rather than taken as WebAssembly**, so a model opens with nothing to host, to allow in a
 * page's security policy or to wait for. What that gives up is speed, a sixth of the compiled one's at
 * worst: a character of 300,000 vertices is 60 ms of it, once a load, and a bake spends it for good.
 *
 * Three codecs, each a stream of small differences, and four filters over what the first of them gives.
 * The bit layouts are the extension's own; `meshopt.test.ts` holds them to streams its encoder wrote.
 */
import { DrftError } from './drftFormat.ts';

/** What a compressed view holds, by the extension's names: vertices, triangles, or any other indices. */
export type MeshoptMode = 'ATTRIBUTES' | 'TRIANGLES' | 'INDICES';
/** What is done to vertices once they are decoded, by the extension's names. */
export type MeshoptFilter = 'NONE' | 'OCTAHEDRAL' | 'QUATERNION' | 'EXPONENTIAL' | 'COLOR';

/** A compressed view, as the extension states it. */
export interface MeshoptView {
  readonly mode: MeshoptMode;
  readonly filter?: MeshoptFilter;
  readonly count: number;
  readonly byteStride: number;
}

const refuse = (why: string): never => {
  throw new DrftError(`meshopt: ${why}`);
};

/** `source` decoded into the `count * byteStride` bytes it stands for. */
export function decodeMeshopt(source: Uint8Array, view: MeshoptView): Uint8Array {
  const { mode, count, byteStride, filter = 'NONE' } = view;
  const out = new Uint8Array(count * byteStride);
  if (mode === 'ATTRIBUTES') {
    if (byteStride % 4 !== 0 || byteStride < 4 || byteStride > 256) {
      refuse(`a stride of ${byteStride} bytes, which its vertices never have`);
    }
    attributes(source, count, byteStride, out);
    if (filter !== 'NONE') unfilter(filter, out, count, byteStride);
    return out;
  }
  if (byteStride !== 2 && byteStride !== 4) refuse(`indices of ${byteStride} bytes`);
  const indices = new Uint32Array(count);
  if (mode === 'TRIANGLES') triangles(source, indices);
  else if (mode === 'INDICES') sequence(source, indices);
  else refuse(`a mode it does not name, ${String(mode)}`);
  if (byteStride === 4) out.set(new Uint8Array(indices.buffer));
  else new Uint16Array(out.buffer).set(indices);
  return out;
}

/** A signed number folded so that the small ones are small: 0, −1, 1, −2, 2 for 0, 1, 2, 3, 4. */
const unfold = (value: number): number => (value >>> 1) ^ -(value & 1);

/** Vertices go through 8 KB of them at a time, and no more than this many. */
const BLOCK_BYTES = 8192;
const BLOCK_MOST = 256;
const GROUP = 16;
/** Bits a difference takes in a group of version 1, by the two bits that head it, for each of its two ways. */
const WIDTHS = [
  [0, 1, 2, 4],
  [1, 2, 4, 8],
] as const;

/**
 * Vertices: each byte of the stride a stream of its own, sixteen differences a group, the differences too
 * wide for their group's bits written whole after it.
 */
function attributes(source: Uint8Array, count: number, stride: number, out: Uint8Array): void {
  const version = (source[0] ?? 0) & 0x0f;
  if ((source[0] ?? 0) >> 4 !== 0xa || version > 1) refuse('these are not its vertices');
  const tail = source.length - stride - (version === 0 ? 0 : stride / 4);
  if (tail < 1) refuse('the vertices end before they begin');
  /* What the first vertex is a difference from, and in version 1 how each four bytes are differenced. */
  const last = source.slice(tail, tail + stride);
  const channels = version === 0 ? null : source.subarray(tail + stride);
  const most = Math.min(Math.trunc(BLOCK_BYTES / stride) & ~(GROUP - 1), BLOCK_MOST);
  const deltas = new Uint8Array(most * stride);
  let at = 1;
  if (version === 0) {
    for (let first = 0; first < count; first += most) {
      const held = Math.min(count - first, most);
      for (let byte = 0; byte < stride; byte++) {
        at = column(source, at, tail, last, byte, out, first * stride + byte, stride, held);
      }
    }
    return;
  }
  for (let first = 0; first < count; first += most) {
    const held = Math.min(count - first, most);
    const groups = Math.ceil(held / GROUP);
    const control = at;
    at += stride / 4;
    deltas.fill(0);
    for (let byte = 0; byte < stride; byte++) {
      const base = byte * most;
      const how = ((source[control + (byte >> 2)] as number) >> ((byte & 3) * 2)) & 3;
      if (how === 2) continue;
      if (how === 3) {
        deltas.set(source.subarray(at, at + held), base);
        at += held;
        continue;
      }
      const widths = WIDTHS[how] as readonly number[];
      const heads = at;
      at += Math.ceil(groups / 4);
      for (let group = 0; group < groups; group++) {
        const bits = widths[((source[heads + (group >> 2)] as number) >> ((group & 3) * 2)) & 3];
        at = differences(source, at, bits as number, deltas, base + group * GROUP);
        if (at > tail) refuse('the vertices run past their end');
      }
    }
    for (let k = 0; k < stride; k += 4) {
      const channel = (channels as Uint8Array)[k >> 2] as number;
      const into = first * stride + k;
      if ((channel & 3) === 0) bytesOn(last, deltas, k, most, out, into, stride, held);
      else if ((channel & 3) === 1) shortsOn(last, deltas, k, most, out, into, stride, held);
      else if ((channel & 3) === 2) {
        wordsOn(last, deltas, k, most, out, into, stride, held, channel >> 4);
      } else refuse('a channel differenced in a way it does not name');
    }
  }
}

/**
 * One byte of every vertex in a block, version 0's way, straight into its place: each a difference from the
 * vertex before. Where the stream stands after it.
 *
 * Read and summed in one pass over the stream, where the later version needs its differences gathered
 * first. A byte that never changes is most of a file of floats that share a power, so sixteen of nothing
 * cost sixteen writes, and none at all where what would be written is the zero that is there.
 */
function column(
  source: Uint8Array,
  from: number,
  tail: number,
  last: Uint8Array,
  byte: number,
  out: Uint8Array,
  into: number,
  stride: number,
  held: number,
): number {
  const groups = Math.ceil(held / GROUP);
  let at = from + Math.ceil(groups / 4);
  let now = last[byte] as number;
  let to = into;
  for (let group = 0; group < groups; group++) {
    const way = ((source[from + (group >> 2)] as number) >> ((group & 3) * 2)) & 3;
    const many = Math.min(held - group * GROUP, GROUP);
    const end = to + many * stride;
    if (way === 0) {
      if (now === 0) to = end;
      else for (; to < end; to += stride) out[to] = now;
      continue;
    }
    if (way === 3) {
      for (let i = at; to < end; i++, to += stride) {
        const delta = source[i] as number;
        now = (now + ((delta >>> 1) ^ -(delta & 1))) & 255;
        out[to] = now;
      }
      at += GROUP;
    } else {
      const bits = way * 2;
      const whole = (1 << bits) - 1;
      let packed = at;
      at += GROUP / (8 / bits);
      /* Past the sixteen a block holds fewer of, so that what would not fit is counted all the same. */
      for (let i = 0; i < GROUP; packed++) {
        const eight = source[packed] as number;
        for (let shift = 8 - bits; shift >= 0; shift -= bits, i++) {
          let delta = (eight >> shift) & whole;
          if (delta === whole) delta = source[at++] as number;
          if (to >= end) continue;
          now = (now + ((delta >>> 1) ^ -(delta & 1))) & 255;
          out[to] = now;
          to += stride;
        }
      }
    }
  }
  if (at > tail) refuse('the vertices run past their end');
  last[byte] = now;
  return at;
}

/** Sixteen differences of `bits` each into `deltas`, and where the stream stands after them. */
function differences(
  source: Uint8Array,
  from: number,
  bits: number,
  deltas: Uint8Array,
  into: number,
): number {
  if (bits === 0) return from;
  if (bits === 8) {
    deltas.set(source.subarray(from, from + GROUP), into);
    return from + GROUP;
  }
  /* All the bits set says the number would not fit, and is written whole after the group. */
  const whole = (1 << bits) - 1;
  const each = 8 / bits;
  let after = from + GROUP / each;
  for (let i = 0; i < GROUP; i++) {
    const packed = source[from + Math.trunc(i / each)] as number;
    /* One bit a number is read from the low end of its byte, and two or four from the high. */
    const shift = bits === 1 ? i & 7 : 8 - bits * ((i % each) + 1);
    const small = (packed >> shift) & whole;
    deltas[into + i] = small === whole ? (source[after++] as number) : small;
  }
  return after;
}

/*
 * Four bytes of every vertex in a block, each moved on from the vertex before by its difference: one
 * function for each way a channel may be differenced, so that each loop is nothing but its arithmetic.
 * `last` is the vertex before, and is left as the block's last one.
 */

/** Each byte by itself. */
function bytesOn(
  last: Uint8Array,
  deltas: Uint8Array,
  k: number,
  most: number,
  out: Uint8Array,
  into: number,
  stride: number,
  held: number,
): void {
  for (let b = 0; b < 4; b++) {
    let now = last[k + b] as number;
    const column = (k + b) * most;
    for (let i = 0, at = into + b; i < held; i++, at += stride) {
      const delta = deltas[column + i] as number;
      now = (now + ((delta >>> 1) ^ -(delta & 1))) & 255;
      out[at] = now;
    }
    last[k + b] = now;
  }
}

/** Two numbers of two bytes. */
function shortsOn(
  last: Uint8Array,
  deltas: Uint8Array,
  k: number,
  most: number,
  out: Uint8Array,
  into: number,
  stride: number,
  held: number,
): void {
  for (let b = 0; b < 4; b += 2) {
    let now = (last[k + b] as number) | ((last[k + b + 1] as number) << 8);
    const low = (k + b) * most;
    const high = low + most;
    for (let i = 0, at = into + b; i < held; i++, at += stride) {
      const delta = (deltas[low + i] as number) | ((deltas[high + i] as number) << 8);
      now = (now + ((delta >>> 1) ^ -(delta & 1))) & 65535;
      out[at] = now;
      out[at + 1] = now >> 8;
    }
    last[k + b] = now;
    last[k + b + 1] = now >> 8;
  }
}

/** One of four, turned and then exclusive-ored: how a float differs from the one before it. */
function wordsOn(
  last: Uint8Array,
  deltas: Uint8Array,
  k: number,
  most: number,
  out: Uint8Array,
  into: number,
  stride: number,
  held: number,
  turn: number,
): void {
  const column = k * most;
  let now = 0;
  for (let b = 0; b < 4; b++) now |= (last[k + b] as number) << (b * 8);
  for (let i = 0, at = into; i < held; i++, at += stride) {
    const word =
      (deltas[column + i] as number) |
      ((deltas[column + most + i] as number) << 8) |
      ((deltas[column + 2 * most + i] as number) << 16) |
      ((deltas[column + 3 * most + i] as number) << 24);
    now ^= (word >>> turn) | (word << (32 - turn));
    out[at] = now;
    out[at + 1] = now >> 8;
    out[at + 2] = now >> 16;
    out[at + 3] = now >> 24;
  }
  for (let b = 0; b < 4; b++) last[k + b] = now >> (b * 8);
}

/** A number of any length, seven bits a byte, the low ones first. */
class Numbers {
  private readonly source: Uint8Array;
  at: number;
  constructor(source: Uint8Array, at: number) {
    this.source = source;
    this.at = at;
  }
  next(): number {
    let value = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const byte = this.source[this.at++];
      if (byte === undefined) return refuse('the indices run past their end');
      value |= (byte & 0x7f) << shift;
      if (byte < 0x80) return value >>> 0;
    }
    return refuse('an index of more than thirty-two bits');
  }
}

/**
 * Triangles: each by the edge it shares with one of the last sixteen and a vertex among the last few, so a
 * byte is nearly always enough for three indices.
 */
function triangles(source: Uint8Array, out: Uint32Array): void {
  if (source[0] !== 0xe1) refuse('these are not its triangles');
  if (out.length % 3 !== 0) refuse(`${out.length} indices, which are no number of triangles`);
  if (source.length < 17 + out.length / 3) refuse('the triangles end before they should');
  const codes = 1;
  const numbers = new Numbers(source, codes + out.length / 3);
  const table = source.length - 16;
  /* The last sixteen edges, two vertices each, and the last sixteen vertices, round and round. */
  const edges = new Uint32Array(32);
  const recent = new Uint32Array(16);
  let edgeAt = 0;
  let recentAt = 0;
  let next = 0;
  let last = 0;

  for (let i = 0; i < out.length; i += 3) {
    const code = source[codes + i / 3] as number;
    const third = code & 15;
    let a: number;
    let b: number;
    let c: number;
    if (code < 0xf0) {
      const at = ((edgeAt - 1 - (code >> 4)) & 15) * 2;
      a = edges[at] as number;
      b = edges[at + 1] as number;
      if (third !== 0 && third < 13) c = recent[(recentAt - 1 - third) & 15] as number;
      else {
        if (third === 0) c = next++;
        else if (third === 15) c = last = (last + unfold(numbers.next())) >>> 0;
        else c = last = (last + (third === 13 ? -1 : 1)) >>> 0;
        recent[recentAt] = c;
        recentAt = (recentAt + 1) & 15;
      }
    } else {
      const written = third >= 14;
      const aux = written ? (source[numbers.at++] as number) : (source[table + third] as number);
      if (written && aux === 0) next = 0;
      const second = aux >> 4;
      const last3 = aux & 15;
      a = third === 15 ? (last = (last + unfold(numbers.next())) >>> 0) : next++;
      /* 15 is a number written out only where the pair is written out too, and an old vertex otherwise. */
      if (second === 0) b = next++;
      else if (second === 15 && written) b = last = (last + unfold(numbers.next())) >>> 0;
      else b = recent[(recentAt - second) & 15] as number;
      if (last3 === 0) c = next++;
      else if (last3 === 15 && written) c = last = (last + unfold(numbers.next())) >>> 0;
      else c = recent[(recentAt - last3) & 15] as number;
      recent[recentAt] = a;
      recentAt = (recentAt + 1) & 15;
      if (second === 0 || (second === 15 && written)) {
        recent[recentAt] = b;
        recentAt = (recentAt + 1) & 15;
      }
      if (last3 === 0 || (last3 === 15 && written)) {
        recent[recentAt] = c;
        recentAt = (recentAt + 1) & 15;
      }
      edges[edgeAt * 2] = b;
      edges[edgeAt * 2 + 1] = a;
      edgeAt = (edgeAt + 1) & 15;
    }
    edges[edgeAt * 2] = c;
    edges[edgeAt * 2 + 1] = b;
    edgeAt = (edgeAt + 1) & 15;
    edges[edgeAt * 2] = a;
    edges[edgeAt * 2 + 1] = c;
    edgeAt = (edgeAt + 1) & 15;
    out[i] = a;
    out[i + 1] = b;
    out[i + 2] = c;
  }
}

/** Indices in no order of triangles: each a difference from one of two it keeps in hand. */
function sequence(source: Uint8Array, out: Uint32Array): void {
  if (source[0] !== 0xd1) refuse('these are not its indices');
  const numbers = new Numbers(source, 1);
  const last = new Uint32Array(2);
  for (let i = 0; i < out.length; i++) {
    const value = numbers.next();
    const which = value & 1;
    last[which] = (last[which] as number) + unfold(value >>> 1);
    out[i] = last[which] as number;
  }
}

/** What a vertex's numbers were rearranged into to pack better, put back, in place. */
function unfilter(filter: MeshoptFilter, out: Uint8Array, count: number, stride: number): void {
  const { buffer } = out;
  if (filter === 'OCTAHEDRAL') {
    if (stride !== 4 && stride !== 8) refuse(`directions of ${stride} bytes`);
    octahedral(
      stride === 4 ? new Int8Array(buffer) : new Int16Array(buffer),
      stride === 4 ? 127 : 32767,
    );
  } else if (filter === 'QUATERNION') {
    if (stride !== 8) refuse(`rotations of ${stride} bytes`);
    quaternions(new Int16Array(buffer));
  } else if (filter === 'EXPONENTIAL') {
    const words = new Int32Array(buffer);
    const floats = new Float32Array(buffer);
    /* Twenty-four signed bits of number and eight of power: a float that shares its power packs well. */
    const many = (count * stride) / 4;
    for (let i = 0; i < many; i++) {
      const word = words[i] as number;
      floats[i] = ((word << 8) >> 8) * (POWERS[word >>> 24] as number);
    }
  } else if (filter === 'COLOR') {
    if (stride !== 4 && stride !== 8) refuse(`colours of ${stride} bytes`);
    colours(stride === 4 ? new Uint8Array(buffer) : new Uint16Array(buffer), stride === 4 ? 8 : 16);
  } else refuse(`a filter it does not name, ${String(filter)}`);
}

/**
 * Two to each power a signed byte holds, by the byte. Looked up, since raising two to a power for every
 * number was two thirds of opening a file packed this way.
 */
const POWERS = /* @__PURE__ */ Float64Array.from(
  { length: 256 },
  (_, byte) => 2 ** ((byte << 24) >> 24),
);

/** Two components of a unit vector folded onto a square, and the third component's scale. */
function octahedral(v: Int8Array | Int16Array, most: number): void {
  for (let i = 0; i < v.length; i += 4) {
    const one = v[i + 2] as number;
    let x = (v[i] as number) / one;
    let y = (v[i + 1] as number) / one;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      x += x > 0 ? z : -z;
      y += y > 0 ? z : -z;
    }
    const scale = most / Math.sqrt(x * x + y * y + z * z);
    /* Rounded by adding a half and cutting, above nought: `Math.round`'s answer in a third of its time. */
    v[i] = ((x * scale + 32768.5) | 0) - 32768;
    v[i + 1] = ((y * scale + 32768.5) | 0) - 32768;
    v[i + 2] = ((z * scale + 32768.5) | 0) - 32768;
  }
}

/** Three components of a rotation, the largest left out, with which one it was in the fourth's low bits. */
function quaternions(v: Int16Array): void {
  for (let i = 0; i < v.length; i += 4) {
    const word = v[i + 3] as number;
    const which = word & 3;
    const scale = Math.SQRT1_2 / (word | 3);
    const x = (v[i] as number) * scale;
    const y = (v[i + 1] as number) * scale;
    const z = (v[i + 2] as number) * scale;
    const w = Math.sqrt(Math.max(1 - x * x - y * y - z * z, 0));
    v[i + ((which + 1) & 3)] = Math.round(x * 32767);
    v[i + ((which + 2) & 3)] = Math.round(y * 32767);
    v[i + ((which + 3) & 3)] = Math.round(z * 32767);
    v[i + which] = Math.round(w * 32767);
  }
}

/** A colour as lightness and two differences, its alpha carrying how many bits the others were kept in. */
function colours(v: Uint8Array | Uint16Array, bits: number): void {
  const signed = bits === 8 ? new Int8Array(v.buffer) : new Int16Array(v.buffer);
  const most = 2 ** bits - 1;
  for (let i = 0; i < v.length; i += 4) {
    const y = v[i] as number;
    const co = signed[i + 1] as number;
    const cg = signed[i + 2] as number;
    const packed = v[i + 3] as number;
    /* The top bit set in alpha is where its own number begins, so it says the scale of all four. */
    const high = 31 - Math.clz32(packed);
    const scale = most / (2 ** (high + 1) - 1);
    const alpha = ((packed << 1) & (2 ** (high + 1) - 1)) | (packed & 1);
    const clampTo = (value: number): number =>
      Math.min(Math.max(Math.round(value * scale), 0), most);
    v[i] = clampTo(y + co - cg);
    v[i + 1] = clampTo(y + cg);
    v[i + 2] = clampTo(y - co - cg);
    v[i + 3] = clampTo(alpha);
  }
}
