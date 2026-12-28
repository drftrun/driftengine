/**
 * The lamps of the lit stage in a uniform block, on WebGL2.
 *
 * **What it is for is the row count.** A fragment stage is promised 224 vectors of loose uniforms, and an Adreno reports
 * 256; a lamp takes ten of them and twenty with its shadows, a rectangle six and fourteen, so sixteen lamps alone are more
 * than a phone has. The lit program was built with eight there, or four, and the same scene was lit by a quarter of its
 * lamps on a phone's WebGL2 and by all of them everywhere else. A block is another store: sixteen kilobytes are promised,
 * of which all of this is six, and none of it is counted against the vectors.
 *
 * **The source is rewritten and not written so**, because the WebGPU stage is generated from it, where every uniform is in
 * a block already: `lightsInBlock` moves the declarations and leaves every name, so nothing that reads one changes.
 *
 * The weather's five rows are in it as well (`shaders/flat/weather.ts`): the same for a whole pass, and past what was left.
 *
 * And it is one buffer for every lit program, filled once as a pass opens, where the loose arrays were uploaded into each.
 *
 * What it gives up: a program's lamps can no longer be told apart from another's within one pass, which nothing did. What
 * would make it wrong is a caller's own pass binding a buffer at `LIGHT_BLOCK_BINDING` and leaving it there.
 */

import type { AreaLightBuffer } from './areaLights.ts';
import type { ResolvedAreaShadows } from './areaShadowSet.ts';
import { packedAreaSizesAndDoors, type ResolvedPointLights } from './lightBudget.ts';
import type { Environment } from './environment.ts';
import type { Shelter } from './falling.ts';
import type { ResolvedPointShadows } from './pointShadowImage.ts';
import { WEATHER_FLOATS, resolveWeather } from './surfaceScene.ts';

/** The last of the twenty-four a context is promised: a caller's own blocks are numbered from 0. */
export const LIGHT_BLOCK_BINDING = 23;
export const LIGHT_BLOCK = 'LitLights';

/** `uniform vec3 uLightPos[MAX_LIGHTS];`: an array with an element a lamp or a rectangle, or the weather's rows, and what comes after it. */
const PER_LIGHT =
  /^uniform\s+(?:highp\s+)?(float|int|vec3|vec4)\s+(\w+)\[(MAX_LIGHTS|MAX_AREA_LIGHTS|WEATHER_ROWS)\];(.*)$/gm;

