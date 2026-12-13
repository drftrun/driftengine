/**
 * What each point of a Draco mesh carries: its position, its normal, its texture's place, and anything else the
 * encoder was given, each as the whole numbers it was rounded to and then as what those stand for.
 */
import { BitCoder, readSymbols, refuse, unfold, type DracoReader } from './bits.ts';
import type { Connectivity } from './connectivity.ts';
import type { Corners } from './corners.ts';
import { Octahedron, Turned } from './octahedron.ts';
import { bestKnownFirst, depthFirst, type Order } from './order.ts';
import {
  Added,
  Wrapped,
  fromBefore,
  fromFaces,
  fromParallelogram,
  fromPositions,
  fromSeveral,
  type Mend,
  type Predictor,
  type Surface,
} from './predict.ts';

/** What an attribute was for, of which this reads only whether it is the positions. */
const POSITION = 0;
/** How an attribute's values were brought to whole numbers. */
const PLAIN = 0;
const WHOLE = 1;
const ROUNDED = 2;
const DIRECTIONS = 3;

const TYPES = [
  null,
  Int8Array,
  Uint8Array,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  null,
  null,
  Float32Array,
  Float64Array,
  Uint8Array,
] as const;

export type Values =
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array;

/** One attribute, a value a point. */
export interface DracoAttribute {
  /** The number the file calls it by. */
  readonly id: number;
  readonly components: number;
  readonly normalized: boolean;
  readonly values: Values;
}

interface Described {
  readonly kind: number;
  readonly type: number;
  readonly components: number;
  readonly normalized: boolean;
  readonly id: number;
  coding: number;
}

/** A group of attributes written in one order. */
interface Group {
  readonly described: Described[];
  /** The mesh as they see it, or null for points in their own order. */
  readonly mesh: Corners | null;
  readonly order: () => Order | null;
  /** Each point's value, by its place in that order. */
  placeOf(point: number): number;
}

/** Positions as whole numbers, where other attributes are foretold from them. */
interface Portable {
  readonly values: Int32Array;
  readonly placeOf: (point: number) => number;
}

export function readAttributes(
  reader: DracoReader,
  points: number,
  connectivity: Connectivity | null,
): DracoAttribute[] {
  const groups = reader.u8();
  const makers = Array.from({ length: groups }, () =>
    connectivity === null ? null : { data: reader.i8(), corner: reader.u8(), walk: reader.u8() },
  );
  const described = makers.map(() => describe(reader));
  const out: DracoAttribute[] = [];
  let positions: Portable | null = null;
  makers.forEach((maker, i) => {
    const attributes = described[i] as Described[];
    const group =
      maker === null || connectivity === null
        ? inOrder(attributes, points)
        : overMesh(attributes, connectivity, maker, points);
    const count = group.order()?.corners.length ?? points;
    const held = attributes.map((attribute) => {
      const parts = attribute.coding === DIRECTIONS ? 2 : attribute.components;
      if (attribute.coding === PLAIN)
        return { parts, values: new Int32Array(0), plain: raw(reader, attribute, count) };
      const values = readWhole(reader, count, parts, group, connectivity, positions);
      if (attribute.kind === POSITION && positions === null) {
        positions = { values, placeOf: (point) => group.placeOf(point) };
      }
      return { parts, values, plain: null };
    });
    attributes.forEach((attribute, k) => {
      const { values, plain } = held[k] as (typeof held)[number];
      out.push(opened(reader, attribute, values, plain, group, points));
    });
  });
  return out;
}

function describe(reader: DracoReader): Described[] {
  const out: Described[] = Array.from({ length: reader.varint() }, () => ({
    kind: reader.u8(),
    type: reader.u8(),
    components: reader.u8(),
    normalized: reader.u8() !== 0,
    id: reader.varint(),
    coding: PLAIN,
  }));
  for (const attribute of out) attribute.coding = reader.u8();
  return out;
}

const inOrder = (described: Described[], points: number): Group => {
  void points;
  return { described, mesh: null, order: () => null, placeOf: (point) => point };
};

function overMesh(
  described: Described[],
  connectivity: Connectivity,
  maker: { data: number; corner: number; walk: number },
  points: number,
): Group {
  /* By the vertex, an attribute breaks at no seam; by the corner, it has a mesh of its own. */
  const seamed = maker.corner !== 0;
  const mesh = seamed
    ? (connectivity.seamed[maker.data] ?? refuse('an attribute over no mesh there is'))
    : connectivity.mesh;
  const order = maker.walk === 1 && !seamed ? bestKnownFirst(mesh) : depthFirst(mesh);
  const places = new Int32Array(points);
  for (let corner = 0; corner < mesh.corners; corner++) {
    places[connectivity.points[corner] as number] = order.places[mesh.vertexOf(corner)] as number;
  }
  return { described, mesh, order: () => order, placeOf: (point) => places[point] as number };
}

