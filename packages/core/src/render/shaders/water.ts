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
in vec2 vGrid;
in vec4 vPhase;
in float vLift;

uniform vec2 uGridHalf;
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
uniform vec3 uShallowColor;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbient;
${WATER_LAMPS_GLSL}
${FOG_GLSL}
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
/* The edge of the water: 0 where it has none, 1 for the cheap one and 2 for the whole; how much foam; how wet what it
   wets is, which the wet pass reads. */
uniform vec3 uEdge;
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
      /* The film it thins to there. By how near the edge is as well as by how little water there is: a pond laid a hand deep
         over level ground is as its maker coloured it. */
      bodied = mix(1.0, 1.0 - exp(-through * 5.0), stands * (1.0 - smoothstep(0.5, 2.5, off)));
    } else off = 1e3;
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
      sheet = mix(1.0, smoothstep(0.0, max(0.02 + 0.05 * run, 1.5 * pixel), off), stands * fades);
      beside = stands * (1.0 - smoothstep(0.0, 1.5, off));
    }
  }
  rough = clamp(rough, 0.0, 1.0);

  // Fresnel: water is nearly a mirror at grazing angles and clear straight down.
  // abs keeps the underside physically continuous with the top instead of
  // turning the entire surface into an opaque mirror below the waterline.
  float facing = clamp(abs(dot(n, view)), 0.0, 1.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0);

  vec3 atmosphereColor = mediumColor();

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

  col *= incident;
  col += highlight;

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
  col = mix(col, vec3(0.92, 0.96, 1.0) * whitened, max(foam * 0.5, lapped * 0.85));
  foam = max(foam, lapped);

  float dist = distance(vWorldPos, uCameraPos);
  float fog = mediumFog(dist, vWorldPos.y);
  vec3 glow = mediumGlow(dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  col = mix(col, atmosphereColor, fog) + glow;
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
  float opacity = mix(airOpacity, underwaterOpacity, uUnderwaterFactor);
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
    reflectionUv += n.xz * mix(0.008, 0.022, fresnel);
    /*
     * **The mirror is as wide as the picture, so only a ripple leads out of it**, by two hundredths at
     * the most, and the taps below are clamped to its last texel: a little of the edge drawn twice, in
     * water that moves. This faded to the atmosphere colour over the last fortieth of the picture
     * instead, which is another colour than the sky the mirror holds, so every sea had a pale band down
     * both sides of the screen. What is further out than a ripple reaches still falls back, and that
     * is a surface seen from outside the mirrored view.
     */
    vec2 outside = max(-reflectionUv, reflectionUv - 1.0);
    reflectionValid = 1.0 - smoothstep(0.03, 0.08, max(outside.x, outside.y));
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
  float reflectionWeight = reflectedRadiance / max(opacity, 0.001);
  col = mix(col, reflected, reflectionWeight);

  /*
   * Dissolve the sheet at its own boundary.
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
  vec2 rimFraction = abs(vGrid) / max(uGridHalf, vec2(0.001));
  float rimT = max(rimFraction.x, rimFraction.y);
  float rim = 1.0 - smoothstep(0.9, 1.0, rimT);
  // Fog still helps where it is thick, it just is no longer load-bearing.
  float edge = 1.0 - smoothstep(0.82, 1.0, fog);
  outColor = vec4(col, opacity * sheet * edge * rim * uVisibility);
}
`;
