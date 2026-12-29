/**
 * Where water meets a thing, as GLSL the water and the wet pass both read: how far off the thing is, what the waves are
 * doing to it, and the lace foam is cut from. `../waterEdge.ts` has the decisions and the reasons.
 *
 * No backticks below, comments included: this is a template literal.
 */
import { GERSTNER_TOWARDS_WIND, WAVE_FADE, GERSTNER_WAVES } from '../waveField.ts';

const GRAVITY = 9.81;
/** Four numbers as a GLSL vec4, to six places. */
const four = (of: (wave: (typeof GERSTNER_WAVES)[number]) => number): string =>
  `vec4(${GERSTNER_WAVES.map((wave) => of(wave).toFixed(6)).join(', ')})`;
const wavenumber = (wave: (typeof GERSTNER_WAVES)[number]): number => (2 * Math.PI) / wave[3];
const along = (wave: (typeof GERSTNER_WAVES)[number], axis: 0 | 1): number =>
  wave[axis] / Math.sqrt(wave[0] ** 2 + wave[1] ** 2);

/**
 * The four waves of `gerstner.ts` side by side, a vec4 for each thing about them, so a fragment can ask about all four for
 * the price of one. The table is `waveField.ts`'s, as the vertex stage's is.
 */
export const WAVES_BESIDE_GLSL = `
const vec4 WAVE_K = ${four(wavenumber)};
const vec4 WAVE_OMEGA = ${four((wave) => Math.sqrt(GRAVITY * wavenumber(wave)))};
/* How high each stands at a gain of one, metres. */
const vec4 WAVE_HIGH = ${four((wave) => wave[2] / wavenumber(wave))};
const vec4 WAVE_X = ${four((wave) => along(wave, 0))};
const vec4 WAVE_Z = ${four((wave) => along(wave, 1))};

/* Which way each runs in this wind: x of all four, and z. */
void waveWays(vec2 wind, out vec4 wx, out vec4 wz) {
  wx = mix(WAVE_X, vec4(wind.x), ${GERSTNER_TOWARDS_WIND.toFixed(2)});
  wz = mix(WAVE_Z, vec4(wind.y), ${GERSTNER_TOWARDS_WIND.toFixed(2)});
  vec4 shorten = inversesqrt(wx * wx + wz * wz);
  wx *= shorten;
  wz *= shorten;
}

vec4 wavePhases(vec2 p, float time, vec4 wx, vec4 wz) {
  return WAVE_K * (wx * p.x + wz * p.y) - WAVE_OMEGA * time;
}

/* How much of the waves there is at a place of a body, none at its rim: the vertex stage fades them by this. */
float waveFadeAt(vec2 grid, vec2 nearHalf) {
  vec2 rimFraction = abs(grid) / max(nearHalf, vec2(1e-4));
  return 1.0 - smoothstep(${WAVE_FADE[0].toFixed(2)}, ${WAVE_FADE[1].toFixed(2)}, max(rimFraction.x, rimFraction.y));
}
`;

/** The world behind a pixel, from a copy of the frame's depth. */
export const SCENE_BEHIND_GLSL = `
/* The opaque world's depth as a copy, never the attachment; highp, or a 32-bit depth is read at eight. */
uniform highp sampler2D uSceneDepth;
/* A pixel's place on the screen and its stored depth to the world, and the way back. */
uniform mat4 uDepthToWorld;
uniform mat4 uWorldToDepth;
/* One over the picture's size in pixels. */
uniform vec2 uInvViewport;

/* The place in the world something is drawn at under a point of the screen. Nothing there is a place a long way off. */
vec3 placeBehind(vec2 uv) {
  float stored = textureLod(uSceneDepth, uv, 0.0).r;
  vec4 at = uDepthToWorld * vec4(uv * 2.0 - 1.0, stored, 1.0);
  return at.xyz / max(at.w, 1e-6);
}

/* The face two ways across a surface span, turned to whoever is \`towards\` it: which way a cross points is the
   framebuffer's, whose rows the backends count from opposite ends. */
vec3 faceOf(vec3 across, vec3 down, vec3 towards) {
  vec3 face = cross(across, down);
  return face * (sign(dot(face, towards)) / max(length(face), 1e-12));
}

/*
 * The face of what is drawn at a place, towards whoever sees it, from the places beside it on the screen: of the two beside
 * it each way, the one it is nearer to, which along an outline is the one on the same thing. What lies a pixel across from
 * it and a pixel down is given back, for whatever is filtered over it.
 */
vec3 faceBehind(vec2 uv, vec3 at, vec3 eye, out vec3 across, out vec3 down) {
  vec3 right = placeBehind(uv + vec2(uInvViewport.x, 0.0)) - at;
  vec3 left = at - placeBehind(uv - vec2(uInvViewport.x, 0.0));
  vec3 above = placeBehind(uv + vec2(0.0, uInvViewport.y)) - at;
  vec3 below = at - placeBehind(uv - vec2(0.0, uInvViewport.y));
  across = dot(right, right) < dot(left, left) ? right : left;
  down = dot(above, above) < dot(below, below) ? above : below;
  return faceOf(across, down, eye - at);
}

/* Where a place in the world is on the screen. */
vec2 screenOf(vec3 at) {
  vec4 clip = uWorldToDepth * vec4(at, 1.0);
  return clip.xy / max(clip.w, 1e-4) * 0.5 + 0.5;
}
`;

