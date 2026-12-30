/**
 * `MSHQ`: a mesh stored in the bytes its data needs, decoded on read into the same `MeshData` a
 * `MESH` gives. Added in 1.18.
 *
 * **Why a second mesh chunk rather than a flag in `MESH`.** `MESH`'s reserved word must be ignored
 * by readers (§4.4 rule 6), so a flag there would let an older reader read 16-bit numbers as floats
 * and draw noise without a word. A new FourCC, marked required, makes that reader refuse by name.
 *
 * **One encoding per attribute, chosen from what the data allows:**
 * - constant, when every vertex carries one value: a bought scene's colour and emissive, 16 bytes a
 *   vertex of nothing;
 * - 16 bits over the attribute's own range, for positions, UVs, scalars and weights: half a step of
 *   error, 0.27 mm across 36 m;
 * - octahedral in two 16-bit numbers, for unit normals, and for unit tangents with the handedness
 *   in a sign byte: within 5e-5 rad, 0.003°, measured over the sphere;
 * - raw floats, where exactness is the contract (joints) or where a "direction" is not unit length
 *   and an octahedral code would bend it into one: data already malformed is carried as it came.
 *
 * Since 1.31, and only for a writer that was told how exact it has to be (`Precision`), since a reader before it refuses them:
 * - whole numbers of a byte each, for joints;
 * - steps: a whole count of a power of two from the least one there is, so two meshes that share an edge move it alike;
 * - octahedral in fewer than sixteen bits, which leaves high bytes that pack to nothing.
 *
 * Indices are 16-bit when the mesh has at most 65,536 vertices.
 *
 * What it gives up is exactness: a quantised mesh is within its bound of the source, not equal to it,
 * and it is no longer a zero-copy view of the file. What would make that wrong is a consumer that
 * compares vertices bit for bit, or one that cannot afford the decode's copy; `writeDrft`'s
 * `quantise: false` writes `MESH` as before.
 */
import {
  ATTR_EMISSIVE_COLOR,
  ATTR_GRAIN,
  ATTR_JOINTS,
  ATTR_JOINTS2,
  ATTR_WEIGHTS2,
  ATTR_LIGHTMAP_UVS,
  ATTR_RELIEF,
  ATTR_ROUGHNESS,
  ATTR_SPECULAR,
  ATTR_TANGENT,
  ATTR_UVS,
  ATTR_WEIGHTS,
  ATTR_LAYERS,
  ATTR_CHANNEL,
  DrftError,
  align,
} from './drftFormat.ts';
import type { Section } from './drftPacked.ts';
import type { MeshData } from './meshData.ts';

const RAW = 0;
const CONSTANT = 1;
const RANGE16 = 2;
const OCTAHEDRAL = 3;
const OCTAHEDRAL_SIGNED = 4;
const BYTES = 5;
const STEPS = 6;
const OCTAHEDRAL_BITS = 7;
const OCTAHEDRAL_BITS_SIGNED = 8;

/** How exact a mesh has to be, for a file that is downloaded. Half of each step is the furthest a number moves. */
export interface Precision {
  /** Metres, or whatever the model is in. */
  readonly position: number;
  /** Of the width of a picture. */
  readonly uv: number;
  /** Bits in each half of a normal, 8 to 16. */
  readonly normalBits: number;
  readonly tangentBits: number;
  /** For everything that goes from 0 to 1: colours, roughness, weights and the like. */
  readonly value: number;
}

/**
 * What nobody sees: a 131,072nd of the model's size, a sixteenth of a texel on a picture of 4096, six hundredths of a degree
 * in a normal, and a four thousandth of a colour.
 */
export const fineEnough = (size: number): Precision => ({
  position: size / 131_072,
  uv: 0.000_015,
  normalBits: 12,
  tangentBits: 12,
  value: 1 / 4096,
});

/** Header flag: the indices are 16-bit. */
const INDICES_16 = 1;

