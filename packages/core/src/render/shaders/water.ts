import { WATER_RAIN_GLSL } from './waterRain.ts';
import { glslIsFarDepth } from '../depthConvention.ts';
import { DRY_HULLS_GLSL } from '../dryHulls.ts';
import { MAX_WATER_REFLECTION_FILTER_TAPS } from '../renderQuality.ts';
import { GERSTNER_GLSL } from './gerstner.ts';
import { FOG_GLSL } from './fog.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { WATER_DETAIL_GLSL } from './waterDetail.ts';
import { WATER_LAMPS_GLSL } from './waterLamps.ts';
import { SCENE_BEHIND_GLSL, WATER_LAP_GLSL, WAVES_BESIDE_GLSL } from './waterEdge.ts';

/**
 * The sky-ocean, as an actual wave simulation rather than a tinted plane.
 *
 * Four summed Gerstner waves: unlike a sine heightfield, Gerstner displaces
 * vertices *horizontally* toward crests as well as vertically, which is what
 * produces sharp peaks and broad troughs instead of a rolling blanket. Normals
 * come analytically from the same sum, so lighting matches the geometry exactly
 * and needs no derivative tricks.
 *
 * The wave field itself lives in `gerstner.ts` because it is shared: the caustics
 * in `caustics.ts` are the light *this* surface throws onto what covers it, and
 * they must be the same water, not a lookalike animated separately.
 *
 * The grid follows the camera and is snapped to whole cells, giving an endless
 * ocean from a fixed vertex budget without the surface sliding underfoot.
 */
export const WATER_VERT = `#version 300 es
layout(location = 0) in vec2 aGrid;

uniform mat4 uViewProj;
uniform mat4 uReflectionViewProj;
uniform vec3 uCameraPos;
uniform float uTime;
/**
 * Where the sheet is laid, in world XZ.
 *
 * The ocean passes its own camera position snapped to whole cells, which is what
 * gives an endless sea from a fixed vertex budget without the surface sliding
 * underfoot. A *bounded* sheet — a pool in a courtyard — passes the middle of the
 * thing it is filling instead, and is world-fixed by construction.
 *
 * Snapped on the CPU rather than here so that one number is the only difference
 * between an ocean and a basin, and the shader has no idea which it is drawing.
 */
uniform vec2 uGridOrigin;
/**
 * Metres per unit of the sheet's own grid, along each of the body's own axes.
 *
 * One and one for the ocean, whose grid is authored in metres and is two meshes wide.
 * A bounded body — a pool, a tank, a puddle, a channel — is drawn from a unit sheet
 * and scaled by its own half-extents, which is what lets one mesh and one material
 * serve every body of water in the world.
 *
 * **Two numbers and not one since 2026-08-28.** A single span makes every bounded
 * body square, and a square that contains a channel floods the ground either side
 * of it. The ocean passes the same number twice and is bit-identical to what it was.
 */
uniform vec2 uGridSpan;
uniform vec2 uGridHalf;
uniform vec2 uNearHalf;
/**
 * The body's own +z, in world XZ, unit length. (0, 1) leaves the sheet unturned.
 *
 * A direction rather than an angle, so nothing here needs a trig call and a consumer
 * bounding a channel can hand over the direction its run already takes. The across
 * axis is world up crossed with this, \`(fz, -fx)\`, which is the basis
 * \`MeshBuilder.addOrientedBox\` builds from a forward vector — one convention for an
 * oriented thing, so a reader who has met one has met both.
 */
uniform vec2 uGridForward;
/** Prevailing wind bearing, normalised. Waves are steered toward it. */
uniform vec2 uWindDir;
/** Multiplier on authored steepness — how built-up the sea is. */
uniform float uWaveGain;
uniform float uWaterLevel;

out vec3 vWorldPos;
out vec3 vNormal;
out float vCrest;
out vec4 vReflectionClip;
/** The same for the water as it rests, over the same place: what the mirror shows right where a thing stands. */
out vec4 vReflectionRest;
/** The eye itself in the mirror's view, the same for all of the sheet: what a place along a look is reckoned from. */
out vec4 vReflectionEye;
/* The mirror's own horizon the same way: what is higher in the mirror than where the water rests is farther from it. */
out vec4 vReflectionFar;
/** Grid-local offset, so the sheet can fade out its own boundary. */
out vec2 vGrid;
/** Where each of the four waves is in its turn here, which is what the edge of the water is worked by. */
out vec4 vPhase;
/** How steep the waves are here against their table, faded to the rim as they are. */
out float vLift;

${GERSTNER_GLSL}
${WAVES_BESIDE_GLSL}

void main() {
  /*
   * Waves must reach nothing by the near sheet's edge, because beyond it lies
   * the flat skirt. A displaced rim meeting an undisplaced skirt would tear the
   * surface open along a visible seam; fading first makes the two meshes agree
   * exactly where they meet. Chebyshev distance, so the fade band follows the
   * rectangular boundary rather than cutting an ellipse inside it.
   *
   * **Measured as a fraction of each axis' own extent**, which is what lets a
   * channel three metres across and twenty-one long fade evenly at both its ends
   * and both its sides. Against one shared extent the narrow axis would be inside
   * the fade band along its whole length and the water would never reach its own
   * bank. For the ocean, whose two extents are equal, this is the same arithmetic
   * with the division moved one step earlier.
   *
   * It is also the honest thing to draw. At a few hundred metres a 1 m swell is
   * well under a pixel, and out on the skirt a float32 phase argument has lost
   * most of its meaningful bits — a calm horizon is what an ocean actually looks
   * like from that far away.
   */
  vec2 grid = aGrid * uGridSpan;
  /* The same offset the fragment stage fades the rim on, so the two cannot disagree. */
  vGrid = grid;
  float waveFade = waveFadeAt(grid, uNearHalf);

  /*
   * Into the world: across the body, then along it. \`right = up x forward\` is
   * \`(fz, -fx)\`, and getting that pair the wrong way round is a sheet mirrored
   * about its own axis, which on a square is invisible and on a channel is a
   * channel across the road instead of along it.
   */
  vec2 laid = vec2(uGridForward.y, -uGridForward.x) * grid.x + uGridForward * grid.y;

  vec3 base = vec3(uGridOrigin.x + laid.x, uWaterLevel, uGridOrigin.y + laid.y);

  GerstnerSurface sea = gerstnerSurface(base.xz, uTime, uWindDir, waveFade * uWaveGain);
  vec3 pos = base + sea.offset;

  vWorldPos = pos;
  vNormal = normalize(sea.normal);
  vCrest = sea.crest;
  vec4 waveX;
  vec4 waveZ;
  waveWays(uWindDir, waveX, waveZ);
  vPhase = wavePhases(base.xz, uTime, waveX, waveZ);
  vLift = waveFade * uWaveGain;
  vReflectionClip = uReflectionViewProj * vec4(pos, 1.0);
  vReflectionRest = uReflectionViewProj * vec4(pos.x, uWaterLevel, pos.z, 1.0);
  vReflectionEye = uReflectionViewProj * vec4(uCameraPos, 1.0);
  vReflectionFar = uReflectionViewProj * vec4(pos.x, 2.0 * uWaterLevel - uCameraPos.y, pos.z, 1.0);
  gl_Position = uViewProj * vec4(pos, 1.0);
}
`;

