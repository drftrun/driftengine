/**
 * What the weather leaves on a surface: where it is dry because something is over it, water standing in what is hollow with
 * rings on it where drops fall, and snow lying on what faces up.
 *
 * **Out of what the scene says, `Environment.rain`, `puddles` and `snow`, and nothing of the surface's own.** A floor nobody
 * thought of the weather for has puddles where the ground happens to be low, by a noise of the world's own places that every
 * floor shares, so one runs on from one mesh to the next; and snow lies thick on a level top, thins as it steepens and never
 * holds on a wall. Little of it lies in the places a little of it would: it comes in patches and closes.
 *
 * **Under a roof there is none of it**, by the map `Precipitation.shelter` draws, which is one more layer of the sun's own:
 * read at eight places round, so an eave leaves a soft edge a hand wide and not the line of a shadow. No map, no shelter.
 *
 * What it gives up: snow has no height, so a foot stands in it as on paint, and what is steep in the normal map alone is as
 * white as what is level; how deep water is is not known, so a puddle shows its floor by how dark it is. What would make it
 * wrong is a surface that is no ground: a person's skin, a car. `SurfaceMaterial.weathered` is how much of it one takes.
 *
 * **A lit switch, `WEATHER`**, off until the scene first has any, declared after `SURFACE_MIRROR` so each switch before it keeps
 * its id. No sample in it needs a derivative.
 *
 * No backticks below, comments included: this is a template literal.
 */
