/**
 * The vertex-stage cloth binding: a skinned vertex moved toward the cloth simulation's triangle it
 * is bound to, by a weight painted per vertex — the GLSL of `clothPlacement.ts`, line for line.
 *
 * **Textures read by vertex index, not attributes**, for the reason morph targets are: the skinned
 * variants already use all sixteen attribute locations once eight influences are in. Three
 * textures, each wrapped onto rows at its own width (read back with `textureSize`, so no uniform
 * joins the vertex block and no shared field moves):
 *
 * - **the binding**, three texels a render vertex: the three particle indices and the weight; the
 *   barycentric (u, v) for the second and third particle; and what it is off the net at rest;
 * - **the particles now**, one texel a particle, world space — the simulation's output — and how much it is squeezed there;
 * - **the net at rest**, three texels a particle: the four neighbours that say which way it faces,
 *   the line between two of them with one over how large the piece is, and the way it faced.
 *
 * **Each particle turns by the net round it and a vertex by its three particles**, so light has no
 * step where two triangles meet. What that costs is reads: 27 a vertex where one triangle's own
 * turn took 8, for the few meshes that are cloth, and nothing for any other.
 *
 * **A pipeline constant, not a permutation**, as `SKIN_EIGHT` is: declared in the skinned variants
 * and folded away where a draw binds no cloth. The textures are bound either way, to stand-ins
 * where there is no cloth.
 */
export const CLOTH_BINDING_GLSL = `
/** Whether this pipeline places vertices by a cloth binding. */
const bool CLOTH_BOUND = false; // wgsl:override
uniform highp sampler2D uClothBinding;
uniform highp sampler2D uClothParticles;
uniform highp sampler2D uClothRest;

/** Texel i of a texture wrapped onto rows of the given width. */
ivec2 clothTexel(int i, int width) {
  return ivec2(i % width, i / width);
}

/** How much the cloth is squeezed where the vertex is that clothPlace placed last: above 0 along u, below 0 along v. */
float clothFolds = 0.0;

/** A particle where the simulation has it. */
vec3 clothParticle(int i) {
  return texelFetch(uClothParticles, clothTexel(i, textureSize(uClothParticles, 0).x), 0).xyz;
}

float clothSqueezed(int i) {
  return texelFetch(uClothParticles, clothTexel(i, textureSize(uClothParticles, 0).x), 0).w;
}

/**
 * What particle i, at at, has turned by since rest, added to turn, and how far from p its own
 * plane is, added to drawn: by its share of the vertex, which is given back as less where the net
 * round it has fallen together and faces nowhere.
 */
float clothLean(int i, vec3 at, vec3 p, float share, inout mat3 turn, inout vec3 drawn) {
  int width = textureSize(uClothRest, 0).x;
  vec4 four = texelFetch(uClothRest, clothTexel(i * 3, width), 0);
  vec4 was = texelFetch(uClothRest, clothTexel(i * 3 + 1, width), 0);
  vec3 faced = texelFetch(uClothRest, clothTexel(i * 3 + 2, width), 0).xyz;
  vec3 edge = clothParticle(int(four.z)) - clothParticle(int(four.x));
  vec3 n = cross(edge, clothParticle(int(four.w)) - clothParticle(int(four.y)));
  float size = length(n);
  float say = share * min(1.0, size * was.w);
  n = n / max(size, 1e-12);
  vec3 t = edge / max(length(edge), 1e-12);
  turn += (mat3(t, cross(n, t), n) * transpose(mat3(was.xyz, cross(faced, was.xyz), faced))) * say;
  drawn += n * (dot(at - p, n) * say);
  return say;
}

/**
 * Where this vertex's place on the net puts it, the turn its normal takes, and how far it follows
 * (the painted weight: 0 skinned, 1 cloth). One particle named three times is a vertex bound to
 * that particle alone: on it, with no turn.
 */
float clothPlace(out vec3 position, out mat3 turn) {
  int bindingWidth = textureSize(uClothBinding, 0).x;
  vec4 indices = texelFetch(uClothBinding, clothTexel(gl_VertexID * 3, bindingWidth), 0);
  vec2 at = texelFetch(uClothBinding, clothTexel(gl_VertexID * 3 + 1, bindingWidth), 0).xy;
  vec3 off = texelFetch(uClothBinding, clothTexel(gl_VertexID * 3 + 2, bindingWidth), 0).xyz;
  int a = int(indices.x);
  int b = int(indices.y);
  int c = int(indices.z);
  vec3 pa = clothParticle(a);
  if (a == b && b == c) {
    position = pa;
    turn = mat3(1.0);
    return indices.w;
  }
  vec3 pb = clothParticle(b);
  vec3 pc = clothParticle(c);
  vec3 by = vec3(1.0 - at.x - at.y, at.x, at.y);
  vec3 p = pa * by.x + pb * by.y + pc * by.z;
  vec3 share = max(by, vec3(0.0));
  share = share / (share.x + share.y + share.z);
  clothFolds = dot(share, vec3(clothSqueezed(a), clothSqueezed(b), clothSqueezed(c)));
  mat3 leaned = mat3(0.0);
  vec3 drawn = vec3(0.0);
  float say = clothLean(a, pa, p, share.x, leaned, drawn);
  say += clothLean(b, pb, p, share.y, leaned, drawn);
  say += clothLean(c, pc, p, share.z, leaned, drawn);
  float whole = 1.0 / max(say, 1e-6);
  turn = leaned * whole;
  position = p + drawn * (whole * 0.5) + turn * off;
  return indices.w;
}
`;

/** A skinned vertex stage with the cloth binding on: the same source, the constant flipped. */
export function clothBound(source: string): string {
  const off = 'const bool CLOTH_BOUND = false;';
  if (!source.includes(off)) {
    throw new Error('clothBound: this vertex stage declares no CLOTH_BOUND constant');
  }
  return source.replace(off, 'const bool CLOTH_BOUND = true;');
}