export const WATER_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in float vCrest;
in vec4 vReflectionClip;
in vec4 vReflectionRest;
in vec4 vReflectionEye;
in vec4 vReflectionFar;
in vec2 vGrid;
in vec4 vPhase;
in float vLift;

uniform vec2 uGridHalf;
uniform float uWaterLevel;
uniform float uFoamGain;
/**
 * How much of what is beneath it a body of water hides, looked straight down.
 *
 * The *density* of the water rather than a rendering trick: a sea hides its own
 * floor, a fountain shows the tiles at the bottom of it, and a puddle is nearly
 * clear. Only the nadir end is configurable — at a grazing angle every water
 * surface goes reflective, which is Fresnel and not a property of the liquid.
 */
uniform float uNadirOpacity;
/** The whole surface's visibility, 0 to 1. Zero draws nothing at all. */
uniform float uVisibility;
/**
 * How much this body mirrors regardless of the angle it is seen at, 0 to 1.
 *
 * Zero is physics: reflection is Fresnel alone, which is right for an ocean seen
 * across its own surface and which means *almost nothing* when you stand over a
 * basin and look down into it — the angle is steep, the Fresnel term is a few
 * percent, and a reflection nobody can see is the same as no reflection: the
 * character's reflection is technically present and far too faint to perceive.
 *
 * So a body may declare itself more mirror than water. It is a lie about optics
 * and an honest one about what a small pool is *for*: you look into it to see
 * something. The sea keeps zero and behaves exactly as it always has.
 */
uniform float uMirror;
uniform vec3 uDeepColor;
/* What it is, where it is no water: how much it sends back looked straight down on, its index, its film of colours, and how
   much of it has set. Then its foam's colour, its own light, and what it leaves on things, which the wet pass reads. */
uniform vec4 uLiquid;
uniform vec3 uLiquidFoam;
uniform vec3 uLiquidGlow;
uniform vec4 uLiquidStain;
uniform vec3 uShallowColor;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbient;
${WATER_LAMPS_GLSL}
${FOG_GLSL}
/** 1 where the surface is looked through from below as a window: UnderwaterAtmosphere.window. */
uniform float uUnderwaterWindow;
uniform vec3 uCameraPos;
uniform sampler2D uReflectionMap;
uniform int uReflectionEnabled;
uniform vec2 uReflectionTexelSize;
uniform int uReflectionFilterTaps;
${OUTPUT_TRANSFORM_GLSL}

const vec2 REFLECTION_FILTER[${MAX_WATER_REFLECTION_FILTER_TAPS}] = vec2[${MAX_WATER_REFLECTION_FILTER_TAPS}](
  vec2( 0.00,  0.00), vec2(-0.62, -0.31), vec2( 0.54,  0.43),
  vec2(-0.34,  0.76), vec2( 0.78, -0.57), vec2(-0.88,  0.28),
  vec2( 0.22, -0.91), vec2( 0.91,  0.08), vec2(-0.18,  0.94)
);
// Preserve small moving silhouettes such as a character while still spreading
// the surrounding taps enough to make the target read as rough water.
const float REFLECTION_FILTER_WEIGHT[${MAX_WATER_REFLECTION_FILTER_TAPS}] = float[${MAX_WATER_REFLECTION_FILTER_TAPS}](
  0.28, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09
);

out vec4 outColor;

${DRY_HULLS_GLSL}
/* What things crossing the water do to it (ripples.ts): two slopes in rg, foam in b, over a square of the world. */
uniform sampler2D uRipples;
/* The square's corner in x and z, its width, and how steep a full texel reads: 0 where there are none. */
uniform vec4 uRippleArea;
${WATER_DETAIL_GLSL}
${WAVES_BESIDE_GLSL}
${SCENE_BEHIND_GLSL}
${WATER_LAP_GLSL}
${WATER_RAIN_GLSL}
/* The edge of the water: 0 where it has none, 1 for the cheap one and 2 for the whole; how much foam; how wet what it
   wets is, which the wet pass reads. */
