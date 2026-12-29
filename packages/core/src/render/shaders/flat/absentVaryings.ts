/**
 * A lean lit program without what its mesh has none of: each a constant in the fragment stage, where every
 * vertex handed it over.
 *
 * **A GPU that draws in tiles writes what a vertex hands over to memory and reads it back for each tile.**
 * The lit stage takes thirty-one numbers a vertex, and a plain mesh has eleven of them to say: a field of a
 * quarter of a million cubes on an Adreno 740 took 9.0 million GPU cycles a frame with all of them and 5.5
 * without the rest. What it gives up is a program for each set of things a scene's meshes lack, which are
 * few, and which lean programs alone are cut to, compiled while the whole one draws.
 *
 * Done to the text, on both backends, because the two stages have to agree to the last number and a switch
 * cannot take a thing out of an interface.
 */
import { ABSENT_ATTRIBUTE } from '../../vertexDefaults.ts';

interface Varying {
  readonly name: string;
  readonly type: 'float' | 'vec3' | 'vec4' | 'int';
  /** The mesh's own arrays it is made from: one of them, and it is handed over. */
  readonly from: readonly string[];
  readonly value: readonly number[];
  /** Made from an instance's tint as well, so a batch always hands it over. */
  readonly tinted?: true;
}

const of = (name: string): readonly number[] => ABSENT_ATTRIBUTE[name] as readonly number[];
const channel = of('channel');

const VARYINGS: readonly Varying[] = [
  { name: 'vSpecular', type: 'float', from: ['specular'], value: of('specular') },
  { name: 'vUv', type: 'vec3', from: ['uvs', 'layers'], value: [0, 0, 0] },
  { name: 'vEmissiveColor', type: 'vec3', from: ['emissiveColor'], value: of('emissiveColor') },
  { name: 'vRoughness', type: 'float', from: ['roughness'], value: of('roughness') },
  { name: 'vGrain', type: 'float', from: ['grain'], value: of('grain') },
  { name: 'vRelief', type: 'float', from: ['relief'], value: of('relief') },
  { name: 'vTangent', type: 'vec4', from: ['tangents'], value: of('tangents') },
  { name: 'vHasTangents', type: 'int', from: ['tangents'], value: [0] },
  { name: 'vSkyDirect', type: 'float', from: ['channel'], value: [channel[1] as number] },
  { name: 'vAlpha', type: 'float', from: ['channel'], value: [channel[2] as number], tinted: true },
  { name: 'vThickness', type: 'float', from: ['channel'], value: [channel[3] as number] },
];

/**
 * Which of them a mesh has nothing to say in, one bit each: what its lean programs are cut without.
 * `tinted` is a draw of instances with a colour or an opacity of their own among them.
 */
export function absentVaryings(has: (attribute: string) => boolean, tinted: boolean): number {
  let absent = 0;
  VARYINGS.forEach((varying, bit) => {
    if (!(tinted && varying.tinted === true) && !varying.from.some(has)) absent |= 1 << bit;
  });
  return absent;
}

export interface LitStages {
  readonly vertex: string;
  readonly fragment: string;
}

/**
 * The colour and the glow where every vertex of the mesh shares them, which WebGL2's fragment stage reads as
 * a uniform. Beside the bits above and not among them: what stands for each is the mesh's
 * own value and not one the text can say. Four numbers a vertex fewer, and 1.1 million of the 4.3 million
 * cycles those cubes were down to.
 */
export const SHARED_COLOR = 1 << 20;
export const SHARED_GLOW = 1 << 21;

const bitOf = (name: string): number => 1 << VARYINGS.findIndex((varying) => varying.name === name);
/** Of what `absentVaryings` counts: a mesh with no coordinates, and one with no relief of its own. */
export const NO_COORDINATES = bitOf('vUv');
export const NO_RELIEF = bitOf('vRelief');

/**
 * What a batch's record says that a draw of it does not read, by attribute location, as what it would
 * have read: the tint where no instance has one, and the texture cell where the mesh has no coordinates.
 */
export function unreadOfInstance(absent: number): ReadonlyMap<number, readonly number[]> {
  const unread = new Map<number, readonly number[]>();
  if ((absent & NO_COORDINATES) !== 0) unread.set(14, [1, 1, 0, 0]);
  if ((absent & bitOf('vAlpha')) !== 0) unread.set(15, [1, 1, 1, 1]);
  return unread;
}

