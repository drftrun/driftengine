/**
 * A surface written by whoever uses the engine: code that says what a point of a material is made of, before
 * any light reaches it.
 *
 * **It is compiled into the lit stage and lit by it.** What it answers — colour, roughness, metal, normal,
 * opacity, light of its own — goes where a texture's would, so the sun and its shadow, every lamp, the
 * environment, decals and the fog fall on it as on any other surface. It is a surface model (`customModel`),
 * so a scene that has none compiles nothing of it, and each code is a program of its own.
 *
 * **Both texts are the caller's.** The engine's own shaders are written in GLSL and turned into WGSL when it
 * is built, and a caller's are not there then. `surfaceFromGlsl` makes the second from the first, for what
 * surfaces are usually written with; the game package does it for a whole shader file. Each declares one function, `surfaceCode`, with exactly this signature, and may call `customPicture`:
 *
 * ```glsl
 * void surfaceCode(
 *   inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
 *   inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more);
 * vec4 customPicture(vec2 uv);  // the material's `modelMap`, or white
 * vec4 customPictureOf(int which, vec2 uv, float layer);  // any of `pictures`, 0 the one above, or white
 * vec4 customPictureLod(int which, vec2 uv, float layer, float level);  // the same at a level of its chain
 * vec4 customPictureGrad(int which, vec2 uv, float layer, vec2 ddx, vec2 ddy);  // the same along given gradients
 * ```
 * ```wgsl
 * fn surfaceCode(
 *   albedo: ptr<function, vec3<f32>>, roughness: ptr<function, f32>, metal: ptr<function, f32>,
 *   normal: ptr<function, vec3<f32>>, alpha: ptr<function, f32>, glow: ptr<function, vec3<f32>>,
 *   position: vec3<f32>, uv: vec2<f32>, toEye: vec3<f32>, values: vec4<f32>, more: vec4<f32>)
 * fn customPicture(uv: vec2<f32>) -> vec4<f32>
 * fn customPictureOf(which: i32, uv: vec2<f32>, layer: f32) -> vec4<f32>
 * fn customPictureLod(which: i32, uv: vec2<f32>, layer: f32, level: f32) -> vec4<f32>
 * fn customPictureGrad(which: i32, uv: vec2<f32>, layer: f32, ddx: vec2<f32>, ddy: vec2<f32>) -> vec4<f32>
 * ```
 *
 * The last two take no derivative of their own, so they may be read in a loop that some pixels leave before others: a
 * relief traced step by step, which stops where the relief is under a pixel. The first two may not. Given the screen's own
 * gradients, the third reads what the plain read does but at edges where a picture is shrunk: there a device may take a
 * neighbouring level, since the gradients a code takes are a pixel's and the ones a plain read takes are its block of
 * four's (measured on the RX 9070 XT: 188 pixels of a frame of pictures, alike on both backends).
 *
 * `values` is the first four of the model's numbers and `more.xy` the next two; `more.z` is its time, in
 * seconds: the renderer's (`setAnimationTime`) unless the model has one of its own. Colours are linear. What else
 * either text declares may be called anything: `surfaceNames.ts` keeps it apart from the lit stage's own names.
 *
 * **What it gives up**: the shape stays the mesh's, and a surface that throws points away (`discard`) still
 * casts the shadow of the whole, since the shadow maps are drawn by another program.
 */
import { SURFACE_MODEL_SWITCH, hasCoat } from './surfaceModel.ts';
import type { SurfaceModel, SurfaceModelKind } from './surfaceModel.ts';
import { ownNames } from './surfaceNames.ts';

/** The two texts of one surface, under a name made from what they say. */
export interface SurfaceCode {
  readonly id: string;
  /** What its programs are kept under. */
  readonly key: ModelKey;
  readonly glsl: string;
  readonly wgsl: string;
}

const known = new Map<string, SurfaceCode>();