type Name =
  | 'positions'
  | 'normals'
  | 'colors'
  | 'emissive'
  | 'specular'
  | 'uvs'
  | 'emissiveColor'
  | 'roughness'
  | 'grain'
  | 'relief'
  | 'tangents'
  | 'joints'
  | 'weights'
  | 'layers'
  | 'channel'
  | 'joints2'
  | 'weights2'
  | 'lightmapUvs';

/** The frozen order `MESH` uses, with each optional array's bit: `FORMAT.md` §4.3. */
const ORDER: readonly {
  name: Name;
  width: number;
  bit: number;
  kind: 'value' | 'direction' | 'exact';
}[] = [
  { name: 'positions', width: 3, bit: 0, kind: 'value' },
  { name: 'normals', width: 3, bit: 0, kind: 'direction' },
  { name: 'colors', width: 3, bit: 0, kind: 'value' },
  { name: 'emissive', width: 1, bit: 0, kind: 'value' },
  { name: 'specular', width: 1, bit: ATTR_SPECULAR, kind: 'value' },
  { name: 'uvs', width: 2, bit: ATTR_UVS, kind: 'value' },
  { name: 'emissiveColor', width: 3, bit: ATTR_EMISSIVE_COLOR, kind: 'value' },
  { name: 'roughness', width: 1, bit: ATTR_ROUGHNESS, kind: 'value' },
  { name: 'grain', width: 1, bit: ATTR_GRAIN, kind: 'value' },
  { name: 'relief', width: 1, bit: ATTR_RELIEF, kind: 'value' },
  { name: 'tangents', width: 4, bit: ATTR_TANGENT, kind: 'direction' },
  { name: 'joints', width: 4, bit: ATTR_JOINTS, kind: 'exact' },
  { name: 'weights', width: 4, bit: ATTR_WEIGHTS, kind: 'value' },
  /* Whole numbers naming an image, so exact: a layer quantised onto its neighbour is another picture. */
  { name: 'layers', width: 1, bit: ATTR_LAYERS, kind: 'exact' },
  { name: 'channel', width: 4, bit: ATTR_CHANNEL, kind: 'value' },
  { name: 'joints2', width: 4, bit: ATTR_JOINTS2, kind: 'exact' },
  { name: 'weights2', width: 4, bit: ATTR_WEIGHTS2, kind: 'value' },
  { name: 'lightmapUvs', width: 2, bit: ATTR_LIGHTMAP_UVS, kind: 'value' },
];

/** A growing little-endian byte list, for the writer: offline, so it may allocate. */
class Bytes {
  private data = new Uint8Array(1024);
  private view = new DataView(this.data.buffer);
  length = 0;
  private room(n: number): void {
    if (this.length + n <= this.data.length) return;
    let size = this.data.length * 2;
    while (size < this.length + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.data.subarray(0, this.length));
    this.data = next;
    this.view = new DataView(next.buffer);
  }
  u8(v: number): void {
    this.room(1);
    this.view.setUint8(this.length, v);
    this.length += 1;
  }
  u16(v: number): void {
    this.room(2);
    this.view.setUint16(this.length, v, true);
    this.length += 2;
  }
  i16(v: number): void {
    this.room(2);
    this.view.setInt16(this.length, v, true);
    this.length += 2;
  }
  u32(v: number): void {
    this.room(4);
    this.view.setUint32(this.length, v, true);
    this.length += 4;
  }
  i32(v: number): void {
    this.room(4);
    this.view.setInt32(this.length, v, true);
    this.length += 4;
  }
  f32(v: number): void {
    this.room(4);
    this.view.setFloat32(this.length, v, true);
    this.length += 4;
  }
  pad(): void {
    while (this.length % 4 !== 0) this.u8(0);
  }
  finish(): Uint8Array {
    this.pad();
    return this.data.slice(0, align(this.length));
  }
}

