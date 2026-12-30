/**
 * One triangle mesh rounded, joined, put in order and packed.
 *
 * Every attribute becomes a column of whole numbers first, because that is what decides everything after
 * it: two corners are one vertex when every column agrees, which is what a reader of the packed file would
 * find, and the columns are what the streams hold.
 */
import { DrftError } from '@driftengine/drft';

import { accessorFloats } from '../gltfAccessor.ts';
import type { GltfMaterial, GltfPrimitive } from '../gltf.ts';
import {
  allUnit,
  fittingPower,
  foldDirection,
  inSteps,
  shareSteps,
  stepPower,
  stepWord,
} from './lattice.ts';
import { metOrder, shadedPerTriangle } from './order.ts';
import { drawOrder } from './orderMesh.ts';
import { FLOAT, SHORT } from './writer.ts';
import type { PackWriter } from './writer.ts';

/** What happened to one mesh. */
export interface PackedPart {
  readonly name: string;
  readonly vertices: { readonly before: number; readonly after: number };
  readonly triangles: { readonly before: number; readonly after: number };
  /** Vertices shaded for each triangle drawn, by a device that remembers sixteen. */
  readonly shaded: { readonly before: number; readonly after: number };
}

export interface PrimitiveOptions {
  readonly name: string;
  readonly material: GltfMaterial | undefined;
  readonly exact: boolean;
  readonly positionPower: number;
  readonly uvError: number;
  readonly normalBits: number;
  /** Leave out sets of coordinates no picture is placed by. */
  readonly dropUnplaced: boolean;
  readonly tangentBits: number;
  readonly keepUnread: boolean;
  readonly keepOrder: boolean;
}

/** Weights are shares of this many. */
const WEIGHT_ONE = 4096;
/** A colour counts in 4,096ths, finer than a screen's own steps down to the darkest of them. */
const COLOUR_POWER = -12;
/** Where fewer than this share of a shape's vertices move, only those are written. */
const SPARSE_BELOW = 0.5;

/** One attribute as whole numbers, `lanes` a vertex, and how they become a stream. */
interface Column {
  readonly lanes: number;
  values: Int32Array;
  /** Writes the column, now in its final order, and answers its accessor. */
  readonly write: (values: Int32Array, count: number) => number;
}

