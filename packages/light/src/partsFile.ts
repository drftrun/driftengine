/**
 * The parts of a bake as bytes, to keep beside a level: whoever wants its sky a little bluer makes new pages of them in a moment
 * and traces nothing.
 */
import { type DrftData, dataNamed, floatOf, halfOf, readDrft, writeDrft } from '@driftengine/drft';
import type { LightBefore } from './again.ts';
import type { CornersOn } from './corners.ts';
import type { LightParts } from './grade.ts';

/** Numbers in half precision, and back. Gone over by hand: `from` with a function to call hands every one of millions over in an object of its own, which was fourteen of the forty-nine seconds a hall of 123,000 triangles took. */
function halves(from: Float32Array): Uint16Array {
  const out = new Uint16Array(from.length);
  for (let i = 0; i < from.length; i++) out[i] = halfOf(from[i]!);
  return out;
}
function floats(from: Uint16Array): Float32Array {
  const out = new Float32Array(from.length);
  for (let i = 0; i < from.length; i++) out[i] = floatOf(from[i]!);
  return out;
}

/** What was traced as bytes to keep, so that a new look traces nothing. */
export function packParts({
  names,
  pages,
  corners = [],
  cells,
  light,
  air,
}: LightParts): Uint8Array {
  const data: DrftData[] = [
    {
      name: 'parts',
      values: JSON.stringify({
        names,
        pages,
        corners: corners.map(({ mesh, copy, page, density }) => ({ mesh, copy, page, density })),
      }),
    },
    ...corners.map(({ at }, i) => ({ name: `corners ${i}`, values: at, width: 2 as const })),
    { name: 'page', values: cells.page },
    { name: 'at', values: cells.at },
    { name: 'normals', values: cells.normals, width: 3 },
    ...light.map((one, i) => ({ name: `light ${i}`, values: halves(one) })),
    ...(air === undefined
      ? []
      : [
          { name: 'air', values: air.positions, width: 3 },
          ...air.light.map((one, i) => ({
            name: `air ${i}`,
            values: halves(one),
          })),
        ]),
  ];
  return new Uint8Array(writeDrft({ meshes: [], data }));
}

/** What `packParts` kept, for `grade`. */
export function unpackParts(bytes: ArrayBuffer): LightParts {
  const { data } = readDrft(bytes);
  const {
    names,
    pages,
    corners = [],
  } = JSON.parse(dataNamed(data, 'parts') as string) as Pick<LightParts, 'names' | 'pages'> & {
    readonly corners?: readonly Omit<CornersOn, 'at'>[];
  };
  const air = data.some(({ name }) => name === 'air')
    ? (dataNamed(data, 'air') as Float32Array)
    : undefined;
  return {
    names,
    pages,
    corners: corners.map((one, i) => ({
      ...one,
      at: dataNamed(data, `corners ${i}`) as Float32Array,
    })),
    cells: {
      page: dataNamed(data, 'page') as Uint8Array,
      at: dataNamed(data, 'at') as Uint32Array,
      normals: dataNamed(data, 'normals') as Float32Array,
    },
    light: names.map((_, i) => floats(dataNamed(data, `light ${i}`) as Uint16Array)),
    ...(air === undefined
      ? {}
      : {
          air: {
            positions: air,
            light: names.map((_, i) => floats(dataNamed(data, `air ${i}`) as Uint16Array)),
          },
        }),
  };
}

/** What a bake leaves for the next one, as bytes. The light in it is rounded to half precision, which is finer than its noise. */
export function packBefore({
  whole,
  things,
  places,
  marks,
  parts,
  light,
}: LightBefore): Uint8Array {
  const data: DrftData[] = [
    { name: 'before', values: JSON.stringify({ whole, things, parts }) },
    { name: 'places', values: places, width: 6 },
    { name: 'marks', values: marks },
    ...light.map((one, i) => ({ name: `light ${i}`, values: halves(one) })),
  ];
  return new Uint8Array(writeDrft({ meshes: [], data }));
}

/** What the last bake left, read again, for one that traces only what changed. */
export function unpackBefore(bytes: ArrayBuffer): LightBefore {
  const { data } = readDrft(bytes);
  const said = JSON.parse(dataNamed(data, 'before') as string) as Pick<
    LightBefore,
    'whole' | 'things' | 'parts'
  >;
  return {
    ...said,
    places: dataNamed(data, 'places') as Float32Array,
    marks: dataNamed(data, 'marks') as Uint8Array,
    light: said.parts.map((_, i) => floats(dataNamed(data, `light ${i}`) as Uint16Array)),
  };
}