export function encodeQuantisedMesh(given: MeshData, precision?: Precision): Uint8Array {
  const mesh =
    precision === undefined ? given : { ...given, ...wholeWeights(given, precision.value) };
  const vertices = mesh.positions.length / 3;
  let attributes = 0;
  for (const entry of ORDER)
    if (entry.bit !== 0 && mesh[entry.name] !== undefined) attributes |= entry.bit;
  if (((attributes & ATTR_JOINTS) !== 0) !== ((attributes & ATTR_WEIGHTS) !== 0)) {
    throw new DrftError('a mesh carries joints without weights, or weights without joints');
  }
  const narrow = vertices <= 65_536;
  const out = new Bytes();
  out.u32(vertices);
  out.u32(mesh.indices.length);
  out.u32(attributes);
  out.u32(narrow ? INDICES_16 : 0);
  for (const entry of ORDER) {
    const values = mesh[entry.name];
    if (values === undefined) continue;
    writeAttribute(out, values, vertices, entry, precision);
  }
  for (let i = 0; i < mesh.indices.length; i++) {
    const index = mesh.indices[i] as number;
    if (narrow) out.u16(index);
    else out.u32(index);
  }
  return out.finish();
}

function writeAttribute(
  out: Bytes,
  values: Float32Array,
  vertices: number,
  { name, width, kind }: (typeof ORDER)[number],
  precision: Precision | undefined,
): void {
  const encoding = choose(values, vertices, width, kind);
  if (
    precision !== undefined &&
    writeFine(out, encoding, values, vertices, { name, width, kind }, precision)
  )
    return;
  out.u8(encoding);
  out.u8(width);
  out.u16(0);
  if (encoding === CONSTANT) {
    for (let c = 0; c < width; c++) out.f32(vertices === 0 ? 0 : (values[c] as number));
    return;
  }
  if (encoding === RAW) {
    for (let i = 0; i < vertices * width; i++) out.f32(values[i] as number);
    return;
  }
  if (encoding === RANGE16) {
    const lo = new Float64Array(width).fill(Infinity);
    const hi = new Float64Array(width).fill(-Infinity);
    for (let v = 0; v < vertices; v++) {
      for (let c = 0; c < width; c++) {
        const x = values[v * width + c] as number;
        if (x < (lo[c] as number)) lo[c] = x;
        if (x > (hi[c] as number)) hi[c] = x;
      }
    }
    for (let c = 0; c < width; c++) out.f32(lo[c] as number);
    for (let c = 0; c < width; c++) out.f32(hi[c] as number);
    /* Quantised against the float32 the reader will see, so the reader's arithmetic is the same. */
    const flo = Float32Array.from(lo);
    const fhi = Float32Array.from(hi);
    for (let v = 0; v < vertices; v++) {
      for (let c = 0; c < width; c++) {
        const span = (fhi[c] as number) - (flo[c] as number);
        const x = values[v * width + c] as number;
        out.u16(span > 0 ? Math.round(((x - (flo[c] as number)) / span) * 65535) : 0);
      }
    }
    out.pad();
    return;
  }
  /* Octahedral: two snorm16 a direction, and for a tangent a sign byte after them all. */
  for (let v = 0; v < vertices; v++) {
    const [u, w] = octEncode(
      values[v * width] as number,
      values[v * width + 1] as number,
      values[v * width + 2] as number,
    );
    out.i16(u);
    out.i16(w);
  }
  if (encoding === OCTAHEDRAL_SIGNED) {
    for (let v = 0; v < vertices; v++) out.u8((values[v * 4 + 3] as number) < 0 ? 1 : 0);
    out.pad();
  }
}

function choose(values: Float32Array, vertices: number, width: number, kind: string): number {
  if (kind === 'exact') return RAW;
  let constant = true;
  for (let v = 1; v < vertices && constant; v++) {
    for (let c = 0; c < width; c++) {
      if (values[v * width + c] !== values[c]) {
        constant = false;
        break;
      }
    }
  }
  if (constant) return CONSTANT;
  if (kind === 'direction') {
    /* Only unit directions, and for a tangent only a handedness of exactly ±1, take a code. */
    for (let v = 0; v < vertices; v++) {
      const x = values[v * width] as number;
      const y = values[v * width + 1] as number;
      const z = values[v * width + 2] as number;
      if (Math.abs(Math.hypot(x, y, z) - 1) > 1e-3) return RAW;
      if (width === 4 && Math.abs(values[v * 4 + 3] as number) !== 1) return RAW;
    }
    return width === 4 ? OCTAHEDRAL_SIGNED : OCTAHEDRAL;
  }
  return RANGE16;
}

