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
uniform vec4 uEdge;
/* How far over and under its level the water wets anything at all, metres: what most pixels are turned away by. */
uniform float uWetReach;
/* How far over its level now the water stood a quarter, a half, the whole and twice as long ago as a thing takes to dry,
   and how long that is, seconds. */
uniform vec4 uWetWas;
/* What it is, as the water's own shader has it: what it sends back, its foam, and what it leaves on things and how much. */
uniform vec4 uLiquid;
uniform vec3 uLiquidFoam;
uniform vec4 uLiquidStain;
uniform float uWetDries;
${WATER_LAMPS_GLSL}
${FOG_GLSL}
${DRY_HULLS_GLSL}
${WATER_DETAIL_GLSL}
${WAVES_BESIDE_GLSL}
${SCENE_BEHIND_GLSL}
${WATER_LAP_GLSL}
out vec4 outColor;

/* How many moments of the past the waves are asked for, and how far apart they are: near enough that no crest is missed. */
const int WET_MOMENTS = 12;
const float WET_APART = 0.7;

/*
 * How wet a place is of what has left it, 0 to 1: \`high\` over the level, where the four waves are at \`phase\` now and stand
 * \`tall\`. The waves are what they are at any moment, so where they stood is worked out and not remembered: of each moment
 * lately the water's height here, and what it covered has been drying since. Before those moments a crest has been wherever
 * crests come to, and the level where it is told to have been. \`uneven\` is how a wall dries, in patches and not in a line.
 */
float leftWet(float high, vec4 phase, vec4 tall, vec4 waveX, vec4 waveZ, float uneven, float pixel) {
  if (uWetDries <= 0.0) return 0.0;
  float hurry = (0.55 + 0.9 * uneven) / uWetDries;
  float together = dot(tall, vec4(1.0));
  float over = 0.03 + 0.12 * together * (0.4 + uneven);
  float soft = max(pixel, 0.02 + 0.1 * together);
  float wet = 0.0;
  for (int i = 1; i <= WET_MOMENTS; i++) {
    float ago = float(i) * WET_APART;
    vec4 then = phase + WAVE_OMEGA * ago;
    vec4 swing = tall * cos(then);
    then -= WAVE_K * (waveX * dot(waveX, swing) + waveZ * dot(waveZ, swing));
    float stood = dot(tall, sin(then)) + over;
    wet = max(wet, smoothstep(-soft, soft, stood - high) * exp(-ago * hurry));
  }
  float crests = 0.6 * together + over;
  wet = max(wet, smoothstep(-soft, soft, crests - high) * exp(-float(WET_MOMENTS) * WET_APART * hurry));
  /* A level that has fallen: how long ago it was as high as this, between the four times it is told for. */
  if (high < uWetWas.w + over) {
    vec4 ages = vec4(0.25, 0.5, 1.0, 2.0) * uWetDries;
    float up = high - over;
    float since = up <= uWetWas.x ? ages.x * clamp(up / max(uWetWas.x, 1e-3), 0.0, 1.0)
      : up <= uWetWas.y ? mix(ages.x, ages.y, (up - uWetWas.x) / max(uWetWas.y - uWetWas.x, 1e-3))
      : up <= uWetWas.z ? mix(ages.y, ages.z, (up - uWetWas.y) / max(uWetWas.z - uWetWas.y, 1e-3))
      : mix(ages.z, ages.w, clamp((up - uWetWas.z) / max(uWetWas.w - uWetWas.z, 1e-3), 0.0, 1.0));
    float edge = smoothstep(-soft, soft, uWetWas.w + over - high);
    wet = max(wet, step(1e-3, uWetWas.w) * edge * exp(-since * hurry));
  }
  return wet;
}

/* How many places along it a mirrored look is followed to, how far the first is, metres, and how much farther each next. */
const int OPEN_STEPS = 8;
const float OPEN_FIRST = 0.3;
const float OPEN_FARTHER = 3.0;
/* As far as it is followed: what stands nearer than this is in the way. */
const float OPEN_FAR = 650.0;

/*
 * How much of what a wet face mirrors is open air, 0 to 1. The shine has the colour of the haze, which is what there is to
 * mirror by a shore and not in a court, where it is the wall at the end. At a low angle a face mirrors what lies nearly
 * straight ahead, so the picture mostly has it: the look is followed through the depth, and what it goes behind stands in
 * its way, by as much as the haze leaves of that. A look that goes down meets the water first and goes on from there, with
 * what water sends back at that angle.
 *
 * What it gives up: whatever is drawn is taken to be as deep as the world, so a post near the eye hides the sky behind it;
 * and where the look leaves the picture, what stands at the picture's edge is taken to go on.
 */
