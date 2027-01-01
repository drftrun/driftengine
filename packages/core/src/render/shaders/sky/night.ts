/**
 * What is the same in every sky this engine draws: the moon, the stars, and a thin layer of cloud.
 *
 * Text two programs share, the authored sky and the one of real air, so that a moon is one moon. Each reads
 * `uMoonDir`, `uMoonColor`, `uMoonAngularRadius`, `uMoonPhase`, `uNightFactor`, `uCloudOffset`, `uCloudAmount` and the three of the
 * stars (`stars.ts`), which the program including it declares.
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

/* -- Stars -- */

/* Three numbers out of three, every bit of them mixed (pcg3d). Whole numbers, so that a star is in one place on every card: a sine of a large number is not. */
uvec3 starMix(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}
vec3 starPart(uvec3 v) {
  return vec3(v) * 2.3283064e-10;
}

/*
 * One strewing of them. The sky is the six sides of a cube, each in as many cells as across, which are all but equal once a side is
 * measured by its angle; a cell has one star or none, well inside it, so that no other cell has to be asked.
 *
 * They are as many at each brightness as real ones are: with every step that is two and a half times fainter there are four times as many. So a handful are
 * bright and the rest make the sky deep. Each is a point of light a pixel or two wide with a soft edge, and no wider where a picture has more of them: what an eye sees as a point is a thirtieth of a degree.
 */
vec3 starField(vec3 d, float pixel, float across, uint strewing, float low) {
  vec3 a = abs(d);
  int axis = a.x >= a.y && a.x >= a.z ? 0 : a.y >= a.z ? 1 : 2;
  float along = axis == 0 ? d.x : axis == 1 ? d.y : d.z;
  vec2 side = (axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy) / abs(along);
  vec2 grid = (atan(side) * 0.63661977 + 0.5) * across;
  vec2 cell = clamp(floor(grid), vec2(0.0), vec2(across - 1.0));
  uint face = uint(axis * 2 + (along < 0.0 ? 1 : 0));
  uvec3 mixed = starMix(uvec3(uvec2(cell), strewing * 8u + face));
  vec3 first = starPart(mixed);
  float share = min(0.17 * uStars.x, 1.0);
  if (first.x >= share) return vec3(0.0);

  float bright = 0.045 * pow(max(first.x / share, 0.0018), -0.67);
  vec2 there = tan(((cell + 0.2 + 0.6 * first.yz) / across - 0.5) * 1.57079633);
  float way = along < 0.0 ? -1.0 : 1.0;
  vec3 at = normalize(axis == 0 ? vec3(way, there) : axis == 1 ? vec3(there.y, way, there.x) : vec3(there, way));
  float wide = max(0.62 * pixel, 0.0005) * uStars.z * (1.0 + 0.4 * min(sqrt(bright), 1.5));
  float off = length(d - at) / wide;
  if (off > 4.0) return vec3(0.0);

  vec3 second = starPart(starMix(mixed));
  /* From an ember's orange over white to blue. A faint one has no colour to an eye. */
  vec3 tint = second.x < 0.5
    ? mix(vec3(1.0, 0.76, 0.55), vec3(1.0), second.x * 2.0)
    : mix(vec3(1.0), vec3(0.70, 0.81, 1.0), second.x * 2.0 - 1.0);
  tint = mix(vec3(0.90, 0.94, 1.0), tint, smoothstep(0.06, 0.5, bright));
  /*
   * It fades and comes back, by two beats of its own that never fall together twice alike, and its colour with it a little: air bends blue another way than red. Each beat goes round a whole number
   * of times in STAR_PERIOD seconds.
   */
  float much = uStars.w * mix(0.75, 1.0, low);
  float clock = uStarSky.x * 0.00153398079;
  float slow = sin(clock * floor(mix(420.0, 1500.0, second.y)) + first.y * 6.2831853);
  float quick = sin(clock * floor(mix(1800.0, 4400.0, second.z)) + first.z * 6.2831853);
  float beat = smoothstep(-0.95, 0.9, slow) * (0.8 + 0.2 * quick);
  tint *= 1.0 + 0.22 * much * vec3(quick, 0.0, -quick);
  return tint * bright * (1.0 - much * (1.0 - beat)) * (1.0 + 0.4 * much) * exp(-0.5 * off * off);
}

/* How near a place is to the plane of the Milky Way, and where in its band: round it and out of it, as far one way as the other, so that what is made of it is not drawn out. */
vec3 milkyAt(vec3 d) {
  float off = dot(d, vec3(0.4558, 0.5698, 0.6838));
  vec2 about = vec2(dot(d, vec3(0.7809, -0.6247, 0.0)), dot(d, vec3(0.4272, 0.5340, -0.7296)));
  return vec3(about / max(length(about), 1e-3), off);
}