uniform vec4 uEdge;
/* How far round itself a pixel of water looks for something standing in it, metres. */
const float BESIDE = 0.7;
/* Six ways round to look in: to either side as the eye has it, and either side of that, where a thing covers the water. */
const vec2 BESIDE_WAYS[6] = vec2[6](
  vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.71, 0.71), vec2(-0.71, 0.71), vec2(0.71, -0.71), vec2(-0.71, -0.71)
);

/*
 * What stands in the water beside a pixel, which nothing behind the pixel tells: which way it lies off in xy, out of it, and
 * how far off it is in z. Out along the water each way in two steps, and back by halves once something was met. A thing
 * covers the water where it is drawn nearer than the water there, and stands in it where what is drawn is no more than a hand
 * or two over the surface: a deck or a bough over it does not.
 */
vec3 besideIt(vec3 at, vec3 view, float pixel) {
  vec3 found = vec3(0.0, 1.0, 1e3);
  if (pixel * 3.0 > BESIDE) return found;
  vec2 back = normalize(view.xz + vec2(1e-5, 0.0));
  vec2 side = vec2(back.y, -back.x);
  for (int way = 0; way < 6; way++) {
    vec2 along = side * BESIDE_WAYS[way].x + back * BESIDE_WAYS[way].y;
    float clear = 0.0;
    float met = 0.0;
    float far = BESIDE * 0.35;
    for (int i = 0; i < 4; i++) {
      vec3 p = vec3(at.x + along.x * far, at.y, at.z + along.y * far);
      vec3 q = placeBehind(clamp(screenOf(p), 0.0, 1.0));
      float nearer = dot(q - p, view);
      if (nearer > 0.0 && nearer < 1.5 && q.y - at.y < 0.3) {
        met = far;
        float reached = length(q.xz - at.xz);
        if (reached < found.z) found = vec3(-along, reached);
      } else clear = far;
      far = met > 0.0 ? 0.5 * (clear + met) : BESIDE;
    }
  }
  return found;
}

/* Slow whorls, which everything lying on a liquid is drawn out into. */
vec2 whorl(vec2 at, float clock) {
  vec2 p = at + 0.5 * sin(at.yx * 1.31 + vec2(0.11, -0.09) * clock);
  p += 0.35 * sin(p.yx * 2.7 + vec2(-0.13, 0.08) * clock + 1.7);
  return p + 0.18 * sin(p.yx * 6.1 + vec2(0.07, 0.12) * clock + 4.1);
}

/* How much of a place the film lies on: patches with clear water between. */
float filmLies(vec2 at, float clock) {
  vec2 p = whorl(at * 0.45, clock);
  return smoothstep(-0.35, 0.45, sin(p.x * 1.7) * cos(p.y * 1.3) + 0.45);
}

/* The colour a film sends back, by how thick it is here and how long the light is in it: three waves of three lengths. */
vec3 filmHue(vec2 at, float clock, float facing) {
  vec2 p = whorl(at * 1.1 + 7.3, clock * 1.3);
  float thick = 1.4 + 0.9 * sin(p.x * 1.9 + p.y * 0.8) + 0.5 * sin(p.y * 2.6);
  float way = thick * sqrt(max(1.0 - (1.0 - facing * facing) / 2.0, 0.0));
  return 0.55 + 0.33 * cos(6.2831853 * way * vec3(0.78, 1.0, 1.24));
}

/* How much of a place has set, 0 to 1: plates by which of a few points is nearest, and the cracks where two are as near. */
float crustAt(vec2 at, float clock) {
  vec2 p = whorl(at * 0.55, clock * 0.4) * 1.3;
  vec2 cell = floor(p);
  float first = 9.0;
  float second = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 one = cell + vec2(float(x), float(y));
      vec2 place = one + 0.15 + 0.7 * vec2(rainHash(one, 3.0), rainHash(one, 5.0));
      float far = length(p - place);
      if (far < first) {
        second = first;
        first = far;
      } else second = min(second, far);
    }
  }
  float crack = second - first;
  float wide = 0.34 * (1.0 - uLiquid.w);
  return smoothstep(wide * 0.4, wide + 0.12, crack);
}

/** How far over the surface what is seen through it is taken to be, for how far a wave moves it on the screen, in metres. */
const float BENT_AT = 2.0;

/**
 * The surface from under it, along the look \`up\` that meets it at a face \`n\`: the world above where light comes through the
 * face, and past the angle where none does, the water below mirrored in it. What is above is read from a copy of the picture
 * where there is one, moved by as much as this face bends the look more than still water would, since the sky is drawn bent by
 * still water already; and without a copy it is what lies behind the sheet, which is then the mirror's share alone. The sun is
 * in it as each face bends it: the bright patches that run over the inside of a sea. \`spread\` is how far the slopes inside the pixel vary, which is how soft the window's edge is.
 */