/** A varying's whole declaration in a stage, or null where the stage has none. */
const declared = (glsl: string, way: 'in' | 'out', type: string, name: string): string | null =>
  new RegExp(`(?:(?:flat|centroid) )?\\b${way} ${type} ${name};`).exec(glsl)?.[0] ?? null;

/** Both GLSL stages with each of `absent` a constant in the one that reads it. */
export function withoutVaryingsGlsl(stages: LitStages, absent: number): LitStages {
  let { vertex, fragment } = stages;
  each(absent, ({ name, type, value }) => {
    /* However it is read across a triangle: as it lies, flat, or inside it alone. */
    const made = declared(vertex, 'out', type, name);
    const read = declared(fragment, 'in', type, name);
    if (made === null || read === null) return;
    vertex = vertex.replace(made, `${type} ${name};`);
    fragment = fragment.replace(read, `const ${type} ${name} = ${glslOf(type, value)};`);
  });
  /* A draw's tint multiplies the colour it shares, where the vertex stage would have; a batch that is drawn so has none. */
  const color = /\buniform vec3 uTint;/.test(vertex)
    ? 'uniform vec3 uSharedColor;\nuniform vec3 uTint;\n#define vColor (uSharedColor * uTint)\n'
    : 'uniform vec3 uSharedColor;\n#define vColor uSharedColor\n';
  for (const [bit, type, name, shared] of [
    [SHARED_COLOR, 'vec3', 'vColor', color],
    [SHARED_GLOW, 'float', 'vEmissive', 'uniform float vEmissive;'],
  ] as const) {
    if ((absent & bit) === 0) continue;
    vertex = vertex.replace(declared(vertex, 'out', type, name) ?? '', `${type} ${name};`);
    fragment = fragment.replace(declared(fragment, 'in', type, name) ?? '', shared);
  }
  for (const [location, value] of unreadOfInstance(absent)) {
    vertex = vertex.replace(
      new RegExp(`layout\\(location = ${location}\\) in vec4 (aInstance\\w+);`),
      (_, name: string) => `const vec4 ${name} = ${glslOf('vec4', value)};`,
    );
  }
  return { vertex, fragment };
}

/** The same of the generated WGSL, where a stage's interface is a struct and an argument list. */
export function withoutVaryingsWgsl(stages: LitStages, absent: number): LitStages {
  let { vertex, fragment } = stages;
  each(absent, ({ name, type, value }) => {
    const taken = new RegExp(
      `@location\\((\\d+)\\) (?:@interpolate\\([^)]*\\) )?${name}: [^,)]+?(?:, |(?=\\) ->))`,
    ).exec(fragment);
    const copied = `${name}_1 = ${name};`;
    const returned = /return VertexOutput\(([^;]*)\);/.exec(vertex);
    const struct = /struct VertexOutput \{\n([^}]*)\}/.exec(vertex);
    if (taken === null || returned === null || struct === null || !fragment.includes(copied))
      return;
    const members = (struct[1] as string).trimEnd().split('\n');
    const at = members.findIndex((member) => member.includes(`@location(${taken[1]})`));
    const handed = (returned[1] as string).split(', ');
    if (at < 0 || handed[at] !== name || handed.length !== members.length) return;
    members.splice(at, 1);
    handed.splice(at, 1);
    vertex = vertex
      .replace(struct[0], `struct VertexOutput {\n${members.join('\n')}\n}`)
      .replace(returned[0], `return VertexOutput(${handed.join(', ')});`);
    fragment = fragment
      .replace(taken[0], '')
      .replace(', ) ->', ') ->')
      .replace(copied, `${name}_1 = ${wgslOf(type, value)};`);
  });
  return { vertex, fragment };
}

function each(absent: number, cut: (varying: Varying) => void): void {
  VARYINGS.forEach((varying, bit) => {
    if ((absent & (1 << bit)) !== 0) cut(varying);
  });
}

const real = (part: number): string => (Number.isInteger(part) ? `${part}.0` : String(part));

function glslOf(type: Varying['type'], value: readonly number[]): string {
  if (type === 'int') return String(value[0]);
  return type === 'float' ? real(value[0] as number) : `${type}(${value.map(real).join(', ')})`;
}

function wgslOf(type: Varying['type'], value: readonly number[]): string {
  if (type === 'int') return `${value[0]}i`;
  if (type === 'float') return real(value[0] as number);
  return `${type}<f32>(${value.map(real).join(', ')})`;
}