/* The band of the Milky Way: thousands too faint to be seen one by one, with lanes of dust before them. */
vec3 milkyGlow(vec3 at) {
  float off = at.z;
  /* Towards its middle it is wider and brighter. */
  float heart = smoothstep(0.35, 1.0, at.x);
  float band = exp(-off * off * mix(46.0, 20.0, heart));
  if (band < 0.01) return vec3(0.0);
  vec2 there = at.xy * (1.0 + off);
  float cloud = fbm(there * 7.0 + 11.0);
  float fine = fbm(there * 23.0 + 47.0);
  /* The lanes lie along its middle, and wander. */
  float lane = off + 0.16 * (fbm(there * 4.0 + 71.0) - 0.5);
  float dust = exp(-lane * lane * 420.0) * smoothstep(0.25, 0.6, 0.6 * cloud + 0.5 * fine);
  float glow = band * (0.15 + 1.9 * cloud * cloud) * (0.65 + 0.7 * fine) * (1.0 + 1.2 * heart) * (1.0 - 0.85 * dust);
  return mix(vec3(0.68, 0.78, 1.0), vec3(1.0, 0.88, 0.75), 0.6 * heart) * glow * 0.045;
}

/**
 * The stars along dir, for a direction above the horizon. pixel is how much of the sky one pixel is, in radians: worked out by whoever calls it where every pixel does, since no slope can be asked for in here.
 */
vec3 starLight(vec3 dir, float pixel) {
  if (uNightFactor <= 0.0 || (uStars.x * uStars.y <= 0.0 && uStarSky.y <= 0.0)) return vec3(0.0);
  /* None before the dark side of the moon, where there is one. */
  if (dot(uMoonColor, vec3(1.0)) > 0.0 && length(dir - normalize(uMoonDir)) < clamp(uMoonAngularRadius, 0.001, 0.5)) return vec3(0.0);
  vec3 twice = 2.0 * cross(uStarTurn.xyz, dir);
  vec3 d = dir + uStarTurn.w * twice + cross(uStarTurn.xyz, twice);
  float low = 1.0 - smoothstep(0.08, 0.65, dir.y);
  vec3 lit = (starField(d, pixel, 40.0, 1u, low) + starField(d, pixel, 67.0, 2u, low)) * uStars.y;
  if (uStarSky.y > 0.0) {
    vec3 at = milkyAt(d);
    /* And a great many more that are only just seen, where the band is. */
    lit += (milkyGlow(at) + starField(d, pixel, 151.0, 3u, low) * uStars.y * 0.7 * exp(-at.z * at.z * 30.0)) * uStarSky.y;
  }
  /* Fewer and fewer towards the horizon, where haze swallows them. */
  return lit * uNightFactor * smoothstep(0.02, 0.28, dir.y);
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

/** A sky's own colour under water, where there is none: to be mixed in by how much of the look is in water. */
export const SKY_WATER_GLSL = /* glsl */ `
/**
 * Where a look goes once it has left the water, for the sky to be drawn along: bent away from straight up as it comes out, and
 * past the edge of the window along the horizon, for a wave to find something there. A look at a surface that is no window,
 * and one in the air, goes on as it was.
 */
vec3 outOfWater(vec3 dir) {
  float under = inWater(dir.y);
  if (uUnderwaterWindow <= 0.0 || under <= 0.0 || dir.y <= 0.0) return dir;
  float across = length(dir.xz);
  float bent = min(across * uUnderwaterWindow, 1.0);
  vec3 gone = vec3(dir.xz / max(across, 1e-4) * bent, sqrt(max(1.0 - bent * bent, 0.0)));
  return normalize(mix(dir, gone, under));
}

/**
 * There is no outdoor sky inside a water column. Retain a little vertical gradient so the surface remains
 * legible above and depth reads darker below, while celestial bodies and clouds disappear with the same
 * smooth surface transition used by the geometry passes. A water that says how it is seen up and down is that instead,
 * and where its surface is a window the sky is seen in it, through the water that is before it.
 */
vec3 underwater(vec3 col, vec3 dir) {
  float under = inWater(dir.y);
  if (uUnderwaterRise.w < 0.0) {
    float waterLight = mix(0.62, 1.08, clamp(dir.y * 0.5 + 0.5, 0.0, 1.0));
    return mix(col, uUnderwaterColor * waterLight, under);
  }
  if (under <= 0.0) return col;
  vec3 water = uUnderwaterColor * exp(uUnderwaterRise.xyz * dir.y);
  if (uFogGlowDir.w < 0.0) {
    water += uFogGlow.rgb * pow(clamp(dot(dir, uFogGlowDir.xyz), 0.0, 1.0), uFogGlow.a);
  }
  if (uUnderwaterWindow > 0.0) {
    /* The cosine past which the world above is seen at all: 48.6 degrees from straight up in water. */
    float edge = sqrt(1.0 - 1.0 / (uUnderwaterWindow * uUnderwaterWindow));
    float seen = smoothstep(edge - 0.02, edge + 0.02, dir.y);
    float way = max(uFogRange.w - uFogMedium.z, 0.0) / max(dir.y, 0.05);
    vec3 above = mix(col * exp(-uUnderwater.yzw * way), water, waterFog(way, uFogRange.w));
    water = mix(water, above, seen);
  }
  return mix(col, water, under);
}
`;