/** The power of two whose half is no more than `error`. */
const powerFor = (error: number): number => Math.floor(Math.log2(error * 2));

/** One of the ways of 1.31, where the numbers allow it; answers whether it was written. */
function writeFine(
  out: Bytes,
  usual: number,
  values: Float32Array,
  vertices: number,
  { name, width, kind }: Pick<(typeof ORDER)[number], 'name' | 'width' | 'kind'>,
  precision: Precision,
): boolean {
  if (usual === CONSTANT) return false;
  if (kind === 'exact') {
    for (let i = 0; i < values.length; i++) {
      const x = values[i] as number;
      if (!(x >= 0 && x <= 255 && Number.isInteger(x))) return false;
    }
    out.u8(BYTES);
    out.u8(width);
    out.u16(0);
    for (let i = 0; i < values.length; i++) out.u8(values[i] as number);
    out.pad();
    return true;
  }
  if (kind === 'direction') {
    if (usual === RAW) return false;
    const bits = name === 'tangents' ? precision.tangentBits : precision.normalBits;
    if (bits >= 16) return false;
    const most = 2 ** (bits - 1) - 1;
    out.u8(width === 4 ? OCTAHEDRAL_BITS_SIGNED : OCTAHEDRAL_BITS);
    out.u8(width);
    out.u16(bits);
    for (let v = 0; v < vertices; v++) {
      const at = v * width;
      const [u, w] = octEncode(
        values[at] as number,
        values[at + 1] as number,
        values[at + 2] as number,
        most,
      );
      out.i16(u);
      out.i16(w);
    }
    if (width === 4) {
      for (let v = 0; v < vertices; v++) out.u8((values[v * 4 + 3] as number) < 0 ? 1 : 0);
      out.pad();
    }
    return true;
  }
  const power = powerFor(
    name === 'positions'
      ? precision.position
      : name === 'uvs' || name === 'lightmapUvs'
        ? precision.uv
        : precision.value,
  );
  const steps = 2 ** -power;
  const least = new Float64Array(width).fill(Infinity);
  const most = new Float64Array(width).fill(-Infinity);
  for (let i = 0; i < values.length; i++) {
    const count = Math.round((values[i] as number) * steps);
    const c = i % width;
    if (count < (least[c] as number)) least[c] = count;
    if (count > (most[c] as number)) most[c] = count;
  }
  let widest = 0;
  for (let c = 0; c < width; c++) {
    if (!(Math.abs(least[c] as number) < 2 ** 31) || !(Math.abs(most[c] as number) < 2 ** 31))
      return false;
    widest = Math.max(widest, (most[c] as number) - (least[c] as number));
  }
  /* Three numbers go as four, the last of them nought: an element then follows its own neighbour and packs far better. */
  const wide = widest > 65_535;
  out.u8(STEPS);
  out.u8(width);
  out.u8(power + 128);
  out.u8(wide ? 4 : 2);
  for (let c = 0; c < width; c++) out.i32(least[c] as number);
  for (let v = 0; v < vertices; v++) {
    for (let c = 0; c < width; c++) {
      const code = Math.round((values[v * width + c] as number) * steps) - (least[c] as number);
      if (wide) out.u32(code);
      else out.u16(code);
    }
    if (width === 3) {
      if (wide) out.u32(0);
      else out.u16(0);
    }
  }
  out.pad();
  return true;
}

/**
 * A vertex's weights in whole steps that still come to what they came to. Rounded each by itself they come to a little more or
 * less than one, and a skinned point is then drawn that much further from or nearer to the middle of the world.
 */