/** Whole numbers foretold, and the mistakes put right. */
function readWhole(
  reader: DracoReader,
  count: number,
  parts: number,
  group: Group,
  connectivity: Connectivity | null,
  positions: Portable | null,
): Int32Array {
  const method = reader.i8();
  const transform = method === -2 ? -1 : reader.i8();
  const total = count * parts;
  const out = new Int32Array(total);
  if (reader.u8() !== 0) out.set(readSymbols(reader, total, parts));
  else {
    const size = reader.u8();
    if (size < 1 || size > 4) refuse(`numbers of ${size} bytes`);
    for (let i = 0; i < total; i++) {
      let value = 0;
      for (let b = 0; b < size; b++) value |= reader.u8() << (b * 8);
      out[i] = value;
    }
  }
  if (method === -2) {
    for (let i = 0; i < total; i++) out[i] = unfold((out[i] as number) >>> 0);
    return out;
  }

  const order = group.order();
  const surface = (): Surface => {
    if (group.mesh === null || order === null || connectivity === null) {
      return refuse('a mesh to foretell by, where there are only points');
    }
    const at = positions;
    return {
      mesh: group.mesh,
      order,
      position: (place, into) => {
        if (at === null) return refuse('positions to foretell by, before there are any');
        const from = at.placeOf(connectivity.points[order.corners[place] as number] as number) * 3;
        for (let c = 0; c < 3; c++) into[c] = at.values[from + c] as number;
      },
    };
  };
  const mendOf = (): Mend => {
    if (transform === 1) return new Wrapped(parts, reader);
    if (transform === 3) return new Turned(reader);
    if (transform === 0) return new Added(parts);
    return refuse(`a way of putting a number right it does not name, ${transform}`);
  };

  let predictor: Predictor;
  let mend: Mend;
  if (method === 6) {
    mend = mendOf();
    if (!(mend instanceof Turned)) return refuse('normals put right as if they were not');
    predictor = fromFaces(surface(), mend.octahedron, new BitCoder(reader));
  } else {
    if (method === 0) predictor = fromBefore;
    else if (method === 1) predictor = fromParallelogram(surface());
    else if (method === 4) predictor = fromSeveral(surface(), reader);
    else if (method === 5) predictor = fromPositions(surface(), reader);
    else return refuse(`a way of foretelling it does not name, ${method}`);
    mend = mendOf();
  }
  if (total === 0) return out;
  if (!mend.whole) for (let i = 0; i < total; i++) out[i] = unfold((out[i] as number) >>> 0);
  predictor(out, parts, mend);
  return out;
}

/** Values written as they are. */
function raw(reader: DracoReader, { type, components }: Described, count: number): Values {
  const Type = TYPES[type];
  if (Type === null || Type === undefined) return refuse(`values of no type there is, ${type}`);
  const bytes = reader.run(count * components * Type.BYTES_PER_ELEMENT);
  return new Type(bytes.slice().buffer);
}

/** The values a point has, out of the whole numbers they were brought to. */
function opened(
  reader: DracoReader,
  attribute: Described,
  whole: Int32Array,
  plain: Values | null,
  group: Group,
  points: number,
): DracoAttribute {
  const { components, coding, id, normalized } = attribute;
  const Type = TYPES[attribute.type];
  if (Type === null || Type === undefined)
    return refuse(`values of no type there is, ${attribute.type}`);
  let values: Values;
  if (coding === ROUNDED) {
    const least = Array.from({ length: components }, () => reader.f32());
    const range = reader.f32();
    const step = range / (2 ** reader.u8() - 1);
    values = new Float32Array(points * components);
    for (let point = 0; point < points; point++) {
      const from = group.placeOf(point) * components;
      for (let c = 0; c < components; c++) {
        values[point * components + c] = (least[c] as number) + (whole[from + c] as number) * step;
      }
    }
  } else if (coding === DIRECTIONS) {
    const octahedron = new Octahedron(reader.u8());
    const directions = new Float32Array(points * 3);
    for (let point = 0; point < points; point++) {
      const from = group.placeOf(point) * 2;
      octahedron.direction(whole[from] as number, whole[from + 1] as number, directions, point * 3);
    }
    values = directions;
  } else if (coding === WHOLE || coding === PLAIN) {
    const source = plain ?? whole;
    values = new Type(points * components);
    for (let point = 0; point < points; point++) {
      const from = group.placeOf(point) * components;
      for (let c = 0; c < components; c++)
        values[point * components + c] = source[from + c] as number;
    }
  } else return refuse(`values kept in no way there is, ${coding}`);
  return { id, components, normalized, values };
}