vec4 fromBelow(vec3 up, vec3 n, float spread, float foam, vec3 sunlight, float dist, float fog) {
  float level = clamp(dot(up, n), 0.0, 1.0);
  float out2 = uLiquid.y * uLiquid.y * (1.0 - level * level);
  float soft = 0.04 + 2.0 * sqrt(max(spread, 0.0));
  float shut = smoothstep(1.0 - soft, 1.0 + soft, out2);
  float leaving = sqrt(max(1.0 - out2, 0.0));
  float mirror = mix(uLiquid.x + (1.0 - uLiquid.x) * pow(1.0 - leaving, 5.0), 1.0, shut);
  /* Down into the water it is mirrored from, no higher than level: a face that leans has the look come off it upward. */
  vec3 back = reflect(up, -n);
  vec3 col = mediumColorAt(min(back.y, 0.0));
  /* Foam is white from under it as well, by the light that comes through it. */
  col = mix(col, uLiquidFoam * (uAmbient + sunlight * 0.35), foam * 0.5);
  float covers = max(mirror, foam * 0.6);
  /* The way the look goes on in the air, and the sun along it. */
  vec3 on = normalize(uLiquid.y * up - (uLiquid.y * level - leaving) * n);
  float glint = (1.0 - shut) *
    pow(max(dot(on, uDirectionalDir), 0.0), min(260.0, 2.0 / max(spread * 2.0, 1e-4)));
  vec3 above = vec3(0.0);
  if (uReflectionEnabled == 2) {
    float still = clamp(up.y, 0.0, 1.0);
    float stillLeaving = sqrt(max(1.0 - uLiquid.y * uLiquid.y * (1.0 - still * still), 0.0));
    vec3 stillOn = normalize(uLiquid.y * up - (uLiquid.y * still - stillLeaving) * vec3(0.0, 1.0, 0.0));
    vec2 moved = screenOf(vWorldPos + on * BENT_AT) - screenOf(vWorldPos + stillOn * BENT_AT);
    moved *= min(1.0, 0.06 / max(length(moved), 1e-4));
    vec2 here = gl_FragCoord.xy * uInvViewport;
    vec2 from = clamp(here + moved, 0.001, 0.999);
    /* What stands in the water before the surface is no part of what is seen through it. */
    if (placeBehind(from).y < vWorldPos.y - 0.05) from = here;
    above = textureLod(uReflectionMap, from, 0.0).rgb;
    /* And the sun is in the sky: a board, a hull or a roof over the water hides it, whether or not it casts a shadow. */
    float open = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 beside = vec2(float(i % 2) * 2.0 - 1.0, float(i / 2) * 2.0 - 1.0) * 0.75 * uInvViewport;
      float stored = textureLod(uSceneDepth, clamp(from + beside, 0.0, 1.0), 0.0).r;
      open += ${glslIsFarDepth('stored')} ? 0.25 : 0.0;
    }
    glint *= open;
  }
  vec3 light = sunlight * glint * 2.5 * waterTakes(dist, vWorldPos.y) * (1.0 - fog);
  col = mix(col * waterTakes(dist, vWorldPos.y), mediumColorAt(up.y), fog) + mediumGlow(dist, vWorldPos.y, up) * covers;
  if (uReflectionEnabled == 2) return vec4(mix(above, col, covers) + light, 1.0);
  float shown = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0);
  float alpha = clamp(covers + shown * (1.0 - covers), 0.001, 1.0);
  /* Straight alpha, so what is added is divided by what it will be multiplied by. */
  return vec4((col * covers + light) / alpha, alpha);
}

