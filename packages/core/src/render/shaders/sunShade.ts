import {
  SUN_DYNAMIC_LAYER,
  SUN_HAS_MOVERS,
  SUN_HAS_NEAR,
  SUN_HAS_PEEL,
  SUN_PEELED_LAYER,
  SUN_STATIC_LAYER,
} from '../shadowMap.ts';

/**
 * How much of the sun reaches a place, for what is lit by it and is no mesh: water and what it wets, grass, smoke, the net
 * of light off water. Without it the sun went through walls for all of them: glitter on the water inside a tunnel, a
 * meadow as bright in a tower's shade as beside it.
 *
 * **Not the lit stage's lookup, and not the air's.** The lit stage's is about a receiving surface: the slope of its plane
 * from screen derivatives, a fade at its terminator, sixteen taps. The air's is one tap, because a march averages dozens
 * of them. These are one look a pixel or a vertex, at things that move, so four texels are read and weighed by how near
 * they are, and the edge is as even as a texel is wide. Which layers there are, how far a shadow reaches and how it fades at
 * the map's border and under a low sun are the lit stage's own, so the shade on the water meets the shade on the wall.
 *
 * What it gives up: what the sun keeps through coloured glass, which falls on these as if no pane were there, and contact
 * closer than `SUN_SHADE_NEAR`. What would make it wrong is a receiver that casts into the map itself, wide and thin, as a
 * canopy does: its own underside is in its own shade then, which for a canopy is right.
 *
 * No backticks below, comments included: this is a template literal.
 */

/** How much nearer the sun a thing has to be to shade a place, in metres: the lit stage's own 14 cm. */
export const SUN_SHADE_NEAR = 0.14;

export const SUN_SHADE_GLSL = `
/* World to the still map's clip space, and to the moving one's, which is the same where a caller never fitted it apart. */
uniform mat4 uSunShadeMatrix;
uniform mat4 uSunShadeMoving;
/* How strong the shadow is, how many texels the map is across, and how deep the still map and the moving one go in metres. */
uniform vec4 uSunShade;
/* Between these many metres behind its caster, along the light, a shadow dissolves. */
uniform vec2 uSunShadeReach;
/* Which layers past the still one hold anything this frame. See shadowMap.ts. */
uniform int uSunShadeLayers;
uniform highp sampler2DArray uSunShadows;  // wgsl:share shadow

float sunShadeTap(vec2 texel, float layer, float depth, float span) {
  float stored = textureLod(uSunShadows, vec3((texel + 0.5) / uSunShade.y, layer), 0.0).r;
  float behind = (depth - stored) * span;
  if (behind <= ${SUN_SHADE_NEAR.toFixed(2)}) return 1.0;
  return smoothstep(uSunShadeReach.x, uSunShadeReach.y, behind);
}

/* The four texels round a place, each by how near it is. */
float sunShadeLayer(vec3 p, float layer, float span) {
  vec2 cell = p.xy * uSunShade.y - 0.5;
  vec2 low = floor(cell);
  vec2 part = cell - low;
  float near = mix(
    sunShadeTap(low, layer, p.z, span),
    sunShadeTap(low + vec2(1.0, 0.0), layer, p.z, span),
    part.x
  );
  float far = mix(
    sunShadeTap(low + vec2(0.0, 1.0), layer, p.z, span),
    sunShadeTap(low + vec2(1.0, 1.0), layer, p.z, span),
    part.x
  );
  return mix(near, far, part.y);
}

/* How far inside its square a place stands in a map: 1 well inside, 0 at its border and past it. */
float sunShadeInside(vec3 p) {
  if (p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
  vec2 fromCentre = abs(p.xy - 0.5) * 2.0;
  return (1.0 - smoothstep(0.72, 0.98, max(fromCentre.x, fromCentre.y))) *
    (1.0 - smoothstep(0.90, 1.0, p.z));
}

/* How much of the sun reaches a place, 0 to 1. */
float sunShade(vec3 at) {
  if (uSunShade.x <= 0.0) return 1.0;
  vec4 still = uSunShadeMatrix * vec4(at, 1.0);
  vec3 p = still.xyz / still.w * 0.5 + 0.5;
  float inside = sunShadeInside(p);
  if (inside <= 0.0) return 1.0;
  float lit = sunShadeLayer(p, ${SUN_STATIC_LAYER}.0, uSunShade.z);
  if ((uSunShadeLayers & ${SUN_HAS_PEEL}) != 0) {
    lit *= sunShadeLayer(p, ${SUN_PEELED_LAYER}.0, uSunShade.z);
  }
  if ((uSunShadeLayers & ${SUN_HAS_MOVERS}) != 0) {
    vec4 moving = uSunShadeMoving * vec4(at, 1.0);
    vec3 m = moving.xyz / moving.w * 0.5 + 0.5;
    float round = sunShadeInside(m);
    if (round > 0.0) {
      /* The near map holds everything round the camera, and there the still one is not asked. */
      float near = (uSunShadeLayers & ${SUN_HAS_NEAR}) != 0 ? round : 0.0;
      float own = sunShadeLayer(m, ${SUN_DYNAMIC_LAYER}.0, uSunShade.w);
      lit = near > 0.0 ? mix(lit, own, near) : lit * mix(1.0, own, round);
    }
  }
  return mix(1.0, lit, uSunShade.x * inside);
}
`;
