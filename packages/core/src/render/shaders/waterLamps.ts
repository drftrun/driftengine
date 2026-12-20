import { MAX_POINT_LIGHTS } from '../lightBudget.ts';

/**
 * The scene's point lights as water reads them, and as what water has wetted does: the slots, and how much of one
 * arrives at a place. In one piece, because foam on a wall and foam on the sea beside it are one foam under one lamp.
 *
 * No backticks below, comments included: this is a template literal.
 */
export const WATER_LAMPS_GLSL = `
/**
 * The scene's point lights, which water is entitled to as much as stone is.
 *
 * The surface used to answer to the sun alone, on the reasonable assumption that water
 * is a thing that sits under the sky. It is not: a flooded corridor, a cistern, an
 * indoor pool and a harbour at night are all water lit entirely by lamps, and under
 * those this shaded to flat ambient — a coloured plane, with the specular glitter that
 * is the single strongest cue that a surface *is* water switched off because no
 * directional source existed to make it. A lantern on a jetty threw nothing.
 *
 * Same slots, same weights and the surface shader's falloffs, a light's own exponent among
 * them, so a lamp reaches as far over water as over the ground beside it, and a spot lights what is
 * in its cone and nothing else: a lighthouse that turned lit the whole sea, all the way round, until
 * this read it. **What it gives up**: the smooth falloff's square, which the surface applies and this
 * has never, so under that falloff a lamp's pool on water is the wider of the two; and a fixture's
 * profile and cookie, which shape a light on a wall and not here.
 */
#define MAX_LIGHTS ${MAX_POINT_LIGHTS}
uniform int uLightCount;
uniform vec3 uLightPos[MAX_LIGHTS];
uniform vec3 uLightColor[MAX_LIGHTS];
uniform float uLightRadius[MAX_LIGHTS];
uniform float uLightWeight[MAX_LIGHTS];
uniform int uLightFalloff;
/* Where each spot points, and the surface shader's cone record: the cosines of its inner and its outer angle, and in z a light's own falloff exponent. A lamp's pair is one every way round is inside of. */
uniform vec3 uLightDir[MAX_LIGHTS];
uniform vec4 uLightCone[MAX_LIGHTS];

/* How much of lamp i arrives at a place, weighted by its presence, and which way it comes from. */
float lampAt(int i, vec3 at, out vec3 lightDir) {
  vec3 toLight = uLightPos[i] - at;
  float lightDist = length(toLight);
  float falloff;
  float exponent = uLightCone[i].z;
  if (exponent > 0.0) {
    float reach = lightDist / max(uLightRadius[i], 1e-4);
    falloff = pow(clamp(1.0 - reach * reach, 0.0, 1.0), exponent);
  } else if (uLightFalloff == 1) {
    float window = clamp(1.0 - pow(lightDist / max(uLightRadius[i], 1e-4), 4.0), 0.0, 1.0);
    falloff = window * window / max(lightDist * lightDist, 0.01);
  } else {
    falloff = clamp(1.0 - lightDist / max(uLightRadius[i], 1e-4), 0.0, 1.0);
  }
  lightDir = toLight / max(lightDist, 1e-4);
  falloff *= smoothstep(uLightCone[i].y, uLightCone[i].x, dot(-lightDir, uLightDir[i]));
  return falloff * uLightWeight[i];
}

/* What all the lamps together make of foam, which lets a close one through it: a lantern a hand over it whitens it, and
   never makes a lamp of it. */
vec3 lampsOnFoam(vec3 lamps) {
  return lamps / (1.0 + 0.9 * max(lamps.r, max(lamps.g, lamps.b)));
}
`;
