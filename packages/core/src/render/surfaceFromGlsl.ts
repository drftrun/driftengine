/**
 * A surface written once, in GLSL, for both backends.
 *
 * `surfaceCode` takes a surface in both languages. This takes it in the first, as `surfaceCode` says its one function, and
 * says it again in the second, so there are not two to keep alike.
 *
 * ```ts
 * const rust = surfaceFromGlsl(`
 * void surfaceCode(
 *   inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
 *   inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
 * ) { roughness = mix(0.2, 0.95, values.x); }`);
 * ```
 *
 * **It knows what surfaces are written with and no more**: numbers, vectors and matrices, functions with `inout` and
 * several to a name, constants, `if`, `for` and `while`, and the functions of GLSL that work on those. What it does not know
 * it refuses as the surface is made, by its line and in words: a structure, an array, a `#define`, a texture other than
 * `customPicture`, a type that does not fit. For any of those, give `surfaceCode` the two texts.
 *
 * Two things it evens out, and one it cannot. `dFdy` is up the screen on both, which by itself it is not. A name of yours may
 * be a word WGSL keeps for itself. But WebGPU refuses `customPicture`, `dFdx` and `dFdy` where one point comes by and the
 * next does not, in an `if` or a loop that turns on `position`, say. WebGL2 draws something there, and not always the same:
 * read first, and choose afterwards.
 *
 * Both answers of a `?:` are worked out, whichever is taken.
 */
import { surfaceCode, type SurfaceCode } from './surfaceCode.ts';
import { Program } from './surfaceGlsl/program.ts';

/** A surface from its GLSL alone: one function, `surfaceCode`, as the file's beginning says. Throws what it cannot translate, with its line. */
export function surfaceFromGlsl(glsl: string): SurfaceCode {
  return surfaceCode({ glsl, wgsl: new Program(glsl).whole() });
}
