import { LIVE_POINT_SHADOW_MAPS } from '../lightBudget.ts';
import { LAMP_SLOTS_GLSL } from './lampSlots.ts';
import { OCTAHEDRAL_GLSL } from './octahedral.ts';
import { SUN_SHADE_GLSL } from './sunShade.ts';

/**
 * The scene's lights as water reads them, and as what water has wetted does: the slots, how much of a lamp arrives at a
 * place, and what stands before it and before the sun. In one piece, because foam on a wall and foam on the sea beside it
 * are one foam under one light.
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
 * profile and cookie, which shape a light on a wall and not here, and its bulb's size, which sharpens a highlight there.
 */
${LAMP_SLOTS_GLSL}
${SUN_SHADE_GLSL}
${OCTAHEDRAL_GLSL}
/*
 * What stands before each lamp, out of the lit stage's own maps (waterShade.ts): the still map's layer, its near plane and
 * how present it is, 0 for no map, and in w which of the live maps is this lamp's, counted from 1. And where that map was
 * drawn from, which is not where the lamp is, with its far plane.
 */
uniform vec4 uLampShade[MAX_LIGHTS];
uniform vec4 uLampShadeAt[MAX_LIGHTS];
/* The live maps, what moves before a lamp: a layer, a near plane, a presence, and where each was drawn from. */
uniform vec4 uLiveShade[${LIVE_POINT_SHADOW_MAPS}];
uniform vec4 uLiveShadeAt[${LIVE_POINT_SHADOW_MAPS}];
uniform highp sampler2DArray uPointShadows;  // wgsl:share shadow

/* One texel's answer. The slack grows with the distance, as a texel of the map does. */
float lampTap(vec2 texel, float layer, float far, float dist, float edge) {
  vec2 held = clamp(texel, vec2(0.0), vec2(edge - 1.0));
  float stored = textureLod(uPointShadows, vec3((held + 0.5) / edge, layer), 0.0).r * far;
  float slack = 0.04 + dist * 0.015;
  return smoothstep(slack, slack * 2.0, dist - stored);
}

/* How much one map leaves of a lamp's light: the four texels round the ray, each by how near it is, as the sun's are. */
float lampMapLit(vec4 map, vec4 from, vec3 at) {
  if (map.z <= 0.0) return 1.0;
  vec3 ray = at - from.xyz;
  float dist = length(ray);
  if (dist <= map.y) return 1.0;
  float edge = float(textureSize(uPointShadows, 0).x);
  vec2 cell = octEncode(ray) * edge - 0.5;
  vec2 low = floor(cell);
  vec2 part = cell - low;
  float near = mix(
    lampTap(low, map.x, from.w, dist, edge),
    lampTap(low + vec2(1.0, 0.0), map.x, from.w, dist, edge),
    part.x
  );
  float far = mix(
    lampTap(low + vec2(0.0, 1.0), map.x, from.w, dist, edge),
    lampTap(low + vec2(1.0, 1.0), map.x, from.w, dist, edge),
    part.x
  );
  return 1.0 - mix(near, far, part.y) * map.z;
}

/* How much of lamp i arrives at a place, weighted by its presence and by what stands before it, and which way it comes from: the smooth falloff unsquared. */
float lampAt(int i, vec3 at, out vec3 lightDir) {
  float shaped = lampReach(i, at, false, lightDir);
  if (shaped <= 0.0) return 0.0;
  shaped *= lampMapLit(uLampShade[i], uLampShadeAt[i], at);
  int live = int(uLampShade[i].w) - 1;
  if (live >= 0) shaped *= lampMapLit(uLiveShade[live], uLiveShadeAt[live], at);
  return shaped;
}

/* What all the lamps together make of foam, which lets a close one through it: a lantern a hand over it whitens it, and
   never makes a lamp of it. */
vec3 lampsOnFoam(vec3 lamps) {
  return lamps / (1.0 + 0.9 * max(lamps.r, max(lamps.g, lamps.b)));
}
`;
