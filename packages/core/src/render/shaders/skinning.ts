/**
 * The vertex-stage skinning prelude: the palette, its two attributes, and the weighted matrix.
 *
 * Included by `flat/index.ts` inside `#if SKINNED`, so `resolveConditionals` cuts every line of it
 * out of the unskinned variant. **Absent rather than gated**, and that is measured: the vertex
 * shader had no permutation axis at all before this, so a second variant costs **1,118 bytes
 * gzipped**, measured on the regenerated file — two 4.4 KB strings that mostly dedupe inside
 * deflate's 32 KB window — where a uniform gate
 * would cost every vertex of every static mesh in the engine a branch it can never take. The
 * 2^n cost `ARCHITECTURE.md` §1 is written about is a property of the *fragment* corpus, whose
 * permutations are each larger than that window.
 *
 * What it costs is one more axis for `scripts/wgsl.ts` to expand and a second program on WebGL2.
 * What would make it wrong is a second vertex flag: four variants dedupe less well than two, so
 * re-measure before adding one.
 */
import { JOINT_PAIRS_GLSL } from './jointPairs.ts';

export const SKINNING_GLSL = `
/**
 * The joint palette, four texels a matrix, one row.
 *
 * A texture rather than a \`uniform mat4[]\`. The 2026-08-07 rule that keeps samples out of
 * unprovable branches is about *implicit derivatives*, which a vertex stage does not compute, so
 * it has nothing to say here — and \`texelFetch\` takes an integer coordinate with no level
 * inferred at all. What a uniform array would have cost is the cap: MAX_VERTEX_UNIFORM_VECTORS is
 * 256 on the WebGL2 floor and this shader already spends fifteen, which leaves sixty joints.
 *
 * What this costs is a texture upload per skinned draw. What would make it wrong is a profile
 * showing that upload is the limit; the fix is one texture for every character with a row offset.
 */
uniform highp sampler2D uJointPalette;

layout(location = 11) in vec4 aJoints;
layout(location = 12) in vec4 aWeights;
/*
 * **The fifth to eighth influences, read only by a pipeline built for a mesh that has them.**
 *
 * Declared in every skinned variant at the last two locations WebGL2 guarantees — 13 is the channel,
 * and an instanced draw, which takes 11 to 15, cannot skin — and fed zeros by the absent-attribute
 * constants for a mesh with four. \`SKIN_EIGHT\` is a pipeline constant rather than a permutation,
 * so the generated vertex stages do not double: off, the device compiles the second sum away and a
 * four-influence mesh pays nothing; on, it is four more palette reads a vertex.
 */
const bool SKIN_EIGHT = false;  // wgsl:override
layout(location = 14) in vec4 aJoints2;
layout(location = 15) in vec4 aWeights2;

/**
 * Whether this draw blends its joints as dual quaternions: the first texel of the palette's second row, which the renderer
 * writes with every palette. See \`SkinBlend\`. The same for every vertex of a draw.
 */
bool skinDual() {
  return texelFetch(uJointPalette, ivec2(0, 1), 0).x > 0.5;
}

/** One joint's matrix, read as four consecutive texels of row 0. */
mat4 jointMatrix(int index) {
  int x = index * 4;
  return mat4(
    texelFetch(uJointPalette, ivec2(x, 0), 0),
    texelFetch(uJointPalette, ivec2(x + 1, 0), 0),
    texelFetch(uJointPalette, ivec2(x + 2, 0), 0),
    texelFetch(uJointPalette, ivec2(x + 3, 0), 0));
}

/**
 * The four influences, weighted.
 *
 * Weights are normalised by the importer rather than here: normalising per vertex per frame costs
 * a divide on every vertex to correct data an importer should have fixed once, and \`gltfSkin.ts\`
 * warns when a set does not sum to one. What would make it wrong is a caller building a MeshData
 * by hand with unnormalised weights, which shades slightly dark or bright rather than breaking.
 */
vec4 quatMul(vec4 a, vec4 b) {
  return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}

/**
 * A joint's rotation as a quaternion, from the columns of its matrix made unit length: the largest of the four ways in,
 * which stays exact near every angle.
 */
vec4 jointRotation(mat4 m) {
  vec3 x = normalize(m[0].xyz);
  vec3 y = normalize(m[1].xyz);
  vec3 z = normalize(m[2].xyz);
  float trace = x.x + y.y + z.z;
  if (trace > 0.0) {
    float s = sqrt(trace + 1.0) * 2.0;
    return vec4((y.z - z.y) / s, (z.x - x.z) / s, (x.y - y.x) / s, 0.25 * s);
  }
  if (x.x > y.y && x.x > z.z) {
    float s = sqrt(1.0 + x.x - y.y - z.z) * 2.0;
    return vec4(0.25 * s, (y.x + x.y) / s, (z.x + x.z) / s, (y.z - z.y) / s);
  }
  if (y.y > z.z) {
    float s = sqrt(1.0 + y.y - x.x - z.z) * 2.0;
    return vec4((y.x + x.y) / s, 0.25 * s, (z.y + y.z) / s, (z.x - x.z) / s);
  }
  float s = sqrt(1.0 + z.z - x.x - y.y) * 2.0;
  return vec4((z.x + x.z) / s, (z.y + y.z) / s, 0.25 * s, (x.y - y.x) / s);
}

/**
 * One influence added to a dual quaternion being blended: its rotation, turned to the same hemisphere as the first
 * influence's (a quaternion and its negation are one rotation, and blending the two would cancel), its translation as the
 * dual part, and its scale, which a rigid motion cannot carry and is blended apart.
 */
void blendDual(int index, float weight, vec4 pivot, inout vec4 real, inout vec4 dual, inout float scale) {
  mat4 m = jointMatrix(index);
  vec4 q = jointRotation(m);
  if (dot(q, pivot) < 0.0) q = -q;
  real += q * weight;
  dual += quatMul(vec4(m[3].xyz, 0.0), q) * (0.5 * weight);
  scale += length(m[0].xyz) * weight;
}

/** The influences blended as rigid motions, then made a matrix again so whatever reads \`skinMatrix\` reads it unchanged. */
mat4 skinDualMatrix() {
  vec4 pivot = jointRotation(jointMatrix(int(aJoints.x)));
  vec4 real = vec4(0.0);
  vec4 dual = vec4(0.0);
  float scale = 0.0;
  blendDual(int(aJoints.x), aWeights.x, pivot, real, dual, scale);
  blendDual(int(aJoints.y), aWeights.y, pivot, real, dual, scale);
  blendDual(int(aJoints.z), aWeights.z, pivot, real, dual, scale);
  blendDual(int(aJoints.w), aWeights.w, pivot, real, dual, scale);
  if (SKIN_EIGHT) {
    blendDual(int(aJoints2.x), aWeights2.x, pivot, real, dual, scale);
    blendDual(int(aJoints2.y), aWeights2.y, pivot, real, dual, scale);
    blendDual(int(aJoints2.z), aWeights2.z, pivot, real, dual, scale);
    blendDual(int(aJoints2.w), aWeights2.w, pivot, real, dual, scale);
  }
  float size = max(length(real), 1e-8);
  vec4 q = real / size;
  vec4 d = dual / size;
  vec3 t = 2.0 * quatMul(d, vec4(-q.xyz, q.w)).xyz;
  float xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
  float xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
  float wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
  return mat4(
    vec4(1.0 - 2.0 * (yy + zz), 2.0 * (xy + wz), 2.0 * (xz - wy), 0.0) * scale,
    vec4(2.0 * (xy - wz), 1.0 - 2.0 * (xx + zz), 2.0 * (yz + wx), 0.0) * scale,
    vec4(2.0 * (xz + wy), 2.0 * (yz - wx), 1.0 - 2.0 * (xx + yy), 0.0) * scale,
    vec4(t, 1.0));
}

mat4 skinMatrix() {
  if (skinDual()) return skinDualMatrix();
  mat4 m = jointMatrix(int(aJoints.x)) * aWeights.x
         + jointMatrix(int(aJoints.y)) * aWeights.y
         + jointMatrix(int(aJoints.z)) * aWeights.z
         + jointMatrix(int(aJoints.w)) * aWeights.w;
  if (SKIN_EIGHT) {
    m += jointMatrix(int(aJoints2.x)) * aWeights2.x
       + jointMatrix(int(aJoints2.y)) * aWeights2.y
       + jointMatrix(int(aJoints2.z)) * aWeights2.z
       + jointMatrix(int(aJoints2.w)) * aWeights2.w;
  }
  return m;
}

`;

/**
 * The source above with the eight-influence switch on, for a WebGL2 program built for such a mesh.
 *
 * **It reads all eight joints from one input, which leaves it one short of the sixteen there are.** With both it had every
 * one of them, and a face on a rig or a garment on one reads `gl_VertexID` as well: some phones' drivers count that as
 * the seventeenth and link nothing. The mesh keeps the first four where they were for whoever reads only those.
 */
export function skinEight(source: string): string {
  const off = 'const bool SKIN_EIGHT = false;';
  if (!source.includes(off)) throw new Error('skinEight: the source carries no SKIN_EIGHT switch');
  return source
    .replace(off, 'const bool SKIN_EIGHT = true;')
    .replace('layout(location = 11) in vec4 aJoints;', '')
    .replace('layout(location = 14) in vec4 aJoints2;', JOINT_PAIRS_GLSL);
}
