/**
 * Where each of a material's maps is read: a layered material's blend (`layered.ts`), the three
 * planes of a triplanar projection (`worldUv.ts`), or the map itself at the surface's coordinates.
 *
 * **Functions rather than branches in `main`, for the bundle's sake.** The generated WGSL stores an
 * item once however many of the sixteen permutations share it, and `main` differs in every one, so
 * a line there is paid sixteen times and a line here once. Called from the same uniform branches the
 * reads stood in, so their implicit levels are as legal as they were: AGENTS.md 2026-08-07.
 */
/**
 * What the layers, the detail and a finish ask of the chunks after them: a map read at a place by the
 * gradients it had before anything moved it, how far a relief has moved it, and a mirror's picture.
 * Declared ahead, so the chunks keep the order their switches' ids come from.
 */
export const DECLARED_READS_GLSL = /* glsl */ `
vec4 albedoRead(vec3 at, vec2 times);
vec4 ormRead(vec3 at, vec2 times);
vec4 normalRead(vec3 at, vec2 times);
vec4 emissiveRead(vec3 at, vec2 times);
vec4 modelRead(vec3 at, vec2 times);
vec2 reliefShift();
vec4 mirrorSeen(vec3 n, float roughness);
`;

export const MAP_READS_GLSL = /* glsl */ `
/*
 * One read of each map, at a place that is the surface's own coordinates \`times\` over. By the level
 * the pixel's own neighbours say, and where a relief has moved the place, by the gradients from before
 * it did: relief.ts. One function a map, for the precision each sampler has.
 */
vec4 albedoRead(vec3 at, vec2 times) {
  if (SURFACE_RELIEF && relieved()) return textureGrad(uAlbedo, at, rDx * times, rDy * times);
  return texture(uAlbedo, at);
}
vec4 ormRead(vec3 at, vec2 times) {
  if (SURFACE_RELIEF && relieved()) return textureGrad(uOrmMap, at, rDx * times, rDy * times);
  return texture(uOrmMap, at);
}
vec4 normalRead(vec3 at, vec2 times) {
  if (SURFACE_RELIEF && relieved()) return textureGrad(uNormalMap, at, rDx * times, rDy * times);
  return texture(uNormalMap, at);
}
vec4 emissiveRead(vec3 at, vec2 times) {
  if (SURFACE_RELIEF && relieved()) return textureGrad(uEmissiveMap, at, rDx * times, rDy * times);
  return texture(uEmissiveMap, at);
}
vec4 modelRead(vec3 at, vec2 times) {
  if (SURFACE_RELIEF && relieved()) return textureGrad(uModelMap, at, rDx * times, rDy * times);
  return texture(uModelMap, at);
}

/* The surface's coordinates moved onto the world's horizontal plane where a material projects them,
   with the frame's coordinates and the mesh's tangents, which no longer run along them, set aside. */
void projectSurface(inout vec3 at, inout vec2 frameAt, inout int frameTangents) {
  if (WORLD_UVS && projected()) {
    at.xy = planarAt();
    frameAt = at.xy;
    frameTangents = 0;
  }
}

vec4 albedoTexel(vec3 at) {
  if (LAYERED && layered()) return layeredAlbedo();
  if (WORLD_UVS && triplanar()) return triplanarAlbedo(at.z);
  return albedoRead(at, vec2(1.0));
}

vec3 ormTexel(vec3 at) {
  /* Where a surface made by code has a picture in its place, the map is white and its scales are what is left. */
  if (MODEL_CUSTOM && customHas(2)) return vec3(1.0);
  if (LAYERED && layered()) return layeredOrm();
  if (WORLD_UVS && triplanar()) return triplanarOrm(at.z);
  return ormRead(at, vec2(1.0)).rgb;
}

/* The emissive map, moved by its scroll wherever it is read: emissiveFlow.ts. Behind its switch,
   which a WebGPU pipeline built before a material asked has off, so the mask and the scroll come
   on together rather than the scroll a few frames ahead. */
vec3 emissiveTexel(vec3 at) {
  if (MODEL_CUSTOM && customHas(3)) return vec3(1.0);
  vec2 shift = EMISSIVE_FLOW ? emissiveShift() : vec2(0.0);
  if (LAYERED && layered() && layeredGlows()) return layeredEmissive(shift);
  if (WORLD_UVS && triplanar()) return triplanarEmissive(at.z, shift);
  return emissiveRead(vec3(at.xy + shift, at.z), vec2(1.0)).rgb;
}
`;