/** FNV-1a, in two halves: the same texts are the same program, whoever made them. */
function named(text: string): string {
  let [a, b] = [0x811c9dc5, 0x01000193];
  for (let i = 0; i < text.length; i += 1) {
    const at = text.charCodeAt(i);
    a = Math.imul(a ^ at, 0x01000193);
    b = Math.imul(b ^ (at + i), 0x811c9dc5);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** A surface from its two texts. The same two are the same surface. */
export function surfaceCode(texts: { readonly glsl: string; readonly wgsl: string }): SurfaceCode {
  for (const [kind, text] of Object.entries(texts))
    if (!/\bsurfaceCode\s*\(/.test(text))
      throw new Error(`surfaceCode: the ${kind} text declares no function called surfaceCode`);
  const id = named(`${texts.glsl}\0${texts.wgsl}`);
  let code = known.get(id);
  if (code === undefined)
    known.set(id, (code = Object.freeze({ id, key: `custom:${id}` as const, ...texts })));
  return code;
}

/** Which program a model is shaded by: its kind, and for code of the caller's, which. */
export type ModelKey = Exclude<SurfaceModelKind, 'custom'> | 'lightmap:coat' | `custom:${string}`;

export function modelKeyOf(model: SurfaceModel | null | undefined): ModelKey | null {
  if (model === null || model === undefined) return null;
  /* Asked at every draw, so nothing is put together here. */
  if (model.kind === 'lightmap') return hasCoat(model) ? 'lightmap:coat' : 'lightmap';
  return model.kind === 'custom' ? model.code.key : model.kind;
}

/** The kind a key is of. */
export const kindOfKey = (key: ModelKey): SurfaceModelKind =>
  key.startsWith('custom:')
    ? 'custom'
    : key === 'lightmap:coat'
      ? 'lightmap'
      : (key as SurfaceModelKind);

/** The lit stage's switches that a key turns on: one, and two for a page under a coat. */
export const switchesOf = (key: ModelKey): readonly string[] =>
  key === 'lightmap:coat'
    ? [SURFACE_MODEL_SWITCH.lightmap, SURFACE_MODEL_SWITCH.finish]
    : [SURFACE_MODEL_SWITCH[kindOfKey(key)]];

const codeOf = (key: ModelKey): SurfaceCode => {
  const code = known.get(key.slice('custom:'.length));
  if (code === undefined) throw new Error(`surfaceCode: ${key} names no code that was made`);
  return code;
};

const HOOK_GLSL = /void customSurface\(([^)]*)\)\s*\{[\s\S]*?\n\}/;

/** The lit stage with a caller's code where its own says nothing, for WebGL2. */
export function surfaceCodeGlsl(source: string, key: ModelKey): string {
  if (kindOfKey(key) !== 'custom') return source;
  const found = HOOK_GLSL.exec(source);
  if (found === null) throw new Error('surfaceCode: the lit stage has no place for a surface');
  const given = (found[1] as string).split(',').map((one) => /(\w+)\s*$/.exec(one.trim())?.[1]);
  const call = `surfaceCode(${given.join(', ')});`;
  return (
    source.slice(0, found.index) +
    `${ownNames(codeOf(key).glsl, 'glsl')}\nvoid customSurface(${found[1]}) {\n  ${call}\n}` +
    source.slice(found.index + found[0].length)
  );
}

/** A function of generated WGSL by the name it had in GLSL: what naga calls it, what it takes, and where it is. */
function functionIn(
  text: string,
  name: string,
): {
  readonly called: string;
  readonly given: readonly { readonly name: string; readonly type: string }[];
  readonly from: number;
  readonly to: number;
} | null {
  const head = new RegExp(`fn (${name}\\w*)\\s*\\(`).exec(text);
  if (head === null) return null;
  let at = head.index + head[0].length;
  const start = at;
  for (let depth = 1; depth > 0 && at < text.length; at += 1)
    if (text[at] === '(') depth += 1;
    else if (text[at] === ')') depth -= 1;
  const given: { name: string; type: string }[] = [];
  let [depth, from] = [0, 0];
  const inside = text.slice(start, at - 1);
  const take = (to: number): void => {
    const one = inside.slice(from, to).trim();
    if (one !== '') {
      const colon = one.indexOf(':');
      given.push({ name: one.slice(0, colon).trim(), type: one.slice(colon + 1).trim() });
    }
    from = to + 1;
  };
  for (let i = 0; i < inside.length; i += 1)
    if (inside[i] === '<') depth += 1;
    else if (inside[i] === '>') depth -= 1;
    else if (inside[i] === ',' && depth === 0) take(i);
  take(inside.length);
  /* The body, which is the caller's to replace: from its brace to the one that closes it. */
  const open = text.indexOf('{', at);
  let to = open + 1;
  for (let deep = 1; deep > 0 && to < text.length; to += 1)
    if (text[to] === '{') deep += 1;
    else if (text[to] === '}') deep -= 1;
  return { called: head[1] as string, given, from: open, to };
}

/** How many of `surfaceCode`'s values it may write: the first six, each through a pointer. */
const WRITTEN = 6;
const isPointer = (type: string): boolean => type.startsWith('ptr<');

/** The same for WebGPU, where the lit stage is text that naga wrote and every value may come through a pointer. */
export function surfaceCodeWgsl(written: string, key: ModelKey | null): string {
  if (key === null || kindOfKey(key) !== 'custom') return written;
  /* The lit stage has a function of that name already, which takes a pointer. The caller's takes a value. */
  const text = written.replace(/\bcustomPicture(Of|Lod|Grad)?\b/g, 'customPicture$1Held');
  const hook = functionIn(text, 'customSurface');
  const picture = functionIn(text, 'customTexel');
  const among = functionIn(text, 'customAmong');
  const level = functionIn(text, 'customLevelAmong');
  const graded = functionIn(text, 'customGradAmong');
  if (hook === null || picture === null || among === null || level === null || graded === null)
    throw new Error('surfaceCode: the lit stage has no place for a surface');
  const call = hook.given.map(({ name, type }, i) =>
    i < WRITTEN || !isPointer(type) ? name : `(*${name})`,
  );
  const reads = isPointer(picture.given[0]?.type ?? '') ? 'var at = uv;\n  return ' : 'return ';
  const how = isPointer(picture.given[0]?.type ?? '') ? '(&at)' : 'uv';
  /* The same of any of them, each value in a variable of its own where the lit stage wants a pointer. */
  const [number, place] = among.given.map(({ type }) => isPointer(type));
  /* A value in a variable of its own where the lit stage wants a pointer, as above, for each of a function's values. */
  const pass = (
    fn: { readonly given: readonly { readonly type: string }[] },
    names: readonly string[],
  ): string =>
    names.map((name, i) => (isPointer(fn.given[i]?.type ?? '') ? `(&${name})` : name)).join(', ');
  return (
    `${text.slice(0, hook.from)}{\n  surfaceCode(${call.join(', ')});\n  return;\n}` +
    `${text.slice(hook.to)}\n` +
    `fn customPicture(uv: vec2<f32>) -> vec4<f32> {\n  ${reads}${picture.called}(${how});\n}\n` +
    'fn customPictureOf(which: i32, uv: vec2<f32>, layer: f32) -> vec4<f32> {\n' +
    '  var number = which;\n  var at = vec3<f32>(uv, layer);\n' +
    `  return ${among.called}(${number ? '(&number)' : 'number'}, ${place ? '(&at)' : 'at'});\n}\n` +
    'fn customPictureLod(which: i32, uv: vec2<f32>, layer: f32, level: f32) -> vec4<f32> {\n' +
    '  var number = which;\n  var at = vec3<f32>(uv, layer);\n  var lod = level;\n' +
    `  return ${level.called}(${pass(level, ['number', 'at', 'lod'])});\n}\n` +
    'fn customPictureGrad(which: i32, uv: vec2<f32>, layer: f32, ddx: vec2<f32>, ddy: vec2<f32>) -> vec4<f32> {\n' +
    '  var number = which;\n  var at = vec3<f32>(uv, layer);\n  var across = ddx;\n  var down = ddy;\n' +
    `  return ${graded.called}(${pass(graded, ['number', 'at', 'across', 'down'])});\n}\n` +
    `${ownNames(codeOf(key).wgsl, 'wgsl')}\n`
  );
}