/** The lit fragment source with its arrays of lamps in one block, declared where the first of them was. */
export function lightsInBlock(source: string): string {
  const members: string[] = [];
  let at = -1;
  const without = source.replace(
    PER_LIGHT,
    (_line, type: string, name: string, size: string, rest: string, offset: number) => {
      if (at < 0) at = offset;
      members.push(`  highp ${type} ${name}[${size}];`);
      return rest.trim();
    },
  );
  if (at < 0) return source;
  /* The last declaration may be behind a size defined after the first: the block goes after both of them. */
  const defined = [...without.matchAll(/^#define (?:MAX_(?:AREA_)?LIGHTS|WEATHER_ROWS) .*$/gm)].at(
    -1,
  );
  const after = (defined?.index ?? at) + (defined?.[0].length ?? 0);
  const block = `\nlayout(std140) uniform ${LIGHT_BLOCK} {\n${members.join('\n')}\n};\n`;
  return without.slice(0, after) + block + without.slice(after);
}

interface Member {
  /** Its first row of the block: a row is four words, and every element of an array begins one. */
  readonly row: number;
  /** How many elements it was declared with. */
  readonly length: number;
}

/** Where each array lies in the block, read from the source that declares it. Empty where there is none. */
export function lightBlockLayout(source: string): ReadonlyMap<string, Member> {
  const layout = new Map<string, Member>();
  const start = source.indexOf(`uniform ${LIGHT_BLOCK} {`);
  if (start < 0) return layout;
  const sizes = new Map(
    [...source.matchAll(/^#define (MAX_(?:AREA_)?LIGHTS|WEATHER_ROWS) (\d+)/gm)].map(
      ([, name, size]) => [name, Number(size)],
    ),
  );
  let row = 0;
  for (const [, name, size] of source
    .slice(start, source.indexOf('};', start))
    .matchAll(/^\s*highp \w+ (\w+)\[(\w+)\];/gm)) {
    const length = sizes.get(size as string);
    if (length === undefined) throw new Error(`lightBlock: ${name}[${size}] has no size`);
    layout.set(name as string, { row, length });
    row += length;
  }
  return layout;
}

/** The buffer behind the block: filled by name, sent whole. One for every lit program of a renderer. */
export class LightBlock {
  readonly floats: Float32Array;
  readonly ints: Int32Array;
  private readonly layout: ReadonlyMap<string, Member>;
  private readonly bytes: ArrayBuffer;
  private readonly buffer: WebGLBuffer | null;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    source: string,
  ) {
    this.layout = lightBlockLayout(source);
    let rows = 0;
    for (const { length } of this.layout.values()) rows += length;
    this.bytes = new ArrayBuffer(Math.max(1, rows) * 16);
    this.floats = new Float32Array(this.bytes);
    this.ints = new Int32Array(this.bytes);
    this.buffer = gl.createBuffer();
  }

  /** An array of `width` numbers a lamp into its place, an int as an int. One the source does not declare goes nowhere. */
  put(name: string, values: Float32Array | Int32Array, width: number): void {
    const member = this.layout.get(name);
    if (member === undefined) return;
    const into = values instanceof Int32Array ? this.ints : this.floats;
    const count = Math.min(member.length, Math.floor(values.length / width));
    for (let i = 0; i < count; i++) {
      const at = (member.row + i) * 4;
      for (let k = 0; k < width; k++) into[at + k] = values[i * width + k] as number;
    }
  }

  /** What was put, sent and bound where every lit program looks. As a pass opens, whose draws are after it in the stream. */
  upload(): void {
    const { gl } = this;
    gl.bindBufferBase(gl.UNIFORM_BUFFER, LIGHT_BLOCK_BINDING, this.buffer);
    /* The whole store given again and not a part of it rewritten: the last pass's draws may still be reading the old one. */
    gl.bufferData(gl.UNIFORM_BUFFER, this.bytes, gl.STREAM_DRAW);
  }

  /** Point a program that was just linked at it. */
  attach(program: WebGLProgram): void {
    const { gl } = this;
    const index = gl.getUniformBlockIndex(program, LIGHT_BLOCK);
    /* A program cut to no lamp at all has no block left. */
    if (index !== gl.INVALID_INDEX) gl.uniformBlockBinding(program, index, LIGHT_BLOCK_BINDING);
  }

  dispose(): void {
    this.gl.deleteBuffer(this.buffer);
  }
}

/** Every array of the block, which the five functions below write between them. */
export const LIGHT_BLOCK_NAMES: readonly string[] = [
  'uLightPos',
  'uLightColor',
  'uLightRadius',
  'uLightSourceRadius',
  'uLightWeight',
  'uLightDir',
  'uLightCone',
  'uLightIesProfile',
  'uLightIesAxis',
  'uLightCookie',
  'uAreaLightPos',
  'uAreaLightColor',
  'uAreaLightRight',
  'uAreaLightUp',
  'uAreaLightSize',
  'uAreaLightTwoSided',
  'uPointShadowLayer',
  'uPointShadowProjection',
  'uPointShadowNear',
  'uPointShadowSize',
  'uPointShadowWeight',
  'uLivePointShadowLayer',
  'uLivePointShadowProjection',
  'uLivePointShadowNear',
  'uLivePointShadowSize',
  'uLivePointShadowWeight',
  'uAreaShadowLayer',
  'uAreaShadowFar',
  'uAreaShadowNear',
  'uAreaShadowWeight',
  'uLiveAreaShadowLayer',
  'uLiveAreaShadowFar',
  'uLiveAreaShadowNear',
  'uLiveAreaShadowWeight',
  'uWeather',
];

/** `bindPointLights`'s arrays, for the block. Each is read for every lamp there is, so each is written. */
export function putPointLights(block: LightBlock, lights: ResolvedPointLights): void {
  if (lights.count === 0) return;
  block.put('uLightPos', lights.positions, 3);
  block.put('uLightColor', lights.colors, 3);
  block.put('uLightRadius', lights.radii, 1);
  block.put('uLightSourceRadius', lights.sourceRadii, 1);
  block.put('uLightWeight', lights.weights, 1);
  block.put('uLightDir', lights.directions, 3);
  block.put('uLightCone', lights.conesAndFalloffs, 4);
  block.put('uLightIesProfile', lights.iesProfiles, 1);
  block.put('uLightIesAxis', lights.axesAndChannels, 4);
  block.put('uLightCookie', lights.cookies, 1);
}

/** `bindAreaLights`'s. */
export function putAreaLights(block: LightBlock, lights: AreaLightBuffer | null | undefined): void {
  if (!lights || lights.count === 0) return;
  block.put('uAreaLightPos', lights.positions, 3);
  block.put('uAreaLightColor', lights.colors, 3);
  block.put('uAreaLightRight', lights.right, 3);
  block.put('uAreaLightUp', lights.up, 3);
  block.put('uAreaLightSize', packedAreaSizesAndDoors(lights), 4);
  block.put('uAreaLightTwoSided', lights.twoSided, 1);
}

/** What stands before each lamp: its still map and its live one. */
export function putPointShadows(block: LightBlock, shadows: ResolvedPointShadows): void {
  block.put('uPointShadowLayer', shadows.layers, 1);
  /* Origin and far plane in one row; see `uPointShadowProjection` in the preamble. */
  block.put('uPointShadowProjection', shadows.projections, 4);
  block.put('uPointShadowNear', shadows.near, 1);
  block.put('uPointShadowSize', shadows.sourceRadius, 1);
  block.put('uPointShadowWeight', shadows.presence, 1);
  block.put('uLivePointShadowLayer', shadows.liveLayers, 1);
  block.put('uLivePointShadowProjection', shadows.liveProjections, 4);
  block.put('uLivePointShadowNear', shadows.liveNear, 1);
  block.put('uLivePointShadowSize', shadows.liveSourceRadius, 1);
  block.put('uLivePointShadowWeight', shadows.liveWeights, 1);
}

const WEATHER = new Float32Array(WEATHER_FLOATS);

/** What the weather leaves on the ground, and where none of it reaches. Answers whether the scene has any. */
export function putWeather(block: LightBlock, env: Environment, shelter: Shelter): boolean {
  const has = resolveWeather(env, shelter, WEATHER);
  block.put('uWeather', WEATHER, 4);
  return has;
}

/** And before each rectangle: layers of the array the lamps' maps are in, -1 for none. */
export function putAreaShadows(block: LightBlock, shadows: ResolvedAreaShadows): void {
  block.put('uAreaShadowLayer', shadows.layer, 1);
  block.put('uAreaShadowFar', shadows.far, 1);
  block.put('uAreaShadowNear', shadows.near, 1);
  block.put('uAreaShadowWeight', shadows.weight, 1);
  block.put('uLiveAreaShadowLayer', shadows.liveLayer, 1);
  block.put('uLiveAreaShadowFar', shadows.liveFar, 1);
  block.put('uLiveAreaShadowNear', shadows.liveNear, 1);
  block.put('uLiveAreaShadowWeight', shadows.liveWeight, 1);
}
