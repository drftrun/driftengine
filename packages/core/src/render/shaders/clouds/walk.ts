/**
 * A walk through the clouds along one line of sight, and the light that comes back along it.
 *
 * **Every line steps at the same distances**, a lattice growing with how far it is, so that neighbours sample
 * alike and none differs from the next by where it happened to meet a cloud: no noise to hide, and none to blur
 * away after. Where a line enters a cloud its surface is found between the two samples either side, and the
 * first stretch behind it is walked three times finer, since that is the part an eye sees.
 *
 * Light reaches a sample from the sun through a cone of four samples toward it and the shadow map beyond,
 * scattered on by four octaves, each weaker, less hindered and less forward than the last (Wrenninge's); by the
 * sky above and the ground below. The far ones fade into whatever the sky is behind them, as the air does it.
 */
export const CLOUD_WALK_GLSL = /* glsl */ `
/** What it has gathered: light, what still gets through, how much of it the air lets be seen. */
float gThrough;
vec3 gLight;
float gSeen;

/** The walk's lattice: how far apart the first two samples are, and how fast they spread. */
uniform vec2 uStride;
/** How far a line goes, one over how far one sees, how wide a pixel is in radians. */
uniform vec3 uReach;
/** The sun over the clouds, its colour; what the sky lays on them from above and the ground from below. */
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform vec3 uGroundColor;

float distanceOf(float k) {
  return uStride.x / uStride.y * (exp(uStride.y * k) - 1.0);
}

float stepOf(float t) {
  return log(1.0 + t * uStride.y / uStride.x) / uStride.y;
}

/**
 * No denser than a step can hold, some one and a half of depth: what lies under a far cloud's skin is averaged
 * over the step as a pixel would average it, and not caught by one line and missed by the next.
 */
float held(float taken, float stride) {
  float x = taken * stride / 1.5;
  return taken / sqrt(1.0 + x * x);
}

float lobe(float turn, float g) {
  float below = max(1.0 + g * g - 2.0 * g * turn, 1e-4);
  return (1.0 - g * g) / (12.5663706144 * below * sqrt(below));
}

vec4 lobesOf(float turn) {
  return vec4(1.0, 0.5, 0.25, 0.125) * vec4(
    mix(lobe(turn, -0.2), lobe(turn, 0.75), 0.6),
    mix(lobe(turn, -0.1), lobe(turn, 0.4), 0.6),
    mix(lobe(turn, -0.05), lobe(turn, 0.2), 0.6),
    mix(lobe(turn, -0.025), lobe(turn, 0.1), 0.6)
  );
}

/** How much cloud there is between p and the sun. */
float depthToSun(vec3 p, float fine, float reach, float stride) {
  float span = 25.0 / fine;
  float at = 0.0;
  float depth = 0.0;
  for (int k = 0; k < 4; k++) {
    depth += held(takenAt(p + uSunDir * (at + span * 0.5), max(span * 0.7, reach)), stride) * span;
    at += span;
    span *= 2.0;
  }
  vec2 beyond = shadowAt(p + uSunDir * at, uSunDir);
  if (beyond.y >= 1.0) return depth + beyond.x;
  /* Where the map ends, the walk goes on a little by itself, and one takes over from the other. */
  float own = 0.0;
  for (int k = 0; k < 2; k++) {
    own += held(takenAt(p + uSunDir * (at + span * 0.5), max(span, reach)), stride) * span;
    at += span;
    span *= 2.0;
  }
  return depth + mix(own, beyond.x, beyond.y);
}

/** Add what one sample sends to the eye. */
void gather(vec3 p, float t, float stride, float taken, Cover cover, float reach, vec4 lobes) {
  float depth = depthToSun(p, cover.fine, reach, stride);
  float height = clamp(cover.height, 0.0, 1.0);
  /* Deep in a cloud the sky is as hidden as the sun is, and the one stands for the other. */
  float open = exp(-depth * 0.12);
  /* What has scattered many times falls with the depth and not with its exponent: shade is grey, not black. */
  float many = (1.0 - exp(-depth * 0.4)) / (1.0 + 0.12 * min(depth, 50.0));
  vec3 light = uSunColor * (dot(lobes, exp(-depth * vec4(1.0, 0.5, 0.25, 0.125))) * 12.0 + many * 0.3);
  light += (uSkyColor * (0.35 + 0.55 * height) + uGroundColor * (1.0 - height) * 0.5) * (0.3 + 0.7 * open);
  float lost = 1.0 - exp(-taken * stride);
  float seen = gThrough * lost * exp(-t * uReach.y);
  gLight += light * seen;
  gSeen += seen;
  gThrough *= 1.0 - lost;
}

/** Between two heights, or within the plan of what was put by hand: where a line may meet cloud at all. */
vec2 between(vec3 from, vec3 dir, vec3 low, vec3 high) {
  vec3 safe = vec3(
    abs(dir.x) < 1e-6 ? 1e-6 : dir.x,
    abs(dir.y) < 1e-6 ? 1e-6 : dir.y,
    abs(dir.z) < 1e-6 ? 1e-6 : dir.z
  );
  vec3 a = (low - from) / safe;
  vec3 b = (high - from) / safe;
  vec3 near = min(a, b);
  vec3 far = max(a, b);
  return vec2(max(0.0, max(near.x, max(near.y, near.z))), min(uReach.x, min(far.x, min(far.y, far.z))));
}

/** The lowest foot and highest top of all there is. */
uniform vec2 uHeights;

/**
 * Walk from along dir. Answers where the cloud begins and where half of it is behind one, in metres, and
 * leaves the light in gLight and how much of it covers what is behind in gSeen.
 */
vec2 walk(vec3 from, vec3 dir) {
  gThrough = 1.0;
  gSeen = 0.0;
  gLight = vec3(0.0);
  vec2 span = between(from, dir, vec3(-1e7, uHeights.x, -1e7), vec3(1e7, uHeights.y, 1e7));
  vec2 marks = vec2(uReach.x);
  if (span.y <= span.x) return marks;
  vec4 lobes = lobesOf(dot(dir, uSunDir));
  float k = ceil(stepOf(span.x) - 0.5) + 0.5;
  float before = -1.0;
  float last = span.x;
  bool skipped = false;
  for (int i = 0; i < 512; i++) {
    float t = distanceOf(k);
    if (t >= span.y || gThrough < 0.015) break;
    float stride = distanceOf(k + 0.5) - distanceOf(k - 0.5);
    float reach = max(t * uReach.z, stride * 0.5);
    vec3 p = from + dir * t;
    Cover cover = cloudAt(p, reach);
    if (cover.much <= 0.0) {
      /* Clear air, two samples at a time. */
      before = -1.0;
      last = t;
      skipped = true;
      k += 2.0;
      continue;
    }
    if (skipped) {
      /* Back to the one skipped, so this line samples each point its neighbour in cloud does. */
      skipped = false;
      k -= 1.0;
      continue;
    }
    float inside;
    float taken = held(thickness(p, cover, reach, inside), stride);
    if (inside > 0.0 && before <= 0.0) {
      float skin = last + (t - last) * clamp(-before / max(inside - before, 1e-4), 0.0, 1.0);
      float part = (t + stride * 0.5 - skin) / 3.0;
      marks.x = min(marks.x, skin);
      for (int j = 0; j < 3; j++) {
        float tj = skin + (float(j) + 0.5) * part;
        vec3 pj = from + dir * tj;
        float rj = max(tj * uReach.z, part * 0.5);
        Cover cj = cloudAt(pj, rj);
        float ignored;
        float lost = held(thickness(pj, cj, rj, ignored), part);
        if (lost > 1e-5) gather(pj, tj, part, lost, cj, rj, lobes);
      }
    } else if (taken > 1e-5) {
      marks.x = min(marks.x, t);
      gather(p, t, stride, taken, cover, reach, lobes);
    }
    if (marks.y >= uReach.x && gThrough < 0.5) marks.y = t;
    before = inside;
    last = t;
    k += 1.0;
  }
  if (marks.x < uReach.x) marks.y = min(marks.y, last);
  return marks;
}
`;