export function packPrimitive(
  writer: PackWriter,
  primitive: GltfPrimitive,
  options: PrimitiveOptions,
): { readonly primitive: GltfPrimitive; readonly part: PackedPart } {
  const { doc, from } = writer;
  const { extensions: packedBy, ...rest } = primitive;
  const { KHR_draco_mesh_compression: _draco, ...others } = packedBy ?? {};
  const kept = { ...rest, ...(Object.keys(others).length === 0 ? {} : { extensions: others }) };
  const triangles = (primitive.mode ?? 4) === 4;
  const positionAt = primitive.attributes['POSITION'];
  const vertices = doc.accessors?.[positionAt ?? -1]?.count ?? 0;
  const given =
    primitive.indices === undefined
      ? Uint32Array.from({ length: vertices }, (_, i) => i)
      : Uint32Array.from(accessorFloats(doc, from, primitive.indices, `${options.name} indices`));
  const before = {
    vertices,
    triangles: Math.trunc(given.length / 3),
    shaded: triangles ? shadedPerTriangle(given, vertices) : 0,
  };
  const leave = (why?: string): ReturnType<typeof packPrimitive> => {
    if (why !== undefined) writer.left.add(`${options.name} as it was: ${why}`);
    const attributes = Object.fromEntries(
      Object.entries(primitive.attributes).map(([name, at]) => [
        name,
        writer.asItWas(at, 'vertices'),
      ]),
    );
    const part: PackedPart = {
      name: options.name,
      vertices: { before: vertices, after: vertices },
      triangles: { before: before.triangles, after: before.triangles },
      shaded: { before: before.shaded, after: before.shaded },
    };
    return {
      primitive: {
        ...kept,
        attributes,
        ...(primitive.indices === undefined
          ? {}
          : { indices: writer.asItWas(primitive.indices, 'indices') }),
        ...(primitive.targets === undefined
          ? {}
          : {
              targets: primitive.targets.map((target) =>
                Object.fromEntries(
                  Object.entries(target).map(([name, at]) => [
                    name,
                    writer.asItWas(at, 'vertices'),
                  ]),
                ),
              ),
            }),
      },
      part,
    };
  };
  if (options.exact) return leave();
  if (!triangles) return leave('it is not triangles');
  if (positionAt === undefined || given.length < 3) return leave('it has no triangles');
  const used = new Uint8Array(vertices);
  for (const v of given) {
    if (v >= vertices)
      throw new DrftError(`pack: ${options.name} names vertex ${v} of ${vertices}`);
    used[v] = 1;
  }

  const columns: Column[] = [];
  const attributes = new Map<string, Column>();
  const targets: Map<string, Column>[] = [];
  for (const [name, column] of attributeColumns(writer, primitive, options, used)) {
    attributes.set(name, column);
    columns.push(column);
  }
  for (const target of primitive.targets ?? []) {
    const own = new Map<string, Column>();
    for (const [name, at] of Object.entries(target)) {
      if (name === 'POSITION') own.set(name, shapeColumn(writer, at, options.positionPower));
      else if (options.keepUnread) own.set(name, exactColumn(writer, at));
      else writer.left.add(`shape keys' ${name.toLowerCase()}s, which are not read`);
    }
    targets.push(own);
    columns.push(...own.values());
  }

  let indices = joined(columns, given, vertices);
  indices = withArea(indices);
  if (indices.length === 0) return leave('rounded, it has no area left');
  if (!options.keepOrder) {
    const power = fittedPower(writer, positionAt, options.positionPower);
    const counts = (attributes.get('POSITION') as Column).values;
    const positions = Float32Array.from(counts, (steps) => steps * 2 ** power);
    indices = drawOrder(indices, positions);
  }
  const old = metOrder(indices, vertices);
  const written = new Map<Column, number>();
  for (const column of columns) {
    written.set(column, column.write(gathered(column, old), old.length));
  }
  const named = (own: ReadonlyMap<string, Column>): Record<string, number> =>
    Object.fromEntries([...own].map(([name, column]) => [name, written.get(column) as number]));
  return {
    primitive: {
      ...kept,
      attributes: named(attributes),
      indices: writeIndices(writer, indices, old.length),
      ...(targets.length === 0 ? {} : { targets: targets.map(named) }),
    },
    part: {
      name: options.name,
      vertices: { before: vertices, after: old.length },
      triangles: { before: before.triangles, after: indices.length / 3 },
      shaded: { before: before.shaded, after: shadedPerTriangle(indices, old.length) },
    },
  };
}

/** The attributes worth keeping, as columns, in the order they are written. */
function* attributeColumns(
  writer: PackWriter,
  primitive: GltfPrimitive,
  options: PrimitiveOptions,
  used: Uint8Array,
): Generator<[string, Column]> {
  const { doc, from } = writer;
  const read = (name: string, at: number): Float32Array =>
    accessorFloats(doc, from, at, `${options.name} ${name}`);
  const placed = setsPlacedBy(options.material);
  for (const [name, at] of Object.entries(primitive.attributes)) {
    if (name === 'POSITION') {
      yield [name, stepColumn(writer, read(name, at), 3, options.positionPower, true)];
    } else if (name === 'NORMAL') {
      yield [name, directionColumn(writer, at, read(name, at), 3, options.normalBits, used)];
    } else if (name === 'TANGENT') {
      yield [name, directionColumn(writer, at, read(name, at), 4, options.tangentBits, used)];
    } else if (name.startsWith('TEXCOORD_')) {
      if (name !== 'TEXCOORD_0' && !placed.has(Number(name.slice(9)))) {
        /* What a set for baked light looks like from here, so it goes only where somebody said so. */
        if (options.dropUnplaced) {
          writer.left.add(`${name}, which no picture is placed by`);
          continue;
        }
        writer.kept.add(`${name}, which no picture is placed by: it may be for baked light`);
      }
      yield [name, stepColumn(writer, read(name, at), 2, stepPower(options.uvError), false)];
    } else if (name.startsWith('COLOR_')) {
      if (!options.keepUnread && name !== 'COLOR_0') {
        writer.left.add(`${name}, which is not read`);
        continue;
      }
      const opaque = withoutAlpha(doc.accessors?.[at]?.type === 'VEC4', read(name, at));
      yield [name, stepColumn(writer, opaque.values, opaque.width, COLOUR_POWER, false)];
    } else if (name.startsWith('JOINTS_') || name.startsWith('WEIGHTS_')) {
      continue;
    } else yield [name, exactColumn(writer, at)];
  }
  yield* influenceColumns(writer, primitive, read);
}

