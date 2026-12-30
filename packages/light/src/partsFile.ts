/**
 * The parts of a bake as bytes, to keep beside a level: whoever wants its sky a little bluer makes new pages of them in a moment
 * and traces nothing.
 */
import { type DrftData, dataNamed, floatOf, halfOf, readDrft, writeDrft } from '@driftengine/drft';
import type { LightBefore } from './again.ts';
import type { LightParts } from './grade.ts';

/** What was traced as bytes to keep, so that a new look traces nothing. */
export function packParts({ names, pages, cells, light, air }: LightParts): Uint8Array {
  const data: DrftData[] = [
    { name: 'parts', values: JSON.stringify({ names, pages }) },
    { name: 'page', values: cells.page },
    { name: 'at', values: cells.at },
    { name: 'normals', values: cells.normals, width: 3 },
    ...light.map((one, i) => ({ name: `light ${i}`, values: Uint16Array.from(one, halfOf) })),
    ...(air === undefined
      ? []
      : [
          { name: 'air', values: air.positions, width: 3 },
          ...air.light.map((one, i) => ({
            name: `air ${i}`,
            values: Uint16Array.from(one, halfOf),
          })),
        ]),
  ];
  return new Uint8Array(writeDrft({ meshes: [], data }));
}

/** What `packParts` kept, for `grade`. */
export function unpackParts(bytes: ArrayBuffer): LightParts {
  const { data } = readDrft(bytes);
  const { names, pages } = JSON.parse(dataNamed(data, 'parts') as string) as Pick<
    LightParts,
    'names' | 'pages'
  >;
  const air = data.some(({ name }) => name === 'air')
    ? (dataNamed(data, 'air') as Float32Array)
    : undefined;
  return {
    names,
    pages,
    cells: {
      page: dataNamed(data, 'page') as Uint8Array,
      at: dataNamed(data, 'at') as Uint32Array,
      normals: dataNamed(data, 'normals') as Float32Array,
    },
    light: names.map((_, i) =>
      Float32Array.from(dataNamed(data, `light ${i}`) as Uint16Array, floatOf),
    ),
    ...(air === undefined
      ? {}
      : {
          air: {
            positions: air,
            light: names.map((_, i) =>
              Float32Array.from(dataNamed(data, `air ${i}`) as Uint16Array, floatOf),
            ),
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
    ...light.map((one, i) => ({ name: `light ${i}`, values: Uint16Array.from(one, halfOf) })),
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
    light: said.parts.map((_, i) =>
      Float32Array.from(dataNamed(data, `light ${i}`) as Uint16Array, floatOf),
    ),
  };
}