function wholeWeights(mesh: MeshData, value: number): Pick<MeshData, 'weights' | 'weights2'> {
  if (mesh.weights === undefined) return {};
  const steps = 2 ** -powerFor(value);
  const parts = mesh.weights2 === undefined ? [mesh.weights] : [mesh.weights, mesh.weights2];
  const out = parts.map((part) => new Float32Array(part.length));
  for (let v = 0; v < mesh.weights.length; v += 4) {
    let sum = 0;
    let told = 0;
    let most = 0;
    for (const [p, part] of parts.entries())
      for (let c = 0; c < 4; c++) {
        const weight = part[v + c] as number;
        const count = Math.round(weight * steps);
        (out[p] as Float32Array)[v + c] = count;
        sum += weight;
        told += count;
        if (count > ((out[most >> 2] as Float32Array)[v + (most & 3)] as number)) most = p * 4 + c;
      }
    const heaviest = out[most >> 2] as Float32Array;
    heaviest[v + (most & 3)] =
      (heaviest[v + (most & 3)] as number) + Math.round(sum * steps) - told;
    for (const part of out)
      for (let c = 0; c < 4; c++) part[v + c] = (part[v + c] as number) / steps;
  }
  return { weights: out[0], ...(out[1] === undefined ? {} : { weights2: out[1] }) } as Pick<
    MeshData,
    'weights' | 'weights2'
  >;
}

/**
 * Where each of a payload's arrays is and what its elements are, for `drftPacked.ts`: the layout `decodeQuantisedMesh`
 * reads, walked without reading it. Three numbers of two bytes are six, which no packed element is, so those go two
 * vertices an element, and one number goes two.
 */
export function quantisedSections(bytes: Uint8Array): Section[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const vertices = view.getUint32(0, true);
  const indexCount = view.getUint32(4, true);
  const attributes = view.getUint32(8, true);
  const narrow = (view.getUint32(12, true) & INDICES_16) !== 0;
  const out: Section[] = [{ length: 16 }];
  let at = 16;
  const take = (length: number, stride?: number, unit: 1 | 2 | 4 = 1): void => {
    out.push(stride === undefined ? { length } : { length, as: 'vertices', stride, unit });
    at += length;
  };
  for (const { bit, width } of ORDER) {
    if (bit !== 0 && (attributes & bit) === 0) continue;
    const encoding = view.getUint8(at);
    take(4);
    if (encoding === CONSTANT) take(width * 4);
    else if (encoding === RAW) take(vertices * width * 4, width * 4);
    else if (encoding === RANGE16) {
      take(width * 8);
      take(align(vertices * width * 2), width % 2 === 0 ? width * 2 : width * 4, 2);
    } else if (encoding === BYTES) take(align(vertices * width), 4);
    else if (encoding === STEPS) {
      const number = view.getUint8(at - 1) as 2 | 4;
      const each = number * (width === 3 ? 4 : width);
      take(width * 4);
      take(align(vertices * each), each % 4 === 0 ? each : each * 2, number);
    } else {
      take(vertices * 4, 4, 2);
      if (encoding === OCTAHEDRAL_SIGNED || encoding === OCTAHEDRAL_BITS_SIGNED)
        take(align(vertices), 4);
    }
  }
  const stride = narrow ? 2 : 4;
  out.push({ length: indexCount * stride, as: 'triangles', stride });
  return out;
}

const SNORM = 32767;

/**
 * The octahedral code of a unit direction: the nearest of the four 16-bit neighbours of the exact
 * projection, measured by decoding each: the "precise" variant, whose worst over 200,000 directions
 * is 4.3e-5 rad. Rounding each coordinate alone does noticeably worse near the folds.
 */