float openFrom(vec3 at, vec3 face, vec3 look) {
  float open = look.y < 0.0 ? uLiquid.x + (1.0 - uLiquid.x) * pow(1.0 + look.y, 5.0) : 1.0;
  if (open < 0.02) return 0.0;
  vec3 way = vec3(look.x, abs(look.y), look.z);
  vec4 here = uWorldToDepth * vec4(at, 1.0);
  float along = OPEN_FIRST;
  for (int i = 0; i < OPEN_STEPS; i++) {
    vec4 there = uWorldToDepth * vec4(at + way * along, 1.0);
    /* How much of the way there is in the picture: over each of its four sides, and never behind the eye. */
    vec4 inside = vec4(here.w - here.x, here.w + here.x, here.w - here.y, here.w + here.y);
    vec4 beyond = vec4(there.w - there.x, there.w + there.x, there.w - there.y, there.w + there.y);
    vec4 part = mix(vec4(1.0), inside / max(inside - beyond, vec4(1e-5)), step(beyond, vec4(0.0)));
    float seen = clamp(min(min(part.x, part.y), min(part.z, part.w)), 0.0, 1.0);
    vec4 clip = mix(here, there, seen);
    vec3 stands = placeBehind(clip.xy / max(clip.w, 1e-4) * 0.5 + 0.5);
    float off = distance(stands, uCameraPos);
    float reached = seen < 1.0 ? OPEN_FAR : distance(at + way * along, uCameraPos);
    /* The face itself is never in its own way, and at a low angle the first steps are no pixel away from it: what is in the
       way stands before the plane of the face, as the eye and the look both do. */
    bool before = dot(stands - at, face) > 0.02 + 0.005 * distance(stands, at);
    if (before && off < reached * 0.99 - 0.02) return open * mediumFog(off, stands.y);
    if (seen < 1.0) break;
    along *= OPEN_FARTHER;
  }
  return open;
}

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
  vec4 still = phase;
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
     ground only near the sea. Under it all of it is wet, and a level stone in shallow water no drier than the one leaning
     beside it. And none of it past where a bounded body's own sheet has faded out. */
  float back = abs(over) * (over < 0.0 ? min(run, 7.0) : run);
  float near = (1.0 - smoothstep(1.5, 5.0, back)) * (1.0 - smoothstep(0.9, 1.0, rim));
  float pixel = max(abs(ax.y), abs(ay.y));
  /* In what the water hides already, less and less of it. */
  float shown = smoothstep(-0.2, -0.02, over);

  /* Wet to where the water has lately been and a hand over it, and drier the higher. */
  float shore = shoreOf(run);
  /* What floats has gone up and down with the water, so the water was never higher on it than it is now. */
  float lately = hull == 1 ? 0.0 : min(lap.z, 0.4);
  float damp = climb + lately + (0.05 + 0.5 * lap.x + chop) * (0.6 + 0.9 * uneven) * (1.0 + 0.5 * shore);
  float wet = uEdge.z * near * shown * (1.0 - smoothstep(damp * 0.45, damp + pixel, over));
  /* And what waves and a falling level have left, wherever they left it: not on what floats, which went with them. */
  if (hull == 0) {
    float left = leftWet(high, still, tall, waveX, waveZ, uneven, pixel);
    wet = max(wet, uEdge.z * shown * (1.0 - smoothstep(0.9, 1.0, rim)) * left);
  }
  /* The film itself, and foam at its front and down its face. */
  float film = near * shown * (1.0 - smoothstep(climb - pixel, climb + pixel + 0.004, over));
  float front = smoothstep(climb * 0.3 - pixel, climb, over);
  float cover = min(uEdge.y * (lap.y + chopAt(uFoamGain, uDetailWind.w)) * (0.2 + 1.8 * front) * patchOf(pattern), 0.8) * film * smoothstep(-0.08, 0.0, over);
  /* Down a wall the lace is read by its height as well, or it would run in streaks from top to bottom. */
  vec2 lying = at.xz - vec2(dot(waveX, swing), dot(waveZ, swing)) + away * over * lean * 1.5;
  vec3 lace = laceAt(lying, ax.xz + away * ax.y * lean, ay.xz + away * ay.y * lean, uRippleClock);
  float foam = laced(lace, cover) * 0.9;

  float clear = 1.0 - mediumFog(dist, at.y);
  /* A wet face is a mirror at a low angle, roughened by the film running on it and so never a whole one; and none under the water, where there is no air
     for it to shine against. A leg is seen at such an angle all down its outline, which was a line of sky a pixel wide on it, far under the surface too. */
  vec3 shone = normalize(face + vec3(slope.x, 0.0, slope.y) * 0.5 * (1.0 - lean));
  float facing = clamp(dot(shone, view), 0.0, 1.0);
  float sheen = max(film, 0.5 * wet) * uEdge.z * (uLiquid.x + (0.5 - 0.5 * uLiquid.x) * pow(1.0 - facing, 5.0)) * smoothstep(-0.02, 0.0, over);
  /* And only what is there to be mirrored: nearly every wet pixel shines too little for the question to be asked. */
  if (sheen > 0.004) sheen *= openFrom(at, face, reflect(-view, shone));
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
  vec3 foamed = uLiquidFoam * (incident + lampsOnFoam(lamps));
  /* Water darkens what it wets; what is thicker stays on it, in its own colour. */
  float covers = uLiquidStain.w * smoothstep(0.0, 0.5, wet);
  float kept = (1.0 - mix(0.48 * wet, 0.97 * covers, uLiquidStain.w) * clear) * (1.0 - sheen * clear) * (1.0 - foam * clear);
  vec3 left = uLiquidStain.rgb * (incident + lamps) * covers;
  outColor = vec4(((mediumColor() * 0.8 * sheen + left) * (1.0 - foam) + foamed * foam) * clear, kept);
}
`;