void main() {
  /* How far a pixel's corners are apart on the water, taken before anything branches: what the textures are filtered by. */
  vec2 dpx = dFdx(vWorldPos.xz);
  vec2 dpy = dFdy(vWorldPos.xz);
  /* Inside a hull floating in it the water is not drawn: a boat is dry inside, and its floor is below the sea outside. */
  if (insideDryHull(vWorldPos.xz)) discard;
  vec3 n = normalize(vNormal);
  /*
   * How rough the water is here: rough everywhere the wind is up, as a sea in wind and rain is, and rougher where
   * something has disturbed it. A highlight on rough water is wider and dimmer, and a light's reflection a broken path.
   */
  float rough = (0.08 + 0.45 * clamp(uFoamGain, 0.0, 1.0)) * uDetailWind.w;
  /* The ripples tilt the face the waves gave it, and say where the water is churned to foam. */
  float churned = 0.0;
  float foamed = 0.0;
  float disturbed = 0.0;
  if (uRippleArea.w > 0.0) {
    vec2 rippleUv = (vWorldPos.xz - uRippleArea.xy) / uRippleArea.z;
    if (rippleUv.x > 0.0 && rippleUv.y > 0.0 && rippleUv.x < 1.0 && rippleUv.y < 1.0) {
      vec4 ripple = textureGrad(uRipples, rippleUv, dpx / uRippleArea.z, dpy / uRippleArea.z);
      vec2 slope = (ripple.rg * 2.0 - 1.0) * uRippleArea.w;
      /* Disturbed water is rough as well as tilted: a chop where it moves, which breaks a light into glints. */
      rough += ripple.a * 0.8;
      disturbed = ripple.a;
      n = normalize(n - vec3(slope.x, 0.0, slope.y));
      foamed = ripple.b;
    }
  }
  /* The chop, fading out into the distance where it would only alias. */
  /* The fine waves, as rough as the water is; far off their mips have them a sheen, and their variance says how wide. */
  float strength = min(rough, 1.5) * 0.9;
  vec2 pattern;
  vec3 detail = detailAt(vWorldPos.xz, dpx, dpy, uRippleClock, pattern);
  n = normalize(n - vec3(detail.x, 0.0, detail.y) * strength);
  float spread = detail.z * strength * strength;
  /* Foam laced by the fine waves themselves, so it is filtered as they are: a little is flecks, a lot is lace. */
  float lace = clamp(0.5 + 0.9 * pattern.x + 0.6 * pattern.y, 0.0, 1.0);
  churned = smoothstep(1.0 - foamed, 1.12 - foamed, lace) * step(0.002, foamed);
  /* Where the water has an edge its foam is of one kind, and a wake's is cut from the lace that lies against the hull. */
  if (uEdge.x > 0.5 && foamed > 0.002) churned = laced(laceAt(vWorldPos.xz, dpx, dpy, uRippleClock), min(foamed, 0.85));
  /* Rain: its rings lean the water, its splashes are white for a moment, and far off it is a bristle on the whole. */
  vec4 rained = rainOn(vWorldPos, distance(vWorldPos, uCameraPos), uRippleClock);
  n = normalize(n + vec3(rained.x, 0.0, rained.y) * 0.5);
  rough += rained.w * 0.35;
  spread += rained.w * 0.02;
  vec3 view = normalize(uCameraPos - vWorldPos);

  /*
   * -- Where the water meets something --
   *
   * What is drawn behind this pixel is a place on that thing, under the water, and its face there is a plane: how far off
   * along the water that plane comes up through the surface is the distance to the waterline, for a wall and for a beach
   * alike and however low the eye is. The depth along the view is neither: at a low angle it is metres where the wall is a
   * hand away. See waterEdge.ts for what was tried.
   *
   * How much of its own colour the water has over what is behind it, how far its sheet has faded in from its edge, and how
   * much foam lies at the edge.
   */
  float bodied = 1.0;
  float sheet = 1.0;
  float lapped = 0.0;
  /* How near the pixel is to something standing in it, for the mirror below. */
  float beside = 0.0;
  if (uEdge.x > 0.5) {
    vec3 seen = placeBehind(gl_FragCoord.xy * uInvViewport);
    vec3 over = vWorldPos - seen;
    float through = length(over);
    /* The cheap one takes the face from the pixels it is shaded beside, for no more reads: wrong in a pixel or two along an
       outline, where they are of two things, and the question below whether the thing stands there turns most of those away. */
    vec3 ax = dFdx(seen);
    vec3 ay = dFdy(seen);
    vec3 face = uEdge.x > 1.5 ? faceBehind(gl_FragCoord.xy * uInvViewport, seen, vWorldPos, ax, ay) : faceOf(ax, ay, over);
    float lean = length(face.xz);
    vec2 away = face.xz / max(lean, 1e-4);
    float off = dot(face, over) / max(lean, 1e-3);
    /* The shallower the face, the further up it and back the same wave runs. */
    float run = clamp(face.y / max(lean, 1e-3), 0.0, 8.0);
    /*
     * **Over gentle ground the face says nothing of how near the edge is**: a bed's triangles lean a few degrees each its own
     * way, so the plane of one comes up a hand away and its neighbour's nowhere, and each had a water of its own. There it is
     * the depth straight down that says how much water there is, which changes from one to the next as the bed does.
     */
    float gentle = smoothstep(2.0, 4.0, run);
    float deep = max(over.y, 0.0);
    float besideWall = 0.0;
    float stands = 1.0;
    /* Whether the sheet has its own edge here to fade in from, which it has not beside a thing that stands in front of it. */
    float fades = 1.0;
    if (off < 4.0 && through < 30.0) {
      /*
       * And whether the thing is there at all where its face would come up: a step, a crate or a shoal with its top under the
       * water has a face whose plane does and nothing of its own that does. What is drawn there lies about as deep as the
       * water if it stands, and hardly less deep than here if it does not. And it lies in the face it was looked for by,
       * and that face is one the eye looks at and not along: a crack or the edge of a plank is a pixel of neither.
       */
      vec3 foot = vec3(vWorldPos.x - away.x * off, vWorldPos.y, vWorldPos.z - away.y * off);
      vec3 stood = placeBehind(clamp(screenOf(foot), 0.0, 1.0));
      float under = (vWorldPos.y - stood.y) / (max(over.y, 0.0) + 0.05 + 2.0 * length(dpx));
      float astray = abs(dot(face, stood - seen)) / (length(stood - seen) + 0.05);
      stands = (1.0 - smoothstep(0.12, 0.35, under)) * (1.0 - smoothstep(0.3, 0.5, astray));
      stands *= smoothstep(0.004, 0.015, dot(face, over) / through);
      /* A wall's film goes by how near the wall is. */
      besideWall = stands * (1.0 - smoothstep(0.5, 2.5, off)) * (1.0 - gentle);
    } else off = 1e3;
    /* The film it thins to: beside a wall, and wherever there is less of it than its maker says it takes to have its colour. */
    float shallow = uEdge.w > 0.0 ? 1.0 - smoothstep(0.2 * uEdge.w, uEdge.w, deep) : 0.0;
    bodied = mix(1.0, 1.0 - exp(-through * 0.75 / max(uEdge.w, 0.15)), shallow);
    /* Beside a wall it is a film of its own, however deep this water has to be for its colour: whether a face stands there is asked face by face, and thinned by that depth the one was clear and the next was not. */
    bodied = min(bodied, mix(1.0, 1.0 - exp(-through * 5.0), besideWall));
    sheet = mix(1.0, smoothstep(0.0, 0.05, deep), gentle);
    if (uEdge.x > 1.5) {
      vec3 near = besideIt(vWorldPos, view, length(dpx));
      /* Where what is behind the pixel comes up through the water itself, that is the nearer of the two and the truer. */
      if (near.z < 0.7 * mix(1e3, off, stands)) {
        away = near.xy;
        off = near.z;
        run = 0.0;
        /* Let go of before the look ends, or the foam would end where it does. */
        stands = 1.0 - smoothstep(0.5 * BESIDE, BESIDE, off);
        fades = 0.0;
      }
    }
    if (off < 4.0) {
      float pixel = abs(dot(dpx, away)) + abs(dot(dpy, away));
      vec4 waveX;
      vec4 waveZ;
      waveWays(uDetailWind.xy, waveX, waveZ);
      vec3 lap = lapOf(vPhase, away, waveX, waveZ, vLift, shoreOf(run));
      float worked = lap.y + disturbed * 0.5 + chopAt(uFoamGain, uDetailWind.w);
      float reach = min(0.05 + 0.25 * worked, 0.5) * (1.0 + 0.2 * run);
      float cover = min(uEdge.y * worked * 1.5 * patchOf(pattern), 0.8) * exp(-off / reach) * stands;
      /* Carried with the water it lies on, round and back as each wave passes. */
      vec4 swing = WAVE_HIGH * vLift * cos(vPhase);
      vec2 lying = vWorldPos.xz - vec2(dot(waveX, swing), dot(waveZ, swing));
      lapped = laced(laceAt(lying, dpx, dpy, uRippleClock), cover);
      /* The water stands up the thing a little way, and that slope is the bright line along a still edge. */
      float climb = 0.3 * exp(-off / (0.02 + 0.1 * lap.x)) * stands * fades * (1.0 - smoothstep(0.02, 0.08, pixel));
      n = normalize(n + vec3(away.x, 0.0, away.y) * climb);
      sheet = min(sheet, mix(1.0, smoothstep(0.0, max(0.02 + 0.05 * run, 1.5 * pixel), off), stands * fades * (1.0 - gentle)));
      beside = stands * (1.0 - smoothstep(0.0, 1.5, off));
    }
  }
  rough = clamp(rough, 0.0, 1.0);
  lapped = max(lapped, min(rained.z, 1.0) * 0.4);

  // Fresnel: water is nearly a mirror at grazing angles and clear straight down.
  // abs keeps the underside physically continuous with the top instead of
  // turning the entire surface into an opaque mirror below the waterline.
  float facing = clamp(abs(dot(n, view)), 0.0, 1.0);
  float fresnel = uLiquid.x + (1.0 - uLiquid.x) * pow(1.0 - facing, 5.0);

  vec3 atmosphereColor = mediumColorAt(-view.y);

  vec3 col = mix(uDeepColor, uShallowColor, clamp(vCrest * 1.4 + 0.4, 0.0, 1.0));
  /* The sun as it gets here: past what stands before it, on the water as on the wall beside it. */
  vec3 sunlight = uDirectionalColor * sunShade(vWorldPos);
  vec3 incident = uAmbient + sunlight * max(dot(n, uDirectionalDir), 0.0) * 0.6;

  // Specular glitter along the crests — the strongest single cue that a surface
  // is water rather than a coloured plane.
  vec3 halfVec = normalize(uDirectionalDir + view);
  /*
   * How sharp a highlight is: sharper on calm water, and never sharper than the slopes inside the pixel allow (the
   * variance as a Beckmann roughness, in the Blinn exponent it equals). Kept to the same energy as it widens, so a far
   * rough sea is a dim sheen and not a speckle.
   */
  float shine = min(mix(220.0, 70.0, rough), 2.0 / max(2.0 * spread, 1e-4) - 2.0);
  float energy = (max(shine, 2.0) + 2.0) / 222.0;
  float spec = pow(max(dot(n, halfVec), 0.0), shine) * energy;
  vec3 highlight = sunlight * spec * 1.6;

  /*
   * And the same from every lamp in range: a light over water lights it, and glitters
   * on it. Indoors this is the whole of the surface's lighting.
   *
   * The exponent is the sun's, so a crest picks a lamp out as tightly as it picks out
   * the sky — which is what makes a strip light read as a *streak* across a pool rather
   * than a broad sheen. Weighted by presence like every other consumer of these slots,
   * so a light entering the set fades in instead of appearing.
   */
  vec3 unlamped = incident;
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec3 lightDir;
    float shaped = lampAt(i, vWorldPos, lightDir);
    if (shaped <= 0.0) continue;
    incident += uLightColor[i] * max(dot(n, lightDir), 0.0) * shaped * 0.6;
    vec3 lampHalf = normalize(lightDir + view);
    highlight += uLightColor[i] * pow(max(dot(n, lampHalf), 0.0), shine) * energy * shaped * 1.6;
  }

  /* What has set over it is plates, matt and dark, that drift and part: the glow is seen between them. */
  float set = uLiquid.w > 0.0 ? crustAt(vWorldPos.xz, uRippleClock) : 0.0;
  col *= incident;
  col += highlight * (1.0 - set);
  /* Hottest in the middle of a crack, where it is whiter, and a dull heat through what has set. */
  float open = 1.0 - set;
  col += uLiquidGlow * (0.004 + open * open * 0.9) + uLiquidGlow.r * vec3(0.5, 0.42, 0.12) * pow(open, 6.0);

  // Foam where crests peak — and only when the wind is actually breaking them.
  float foam = max(smoothstep(0.55, 0.85, vCrest) * uFoamGain, churned * 0.95);
  /*
   * Lit as what lights the water lights it, no brighter than it was by day: foam drawn white whatever the light was a
   * white mark on a night sea.
   */
  vec3 whitened = clamp(incident, 0.0, 1.0);
  /* And where the water has an edge, all its foam is as bright as anything white in the same light, which a picture that
     keeps its range can hold: the foam on a wall is drawn over a wall that is. */
  if (uEdge.x > 0.5) {
    whitened = uAmbient + sunlight * max(dot(n, uDirectionalDir), 0.0) + lampsOnFoam(incident - unlamped);
  }
  col = mix(col, uLiquidFoam * whitened, max(foam * 0.5, lapped * 0.85));
  foam = max(foam, lapped);

  float dist = distance(vWorldPos, uCameraPos);
  float fog = mediumFog(dist, vWorldPos.y);
  vec2 rimFraction = abs(vGrid) / max(uGridHalf, vec2(0.001));
  float rim = 1.0 - smoothstep(0.9, 1.0, max(rimFraction.x, rimFraction.y));
  if (uUnderwaterWindow > 0.0 && view.y < 0.0) {
    vec4 below = fromBelow(-view, n, spread, foam, sunlight, dist, fog);
    outColor = vec4(applyOutputTransform(below.rgb), below.a * rim * uVisibility);
    return;
  }
  vec3 glow = mediumGlow(dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  col = mix(col * waterTakes(dist, vWorldPos.y), atmosphereColor, fog) + glow;
  /*
   * **Graded here, before the mirror is mixed in**, as every pass grades what it draws when
   * nothing after it will: the mirror's own passes graded what it holds, so mixing first would put
   * the curve on it twice. The air's colour, which stands in where the mirror shows nothing, is
   * graded to meet it, as the sky behind it is.
   */
  col = applyOutputTransform(col);
  vec3 gradedAir = applyOutputTransform(atmosphereColor);

  // Transparency is angle-dependent, like real water: looking down you see
  // straight through to the seabed, at grazing angles it turns reflective.
  // This is computed before reflection because straight-alpha compositing must
  // not attenuate reflected radiance a second time below.
  float airOpacity = mix(uNadirOpacity * bodied, 0.96, fresnel);
  float underwaterOpacity = mix(uNadirOpacity * 0.55, 0.88, fresnel);
  float opacity = mix(airOpacity, underwaterOpacity, inWater(-view.y));
  opacity = mix(opacity, 0.96, foam * 0.7);

  // Project the displaced surface into the mirrored camera. The Gerstner
  // displacement supplies broad distortion; the analytic normal adds the
  // smaller ripples that make reflected silhouettes move with each crest.
  vec3 reflected = gradedAir;
  float reflectionValid = 0.0;
  /*
   * **Beside a thing that stands in it, the mirror is read where the water rests.** What the mirror holds was seen over one
   * level, and water lifted or sunk off that level by a wave reads past the foot of whatever it touches: the sky, as a hard
   * bright line all along a hull in every trough. Read at its rest the water shows the thing from its foot up, and a few
   * hands out the wave has it again.
   */
  vec4 mirrored = mix(vReflectionClip, vReflectionRest, beside);
  if (uReflectionEnabled != 0 && mirrored.w > 0.0) {
    vec2 reflectionUv = mirrored.xy / mirrored.w * 0.5 + 0.5;
    /*
     * **Nothing is read lower in the mirror than where the water rests.** What stands in it ends there, and under its foot the
     * mirror holds the sky: a trough a hand deep, met from half a metre up, read under the foot of a wall from four metres before
     * it on, and lay there as a pale sheet between the wall and its picture. A trough in truth meets the look more steeply
     * and shows what is higher, so it loses nothing that was right by reading at its rest. A ripple may lead down by half a metre's worth, which is less than an eye
     * makes out at the foot of anything, and is no limit at all to what lies at somebody's feet.
     */
    vec2 upMirror = vec2(0.0);
    float downMost = clamp(0.5 / max(dist, 0.1), 0.01, 0.5);
    if (uCameraPos.y > uWaterLevel && vReflectionRest.w > 0.0 && vReflectionFar.w > 0.0) {
      vec2 lies = vReflectionRest.xy / vReflectionRest.w * 0.5 + 0.5;
      upMirror = lies - (vReflectionFar.xy / vReflectionFar.w * 0.5 + 0.5);
      upMirror /= max(dot(upMirror, upMirror), 1e-9);
      float under = min(dot(reflectionUv - lies, upMirror), 0.0);
      reflectionUv -= upMirror / max(dot(upMirror, upMirror), 1e-9) * under;
    }
    /*
     * **A wave near a low eye is lifted right out of the mirror's picture**, which is as wide as the picture and no wider: a hand
     * of swell is most of the way to an eye two hands over it, and the foot of the picture was then the air's flat colour or
     * the last row of the mirror drawn down it. What the same look meets where the water rests is in the picture always, being
     * the same pixel in the mirror; so a wave leads as far as it does while that is less than a quarter of the way from there to
     * the edge, past that by less and less, and never farther than half of it, so that no two rows are one. **Begun only outside, it came
     * too late for still water**, which leads out by a hundredth: each column of the last rows was one colour.
     */
    float down = uCameraPos.y - uWaterLevel;
    if (down > 0.0) {
      float along = down / max(uCameraPos.y - vWorldPos.y, 0.05 * down);
      vec4 rested = mix(vReflectionEye, vReflectionClip, along);
      if (rested.w > 0.0) {
        vec2 rest = clamp(rested.xy / rested.w * 0.5 + 0.5, 0.0, 1.0);
        vec2 free = max(0.25 * min(rest, 1.0 - rest), vec2(1e-5));
        vec2 led = reflectionUv - rest;
        vec2 much = abs(led);
        vec2 bent = free * (2.0 - exp(1.0 - max(much / free, vec2(1.0))));
        reflectionUv = rest + sign(led) * mix(much, bent, step(free, much));
      }
    }
    /* By less and less towards the edge of the mirror, and by nothing at it: a ripple leads nobody out. */
    vec2 room = clamp(min(reflectionUv, 1.0 - reflectionUv) / 0.044, 0.0, 1.0);
    vec2 ripple = n.xz * mix(0.008, 0.022, fresnel) * room;
    float sunk = min(dot(ripple, upMirror), 0.0);
    ripple -= upMirror / max(dot(upMirror, upMirror), 1e-9) * (sunk + downMost * (1.0 - exp(sunk / downMost)));
    reflectionUv += ripple;
    /*
     * **The mirror is as wide as the picture, so only a wave leads out of it**, by a few hundredths,
     * and there it is folded back: as far in as it was out. Held to the last texel instead, each column of the
     * lowest rows was one colour, upright streaks over water that was a clean mirror, wherever an eye was low enough for the
     * water at its feet to be the foot of the picture. Faded to the atmosphere colour, as it was before that, every sea had a
     * pale band down both sides of the screen, that being another colour than the sky the mirror holds. What is
     * further out than a wave reaches still falls back, and that is a surface seen from outside the mirrored view.
     */
    vec2 outside = max(-reflectionUv, reflectionUv - 1.0);
    reflectionValid = 1.0 - smoothstep(0.03, 0.08, max(outside.x, outside.y));
    reflectionUv = 1.0 - abs(1.0 - abs(reflectionUv));
    // A planar target is optically sharp, which is correct for a mirror but
    // wrong for a moving water surface. Broaden it over a Poisson footprint
    // that grows gently with viewing distance; normal displacement above
    // still makes every crest steer that softened image independently.
    float blurPixels = 1.35 + min(dist * 0.022, 3.5);
    vec3 sceneReflection = vec3(0.0);
    float filterWeight = 0.0;
    for (int i = 0; i < ${MAX_WATER_REFLECTION_FILTER_TAPS}; i++) {
      if (i >= uReflectionFilterTaps) break;
      vec2 sampleUv = reflectionUv +
        REFLECTION_FILTER[i] * uReflectionTexelSize * blurPixels;
      float weight = REFLECTION_FILTER_WEIGHT[i];
      /*
       * \`textureLod\` rather than \`texture\`, by the rule \`AGENTS.md\` records on 2026-08-07:
       * this loop is reached through a branch on \`vReflectionClip\`, which is not uniform, and
       * an implicit derivative there is undefined. **WGSL does not merely leave it undefined,
       * it refuses to compile the module**: *"'textureSample' must only be called from uniform
       * control flow"*, with the note that reading \`vReflectionClip\` may be non-uniform.
       *
       * Bit-identical on WebGL2: \`planarReflection.ts\` allocates one level and filters
       * \`LINEAR\`, so there is no mip to select and level zero is the only thing \`texture\`
       * could have read.
       */
      sceneReflection +=
        textureLod(uReflectionMap, clamp(sampleUv, 0.0, 1.0), 0.0).rgb * weight;
      filterWeight += weight;
    }
    sceneReflection /= max(filterWeight, 0.001);
    reflected = mix(gradedAir, sceneReflection, reflectionValid);
  }
  // The atmosphere-colour fallback preserves the old sky reflection when a
  // quality profile disables the extra scene pass. Foam scatters rather than
  // mirroring, so it masks the reflection at breaking crests.
  float sceneWeight = float(uReflectionEnabled) * reflectionValid;
  float reflectionGain = mix(0.75, 0.94, sceneWeight);
  // Angle-honest by default, and a mirror where a body says so. See uMirror above.
  float reflectivity = mix(fresnel, 1.0, uMirror);
  float reflectedRadiance = min(
    reflectivity * reflectionGain * (1.0 - foam * 0.8),
    opacity
  );
  // With SRC_ALPHA blending, mixing by Fresnel directly would multiply the
  // reflection by opacity again. Divide it out here so the framebuffer gets
  // the intended reflected fraction while the remainder stays transmissive.
  float reflectionWeight = reflectedRadiance / max(opacity, 0.001) * (1.0 - 0.9 * set);
  /* A film a few hundred atoms thick sends back one colour here and another beside it, and more of it than what it lies on. */
  if (uLiquid.z > 0.0) {
    float lies = filmLies(vWorldPos.xz, uRippleClock);
    vec3 hue = filmHue(vWorldPos.xz, uRippleClock, facing);
    reflected *= mix(vec3(1.0), hue * 1.7, uLiquid.z * lies);
    reflectionWeight = mix(reflectionWeight, max(reflectionWeight, 0.28), uLiquid.z * lies);
  }
  col = mix(col, reflected, reflectionWeight);

  /*
   * Dissolve the sheet at its own boundary, by \`rim\` above.
   *
   * Fading on fog alone made the horizon a function of the daily palette: a
   * clear day never reached the threshold, so the grid's rim — corner and all —
   * became the skyline. Fading on the grid coordinate cannot fail that way,
   * because alpha reaches zero at the last row of vertices by construction.
   * Chebyshev distance because the sheet is a rectangle, so the fade band
   * follows its four edges instead of cutting an ellipse out of it — and it is
   * measured per axis, or a channel's narrow sides would be one continuous fade
   * and it would have no visible edge at all.
   */
  // Fog still helps where it is thick, it just is no longer load-bearing.
  float edge = 1.0 - smoothstep(0.82, 1.0, fog);
  outColor = vec4(col, opacity * sheet * edge * rim * uVisibility);
}
`;