/** What the waves do to a thing in them, and what foam is made of. */
export const WATER_LAP_GLSL = `
const float LAP_TAU = 6.2831853;

/*
 * What the waves do to a thing that faces \`away\` (a unit vector along the water, out of the thing), where they are at
 * \`phase\` and stand \`gain\` times their table's height: x how far the water climbs it above its own surface, metres;
 * y how hard it is worked there, metres a second, which is what foam is made by; and z how much higher the water stood
 * there a little while ago.
 *
 * Each wave does it by how squarely it runs onto the thing, so the side a swell comes from is worked and the lee is not;
 * all at once as its crest arrives, and let go of slowly until the next: a wave is up a wall faster than it is down it.
 * \`shore\` is how gently the thing slopes, 0 a wall and 1 a beach, where a wave bends until it runs straight up it.
 */
vec3 lapOf(vec4 phase, vec2 away, vec4 wx, vec4 wz, float gain, float shore) {
  vec4 on = mix(0.4 + 0.6 * clamp(-(wx * away.x + wz * away.y), 0.0, 1.0), vec4(0.7), shore);
  /* How much of its period ago each one's crest was here. */
  vec4 since = fract(0.25 - phase / LAP_TAU);
  vec4 coming = smoothstep(0.8, 1.0, since);
  vec4 surge = max(exp(-3.0 * since), coming);
  vec4 high = WAVE_HIGH * gain;
  vec4 held = max(exp(-2.0 * since), coming);
  return vec3(
    dot(high * on, surge),
    dot(high * on * WAVE_OMEGA, surge),
    dot(high, max(held - sin(phase), vec4(0.0)))
  );
}

/* How hard the chop a wind raises works at an edge all the while, beside what the swell does: metres a second. */
float chopAt(float foamGain, float roughness) {
  return (0.01 + 0.16 * clamp(foamGain, 0.0, 1.0)) * min(roughness, 2.0);
}

/*
 * How much of a pixel foam covers where \`cover\` of the water is foam, cut from a lace that holds every share from 0 to 1
 * evenly. \`blur\` is how much of the lace a pixel takes in: near, its threads and holes, and far off no pattern at all but
 * that share of white, so a far edge is a steady pale line and never a crawl. \`lace\` is what laceAt gives: foam is thin
 * at its threads' edges and between its bubbles, and only deep in it is it white.
 */
float laced(vec3 lace, float cover) {
  float soft = mix(0.16, 0.5, lace.y);
  float deep = (lace.x - 1.0 + cover) / soft;
  float cut = smoothstep(-1.0, 1.0, deep) * mix(1.0, smoothstep(0.1, 0.9, lace.z + 0.3 * deep), 0.6);
  return mix(cut, 0.6 * cover, lace.y) * smoothstep(0.02, 0.12, cover);
}

/* How much of its foam a stretch of edge has where the small waves are \`pattern\`: an edge as white all along itself is an
   outline, and foam lies in patches. */
float patchOf(vec2 pattern) {
  return 0.15 + 1.5 * smoothstep(0.15, 0.95, 0.5 + 0.8 * pattern.x + 0.5 * pattern.y);
}

/* How much of a beach a face is: none of a wall, and all of one that rises a metre in five. */
float shoreOf(float run) {
  return smoothstep(0.5, 4.0, run);
}
`;