function octEncode(x: number, y: number, z: number, most = SNORM): [number, number] {
  const l1 = Math.abs(x) + Math.abs(y) + Math.abs(z);
  let u = x / l1;
  let w = y / l1;
  if (z < 0) {
    const pu = u;
    u = (1 - Math.abs(w)) * (pu >= 0 ? 1 : -1);
    w = (1 - Math.abs(pu)) * (w >= 0 ? 1 : -1);
  }
  const fu = Math.floor(u * most);
  const fw = Math.floor(w * most);
  let best: [number, number] = [fu, fw];
  let bestDot = -2;
  for (let du = 0; du <= 1; du++) {
    for (let dw = 0; dw <= 1; dw++) {
      const qu = Math.max(-most, Math.min(most, fu + du));
      const qw = Math.max(-most, Math.min(most, fw + dw));
      octDecode(qu, qw, OCT_SCRATCH, 0, most);
      const dot =
        (OCT_SCRATCH[0] as number) * x +
        (OCT_SCRATCH[1] as number) * y +
        (OCT_SCRATCH[2] as number) * z;
      if (dot > bestDot) {
        bestDot = dot;
        best = [qu, qw];
      }
    }
  }
  return best;
}

/*
 * Float64, because the choice is between codes a ten-thousandth of a radian apart and a float32 dot
 * product near 1 cannot see differences below about 3e-4: its own rounding is that coarse.
 */
const OCT_SCRATCH = new Float64Array(3);

function octDecode(
  qu: number,
  qw: number,
  out: Float32Array | Float64Array,
  at: number,
  most = SNORM,
): void {
  let x = Math.max(-1, qu / most);
  let y = Math.max(-1, qw / most);
  const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) {
    const px = x;
    x = (1 - Math.abs(y)) * (px >= 0 ? 1 : -1);
    y = (1 - Math.abs(px)) * (y >= 0 ? 1 : -1);
  }
  /*
   * A square root rather than `Math.hypot`, which guards an overflow that three numbers bounded by
   * one cannot reach and costs nearly three times as much for it: 0.7 s of a five-pack load was this
   * function. The float32 a reader keeps agreed with `hypot`'s on every one of 263 million codes
   * sampled across the whole lattice.
   */
  const len = Math.sqrt(x * x + y * y + z * z);
  out[at] = x / len;
  out[at + 1] = y / len;
  out[at + 2] = z / len;
}

/**
 * `count` numbers of the file from `at`, as the file holds them: a view where they are aligned to
 * themselves, which a chunk of a file is, and a copy where they are not. Read one by one through a
 * `DataView`, as these were, the decode took twice as long.
 */
function wordsAt<T extends Float32Array | Uint32Array | Uint16Array | Int16Array>(
  Words: {
    new (buffer: ArrayBufferLike, at?: number, count?: number): T;
    BYTES_PER_ELEMENT: number;
  },
  buffer: ArrayBufferLike,
  at: number,
  count: number,
): T {
  const width = Words.BYTES_PER_ELEMENT;
  return at % width === 0
    ? new Words(buffer, at, count)
    : new Words(buffer.slice(at, at + count * width));
}

