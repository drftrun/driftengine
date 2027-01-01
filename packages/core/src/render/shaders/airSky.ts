/**
 * The sky of real air: what `environment/airTable.ts` worked out, read for each pixel, and the sun's disc where
 * the ground does not hide it. Drawn as `sky.ts` is, over the pixels the world left, with its vertex stage.
 *
 * Two fetches of one small block for each body that is up. What changes fast about the sun, the lobe each kind
 * of scattering has, is worked out here, so that the block can be coarse and the glare still a point.
 */
import { AIR_ABOVE, AIR_AROUND, AIR_BELOW, AIR_UPS } from '../../environment/airTable.ts';
import { FOG_GLSL } from './fog.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { SKY_NIGHT_GLSL, SKY_WATER_GLSL } from './sky/night.ts';

export const AIR_SKY_FRAG = `#version 300 es
precision highp float;

in vec2 vNdc;

uniform mat4 uInvViewProj;
uniform vec3 uCameraPos;
/** Clean air's light over haze's, each a fourth root, by how high a line looks, its bearing, and the sun. */
uniform highp sampler3D uAirTable;
uniform vec3 uSunDir;
/** The sun's light before the air, times pi, and which layer of the block its height is. */
uniform vec4 uAirSun;
/** The sun's disc as it comes through at its lower edge and its upper, and its radius in radians. */
uniform vec4 uDiscLow;
uniform vec3 uDiscHigh;
/** How far below level the ground's edge is, and how much of what haze scatters goes onward. */
uniform vec2 uAirShape;
/** What the sky gives with neither body up, and what the ground sends back of that. */
uniform vec3 uStarlight;
uniform vec3 uStarlitGround;
uniform vec3 uMoonDir;
uniform vec4 uAirMoon;
uniform vec3 uMoonColor;
uniform float uMoonAngularRadius;
uniform float uMoonPhase;
uniform float uNightFactor;
/* How many stars, how bright, how wide and how much they twinkle; their clock and the Milky Way; and the turn of the sky. See stars.ts. */
uniform vec4 uStars;
uniform vec4 uStarSky;
uniform vec4 uStarTurn;
uniform vec2 uCloudOffset;
uniform float uCloudAmount;
uniform vec3 uCloudColor;
${FOG_GLSL}
/** 1 where the surface is looked through from below as a window. */
uniform float uUnderwaterWindow;

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}
${SKY_NIGHT_GLSL}${SKY_WATER_GLSL}
const float QUARTER = 1.57079632679;

/** What the air sends along dir of one body's light. The same reading as addSky in skylight.ts. */
vec3 airLight(vec3 dir, float angle, vec3 body, vec4 light) {
  float turn = dot(dir, body);
  float around = sqrt(dot(dir.xz, dir.xz) * dot(body.xz, body.xz));
  float bearing = around > 1e-5 ? clamp(dot(dir.xz, body.xz) / around, -1.0, 1.0) : 1.0;
  float above = angle + uAirShape.x;
  /* The ground's edge is between two columns, so a pixel of sky is never mixed with one of ground. */
  float column = above >= 0.0
    ? float(${AIR_BELOW}) + sqrt(min(above / (QUARTER + uAirShape.x), 1.0)) * float(${AIR_ABOVE - 1})
    : (1.0 - sqrt(min(-above / (QUARTER - uAirShape.x), 1.0))) * float(${AIR_BELOW - 1});
  vec3 at = vec3(
    (column + 0.5) / float(${AIR_UPS}),
    ((bearing * 0.5 + 0.5) * float(${AIR_AROUND - 1}) + 0.5) / float(${AIR_AROUND * 2}),
    light.w
  );
  vec3 clean = textureLod(uAirTable, at, 0.0).rgb;
  vec3 haze = textureLod(uAirTable, at + vec3(0.0, 0.5, 0.0), 0.0).rgb;
  clean *= clean;
  haze *= haze;
  float g = uAirShape.y;
  float gg = g * g;
  float below = max(1.0 + gg - 2.0 * g * turn, 1e-4);
  float even = 1.0 + turn * turn;
  float cleanLobe = 0.0596831036595 * even;
  float hazeLobe = 0.119366207319 * (1.0 - gg) * even / ((2.0 + gg) * below * sqrt(below));
  return (clean * clean * cleanLobe + haze * haze * hazeLobe) * light.rgb;
}

void main() {
  vec4 world = uInvViewProj * vec4(vNdc, 1.0, 1.0);
  vec3 look = normalize(world.xyz / world.w - uCameraPos);
  /* How much of the sky a pixel is: asked here, where every pixel asks. */
  float skyPixel = max(length(dFdx(look)), length(dFdy(look)));
  /* Through a surface overhead that is a window, the sky is where the water bends a look to. */
  vec3 dir = outOfWater(look);
  float angle = asin(clamp(dir.y, -1.0, 1.0));

  vec3 col = airLight(dir, angle, uSunDir, uAirSun);
  if (uAirMoon.r + uAirMoon.g + uAirMoon.b > 0.0) col += airLight(dir, angle, uMoonDir, uAirMoon);

  col += angle >= -uAirShape.x ? uStarlight : uStarlitGround;

  /*
   * The disc, and it sets: what is below the ground's edge is not drawn, and what is left is redder at the
   * bottom than at the top, having come through more air. Dimmer toward its limb, as the sun is.
   */
  float radius = uDiscLow.w;
  float away = length(dir - uSunDir) / radius;
  float edge = angle + uAirShape.x;
  if (away < 1.0 && edge > -0.001) {
    float limb = sqrt(max(1.0 - away * away, 0.0));
    float up = clamp((dir.y - uSunDir.y) / radius * 0.5 + 0.5, 0.0, 1.0);
    float shown = (1.0 - smoothstep(0.9, 1.0, away)) * smoothstep(-0.0005, 0.0005, edge);
    col += mix(uDiscLow.rgb, uDiscHigh, up) * (0.4 + 0.6 * limb) * shown;
  }

  col += moonLight(dir, smoothstep(-0.04, 0.06, dir.y));
  if (dir.y > 0.0) {
    col += starLight(dir, skyPixel);
    if (dir.y > 0.02 && uCloudAmount > 0.0) col = mix(col, uCloudColor, cloudCover(dir));
  }

  col = underwater(col, look);
  outColor = vec4(applyOutputTransform(col), 1.0);
}
`;
