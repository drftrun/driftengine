import { DRY_HULLS_GLSL } from '../dryHulls.ts';
import { FOG_GLSL } from './fog.ts';
import { WATER_DETAIL_GLSL } from './waterDetail.ts';
import { SCENE_BEHIND_GLSL, WATER_LAP_GLSL, WAVES_BESIDE_GLSL } from './waterEdge.ts';
import { WATER_LAMPS_GLSL } from './waterLamps.ts';

/**
 * What the water does to the things that stand in it, drawn over them before the water is: the film a wave runs up them,
 * the foam at its front, and the band above it that is wet and dark and dries upwards.
 *
 * **A pass over the picture and not a term of the lit stage.** A surface that knew the water's height would need the waves,
 * the wind, the clock and the body's bounds in a stage with a handful of uniform rows to spare on a phone, compiled into
 * every program of every scene with a sea in it, for a band a hand wide. Here one triangle asks each pixel how high over the
 * water the thing in it is, and nearly every pixel answers at once that it is not near; and it holds for a hull, a person,
 * a tree and a hill alike, whoever drew them.
 *
 * **It darkens by a factor and adds**, as premultiplied light: what is left of the pixel in alpha, and foam and the shine of
 * a wet face in colour. So a wet wall keeps the light and the shadows it was drawn with.
 *
 * What it gives up: it reads a copy of the depth, so it is nothing where there is none, and a thing that writes no depth (a
 * pane of glass, a splat) is dry.
 *
 * No backticks below, comments included: this is a template literal.
 */
export const WATER_WET_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec3 uCameraPos;
uniform float uTime;
uniform vec2 uGridOrigin;
uniform vec2 uGridHalf;
uniform vec2 uNearHalf;
uniform vec2 uGridForward;
uniform float uWaveGain;
uniform float uFoamGain;
uniform float uWaterLevel;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbient;
uniform vec3 uEdge;
/* How far over and under its level the water wets anything at all, metres: what most pixels are turned away by. */
uniform float uWetReach;
${WATER_LAMPS_GLSL}
${FOG_GLSL}
${DRY_HULLS_GLSL}
${WATER_DETAIL_GLSL}
${WAVES_BESIDE_GLSL}
${SCENE_BEHIND_GLSL}
${WATER_LAP_GLSL}
out vec4 outColor;