/** Which sets of coordinates `material`'s pictures are placed by. */
function setsPlacedBy(material: GltfMaterial | undefined): Set<number> {
  const sets = new Set<number>();
  const look = (value: unknown, key: string): void => {
    if (typeof value !== 'object' || value === null) return;
    const { texCoord } = value as { texCoord?: unknown };
    if (typeof texCoord === 'number') sets.add(texCoord);
    for (const [name, inner] of Object.entries(value)) if (key !== 'extras') look(inner, name);
  };
  look(material, '');
  return sets;
}

/** Colours without the opacity beside them where every one of those is whole. */
function withoutAlpha(has: boolean, values: Float32Array): { values: Float32Array; width: number } {
  if (!has) return { values, width: 3 };
  for (let i = 3; i < values.length; i += 4) if (values[i] !== 1) return { values, width: 4 };
  const out = new Float32Array((values.length / 4) * 3);
  for (let v = 0; v < values.length / 4; v++) {
    for (let k = 0; k < 3; k++) out[v * 3 + k] = values[v * 4 + k] as number;
  }
  return { values: out, width: 3 };
}

const TYPES = ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4'] as const;

/** Numbers as counts of a step, read back as the floats those counts are. */
function stepColumn(
  writer: PackWriter,
  values: Float32Array,
  width: number,
  asked: number,
  bounded: boolean,
): Column {
  const power = fittingPower(values, asked);
  return {
    lanes: width,
    values: inSteps(values, power),
    write: (steps, count) =>
      writer.accessor(stepView(writer, steps, width, power, 'vertices'), {
        componentType: FLOAT,
        count,
        type: TYPES[width] as string,
        ...(bounded ? rangeOf(steps, width, power) : {}),
      }),
  };
}

/** The power a mesh's points were counted in, which is the one asked for unless they reach too far for it. */
function fittedPower(writer: PackWriter, at: number, asked: number): number {
  return fittingPower(accessorFloats(writer.doc, writer.from, at, 'POSITION'), asked);
}

/** Counts of steps as a packed view. */
export function stepView(
  writer: PackWriter,
  steps: Int32Array,
  width: number,
  power: number,
  use?: 'vertices',
): number {
  const words = new Int32Array(steps.length);
  for (let i = 0; i < steps.length; i++) words[i] = stepWord(steps[i] as number, power);
  return writer.packed(new Uint8Array(words.buffer), {
    mode: 'ATTRIBUTES',
    filter: 'EXPONENTIAL',
    byteStride: width * 4,
    ...(use === undefined ? {} : { use }),
  });
}

function rangeOf(
  steps: Int32Array,
  width: number,
  power: number,
): { readonly min: number[]; readonly max: number[] } {
  const min = new Array<number>(width).fill(Infinity);
  const max = new Array<number>(width).fill(-Infinity);
  for (let i = 0; i < steps.length; i++) {
    const k = i % width;
    const value = (steps[i] as number) * 2 ** power;
    if (value < (min[k] as number)) min[k] = value;
    if (value > (max[k] as number)) max[k] = value;
  }
  return { min, max };
}

/** Unit directions as two numbers on a folded square, or to the bit where they are not of length one. */
function directionColumn(
  writer: PackWriter,
  at: number,
  values: Float32Array,
  width: 3 | 4,
  bits: number,
  used: Uint8Array,
): Column {
  const handed = width === 4;
  if (!allUnit(values, width, used) || (handed && !allHanded(values, used))) {
    return exactColumn(writer, at);
  }
  const count = values.length / width;
  const lanes = handed ? 3 : 2;
  const folded = new Int32Array(count * lanes);
  for (let v = 0; v < count; v++) {
    const i = v * width;
    foldDirection(
      values[i] as number,
      values[i + 1] as number,
      values[i + 2] as number,
      bits,
      folded,
      v * lanes,
    );
    if (handed) folded[v * lanes + 2] = values[i + 3] as number;
  }
  const one = 2 ** (bits - 1) - 1;
  return {
    lanes,
    values: folded,
    write: (kept, many) => {
      const words = new Int16Array(many * 4);
      for (let v = 0; v < many; v++) {
        words[v * 4] = kept[v * lanes] as number;
        words[v * 4 + 1] = kept[v * lanes + 1] as number;
        words[v * 4 + 2] = one;
        words[v * 4 + 3] = handed ? (kept[v * lanes + 2] as number) * 32767 : 0;
      }
      writer.needs.add('KHR_mesh_quantization');
      const view = writer.packed(new Uint8Array(words.buffer), {
        mode: 'ATTRIBUTES',
        filter: 'OCTAHEDRAL',
        byteStride: 8,
        use: 'vertices',
      });
      return writer.accessor(view, {
        componentType: SHORT,
        normalized: true,
        count: many,
        type: handed ? 'VEC4' : 'VEC3',
      });
    },
  };
}

