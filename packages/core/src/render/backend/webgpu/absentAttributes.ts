/**
 * A lit vertex stage without the attributes its mesh has none of, each a constant in the text instead.
 *
 * **WebGPU has no disabled attribute**: a pipeline whose shader declares ten is given ten, and the ones a
 * mesh omits were read from a buffer that says the same thing for every vertex. A GPU that draws in tiles
 * reads every one of them for every vertex, twice: a field of plain cubes fetched sixteen attributes a
 * vertex of which eight were these, where the other backend hands the same values over once a draw.
 *
 * Read off the text the generator writes, one parameter and one copy of it each, so what it gives up is
 * being right about any other shape: an attribute not found exactly so is left as it was, which draws the
 * same and costs what it did. `absentAttributes.test.ts` holds every variant to the shape.
 */
import { ABSENT_ATTRIBUTE } from '../../vertexDefaults.ts';
import { INSTANCE_LOCATIONS, VERTEX_LAYOUT } from './buffers.ts';

/** The optional attributes a mesh has none of, by location, where `instanced` ones are its batch's. */
export function absentLocations(
  present: Readonly<Record<string, boolean>>,
  instanced: boolean,
): ReadonlyMap<number, readonly number[]> {
  const absent = new Map<number, readonly number[]>();
  for (const { name, shaderLocation, optional } of VERTEX_LAYOUT) {
    if (!optional || present[String(name)] === true) continue;
    if (instanced && INSTANCE_LOCATIONS.has(shaderLocation)) continue;
    const value = ABSENT_ATTRIBUTE[String(name)];
    if (value !== undefined) absent.set(shaderLocation, value);
  }
  return absent;
}

/** `code` with each of `absent` a constant, and the locations that became one. */
export function withoutAbsent(
  code: string,
  absent: ReadonlyMap<number, readonly number[]>,
): { readonly code: string; readonly gone: ReadonlySet<number> } {
  const gone = new Set<number>();
  let text = code;
  for (const [location, value] of absent) {
    const declared = new RegExp(
      `@location\\(${location}\\) (\\w+): (f32|vec[234]<f32>)(?:, |(?=\\)))`,
    );
    const found = declared.exec(text);
    if (found === null) continue;
    const [parameter, name, type] = found as unknown as [string, string, string];
    const copied = ` = ${name};`;
    if (text.split(copied).length !== 2) continue;
    /* The last of the list leaves the comma before it. */
    text = text.replace(parameter, '').replace(', ) ->', ') ->');
    text = text.replace(copied, ` = ${literal(type, value)};`);
    gone.add(location);
  }
  return { code: text, gone };
}

/** What a vertex reads where an attribute has fewer parts than it asks for: zero, and one for the last. */
function literal(type: string, value: readonly number[]): string {
  const number = (part: number): string => (Number.isInteger(part) ? `${part}.0` : String(part));
  if (type === 'f32') return number(value[0] ?? 0);
  const parts = Number(type[3]);
  const filled = Array.from({ length: parts }, (_, i) => value[i] ?? (i === 3 ? 1 : 0));
  return `${type}(${filled.map(number).join(', ')})`;
}