void main() {
  vec3 at = placeBehind(vUv);
  /* All of what is there, and nothing added. */
  outColor = vec4(0.0, 0.0, 0.0, 1.0);

  float high = at.y - uWaterLevel;
  vec2 from = at.xz - uGridOrigin;
  vec2 grid = vec2(from.x * uGridForward.y - from.y * uGridForward.x, dot(from, uGridForward));
  vec2 rimAt = abs(grid) / max(uGridHalf, vec2(0.001));
  float rim = max(rimAt.x, rimAt.y);
  float dist = distance(at, uCameraPos);
  if (abs(high) > uWetReach || rim > 1.0 || dist > 400.0) return;

  vec3 ax;
  vec3 ay;
  vec3 face = faceBehind(vUv, at, uCameraPos, ax, ay);
  int hull = besideDryHull(at.xz, face, uCameraPos.xz - at.xz);
  if (hull == 2) return;
  float lean = length(face.xz);
  vec2 away = face.xz / max(lean, 1e-4);
  vec3 view = (uCameraPos - at) / max(dist, 1e-4);

  /* The water over this place rested somewhere else: asked for twice, which a sea that does not break is close by. */
  vec4 waveX;
  vec4 waveZ;
  waveWays(uDetailWind.xy, waveX, waveZ);
  float gain = uWaveGain * waveFadeAt(grid, uNearHalf);
  vec4 tall = WAVE_HIGH * gain;
  vec4 phase = wavePhases(at.xz, uTime, waveX, waveZ);
  vec4 swing;
  for (int i = 0; i < 2; i++) {
    swing = tall * cos(phase);
    phase = wavePhases(at.xz - vec2(dot(waveX, swing), dot(waveZ, swing)), uTime, waveX, waveZ);
  }
  /* How high over the surface beside it, as the surface is now. Under it the water itself is seen, and tells the rest. */
  float over = high - dot(tall, sin(phase));
  if (over < -0.2) return;
  float run = max(face.y, 0.0) / max(lean, 1e-3);
  vec3 lap = lapOf(phase, away, waveX, waveZ, gain, shoreOf(run));

  /* The front of a lap is as uneven as the small waves that make it, along a wall and never up it. */
  vec2 pattern;
  vec2 slope = detailAt(at.xz, ax.xz, ay.xz, uRippleClock, pattern).xy;
  float uneven = clamp(0.5 + 0.8 * pattern.x + 0.5 * pattern.y, 0.0, 1.0);
  uneven = mix(uneven, 0.5, smoothstep(0.05, 0.4, max(length(ax), length(ay))));
  float chop = min(uDetailWind.w, 2.0) * 0.02 * (0.3 + min(gain * 2.0, 1.5));
  float climb = lap.x * 0.35 * (0.4 + 1.2 * uneven) + chop * 2.0 * uneven;

  /* How far from the waterline along the ground, back from it or out under the water: a wall is wet to its height, and flat
     ground only near the sea. And none of it past where a bounded body's own sheet has faded out. */
  float near = (1.0 - smoothstep(1.5, 5.0, abs(over) * run)) * (1.0 - smoothstep(0.9, 1.0, rim));
  float pixel = max(abs(ax.y), abs(ay.y));
  /* In what the water hides already, less and less of it. */
  float shown = smoothstep(-0.2, -0.02, over);

  /* Wet to where the water has lately been and a hand over it, and drier the higher. */
  float shore = shoreOf(run);
  /* What floats has gone up and down with the water, so the water was never higher on it than it is now. */
  float lately = hull == 1 ? 0.0 : min(lap.z, 0.4);
  float damp = climb + lately + (0.05 + 0.5 * lap.x + chop) * (0.6 + 0.9 * uneven) * (1.0 + 0.5 * shore);
  float wet = uEdge.z * near * shown * (1.0 - smoothstep(damp * 0.45, damp + pixel, over));
  /* The film itself, and foam at its front and down its face. */
  float film = near * shown * (1.0 - smoothstep(climb - pixel, climb + pixel + 0.004, over));
  float front = smoothstep(climb * 0.3 - pixel, climb, over);
  float cover = min(uEdge.y * (lap.y + chopAt(uFoamGain, uDetailWind.w)) * (0.2 + 1.8 * front) * patchOf(pattern), 0.8) * film * smoothstep(-0.08, 0.0, over);
  /* Down a wall the lace is read by its height as well, or it would run in streaks from top to bottom. */
  vec2 lying = at.xz - vec2(dot(waveX, swing), dot(waveZ, swing)) + away * over * lean * 1.5;
  vec3 lace = laceAt(lying, ax.xz + away * ax.y * lean, ay.xz + away * ay.y * lean, uRippleClock);
  float foam = laced(lace, cover) * 0.9;

  float clear = 1.0 - mediumFog(dist, at.y);
  /* A wet face is a mirror at a low angle, roughened by the film running on it. */
  vec3 shone = normalize(face + vec3(slope.x, 0.0, slope.y) * 0.5 * (1.0 - lean));
  float facing = clamp(dot(shone, view), 0.0, 1.0);
  float sheen = max(film, 0.5 * wet) * uEdge.z * (0.02 + 0.98 * pow(1.0 - facing, 5.0));
  /* What falls on the foam, which lies every way on a face and so is lit from above it as much as from before it. */
  vec3 heaped = normalize(face + vec3(0.0, 0.7, 0.0));
  vec3 incident = uAmbient + uDirectionalColor * sunShade(at) * max(dot(heaped, uDirectionalDir), 0.0);
  vec3 lamps = vec3(0.0);
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec3 lightDir;
    float shaped = lampAt(i, at, lightDir);
    if (shaped <= 0.0) continue;
    lamps += uLightColor[i] * max(dot(heaped, lightDir), 0.0) * shaped * 0.6;
  }
  vec3 foamed = vec3(0.92, 0.96, 1.0) * (incident + lampsOnFoam(lamps));
  float kept = (1.0 - 0.48 * wet * clear) * (1.0 - sheen * clear) * (1.0 - foam * clear);
  outColor = vec4((mediumColor() * 0.8 * sheen * (1.0 - foam) + foamed * foam) * clear, kept);
}
`;