function allHanded(tangents: Float32Array, used: Uint8Array): boolean {
  for (let i = 3; i < tangents.length; i += 4) {
    if (used[i >> 2] === 1 && Math.abs(tangents[i] as number) !== 1) return false;
  }
  return true;
}

/** An attribute kept to the bit, for what is not known to be a shape. */
function exactColumn(writer: PackWriter, at: number): Column {
  const { bytes, stride, said } = writer.element(at);
  const lanes = Math.ceil(stride / 4);
  const count = bytes.length / stride;
  const wide = new Uint8Array(count * lanes * 4);
  for (let v = 0; v < count; v++) {
    wide.set(bytes.subarray(v * stride, (v + 1) * stride), v * lanes * 4);
  }
  return {
    lanes,
    values: new Int32Array(wide.buffer),
    write: (kept, many) => {
      const view = writer.packed(new Uint8Array(kept.buffer, kept.byteOffset, kept.byteLength), {
        mode: 'ATTRIBUTES',
        byteStride: lanes * 4,
        use: 'vertices',
      });
      const { min: _min, max: _max, ...rest } = said;
      return writer.accessor(view, { ...rest, count: many });
    },
  };
}

/** A shape's moves, in the steps the points are in; only the vertices that move, where most do not. */
function shapeColumn(writer: PackWriter, at: number, asked: number): Column {
  const values = accessorFloats(writer.doc, writer.from, at, 'shape key');
  const power = fittingPower(values, asked);
  return {
    lanes: 3,
    values: inSteps(values, power),
    write: (steps, count) => {
      const moved: number[] = [];
      for (let v = 0; v < count; v++) {
        if (
          ((steps[v * 3] as number) |
            (steps[v * 3 + 1] as number) |
            (steps[v * 3 + 2] as number)) !==
          0
        )
          moved.push(v);
      }
      const said = {
        componentType: FLOAT,
        count,
        type: 'VEC3',
        ...rangeOf(steps, 3, power),
      };
      if (moved.length === 0) return writer.accessor(undefined, said);
      if (moved.length >= count * SPARSE_BELOW) {
        return writer.accessor(stepView(writer, steps, 3, power, 'vertices'), said);
      }
      const only = new Int32Array(moved.length * 3);
      moved.forEach((v, i) => only.set(steps.subarray(v * 3, v * 3 + 3), i * 3));
      const wide = count > 65535;
      const places = wide ? Uint32Array.from(moved) : Uint16Array.from(moved);
      const indices = writer.packed(new Uint8Array(places.buffer), {
        mode: 'INDICES',
        byteStride: wide ? 4 : 2,
      });
      return writer.accessor(undefined, said, {
        sparse: {
          count: moved.length,
          indices: { bufferView: indices, componentType: wide ? 5125 : 5123 },
          values: { bufferView: stepView(writer, only, 3, power) },
        },
      });
    },
  };
}

/**
 * Joints and how much each holds, over every set a mesh has. The joint of a weight that came to nothing is
 * named as the first, since it is read and never used, and a set with no weight at all is left out.
 */