export function decodeQuantisedMesh(
  buffer: ArrayBufferLike,
  offset: number,
  byteLength: number,
): MeshData {
  const view = new DataView(buffer, offset, byteLength);
  if (byteLength < 16) throw new DrftError('MSHQ is shorter than its header');
  const vertices = view.getUint32(0, true);
  const indexCount = view.getUint32(4, true);
  const attributes = view.getUint32(8, true);
  const flags = view.getUint32(12, true);
  let at = 16;
  const need = (n: number, what: string): void => {
    if (at + n > byteLength) throw new DrftError(`MSHQ ends inside ${what}`);
  };
  const out: Record<string, unknown> = {};
  for (const entry of ORDER) {
    if (entry.bit !== 0 && (attributes & entry.bit) === 0) continue;
    need(4, entry.name);
    const encoding = view.getUint8(at);
    const width = view.getUint8(at + 1);
    const told = view.getUint8(at + 2);
    const bytesEach = view.getUint8(at + 3);
    at += 4;
    if (width !== entry.width) {
      throw new DrftError(
        `MSHQ ${entry.name} is ${width} wide, and the format says ${entry.width}`,
      );
    }
    const values = new Float32Array(vertices * width);
    if (encoding === CONSTANT) {
      need(width * 4, entry.name);
      for (let c = 0; c < width; c++) {
        const x = view.getFloat32(at + c * 4, true);
        for (let i = c; i < values.length; i += width) values[i] = x;
      }
      at += width * 4;
    } else if (encoding === RAW) {
      need(vertices * width * 4, entry.name);
      values.set(wordsAt(Float32Array, buffer, offset + at, vertices * width));
      at += vertices * width * 4;
    } else if (encoding === RANGE16) {
      need(width * 8 + vertices * width * 2, entry.name);
      const codes = wordsAt(Uint16Array, buffer, offset + at + width * 8, vertices * width);
      /* A component at a time, so each loop has its range in hand and walks one cursor. */
      for (let c = 0; c < width; c++) {
        const lo = view.getFloat32(at + c * 4, true);
        const span = view.getFloat32(at + width * 4 + c * 4, true) - lo;
        for (let i = c; i < codes.length; i += width) {
          values[i] = lo + ((codes[i] as number) / 65535) * span;
        }
      }
      at = align(at + width * 8 + vertices * width * 2);
    } else if (encoding === BYTES) {
      need(vertices * width, entry.name);
      values.set(new Uint8Array(buffer, offset + at, vertices * width));
      at = align(at + vertices * width);
    } else if (encoding === STEPS) {
      const across = width === 3 ? 4 : width;
      need(width * 4 + vertices * across * bytesEach, entry.name);
      if (bytesEach !== 2 && bytesEach !== 4)
        throw new DrftError(`MSHQ ${entry.name} has steps of ${bytesEach} bytes`);
      const step = 2 ** (told - 128);
      const codes =
        bytesEach === 2
          ? wordsAt(Uint16Array, buffer, offset + at + width * 4, vertices * across)
          : wordsAt(Uint32Array, buffer, offset + at + width * 4, vertices * across);
      for (let c = 0; c < width; c++) {
        const base = view.getInt32(at + c * 4, true);
        for (let v = 0; v < vertices; v++)
          values[v * width + c] = (base + (codes[v * across + c] as number)) * step;
      }
      at = align(at + width * 4 + vertices * across * bytesEach);
    } else if (
      encoding === OCTAHEDRAL ||
      encoding === OCTAHEDRAL_SIGNED ||
      encoding === OCTAHEDRAL_BITS ||
      encoding === OCTAHEDRAL_BITS_SIGNED
    ) {
      const fewer = encoding === OCTAHEDRAL_BITS || encoding === OCTAHEDRAL_BITS_SIGNED;
      if (fewer && (told < 2 || told > 16))
        throw new DrftError(`MSHQ ${entry.name} has directions of ${told} bits`);
      const most = fewer ? 2 ** (told - 1) - 1 : SNORM;
      need(vertices * 4, entry.name);
      const codes = wordsAt(Int16Array, buffer, offset + at, vertices * 2);
      for (let v = 0; v < vertices; v++) {
        octDecode(codes[v * 2] as number, codes[v * 2 + 1] as number, values, v * width, most);
      }
      at += vertices * 4;
      if (encoding === OCTAHEDRAL_SIGNED || encoding === OCTAHEDRAL_BITS_SIGNED) {
        need(vertices, `${entry.name}' handedness`);
        for (let v = 0; v < vertices; v++) values[v * 4 + 3] = view.getUint8(at + v) === 1 ? -1 : 1;
        at = align(at + vertices);
      }
    } else {
      throw new DrftError(
        `MSHQ ${entry.name} has encoding ${encoding}, which this reader does not know`,
      );
    }
    out[entry.name] = values;
  }
  const narrow = (flags & INDICES_16) !== 0;
  need(indexCount * (narrow ? 2 : 4), 'its indices');
  const words = narrow
    ? wordsAt(Uint16Array, buffer, offset + at, indexCount)
    : wordsAt(Uint32Array, buffer, offset + at, indexCount);
  const indices = new Uint32Array(words);
  for (let i = 0; i < indexCount; i++) {
    if ((indices[i] as number) < vertices) continue;
    throw new DrftError(`MSHQ index ${i} names vertex ${indices[i]} of ${vertices}`);
  }
  out['indices'] = indices;
  return out as unknown as MeshData;
}
