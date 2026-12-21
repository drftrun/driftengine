import { MAX_POINT_LIGHTS } from '../lightBudget.ts';

/**
 * The scene's point lights as a stage other than the lit one reads them: the slots, and how much of a lamp reaches a place by
 * its distance and its cone. Water and particles take them, so a lamp reaches as far and a spot lights only its cone over
 * the sea, in a puff of smoke and on the ground beside them. The lit stage has its own, with what a surface adds: a
 * fixture's profile and cookie, and the bulb's size.
 *
 * No backticks below, comments included: this is a template literal.
 */
export const LAMP_SLOTS_GLSL = `
#define MAX_LIGHTS ${MAX_POINT_LIGHTS}
uniform int uLightCount;
uniform vec3 uLightPos[MAX_LIGHTS];
uniform vec3 uLightColor[MAX_LIGHTS];
uniform float uLightRadius[MAX_LIGHTS];
/* How present each light is, 0 to 1. See pointLightSelection.ts. */
uniform float uLightWeight[MAX_LIGHTS];
uniform int uLightFalloff;
/* Where each spot points, and the surface shader's cone record: the cosines of its inner and its outer angle, and in z a light's own falloff exponent. */
uniform vec3 uLightDir[MAX_LIGHTS];
uniform vec4 uLightCone[MAX_LIGHTS];

/*
 * How much of lamp i reaches a place, weighted by its presence, and which way it comes from: a light's own exponent where it
 * has one, then the world's falloff, the smooth one squared where squareSmooth as the lit stage draws it, then its cone.
 */
float lampReach(int i, vec3 at, bool squareSmooth, out vec3 lightDir) {
  vec3 toLight = uLightPos[i] - at;
  float lightDist = length(toLight);
  float falloff;
  float exponent = uLightCone[i].z;
  if (exponent > 0.0) {
    float reach = lightDist / max(uLightRadius[i], 1e-4);
    falloff = pow(clamp(1.0 - reach * reach, 0.0, 1.0), exponent);
  } else if ((uLightFalloff & 1) == 1) {
    float window = clamp(1.0 - pow(lightDist / max(uLightRadius[i], 1e-4), 4.0), 0.0, 1.0);
    falloff = window * window / max(lightDist * lightDist, 0.01);
  } else {
    falloff = clamp(1.0 - lightDist / max(uLightRadius[i], 1e-4), 0.0, 1.0);
    if (squareSmooth) falloff *= falloff;
  }
  lightDir = toLight / max(lightDist, 1e-4);
  falloff *= smoothstep(uLightCone[i].y, uLightCone[i].x, dot(-lightDir, uLightDir[i]));
  return falloff * uLightWeight[i];
}
`;