function* influenceColumns(
  writer: PackWriter,
  primitive: GltfPrimitive,
  read: (name: string, at: number) => Float32Array,
): Generator<[string, Column]> {
  const joints: Float32Array[] = [];
  const weights: Float32Array[] = [];
  for (let n = 0; ; n++) {
    const jointAt = primitive.attributes[`JOINTS_${n}`];
    const weightAt = primitive.attributes[`WEIGHTS_${n}`];
    if (jointAt === undefined || weightAt === undefined) break;
    joints.push(read(`JOINTS_${n}`, jointAt));
    weights.push(read(`WEIGHTS_${n}`, weightAt));
  }
  if (joints.length === 0) return;
  const sets = joints.length;
  const count = (joints[0] as Float32Array).length / 4;
  const named = joints.map(() => new Int32Array(count * 4));
  const shares = joints.map(() => new Int32Array(count * 4));
  const held = new Float64Array(sets * 4);
  const steps = new Int32Array(sets * 4);
  let largest = 0;
  for (let v = 0; v < count; v++) {
    for (let k = 0; k < held.length; k++) {
      held[k] = (weights[k >> 2] as Float32Array)[v * 4 + (k & 3)] as number;
    }
    shareSteps(held, WEIGHT_ONE, steps, 0);
    for (let k = 0; k < steps.length; k++) {
      const share = steps[k] as number;
      const joint = share === 0 ? 0 : ((joints[k >> 2] as Float32Array)[v * 4 + (k & 3)] as number);
      (shares[k >> 2] as Int32Array)[v * 4 + (k & 3)] = share;
      (named[k >> 2] as Int32Array)[v * 4 + (k & 3)] = joint;
      if (joint > largest) largest = joint;
    }
  }
  for (let n = 0; n < sets; n++) {
    const share = shares[n] as Int32Array;
    if (n > 0 && !share.some((one) => one !== 0)) {
      writer.left.add(`JOINTS_${n}, which hold nothing`);
      continue;
    }
    yield [`JOINTS_${n}`, wholeColumn(writer, named[n] as Int32Array, largest < 256)];
    yield [
      `WEIGHTS_${n}`,
      {
        lanes: 4,
        values: share,
        write: (kept, many) =>
          writer.accessor(stepView(writer, kept, 4, -12, 'vertices'), {
            componentType: FLOAT,
            count: many,
            type: 'VEC4',
          }),
      },
    ];
  }
}

/** Four joints a vertex, in a byte each where every joint fits one. */
function wholeColumn(writer: PackWriter, values: Int32Array, narrow: boolean): Column {
  return {
    lanes: 4,
    values,
    write: (kept, count) => {
      const small = narrow ? Uint8Array.from(kept) : Uint16Array.from(kept);
      const view = writer.packed(new Uint8Array(small.buffer), {
        mode: 'ATTRIBUTES',
        byteStride: narrow ? 4 : 8,
        use: 'vertices',
      });
      return writer.accessor(view, { componentType: narrow ? 5121 : 5123, count, type: 'VEC4' });
    },
  };
}

function writeIndices(writer: PackWriter, indices: Uint32Array, vertices: number): number {
  /* 65,535 starts a strip afresh on some devices, so the widest short index is the one before it. */
  const wide = vertices > 65535;
  const bytes = wide ? indices : Uint16Array.from(indices);
  const view = writer.packed(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), {
    mode: 'TRIANGLES',
    byteStride: wide ? 4 : 2,
    use: 'indices',
  });
  return writer.accessor(view, {
    componentType: wide ? 5125 : 5123,
    count: indices.length,
    type: 'SCALAR',
  });
}

/** `indices` naming one vertex for all those every column agrees on. */
function joined(columns: readonly Column[], indices: Uint32Array, vertices: number): Uint32Array {
  let size = 1;
  while (size < vertices * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const first = new Int32Array(vertices).fill(-1);
  const same = (a: number, b: number): boolean => {
    for (const { lanes, values } of columns) {
      for (let k = 0; k < lanes; k++)
        if (values[a * lanes + k] !== values[b * lanes + k]) return false;
    }
    return true;
  };
  const out = new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i] as number;
    if ((first[v] as number) < 0) {
      let hash = 0;
      for (const { lanes, values } of columns) {
        for (let k = 0; k < lanes; k++) {
          hash = Math.imul(hash ^ (values[v * lanes + k] as number), 0x01000193);
          hash ^= hash >>> 15;
        }
      }
      let at = hash & (size - 1);
      while ((table[at] as number) >= 0 && !same(table[at] as number, v))
        at = (at + 1) & (size - 1);
      if ((table[at] as number) < 0) table[at] = v;
      first[v] = table[at] as number;
    }
    out[i] = first[v] as number;
  }
  return out;
}

/** The triangles whose three corners are three vertices. */
function withArea(indices: Uint32Array): Uint32Array {
  let to = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] as number;
    const b = indices[i + 1] as number;
    const c = indices[i + 2] as number;
    if (a === b || b === c || c === a) continue;
    indices[to] = a;
    indices[to + 1] = b;
    indices[to + 2] = c;
    to += 3;
  }
  return indices.slice(0, to);
}

/** `column`'s numbers for the vertices kept, in their new order. */
function gathered({ lanes, values }: Column, old: Uint32Array): Int32Array {
  const out = new Int32Array(old.length * lanes);
  for (let v = 0; v < old.length; v++) {
    const from = (old[v] as number) * lanes;
    for (let k = 0; k < lanes; k++) out[v * lanes + k] = values[from + k] as number;
  }
  return out;
}
