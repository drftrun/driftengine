import { MORPH_TURN_BASE, MORPH_TURN_STEPS } from '../morphTexels.ts';
import { MAX_ACTIVE_MORPHS } from '../skinPalette.ts';

/**
 * The vertex-stage morph prelude: the delta texture, the weights, and their weighted sum.
 *
 * Included by `flat/index.ts` inside `#if MORPHED`, so `resolveConditionals` cuts every line out of
 * the variants that do not morph. **The same mechanism the joint palette established**, and that
 * is why this row was affordable: eleven attribute locations were already spoken for and glTF
 * morph wants up to twenty-four more, so an attribute per target was never going to fit. A vertex
 * data texture has no such budget.
 *
 * Measured, which is what §3.2 of the plan asks for: the second vertex flag takes the shader from
 * two variants to four for **1,674 gzipped bytes**, against 246,925 for one more *fragment* flag.
 * The worry that four diverging variants would dedupe far worse than two was wrong — they cost
 * about half again as much, not an order of magnitude.
 *
 * **Both pre-build estimates came in low, and by a similar factor.** The first flag was estimated
 * at 357 and cost 1,118; this one was estimated at 230 and cost 1,674. Both estimates were made by
 * splicing hand-written WGSL into a duplicated variant, which does not model what naga emits — its
 * temporaries, its entry-point parameters, and the uniform block that grows with the flag. Simulate
 * a permutation to learn its *order of magnitude* and regenerate to learn its cost.
 *
 * **Normals come with the positions, in the number a position leaves over** (`morphTexels.ts`), so a target that
 * turns the skin costs no second read. They were not moved at all until 4.27.1, on the ground that what it gave up was lighting
 * that lags the shape; a face rig is where that is the whole of it, and one that shipped had to work its normals out on the
 * processor and send them every time a face moved. What it costs is ten bits a way: see `morphTexels.ts`.
 */
export const MORPH_GLSL = `
/**
 * Every target's delta for every vertex, interleaved by vertex.
 *
 * Wrapped onto rows, because a mesh times its targets passes WebGL2's guaranteed 2048 texels at
 * 256 vertices with eight targets, which is a small mesh.
 */
uniform highp sampler2D uMorphDeltas;
/**
 * The targets this draw leans toward, two to a row: a weight and then which target it is, ended by a
 * weight of nothing. \`activeMorphs\` chooses them. Two to a row because a row is what an array
 * element costs on either backend, however little of it is used.
 */
uniform vec4 uMorphActive[${MAX_ACTIVE_MORPHS / 2}];
/** How many targets the mesh carries, which is how far apart two vertices' deltas are. */
uniform int uMorphTargetCount;
/** The texture's width, so the shader can turn a texel index into a row and a column. */
uniform int uMorphTextureWidth;
/** How far one step of a target's turn is, or nought where this mesh's targets turn nothing. */
uniform float uMorphTurnStep;

/** One target's turn of the normal, in steps: ten bits each way, counted from a float every device takes for a number. */
vec3 morphTurn(float word) {
  uint bits = floatBitsToUint(word) - ${MORPH_TURN_BASE}u;
  return vec3(
    float(int(bits & 1023u) - ${MORPH_TURN_STEPS}),
    float(int((bits >> 10) & 1023u) - ${MORPH_TURN_STEPS}),
    float(int((bits >> 20) & 1023u) - ${MORPH_TURN_STEPS}));
}

/**
 * The weighted sum of every leaning target's delta for this vertex, and the normal turned by the same.
 *
 * The loop bound is the compile-time maximum and the *break* is on the uniform, because GLSL ES
 * 3.00 requires a constant bound. A mesh with fifty targets and two of them leaning costs two reads
 * — and the branch is uniform across the draw, so nothing here falls foul of the 2026-08-07 rule
 * even before the observation that a vertex stage computes no derivatives.
 */
vec3 morphOffset(inout vec3 normal) {
  vec3 offset = vec3(0.0);
  vec3 turn = vec3(0.0);
  int first = gl_VertexID * uMorphTargetCount;
  for (int k = 0; k < ${MAX_ACTIVE_MORPHS}; k++) {
    vec4 pair = uMorphActive[k >> 1];
    vec2 leaning = (k & 1) == 0 ? pair.xy : pair.zw;
    if (leaning.x == 0.0) break;
    int texel = first + int(leaning.y);
    ivec2 at = ivec2(texel % uMorphTextureWidth, texel / uMorphTextureWidth);
    vec4 delta = texelFetch(uMorphDeltas, at, 0);
    offset += delta.xyz * leaning.x;
    if (uMorphTurnStep > 0.0) turn += morphTurn(delta.w) * leaning.x;
  }
  if (uMorphTurnStep > 0.0) {
    vec3 turned = normal + turn * uMorphTurnStep;
    float size = dot(turned, turned);
    /* Turned right over there is no telling which way, and it stays as it was. */
    if (size > 1e-8) normal = turned * inversesqrt(size);
  }
  return offset;
}
`;
