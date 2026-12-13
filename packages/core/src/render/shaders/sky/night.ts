/**
 * What is the same in every sky this engine draws: the moon, the stars, and a thin layer of cloud.
 *
 * Text two programs share, the authored sky and the one of real air, so that a moon is one moon. Each reads
 * `uMoonDir`, `uMoonColor`, `uMoonAngularRadius`, `uMoonPhase`, `uNightFactor`, `uCloudOffset` and `uCloudAmount`, which the
 * program including it declares.
 */
export const SKY_NIGHT_GLSL = /* glsl */ `
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

/** Three octaves is the ceiling — drop to two before cutting anything else. */
float fbm(vec2 p) {
  float v = valueNoise(p) * 0.5;
  v += valueNoise(p * 2.03) * 0.3;
  v += valueNoise(p * 4.01) * 0.2;
  return v;
}

/**
 * The moon and its halo, to be added to the sky along dir.
 *
 * A shaded procedural sphere-disc, not one dot subtracted from another.
 * The local sphere normal gives a curved terminator and limb; lunar phase
 * supplies the light direction around that sphere. Low-frequency noise adds
 * maria without a texture file, while a faint earthshine keeps the dark limb
 * just legible instead of cutting a mathematically black hole in the sky.
 */
vec3 moonLight(vec3 dir, float aboveHorizon) {
  vec3 col = vec3(0.0);
  vec3 moonReference = abs(uMoonDir.y) < 0.98
    ? vec3(0.0, 1.0, 0.0)
    : vec3(1.0, 0.0, 0.0);
  vec3 moonRight = normalize(cross(moonReference, uMoonDir));
  vec3 moonUp = cross(uMoonDir, moonRight);
  float moonRadius = clamp(uMoonAngularRadius, 0.001, 0.5);
  vec2 moonUv = vec2(dot(dir, moonRight), dot(dir, moonUp)) / moonRadius;
  float moonRadiusSq = dot(moonUv, moonUv);
  float moonFacing = step(0.0, dot(dir, uMoonDir));
  float moonDisc = (1.0 - smoothstep(0.90, 1.0, moonRadiusSq)) * moonFacing;
  if (moonDisc > 0.0) {
    float sphereZ = sqrt(max(1.0 - moonRadiusSq, 0.0));
    vec3 surfaceNormal = normalize(vec3(moonUv, sphereZ));
    float phaseAngle = uMoonPhase * 6.28318530718;
    vec3 phaseLight = vec3(sin(phaseAngle), 0.0, -cos(phaseAngle));
    float phaseShade = max(dot(surfaceNormal, phaseLight), 0.0);
    float maria = valueNoise(moonUv * 3.2 + vec2(4.7, 9.1)) * 0.68 +
      valueNoise(moonUv * 9.3 - vec2(7.4, 2.6)) * 0.32;
    float albedo = mix(0.56, 1.02, maria);
    float limb = mix(0.72, 1.0, sphereZ);
    float earthshine = 0.035;
    float lunarLight = earthshine + (1.0 - earthshine) * phaseShade;
    col += uMoonColor * albedo * limb * lunarLight * moonDisc *
      1.35 * uNightFactor * aboveHorizon;
  }
  float phaseIllumination = 0.5 - cos(uMoonPhase * 6.28318530718) * 0.5;
  float moonHalo = (1.0 - smoothstep(1.0, 3.0, length(moonUv))) * moonFacing;
  col += uMoonColor * moonHalo * 0.08 * phaseIllumination *
    uNightFactor * aboveHorizon;
  return col;
}

/**
 * The stars along dir, for a direction above the horizon.
 *
 * Stereographic projection: unlike dir.xz/dir.y it stays finite and near-uniform all the way to the
 * horizon, so stars don't smear into grain. Each cell holds one jittered *point* — lighting the whole
 * cell would draw square blocks, which is what "random pixels" looks like.
 */
vec3 starLight(vec3 dir) {
  if (uNightFactor <= 0.0) return vec3(0.0);
  vec2 p = dir.xz / (1.0 + dir.y) * 26.0;
  vec2 cell = floor(p);
  float h = hash21(cell);
  if (h <= 0.93) return vec3(0.0);
  vec2 jitter = vec2(hash21(cell + 17.3), hash21(cell + 41.7));
  float d = length(fract(p) - jitter);
  float star = (1.0 - smoothstep(0.0, 0.10, d)) * (0.4 + h * 0.6);
  // Fade out near the horizon, where haze would swallow them anyway.
  return vec3(0.86, 0.91, 1.0) * star * uNightFactor * smoothstep(0.03, 0.3, dir.y);
}

/**
 * How much cloud there is along dir, for a direction a little above the horizon.
 *
 * Banded value noise on a layer above the camera, carried by the world's wind — the same signal the
 * smoke and the grass answer to, so the largest moving thing in frame agrees with the smallest. The
 * floor on dir.y bounds the perspective stretch near the horizon.
 */
float cloudCover(vec3 dir) {
  vec2 uv = dir.xz / max(dir.y, 0.16) * 0.09 + uCloudOffset * 0.012;
  float band = smoothstep(0.46, 0.60, fbm(uv));
  return band * smoothstep(0.02, 0.30, dir.y) * 0.8 * uCloudAmount;
}
`;

/** A sky's own colour under water, where there is none: to be mixed in by `uUnderwaterFactor`. */
export const SKY_WATER_GLSL = /* glsl */ `
/**
 * There is no outdoor sky inside a water column. Retain a little vertical gradient so the surface remains
 * legible above and depth reads darker below, while celestial bodies and clouds disappear with the same
 * smooth surface transition used by the geometry passes.
 */
vec3 underwater(vec3 col, vec3 dir) {
  float waterLight = mix(0.62, 1.08, clamp(dir.y * 0.5 + 0.5, 0.0, 1.0));
  return mix(col, uUnderwaterColor * waterLight, uUnderwaterFactor);
}
`;
