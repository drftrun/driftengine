import { WEATHER_ROWS } from './flat/weatherRows.ts';

/**
 * Rain on open water: a ring from every drop, the splash it came out of, and the bristle a downpour gives the whole of it.
 *
 * The rings are those of a puddle (`flat/weather.ts`), out of the same five rows and kept from under a roof by the same map, so
 * rain falls on a lake as it does on the ground beside it. They lean the face of the water, so they are seen in what it mirrors
 * and, from under it, in what is seen through it.
 *
 * What it gives up: a ring is seen as far off as it has pixels to be seen in, twenty-five metres, and past that the rain is only
 * the roughness it makes. No sample in it needs a derivative.
 *
 * No backticks below, comments included: this is a template literal.
 */
export const WATER_RAIN_GLSL = `
/* The weather's rows, as the lit stage reads them: how hard it rains in the first's x, then the map of what is sheltered. */
uniform vec4 uRainOn[${WEATHER_ROWS}];

float rainHash(vec2 cell, float seed) {
  uvec3 v = uvec3(uint(int(cell.x) + 32768), uint(int(cell.y) + 32768), uint(int(seed) + 7)) * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  return float(v.x >> 8u) / 16777216.0;
}

/* How open the sky is over a place, for the rain that comes down it, 0 to 1. */
float rainReaches(vec3 at) {
  vec4 map = uRainOn[1];
  if (map.x < 0.0) return 1.0;
  vec4 one = vec4(at, 1.0);
  vec3 p = vec3(dot(uRainOn[2], one), dot(uRainOn[3], one), dot(uRainOn[4], one)) * 0.5 + 0.5;
  if (max(abs(p.x - 0.5), abs(p.y - 0.5)) > 0.49 || p.z > 1.0) return 1.0;
  float reach = 0.3 / map.w;
  float open = 0.0;
  for (int k = 0; k < 5; k++) {
    vec2 off = k == 0 ? vec2(0.0) : vec2(k < 3 ? reach : -reach, (k & 1) == 0 ? reach : -reach);
    open += (p.z - textureLod(uSunShadows, vec3(p.xy + off, map.x), 0.0).r) * map.z > 0.14 ? 0.0 : 0.2;
  }
  return open;
}

/* One drop's worth in each square: how its ring leans the water in xy, and in z the splash as it lands. */
vec3 rainRing(vec2 at, float seed, float clock, float hard) {
  vec2 cell = floor(at);
  vec2 inside = at - cell;
  float when = clock * 1.35 + rainHash(cell, seed) * 8.0;
  float turn = floor(when);
  float age = when - turn;
  if (rainHash(cell + vec2(mod(turn, 512.0) * 3.0, mod(turn, 512.0)), seed + 1.0) > hard) return vec3(0.0);
  vec2 middle = 0.3 + 0.4 * vec2(rainHash(cell + mod(turn, 512.0), seed + 2.0), rainHash(cell - mod(turn, 512.0), seed + 3.0));
  vec2 from = inside - middle;
  float r = length(from);
  float d = (r - age * 0.36) * 22.0;
  float kept = (1.0 - age) * smoothstep(0.5, 0.42, max(abs(inside.x - 0.5), abs(inside.y - 0.5)));
  /* A second ring inside the first, as water that was pushed down comes back up. */
  float e = d + 3.4;
  float wave = (d * exp(-d * d * 0.5) + 0.5 * e * exp(-e * e * 0.5)) * kept;
  return vec3(from / max(r, 1.0e-3) * wave, smoothstep(0.03, 0.012, abs(r - 0.02 - age * 0.12)) * (1.0 - smoothstep(0.0, 0.14, age)));
}

/* What the rain does to the water at a place this far off: how it leans it, its splashes, and how rough it makes it. */
vec4 rainOn(vec3 at, float far, float clock) {
  float hard = uRainOn[0].x;
  if (hard <= 0.0) return vec4(0.0);
  float open = rainReaches(at + vec3(0.0, 0.05, 0.0));
  if (open <= 0.0) return vec4(0.0);
  float near = 1.0 - smoothstep(9.0, 25.0, far);
  vec3 rings = vec3(0.0);
  if (near > 0.0) {
    rings = rainRing(at.xz * 2.6, 11.0, clock, hard) + rainRing(at.xz * 4.1 + 5.3, 23.0, clock, hard)
      + rainRing(at.xz * 1.7 + 9.1, 37.0, clock, hard) + rainRing(at.xz * 6.3 + 2.7, 53.0, clock, hard);
  }
  return vec4(rings * near, hard * (1.0 - 0.6 * near)) * open;
}
`;