export function weatherGlsl(on: boolean): string {
  if (!on) {
    return /* glsl */ `
const bool WEATHER = false;  // wgsl:override
void weatherBegin() {}
void weatherLay(inout vec3 albedo, inout float roughness, inout float metal, inout vec3 n) {}
vec3 weatherGlint(vec3 sun) { return vec3(0.0); }
bool weatherWaters() { return false; }
float weatherPolish(float polish) { return polish; }
vec3 weatherSky(vec3 environment, vec3 mirrored) { return environment; }
`;
  }
  return /* glsl */ `
/* Whether this program lays the weather on what it draws. Off but where a scene has some: weather.ts. */
const bool WEATHER = true;  // wgsl:override
/*
 * The first row: how hard rain falls on the ground, how much of what is level holds water, and how much snow lies, each 0 to 1. The
 * second: the layer of the map of what is sheltered, below 0 for none, its texels across, its metres deep and wide. And three
 * that bring a place in the world to that map. In the lamps' block on WebGL2, where no row is counted: lightBlock.ts.
 */
uniform vec4 uWeather[WEATHER_ROWS];

/* What is worked out once, before anything else of it is asked. */
float wxLevel;
float wxSnow;

/* How open the sky is over a place, 0 to 1. */
float weatherOpen(vec3 at) {
#if DIRECTIONAL_SHADOWS
  if (uWeather[1].x < 0.0) return 1.0;
  vec4 one = vec4(at, 1.0);
  vec3 p = vec3(dot(uWeather[2], one), dot(uWeather[3], one), dot(uWeather[4], one)) * 0.5 + 0.5;
  vec4 map = uWeather[1];
  vec2 inward = 0.5 - abs(p.xy - 0.5);
  float inside = smoothstep(0.0, 0.03, min(inward.x, inward.y));
  if (inside <= 0.0 || p.z > 1.0) return 1.0;
  /* Two hands wide, from places the ground's own noise pushes about: an edge that wanders, and a slope and not steps. */
  float reach = 0.24 / map.w;
  vec2 from = p.xy + (vec2(fxNoise(at.xz * 2.1), fxNoise(at.xz * 2.1 + 31.0)) - 0.5) * reach * 1.6;
  /* Most places are plainly in or plainly out: five looks say so, and the edge is worked out only where they disagree. */
  float first = 0.0;
  for (int k = 0; k < 5; k++) {
    vec2 off = k == 0 ? vec2(0.0) : vec2(k < 3 ? reach : -reach, (k & 1) == 0 ? reach : -reach) * 0.8;
    float over = textureLod(uSunShadows, vec3(from + off, map.x), 0.0).r;
    first += (p.z - over) * map.z > 0.14 ? 0.0 : 1.0;
  }
  if (first < 0.5) return 1.0 - inside;
  if (first > 4.5) return 1.0;
  float open = 0.0;
  for (int k = 0; k < 12; k++) {
    float a = float(k) * 2.399963;
    vec2 off = vec2(cos(a), sin(a)) * reach * sqrt((float(k) + 0.5) / 12.0);
    /* What is near the edge of a texel is read off the four round it, or the slope is in squares. */
    vec2 cell = (from + off) * map.y - 0.5;
    vec2 low = floor(cell);
    vec2 part = cell - low;
    vec4 over = vec4(
      textureLod(uSunShadows, vec3((low + vec2(0.5, 0.5)) / map.y, map.x), 0.0).r,
      textureLod(uSunShadows, vec3((low + vec2(1.5, 0.5)) / map.y, map.x), 0.0).r,
      textureLod(uSunShadows, vec3((low + vec2(0.5, 1.5)) / map.y, map.x), 0.0).r,
      textureLod(uSunShadows, vec3((low + vec2(1.5, 1.5)) / map.y, map.x), 0.0).r
    );
    vec4 clear = 1.0 - step(vec4(0.14), (vec4(p.z) - over) * map.z);
    open += mix(mix(clear.x, clear.y, part.x), mix(clear.z, clear.w, part.x), part.y) / 12.0;
  }
  return mix(1.0, open, inside);
#else
  return 1.0;
#endif
}

void weatherBegin() {
  if (WEATHER) {
    float takes = clamp(1.0 - uEnvironmentDials.w, 0.0, 1.0);
    fxOpen = weatherOpen(vWorldPos + fxNormal * 0.05) * takes;
  }
}

/* How a ring of water leans the surface: it opens from where a drop fell and is gone in a second. */
vec2 weatherRing(vec2 at, float seed) {
  vec2 cell = floor(at);
  vec2 inside = at - cell;
  float when = uSurfaceScene.x * 1.35 + fxHash(cell, seed) * 8.0;
  float round_ = floor(when);
  float age = when - round_;
  float asked = fxHash(cell + vec2(round_ * 3.0, round_), seed + 1.0);
  if (asked > uWeather[0].x) return vec2(0.0);
  vec2 middle = 0.3 + 0.4 * vec2(fxHash(cell + round_, seed + 2.0), fxHash(cell - round_, seed + 3.0));
  vec2 from = inside - middle;
  float r = length(from);
  float d = (r - age * 0.36) * 22.0;
  float wave = d * exp(-d * d * 0.5) * (1.0 - age) * smoothstep(0.5, 0.42, max(abs(inside.x - 0.5), abs(inside.y - 0.5)));
  return from / max(r, 1.0e-3) * wave;
}

void weatherLay(inout vec3 albedo, inout float roughness, inout float metal, inout vec3 n) {
  if (WEATHER) {
    wxSnow = 0.0;
    wxLevel = 0.0;
    if (fxOpen <= 0.0) return;
    float up = fxNormal.y;
    /* Water first: only what is level holds any, and rings are seen a few steps away. */
    if (uWeather[0].y + uWeather[0].x > 0.0 && up > 0.6) {
      float low = fxNoise(vWorldPos.xz * 0.42) * 0.62 + fxNoise(vWorldPos.xz * 1.3 + 17.0) * 0.28
        + fxNoise(vWorldPos.xz * 5.1) * 0.10;
      float level = smoothstep(0.965, 0.995, up);
      float full = 1.0 - uWeather[0].y * fxOpen;
      float water = uWeather[0].y > 0.0 ? smoothstep(full - 0.02, full + 0.09, low) * level : 0.0;
      wxLevel = water;
      albedo *= 1.0 - 0.5 * water;
      roughness = mix(roughness, 0.045, water);
      /* A lamp lies in it as a streak: what is wet has a highlight whatever it is made of. */
      surfaceSpecular = max(surfaceSpecular, max(water, uSurfaceScene.y * fxOpen * 0.55 * level));
      n = normalize(mix(n, fxNormal, water * 0.94));
      float near = 1.0 - smoothstep(7.0, 20.0, fxDistance);
      float wet = max(water, uSurfaceScene.y * 0.35 * level) * near;
      if (uWeather[0].x > 0.0 && wet > 0.01) {
        vec2 lean = weatherRing(vWorldPos.xz * 3.1, 11.0) + weatherRing(vWorldPos.xz * 4.7 + 5.3, 23.0)
          + weatherRing(vWorldPos.xz * 2.2 + 9.1, 37.0);
        n = normalize(n + vec3(lean.x, 0.0, lean.y) * 0.32 * wet);
      }
    }
    /* Then snow, over the water: where it faces up, and first where it would gather. */
    if (uWeather[0].z > 0.0) {
      vec2 at = vWorldPos.xz + vWorldPos.y * 0.37;
      float drift = fxNoise(at * 0.7) * 0.5 + fxNoise(at * 2.6) * 0.3 + fxNoise(at * 11.0) * 0.2;
      float holds = smoothstep(0.28, 0.86, mix(up, n.y, 0.4));
      float much = uWeather[0].z * fxOpen;
      /* By where it drifts: a tenth of the ground at a fifth of it, half at half, and all of it a little before the whole. */
      float bare = mix(0.98, 0.06, much);
      float lies = smoothstep(bare - 0.07, bare + 0.07, drift + (holds - 1.0) * 0.6)
        * smoothstep(0.0, 0.05, much) * smoothstep(0.02, 0.2, holds);
      wxSnow = lies;
      wxLevel *= 1.0 - lies;
      float near = 1.0 - smoothstep(6.0, 24.0, fxDistance);
      vec2 e = vec2(0.09, 0.0);
      float here = fxNoise(at * 3.2);
      vec2 slope = vec2(fxNoise((at + e.xy) * 3.2) - here, fxNoise((at + e.yx) * 3.2) - here);
      if (near > 0.0) slope += (vec2(fxNoise(at * 26.0 + 3.0), fxNoise(at * 26.0 + 41.0)) - 0.5) * 0.35 * near;
      vec3 soft = normalize(mix(n, fxNormal, 0.75) - vec3(slope.x, 0.0, slope.y) * 0.55);
      n = normalize(mix(n, soft, lies));
      albedo = mix(albedo, vec3(0.84, 0.88, 0.94) * (0.94 + 0.08 * drift), lies);
      roughness = mix(roughness, 0.78, lies);
      metal *= 1.0 - lies;
    }
  }
}

/* Whether anything of this frame holds water: a uniform's answer, since a derivative stands behind it. */
bool weatherWaters() {
  if (WEATHER) return uWeather[0].y > 0.0;
  return false;
}

float weatherPolish(float polish) {
  if (WEATHER) return max(polish, wxLevel);
  return polish;
}

/* What water shows where nothing was taken of the room: the haze along the ground, and the sky over it. */
vec3 weatherSky(vec3 environment, vec3 mirrored) {
  if (WEATHER) return mix(environment, mix(uFogColor, uAmbient, smoothstep(0.0, 0.7, mirrored.y)), wxLevel);
  return environment;
}

/* The grains that happen to face the sun, near enough to be told apart. */
vec3 weatherGlint(vec3 sun) {
  if (WEATHER) {
    if (wxSnow <= 0.5 || fxDistance > 9.0) return vec3(0.0);
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec2 grain_ = floor(vWorldPos.xz * 170.0 + vWorldPos.y * 90.0);
    float facing = fxHash(grain_ + floor(v.xz * 7.0) * 31.0, 71.0);
    return sun * step(0.9975, facing) * 2.2 * (1.0 - smoothstep(3.0, 9.0, fxDistance));
  }
  return vec3(0.0);
}
`;
}
